import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@1";
import {
  buildReaderRequest, buildReaderUserText, DEFAULT_READER_MODEL, type DocReading, IMAGE_MAX_BYTES, mediaKind, OTHER, parseReading,
  readDocument, type ReaderDocType, readerTarget, shouldRetryRotated, verdict,
} from "../supabase/functions/_shared/documentos/leitor.ts";

const KNOWN: ReaderDocType[] = [
  { code: "RG", name: "RG / Carteira de Identidade", hasTwoSides: true },
  { code: "CNH", name: "CNH", hasTwoSides: true },
  { code: "COMPROVANTE_RESIDENCIA", name: "Comprovante de residência", hasTwoSides: false },
];
const REQUESTED = ["RG", "CNH", "COMPROVANTE_RESIDENCIA"];
const TARGET = readerTarget("claude-ai", "chave-de-teste")!;
const JPG = { bytes: new Uint8Array([0xff, 0xd8, 0xff, 1, 2, 3]), mimeType: "image/jpeg" };
const PDF = { bytes: new TextEncoder().encode("%PDF-1.4 teste"), mimeType: "application/pdf" };

const reading = (over: Partial<DocReading> = {}): DocReading => ({
  tipo: "RG", lado: "verso", legivel: true, cortado: false, nome_titular: "Fulana de Tal",
  data_referencia: null, giro: 0, problema: null, ...over,
});

/** fetch falso: guarda o pedido e devolve a resposta montada. */
function fakeFetch(status: number, body: unknown) {
  const calls: { url: string; init: RequestInit }[] = [];
  const f = ((url: string, init: RequestInit) => {
    calls.push({ url, init });
    return Promise.resolve(new Response(JSON.stringify(body), { status }));
  }) as unknown as typeof fetch;
  return { f, calls };
}
const okBody = (r: unknown, extra: Record<string, unknown> = {}) => ({
  content: [{ type: "text", text: JSON.stringify(r) }], usage: { input_tokens: 2900, output_tokens: 90 }, stop_reason: "end_turn", ...extra,
});
const read = (f: typeof fetch, over: Record<string, unknown> = {}) =>
  readDocument({ target: TARGET, media: JPG, known: KNOWN, requested: REQUESTED, ...over } as any, { fetch: f });

Deno.test("alvo: Claude usa o Haiku por padrão; modelo desligado vai para o substituto; sem chave, nada", () => {
  assertEquals(readerTarget("claude-ai", "k"), { provider: "anthropic", apiKey: "k", model: DEFAULT_READER_MODEL });
  assertEquals(readerTarget("claude-ai", "k", "claude-sonnet-5-5")?.model, "claude-sonnet-5-5");
  assertEquals(readerTarget("claude-ai", "k", "claude-3-5-haiku-20241022")?.model, "claude-haiku-5-5");
  assertEquals(readerTarget("openai-gpt", "k")?.provider, "openai");
  assertEquals(readerTarget("claude-ai", ""), null);
  assertEquals(readerTarget(null, "k"), null);
});

Deno.test("tipos de arquivo: imagem comum e PDF; HEIC e áudio ficam de fora", () => {
  assertEquals(mediaKind("image/jpeg"), "image");
  assertEquals(mediaKind("image/jpg"), "image");
  assertEquals(mediaKind("IMAGE/PNG; charset=binary"), "image");
  assertEquals(mediaKind("application/pdf"), "pdf");
  assertEquals(mediaKind("image/heic"), null);
  assertEquals(mediaKind("audio/ogg"), null);
});

Deno.test("não chama a IA sem chave, com OpenAI, com arquivo não suportado ou grande demais", async () => {
  const { f, calls } = fakeFetch(200, okBody(reading()));
  assertEquals(await read(f, { target: null }), { status: "not_read", reason: "no_ai_key" });
  assertEquals(await read(f, { target: readerTarget("openai-gpt", "k") }), { status: "not_read", reason: "unsupported_provider" });
  assertEquals(await read(f, { media: { bytes: new Uint8Array(10), mimeType: "image/heic" } }), { status: "not_read", reason: "unsupported_media" });
  assertEquals(await read(f, { media: { bytes: new Uint8Array(IMAGE_MAX_BYTES + 1), mimeType: "image/jpeg" } }), { status: "not_read", reason: "too_large" });
  assertEquals(calls.length, 0);
});

Deno.test("pedido: imagem vai como image, PDF como document; tipos do catálogo + OUTRO no schema", async () => {
  const img = buildReaderRequest(TARGET, { ...JPG, mimeType: "image/jpg" }, KNOWN, ["RG"]);
  assertEquals(img.headers["x-api-key"], "chave-de-teste");
  assertEquals(img.body.model, DEFAULT_READER_MODEL);
  const content = img.body.messages[0].content as any[];
  assertEquals([content[0].type, content[0].source.media_type], ["image", "image/jpeg"]);
  assertStringIncludes(content[1].text, "RG / Carteira de Identidade");
  assertEquals((img.body.output_config.format.schema as any).properties.tipo.enum, ["RG", "CNH", "COMPROVANTE_RESIDENCIA", OTHER]);
  assertStringIncludes(img.body.system, "- RG: RG / Carteira de Identidade (tem frente e verso;");
  assertStringIncludes(img.body.system, "- COMPROVANTE_RESIDENCIA: Comprovante de residência (conta de luz");

  const pdf = buildReaderRequest(TARGET, PDF, KNOWN, REQUESTED);
  const block = (pdf.body.messages[0].content as any[])[0];
  assertEquals([block.type, block.source.media_type, atob(block.source.data)], ["document", "application/pdf", "%PDF-1.4 teste"]);
});

