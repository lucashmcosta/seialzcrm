// Ferramenta "Conferir documentos" do agente: lê as fotos e PDFs que o cliente mandou desde a última resposta,
// guarda no cadastro e devolve um resumo para o agente responder (o que entrou e o que ainda falta).
// Configuração por agente em tool_settings.read_documents; nada fixo por organização.
import { buildPdf, type StoreInput, type StoreOutcome } from "./guardar.ts";
import { type ReaderDocType, type ReadInput, type ReadOutcome, type ReaderTarget, shouldRetryRotated } from "./leitor.ts";

export const READ_DOCUMENTS_TOOL = "read_documents";
/** No máximo tantos arquivos por resposta: o resto fica para a próxima mensagem. */
export const MAX_FILES_PER_REPLY = 5;

export interface DocGroup {
  label: string;
  /** Qualquer um destes códigos atende o grupo (ex.: RG ou CNH). */
  any_of: string[];
  /** Só pede quando o campo personalizado (nome interno) tem um destes valores. Sem condição = sempre. */
  when?: { field: string; in: string[] };
}

export interface ReadDocumentsSettings {
  model?: string;
  groups: DocGroup[];
  single_side_ok?: string[];
  review_all?: boolean;
  /** Nota para a equipe quando tudo chega e a conversa volta para ela. */
  complete_summary?: string;
  /** Tipos em que vale captura de tela do aplicativo ou site da empresa (ex.: comprovante de residência). */
  screenshot_ok?: string[];
}

export const DEFAULT_COMPLETE_SUMMARY = "Todos os documentos pedidos chegaram e estão no cadastro, a conferir. Próximo passo com a equipe.";

const strArr = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "").map((x) => x.trim()) : []);

/** Configuração válida ou null (sem grupos não há o que pedir). */
export function parseReadDocumentsSettings(raw: unknown): ReadDocumentsSettings | null {
  const o = (raw ?? {}) as Record<string, unknown>;
  const groups = (Array.isArray(o.groups) ? o.groups : [])
    .map((g: any): DocGroup => {
      const field = typeof g?.when?.field === "string" ? g.when.field.trim() : "";
      const values = strArr(g?.when?.in);
      const group: DocGroup = { label: typeof g?.label === "string" ? g.label.trim() : "", any_of: strArr(g?.any_of) };
      if (field && values.length) group.when = { field, in: values };
      return group;
    })
    .filter((g) => g.label && g.any_of.length);
  if (!groups.length) return null;
  const summary = typeof o.complete_summary === "string" ? o.complete_summary.trim() : "";
  return {
    model: typeof o.model === "string" && o.model.trim() ? o.model.trim() : undefined,
    groups,
    single_side_ok: strArr(o.single_side_ok),
    review_all: o.review_all === true,
    screenshot_ok: strArr(o.screenshot_ok),
    ...(summary ? { complete_summary: summary.slice(0, 500) } : {}),
  };
}

const norm = (v: string) => v.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

/**
 * Grupos que valem para este caso. Grupo com condição só entra quando o campo tem um dos valores;
 * campo vazio ou desconhecido não pede o grupo (melhor a equipe pedir do que o agente pedir errado).
 */
export function activeGroups(groups: DocGroup[], fields: Record<string, string>): DocGroup[] {
  return groups.filter((g) => {
    if (!g.when) return true;
    const value = fields[g.when.field];
    return !!value && g.when.in.some((v) => norm(v) === norm(value));
  });
}

/** Situação dos documentos para o agente (sem dados dos documentos, só o que já está e o que falta). */
export function documentsStatusNote(missing: string[]): string {
  return missing.length
    ? `Documentos que ainda faltam no cadastro desta cliente: ${missing.join("; ")}. Peça só estes, ` +
      "um pouco de cada vez se ela tiver dificuldade, e explique como mandar (foto nítida, com boa luz, documento inteiro; frente e verso quando tiver dois lados)."
    : "Todos os documentos pedidos já estão no cadastro. Não peça mais nenhum documento.";
}

