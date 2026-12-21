// HTML próprio dos modelos de e-mail na hora do envio: escape, links, descadastro, texto e tamanho.
import { assert, assertEquals, assertFalse } from "jsr:@std/assert";
import { fillHtml, finishCustomEmail, MAX_FINAL_HTML_BYTES } from "../supabase/functions/_shared/email-html.ts";
import { fillEmail, sendOrgEmail } from "../supabase/functions/_shared/email-send-core.ts";
import { encryptSecret } from "../supabase/functions/_shared/crypto.ts";

const ctx = (over: Record<string, unknown> = {}) => ({
  contact: { full_name: "Ana Paula Lima", first_name: null, email: "ana@exemplo.com.br" },
  opportunity: { title: "Caso Teste" }, owner: { full_name: "Bruno Reis" }, org: { name: "Empresa Exemplo" },
  custom: { trilha: "L-1", link: "https://exemplo.com.br/oferta?a=1&b=2" }, ...over,
});
const branding = { org_name: "Empresa Exemplo", footer_text: "Empresa Exemplo LTDA\nRua Fictícia, 100" };
const URL_SAIR = "https://projeto.supabase.co/functions/v1/email-unsubscribe?t=tok-1";

Deno.test("preenche os marcadores com o valor escapado", () => {
  const f = fillHtml('<h1>Olá, {{contact.first_name}}!</h1><p>{{custom.trilha}} — {{org.name}}</p>', ctx());
  assertEquals(f.html, "<h1>Olá, Ana!</h1><p>L-1 — Empresa Exemplo</p>");
  assertEquals(f.missing, []);
  const ataque = fillHtml("<p>{{contact.full_name}}</p>", ctx({ contact: { full_name: '"><script>alert(1)</script>' } }));
  assertEquals(ataque.html, "<p>&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;</p>");
});

Deno.test("marcador vazio no HTML entra em missing (o e-mail não sai)", () => {
  assertEquals(fillHtml("<p>{{custom.nada}}</p>", ctx()).missing, ["custom.nada"]);
  const e = fillEmail("Oi", "Texto", ctx(), "<p>{{custom.nada}}</p>");
  assertEquals(e.missing, ["custom.nada"]);
});

Deno.test("links que dependem de marcador: só esquemas seguros", () => {
  const ok = fillHtml('<a href="{{custom.link}}">Ver</a>', ctx());
  assertEquals(ok.html, '<a href="https://exemplo.com.br/oferta?a=1&amp;b=2">Ver</a>');
  assertEquals(ok.badLinks, []);
  for (const ruim of ["javascript:alert(1)", " jav\tascript:alert(1)", "JAVASCRIPT:x", "data:text/html,x", "vbscript:x"]) {
    const f = fillHtml('<a href="{{custom.link}}">Ver</a>', ctx({ custom: { link: ruim } }));
    assertEquals(f.badLinks.length, 1, ruim);
    assertFalse(/script:|data:/i.test(f.html), ruim);
  }
  // valor com entidade que decodifica para javascript:
  assertEquals(fillHtml('<a href="{{custom.link}}">x</a>', ctx({ custom: { link: "javascript&colon;alert(1)" } })).badLinks.length, 1);
  // src de imagem: só https
  assertEquals(fillHtml('<img src="{{custom.link}}">', ctx({ custom: { link: "http://inseguro.com/a.png" } })).badLinks.length, 1);
  // https sem host (o valor do contato pode quebrar o endereço)
  assertEquals(fillHtml('<a href="https://{{custom.link}}">x</a>', ctx({ custom: { link: "" } })).missing, ["custom.link"]);
  assertEquals(fillHtml('<a href="{{custom.link}}">x</a>', ctx({ custom: { link: "https://" } })).badLinks.length, 1);
  // link fixo (sem marcador) não é mexido aqui: já foi limpo no salvamento
  assertEquals(fillHtml('<a href="https://fixo.com">x</a>', ctx()).html, '<a href="https://fixo.com">x</a>');
});

Deno.test("auditoria da Fase 1: title ou texto com 'href=\"' não escondem um link com marcador", () => {
  const js = ctx({ custom: { link: "javascript:alert(document.domain)" } });
  const viaTitle = fillHtml('<a title=" src=" href="{{custom.link}}">x</a>', js);
  assertEquals(viaTitle.badLinks.length, 1);
  assertFalse(viaTitle.html.includes("javascript:"));
  const viaTexto = fillHtml('<p>veja href="</p><a href="{{custom.link}}">x</a><p>"</p>', js);
  assertEquals(viaTexto.badLinks.length, 1);
  assertFalse(viaTexto.html.includes("javascript:"));
});

