// Modelos de e-mail com HTML próprio: salvar (limpa e valida no servidor) e pré-visualizar.
// O navegador não grava a coluna html (concessão por coluna, migração 20261221120000): com HTML, o modelo inteiro é
// gravado aqui, numa escrita só. Sem HTML, a tela continua salvando direto, como sempre.
// A biblioteca de limpeza é importada sob demanda: se ela falhar, só estas ações falham (conexão, domínios e
// e-mail de teste continuam funcionando).
import type { CadenceVariableContext } from "../_shared/cadence-variables.ts";
import { fillEmail, previewCustomHtml } from "../_shared/email-send-core.ts";
import { UNSUBSCRIBE_TOKEN } from "../_shared/email-html.ts";
// Sem dependências externas: a checagem de descadastro escondido nunca fica de fora por falha de importação.
import { descadastroEscondidoPorRegra } from "../_shared/email-html-css.ts";

const UNSUB = /\{\{\s*unsubscribe_url\s*\}\}/i;
const PREFIXOS = new Set(["contact", "opportunity", "owner", "org", "custom"]);

type Json = (body: unknown, status?: number) => Response;
type Limpeza = { ok: true; html: string; avisos: string[] } | { ok: false; erros: string[]; avisos: string[] };

/**
 * Limpa o código da pessoa e faz o inline do CSS. Devolve o código limpo (vai para html_source, é o que o editor
 * mostra) e o HTML final (vai para html, é o que sai). Se o inline revelar um problema (ex.: link de descadastro
 * escondido por classe), recusa com o motivo; se só passar do tamanho ou não puder rodar, salva sem o inline e avisa.
 */
async function limpar(html: string): Promise<(Limpeza & { source?: string }) | { falhou: true }> {
  let limparHtmlDoModelo: (h: string) => Limpeza;
  try {
    ({ limparHtmlDoModelo } = await import("../_shared/email-html-sanitize.ts"));
  } catch (e) {
    console.error("[email-settings] limpeza indisponível", String(e));
    return { falhou: true };
  }
  const r = limparHtmlDoModelo(html);
  if (!r.ok) return r;
  let inlineMod: typeof import("../_shared/email-html-inline.ts") | null = null;
  try { inlineMod = await import("../_shared/email-html-inline.ts"); } catch (e) { console.error("[email-settings] inline indisponível", String(e)); }
  // Descadastro escondido por uma regra do <style>: vale com ou sem o inline (o inline pode ser pulado).
  if (descadastroEscondidoPorRegra(r.html)) {
    return { ok: false, erros: ["O link para sair da lista não pode ficar escondido por uma regra do <style> (tamanho, opacidade ou display zero)."], avisos: r.avisos };
  }
  const semInline = (aviso: string) => ({ ok: true as const, html: r.html, source: r.html, avisos: [...r.avisos, aviso] });
  let inline: { html: string; ignoradas?: number } | { html: null; motivo: string };
  try {
    if (!inlineMod) throw new Error("módulo de inline indisponível");
    inline = inlineMod.inlineCss(r.html);
  } catch (e) {
    console.error("[email-settings] inline indisponível", String(e));
    return semInline("Não foi possível aplicar o CSS nos elementos agora; no Gmail, a fonte e as cores do <style> podem não aparecer.");
  }
  if (inline.html === null) return semInline(`${inline.motivo}: no Gmail, a fonte e as cores do <style> podem não aparecer.`);
  const r2 = limparHtmlDoModelo(inline.html);
  const ignoradas = inline.ignoradas ?? 0;
  const avisoIgnoradas = ignoradas ? [`${ignoradas} regra(s) do <style> com seletores complexos (~, +, :nth-child etc.) ficaram só no <style>: valem onde o e-mail aceita <style>, mas não no Gmail.`] : [];
  if (r2.ok) return { ok: true, html: r2.html, source: r.html, avisos: [...r.avisos, ...avisoIgnoradas] };
  const tamanho = r2.erros.filter((e) => e.includes("grande demais"));
  if (tamanho.length === r2.erros.length) {
    return semInline(`Com o CSS aplicado nos elementos, o HTML passaria de 64 KB (${tamanho[0].replace(/^.*?: /, "")}). Evite regras com * ou muito genéricas; por ora, no Gmail, a fonte e as cores do <style> podem não aparecer.`);
  }
  return { ok: false, erros: r2.erros.filter((e) => !e.includes("grande demais")).map((e) => `Com o CSS aplicado: ${e}`), avisos: r.avisos };
}

/** Avisos que dependem do modelo (não só do HTML): descadastro, marcadores com prefixo desconhecido. */
function avisosDoModelo(html: string, isMarketing: boolean): string[] {
  const avisos: string[] = [];
  if (isMarketing && !UNSUB.test(html)) avisos.push(`O HTML não tem ${UNSUBSCRIBE_TOKEN}: vamos acrescentar no fim o rodapé com o link para sair da lista.`);
  if (!isMarketing && UNSUB.test(html)) avisos.push("Este modelo não é de marketing: o link para sair da lista é removido do e-mail.");
  const desconhecidos = [...new Set([...html.matchAll(/\{\{\s*([a-z_]+)\.[a-z0-9_.]+\s*\}\}/gi)].map((m) => m[1].toLowerCase()).filter((p) => !PREFIXOS.has(p)))];
  if (desconhecidos.length) avisos.push(`Marcadores que nunca terão valor (o e-mail não sairia): ${desconhecidos.map((p) => `{{${p}.…}}`).join(", ")}`);
  return avisos;
}

