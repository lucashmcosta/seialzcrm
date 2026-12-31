// Tudo aqui é inventado: ids, nomes, CPF e telefones.
import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { signHeaders } from "../_shared/client-portal/hmac.ts";
import { atender, type Db } from "./handler.ts";
import { contratos, converter, escolherConversa, lerConfig, validarPedido } from "../_shared/data-export/logic.ts";

const id = (g: string, n: number) => `${g.repeat(8)}-0000-4000-8000-${String(n).padStart(12, "0")}`;
const ORG = id("1", 1), OUTRA = id("2", 1), INTEGRACAO = id("3", 1), AGORA = 1_800_000_000;
const CHAVE = "sd_0123456789abcdef0123", SEGREDO = "segredo-inventado-so-para-teste-0001";
const CHAVE_OUTRA = "sd_ffffffffffffffffffff", SEGREDO_OUTRA = "segredo-da-outra-organizacao-00002";
const CAMPO = { fato: id("f", 1), data: id("f", 2), resp: id("f", 3), relacao: id("f", 4), contato_txt: id("f", 5), lista: id("f", 6) };
const CONFIG = {
  contato: ["nome", "cpf", "telefone", "email", "endereco"], contrato: true, conversa: true,
  campos: [
    { chave: "fato_gerador", campo_id: CAMPO.fato, modulo: "opportunities", tipo: "select" },
    { chave: "data_fato_gerador", campo_id: CAMPO.data, modulo: "opportunities", tipo: "date" },
    { chave: "responsavel_nome", campo_id: CAMPO.resp, modulo: "opportunities", tipo: "text" },
    { chave: "responsavel_relacao", campo_id: CAMPO.relacao, modulo: "opportunities", tipo: "select" },
  ],
};
type Linha = Record<string, unknown>;
const iso = (s: number) => new Date(s * 1000).toISOString();