/** Primeira mensagem depois da passagem (a cliente acabou de assinar; o agradecimento já foi enviado). */
export function kickoffInstruction(missing: string[]): string {
  return "[A cliente acabou de assinar o contrato e a conversa passou para você, que cuida dos próximos passos. " +
    "O agradecimento pela assinatura já foi enviado: não agradeça de novo nem fale do contrato. " +
    (missing.length
      ? `Escreva uma mensagem curta pedindo os documentos para darmos entrada no pedido: ${missing.join("; ")}. ` +
        "Diga que pode mandar foto pelo WhatsApp mesmo (nítida, com boa luz, documento inteiro; frente e verso quando tiver dois lados).]"
      : "Os documentos já estão no cadastro: diga que já recebemos tudo e que a equipe segue com o pedido.]");
}

export const requestedCodes = (s: ReadDocumentsSettings) => [...new Set(s.groups.flatMap((g) => g.any_of))];

export interface CurrentDocState {
  code: string;
  isIncomplete: boolean;
}

/** Grupos ainda não atendidos. Um documento incompleto (só um lado) não atende, mas muda a frase. */
export function missingGroups(groups: DocGroup[], current: CurrentDocState[], typeName: (code: string) => string): string[] {
  const out: string[] = [];
  for (const g of groups) {
    const inGroup = current.filter((d) => g.any_of.includes(d.code));
    if (inGroup.some((d) => !d.isIncomplete)) continue;
    const half = inGroup.find((d) => d.isIncomplete);
    out.push(half ? `${g.label} (falta o outro lado do ${typeName(half.code)})` : g.label);
  }
  return out;
}

export interface InboundMedia {
  id: string;
  url: string;
  /** Já guardado neste envio (outra chamada leu antes): entra no resumo sem ler de novo. */
  stored?: { typeName: string; lado: string | null };
}

export interface DocsAgentDeps {
  /** Fotos e PDFs do cliente desde a última resposta, do mais antigo ao mais novo (os já guardados vêm com `stored`). */
  pendingMedia(limit: number): Promise<InboundMedia[]>;
  /** Hora da última resposta à cliente (o que chegou depois é o mesmo envio). */
  lastReplyAt(): Promise<string | null>;
  knownTypes(): Promise<ReaderDocType[]>;
  fetchMedia(m: InboundMedia): Promise<{ bytes: Uint8Array; mimeType: string } | null>;
  read(input: ReadInput): Promise<ReadOutcome>;
  store(input: StoreInput): Promise<StoreOutcome>;
  currentDocs(): Promise<CurrentDocState[]>;
  /** Valores dos campos personalizados da cliente (oportunidade por cima do contato), pelo nome interno. */
  fieldValues(): Promise<Record<string, string>>;
  stamp(messageId: string, typeName: string): Promise<void>;
  logUsage(model: string, inputTokens: number, outputTokens: number): Promise<void>;
}

export interface DocsAgentContext {
  organizationId: string;
  contactId: string;
  contactName: string | null;
  target: ReaderTarget | null;
  settings: ReadDocumentsSettings;
}

export interface FileResult {
  messageId: string;
  /** Linha do resumo para o agente; sem dados do documento além do tipo e do lado. */
  line: string;
  stored: boolean;
}

export interface DocsAgentResult {
  files: FileResult[];
  missing: string[];
  /** Instrução para o agente responder; null quando não houve leitura (o agente segue como hoje). */
  note: string | null;
}

const SIDE_WORDS: Record<string, string> = { frente: "frente", verso: "verso", frente_e_verso: "frente e verso" };

async function readWithRetry(deps: DocsAgentDeps, input: ReadInput): Promise<ReadOutcome> {
  const first = await deps.read(input);
  if (first.status === "read" && first.usage) await deps.logUsage(first.model, first.usage.inputTokens, first.usage.outputTokens);
  if (first.status !== "read" || !shouldRetryRotated(first.reading, input.requested)) return first;
  // Arquivo torto e leitura falhou: lê de novo com a página já girada (PDF de uma página, sem reprocessar a imagem).
  const pdf = await buildPdf([{ bytes: input.media.bytes, mimeType: input.media.mimeType, rotate: first.reading.giro }]);
  if (!pdf) return first;
  const second = await deps.read({ ...input, media: { bytes: pdf, mimeType: "application/pdf" } });
  if (second.status === "read" && second.usage) await deps.logUsage(second.model, second.usage.inputTokens, second.usage.outputTokens);
  // A página já foi girada: guardar com giro zero a partir do arquivo original exige somar o giro da 1ª leitura.
  return second.status === "read" ? { ...second, reading: { ...second.reading, giro: first.reading.giro } } : first;
}

