// Inline do CSS no salvamento, sempre a partir do código da pessoa (html_source): a fonte e as cores do <style>
// passam para os elementos (o Gmail ignora o <body> e fontes da web), sem perder o @import nem o @media, e o
// resultado passa pela limpeza inteira de novo.
import { assert, assertEquals, assertFalse } from "jsr:@std/assert";
import { inlineCss } from "../supabase/functions/_shared/email-html-inline.ts";
import { limparHtmlDoModelo } from "../supabase/functions/_shared/email-html-sanitize.ts";
import { saveTemplate } from "../supabase/functions/email-settings/templates.ts";
import { CONSTRUTORES } from "./fixtures/email-construtores.ts";

const TESTE = (body = "font-family:'Lora',Georgia,serif;color:#222", extra = "") =>
  `<!doctype html><html><head><meta charset="utf-8"><style>@import url('https://fonts.googleapis.com/css2?family=Lora:wght@400;700&display=swap'); body{margin:0;background:#f3f1ec;${body}} .btn a{background:#1f3a2e;color:#ffffff !important;padding:12px 22px} @media only screen and (max-width:600px){.c{width:100% !important}}${extra}</style></head><body><table class="c" width="600"><tr><td><h1 style="font-size:24px">Olá, {{contact.first_name}}!</h1><p class="btn"><a href="https://seialz.com">Botão</a></p><a href="{{unsubscribe_url}}">Sair</a></td></tr></table></body></html>`;

/** O caminho do salvamento: limpa o código da pessoa, faz o inline e limpa de novo. */
function salvar(fonte: string): { source: string; html: string } {
  const r = limparHtmlDoModelo(fonte);
  if (!r.ok) throw new Error(r.erros.join(" | "));
  const i = inlineCss(r.html);
  if (i.html === null) throw new Error(i.motivo);
  const r2 = limparHtmlDoModelo(i.html);
  if (!r2.ok) throw new Error(r2.erros.join(" | "));
  return { source: r.html, html: r2.html };
}

Deno.test("a fonte do <body> vai para um contêiner por dentro, e as regras de classe para os elementos", () => {
  const { html } = salvar(TESTE());
  assert(html.includes(`<div class="seialz-corpo" style="font-family: 'Lora',Georgia,serif; color: #222;">`), html);
  assert(/<a href="https:\/\/seialz\.com" style="[^"]*background: #1f3a2e[^"]*color: #ffffff !important/.test(html), html);
  assert(html.includes("@import url('https://fonts.googleapis.com/css2?family=Lora"), "o @import continua (Apple Mail, iPhone)");
  assert(html.includes("@media only screen and (max-width:600px)"), "o @media continua (celular)");
  assert(html.includes("Olá, {{contact.first_name}}!") && html.includes('href="{{unsubscribe_url}}"'), "marcadores intactos");
});

Deno.test("auditoria: editar o CSS depois de salvar muda o e-mail (o inline parte sempre do código da pessoa)", () => {
  const primeiro = salvar(TESTE());
  // o editor mostra primeiro.source (sem inline); a pessoa troca a fonte e a cor
  const editado = salvar(primeiro.source.replace("font-family:'Lora',Georgia,serif;color:#222", "font-family:Arial,sans-serif;color:#f00"));
  assert(editado.html.includes('style="font-family: Arial,sans-serif; color: #f00;"'), editado.html);
  assertFalse(editado.html.includes("Georgia,serif; color: #222"));
  // salvar de novo o mesmo código dá o mesmo resultado
  assertEquals(salvar(primeiro.source).html, primeiro.html);
  assertFalse(primeiro.source.includes("seialz-corpo"), "o código guardado não tem o contêiner");
});

Deno.test("auditoria: regras de div no <style> não atingem o contêiner", () => {
  const { html } = salvar(TESTE(undefined, " div{padding:10px;border:1px solid red}"));
  assert(html.includes(`<div class="seialz-corpo" style="font-family: 'Lora',Georgia,serif; color: #222;">`), html);
});