function tabelas(config: unknown = CONFIG): Record<string, Linha[]> {
  const opp = (n: number, x: Linha = {}) => ({ id: id("a", n), organization_id: ORG, status: "won", won_at: `2026-12-0${n}T15:00:00+00:00`, contact_id: id("b", n), deleted_at: null, is_sample: false, created_at: "2026-11-01T00:00:00+00:00", updated_at: "2026-12-09T00:00:00+00:00", ...x });
  const contato = (n: number, x: Linha = {}) => ({ id: id("b", n), organization_id: ORG, full_name: `Pessoa ${n} Inventada`, cpf: "90000000000", phone: "+5511900000000", email: null, address_zip: null, deleted_at: null, ...x });
  const valor = (n: number, record: string, campo: string, value: unknown, module = "opportunities", org = ORG) =>
    ({ id: id("e", n), organization_id: org, module, record_id: record, field_definition_id: campo, value });
  return {
    admin_integrations: [{ id: INTEGRACAO, slug: "data-export" }],
    organization_integrations: [
      { id: id("4", 1), organization_id: ORG, integration_id: INTEGRACAO, is_enabled: true, config_values: config },
      { id: id("4", 2), organization_id: OUTRA, integration_id: INTEGRACAO, is_enabled: true, config_values: { contato: ["nome"] } },
    ],
    data_export_credentials: [
      { key_id: CHAVE, organization_id: ORG, secret_ciphertext: `cifrado:${SEGREDO}`, is_active: true, valid_from: iso(AGORA - 3600), expires_at: null },
      { key_id: CHAVE_OUTRA, organization_id: OUTRA, secret_ciphertext: `cifrado:${SEGREDO_OUTRA}`, is_active: true, valid_from: iso(AGORA - 3600), expires_at: null },
    ],
    opportunities: [
      opp(1), opp(2), opp(3, { status: "open" }), opp(4, { status: "lost" }), opp(5, { deleted_at: "2026-12-10T00:00:00+00:00" }),
      opp(6, { is_sample: true }), opp(7, { organization_id: OUTRA }), opp(8, { won_at: null, is_sample: null }),
    ],
    contacts: [
      contato(1), contato(2, { address_zip: "01000-000", address_street: "Rua Inventada", address_number: "10", address_city: "São Paulo", address_state: "SP" }),
      contato(3), contato(4), contato(8), contato(7, { organization_id: OUTRA }),
    ],
    custom_field_definitions: [
      [CAMPO.fato, "opportunities", "select"], [CAMPO.data, "opportunities", "date"], [CAMPO.resp, "opportunities", "text"],
      [CAMPO.relacao, "opportunities", "select"], [CAMPO.contato_txt, "contacts", "text"], [CAMPO.lista, "opportunities", "multiselect"],
    ].map(([i, m, t]) => ({ id: i, organization_id: ORG, module: m, field_type: t, name: i === CAMPO.fato ? "fato_gerador" : `campo_${i.slice(-2)}` })),
    custom_field_values: [
      valor(1, id("a", 1), CAMPO.fato, "Nascimento"),
      valor(2, id("a", 1), CAMPO.data, "2026-10-20T00:00:00"),
      valor(3, id("a", 2), CAMPO.resp, "  Mãe Inventada "),
      valor(4, id("a", 2), CAMPO.relacao, "Mãe"),
      valor(5, id("b", 1), CAMPO.contato_txt, "Valor do contato", "contacts"),
      valor(6, id("a", 1), CAMPO.lista, ["A", " ", "B"]),
      valor(7, id("a", 7), CAMPO.fato, "Da outra org", "opportunities", OUTRA),
    ],
    signature_requests: [
      { id: id("d", 1), organization_id: ORG, opportunity_id: id("a", 1), status: "completed", sent_at: "2026-11-30T10:00:00+00:00", completed_at: "2026-12-01T15:00:00+00:00" },
      { id: id("d", 2), organization_id: ORG, opportunity_id: id("a", 2), status: "in_progress", sent_at: "2026-12-02T10:00:00+00:00", completed_at: null },
    ],
    signature_request_participants: [
      { id: id("9", 1), organization_id: ORG, request_id: id("d", 2), template_role: "contratante", status: "invited", signed_at: null },
      { id: id("9", 2), organization_id: ORG, request_id: id("d", 2), template_role: "responsavel", status: "signed", signed_at: "2026-12-02T16:00:00+00:00" },
      { id: id("9", 3), organization_id: OUTRA, request_id: id("d", 2), template_role: "intruso", status: "signed", signed_at: "2026-12-02T16:00:00+00:00" },
    ],
    message_threads: [
      { id: id("c", 1), organization_id: ORG, contact_id: id("b", 1), status: "open", merged_into_thread_id: null, last_message_at: null, created_at: "2026-12-01T00:00:00+00:00" },
      { id: id("c", 2), organization_id: ORG, contact_id: id("b", 1), status: "closed", merged_into_thread_id: null, last_message_at: "2026-12-05T00:00:00+00:00", created_at: "2026-12-01T00:00:00+00:00" },
    ],
    integration_audit_logs: [],
    ai_agents: [{
      id: "ag1", organization_id: ORG, is_enabled: true, agent_type: "support", updated_at: "2026-12-28T00:00:00Z",
      tool_settings: { read_documents: {
        groups: [
          { label: "um documento com foto", any_of: ["RG", "CNH"] },
          { label: "um comprovante de residência", any_of: ["COMPROVANTE_RESIDENCIA"] },
          { label: "a certidão de nascimento", any_of: ["CERTIDAO_NASCIMENTO"], when: { field: "fato_gerador", in: ["Nascimento"] } },
        ],
        reminders: [{ kind: "text", after_hours: 20 }, { kind: "template", after_hours: 24, template_id: id("7", 1) }, { kind: "handoff", after_hours: 240, summary: "x" }],
      } },
    }],
    document_types: [
      { id: "t-rg", code: "RG", name: "RG / Carteira de Identidade" }, { id: "t-cnh", code: "CNH", name: "CNH" },
      { id: "t-cr", code: "COMPROVANTE_RESIDENCIA", name: "Comprovante de residência" },
      { id: "t-cn", code: "CERTIDAO_NASCIMENTO", name: "Certidão de nascimento" }, { id: "t-ct", code: "CONTRATO", name: "Contrato" },
    ],
    documents: [
      doc(1, "contact", id("b", 1), "t-rg", { needs_review: true }),
      doc(2, "contact", id("b", 1), "t-cr", { needs_review: true, reviewed_at: "2026-12-30T10:00:00Z" }),
      doc(3, "contact", id("b", 1), "t-rg", { is_current: false }),
      doc(4, "contact", id("b", 1), "t-cn", { deleted_at: "2026-12-30T00:00:00Z" }),
      doc(5, "contact", id("b", 1), "t-cn", { is_sample: true }),
      doc(6, "opportunity", id("a", 1), "t-ct"),
      doc(7, "contact", id("b", 2), "t-cnh", { is_incomplete: true }),
      doc(8, "contact", id("b", 2), null, { is_current: null }),
      doc(9, "contact", id("b", 1), "t-cn", { organization_id: OUTRA }),
    ],
  };
}

