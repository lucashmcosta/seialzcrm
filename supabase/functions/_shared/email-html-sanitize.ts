// Limpeza do HTML próprio do modelo de e-mail, SÓ no salvamento (edge email-settings). O envio não importa este
// arquivo: o HTML chega ao banco já limpo e validado.
//
// Princípio (depois da auditoria da Fase 0): a biblioteca limpa o HTML; o CSS NUNCA é reescrito, só validado. O
// que for suspeito é recusado com o motivo, em vez de "consertado" (consertar CSS por texto já montou um </style>
// novo a partir de um comentário e deixou passar qualquer HTML).
import sanitizeHtml from "npm:sanitize-html@2.18.2";

export const MAX_TEMPLATE_HTML_BYTES = 65536;

const TAGS = ["html", "head", "body", "meta", "title", "style", "table", "thead", "tbody", "tfoot", "tr", "td", "th", "colgroup", "col",
  "div", "span", "p", "br", "hr", "a", "img", "h1", "h2", "h3", "h4", "h5", "h6", "ul", "ol", "li", "strong", "b", "em", "i", "u", "s",
  "small", "sup", "sub", "center", "font", "blockquote", "pre", "code", "section", "header", "footer", "article", "main", "nav",
  "picture", "source"];
const LAYOUT = ["style", "class", "id", "width", "height", "align", "valign", "bgcolor", "background", "border", "cellpadding",
  "cellspacing", "role", "dir", "lang", "title", "color", "face", "size", "colspan", "rowspan", "nowrap"];

type Attribs = Record<string, string>;
const OPCOES = {
  allowedTags: TAGS,
  allowVulnerableTags: true, // mantém <style>; o conteúdo é validado (nunca reescrito) em validarCss
  allowedAttributes: {
    "*": LAYOUT,
    a: [...LAYOUT, "href", "target", "name"],
    img: [...LAYOUT, "src", "alt"],
    source: ["srcset", "media", "type"],
    meta: ["charset", "name", "content"],
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: { img: ["https"], source: ["https"] },
  allowedSchemesAppliedToAttributes: ["href", "src", "srcset", "background"],
  allowProtocolRelative: false,
  parseStyleAttributes: false, // não puxa o postcss; o style="" é validado em validarCss
  exclusiveFilter: (f: { tag: string; attribs: Attribs }) => f.tag === "meta" && !(f.attribs.charset || (f.attribs.name ?? "").toLowerCase() === "viewport"),
  transformTags: {
    style: (tagName: string) => ({ tagName, attribs: {} }), // <style> não precisa de atributo nenhum
    a: (tagName: string, attribs: Attribs) => {
      if (attribs.target && attribs.target !== "_blank") delete attribs.target;
      return { tagName, attribs };
    },
  },
  nonTextTags: ["script", "textarea", "option", "noscript", "iframe", "object", "embed", "svg", "math", "form", "template",
    "noembed", "noframes", "xmp", "plaintext"],
};

const DOCTYPE_SEGURO = /^<!doctype html(\s+public\s+"[^"<>{}]*"(\s+"[^"<>{}]*")?)?\s*>$/i;
const MARCADOR = /\{\{\s*([a-z_]+(?:\.[a-z0-9_]+)+)\s*\}\}/i;
const MARCADOR_INTEIRO = /^\{\{\s*[a-z_]+(?:\.[a-z0-9_]+)+\s*\}\}$/i;
const UNSUB = /\{\{\s*unsubscribe_url\s*\}\}/i;

const decodeAttr = (s: string) => s.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&");

