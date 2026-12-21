// HTML próprio do modelo de e-mail, na hora do envio. O HTML chega ao banco já limpo (email-html-sanitize.ts, só
// no salvamento pela edge email-settings); aqui não há biblioteca de limpeza, de propósito: esta parte roda nas
// réguas (cadence-dispatch), que também mandam WhatsApp e criam tarefas.
// - fillHtml: preenche os marcadores escapando cada valor; confere os links que dependem de marcador.
// - finishCustomEmail: troca o descadastro, garante o link em marketing e mede o tamanho final.
import type { CadenceVariableContext } from "./cadence-variables.ts";
import { resolveCadenceVariables } from "./cadence-variables.ts";
import { type EmailBranding, emailText, esc } from "./email-resend.ts";

export const UNSUBSCRIBE_TOKEN = "{{unsubscribe_url}}";
const UNSUBSCRIBE_RE = /\{\{\s*unsubscribe_url\s*\}\}/gi;
const MARCADOR_RE = /\{\{\s*([a-z_]+(?:\.[a-z0-9_]+)+)\s*\}\}/gi;
/** O Gmail corta perto de 102 KB, justamente onde fica o descadastro. */
export const MAX_FINAL_HTML_BYTES = 90 * 1024;

const decodeEntities = (s: string) => s
  .replace(/&#x([0-9a-f]+);?/gi, (_m, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);?/g, (_m, d) => String.fromCodePoint(Number(d)))
  .replace(/&(quot|apos|lt|gt|amp|tab|newline|colon);/gi, (_m, n: string) =>
    ({ quot: '"', apos: "'", lt: "<", gt: ">", amp: "&", tab: "\t", newline: "\n", colon: ":" } as Record<string, string>)[n.toLowerCase()]);

/** Esquema de uma URL como o navegador/cliente de e-mail a enxergaria (sem espaços e controles). */
function scheme(url: string): string | null {
  const clean = decodeEntities(url).replace(/[\u0000- \u007f-\u009f]/g, "");
  const m = /^([a-z][a-z0-9+.-]*):/i.exec(clean);
  return m ? m[1].toLowerCase() : null;
}

/** http(s) tem de ser uma URL de verdade (com host), lida do jeito que o navegador leria. */
function urlValida(valor: string, sch: string): boolean {
  if (sch !== "http" && sch !== "https") return true;
  try { return !!new URL(decodeEntities(valor).trim()).host; } catch { return false; }
}

export type FilledHtml = { html: string; sentinel: string; missing: string[]; badLinks: string[] };

/**
 * Preenche os marcadores do HTML. Cada valor entra escapado. O descadastro vira um sentinela aleatório ANTES de
 * preencher, para que um valor de contato com o texto "{{unsubscribe_url}}" não seja confundido com o link real.
 * Links (href/src/background) que receberam marcador são conferidos: href só http, https, mailto e tel; src e
 * background só https. Fora disso o e-mail não sai (badLinks), em vez de sair com um link estranho.
 */
export function fillHtml(html: string, ctx: CadenceVariableContext): FilledHtml {
  const sentinel = `seialz-unsub-${crypto.randomUUID().replace(/-/g, "")}`;
  const missing: string[] = [];
  const badLinks: string[] = [];
  // Cada trecho é preenchido UMA vez: um valor que contenha "{{...}}" não é lido de novo como marcador.
  const preencher = (text: string) => text.replace(MARCADOR_RE, (_m, path: string) => {
    const r = resolveCadenceVariables({ v: `{{${path}}}` }, ctx);
    if (r.ok) return esc(r.values.v);
    missing.push(path);
    return "";
  });
  // Percorre tag por tag (o HTML vem da limpeza: atributos sempre com aspas duplas, e "<" e ">" escapados dentro
  // deles). Assim um texto ou um title com 'href="' não se passa por atributo de link.
  const saida = html.replace(/<[^<>]*>|[^<]+/g, (tok) => tok.startsWith("<") ? preencherTag(tok) : preencher(tok));
  function preencherTag(tag: string): string {
    if (!tag.includes("{{")) return tag;
    const cab = /^<([a-z][a-z0-9]*)/i.exec(tag);
    if (!cab) { badLinks.push(tag.slice(0, 80)); return ""; }
    const attrRe = /\s+([a-z][a-z0-9:_-]*)(?:="([^"]*)")?/giy;
    attrRe.lastIndex = cab[0].length;
    let fim = cab[0].length;
    const partes: string[] = [cab[0]];
    let m: RegExpExecArray | null;
    while ((m = attrRe.exec(tag))) {
      fim = attrRe.lastIndex;
      const [, nome, valor] = m;
      if (valor === undefined) { partes.push(` ${nome}`); continue; }
      const n = nome.toLowerCase();
      let v = n === "href" ? valor.replace(UNSUBSCRIBE_RE, sentinel) : valor;
      if (!MARCADOR_RE.test(v)) { MARCADOR_RE.lastIndex = 0; partes.push(` ${nome}="${v}"`); continue; }
      MARCADOR_RE.lastIndex = 0;
      v = preencher(v);
      if (["href", "src", "background", "srcset"].includes(n)) {
        const sch = scheme(v);
        const ok = n === "href" ? sch !== null && ["http", "https", "mailto", "tel"].includes(sch) && urlValida(v, sch)
          : n !== "srcset" && sch === "https" && urlValida(v, sch);
        if (!ok) { badLinks.push(`${n}="${valor}"`); continue; }
      }
      partes.push(` ${nome}="${v}"`);
    }
    const resto = tag.slice(fim);
    // Só sobra o fechamento ("/>" ou ">"); qualquer outra coisa é um formato que a limpeza não produz: não arrisca.
    if (!/^\s*\/?>$/.test(resto)) { badLinks.push(tag.slice(0, 80)); return ""; }
    return partes.join("") + resto;
  }
  return { html: saida, sentinel, missing: [...new Set(missing)], badLinks: [...new Set(badLinks)] };
}