function doc(n: number, entity_type: string, entity_id: string, document_type_id: string | null, x: Linha = {}) {
  return {
    id: id("6", n), organization_id: ORG, entity_type, entity_id, document_type_id, created_at: `2026-12-2${n % 10}T10:00:00Z`,
    needs_review: false, reviewed_at: null, is_incomplete: false, is_current: true, deleted_at: null, is_sample: false,
    storage_path: `org/arquivo-secreto-${n}.jpg`, file_name: `RG de Fulana ${n}.jpg`, ...x,
  };
}

/** Banco simulado. Grava só o que a função tem direito: registro de uso e "última vez usada". */
function banco(t = tabelas(), falha?: string) {
  const lidas: string[] = [], gravadas: string[] = [];
  const from = (nome: string) => {
    lidas.push(nome);
    let l = [...(t[nome] ?? [])];
    const resultado = () => (falha === nome ? { data: null, error: { message: "falhou com dado de cliente" } } : { data: l, error: null });
    const q = {
      select: () => q,
      eq: (c: string, v: unknown) => (l = l.filter((x) => x[c] === v), q),
      is: (c: string, v: unknown) => (l = l.filter((x) => (x[c] ?? null) === v), q),
      not: (c: string, _: string, v: unknown) => (l = l.filter((x) => x[c] !== v), q),
      in: (c: string, v: unknown[]) => (l = l.filter((x) => v.includes(x[c])), q),
      or: (f: string) => { const d = f.match(/^won_at\.gte\.(.+),won_at\.is\.null$/)![1]; l = l.filter((x) => !x.won_at || Date.parse(String(x.won_at)) >= Date.parse(d)); return q; },
      order: (c: string) => (l.sort((a, b) => String(a[c]).localeCompare(String(b[c]))), q),
      range: (a: number, b: number) => (l = l.slice(a, b + 1), q),
      maybeSingle: () => {
        const r = resultado();
        return Promise.resolve(r.error ? r : { data: l[0] ?? null, error: null });
      },
      then: (ok: (r: unknown) => unknown, erro?: (e: unknown) => unknown) => Promise.resolve(resultado()).then(ok, erro),
      insert: (linha: Linha) => { gravadas.push(`${nome}:insert`); t[nome] = [...(t[nome] ?? []), linha]; return Promise.resolve({ error: null }); },
      update: (mudanca: Linha) => ({
        eq: (c: string, v: unknown) => {
          gravadas.push(`${nome}:update:${Object.keys(mudanca).join(",")}`);
          t[nome] = (t[nome] ?? []).map((x) => (x[c] === v ? { ...x, ...mudanca } : x));
          return Promise.resolve({ error: null });
        },
      }),
    };
    return q;
  };
  return { db: { from } as Db, lidas, gravadas, t };
}

const abrir = (cifra: string) => cifra.startsWith("cifrado:") ? Promise.resolve(cifra.slice(8)) : Promise.reject(new Error("x"));

