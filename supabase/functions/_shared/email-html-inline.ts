// "Inline" do CSS do HTML próprio, no salvamento (depois da limpeza). Por quê: o Gmail ignora as regras do <style>
// que miram o <body> e não carrega fontes da web. Copiando as regras para o style="" de cada elemento, a fonte
// reserva que a pessoa escolheu (ex.: 'Lora', Georgia, serif → Georgia) vale no Gmail; o <style> continua (o
// @import da fonte e o @media), e quem carrega fonte da web (Apple Mail, iPhone, Outlook do Mac) mostra a fonte.
// O resultado volta para a limpeza completa: o que é salvo é sempre a saída validada.
import juice from "npm:juice@11.1.1";

// Propriedades de texto que o <body> passa por herança e o Gmail perde junto com o estilo do <body>.
const HERDADAS = ["font-family", "font-size", "line-height", "color", "letter-spacing", "font-weight"];
const MARCA_CONTEINER = "seialz-corpo";

/** Lê "a: b; c: d" do style do <body> e devolve só as propriedades de texto herdáveis. */
function textoDoBody(style: string): string {
  return style.split(";").map((d) => d.trim()).filter((d) => {
    const nome = d.split(":")[0]?.trim().toLowerCase();
    return !!nome && HERDADAS.includes(nome) && d.includes(":");
  }).map((d) => `${d};`).join(" "); // mesmo formato que o juice escreve ("a: b; c: d;"): salvar de novo não muda nada
}

export function inlineCss(html: string): string {
  const out = juice(html, {
    preserveMediaQueries: true, preserveImportant: true, preserveFontFaces: true, removeStyleTags: false,
    insertPreservedExtraCss: true, applyWidthAttributes: false, applyHeightAttributes: false,
    applyAttributesTableElements: false, webResources: { images: false, scripts: false, links: false },
  });
  // O texto do <body> num contêiner por dentro (uma vez só: salvar de novo não aninha outro).
  if (out.includes(`class="${MARCA_CONTEINER}"`)) return out;
  const body = /<body\b([^>]*)>/i.exec(out);
  const estilo = body ? /\sstyle="([^"]*)"/i.exec(body[1])?.[1] ?? "" : "";
  const texto = textoDoBody(estilo);
  if (!body || !texto || !/<\/body>/i.test(out)) return out;
  const abre = body.index + body[0].length;
  const fecha = out.search(/<\/body>/i);
  return `${out.slice(0, abre)}<div class="${MARCA_CONTEINER}" style="${texto}">${out.slice(abre, fecha)}</div>${out.slice(fecha)}`;
}