// Fonte do Google no começo do <style>: padrão dos construtores (BEE, Unlayer, Stripo). É o único @import aceito,
// e só antes de qualquer regra; o endereço não pode ter aspas, espaço, "<", ")", "{", "}" nem barra invertida
// (";" fica: o Google usa em "wght@400;700").
const IMPORT_FONTE = /^\s*(@import\s+(url\(\s*(['"]?)https:\/\/fonts\.googleapis\.com\/[^'"()\s<\\{}]*\3\s*\)|(['"])https:\/\/fonts\.googleapis\.com\/[^'"()\s<\\{}]*\4)\s*;\s*)+/i;

/** CSS de <style> ou de style="": só valida. Devolve os motivos de recusa. */
function validarCss(cssOriginal: string, onde: string): string[] {
  const erros: string[] = [];
  const css = onde === "<style>" ? cssOriginal.replace(IMPORT_FONTE, "") : cssOriginal;
  if (css.includes("\\")) erros.push(`${onde}: CSS com barra invertida (escape) não é aceito; troque o escape pelo próprio caractere (por exemplo, \\201C por “)`);
  if (css.includes("<")) erros.push(`${onde}: CSS com o caractere "<" não é aceito`);
  // Só a abertura: "}}" é normal em CSS (fim de uma regra dentro de @media).
  // Sobre o CSS ORIGINAL (antes de tirar o @import da fonte): um marcador no endereço da fonte injetaria CSS no envio.
  if (/\{\s*\{/.test(cssOriginal)) erros.push(`${onde}: marcadores não funcionam dentro do CSS (cor, fonte etc.)`);
  // Comentário vira espaço (CSS atual) e também nada (navegadores antigos juntam "exp/**/ression"): checa as duas.
  const c = css.replace(/\/\*[\s\S]*?\*\//g, " ").toLowerCase();
  const junto = css.replace(/\/\*[\s\S]*?\*\//g, "").toLowerCase();
  if (/\/\*/.test(c)) erros.push(`${onde}: comentário de CSS sem fechamento`);
  for (const [padrao, nome] of [[/@import/, "@import (só fonte do Google, https://fonts.googleapis.com, no começo do <style>)"], [/expression\s*\(/, "expression()"], [/behavior\s*:/, "behavior"],
    [/-moz-binding/, "-moz-binding"], [/-o-link/, "-o-link"], [/javascript\s*:/, "javascript:"], [/vbscript\s*:/, "vbscript:"],
    [/image-set\s*\(/, "image-set()"], [/(^|[^a-z-])src\s*\(/, "src()"]] as const) {
    if (padrao.test(c) || padrao.test(junto)) erros.push(`${onde}: ${nome} não é aceito no CSS`);
  }
  // url(...): varredura linear (sem regex com retrocesso); só https.
  let i = 0;
  while ((i = c.indexOf("url(", i)) !== -1) {
    const fim = c.indexOf(")", i + 4);
    if (fim === -1) { erros.push(`${onde}: url( sem fechamento no CSS`); break; }
    const alvo = c.slice(i + 4, fim).trim().replace(/^['"]|['"]$/g, "").trim();
    if (!alvo.startsWith("https://")) erros.push(`${onde}: imagem no CSS precisa de endereço https (${alvo.slice(0, 60)})`);
    i = fim + 1;
  }
  return erros;
}

/** Atributos de cada tag da saída já limpa (a biblioteca serializa sempre com aspas duplas e escape). */
function* tagsComAtributos(html: string): Generator<{ tag: string; attrs: Record<string, string> }> {
  const tagRe = /<([a-z][a-z0-9]*)((?:\s+[a-z][a-z0-9:_-]*(?:="[^"]*")?)*)\s*\/?>/gi;
  for (const m of html.matchAll(tagRe)) {
    const attrs: Record<string, string> = {};
    for (const a of m[2].matchAll(/([a-z][a-z0-9:_-]*)(?:="([^"]*)")?/gi)) attrs[a[1].toLowerCase()] = decodeAttr(a[2] ?? "");
    yield { tag: m[1].toLowerCase(), attrs };
  }
}

/**
 * Estilo que esconde o link de descadastro (barreira de boa-fé: uma classe no <style> é pega depois do inline do
 * CSS, mas um <div> escondido em volta não). Comentários saem antes; zero com qualquer unidade, sinal ou expoente;
 * opacidade negativa também é invisível.
 */
export function descadastroEscondido(style: string): boolean {
  const s = style.replace(/\/\*[\s\S]*?\*\//g, "").toLowerCase();
  if (/display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*-|transform\s*:[^;]*scale\(\s*0*\.?0*\s*[,)]|color\s*:\s*transparent|text-indent\s*:\s*-\d{3,}|(left|top)\s*:\s*-\d{4,}/.test(s)) return true;
  // Pisos (não só zero): letra minúscula ou quase transparente também esconde.
  const fs = /(?:^|;)\s*font-size\s*:\s*([0-9.]+(?:e[+-]?\d+)?)px/.exec(s);
  if (fs && Number(fs[1]) < 6) return true;
  const op = /(?:^|;)\s*opacity\s*:\s*([0-9.]+(?:e[+-]?\d+)?)\s*(!\s*important)?\s*(;|$)/.exec(s);
  if (op && Number(op[1]) < 0.2) return true;
  return /(?:^|;)\s*(font-size|max-height|height|max-width|width|opacity)\s*:\s*[+-]?(0+\.?0*|\.0+)(e[+-]?\d+)?[a-z%]*\s*(!\s*important)?\s*(;|$)/.test(s)
    || /(?:^|;)\s*(font-size|max-height|height|max-width|width)\s*:\s*calc\(\s*[+-]?0*\.?0*[a-z%]*\s*\)/.test(s);
}

export type LimpezaResultado =
  | { ok: true; html: string; avisos: string[] }
  | { ok: false; erros: string[]; avisos: string[] };

/**
 * Limpa e valida o HTML do modelo. Recusa (ok: false) o que não dá para garantir; avisa o que mudou ou pode não
 * funcionar. O resultado é estável: limpar de novo a saída não muda nada (a prévia é exatamente o que sai).
 */
export function limparHtmlDoModelo(entrada: string): LimpezaResultado {
  const avisos: string[] = [];
  const erros: string[] = [];
  const doctype = /^\s*(<!doctype[^>]*>)/i.exec(entrada)?.[1];
  const limpo = sanitizeHtml(entrada, OPCOES);
  // Estabilidade: se limpar a saída muda algo, a entrada tinha uma construção ambígua. Recusa em vez de adivinhar.
  if (sanitizeHtml(limpo, OPCOES) !== limpo) erros.push("O HTML tem uma construção ambígua (tags ou comentários malformados). Simplifique o código e tente de novo.");

  for (const m of limpo.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) erros.push(...validarCss(m[1], "<style>"));
  let linksComUnsub = 0;
  for (const { tag, attrs } of tagsComAtributos(limpo)) {
    if (attrs.style) erros.push(...validarCss(attrs.style, `style de <${tag}>`));
    for (const nome of ["src", "srcset", "background"]) {
      const v = attrs[nome];
      if (v === undefined) continue;
      if (/\{\{/.test(v)) erros.push(`<${tag} ${nome}>: marcadores não são aceitos em endereço de imagem`);
      else if (nome !== "srcset" && !/^https:\/\//i.test(v.trim())) erros.push(`<${tag} ${nome}>: imagem precisa de endereço https (${v.slice(0, 60)})`);
    }
    for (const [nome, v] of Object.entries(attrs)) {
      if (!UNSUB.test(v)) continue;
      if (tag === "a" && nome === "href" && /^\s*\{\{\s*unsubscribe_url\s*\}\}\s*$/i.test(v)) {
        linksComUnsub++;
        if (descadastroEscondido(attrs.style ?? "")) {
          erros.push("O link para sair da lista não pode ficar escondido (display:none, visibility:hidden, tamanho ou opacidade zero).");
        }
      }
      else erros.push(`{{unsubscribe_url}} só pode ser o endereço inteiro de um link (<a href="{{unsubscribe_url}}">)`);
    }
    const href = attrs.href;
    if (tag === "a" && href !== undefined && MARCADOR.test(href) && !UNSUB.test(href)) {
      const antes = href.slice(0, href.search(/\{\{/)).trim();
      // Depois do site precisa vir "/": "https://ok.com@{{x}}" faria o valor do contato virar o servidor de destino.
      if (!(MARCADOR_INTEIRO.test(href.trim()) || /^(https?:\/\/[^/@{}\s]+\/|mailto:|tel:)/i.test(antes))) {
        erros.push(`<a href="${href.slice(0, 60)}">: um marcador no link precisa ser o endereço inteiro ou vir depois de https://site/`);
      }
    }
  }
  // marcador de descadastro no texto (fora de link) também não serve
  const textoSemTags = limpo.replace(/<[^>]*>/g, " ");
  if (UNSUB.test(textoSemTags)) erros.push(`{{unsubscribe_url}} só pode ser o endereço inteiro de um link (<a href="{{unsubscribe_url}}">)`);

  // Avisos: o que a limpeza tirou e o que provavelmente não vai funcionar.
  const removidas = [...new Set([...entrada.matchAll(/<([a-z][a-z0-9-]*)/gi)].map((m) => m[1].toLowerCase()).filter((t) => !TAGS.includes(t)))];
  if (removidas.length) avisos.push(`Removido do HTML: ${removidas.map((t) => `<${t}>`).join(", ")}`);
  if (/<!--\[if/i.test(entrada)) avisos.push("Os blocos condicionais do Outlook (<!--[if mso]>) foram removidos; o layout no Outlook do computador pode mudar.");
  const semPonto = [...new Set([...limpo.matchAll(/\{\{\s*([a-z_]+)\s*\}\}/gi)].map((m) => m[1]).filter((n) => n.toLowerCase() !== "unsubscribe_url"))];
  if (semPonto.length) avisos.push(`Marcadores não reconhecidos (ficam no e-mail como estão): ${semPonto.map((n) => `{{${n}}}`).join(", ")}`);
  if (/\{\{\{/.test(limpo)) avisos.push("Há marcadores com três chaves ({{{...}}}); use duas.");
  if (/\*\|[A-Z_]+\|\*|%[A-Z_]+%/.test(limpo)) avisos.push("Há códigos de outra ferramenta (como *|UNSUB|* ou %UNSUBSCRIBELINK%); eles não funcionam aqui.");
  if (linksComUnsub > 1) avisos.push("Há mais de um link de descadastro.");

  let html = (doctype && DOCTYPE_SEGURO.test(doctype) ? doctype : doctype ? "<!doctype html>" : "") + limpo;
  html = html.replace(/href="\s*\{\{\s*unsubscribe_url\s*\}\}\s*"/gi, 'href="{{unsubscribe_url}}"');
  const bytes = new TextEncoder().encode(html).length;
  if (bytes > MAX_TEMPLATE_HTML_BYTES) erros.push(`HTML grande demais: ${Math.ceil(bytes / 1024)} KB depois de limpo (limite de 64 KB)`);
  else if (bytes > 50 * 1024) avisos.push(`HTML grande (${Math.ceil(bytes / 1024)} KB). O Gmail corta e-mails perto de 100 KB.`);
  if (!limpo.trim()) erros.push("Depois da limpeza, o HTML ficou vazio.");

  return erros.length ? { ok: false, erros: [...new Set(erros)], avisos } : { ok: true, html, avisos };
}
