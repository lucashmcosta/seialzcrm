// Leitura de CSS do HTML próprio, sem dependências externas (importável sem risco por quem precisa fechar em erro).
// - lerRegras: uma passada linear (aspas, comentários, blocos @ e CSS aninhado).
// - descadastroEscondido / descadastroEscondidoPorRegra: o link de sair da lista não pode ficar escondido.
//   Barreira de boa-fé: não segue herança, nem um <div> escondido em volta; o List-Unsubscribe e a parte em texto
//   continuam com o link.

export interface Regra { seletores: string[]; corpo: string; emAt: boolean; aninhada: boolean }

/** Divide em "," fora de aspas, colchetes e parênteses. */
function dividirSeletores(p: string): string[] {
  const out: string[] = [];
  let atual = "", aspas: string | null = null, prof = 0;
  for (const c of p) {
    if (aspas) { if (c === aspas) aspas = null; atual += c; continue; }
    if (c === "'" || c === '"') aspas = c;
    else if (c === "(" || c === "[") prof++;
    else if (c === ")" || c === "]") prof = Math.max(0, prof - 1);
    if (c === "," && prof === 0) { out.push(atual.trim()); atual = ""; } else atual += c;
  }
  if (atual.trim()) out.push(atual.trim());
  return out.filter(Boolean);
}

/** Lê as regras de um CSS em uma passada. Comentários somem (dentro e fora das regras); aspas são opacas. */
export function lerRegras(css: string): Regra[] {
  const regras: Regra[] = [];
  const pilhaAt: boolean[] = [];
  let i = 0, prelude = "", parPrelude = 0;
  const pularAspas = (j: number) => { const f = css.indexOf(css[j], j + 1); return f === -1 ? css.length : f + 1; };
  while (i < css.length) {
    const ch = css[i];
    if (ch === "/" && css[i + 1] === "*") { const f = css.indexOf("*/", i + 2); i = f === -1 ? css.length : f + 2; continue; }
    if (ch === "'" || ch === '"') { const f = pularAspas(i); prelude += css.slice(i, f); i = f; continue; }
    if (ch === "(") parPrelude++;
    if (ch === ")") parPrelude = Math.max(0, parPrelude - 1);
    if (ch === ";" && parPrelude === 0 && prelude.trim().startsWith("@")) { prelude = ""; i++; continue; } // @import ...;
    if (ch === "{" && parPrelude === 0) {
      const p = prelude.trim(); prelude = "";
      if (p.startsWith("@")) { pilhaAt.push(true); i++; continue; }
      // corpo até o "}" do mesmo nível; comentários somem; "{" dentro = CSS aninhado (regra ignorada inteira)
      let j = i + 1, corpo = "", prof = 0, aninhada = false;
      while (j < css.length) {
        const c = css[j];
        if (c === "/" && css[j + 1] === "*") { const f = css.indexOf("*/", j + 2); j = f === -1 ? css.length : f + 2; corpo += " "; continue; }
        if (c === "'" || c === '"') { const f = pularAspas(j); corpo += css.slice(j, f); j = f; continue; }
        if (c === "{") { prof++; aninhada = true; }
        if (c === "}") { if (prof === 0) break; prof--; }
        corpo += c; j++;
      }
      regras.push({ seletores: dividirSeletores(p), corpo, emAt: pilhaAt.length > 0, aninhada });
      i = j + 1; continue;
    }
    if (ch === "}") { pilhaAt.pop(); prelude = ""; parPrelude = 0; i++; continue; }
    prelude += ch; i++;
  }
  return regras;
}

/** Declarações em texto original ("prop: valor"), divididas em ";" fora de aspas e parênteses. */
export function declaracoesBrutas(css: string): string[] {
  const out: string[] = [];
  let atual = "", aspas: string | null = null, par = 0;
  for (const ch of css) {
    if (aspas) { if (ch === aspas) aspas = null; atual += ch; continue; }
    if (ch === "'" || ch === '"') aspas = ch;
    else if (ch === "(") par++;
    else if (ch === ")") par = Math.max(0, par - 1);
    else if (ch === ";" && par === 0) { if (atual.trim()) out.push(atual.trim()); atual = ""; continue; }
    atual += ch;
  }
  if (atual.trim()) out.push(atual.trim());
  return out.filter((d) => d.indexOf(":") > 0);
}

