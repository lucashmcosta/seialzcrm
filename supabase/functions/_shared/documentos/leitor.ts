// Leitor de documentos: confere a foto ou o PDF que o cliente mandou e devolve o que viu.
// Função do sistema, igual para todas as organizações:
// - os tipos que ele reconhece vêm do catálogo que a organização habilitou (códigos de document_types);
// - a lista do que foi pedido vem da configuração do agente;
// - a chave e o modelo são os da própria organização (quem chama resolve, como o agente já faz).
// Nunca lança: qualquer falha volta como { status: "not_read", reason }.
import { currentAiModel } from "../intelligence/agent-ai-credential.ts";

export const DEFAULT_READER_MODEL = "claude-haiku-5-5";
/** Código usado quando o arquivo não é nenhum dos tipos conhecidos. */
export const OTHER = "OUTRO";
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const PDF_MAX_BYTES = 32 * 1024 * 1024;

const IMAGE_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"];
const SIDES = ["frente", "verso", "frente_e_verso", "nao_se_aplica"] as const;
const ROTATIONS = [0, 90, 180, 270] as const;

export type Side = typeof SIDES[number];
export type Rotation = typeof ROTATIONS[number];

export interface ReaderDocType {
  code: string;
  name: string;
  hasTwoSides: boolean;
}

export interface ReaderTarget {
  provider: "anthropic" | "openai";
  apiKey: string;
  model: string;
}

export interface ReaderMedia {
  bytes: Uint8Array;
  mimeType: string;
}

export interface DocReading {
  /** Código do catálogo, ou OUTRO. */
  tipo: string;
  lado: Side;
  legivel: boolean;
  cortado: boolean;
  nome_titular: string | null;
  /** Em contas e comprovantes, o mês do vencimento (AAAA-MM). */
  data_referencia: string | null;
  /** Graus no sentido horário para o texto ficar de pé. */
  giro: Rotation;
  /** Aparece a foto do rosto da pessoa? Em documento de frente e verso, define o lado (frente = face com foto). */
  tem_foto_rosto?: boolean;
  /** Frase curta para o cliente quando há algo a corrigir; null quando está tudo certo. */
  problema: string | null;
}

export type NotReadReason =
  | "no_ai_key"
  | "unsupported_provider"
  | "unsupported_media"
  | "too_large"
  | "key_rejected"
  | "rate_limited"
  | "refused"
  | "invalid_output"
  | "ai_failure";

export interface ReaderUsage {
  inputTokens: number;
  outputTokens: number;
}

export type ReadOutcome =
  | { status: "read"; reading: DocReading; model: string; usage: ReaderUsage }
  | { status: "not_read"; reason: NotReadReason; model?: string; usage?: ReaderUsage };

export interface ReadInput {
  target: ReaderTarget | null;
  media: ReaderMedia;
  /** Tipos que a organização habilitou e que o leitor pode reconhecer. */
  known: ReaderDocType[];
  /** Códigos pedidos a este cliente (subconjunto de known). */
  requested: string[];
  /** Códigos em que a org aceita captura de tela de aplicativo ou site da empresa (ex.: comprovante de residência). */
  screenshotOk?: string[];
}

/** Dicas do catálogo, valem para qualquer organização que habilite o tipo. */
const HINTS: Record<string, string> = {
  RG: "inclui a Carteira de Identidade Nacional e o RG de qualquer estado, de qualquer modelo",
  CNH: "a carteira de motorista, impressa ou digital no aplicativo",
  CTPS: "a carteira de trabalho; a antiga, de papel, tem uma página com foto",
  COMPROVANTE_RESIDENCIA: "conta de luz, água, gás, telefone, internet ou fatura com endereço",
  CERTIDAO_NATIMORTO: "certidão de quem nasceu sem vida",
};

/** Escolhe o alvo do leitor a partir da chave que o agente já resolveu. Sem Claude, o leitor fica de fora. */
export function readerTarget(integrationSlug: string | null | undefined, apiKey: string | null | undefined, configuredModel?: string | null): ReaderTarget | null {
  if (!apiKey) return null;
  if (integrationSlug === "claude-ai") {
    return { provider: "anthropic", apiKey, model: String(currentAiModel(configuredModel || DEFAULT_READER_MODEL)) };
  }
  if (integrationSlug === "openai-gpt") return { provider: "openai", apiKey, model: configuredModel || "" };
  return null;
}

export function mediaKind(mimeType: string): "image" | "pdf" | null {
  const m = mimeType.toLowerCase().split(";")[0].trim();
  if (m === "application/pdf") return "pdf";
  if (m === "image/jpg") return "image";
  return IMAGE_TYPES.includes(m) ? "image" : null;
}

