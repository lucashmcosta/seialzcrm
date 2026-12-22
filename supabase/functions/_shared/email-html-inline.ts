// "Inline" do CSS do HTML próprio, no salvamento (depois da limpeza). Por quê: o Gmail ignora as regras do <style>
// que miram o <body> e não carrega fontes da web. Copiando as regras para o style="" de cada elemento, a fonte
// reserva que a pessoa escolheu (ex.: 'Lora', Georgia, serif → Georgia) vale no Gmail; o <style> continua (o
// @import da fonte e o @media), e quem carrega fonte da web (Apple Mail, iPhone, Outlook do Mac) mostra a fonte.
// Sempre a partir do código da pessoa (email_templates.html_source), nunca do HTML final: senão os style="" já
// copiados ganham do <style> e editar o CSS não muda mais nada. O resultado volta para a limpeza completa.
//
// CPU: só as regras SIMPLES são copiadas (tag, .classe, #id, *, [atributo], descendente e filho, até 4 partes).
// Seletores como ~, +, :nth-*, :has, :is, :not custam segundos no juice com muitos elementos (medido na
// reauditoria: 43 s abaixo do teto antigo); essas regras ficam no <style> como estão (valem onde o cliente aceita
// <style>) e só não são copiadas. A leitura do CSS é linear, caractere a caractere.
import juice from "npm:juice@11.1.1";
import { declaracoes as declaracoesCss, declaracoesBrutas, lerRegras, propDe } from "./email-html-css.ts";
export { descadastroEscondidoPorRegra } from "./email-html-css.ts";

// O juice trata "{{ ... }}" como bloco opaco (Handlebars) e deixa de estilizar o que estiver no meio de um "{{"
// sem fechamento. Os marcadores do Seialz não precisam disso (o juice não mexe em texto nem em atributos).
delete (juice as unknown as { codeBlocks: Record<string, unknown> }).codeBlocks.HBS;