async function pedidoAssinado(corpo: unknown, ts: number) {
  const raw = JSON.stringify(corpo);
  const h = await signHeaders(SEGREDO, raw, ts);
  return new Request("http://local/data-export", {
    method: "POST", body: raw,
    headers: { "x-seialz-key-id": CHAVE, "x-seialz-timestamp": h["x-portal-timestamp"], "x-seialz-signature": h["x-portal-signature"] },
  });
}

async function pedir(corpo: unknown, opcoes: { chave?: string; segredo?: string; agora?: number; metodo?: string; b?: ReturnType<typeof banco> } = {}) {
  const raw = typeof corpo === "string" ? corpo : JSON.stringify(corpo);
  const b = opcoes.b ?? banco();
  const ts = opcoes.agora ?? AGORA;
  const h = await signHeaders(opcoes.segredo ?? SEGREDO, raw, ts);
  const req = new Request("http://local/data-export", {
    method: opcoes.metodo ?? "POST",
    headers: { "x-seialz-key-id": opcoes.chave ?? CHAVE, "x-seialz-timestamp": h["x-portal-timestamp"], "x-seialz-signature": h["x-portal-signature"] },
    body: opcoes.metodo === "GET" ? undefined : raw,
  });
  const r = await atender(req, { db: b.db, abrir, agora: AGORA });
  return { status: r.status, corpo: await r.json(), ...b };
}

Deno.test("recusa quem não é dono: sem chave, chave de outro formato, assinatura errada ou fora do horário", async () => {
  assertEquals((await pedir({ op: "resumo" }, { chave: "" })).status, 401);
  assertEquals((await pedir({ op: "resumo" }, { chave: "sd_nao-e-hex" })).status, 401);
  assertEquals((await pedir({ op: "resumo" }, { chave: "sd_99999999999999999999" })).status, 401);
  assertEquals((await pedir({ op: "resumo" }, { segredo: "outro-segredo-qualquer-com-32-letras" })).status, 401);
  // Chave de uma organização com a assinatura da outra.
  assertEquals((await pedir({ op: "resumo" }, { chave: CHAVE, segredo: SEGREDO_OUTRA })).status, 401);
  assertEquals((await pedir({ op: "resumo" }, { agora: AGORA - 301 })).status, 401);
  assertEquals((await pedir({ op: "resumo" }, { metodo: "GET" })).status, 405);
  const grande = await pedir(JSON.stringify({ op: "resumo", x: "a".repeat(200_001) }));
  assertEquals(grande.status, 401);
});

Deno.test("chave revogada ou vencida não entra; a antiga vale até o fim da troca", async () => {
  const revogada = banco();
  revogada.t.data_export_credentials[0].is_active = false;
  assertEquals((await pedir({ op: "resumo" }, { b: revogada })).status, 401);
  const vencida = banco();
  vencida.t.data_export_credentials[0].expires_at = iso(AGORA - 1);
  assertEquals((await pedir({ op: "resumo" }, { b: vencida })).status, 401);
  const futura = banco();
  futura.t.data_export_credentials[0].valid_from = iso(AGORA + 60);
  assertEquals((await pedir({ op: "resumo" }, { b: futura })).status, 401);
  // Chave criada há meio segundo, no mesmo segundo do pedido: já vale.
  const recente = banco();
  recente.t.data_export_credentials[0].valid_from = new Date(AGORA * 1000 + 500).toISOString();
  const r = await atender(await pedidoAssinado({ op: "resumo" }, Math.floor((AGORA * 1000 + 900) / 1000)), { db: recente.db, abrir, agora: (AGORA * 1000 + 900) / 1000 });
  assertEquals(r.status, 200);
  const trocando = banco();
  trocando.t.data_export_credentials[0].expires_at = iso(AGORA + 3600);
  assertEquals((await pedir({ op: "resumo" }, { b: trocando })).status, 200);
});

