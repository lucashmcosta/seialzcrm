// Atendimento da saída de dados. Só lê, e só da organização dona da chave.
//
// Pedido: POST assinado, com
//   x-seialz-key-id     a chave da conexão (data_export_credentials.key_id)
//   x-seialz-timestamp  segundos Unix
//   x-seialz-signature  "sha256=" + HMAC-SHA256(segredo, "{timestamp}.{corpo}")
// Corpo: { op: "ganhas", desde?, ids?, somente_ids? } | { op: "resumo", ids? }
import { verifySignature } from "../_shared/client-portal/hmac.ts";
import { activeGroups, missingGroups, parseReadDocumentsSettings, type ReadDocumentsSettings } from "../_shared/documentos/grupos.ts";
import { parseReminders } from "../_shared/documentos/lembretes.ts";
import {
  type Assinatura, campoAusente, type Contato, type Conversa, type Definicao, type Documento, KEY_ID, lerConfig, montarDocumentos, montarVenda,
  type Oportunidade, type Participante, resumir, SLUG, type TipoDocumento, validarPedido, type Valor,
} from "../_shared/data-export/logic.ts";

// deno-lint-ignore no-explicit-any
export type Db = { from: (tabela: string) => any };
/** agora: segundos Unix, para os testes; sem ele, vale o relógio. */
export type Dependencias = { db: Db; abrir: (cifra: string) => Promise<string>; agora?: number };

const PAGINA = 1000; // teto padrão de linhas do Supabase
const LOTE = 100; // ids por consulta, para a URL não estourar
const MAX_CORPO = 200_000;

const json = (status: number, corpo: unknown) =>
  new Response(JSON.stringify(corpo), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });

/** Lê todas as páginas. Sem isso, acima de 1000 linhas faltariam vendas sem ninguém perceber. */
async function todas<T>(etapa: string, consulta: () => ReturnType<Db["from"]>): Promise<T[]> {
  const linhas: T[] = [];
  for (let de = 0;; de += PAGINA) {
    const { data, error } = await consulta().order("id", { ascending: true }).range(de, de + PAGINA - 1);
    if (error) throw new Error(etapa);
    linhas.push(...data);
    if (data.length < PAGINA) return linhas;
  }
}

async function emLotes<T>(ids: string[], ler: (lote: string[]) => Promise<T[]>): Promise<T[]> {
  const linhas: T[] = [];
  for (let i = 0; i < ids.length; i += LOTE) linhas.push(...await ler(ids.slice(i, i + LOTE)));
  return linhas;
}

/** Regra de documentos do agente de atendimento da organização (a mesma com que ele cobra). Sem agente, null. */
async function regraDoAgente(db: Db, org: string): Promise<{ docs: ReadDocumentsSettings | null; totalLembretes: number | null }> {
  const { data, error } = await db.from("ai_agents").select("tool_settings, updated_at")
    .eq("organization_id", org).eq("is_enabled", true).eq("agent_type", "support").order("updated_at", { ascending: false });
  if (error) throw new Error("ai_agents");
  for (const a of data ?? []) {
    const raw = (a.tool_settings as Record<string, unknown> | null)?.read_documents as Record<string, unknown> | undefined;
    const docs = parseReadDocumentsSettings(raw);
    if (docs) return { docs, totalLembretes: parseReminders(raw?.reminders).filter((r) => r.kind !== "handoff").length };
  }
  return { docs: null, totalLembretes: null };
}

function agrupar<T>(linhas: T[], chave: (l: T) => string): Map<string, T[]> {
  const m = new Map<string, T[]>();
  for (const l of linhas) m.set(chave(l), [...(m.get(chave(l)) ?? []), l]);
  return m;
}