/**
 * Finaliza o HTML preenchido: em marketing, o sentinela vira o link de descadastro; se o modelo não tinha o
 * marcador, o bloco padrão (rodapé da org + link) entra antes de </body>. Fora de marketing, o link com o
 * marcador é removido. Devolve também a parte em texto (mesma regra do e-mail padrão) e se passou do tamanho.
 */
export function finishCustomEmail(opts: {
  filled: FilledHtml; body: string; branding: EmailBranding; unsubscribeUrl: string | null;
}): { html: string; text: string; tooLarge: boolean } {
  const { sentinel } = opts.filled;
  let html = opts.filled.html;
  if (opts.unsubscribeUrl) {
    const url = esc(opts.unsubscribeUrl);
    // Só conta como descadastro o sentinela como endereço de um link (o salvamento já só aceita assim).
    if (html.includes(`href="${sentinel}"`)) {
      html = html.split(sentinel).join(url);
    } else {
      const footer = [
        opts.branding.footer_text ? esc(opts.branding.footer_text).replace(/\n/g, "<br>") : "",
        `<a href="${url}" style="color:#6b7280">Não quero mais receber estes e-mails</a>`,
      ].filter(Boolean).join("<br><br>");
      const bloco = `<div style="padding:16px 12px;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#6b7280;text-align:center">${footer}</div>`;
      html = /<\/body>/i.test(html) ? html.replace(/<\/body>/i, `${bloco}</body>`) : html + bloco;
    }
  } else {
    // Não é marketing: some o link (e o texto dele) que apontava para o descadastro, e qualquer sobra do sentinela.
    html = html.replace(new RegExp(`<a\\b[^>]*${sentinel}[^>]*>[\\s\\S]*?</a>`, "gi"), "").split(sentinel).join("");
  }
  const text = emailText(opts.body, opts.branding, opts.unsubscribeUrl);
  return { html, text, tooLarge: new TextEncoder().encode(html).length > MAX_FINAL_HTML_BYTES };
}
