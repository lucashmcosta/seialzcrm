// "Inline" do CSS do HTML próprio, no salvamento (depois da limpeza). Por quê: o Gmail ignora as regras do <style>
// que miram o <body> e não carrega fontes da web. Copiando as regras para o style="" de cada elemento, a fonte
// reserva que a pessoa escolheu (ex.: 'Lora', Georgia, serif → Georgia) vale no Gmail; o <style> continua (o
// @import da fonte e o @media), e quem carrega fonte da web (Apple Mail, iPhone, Outlook do Mac) mostra a fonte.
// Sempre a partir do código da pessoa (email_templates.html_source), nunca do HTML final: senão os style="" já
// copiados ganham do <style> e editar o CSS não muda mais nada. O resultado volta para a limpeza completa.
import juice from "npm:juice@11.1.1";

// O juice trata "{{ ... }}" como bloco opaco (Handlebars) e deixa de estilizar o que estiver no meio de um "{{"
// sem fechamento. Os marcadores do Seialz não precisam disso (o juice não mexe em texto nem em atributos).
delete (juice as unknown as { codeBlocks: Record<string, unknown> }).codeBlocks.HBS;

// Propriedades de texto que o <body> passa por herança e o Gmail perde junto com o estilo do <body>.
const HERDADAS = ["font-family", "font-size", "line-height", "color", "letter-spacing", "font-weight"];
const MARCA_CONTEINER = "seialz-corpo";
// Teto de trabalho (seletores × elementos). Medido (21/12): e-mails reais de construtor ficam abaixo de 10 mil
// (até 14 ms, inclusive um Unlayer de 60 KB); CSS artificial passa de 1 milhão e leva segundos de CPU, o que
// derrubaria a edge. 100 mil ≈ 0,2 s no pior caso medido.
const MAX_TRABALHO = 100_000;

const decode = (s: string) => s.replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const escAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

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

export type InlineResultado = { html: string } | { html: null; motivo: string };

export function inlineCss(html: string): InlineResultado {
  const seletores = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)]
    .reduce((n, m) => n + (m[1].replace(/\{[^{}]*\}/g, "{}").match(/[^{},]+(?=[,{])/g)?.length ?? 0), 0);
  const elementos = html.match(/<[a-z]/gi)?.length ?? 0;
  if (seletores * elementos > MAX_TRABALHO) {
    return { html: null, motivo: `CSS pesado demais para aplicar nos elementos (${seletores} seletores × ${elementos} elementos)` };
  }
  const out = juice(html, {
    preserveMediaQueries: true, preserveImportant: true, preserveFontFaces: true, removeStyleTags: false,
    insertPreservedExtraCss: true, applyWidthAttributes: false, applyHeightAttributes: false,
    applyAttributesTableElements: false, webResources: { images: false, scripts: false, links: false },
  });
  // O texto do <body> num contêiner por dentro. Criado depois do juice: regras de "div" do <style> não o atingem.
  const body = /<body\b((?:\s+[a-z-]+(?:="[^"]*")?)*)\s*>/i.exec(out);
  const estilo = body ? /\sstyle="([^"]*)"/i.exec(body[1])?.[1] ?? "" : "";
  const texto = textoDoBody(estilo);
  if (!body || !texto || !/<\/body>/i.test(out)) return { html: out };
  const abre = body.index + body[0].length;
  const fecha = out.search(/<\/body>/i);
  return { html: `${out.slice(0, abre)}<div class="${MARCA_CONTEINER}" style="${escAttr(texto)}">${out.slice(abre, fecha)}</div>${out.slice(fecha)}` };
}