Deno.test("leitura certa volta com o uso de tokens; textos vazios viram null", async () => {
  const { f, calls } = fakeFetch(200, okBody(reading({ problema: "  ", nome_titular: "  Fulana de Tal  " })));
  const out = await read(f);
  assertEquals(calls.length, 1);
  assertEquals(out.status, "read");
  if (out.status !== "read") return;
  assertEquals(out.reading.problema, null);
  assertEquals(out.reading.nome_titular, "Fulana de Tal");
  assertEquals(out.usage, { inputTokens: 2900, outputTokens: 90 });
  assertEquals(out.model, DEFAULT_READER_MODEL);
});

Deno.test("resposta fora do combinado não vira leitura", async () => {
  assertEquals((await read(fakeFetch(200, okBody(reading({ tipo: "CPF" }))).f)).status, "not_read");
  assertEquals(((await read(fakeFetch(200, okBody(reading({ giro: 45 as any }))).f)) as any).reason, "invalid_output");
  const notJson = { content: [{ type: "text", text: "não sei" }], usage: { input_tokens: 1, output_tokens: 1 } };
  assertEquals(((await read(fakeFetch(200, notJson).f)) as any).reason, "invalid_output");
  assertEquals(parseReading("null", KNOWN), null);
});

Deno.test("erros da IA viram motivo, nunca exceção", async () => {
  assertEquals(((await read(fakeFetch(401, {}).f)) as any).reason, "key_rejected");
  assertEquals(((await read(fakeFetch(429, {}).f)) as any).reason, "rate_limited");
  assertEquals(((await read(fakeFetch(529, {}).f)) as any).reason, "ai_failure");
  assertEquals(((await read(fakeFetch(200, okBody(reading(), { stop_reason: "refusal" })).f)) as any).reason, "refused");
  const boom = (() => Promise.reject(new Error("rede caiu"))) as unknown as typeof fetch;
  assertEquals(((await read(boom)) as any).reason, "ai_failure");
});

Deno.test("veredito: pedido e legível aceita; cortado mas legível aceita para conferir; ilegível pede de novo", () => {
  assertEquals(verdict(reading(), REQUESTED), "accepted");
  assertEquals(verdict(reading({ cortado: true }), REQUESTED), "accepted_review");
  assertEquals(verdict(reading({ legivel: false }), REQUESTED), "retry");
  assertEquals(verdict(reading({ tipo: OTHER }), REQUESTED), "not_requested");
  assertEquals(verdict(reading({ tipo: "CNH" }), ["RG"]), "not_requested");
});

Deno.test("girar e ler de novo só quando a leitura falhou e o arquivo está torto", () => {
  assert(!shouldRetryRotated(reading({ giro: 90 }), REQUESTED), "leu certo torto: não relê");
  assert(!shouldRetryRotated(reading({ tipo: OTHER }), REQUESTED), "não reconheceu, mas está de pé: não relê");
  assert(shouldRetryRotated(reading({ tipo: OTHER, giro: 270 }), REQUESTED));
  assert(shouldRetryRotated(reading({ legivel: false, giro: 180 }), REQUESTED));
});

Deno.test("frente e verso pelo rosto: face com foto é frente, sem foto é verso, qualquer que seja o nome que o leitor deu", () => {
  const base = { tipo: "RG", legivel: true, cortado: false, nome_titular: null, data_referencia: null, giro: 0, problema: null };
  const p = (o: Record<string, unknown>) => parseReading(JSON.stringify({ ...base, ...o }), KNOWN)!;
  assertEquals(p({ lado: "frente", tem_foto_rosto: false }).lado, "verso");
  assertEquals(p({ lado: "verso", tem_foto_rosto: true }).lado, "frente");
  assertEquals(p({ lado: "frente_e_verso", tem_foto_rosto: true }).lado, "frente_e_verso");
  // Sem o campo (resposta antiga), vale o lado informado.
  assertEquals(p({ lado: "frente" }).lado, "frente");
});

Deno.test("captura de tela: só entra no pedido quando a org aceita para um tipo pedido", () => {
  const text = (ok: string[]) => buildReaderUserText(KNOWN, REQUESTED, ok);
  assert(!text([]).includes("captura de tela"));
  assert(!text(["PASSAPORTE"]).includes("captura de tela"));
  const withShot = text(["COMPROVANTE_RESIDENCIA"]);
  assert(withShot.includes("captura de tela do aplicativo ou do site da empresa vale como"));
  assert(withShot.includes("(COMPROVANTE_RESIDENCIA)"));
});