const normalizeMime = (mimeType: string) => {
  const m = mimeType.toLowerCase().split(";")[0].trim();
  return m === "image/jpg" ? "image/jpeg" : m;
};

export function buildReaderSystem(known: ReaderDocType[]): string {
  const types = known.map((t) => {
    const extra = [t.hasTwoSides ? "tem frente e verso" : "", HINTS[t.code] ?? ""].filter(Boolean).join("; ");
    return `- ${t.code}: ${t.name}${extra ? ` (${extra})` : ""}`;
  });
  return `Você confere documentos que clientes mandam por foto ou PDF pelo WhatsApp.
Olhe o arquivo e preencha o JSON. Não invente: se não dá para ler, diga que não está legível.

Tipos conhecidos (código: nome):
${types.join("\n")}
- ${OTHER}: qualquer outra coisa (comprovante de pagamento, print, foto comum, documento que não está na lista).

Campos:
- tipo: o código do tipo. Mesmo com a foto ruim, se dá para reconhecer o formato do documento (cores, cabeçalho, disposição), informe o tipo provável.
- lado: só para tipos que têm frente e verso; senão nao_se_aplica. frente é a face com a foto do rosto da pessoa; verso é a face sem foto do rosto (números, digital, QR code, observações). Vale para qualquer modelo e estado, mesmo que o documento chame as faces de outro jeito. frente_e_verso quando as duas faces aparecem no mesmo arquivo.
- tem_foto_rosto: true quando aparece a foto do rosto da pessoa no arquivo; senão false.
- legivel: false quando o que deveria aparecer naquele lado (nome, números, datas) não dá para ler com segurança. Um lado que não tem nome nem números, mas aparece nítido, está legível. Para ${OTHER}, diga só se a imagem está nítida.
- cortado: true quando parte do documento ficou fora da foto ou foi cortada e falta informação.
- nome_titular: o nome completo da pessoa a quem o documento pertence (na conta, o titular), exatamente como escrito; null se não aparece ou não dá para ler.
- data_referencia: em contas e comprovantes, o mês do vencimento no formato AAAA-MM; null nos demais.
- giro: quantos graus o arquivo precisa girar no sentido horário para o texto ficar de pé (0, 90, 180 ou 270).
- problema: quando o documento não é um dos pedidos, está ilegível, cortado ou é só um lado de um documento com frente e verso, uma frase curta e gentil para o cliente dizendo o que falta ou o que mandar de novo; senão null. Não repita números nem dados pessoais do documento na frase.`;
}

export function buildReaderUserText(known: ReaderDocType[], requested: string[], screenshotOk: string[] = []): string {
  const nameOf = (c: string) => known.find((t) => t.code === c)?.name ?? c;
  const names = requested.map(nameOf);
  const shots = screenshotOk.filter((c) => requested.includes(c)).map((c) => `${nameOf(c)} (${c})`);
  const shotRule = shots.length
    ? ` Nesta organização, captura de tela do aplicativo ou do site da empresa vale como ${shots.join(" ou ")}, desde que mostre o nome e o endereço: classifique com esse código.`
    : "";
  return `Documentos pedidos a este cliente: ${names.length ? names.join("; ") : "nenhum em especial"}.${shotRule} Confira este arquivo.`;
}

export function buildReaderSchema(known: ReaderDocType[]) {
  return {
    type: "object",
    additionalProperties: false,
    required: ["tipo", "lado", "legivel", "cortado", "nome_titular", "data_referencia", "giro", "tem_foto_rosto", "problema"],
    properties: {
      tipo: { type: "string", enum: [...new Set([...known.map((t) => t.code), OTHER])] },
      lado: { type: "string", enum: [...SIDES] },
      legivel: { type: "boolean" },
      cortado: { type: "boolean" },
      nome_titular: { type: ["string", "null"] },
      data_referencia: { type: ["string", "null"] },
      giro: { type: "integer", enum: [...ROTATIONS] },
      tem_foto_rosto: { type: "boolean" },
      problema: { type: ["string", "null"] },
    },
  };
}