Deno.test("integração desligada ou com configuração quebrada não responde dados", async () => {
  const desligada = banco();
  desligada.t.organization_integrations[0].is_enabled = false;
  const r1 = await pedir({ op: "ganhas" }, { b: desligada });
  assertEquals([r1.status, r1.corpo], [403, { code: "integracao_desligada" }]);
  const r2 = await pedir({ op: "ganhas" }, { b: banco(tabelas({ ...CONFIG, contato: ["senha_gov"] })) });
  assertEquals([r2.status, r2.corpo], [409, { code: "configuracao_invalida" }]);
  const r3 = await pedir({ op: "ganhas" }, { b: banco(tabelas(null)) });
  assertEquals(r3.status, 409);
});

Deno.test("pedido fora do formato é recusado, não vira 'devolve tudo'", async () => {
  for (const corpo of ["{", [], { op: "tudo" }, { op: "ganhas", desde: "ontem" }, { op: "ganhas", ids: ["x"] }, { op: "ganhas", limite: 5 }, { op: "resumo", desde: "2026-12-01T00:00:00Z" }]) {
    assertEquals((await pedir(corpo)).status, 400, JSON.stringify(corpo));
  }
});

Deno.test("ganhas: só a organização da chave, só ganhas, sem exemplo e sem apagada", async () => {
  const r = await pedir({ op: "ganhas" });
  assertEquals(r.status, 200);
  assertEquals(r.corpo.vendas.map((v: Linha) => v.id), [id("a", 1), id("a", 2), id("a", 8)]);
  const outra = await pedir({ op: "ganhas" }, { chave: CHAVE_OUTRA, segredo: SEGREDO_OUTRA });
  assertEquals(outra.corpo.vendas.map((v: Linha) => v.id), [id("a", 7)]);
});

Deno.test("ganhas: formato completo de uma venda", async () => {
  const r = await pedir({ op: "ganhas" });
  const [v1, v2] = r.corpo.vendas;
  assertEquals(v1, {
    id: id("a", 1), status: "won", ganha_em: "2026-12-01T15:00:00+00:00",
    contato: { id: id("b", 1), nome: "Pessoa 1 Inventada", cpf: "90000000000", telefone: "+5511900000000", email: null, endereco: null },
    campos: { fato_gerador: "Nascimento", data_fato_gerador: "2026-10-20", responsavel_nome: null, responsavel_relacao: null },
    conversa_id: id("c", 1),
    contratos: [{ id: id("d", 1), status: "completed", enviado_em: "2026-11-30T10:00:00+00:00", concluido_em: "2026-12-01T15:00:00+00:00", assinantes: [] }],
  });
  assertEquals(v2.campos.responsavel_nome, "Mãe Inventada");
  assertEquals(v2.contato.endereco, { cep: "01000-000", logradouro: "Rua Inventada", numero: "10", complemento: null, bairro: null, cidade: "São Paulo", uf: "SP" });
  // O participante gravado com o id de outra organização não aparece.
  assertEquals(v2.contratos[0].assinantes, [
    { papel: "contratante", status: "invited", assinado_em: null },
    { papel: "responsavel", status: "signed", assinado_em: "2026-12-02T16:00:00+00:00" },
  ]);
});

Deno.test("só sai o que a organização marcou", async () => {
  const minima = { contato: ["nome"], contrato: false, conversa: false, campos: [{ chave: "extra", campo_id: CAMPO.contato_txt, modulo: "contacts", tipo: "text" }, { chave: "lista", campo_id: CAMPO.lista, modulo: "opportunities", tipo: "multiselect" }] };
  const r = await pedir({ op: "ganhas" }, { b: banco(tabelas(minima)) });
  assertEquals(r.corpo.vendas[0], {
    id: id("a", 1), status: "won", ganha_em: "2026-12-01T15:00:00+00:00",
    contato: { id: id("b", 1), nome: "Pessoa 1 Inventada" }, campos: { extra: "Valor do contato", lista: ["A", "B"] },
  });
  // Sem contrato nem conversa marcados, essas tabelas nem são lidas.
  for (const t of ["signature_requests", "message_threads"]) assert(!r.lidas.includes(t), t);
});