/** A chave existe, está ativa e no prazo, e a assinatura bate. Qualquer falha responde igual: 401. */
async function autenticar(req: Request, raw: string, d: Dependencias, agora: number, agoraMs: number): Promise<{ org: string; keyId: string } | null> {
  const keyId = req.headers.get("x-seialz-key-id") ?? "";
  if (!KEY_ID.test(keyId) || raw.length > MAX_CORPO) return null;
  const { data, error } = await d.db.from("data_export_credentials")
    .select("organization_id, secret_ciphertext, valid_from, expires_at")
    .eq("key_id", keyId).eq("is_active", true).maybeSingle();
  if (error) throw new Error("data_export_credentials");
  // Hora com milissegundos: arredondar para o segundo recusaria a chave recém-criada.
  if (!data || Date.parse(data.valid_from) > agoraMs || (data.expires_at && Date.parse(data.expires_at) <= agoraMs)) return null;
  let segredo: string;
  try { segredo = await d.abrir(data.secret_ciphertext); } catch { throw new Error("decrypt"); }
  const ok = await verifySignature({
    secret: segredo, rawBody: raw, nowSeconds: agora,
    timestampHeader: req.headers.get("x-seialz-timestamp"), signatureHeader: req.headers.get("x-seialz-signature"),
  });
  return ok ? { org: data.organization_id, keyId } : null;
}