Deno.test("auditoria: fonte do <body> com aspas, ';' ou '>' não quebra o contêiner", () => {
  const { html } = salvar(TESTE(`font-family:'a;b', serif; color:red`));
  assert(html.includes(`style="font-family: 'a;b', serif; color: red;"`), html);
  const gt = salvar(TESTE(`font-family:'a>b', serif`));
  assert(gt.html.includes(`style="font-family: 'a&gt;b', serif;"`), gt.html);
});

Deno.test("auditoria: um '{{' sem fechamento no texto não deixa elementos sem estilo", () => {
  const { html } = salvar(`<html><head><style>.q{color:#0a0}</style></head><body><p>abre {{ aqui</p><p class="q">meio</p><p>fecha }}</p></body></html>`);
  assert(html.includes('<p class="q" style="color: #0a0;">meio</p>'), html);
});

Deno.test("e-mails dos 4 construtores: inline estável a partir do código", () => {
  for (const [nome, html] of Object.entries(CONSTRUTORES)) {
    const uma = salvar(html);
    assertEquals(salvar(uma.source).html, uma.html, nome);
  }
});

Deno.test("sem fonte nem cor no <body>, não cria contêiner", () => {
  const { html } = salvar("<html><head><style>.x{color:red}</style></head><body><p class=\"x\">a</p></body></html>");
  assertFalse(html.includes("seialz-corpo"));
  assert(html.includes('<p class="x" style="color: red;">a</p>'), html);
});

Deno.test("auditoria: CSS patológico é pulado rápido (não estoura a CPU da edge)", () => {
  // o caso da auditoria (3 s sem o teto): 300 regras com 2 seletores, 1.700 parágrafos aninhados
  const seletores = Array.from({ length: 300 }, (_, i) => `div div div div p.a.b:not(.z${i}) > * , .c${i} p {color:#${100000 + i}}`).join(" ");
  const corpo = "<div>".repeat(200) + "<p class='a b c'>x</p>".repeat(1500) + "</div>".repeat(200);
  const t0 = performance.now();
  const r = inlineCss(`<html><head><style>${seletores}</style></head><body>${corpo}</body></html>`);
  assert(performance.now() - t0 < 500);
  assertEquals(r.html, null);
});

// ===== save_template: grava o código e o final; recusa o que o inline revela =====
function fakeAdmin() {
  let gravado: Record<string, unknown> | null = null;
  // deno-lint-ignore no-explicit-any
  const from = (_t: string): any => {
    const b = { select: () => b, eq: () => b, is: () => b,
      insert: (p: Record<string, unknown>) => { gravado = p; return b; },
      single: () => Promise.resolve({ data: { id: "novo" }, error: null }) };
    return b;
  };
  return { admin: { from }, gravado: () => gravado };
}
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s });
const salvarNaEdge = async (html: string) => {
  const f = fakeAdmin();
  const r = await saveTemplate(f.admin, "00000000-0000-0000-0000-00000000000a", null, { name: "T", subject: "S", body: "Texto", is_marketing: true, html }, json);
  return { status: r.status, body: await r.json(), gravado: f.gravado() };
};

Deno.test("save_template grava html_source (código limpo) e html (com o inline)", async () => {
  const r = await salvarNaEdge(TESTE());
  assertEquals(r.status, 200);
  assert(String(r.gravado!.html).includes('class="seialz-corpo"'));
  assertFalse(String(r.gravado!.html_source).includes("seialz-corpo"));
  assert(String(r.gravado!.html_source).includes("body{margin:0;background:#f3f1ec;font-family:'Lora',Georgia,serif;color:#222}"));
});

Deno.test("auditoria: descadastro escondido por classe é recusado (o inline revela e não é descartado)", async () => {
  const r = await salvarNaEdge(`<html><head><style>.u{font-size:0}</style></head><body><p>x</p><a class="u" href="{{unsubscribe_url}}">Sair</a></body></html>`);
  assertEquals(r.status, 400);
  assert(r.body.erros.some((e: string) => e.includes("escondido")));
  assertEquals(r.gravado, null);
});