Deno.test("auditoria da Fase 1: um valor com marcador não é preenchido de novo (nem em link)", () => {
  const f = fillHtml('<a href="https://site.com/p?e={{custom.x}}">{{custom.x}}</a>', ctx({ custom: { x: "{{contact.email}}" } }));
  assertEquals(f.html, '<a href="https://site.com/p?e={{contact.email}}">{{contact.email}}</a>');
});

Deno.test("descadastro: marcador vira o link; valor do contato não engana a checagem", () => {
  const f = fillHtml('<p>Oi</p><a href="{{unsubscribe_url}}">Sair</a></body>', ctx());
  const r = finishCustomEmail({ filled: f, body: "Oi", branding, unsubscribeUrl: URL_SAIR });
  assert(r.html.includes(`<a href="${URL_SAIR}">Sair</a>`));
  assertFalse(r.html.includes("Não quero mais receber estes e-mails"), "não duplica o bloco");
  // contato com o texto do marcador no nome: não conta como descadastro
  const g = fillHtml("<p>{{contact.full_name}}</p></body>", ctx({ contact: { full_name: "{{unsubscribe_url}}" } }));
  const r2 = finishCustomEmail({ filled: g, body: "Oi", branding, unsubscribeUrl: URL_SAIR });
  assert(r2.html.includes("<p>{{unsubscribe_url}}</p>"), "o nome aparece literal");
  assert(r2.html.includes("Não quero mais receber estes e-mails"), "o bloco padrão entra");
});

Deno.test("marketing sem o marcador: bloco padrão antes de </body>, com o rodapé da org", () => {
  const f = fillHtml("<html><body><p>Oi</p></body></html>", ctx());
  const r = finishCustomEmail({ filled: f, body: "Oi", branding, unsubscribeUrl: URL_SAIR });
  assert(/Rua Fictícia, 100<br><br><a href="[^"]+" style="color:#6b7280">Não quero mais receber estes e-mails<\/a><\/div><\/body><\/html>$/.test(r.html), r.html);
  const semBody = finishCustomEmail({ filled: fillHtml("<p>Oi</p>", ctx()), body: "Oi", branding, unsubscribeUrl: URL_SAIR });
  assert(semBody.html.endsWith("Não quero mais receber estes e-mails</a></div>"));
});

Deno.test("não é marketing: o link do descadastro some e nada é acrescentado", () => {
  const f = fillHtml('<p>Oi</p><p><a href="{{unsubscribe_url}}" style="color:#999">Sair da lista</a></p>', ctx());
  const r = finishCustomEmail({ filled: f, body: "Oi", branding, unsubscribeUrl: null });
  assertEquals(r.html, "<p>Oi</p><p></p>");
});

Deno.test("parte em texto segue a regra do e-mail padrão", () => {
  const f = fillHtml("<p>x</p>", ctx());
  assertEquals(finishCustomEmail({ filled: f, body: "Olá Ana", branding, unsubscribeUrl: URL_SAIR }).text,
    `Olá Ana\n\nEmpresa Exemplo LTDA\nRua Fictícia, 100\n\nPara não receber mais: ${URL_SAIR}`);
  assertEquals(finishCustomEmail({ filled: f, body: "Olá Ana", branding: {}, unsubscribeUrl: null }).text, "Olá Ana");
});

Deno.test("tamanho final medido em bytes depois de preencher", () => {
  const grande = fillHtml(`<p>${"é".repeat(MAX_FINAL_HTML_BYTES / 2)}</p>`, ctx());
  assert(finishCustomEmail({ filled: grande, body: "x", branding: {}, unsubscribeUrl: null }).tooLarge);
  assertFalse(finishCustomEmail({ filled: fillHtml("<p>x</p>", ctx()), body: "x", branding: {}, unsubscribeUrl: null }).tooLarge);
});