Deno.test("campo apagado ou trocado de tipo avisa em vez de responder em branco", async () => {
  const apagado = banco();
  apagado.t.custom_field_definitions = apagado.t.custom_field_definitions.filter((d) => d.id !== CAMPO.data);
  const r = await pedir({ op: "ganhas" }, { b: apagado });
  assertEquals([r.status, r.corpo], [409, { code: "campo_ausente", campo: "data_fato_gerador" }]);
  const trocado = banco();
  trocado.t.custom_field_definitions[0].field_type = "text";
  assertEquals((await pedir({ op: "ganhas" }, { b: trocado })).corpo, { code: "campo_ausente", campo: "fato_gerador" });
});

Deno.test("desde e ids: incremental, sem data de ganho entra, e ids pedidos voltam mesmo antigos", async () => {
  const r = await pedir({ op: "ganhas", desde: "2026-12-02T00:00:00Z" });
  assertEquals(r.corpo.vendas.map((v: Linha) => v.id), [id("a", 2), id("a", 8)]);
  const so = await pedir({ op: "ganhas", ids: [id("a", 1), id("a", 3), id("a", 7)], somente_ids: true });
  assertEquals(so.corpo.vendas.map((v: Linha) => v.id), [id("a", 1)]);
});

Deno.test("resumo: ganhas mais as pedidas, em qualquer situação", async () => {
  const r = await pedir({ op: "resumo", ids: [id("a", 4)] });
  assertEquals(r.corpo.vendas, [
    { id: id("a", 1), status: "won", ganha_em: "2026-12-01T15:00:00+00:00" },
    { id: id("a", 2), status: "won", ganha_em: "2026-12-02T15:00:00+00:00" },
    { id: id("a", 8), status: "won", ganha_em: "2026-12-09T00:00:00+00:00" },
    { id: id("a", 4), status: "lost", ganha_em: "2026-12-04T15:00:00+00:00" },
  ]);
});

Deno.test("só grava o registro de uso, sem dado de cliente", async () => {
  const r = await pedir({ op: "ganhas" });
  assertEquals(r.gravadas.sort(), ["data_export_credentials:update:last_used_at", "integration_audit_logs:insert"]);
  assertEquals(r.t.integration_audit_logs, [{ organization_id: ORG, integration_slug: "data-export", action: "read.ganhas", actor: CHAVE, details: { vendas: 3 } }]);
});

Deno.test("acima de 1000 vendas lê todas as páginas", async () => {
  const t = tabelas();
  t.opportunities = Array.from({ length: 2345 }, (_, i) => ({ id: id("a", i + 1), organization_id: ORG, status: "won", won_at: "2026-12-01T00:00:00Z", contact_id: null, deleted_at: null, is_sample: false }));
  const r = await pedir({ op: "ganhas" }, { b: banco(t) });
  assertEquals(r.corpo.vendas.length, 2345);
});

Deno.test("erro do banco não vaza a mensagem", async () => {
  const r = await pedir({ op: "ganhas" }, { b: banco(tabelas(), "contacts") });
  assertEquals([r.status, r.corpo], [500, { code: "internal_error" }]);
});

const COM_DOCS = { ...CONFIG, documentos: true, situacao_conversa: true };