Deno.test("auditoria: se o inline passar de 64 KB, salva sem ele com aviso específico", async () => {
  const celulas = "<tr><td>a</td><td>b</td><td>c</td><td>d</td></tr>".repeat(450);
  const r = await salvarNaEdge(`<html><head><style>*{line-height:inherit;font-family:Georgia,serif;color:#333;margin:0;padding:0}</style></head><body><table>${celulas}</table></body></html>`);
  assertEquals(r.status, 200);
  assert(r.body.avisos.some((a: string) => a.includes("passaria de 64 KB")), JSON.stringify(r.body.avisos));
  assertFalse(String(r.gravado!.html).includes("seialz-corpo"));
  assertEquals(r.gravado!.html, r.gravado!.html_source);
});

Deno.test("sem HTML, html e html_source ficam nulos", async () => {
  const r = await salvarNaEdge("   ");
  assertEquals(r.status, 200);
  assertEquals([r.gravado!.html, r.gravado!.html_source], [null, null]);
});

// ===== Reauditoria: CPU (cada caso levava de 0,7 s a mais de 150 s) e descadastro com o inline pulado =====
const rapido = (nome: string, html: string) => {
  const r = limparHtmlDoModelo(html);
  const t0 = performance.now();
  if (r.ok) inlineCss(r.html);
  const ms = performance.now() - t0;
  assert(ms < 400, `${nome}: ${ms.toFixed(0)} ms`);
};
Deno.test("reauditoria: CSS patológico não custa segundos (só regras simples são aplicadas)", () => {
  const divs = (n: number) => "<div>".repeat(n) + "x" + "</div>".repeat(n);
  rapido("60 KB sem chaves", `<html><head><style>${"a ".repeat(30000)}</style></head><body><p>x</p></body></html>`);
  rapido("cadeias de 40 partes", `<html><head><style>${Array.from({ length: 30 }, (_, i) => "div ".repeat(40) + `.k${i}{color:red}`).join(" ")}</style></head><body>${divs(1500)}</body></html>`);
  const muitos = "<b class='n'>x</b>" + "<b>y</b>".repeat(8500);
  rapido("nth-last-of-type", `<html><head><style>${Array.from({ length: 5 }, (_, i) => `i:nth-last-of-type(${i + 2}n){color:red}`).join(" ")}</style></head><body>${muitos}</body></html>`);
  rapido("irmãos ~", `<html><head><style>${Array.from({ length: 5 }, (_, i) => `.n ~ b ~ b ~ b.q${i}{color:red}`).join(" ")}</style></head><body>${muitos}</body></html>`);
  rapido("nth-child", `<html><head><style>b:nth-child(2n){color:red} b:nth-child(3n){color:blue}</style></head><body>${muitos}</body></html>`);
});

Deno.test("reauditoria: regras complexas ficam só no <style>, com aviso; as simples são aplicadas", async () => {
  const r = await salvarNaEdge(`<html><head><style>p{color:#111;font-size:15px} .a ~ .b{color:red} td:nth-child(2){color:blue}</style></head><body><p class="a">x</p><p class="b">y</p></body></html>`);
  assertEquals(r.status, 200);
  // font-size é copiado; color não (uma regra complexa também declara color e precisa continuar ganhando)
  assert(String(r.gravado!.html).includes('<p class="a" style="font-size: 15px;">x</p>'), String(r.gravado!.html));
  assert(String(r.gravado!.html).includes(".a ~ .b{color:red}"), "a regra complexa continua no <style>");
  assert(r.body.avisos.some((a: string) => a.includes("2 regra(s)")), JSON.stringify(r.body.avisos));
});

Deno.test("reauditoria: descadastro escondido por classe é recusado mesmo quando o inline é pulado", async () => {
  const regras = Array.from({ length: 110 }, (_, i) => `.k${i} i{color:#${100 + i}}`).join(" ");
  const r = await salvarNaEdge(`<html><head><style>.u{font-size:0} ${regras}</style></head><body>${"<i>x</i>".repeat(1000)}<a class="u" href="{{unsubscribe_url}}">Sair</a></body></html>`);
  assertEquals(r.status, 400);
  assertEquals(r.gravado, null);
  // também por id, por "a", dentro de @media e com piso (letra de 2px)
  for (const css of ["#sair{opacity:0}", "a{display:none}", "@media (max-width:600px){.u{visibility:hidden}}", ".u{font-size:2px}"]) {
    const x = await salvarNaEdge(`<html><head><style>${css}</style></head><body><a class="u" id="sair" href="{{unsubscribe_url}}">Sair</a></body></html>`);
    assertEquals(x.status, 400, css);
  }
  // uma regra que esconde outra coisa não atrapalha
  const ok = await salvarNaEdge(`<html><head><style>.pre{display:none}</style></head><body><span class="pre">x</span><a class="u" href="{{unsubscribe_url}}">Sair</a></body></html>`);
  assertEquals(ok.status, 200);
});