/** O que falta para este caso (grupos com condição pelos campos da cliente). */
export async function missingForCase(deps: Pick<DocsAgentDeps, "currentDocs" | "fieldValues">, settings: ReadDocumentsSettings, nameOf: (code: string) => string): Promise<string[]> {
  const [current, fields] = await Promise.all([deps.currentDocs(), deps.fieldValues()]);
  return missingGroups(activeGroups(settings.groups, fields), current, nameOf);
}

export async function processInboundDocuments(deps: DocsAgentDeps, ctx: DocsAgentContext): Promise<DocsAgentResult> {
  const requested = requestedCodes(ctx.settings);
  const pending = await deps.pendingMedia(MAX_FILES_PER_REPLY);
  if (!pending.length) return { files: [], missing: [], note: null };
  const batchSince = await deps.lastReplyAt();
  const known = await deps.knownTypes();
  const nameOf = (code: string) => known.find((t) => t.code === code)?.name ?? code;
  const files: FileResult[] = [];
  let anyRead = false;

  for (const m of pending) {
    if (m.stored) {
      anyRead = true;
      const side = SIDE_WORDS[m.stored.lado ?? ""] ? ` (${SIDE_WORDS[m.stored.lado ?? ""]})` : "";
      // O que ainda falta sai da lista abaixo (cadastro atual); esta linha só diz que o arquivo entrou.
      files.push({ messageId: m.id, line: `${m.stored.typeName}${side}: guardado no cadastro`, stored: true });
      continue;
    }
    const media = await deps.fetchMedia(m);
    if (!media) {
      files.push({ messageId: m.id, line: "um arquivo que não consegui abrir (a equipe confere)", stored: false });
      continue;
    }
    const out = await readWithRetry(deps, { target: ctx.target, media, known, requested, screenshotOk: ctx.settings.screenshot_ok });
    if (out.status !== "read") {
      files.push({ messageId: m.id, line: "um arquivo que não consegui conferir (a equipe confere)", stored: false });
      continue;
    }
    anyRead = true;
    const r = out.reading;
    const stored = await deps.store({
      organizationId: ctx.organizationId, contactId: ctx.contactId, messageId: m.id, media, reading: r, requested,
      contactName: ctx.contactName, options: { singleSideOk: ctx.settings.single_side_ok, reviewAll: ctx.settings.review_all, batchSince },
    });
    const side = SIDE_WORDS[r.lado] ? ` (${SIDE_WORDS[r.lado]})` : "";
    if (stored.status === "stored") {
      await deps.stamp(m.id, stored.typeName);
      files.push({ messageId: m.id, line: `${stored.typeName}${side}: guardado no cadastro${stored.isIncomplete ? ", falta o outro lado" : ""}`, stored: true });
    } else if (stored.status === "skipped" && (stored.why === "duplicate" || stored.why === "already_stored")) {
      files.push({ messageId: m.id, line: `${nameOf(r.tipo)}${side}: já estava no cadastro`, stored: false });
    } else if (stored.status === "skipped" && stored.why === "retry") {
      files.push({ messageId: m.id, line: `${nameOf(r.tipo)}${side}: não deu para ler. Peça outra foto: ${r.problema ?? "nítida, com boa luz e o documento inteiro"}`, stored: false });
    } else if (stored.status === "skipped" && stored.why === "not_requested") {
      files.push({ messageId: m.id, line: `${r.tipo === "OUTRO" ? "um arquivo que não é nenhum dos documentos pedidos" : `${nameOf(r.tipo)}, que não foi pedido`}${r.problema ? `. ${r.problema}` : ""}`, stored: false });
    } else {
      files.push({ messageId: m.id, line: `${nameOf(r.tipo)}${side}: recebido, a equipe confere`, stored: false });
    }
  }

  const missing = await missingForCase(deps, ctx.settings, nameOf);
  if (!anyRead) return { files, missing, note: null };
  const note = [
    "[Conferência automática dos arquivos que o cliente acabou de enviar:",
    ...files.map((f) => `- ${f.line}`),
    missing.length ? `Ainda faltam: ${missing.join("; ")}.` : "Todos os documentos pedidos já estão no cadastro.",
    "Responda em poucas frases: agradeça, diga o que ficou certo e o que ainda falta ou precisa ser reenviado. Não repita nomes, números nem dados dos documentos.]",
  ].join("\n");
  return { files, missing, note };
}