export async function atender(req: Request, d: Dependencias): Promise<Response> {
  if (req.method !== "POST") return json(405, { code: "method_not_allowed" });
  const agoraMs = d.agora !== undefined ? d.agora * 1000 : Date.now();
  const agora = Math.floor(agoraMs / 1000);
  const raw = await req.text();
  const db = d.db;
  try {
    const quem = await autenticar(req, raw, d, agora, agoraMs);
    if (!quem) return json(401, { code: "unauthorized" });
    const org = quem.org;

    const { data: integracao, error: e1 } = await db.from("admin_integrations").select("id").eq("slug", SLUG).maybeSingle();
    if (e1 || !integracao) throw new Error("admin_integrations");
    const { data: conexao, error: e2 } = await db.from("organization_integrations")
      .select("is_enabled, config_values").eq("organization_id", org).eq("integration_id", integracao.id).maybeSingle();
    if (e2) throw new Error("organization_integrations");
    if (!conexao?.is_enabled) return json(403, { code: "integracao_desligada" });
    const config = lerConfig(conexao.config_values);
    if (!config) return json(409, { code: "configuracao_invalida" });

    let pedido;
    try { pedido = validarPedido(JSON.parse(raw)); } catch { pedido = null; }
    if (!pedido) return json(400, { code: "invalid_input" });

    const registrar = (n: number) =>
      db.from("integration_audit_logs").insert({
        organization_id: org, integration_slug: SLUG, action: `read.${pedido.op}`, actor: quem.keyId, details: { vendas: n },
      }).then(() => {}, () => {});
    const marcarUso = () =>
      db.from("data_export_credentials").update({ last_used_at: new Date(agoraMs).toISOString() }).eq("key_id", quem.keyId)
        .then(() => {}, () => {});

    const oportunidades = () =>
      db.from("opportunities").select("id, status, won_at, updated_at, created_at, contact_id")
        .eq("organization_id", org).is("deleted_at", null).not("is_sample", "is", true);
    const porIds = (ids: string[]) => emLotes<Oportunidade>(ids, (l) => todas("opportunities", () => oportunidades().in("id", l)));
    const juntar = (listas: Oportunidade[][]) => [...new Map(listas.flat().map((o) => [o.id, o])).values()];

    if (pedido.op === "resumo") {
      const ganhas = await todas<Oportunidade>("opportunities", () => oportunidades().eq("status", "won"));
      const vendas = juntar([ganhas, await porIds(pedido.ids)]).map(resumir);
      await Promise.all([registrar(vendas.length), marcarUso()]);
      return json(200, { vendas });
    }

    // Antes de tudo: se alguém apagou ou trocou um campo, avisa em vez de responder em branco.
    const idsCampos = config.campos.map((c) => c.campo_id);
    if (idsCampos.length) {
      const { data: definicoes, error } = await db.from("custom_field_definitions").select("id, module, field_type")
        .eq("organization_id", org).in("id", idsCampos);
      if (error) throw new Error("custom_field_definitions");
      const falta = campoAusente(config.campos, definicoes as Definicao[]);
      if (falta) return json(409, { code: "campo_ausente", campo: falta });
    }

    const desde = pedido.desde;
    const recentes = pedido.somenteIds ? [] : await todas<Oportunidade>("opportunities", () => {
      const q = oportunidades().eq("status", "won");
      return desde ? q.or(`won_at.gte.${desde},won_at.is.null`) : q;
    });
    const vendas = juntar([recentes, await porIds(pedido.ids)]).filter((o) => o.status === "won");
    const ids = vendas.map((v) => v.id);
    const contatosIds = [...new Set(vendas.flatMap((v) => v.contact_id ?? []))];
    const camposDe = (modulo: string) => config.campos.filter((c) => c.modulo === modulo).map((c) => c.campo_id);
    const valoresDe = (modulo: string, registros: string[]) => {
      const campos = camposDe(modulo);
      return campos.length
        ? emLotes<Valor>(registros, (l) => todas("custom_field_values", () =>
          db.from("custom_field_values").select("id, record_id, field_definition_id, value")
            .eq("organization_id", org).eq("module", modulo).in("field_definition_id", campos).in("record_id", l)))
        : Promise.resolve([] as Valor[]);
    };

    const comConversa = config.conversa || config.situacao_conversa;
    const regra = config.documentos || config.situacao_conversa ? await regraDoAgente(db, org) : { docs: null, totalLembretes: null };
    const [contatos, conversas, valoresVenda, valoresContato, assinaturas, docsContato, docsVenda] = await Promise.all([
      emLotes<Contato>(contatosIds, (l) => todas("contacts", () =>
        db.from("contacts").select("id, full_name, cpf, phone, email, address_zip, address_street, address_number, address_complement, address_neighborhood, address_city, address_state")
          .eq("organization_id", org).is("deleted_at", null).in("id", l))),
      comConversa
        ? emLotes<Conversa>(contatosIds, (l) => todas("message_threads", () =>
          db.from("message_threads").select(
            config.situacao_conversa
              ? "id, contact_id, status, last_message_at, created_at, last_message_direction, last_inbound_at, ai_agent_id, ai_agent_released_at, ai_agent_release_reason, ai_doc_reminder_state"
              : "id, contact_id, status, last_message_at, created_at",
          ).eq("organization_id", org).is("merged_into_thread_id", null).in("contact_id", l)))
        : Promise.resolve([] as Conversa[]),
      valoresDe("opportunities", ids),
      valoresDe("contacts", contatosIds),
      config.contrato
        ? emLotes<Assinatura>(ids, (l) => todas("signature_requests", () =>
          db.from("signature_requests").select("id, opportunity_id, status, sent_at, completed_at").eq("organization_id", org).in("opportunity_id", l)))
        : Promise.resolve([] as Assinatura[]),
      ...(["contact", "opportunity"] as const).map((tipo) =>
        config.documentos
          ? emLotes<Documento>(tipo === "contact" ? contatosIds : ids, (l) => todas("documents", () =>
            db.from("documents").select("id, entity_type, entity_id, document_type_id, created_at, needs_review, reviewed_at, is_incomplete")
              .eq("organization_id", org).eq("entity_type", tipo).is("deleted_at", null).not("is_sample", "is", true)
              .not("is_current", "is", false).in("entity_id", l)))
          : Promise.resolve([] as Documento[])
      ),
    ]);
    const participantes = await emLotes<Participante>(assinaturas.map((a) => a.id), (l) => todas("signature_request_participants", () =>
      db.from("signature_request_participants").select("id, request_id, template_role, status, signed_at").eq("organization_id", org).in("request_id", l)));

    // Tipos dos documentos e os campos que decidem quais grupos valem (ex.: certidão só quando é nascimento).
    const idsTipos = [...new Set([...docsContato, ...docsVenda].flatMap((d) => d.document_type_id ?? []))];
    const tipos = new Map((await emLotes<TipoDocumento>(idsTipos, (l) => todas("document_types", () =>
      db.from("document_types").select("id, code, name").in("id", l)))).map((t) => [t.id, t]));
    const camposDaRegra = [...new Set((regra.docs?.groups ?? []).flatMap((g) => g.when ? [g.when.field] : []))];
    const valoresDaRegra = new Map<string, Record<string, string>>();
    if (config.documentos && camposDaRegra.length) {
      const { data: defs, error } = await db.from("custom_field_definitions").select("id, name, module").eq("organization_id", org).in("name", camposDaRegra);
      if (error) throw new Error("custom_field_definitions");
      const lidas = (defs ?? []) as { id: string; name: string; module: string }[];
      const nomeDe = new Map<string, string>(lidas.map((d) => [d.id, d.name]));
      const moduloDe = new Map<string, string>(lidas.map((d) => [d.id, d.module]));
      const linhas = nomeDe.size
        ? await emLotes<Valor>([...ids, ...contatosIds], (l) => todas("custom_field_values", () =>
          db.from("custom_field_values").select("id, record_id, field_definition_id, value")
            .eq("organization_id", org).in("field_definition_id", [...nomeDe.keys()]).in("record_id", l)))
        : [];
      // Contato primeiro; a venda, por cima (como o agente).
      for (const modulo of ["contacts", "opportunities"]) {
        for (const v of linhas) {
          if (moduloDe.get(v.field_definition_id) !== modulo) continue;
          const texto = Array.isArray(v.value) ? v.value.map(String).join(", ") : v.value == null ? "" : String(v.value).trim();
          if (!texto) continue;
          valoresDaRegra.set(v.record_id, { ...(valoresDaRegra.get(v.record_id) ?? {}), [nomeDe.get(v.field_definition_id)!]: texto });
        }
      }
    }
    const nomeDoTipo = (code: string) => [...tipos.values()].find((t) => t.code === code)?.name ?? code;
    const docsDoContato = agrupar(docsContato, (d) => d.entity_id), docsDaVenda = agrupar(docsVenda, (d) => d.entity_id);

    const contatoPorId = new Map(contatos.map((c) => [c.id, c]));
    const conversasDe = agrupar(conversas, (c) => c.contact_id);
    const vVenda = agrupar(valoresVenda, (v) => v.record_id), vContato = agrupar(valoresContato, (v) => v.record_id);
    const assinaturasDe = agrupar(assinaturas, (a) => a.opportunity_id), participantesDe = agrupar(participantes, (p) => p.request_id);

    const saida = vendas.map((o) => {
      const deles = assinaturasDe.get(o.id) ?? [];
      return montarVenda({
        config, oportunidade: o, contato: contatoPorId.get(o.contact_id ?? ""), conversas: conversasDe.get(o.contact_id ?? "") ?? [],
        valoresVenda: vVenda.get(o.id) ?? [], valoresContato: vContato.get(o.contact_id ?? "") ?? [],
        assinaturas: deles, participantes: deles.flatMap((a) => participantesDe.get(a.id) ?? []),
        totalLembretes: regra.totalLembretes,
        documentos: config.documentos
          ? montarDocumentos({
            docsContato: docsDoContato.get(o.contact_id ?? "") ?? [], docsVenda: docsDaVenda.get(o.id) ?? [], tipos,
            faltando: (atuais) => regra.docs
              ? missingGroups(activeGroups(regra.docs.groups, { ...valoresDaRegra.get(o.contact_id ?? ""), ...valoresDaRegra.get(o.id) }), atuais, nomeDoTipo)
              : null,
          })
          : undefined,
      });
    });
    await Promise.all([registrar(saida.length), marcarUso()]);
    return json(200, { vendas: saida });
  } catch (e) {
    // Só o nome da etapa: mensagem do banco pode trazer dado de cliente.
    console.error("[data-export] internal_error", (e as Error).message.slice(0, 40));
    return json(500, { code: "internal_error" });
  }
}