function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export function buildReaderRequest(target: ReaderTarget, media: ReaderMedia, known: ReaderDocType[], requested: string[], screenshotOk: string[] = []) {
  const data = toBase64(media.bytes);
  const block = mediaKind(media.mimeType) === "pdf"
    ? { type: "document", source: { type: "base64", media_type: "application/pdf", data } }
    : { type: "image", source: { type: "base64", media_type: normalizeMime(media.mimeType), data } };
  return {
    url: "https://api.anthropic.com/v1/messages",
    headers: { "x-api-key": target.apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: {
      model: target.model,
      max_tokens: 4000,
      system: buildReaderSystem(known),
      output_config: { effort: "low", format: { type: "json_schema", schema: buildReaderSchema(known) } },
      messages: [{ role: "user", content: [block, { type: "text", text: buildReaderUserText(known, requested, screenshotOk) }] }],
    },
  };
}

/** Confere o JSON devolvido pelo modelo; qualquer campo fora do combinado invalida a leitura. */
export function parseReading(text: string, known: ReaderDocType[]): DocReading | null {
  let o: any;
  try {
    o = JSON.parse(text);
  } catch {
    return null;
  }
  if (!o || typeof o !== "object") return null;
  const codes = new Set([...known.map((t) => t.code), OTHER]);
  const strOrNull = (v: unknown) => v === null || typeof v === "string";
  if (!codes.has(o.tipo) || !SIDES.includes(o.lado) || !ROTATIONS.includes(o.giro)) return null;
  if (typeof o.legivel !== "boolean" || typeof o.cortado !== "boolean") return null;
  if (!strOrNull(o.nome_titular) || !strOrNull(o.data_referencia) || !strOrNull(o.problema)) return null;
  const clean = (v: string | null, max: number) => (v && v.trim() ? v.trim().slice(0, max) : null);
  // Frente e verso pelo que a face mostra, e não pelo nome: cada modelo de RG chama as faces de um jeito,
  // e o leitor chegou a chamar as duas faces de "frente". Toda face com foto do rosto é a frente.
  const face = typeof o.tem_foto_rosto === "boolean" ? o.tem_foto_rosto : undefined;
  const twoSided = known.find((t) => t.code === o.tipo)?.hasTwoSides === true;
  const lado: Side = twoSided && face !== undefined && (o.lado === "frente" || o.lado === "verso") ? (face ? "frente" : "verso") : o.lado;
  return {
    tipo: o.tipo,
    lado,
    ...(face !== undefined ? { tem_foto_rosto: face } : {}),
    legivel: o.legivel,
    cortado: o.cortado,
    nome_titular: clean(o.nome_titular, 200),
    data_referencia: clean(o.data_referencia, 10),
    giro: o.giro,
    problema: clean(o.problema, 500),
  };
}

/**
 * O que fazer com a leitura:
 * - accepted: é um dos pedidos e está legível;
 * - accepted_review: é um dos pedidos e dá para ler, mas está cortado (a equipe confere);
 * - retry: é um dos pedidos e não dá para ler (pedir outra foto);
 * - not_requested: não é nenhum dos pedidos.
 */
export function verdict(r: DocReading, requested: string[]): "accepted" | "accepted_review" | "retry" | "not_requested" {
  if (r.tipo === OTHER || !requested.includes(r.tipo)) return "not_requested";
  if (!r.legivel) return "retry";
  return r.cortado ? "accepted_review" : "accepted";
}

/** Girar e ler de novo só quando a leitura falhou e o arquivo está torto (o giro já vem na mesma leitura). */
export function shouldRetryRotated(r: DocReading, requested: string[]): boolean {
  return r.giro !== 0 && (r.tipo === OTHER || !requested.includes(r.tipo) || !r.legivel);
}

export async function readDocument(input: ReadInput, deps: { fetch?: typeof fetch } = {}): Promise<ReadOutcome> {
  const { target, media, known, requested } = input;
  if (!target) return { status: "not_read", reason: "no_ai_key" };
  if (target.provider !== "anthropic") return { status: "not_read", reason: "unsupported_provider" };
  const kind = mediaKind(media.mimeType);
  if (!kind) return { status: "not_read", reason: "unsupported_media" };
  if (media.bytes.length > (kind === "pdf" ? PDF_MAX_BYTES : IMAGE_MAX_BYTES)) return { status: "not_read", reason: "too_large" };
  const model = target.model;
  try {
    const req = buildReaderRequest(target, media, known, requested, input.screenshotOk ?? []);
    const res = await (deps.fetch ?? fetch)(req.url, { method: "POST", headers: req.headers, body: JSON.stringify(req.body) });
    if (!res.ok) {
      const reason: NotReadReason = res.status === 401 || res.status === 403 ? "key_rejected" : res.status === 429 ? "rate_limited" : "ai_failure";
      return { status: "not_read", reason, model };
    }
    const data = await res.json();
    const usage = { inputTokens: Number(data?.usage?.input_tokens ?? 0), outputTokens: Number(data?.usage?.output_tokens ?? 0) };
    if (data?.stop_reason === "refusal") return { status: "not_read", reason: "refused", model, usage };
    const text = (data?.content ?? []).filter((b: any) => b?.type === "text").map((b: any) => b.text).join("");
    const reading = parseReading(text, known);
    if (!reading) return { status: "not_read", reason: "invalid_output", model, usage };
    return { status: "read", reading, model, usage };
  } catch {
    return { status: "not_read", reason: "ai_failure", model };
  }
}