Deno.test("documentos: só os atuais da organização, sem arquivo; falta pela regra do agente", async () => {
  const r = await pedir({ op: "ganhas" }, { b: banco(tabelas(COM_DOCS)) });
  const [v1, v2] = r.corpo.vendas;
  assertEquals(v1.documentos, {
    itens: [
      { tipo: "COMPROVANTE_RESIDENCIA", nome: "Comprovante de residência", de: "contato", recebido_em: "2026-12-22T10:00:00Z", a_conferir: false, conferido_em: "2026-12-30T10:00:00Z", so_um_lado: false },
      { tipo: "RG", nome: "RG / Carteira de Identidade", de: "contato", recebido_em: "2026-12-21T10:00:00Z", a_conferir: true, conferido_em: null, so_um_lado: false },
      { tipo: "CONTRATO", nome: "Contrato", de: "venda", recebido_em: "2026-12-26T10:00:00Z", a_conferir: false, conferido_em: null, so_um_lado: false },
    ].sort((a, b) => Date.parse(b.recebido_em) - Date.parse(a.recebido_em)),
    // Venda 1 é nascimento: a certidão entra na lista.
    faltando: ["a certidão de nascimento"],
  });
  // Venda 2 não tem fato gerador: a certidão não é pedida. CNH com um lado só não atende.
  assertEquals(v2.documentos.faltando, ["um documento com foto (falta o outro lado do CNH)", "um comprovante de residência"]);
  assertEquals(v2.documentos.itens.map((i: Linha) => i.nome), ["Sem tipo", "CNH"]);
  const texto = JSON.stringify(r.corpo);
  for (const proibido of ["storage_path", "arquivo-secreto", "Fulana", "file_name"]) assert(!texto.includes(proibido), proibido);
});

Deno.test("documentos sem agente configurado: lista sim, falta não", async () => {
  const b = banco(tabelas(COM_DOCS));
  b.t.ai_agents = [];
  const r = await pedir({ op: "ganhas" }, { b });
  assertEquals(r.corpo.vendas[0].documentos.faltando, null);
  assertEquals(r.corpo.vendas[0].documentos.itens.length, 3);
});

Deno.test("situação da conversa: com quem está, motivo, se a cliente espera e cobranças feitas", async () => {
  const t = tabelas(COM_DOCS);
  t.message_threads = [
    { id: id("c", 1), organization_id: ORG, contact_id: id("b", 1), status: "open", merged_into_thread_id: null, created_at: "2026-12-01T00:00:00Z",
      last_message_at: "2026-12-30T12:00:00Z", last_message_direction: "inbound", last_inbound_at: "2026-12-30T12:00:00Z",
      ai_agent_id: "ag1", ai_agent_released_at: "2026-12-29T00:00:00Z", ai_agent_release_reason: "EQUIPE ANALISA: saiu do emprego há mais de 12 meses",
      ai_doc_reminder_state: null },
    { id: id("c", 2), organization_id: ORG, contact_id: id("b", 2), status: "awaiting_client", merged_into_thread_id: null, created_at: "2026-12-01T00:00:00Z",
      last_message_at: "2026-12-30T09:00:00Z", last_message_direction: "outbound", last_inbound_at: "2026-12-28T09:00:00Z",
      ai_agent_id: "ag1", ai_agent_released_at: null, ai_agent_release_reason: null,
      ai_doc_reminder_state: { anchor: "2026-12-28T09:00:00Z", done: [0, 1], last_at: "2026-12-30T09:00:00Z" } },
    { id: id("c", 8), organization_id: ORG, contact_id: id("b", 8), status: "open", merged_into_thread_id: null, created_at: "2026-12-01T00:00:00Z",
      last_message_at: "2026-12-30T09:00:00Z", last_message_direction: "outbound", last_inbound_at: null,
      ai_agent_id: "ag1", ai_agent_released_at: "2026-12-20T00:00:00Z", ai_agent_release_reason: "contract_signed",
      ai_doc_reminder_state: { anchor: "x", done: [0], scope: "contract" } },
  ];
  const sem = await pedir({ op: "ganhas" }, { b: banco(t) });
  const [v1, v2, v8] = sem.corpo.vendas;
  assertEquals(v1.situacao_conversa, {
    status: "open", com: "equipe", passou_para_equipe_em: "2026-12-29T00:00:00Z", motivo: "texto",
    ultima_mensagem_de: "cliente", ultima_mensagem_em: "2026-12-30T12:00:00Z", esperando_desde: "2026-12-30T12:00:00Z", lembretes_documento: null,
  });
  assertEquals(v2.situacao_conversa, {
    status: "awaiting_client", com: "agente", passou_para_equipe_em: null, motivo: null,
    ultima_mensagem_de: "empresa", ultima_mensagem_em: "2026-12-30T09:00:00Z", esperando_desde: null,
    lembretes_documento: { feitos: 2, total: 2, ultimo_em: "2026-12-30T09:00:00Z" },
  });
  // Cobrança de contrato não conta como cobrança de documento.
  assertEquals([v8.situacao_conversa.motivo, v8.situacao_conversa.lembretes_documento], ["contract_signed", null]);
  // Texto do motivo só quando a organização marca.
  const com = await pedir({ op: "ganhas" }, { b: banco({ ...t, organization_integrations: tabelas({ ...COM_DOCS, motivo_texto: true }).organization_integrations }) });
  assertEquals(com.corpo.vendas[0].situacao_conversa.motivo_texto, "EQUIPE ANALISA: saiu do emprego há mais de 12 meses");
  assertEquals(com.corpo.vendas[2].situacao_conversa.motivo_texto, null);
  assert(!("motivo_texto" in v1.situacao_conversa));
});

