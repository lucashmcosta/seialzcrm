// Inline do CSS no salvamento: a fonte e as cores do <style> passam para os elementos (o Gmail ignora o <body> e
// fontes da web), sem perder o @import nem o @media, e sem deixar de passar pela limpeza.
import { assert, assertEquals, assertFalse } from "jsr:@std/assert";
import { inlineCss } from "../supabase/functions/_shared/email-html-inline.ts";
import { limparHtmlDoModelo } from "../supabase/functions/_shared/email-html-sanitize.ts";
import { saveTemplate } from "../supabase/functions/email-settings/templates.ts";
import { CONSTRUTORES } from "./fixtures/email-construtores.ts";

const TESTE = `<!doctype html><html><head><meta charset="utf-8"><style>@import url('https://fonts.googleapis.com/css2?family=Lora:wght@400;700&display=swap'); body{margin:0;background:#f3f1ec;font-family:'Lora',Georgia,serif;color:#222} .btn a{background:#1f3a2e;color:#ffffff !important;padding:12px 22px} @media only screen and (max-width:600px){.c{width:100% !important}}</style></head><body><table class="c" width="600"><tr><td><h1 style="font-size:24px">Olá, {{contact.first_name}}!</h1><p class="btn"><a href="https://seialz.com">Botão</a></p></td></tr></table></body></html>`;

/** O mesmo caminho do salvamento: limpa, faz o inline e limpa de novo. */
function salvar(html: string): string {
  const r = limparHtmlDoModelo(html);
  if (!r.ok) throw new Error(r.erros.join(" | "));
  const r2 = limparHtmlDoModelo(inlineCss(r.html));
  if (!r2.ok) throw new Error(r2.erros.join(" | "));
  return r2.html;
}

Deno.test("a fonte do <body> vai para um contêiner por dentro, e as regras de classe para os elementos", () => {
  const h = salvar(TESTE);
  assert(h.includes(`<div class="seialz-corpo" style="font-family: 'Lora',Georgia,serif; color: #222;">`), h);
  assert(/<a href="https:\/\/seialz\.com" style="[^"]*background: #1f3a2e[^"]*color: #ffffff !important/.test(h), h);
  assert(h.includes("@import url('https://fonts.googleapis.com/css2?family=Lora"), "o @import continua (Apple Mail, iPhone)");
  assert(h.includes("@media only screen and (max-width:600px)"), "o @media continua (celular)");
  assert(h.includes("Olá, {{contact.first_name}}!"), "marcador intacto");
});

Deno.test("salvar de novo não aninha outro contêiner nem muda o HTML", () => {
  const uma = salvar(TESTE);
  const duas = salvar(uma);
  assertEquals(duas, uma);
  assertEquals(duas.split('class="seialz-corpo"').length - 1, 1);
});

Deno.test("sem fonte nem cor no <body>, não cria contêiner", () => {
  const h = salvar("<html><head><style>.x{color:red}</style></head><body><p class=\"x\">a</p></body></html>");
  assertFalse(h.includes("seialz-corpo"));
  assert(h.includes('<p class="x" style="color: red;">a</p>'), h);
});

Deno.test("e-mails dos 4 construtores continuam passando, estáveis, depois do inline", () => {
  for (const [nome, html] of Object.entries(CONSTRUTORES)) {
    const uma = salvar(html);
    assertEquals(salvar(uma), uma, nome);
  }
});

Deno.test("o inline não abre brecha: o resultado passa pela limpeza inteira", () => {
  // regra com url() http no <style> já é recusada antes do inline
  assertFalse(limparHtmlDoModelo("<style>.a{background:url(http://x.com/a.png)}</style><p class=\"a\">x</p>").ok);
  // o inline copia só o que a limpeza já aceitou; style com marcador continua recusado
  assertFalse(limparHtmlDoModelo("<style>.a{color:{{contact.first_name}}}</style><p class=\"a\">x</p>").ok);
});

Deno.test("save_template grava o HTML com o inline aplicado", async () => {
  let gravado: Record<string, unknown> | null = null;
  // deno-lint-ignore no-explicit-any
  const from = (_t: string): any => {
    const b = {
      select: () => b, eq: () => b, is: () => b,
      insert: (p: Record<string, unknown>) => { gravado = p; return b; },
      single: () => Promise.resolve({ data: { id: "novo" }, error: null }),
    };
    return b;
  };
  const r = await saveTemplate({ from }, "00000000-0000-0000-0000-00000000000a", null,
    { name: "T", subject: "S", body: "Texto", is_marketing: false, html: TESTE }, (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s }));
  assertEquals(r.status, 200);
  assert(String(gravado!.html).includes('class="seialz-corpo"'));
});