// Propriedades de texto que o <body> passa por herança e o Gmail perde junto com o estilo do <body>.
const HERDADAS = ["font-family", "font-size", "line-height", "color", "letter-spacing", "font-weight"];
const MARCA_CONTEINER = "seialz-corpo";
// Teto de trabalho: partes de seletor × elementos, com profundidade do HTML limitada. Construtores reais ficam
// abaixo de 20 mil (21/12).
const MAX_TRABALHO = 200_000;
// Segundo teto: tamanho das declarações × elementos (uma regra "*" com 20 KB de declarações gerava 100 MB de saída).
// Construtores reais: 5 mil a 25 mil.
const MAX_VOLUME = 4_000_000;
const MAX_PROFUNDIDADE = 80;
const SELETOR_SIMPLES = /^(\*|[a-z][a-z0-9-]*)?((\.[a-z_-][a-z0-9_-]*)|(#[a-z_-][a-z0-9_-]*)|(\[[a-z-]+(?:[~|^$*]?=(?:"[^"\]]*"|'[^'\]]*'|[a-z0-9_-]+))?\]))*$/i;

const decode = (s: string) => s.replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const escAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Partes de um seletor simples (descendente e filho); null se não for simples. */
function partesSimples(sel: string): number | null {
  const partes = sel.replace(/\s*>\s*/g, " ").split(/\s+/).filter(Boolean);
  if (!partes.length || partes.length > 4) return null;
  return partes.every((p) => SELETOR_SIMPLES.test(p)) ? partes.length : null;
}

/** Profundidade máxima do HTML (tags sem fechamento não contam). Linear. */
function profundidade(html: string): number {
  const vazias = new Set(["br", "hr", "img", "meta", "col", "source", "input", "link", "base", "wbr"]);
  let d = 0, max = 0;
  for (const m of html.matchAll(/<(\/?)([a-z][a-z0-9]*)[^>]*?(\/?)>/gi)) {
    if (vazias.has(m[2].toLowerCase()) || m[3]) continue;
    if (m[1]) d = Math.max(0, d - 1); else max = Math.max(max, ++d);
  }
  return max;
}

const blocosStyle = (html: string) => [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);

/** Do style do <body>, só as propriedades de texto herdáveis, no formato do juice ("a: b; c: d;"). */
function textoDoBody(styleEscapado: string): string {
  return declaracoesBrutas(decode(styleEscapado)).filter((d) => HERDADAS.includes(propDe(d))).map((d) => `${d};`).join(" ");
}

export type InlineResultado = { html: string; ignoradas: number } | { html: null; motivo: string };

export function inlineCss(html: string): InlineResultado {
  // Só as regras simples e fora de @ (o @media e o @font-face ficam no <style>, como sempre). Regras complexas
  // ficam só no <style>; e as propriedades que elas declaram NÃO são copiadas pelas simples (senão o estilo copiado
  // para o elemento ganharia da regra complexa, que deveria vencer: ex. "td{color:#333} tr:first-child td{color:#000}").
  const regras = blocosStyle(html).flatMap(lerRegras).filter((r) => !r.emAt);
  const complexas = regras.filter((r) => r.aninhada || r.seletores.some((s) => partesSimples(s) === null));
  const propsDasComplexas = new Set(complexas.flatMap((r) => declaracoesCss(r.corpo).map((d) => d.prop)));
  let partes = 0, volume = 0;
  const simples: string[] = [];
  for (const r of regras) {
    if (complexas.includes(r)) continue;
    const texto = declaracoesBrutas(r.corpo).filter((d) => !propsDasComplexas.has(propDe(d))).join("; ");
    if (!texto) continue;
    partes += r.seletores.reduce((a, s) => a + (partesSimples(s) ?? 0), 0);
    volume += texto.length;
    simples.push(`${r.seletores.join(", ")}{${texto}}`);
  }
  const ignoradas = complexas.length;
  const elementos = html.match(/<[a-z]/gi)?.length ?? 0;
  const prof = profundidade(html);
  if (partes * elementos > MAX_TRABALHO || volume * elementos > MAX_VOLUME || prof > MAX_PROFUNDIDADE) {
    return { html: null, motivo: prof > MAX_PROFUNDIDADE ? `HTML aninhado demais (${prof} níveis) para aplicar o CSS nos elementos`
      : `CSS pesado demais para aplicar nos elementos (${elementos} elementos)` };
  }
  // applyStyleTags: false → o juice não lê o <style> (fica intacto); aplica só o CSS simples passado aqui.
  const out = juice.inlineContent(html, simples.join("\n"), {
    applyStyleTags: false, removeStyleTags: false, preserveImportant: true,
    applyWidthAttributes: false, applyHeightAttributes: false, applyAttributesTableElements: false,
  });
  // Um contêiner só: um código que já traga o contêiner (ex.: colado da versão final) não ganha outro.
  // Saída grande demais: nem passa pela 2ª limpeza (que custaria segundos); quem chama salva sem o inline.
  if (out.length > 2 * 65536) return { html: null, motivo: "Com o CSS aplicado nos elementos, o HTML passaria de 64 KB" };
  if (out.includes(`class="${MARCA_CONTEINER}"`)) return { html: out, ignoradas };
  const body = /<body\b((?:\s+[a-z-]+(?:="[^"]*")?)*)\s*>/i.exec(out);
  const estilo = body ? /\sstyle="([^"]*)"/i.exec(body[1])?.[1] ?? "" : "";
  const texto = textoDoBody(estilo);
  if (!body || !texto || !/<\/body>/i.test(out)) return { html: out, ignoradas };
  const abre = body.index + body[0].length;
  const fecha = out.search(/<\/body>/i);
  return { html: `${out.slice(0, abre)}<div class="${MARCA_CONTEINER}" style="${escAttr(texto)}">${out.slice(abre, fecha)}</div>${out.slice(fecha)}`, ignoradas };
}
