// Limpeza do HTML próprio no salvamento: cada vetor de ataque é recusado ou sai sem nada perigoso e estável.
import { assert, assertEquals, assertFalse } from "jsr:@std/assert";
import { limparHtmlDoModelo } from "../supabase/functions/_shared/email-html-sanitize.ts";
import { VETORES } from "./fixtures/email-html-vetores.ts";

const PERIGOSO = [/<(script|iframe|form|input|button|svg|math|object|embed|base|link|textarea|template|noscript|video)\b/i,
  /\son[a-z]+\s*=/i, /javascript:|vbscript:/i, /\bdata:/i, /http-equiv/i, /@import/i, /expression\s*\(/i, /behavior\s*:/i,
  /(src|background)="(?!https:\/\/)[^"]*"/i, /srcset="[^"]*http:\/\//i];

Deno.test("todo vetor de ataque é recusado ou sai limpo e estável", () => {
  const falhas: string[] = [];
  for (const [nome, v] of Object.entries(VETORES)) {
    const t0 = performance.now();
    const r = limparHtmlDoModelo(v);
    const ms = performance.now() - t0;
    if (ms > 300) falhas.push(`${nome}: lento (${ms.toFixed(0)} ms)`);
    if (!r.ok) continue;
    const ruins = PERIGOSO.filter((p) => p.test(r.html));
    if (ruins.length) falhas.push(`${nome}: ${ruins.join(" ")} → ${r.html.slice(0, 200)}`);
    const de_novo = limparHtmlDoModelo(r.html);
    if (!de_novo.ok || de_novo.html !== r.html) falhas.push(`${nome}: não é estável`);
  }
  assertEquals(falhas, []);
});

const recusa = (html: string) => { const r = limparHtmlDoModelo(html); assertFalse(r.ok, html); return r.ok ? [] : r.erros; };

Deno.test("junções de </style> (achado bloqueante da auditoria) são recusadas", () => {
  for (const k of ["commentJoinStyle", "importJoinStyle", "commentJoinUpper", "importJoinOpen", "commentJoinMeta"]) recusa(VETORES[k]);
});

Deno.test("CSS: escapes, @import, url() sem https e image-set são recusados (sem reescrever o CSS)", () => {
  for (const k of ["cssImportEsc", "cssImportStr", "cssImportNoSemi", "cssUrlEsc", "cssUrlEscData", "cssImageSet", "cssUrlSpaces",
    "cssUrlNl", "cssUrlQuoteMix", "cssBehavior", "cssBehaviorEsc", "cssSplitBrace", "cssFontFace", "cssBigEscape", "cssNull",
    "cssCommentExpr", "cssUpperExpr", "cssEscJs", "cssOLink", "styleImport", "styleExpression", "styleUrlJs"]) recusa(VETORES[k]);
  // CSS legítimo de construtor passa intacto
  const ok = limparHtmlDoModelo(`<style>@media only screen and (max-width:600px){.c{width:100% !important}} .h{background-image:url('https://cdn.x.com/h.jpg')}</style><p class="c">x</p>`);
  assert(ok.ok);
  assert(ok.html.includes("@media only screen and (max-width:600px){.c{width:100% !important}}"));
});

Deno.test("CSS patológico não trava (varredura linear)", () => {
  for (const k of ["cssQuadratic", "cssQuadratic2"]) {
    const t0 = performance.now();
    recusa(VETORES[k]);
    assert(performance.now() - t0 < 300, k);
  }
});

Deno.test("marcadores: recusados em CSS e em imagem; em link, só como endereço inteiro ou depois do site", () => {
  for (const k of ["markerStyleAttr", "markerStyleAttrEnt", "markerStyleTag", "markerBgAttr", "markerSrcset", "imgMarker", "hrefMarkerScheme"]) recusa(VETORES[k]);
  assert(limparHtmlDoModelo(VETORES.hrefMarkerOnly).ok);
  assert(limparHtmlDoModelo('<a href="https://site.com.br/oferta?nome={{contact.first_name}}">x</a>').ok);
  assert(limparHtmlDoModelo('<a href="mailto:{{contact.email}}">x</a>').ok);
  recusa('<a href="/{{contact.first_name}}">x</a>');
  // texto e atributos sem URL podem ter marcador (o valor entra escapado no envio)
  assert(limparHtmlDoModelo('<p title="Oi {{contact.first_name}}">Olá, {{contact.first_name}}</p>').ok);
});

Deno.test("descadastro: só como endereço inteiro de um link", () => {
  const ok = limparHtmlDoModelo(VETORES.unsubSpaces);
  assert(ok.ok);
  assertEquals(ok.html, '<a href="{{unsubscribe_url}}">sair</a>');
  for (const h of ['<img src="{{unsubscribe_url}}">', '<p title="{{unsubscribe_url}}">x</p>', "<p>{{unsubscribe_url}}</p>",
    '<a href="https://x.com/{{unsubscribe_url}}">x</a>']) recusa(h);
});

Deno.test("imagens: só https (relativa, //, http e data: recusadas ou removidas)", () => {
  for (const k of ["imgRel"]) recusa(VETORES[k]);
  for (const k of ["imgHttp", "imgProtoRel", "imgData", "bgAttrHttp", "srcsetHttp"]) {
    const r = limparHtmlDoModelo(VETORES[k]);
    if (r.ok) assertFalse(/(src|background|srcset)="/.test(r.html.replace(/src="https:\/\/[^"]*"/g, "")), k);
  }
});

Deno.test("doctype XHTML é mantido; o resto do e-mail de construtor fica", () => {
  const r = limparHtmlDoModelo(VETORES.doctypeXhtml);
  assert(r.ok);
  assert(r.html.startsWith('<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN"'));
  const real = limparHtmlDoModelo(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">
<!--[if mso]><style>table{border-collapse:collapse}</style><![endif]--><style>.b a{color:#fff !important}</style></head>
<body><table role="presentation" width="600" cellpadding="0" bgcolor="#ffffff"><tr><td style="padding:24px;font-size:16px">
<img src="https://cdn.exemplo.com.br/logo.png" width="160" alt="Logo"><h1>Olá, {{contact.first_name}}!</h1>
<a href="https://exemplo.com.br/oferta" target="_blank">Ver</a> <a href="{{unsubscribe_url}}">Sair</a></td></tr></table></body></html>`);
  assert(real.ok);
  for (const t of ["<!doctype html>", 'name="viewport"', "<style>.b a{color:#fff !important}</style>", 'bgcolor="#ffffff"',
    "Olá, {{contact.first_name}}!", 'href="{{unsubscribe_url}}"', 'target="_blank"']) assert(real.html.includes(t), t);
  assert(real.avisos.some((a) => a.includes("Outlook")));
});

Deno.test("avisos: tags removidas, marcadores desconhecidos e códigos de outras ferramentas", () => {
  const r = limparHtmlDoModelo("<p>Oi {{nome}} *|UNSUB|*</p><script>x</script><marquee>y</marquee>");
  assert(r.ok);
  assert(r.avisos.some((a) => a.includes("<script>") && a.includes("<marquee>")));
  assert(r.avisos.some((a) => a.includes("{{nome}}")));
  assert(r.avisos.some((a) => a.includes("*|UNSUB|*")));
});

Deno.test("tamanho: até 64 KB depois de limpo; vazio é recusado", () => {
  assertEquals(recusa(`<p>${"a".repeat(65536)}</p>`).some((e) => e.includes("64 KB")), true);
  assert(limparHtmlDoModelo(`<p>${"a".repeat(60000)}</p>`).avisos.some((a) => a.includes("Gmail")));
  recusa("<script>só isso</script>");
});

Deno.test("auditoria da Fase 1: fonte do Google no começo do <style> passa; outros @import e o drible com @ não", () => {
  const bee = limparHtmlDoModelo(`<style>@import url('https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;700&display=swap'); body{font-family:'Open Sans',Arial}</style><p>x</p>`);
  assert(bee.ok, JSON.stringify(bee));
  assert(bee.html.includes("@import url('https://fonts.googleapis.com/css2?family=Open+Sans"), "a fonte fica no HTML");
  assert(limparHtmlDoModelo(`<style>@import "https://fonts.googleapis.com/css?family=Lato"; p{}</style>`).ok);
  recusa(`<style>p{color:red} @import url('https://fonts.googleapis.com/css2?family=X');</style>`); // depois de regra
  recusa(`<style>@import url('https://evil.com/x.css');</style>`);
  recusa(`<style>@import url('https://fonts.googleapis.com/x') ; @import url(https://evil.com/y.css);</style>`);
  recusa(`<p style="@import url('https://fonts.googleapis.com/x')">x</p>`); // só no <style>
  recusa('<a href="https://ok.com@{{custom.h}}">x</a>');
  recusa('<a href="https://ok.com{{custom.h}}">x</a>');
  assert(limparHtmlDoModelo('<a href="https://ok.com/{{custom.h}}">x</a>').ok);
  const barra = limparHtmlDoModelo('<style>q:before{content:"\\201C"}</style>');
  assert(!barra.ok && barra.erros[0].includes("próprio caractere"));
});

Deno.test("auditoria da Fase 1: link de descadastro escondido é recusado", () => {
  for (const st of ["display:none", "visibility: hidden", "font-size:0", "max-height:0px", "opacity:0"]) {
    recusa(`<a href="{{unsubscribe_url}}" style="${st}">Sair</a>`);
  }
  assert(limparHtmlDoModelo('<a href="{{unsubscribe_url}}" style="font-size:0.75em;opacity:0.8">Sair</a>').ok);
  // falso positivo achado com o inline do CSS: valor sem zero e "height" dentro de "line-height"
  for (const st of ["width: auto", "height: inherit; line-height: 0", "max-width: 100%", "font-size: 12px", "opacity: 1", "width:10px"]) {
    assert(limparHtmlDoModelo(`<a href="{{unsubscribe_url}}" style="${st}">Sair</a>`).ok, st);
  }
  for (const st of ["font-size:0", "width: 0px !important", "color:#999; height:0", "font-size:0vw", "font-size:0ch", "height:0mm",
    "font-size:-0", "font-size:+0", "font-size:0e3", "width:calc(0px)", "opacity:-1", "opacity: -0.5", "height:0/*x*/", "height:/**/0",
    "font-size:0 ! important", "HEIGHT:0PX"]) recusa(`<a href="{{unsubscribe_url}}" style="${st}">Sair</a>`);
});

Deno.test("reauditoria: marcador no endereço da fonte é recusado (injetaria CSS no envio)", () => {
  for (const imp of ["url(https://fonts.googleapis.com/css?family={{custom.x}})", "url('https://fonts.googleapis.com/css?family={{custom.x}}')",
    '"https://fonts.googleapis.com/css?family={{custom.x}}"', "url(https://fonts.googleapis.com/a}*{color:red})"]) {
    recusa(`<style>@import ${imp};p{color:red}</style>`);
  }
});

Deno.test("reauditoria: mais formas de esconder o descadastro; doctype com marcador", () => {
  for (const st of ["opacity:0.0", "font-size:00", "height:0;overflow:hidden", "max-width:0"]) recusa(`<a href="{{unsubscribe_url}}" style="${st}">Sair</a>`);
  // doctype com marcador vira o doctype simples (o envio não quebra; antes ele sumia e o e-mail era pulado)
  const dt = limparHtmlDoModelo('<!doctype html public "{{contact.email}}"><p>x</p>');
  assert(dt.ok && dt.html.startsWith("<!doctype html><p>") && !dt.html.includes("{{"));
});