/** Declarações com o nome da propriedade e o valor em minúsculas (para checagens). */
export function declaracoes(css: string): Array<{ prop: string; valor: string }> {
  return declaracoesBrutas(css).map((d) => {
    const k = d.indexOf(":");
    return { prop: d.slice(0, k).trim().toLowerCase(), valor: d.slice(k + 1).trim().toLowerCase() };
  });
}

/** Nome da propriedade de uma declaração em texto original. */
export const propDe = (d: string) => d.slice(0, d.indexOf(":")).trim().toLowerCase();

const numero = (v: string) => { const m = /^([+-]?[0-9.]+(?:e[+-]?\d+)?)([a-z%]*)/.exec(v.replace(/\s*!\s*important$/, "")); return m ? { n: Number(m[1]), u: m[2] } : null; };

/** Estilo que esconde o link de descadastro (declaração por declaração; comentários fora). */
export function descadastroEscondido(style: string): boolean {
  return declaracoes(style.replace(/\/\*[\s\S]*?\*\//g, " ")).some(({ prop, valor }) => {
    const v = valor.replace(/\s*!\s*important$/, "");
    if (prop === "display" && v === "none") return true;
    if (prop === "visibility" && v === "hidden") return true;
    if (prop === "color" && v === "transparent") return true;
    if (prop === "transform" && /scale[xyz]?\(\s*[+-]?0*\.?0*\s*[,)]/.test(v)) return true;
    if ((prop === "left" || prop === "top" || prop === "text-indent") && /^-\d{3,}/.test(v)) return true;
    if (["font-size", "height", "max-height", "width", "max-width"].includes(prop)) {
      if (/^calc\(\s*[+-]?0*\.?0*[a-z%]*\s*\)$/.test(v)) return true;
      const x = numero(v);
      if (!x) return false;
      if (x.n <= 0) return true;
      if (prop === "font-size") return (x.u === "px" && x.n < 6) || (x.u === "pt" && x.n < 5) || ((x.u === "em" || x.u === "rem") && x.n < 0.4) || (x.u === "%" && x.n < 40);
      return false;
    }
    if (prop === "opacity") {
      const x = numero(v);
      return !!x && (x.u === "%" ? x.n < 20 : x.n < 0.2);
    }
    return false;
  });
}

const blocosStyle = (html: string) => [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]);

/**
 * Link de descadastro escondido por uma regra do <style>: a última parte do seletor mira o link (a, *, uma classe
 * ou o id dele, ou um seletor que começa com ":" ou "[" e pode atingir qualquer elemento), inclusive dentro de @media.
 */
export function descadastroEscondidoPorRegra(html: string): boolean {
  const link = /<a\b([^>]*\bhref="\{\{unsubscribe_url\}\}"[^>]*)>/i.exec(html);
  if (!link) return false;
  const classes = (/\sclass="([^"]*)"/i.exec(link[1])?.[1] ?? "").split(/\s+/).filter(Boolean).map((c) => c.toLowerCase());
  const id = /\sid="([^"]*)"/i.exec(link[1])?.[1]?.toLowerCase();
  const mira = (sel: string) => {
    const ultimo = (sel.trim().split(/\s*[\s>+~]\s*/).pop() ?? "").toLowerCase();
    if (!ultimo || ultimo.includes("*") || /^[:\[]/.test(ultimo) || /^a(?![a-z0-9-])/.test(ultimo)) return true;
    const cls = [...ultimo.matchAll(/\.([a-z0-9_-]+)/g)].map((m) => m[1]);
    const ids = [...ultimo.matchAll(/#([a-z0-9_-]+)/g)].map((m) => m[1]);
    return cls.some((c) => classes.includes(c)) || (!!id && ids.includes(id));
  };
  return blocosStyle(html).some((css) => lerRegras(css).some((r) => descadastroEscondido(r.corpo) && r.seletores.some(mira)));
}
