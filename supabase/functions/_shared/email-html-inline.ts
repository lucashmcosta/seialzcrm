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
import { descadastroEscondido } from "./email-html-sanitize.ts";

// O juice trata "{{ ... }}" como bloco opaco (Handlebars) e deixa de estilizar o que estiver no meio de um "{{"
// sem fechamento. Os marcadores do Seialz não precisam disso (o juice não mexe em texto nem em atributos).
delete (juice as unknown as { codeBlocks: Record<string, unknown> }).codeBlocks.HBS;

// Propriedades de texto que o <body> passa por herança e o Gmail perde junto com o estilo do <body>.
const HERDADAS = ["font-family", "font-size", "line-height", "color", "letter-spacing", "font-weight"];
const MARCA_CONTEINER = "seialz-corpo";
// Teto de trabalho: partes de seletor × elementos, com profundidade do HTML limitada. Construtores reais ficam
// abaixo de 20 mil (21/12).
const MAX_TRABALHO = 200_000;
const MAX_PROFUNDIDADE = 80;
const SELETOR_SIMPLES = /^(\*|[a-z][a-z0-9-]*)?((\.[a-z_-][a-z0-9_-]*)|(#[a-z_-][a-z0-9_-]*)|(\[[a-z-]+(?:[~|^$*]?="[^"\]]*")?\]))*$/i;

const decode = (s: string) => s.replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const escAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export interface Regra { seletores: string[]; corpo: string; emAt: boolean }

/** Lê as regras de um CSS em uma passada (aspas, comentários e blocos @ aninhados). Linear no tamanho. */
export function lerRegras(css: string): Regra[] {
  const regras: Regra[] = [];
  let i = 0, prelude = "", atDepth = 0;
  const atStack: boolean[] = [];
  while (i < css.length) {
    const ch = css[i];
    if (ch === "/" && css[i + 1] === "*") { const f = css.indexOf("*/", i + 2); i = f === -1 ? css.length : f + 2; continue; }
    if (ch === "'" || ch === '"') { const f = css.indexOf(ch, i + 1); prelude += css.slice(i, f === -1 ? css.length : f + 1); i = f === -1 ? css.length : f + 1; continue; }
    if (ch === "{") {
      const p = prelude.trim(); prelude = "";
      if (p.startsWith("@")) { atStack.push(true); atDepth++; i++; continue; }
      // corpo da regra até o "}" (sem aninhamento dentro de declarações; aspas respeitadas)
      let j = i + 1, corpo = "";
      while (j < css.length && css[j] !== "}") {
        if (css[j] === "'" || css[j] === '"') { const f = css.indexOf(css[j], j + 1); corpo += css.slice(j, f === -1 ? css.length : f + 1); j = f === -1 ? css.length : f + 1; continue; }
        corpo += css[j++];
      }
      const seletores: string[] = [];
      let atual = "", par = 0;
      for (const c of p) { if (c === "(") par++; else if (c === ")") par = Math.max(0, par - 1); if (c === "," && par === 0) { seletores.push(atual.trim()); atual = ""; } else atual += c; }
      if (atual.trim()) seletores.push(atual.trim());
      regras.push({ seletores, corpo, emAt: atDepth > 0 });
      i = j + 1; continue;
    }
    if (ch === "}") { if (atStack.pop()) atDepth--; prelude = ""; i++; continue; }
    if (ch === ";" && prelude.trim().startsWith("@")) { prelude = ""; i++; continue; } // @import ...;
    prelude += ch; i++;
  }
  return regras;
}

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

/**
 * Link de descadastro escondido por uma regra do <style> (classe, id, "a" ou "*"), inclusive dentro de @media e
 * inclusive quando o inline não roda. Boa-fé: não segue herança nem seletores complexos.
 */
export function descadastroEscondidoPorRegra(html: string): boolean {
  const link = /<a\b([^>]*\bhref="\{\{unsubscribe_url\}\}"[^>]*)>/i.exec(html);
  if (!link) return false;
  const classes = (/\sclass="([^"]*)"/i.exec(link[1])?.[1] ?? "").split(/\s+/).filter(Boolean).map((c) => c.toLowerCase());
  const id = /\sid="([^"]*)"/i.exec(link[1])?.[1]?.toLowerCase();
  // A última parte do seletor (o elemento que recebe o estilo) mira o link?
  const mira = (sel: string) => {
    const ultimo = (sel.trim().split(/\s*[\s>+~]\s*/).pop() ?? "").toLowerCase();
    if (ultimo === "*" || /^a(?![a-z0-9-])/.test(ultimo)) return true;
    const cls = [...ultimo.matchAll(/\.([a-z0-9_-]+)/g)].map((m) => m[1]);
    const ids = [...ultimo.matchAll(/#([a-z0-9_-]+)/g)].map((m) => m[1]);
    return cls.some((c) => classes.includes(c)) || (!!id && ids.includes(id));
  };
  return blocosStyle(html).some((css) => lerRegras(css).some((r) => descadastroEscondido(r.corpo) && r.seletores.some(mira)));
}

/** Divide declarações CSS em ";" fora de aspas e de parênteses. */
function declaracoes(css: string): string[] {
  const out: string[] = [];
  let atual = "", aspas: string | null = null, par = 0;
  for (const ch of css) {
    if (aspas) { if (ch === aspas) aspas = null; atual += ch; continue; }
    if (ch === "'" || ch === '"') aspas = ch;
    else if (ch === "(") par++;
    else if (ch === ")") par = Math.max(0, par - 1);
    else if (ch === ";" && par === 0) { out.push(atual.trim()); atual = ""; continue; }
    atual += ch;
  }
  if (atual.trim()) out.push(atual.trim());
  return out.filter(Boolean);
}

/** Do style do <body>, só as propriedades de texto herdáveis, no formato do juice ("a: b; c: d;"). */
function textoDoBody(styleEscapado: string): string {
  return declaracoes(decode(styleEscapado)).filter((d) => {
    const i = d.indexOf(":");
    return i > 0 && HERDADAS.includes(d.slice(0, i).trim().toLowerCase());
  }).map((d) => `${d};`).join(" ");
}

export type InlineResultado = { html: string; ignoradas: number } | { html: null; motivo: string };

export function inlineCss(html: string): InlineResultado {
  // Só as regras simples e fora de @ (o @media e o @font-face ficam no <style>, como sempre).
  const regras = blocosStyle(html).flatMap(lerRegras).filter((r) => !r.emAt);
  let partes = 0, ignoradas = 0;
  const simples: string[] = [];
  for (const r of regras) {
    const ps = r.seletores.map(partesSimples);
    if (ps.some((p) => p === null)) { ignoradas++; continue; }
    partes += (ps as number[]).reduce((a, b) => a + b, 0);
    simples.push(`${r.seletores.join(", ")}{${r.corpo}}`);
  }
  const elementos = html.match(/<[a-z]/gi)?.length ?? 0;
  const prof = profundidade(html);
  if (partes * elementos > MAX_TRABALHO || prof > MAX_PROFUNDIDADE) {
    return { html: null, motivo: prof > MAX_PROFUNDIDADE ? `HTML aninhado demais (${prof} níveis) para aplicar o CSS nos elementos`
      : `CSS pesado demais para aplicar nos elementos (${partes} partes de seletor × ${elementos} elementos)` };
  }
  // applyStyleTags: false → o juice não lê o <style> (fica intacto); aplica só o CSS simples passado aqui.
  const out = juice.inlineContent(html, simples.join("\n"), {
    applyStyleTags: false, removeStyleTags: false, preserveImportant: true,
    applyWidthAttributes: false, applyHeightAttributes: false, applyAttributesTableElements: false,
  });
  // Um contêiner só: um código que já traga o contêiner (ex.: colado da versão final) não ganha outro.
  if (out.includes(`class="${MARCA_CONTEINER}"`)) return { html: out, ignoradas };
  const body = /<body\b((?:\s+[a-z-]+(?:="[^"]*")?)*)\s*>/i.exec(out);
  const estilo = body ? /\sstyle="([^"]*)"/i.exec(body[1])?.[1] ?? "" : "";
  const texto = textoDoBody(estilo);
  if (!body || !texto || !/<\/body>/i.test(out)) return { html: out, ignoradas };
  const abre = body.index + body[0].length;
  const fecha = out.search(/<\/body>/i);
  return { html: `${out.slice(0, abre)}<div class="${MARCA_CONTEINER}" style="${escAttr(texto)}">${out.slice(abre, fecha)}</div>${out.slice(fecha)}`, ignoradas };
}