Deno.test("reauditoria: código que já traz o contêiner (ex.: colado da versão final) não ganha outro", () => {
  const uma = salvar(TESTE()).html;
  const r = limparHtmlDoModelo(uma);
  if (!r.ok) throw new Error();
  const i = inlineCss(r.html);
  assert(i.html !== null);
  assertEquals(i.html.split('class="seialz-corpo"').length - 1, 1);
});

// ===== Auditoria final =====
Deno.test("auditoria final: regra complexa continua ganhando da simples (cascata)", () => {
  for (const [css, corpo, nao] of [
    ["td{color:#333} tr:first-child td{font-weight:bold;color:#000}", "<table><tr><td>a</td></tr></table>", "color: #333"],
    ["a{color:#06c} .footer a:not(.x){color:#999}", '<p class="footer"><a href="https://x.com">l</a></p>', "color: #06c"],
  ]) {
    const { html } = salvar(`<html><head><style>${css}</style></head><body>${corpo}</body></html>`);
    assertFalse(html.includes(nao), `${css} → ${html}`);
  }
});

Deno.test("auditoria final: declarações enormes não estouram CPU nem memória (pula com aviso)", async () => {
  for (const css of [`*{font-family:"${"a".repeat(20000)}"}`, `*{${Array.from({ length: 2500 }, (_, i) => `--v${i}:0`).join(";")}}`]) {
    const t0 = performance.now();
    const r = await salvarNaEdge(`<html><head><style>${css}</style></head><body>${"<b>y</b>".repeat(5000)}</body></html>`);
    assert(performance.now() - t0 < 1500, `${(performance.now() - t0).toFixed(0)} ms`);
    assert(r.status === 200 || r.status === 400);
  }
});

Deno.test("auditoria final: background-color/border-color transparent não é descadastro escondido", async () => {
  for (const css of ["a{background-color:transparent}", ".u{border-color:transparent;color:#333}"]) {
    const r = await salvarNaEdge(`<html><head><style>${css}</style></head><body><a class="u" href="{{unsubscribe_url}}">Sair</a></body></html>`);
    assertEquals(r.status, 200, css);
  }
});

Deno.test("auditoria final: mais formas de esconder o descadastro são recusadas", async () => {
  for (const css of [".u{ /* } */ display:none }", ":link{display:none}", "*:not(p){display:none}", "[href*=unsub]{display:none}",
    ".u{font-size:1pt}", ".u{opacity:5%}", ".u{transform:scaleX(0)}", ".u{font-size:0.2em}"]) {
    const r = await salvarNaEdge(`<html><head><style>${css}</style></head><body><a class="u" href="{{unsubscribe_url}}">Sair</a></body></html>`);
    assertEquals(r.status, 400, css);
  }
});

Deno.test("auditoria final: CSS aninhado e @import sem aspas não desalinham as regras", () => {
  const { html } = salvar(`<html><head><style>@media(max-width:600px){ .x{color:red; .y{} } .t{display:none} } .z{color:#123}</style></head><body><p class="t">t</p><p class="z">z</p></body></html>`);
  assertFalse(html.includes('style="display: none'), "o .t do @media não vai para o elemento");
  assert(html.includes('<p class="z" style="color: #123;">z</p>'), html);
  const imp = salvar(`<html><head><style>@import url(https://fonts.googleapis.com/css2?family=Lora:wght@400;700&display=swap); body{font-family:Lora,Georgia,serif}</style></head><body><p>x</p></body></html>`);
  assert(imp.html.includes('class="seialz-corpo" style="font-family: Lora,Georgia,serif;"'), imp.html);
});