Deno.test("sem as opções novas, nada de documento nem situação, e as tabelas nem são lidas", async () => {
  const r = await pedir({ op: "ganhas" });
  assert(!("documentos" in r.corpo.vendas[0]) && !("situacao_conversa" in r.corpo.vendas[0]));
  for (const tabela of ["documents", "ai_agents", "document_types"]) assert(!r.lidas.includes(tabela), tabela);
});

Deno.test("lerConfig recusa chave repetida, campo repetido, tipo desconhecido e excesso", () => {
  const c = (campos: unknown[]) => lerConfig({ ...CONFIG, campos });
  const um = CONFIG.campos[0];
  assertEquals(c([um, { ...um, campo_id: CAMPO.data }]), null);
  assertEquals(c([um, { ...um, chave: "outra" }]), null);
  assertEquals(c([{ ...um, tipo: "arquivo" }]), null);
  assertEquals(c([{ ...um, chave: "Maiuscula" }]), null);
  assertEquals(c([{ ...um, modulo: "documents" }]), null);
  assertEquals(c(Array.from({ length: 31 }, (_, i) => ({ ...um, chave: `c${i}`, campo_id: id("7", i) }))), null);
  assertEquals(lerConfig({ ...CONFIG, contrato: "sim" }), null);
  assertEquals(lerConfig({})?.campos, []);
});

Deno.test("converter: cada tipo no seu formato", () => {
  assertEquals(converter("date", "2026-10-20T03:00:00Z"), "2026-10-20");
  assertEquals(converter("date", "20/10/2026"), null);
  assertEquals(converter("number", "12.5"), 12.5);
  assertEquals(converter("number", ""), null);
  assertEquals(converter("boolean", "true"), true);
  assertEquals(converter("multiselect", "A"), ["A"]);
  assertEquals(converter("multiselect", []), null);
  assertEquals(converter("text", "  "), null);
  assertEquals(converter("select", { objeto: 1 }), null);
});

Deno.test("conversa aberta vem antes da mais recente; contratos do mais novo para o mais antigo", () => {
  const c = (i: number, status: string, last: string | null) => ({ id: id("c", i), contact_id: "x", status, last_message_at: last, created_at: "2026-01-01T00:00:00Z" });
  assertEquals(escolherConversa([c(1, "closed", "2026-12-09T00:00:00Z"), c(2, "open", "2026-12-01T00:00:00Z")]), id("c", 2));
  assertEquals(escolherConversa([]), null);
  const a = (i: number, enviado: string) => ({ id: id("d", i), opportunity_id: "o", status: "sent", sent_at: enviado, completed_at: null });
  assertEquals(contratos([a(1, "2026-12-01T00:00:00Z"), a(2, "2026-12-05T00:00:00Z")], []).map((x) => x.id), [id("d", 2), id("d", 1)]);
});

Deno.test("validarPedido normaliza ids e desde", () => {
  assertEquals(validarPedido({ op: "ganhas", ids: [id("A", 1), id("a", 1)], desde: "2026-12-01T00:00:00-03:00" }), {
    op: "ganhas", ids: [id("a", 1)], desde: "2026-12-01T03:00:00.000Z", somenteIds: false,
  });
});