// ===== sendOrgEmail com HTML próprio (Supabase e Resend falsos) =====
Deno.env.set("META_TOKEN_ENCRYPTION_KEY", "chave-de-teste-do-golden-0123456789abcdef");
Deno.env.set("SUPABASE_URL", "https://projeto.supabase.co");
async function enviar(html: string, isMarketing: boolean, contactOver: Record<string, unknown> = {}) {
  const log: Array<{ table: string; op: string; payload: Record<string, unknown> }> = [];
  const rows: Record<string, unknown> = {
    organization_email_settings: { status: "connected", from_email: "contato@exemplo.com.br", from_name: "Equipe", ...branding },
    organizations: { name: "Empresa Exemplo" },
    organization_email_secrets: { auth_type: "api_key", api_key_encrypted: await encryptSecret("re_teste") },
    contacts: { full_name: "Ana Paula Lima", email: "ana@exemplo.com.br", ...contactOver },
  };
  // deno-lint-ignore no-explicit-any
  const from = (table: string): any => {
    let op = "select";
    const b = {
      select: () => b, eq: () => b, in: () => b,
      insert: (p: Record<string, unknown>) => { op = "insert"; log.push({ table, op, payload: p }); return b; },
      update: (p: Record<string, unknown>) => { op = "update"; log.push({ table, op, payload: p }); return b; },
      maybeSingle: () => Promise.resolve({ data: rows[table] ?? null, error: null }),
      single: () => Promise.resolve({ data: op === "insert" ? { id: "msg-1", unsubscribe_token: "tok-1" } : null, error: null }),
      then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: [], error: null }).then(ok),
    };
    return b;
  };
  let enviado: Record<string, unknown> | null = null;
  const original = globalThis.fetch;
  globalThis.fetch = ((_u: string, init: RequestInit) => { enviado = JSON.parse(String(init.body)); return Promise.resolve(new Response('{"id":"re-1"}')); }) as typeof fetch;
  try {
    const r = await sendOrgEmail({ from, rpc: () => Promise.resolve({ data: null }) }, {
      organization_id: "o", contact_id: "c", to_email: "ana@exemplo.com.br", is_marketing: isMarketing,
      subject: "Oi {{contact.first_name}}", body: "Texto para {{contact.first_name}}", html, tag: "manual",
    });
    return { r, enviado: enviado as Record<string, any> | null, log };
  } finally { globalThis.fetch = original; }
}

Deno.test("envio com HTML próprio: manda o HTML preenchido, o texto, o cabeçalho e registra igual", async () => {
  const { r, enviado, log } = await enviar('<html><body><h1>Oi {{contact.first_name}}</h1><a href="{{unsubscribe_url}}">Sair</a></body></html>', true);
  assert(r.ok);
  assertEquals(enviado!.html, `<html><body><h1>Oi Ana</h1><a href="${URL_SAIR}">Sair</a></body></html>`);
  assertEquals(enviado!.text, `Texto para Ana\n\nEmpresa Exemplo LTDA\nRua Fictícia, 100\n\nPara não receber mais: ${URL_SAIR}`);
  assertEquals(enviado!.headers["List-Unsubscribe"], `<${URL_SAIR}>`);
  assertEquals(log.find((l) => l.table === "activities")!.payload.body, "Texto para Ana", "linha do tempo continua com o texto");
});

Deno.test("envio com HTML próprio: link perigoso ou marcador vazio não sai, e nada é registrado", async () => {
  const link = await enviar('<a href="{{contact.full_name}}">x</a>', false, { full_name: "javascript:alert(1)" });
  assertEquals(link.r, { ok: false, status: "skipped", reason: 'link inválido depois de preencher: href="{{contact.full_name}}"' });
  assertEquals(link.enviado, null);
  assertEquals(link.log.length, 0);
  const vazio = await enviar("<p>{{custom.nada}}</p>", false);
  assertEquals(vazio.r, { ok: false, status: "skipped", reason: "variável sem valor: custom.nada" });
});

Deno.test("envio com HTML próprio: grande demais depois de preencher falha com motivo", async () => {
  const { r, enviado, log } = await enviar(`<p>${"a".repeat(MAX_FINAL_HTML_BYTES)}</p>`, false);
  assertEquals(r, { ok: false, status: "failed", reason: "HTML do modelo grande demais depois de preenchido (limite de 90 KB)" });
  assertEquals(enviado, null);
  assertEquals(log.at(-1), { table: "email_messages", op: "update", payload: { status: "failed", error: "HTML do modelo grande demais depois de preenchido (limite de 90 KB)" } });
});
