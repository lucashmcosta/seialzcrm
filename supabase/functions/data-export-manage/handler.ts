// Gestão da saída de dados, chamada pela tela de Integrações.
// Só quem tem can_manage_integrations na organização. O segredo é gerado aqui, mostrado uma vez e guardado cifrado.
import { type DefinicaoCompleta, lerConfig, montarConfig, SLUG } from "../_shared/data-export/logic.ts";

// deno-lint-ignore no-explicit-any
export type Db = { from: (tabela: string) => any };
export type Dependencias = {
  db: Db;
  /** Devolve o id interno (users.id) de quem chamou, ou null se o token não vale. */
  usuario: (req: Request) => Promise<string | null>;
  cifrar: (segredo: string) => Promise<string>;
  endereco: string;
  agora?: () => Date;
  aleatorio?: (n: number) => Uint8Array;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const TROCA_HORAS = 24;

export const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (status: number, corpo: unknown) =>
  new Response(JSON.stringify(corpo), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");

async function podeGerenciar(db: Db, userId: string, org: string): Promise<boolean> {
  const { data: vinculo } = await db.from("user_organizations").select("permission_profile_id")
    .eq("user_id", userId).eq("organization_id", org).eq("is_active", true).maybeSingle();
  if (!vinculo?.permission_profile_id) return false;
  const { data: perfil } = await db.from("permission_profiles").select("permissions").eq("id", vinculo.permission_profile_id).maybeSingle();
  return (perfil?.permissions as Record<string, unknown> | null)?.can_manage_integrations === true;
}

export async function atender(req: Request, d: Dependencias): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });
  const db = d.db;
  const agora = d.agora?.() ?? new Date();
  const aleatorio = d.aleatorio ?? ((n: number) => crypto.getRandomValues(new Uint8Array(n)));
  try {
    const userId = await d.usuario(req);
    if (!userId) return json(401, { error: "invalid_authorization" });
    const corpo = await req.json().catch(() => null) as Record<string, unknown> | null;
    const org = typeof corpo?.organization_id === "string" ? corpo.organization_id : "";
    const acao = corpo?.action;
    if (!UUID.test(org)) return json(400, { error: "organization_id_required" });
    if (!await podeGerenciar(db, userId, org)) return json(403, { error: "can_manage_integrations_required" });

    const { data: integracao } = await db.from("admin_integrations").select("id").eq("slug", SLUG).maybeSingle();
    if (!integracao) return json(404, { error: "integration_not_found" });
    const { data: conexao } = await db.from("organization_integrations").select("id, is_enabled, config_values")
      .eq("organization_id", org).eq("integration_id", integracao.id).maybeSingle();
    const auditar = (action: string, details: Record<string, unknown>) =>
      db.from("integration_audit_logs").insert({ organization_id: org, integration_slug: SLUG, action, actor: userId, details }).then(() => {}, () => {});

    if (acao === "status") {
      const { data: chaves, error } = await db.from("data_export_credentials")
        .select("key_id, valid_from, expires_at, last_used_at, created_at")
        .eq("organization_id", org).eq("is_active", true).order("created_at", { ascending: false });
      if (error) throw new Error("data_export_credentials");
      const vivas = (chaves ?? []).filter((c: { expires_at: string | null }) => !c.expires_at || Date.parse(c.expires_at) > agora.getTime());
      return json(200, {
        endereco: d.endereco,
        conexao: conexao ? { is_enabled: conexao.is_enabled, config: lerConfig(conexao.config_values) } : null,
        chaves: vivas.map((c: Record<string, unknown>) => ({
          key_id: c.key_id, criada_em: c.created_at, valida_ate: c.expires_at, ultimo_uso_em: c.last_used_at,
        })),
      });
    }

    if (acao === "salvar") {
      const { data: definicoes, error } = await db.from("custom_field_definitions").select("id, module, field_type, name, label")
        .eq("organization_id", org);
      if (error) throw new Error("custom_field_definitions");
      const r = montarConfig(corpo?.config, definicoes as DefinicaoCompleta[]);
      if ("erro" in r) return json(400, { error: r.erro });
      const mudanca = { config_values: r.config, connected_by_user_id: userId };
      const { error: e2 } = conexao
        ? await db.from("organization_integrations").update(mudanca).eq("id", conexao.id)
        : await db.from("organization_integrations").insert({
          ...mudanca, organization_id: org, integration_id: integracao.id, is_enabled: true, connected_at: agora.toISOString(),
        });
      if (e2) throw new Error("organization_integrations");
      await auditar("config.saved", { contato: r.config.contato, contrato: r.config.contrato, conversa: r.config.conversa, campos: r.config.campos.map((c) => c.chave) });
      return json(200, { ok: true, config: r.config });
    }

    if (acao === "gerar_chave") {
      if (!conexao) return json(409, { error: "save_config_first" });
      const keyId = `sd_${hex(aleatorio(10))}`;
      const segredo = hex(aleatorio(32));
      const cifra = await d.cifrar(segredo);
      // A chave anterior continua valendo por um tempo, para o outro sistema trocar sem parar.
      const ate = new Date(agora.getTime() + TROCA_HORAS * 3600_000).toISOString();
      const { error: e1 } = await db.from("data_export_credentials").update({ expires_at: ate })
        .eq("organization_id", org).eq("is_active", true).is("expires_at", null);
      if (e1) throw new Error("data_export_credentials");
      const { error: e2 } = await db.from("data_export_credentials").insert({
        organization_id: org, key_id: keyId, secret_ciphertext: cifra, created_by_user_id: userId, valid_from: agora.toISOString(),
      });
      if (e2) throw new Error("data_export_credentials");
      await auditar("credential.created", { key_id: keyId });
      return json(200, { ok: true, key_id: keyId, segredo, anterior_vale_ate: ate });
    }

    if (acao === "revogar_chave") {
      const keyId = typeof corpo?.key_id === "string" ? corpo.key_id : "";
      if (!keyId) return json(400, { error: "key_id_required" });
      const { error } = await db.from("data_export_credentials").update({ is_active: false, expires_at: agora.toISOString() })
        .eq("organization_id", org).eq("key_id", keyId);
      if (error) throw new Error("data_export_credentials");
      await auditar("credential.revoked", { key_id: keyId });
      return json(200, { ok: true });
    }

    return json(400, { error: "unknown_action" });
  } catch (e) {
    console.error("[data-export-manage] internal_error", (e as Error).message.slice(0, 40));
    return json(500, { error: "internal_error" });
  }
}