function camposBasicos(body: Record<string, any>) {
  const name = String(body.name ?? "").trim(), subject = String(body.subject ?? "").trim(), text = String(body.body ?? "");
  const html = typeof body.html === "string" && body.html.trim() ? body.html : null;
  const erros: string[] = [];
  if (!name || !subject || !text.trim()) erros.push("Preencha nome, assunto e texto.");
  if ([name, subject, text, html ?? ""].some((v) => v.includes("\u0000"))) erros.push("O modelo tem um caractere inválido (NUL).");
  // Antes de limpar: a limpeza roda duas vezes (estabilidade); entrada enorme só gastaria CPU.
  if (html && new TextEncoder().encode(html).length > 256 * 1024) erros.push("HTML grande demais para colar (limite de 256 KB antes da limpeza; 64 KB depois).");
  if (UNSUB.test(subject) || UNSUB.test(text)) erros.push(`${UNSUBSCRIBE_TOKEN} só funciona no HTML, como endereço de um link.`);
  return { name: name.slice(0, 200), subject: subject.slice(0, 300), text, html, isMarketing: !!body.is_marketing, erros };
}

// deno-lint-ignore no-explicit-any
export async function saveTemplate(admin: any, orgId: string, me: string | null, body: Record<string, any>, json: Json) {
  const c = camposBasicos(body);
  if (c.erros.length) return json({ error: "invalid_template", erros: c.erros, avisos: [] }, 400);
  let html: string | null = null;
  let source: string | null = null;
  let avisos: string[] = [];
  if (c.html) {
    const r = await limpar(c.html);
    if ("falhou" in r) return json({ error: "sanitizer_unavailable" }, 503);
    if (!r.ok) return json({ error: "html_invalid", erros: r.erros, avisos: r.avisos }, 400);
    html = r.html;
    source = r.source ?? r.html;
    avisos = [...r.avisos, ...avisosDoModelo(r.html, c.isMarketing)];
  }
  const row = { name: c.name, subject: c.subject, body: c.text, html, html_source: source, is_marketing: c.isMarketing, updated_at: new Date().toISOString() };
  const id = typeof body.template_id === "string" && /^[0-9a-f-]{36}$/i.test(body.template_id) ? body.template_id : null;
  const q = id
    ? admin.from("email_templates").update(row).eq("id", id).eq("organization_id", orgId).is("deleted_at", null).select("id").maybeSingle()
    : admin.from("email_templates").insert({ ...row, organization_id: orgId, created_by: me }).select("id").single();
  const { data, error } = await q;
  if (error) return json({ error: "save_failed" }, 500);
  if (!data) return json({ error: "template_not_found" }, 404);
  return json({ ok: true, id: data.id, html, html_source: source, avisos });
}

/** Valores de exemplo para a prévia (campos personalizados aparecem como "exemplo de <campo>"). */
function contextoDeExemplo(orgName: string): CadenceVariableContext {
  return {
    contact: { full_name: "Maria Exemplo da Silva", first_name: "Maria", email: "maria@exemplo.com.br", phone: "+55 11 90000-0000" },
    opportunity: { title: "Oportunidade de exemplo", amount: 1500, currency: "BRL" },
    owner: { full_name: "Responsável Exemplo", first_name: "Responsável" },
    org: { name: orgName },
    custom: new Proxy({}, { get: (_t, k) => (typeof k === "string" ? `exemplo de ${k}` : undefined) }) as Record<string, unknown>,
  };
}

// deno-lint-ignore no-explicit-any
export async function previewTemplate(admin: any, orgId: string, body: Record<string, any>, json: Json) {
  const c = camposBasicos({ ...body, name: body.name || "prévia" });
  if (!c.html) return json({ error: "html_required" }, 400);
  // Tamanho e NUL barram antes de limpar, como no salvamento (os outros erros só aparecem como aviso na prévia).
  const barrar = c.erros.filter((e) => e.includes("256 KB") || e.includes("NUL"));
  if (barrar.length) return json({ error: "invalid_template", erros: barrar, avisos: [] }, 400);
  const r = await limpar(c.html);
  if ("falhou" in r) return json({ error: "sanitizer_unavailable" }, 503);
  if (!r.ok) return json({ ok: false, erros: r.erros, avisos: r.avisos });
  const { data: org } = await admin.from("organizations").select("name").eq("id", orgId).maybeSingle();
  const filled = fillEmail(c.subject, c.text, contextoDeExemplo(org?.name ?? "Sua organização"), r.html);
  const prev = await previewCustomHtml(admin, orgId, filled.html!, filled.body, c.isMarketing);
  return json({
    ok: true, subject: filled.subject, html: prev.html, erros: c.erros,
    avisos: [...r.avisos, ...avisosDoModelo(r.html, c.isMarketing), ...prev.warnings,
      ...(filled.missing.length ? [`Sem valor de exemplo: ${filled.missing.join(", ")}`] : [])],
  });
}
