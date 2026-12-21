// Invariante do HTML próprio: modelo SEM html gera exatamente o e-mail de antes, byte a byte.
// A referência (tests/fixtures/email-golden.json) foi gravada com o código de antes do HTML próprio:
//   UPDATE_GOLDEN=1 deno test -A tests/email-golden.test.ts
// Sem UPDATE_GOLDEN, o teste compara: o JSON enviado à Resend, email_messages e activities, e o renderEmail puro.
import { assertEquals } from "jsr:@std/assert";
import { renderEmail } from "../supabase/functions/_shared/email-resend.ts";
import { sendOrgEmail } from "../supabase/functions/_shared/email-send-core.ts";
import { encryptSecret } from "../supabase/functions/_shared/crypto.ts";

const GOLDEN = new URL("./fixtures/email-golden.json", import.meta.url);
const ORG = "00000000-0000-0000-0000-00000000000a", CONTACT = "00000000-0000-0000-0000-00000000000c";
const OPP = "00000000-0000-0000-0000-00000000000e", OWNER = "00000000-0000-0000-0000-00000000000f";
Deno.env.set("META_TOKEN_ENCRYPTION_KEY", "chave-de-teste-do-golden-0123456789abcdef");
Deno.env.set("SUPABASE_URL", "https://projeto-teste.supabase.co");

const BRANDINGS = {
  completo: { from_name: "Equipe Exemplo", brand_color: "#0f766e", logo_url: "https://cdn.exemplo.com.br/logo.png", footer_text: "Empresa Exemplo LTDA\nRua Fictícia, 100" },
  sem_logo: { from_name: null, brand_color: "javascript:x", logo_url: "http://inseguro.com/l.png", footer_text: null },
  vazio: {},
};
const BODIES = {
  simples: "Olá {{contact.first_name}}, tudo bem?",
  rico: "Oi {{contact.first_name}} <b>negrito</b> & \"aspas\"\nlinha 2\n\nVeja https://exemplo.com/a?x=1&y=2. Fim.\n\n\nAss: {{owner.first_name}}, {{org.name}} — {{custom.trilha}}",
};

/** Supabase falso: devolve as linhas configuradas e registra inserts e updates. */
function fakeAdmin(rows: Record<string, unknown>, log: unknown[]) {
  // deno-lint-ignore no-explicit-any
  const builder = (table: string): any => {
    let op: "select" | "insert" | "update" = "select";
    let payload: unknown = null;
    const b = {
      select: () => b, eq: () => b, in: () => b, is: () => b,
      insert: (p: unknown) => { op = "insert"; payload = p; log.push({ table, op, payload: norm(p) }); return b; },
      update: (p: unknown) => { op = "update"; payload = p; log.push({ table, op, payload: norm(p) }); return b; },
      maybeSingle: () => Promise.resolve({ data: rows[table] ?? null, error: null }),
      single: () => Promise.resolve({ data: op === "insert" && table === "email_messages" ? { id: "msg-1", unsubscribe_token: "tok-1" } : rows[table] ?? null, error: null }),
      then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: table === "custom_field_values" ? rows[table] ?? [] : null, error: null }).then(ok),
    };
    void payload;
    return b;
  };
  return { from: builder, rpc: () => Promise.resolve({ data: null, error: null }) };
}
const norm = (p: unknown) => JSON.parse(JSON.stringify(p, (k, v) => (["sent_at", "occurred_at"].includes(k) ? "<agora>" : v)));

async function rodarEnvio(branding: Record<string, unknown>, body: string, isMarketing: boolean, inbound: boolean) {
  const log: unknown[] = [];
  const rows = {
    organization_email_settings: { organization_id: ORG, status: "connected", from_email: "contato@exemplo.com.br", reply_to: "time@exemplo.com.br",
      inbound_enabled: inbound, inbound_address: inbound ? "respostas@in.exemplo.com.br" : null, ...branding },
    organizations: { name: "Empresa Exemplo" },
    organization_email_secrets: { auth_type: "api_key", api_key_encrypted: await encryptSecret("re_teste") },
    contacts: { full_name: "Ana Paula Lima", first_name: null, email: "ana@exemplo.com.br", phone: null },
    opportunities: { title: "Caso Teste", amount: 1500, currency: "BRL" },
    users: { full_name: "Bruno Reis", first_name: "Bruno" },
    custom_field_values: [{ record_id: CONTACT, value: "L-1", custom_field_definitions: { name: "trilha" } }],
  };
  let enviado: unknown = null;
  const fetchOriginal = globalThis.fetch;
  globalThis.fetch = ((_url: string, init: RequestInit) => { enviado = JSON.parse(String(init.body)); return Promise.resolve(new Response(JSON.stringify({ id: "re-1" }))); }) as typeof fetch;
  try {
    const r = await sendOrgEmail(fakeAdmin(rows, log), {
      organization_id: ORG, contact_id: CONTACT, opportunity_id: OPP, owner_user_id: OWNER, to_email: "ana@exemplo.com.br",
      is_marketing: isMarketing, subject: "Assunto para {{contact.first_name}}", body, template_id: "tpl-1", tag: "cadence",
    });
    return { resultado: r, enviado, log };
  } finally { globalThis.fetch = fetchOriginal; }
}

async function gerar() {
  const out: Record<string, unknown> = {};
  for (const [bn, b] of Object.entries(BRANDINGS)) {
    for (const [cn, c] of Object.entries(BODIES)) {
      for (const mk of [false, true]) {
        const k = `${bn}|${cn}|${mk ? "marketing" : "operacional"}`;
        out[`render|${k}`] = renderEmail({ body: c, branding: { ...b, org_name: "Empresa Exemplo" }, unsubscribeUrl: mk ? "https://x/u?t=1&a=2" : null });
        out[`envio|${k}`] = await rodarEnvio(b, c, mk, false);
      }
    }
  }
  out["envio|completo|simples|operacional|inbound"] = await rodarEnvio(BRANDINGS.completo, BODIES.simples, false, true);
  return out;
}

Deno.test("sem HTML próprio, o e-mail é idêntico ao de antes (golden)", async () => {
  const atual = await gerar();
  if (Deno.env.get("UPDATE_GOLDEN") === "1") {
    await Deno.writeTextFile(GOLDEN, JSON.stringify(atual, null, 1) + "\n");
    return;
  }
  const referencia = JSON.parse(await Deno.readTextFile(GOLDEN));
  assertEquals(Object.keys(atual).sort(), Object.keys(referencia).sort());
  for (const k of Object.keys(referencia)) assertEquals(atual[k], referencia[k], k);
});
