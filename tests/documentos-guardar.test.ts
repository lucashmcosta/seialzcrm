import { assert, assertEquals } from "jsr:@std/assert@1";
import { PDFDocument } from "npm:pdf-lib@1.17.1";
import type { DocReading } from "../supabase/functions/_shared/documentos/leitor.ts";
import {
  buildPdf, type CurrentDoc, planStore, samePerson, type StoreDeps, type StoreDocType, storeReading,
} from "../supabase/functions/_shared/documentos/guardar.ts";

const RG: StoreDocType = { id: "t-rg", code: "RG", name: "RG / Carteira de Identidade", cardinality: "single", hasTwoSides: true };
const CNH: StoreDocType = { id: "t-cnh", code: "CNH", name: "CNH", cardinality: "single", hasTwoSides: true };
const CERT: StoreDocType = { id: "t-cert", code: "CERTIDAO_NASCIMENTO", name: "Certidão de nascimento", cardinality: "single", hasTwoSides: false };
const ATEST: StoreDocType = { id: "t-at", code: "ATESTADO_MEDICO", name: "Atestado médico", cardinality: "multiple", hasTwoSides: false };
const REQ = ["RG", "CNH", "CERTIDAO_NASCIMENTO", "ATESTADO_MEDICO"];
// PNG 1x1 válido (fictício).
const PNG = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));

const r = (over: Partial<DocReading> = {}): DocReading => ({
  tipo: "RG", lado: "frente", legivel: true, cortado: false, nome_titular: null, data_referencia: null, giro: 0, problema: null, ...over,
});
const cur = (over: Partial<CurrentDoc> = {}): CurrentDoc => ({
  id: "d-old", isIncomplete: true, reading: { lado: "frente" }, bucket: "attachments", storagePath: "org/old.pdf", mimeType: "application/pdf", ...over,
});
const plan = (...a: Parameters<typeof planStore>) => planStore(...a);

Deno.test("RG: frente sozinha fica incompleta; o verso que chega depois é juntado e completa", () => {
  assertEquals(plan(r(), REQ, RG, null), { action: "insert", isIncomplete: true, bothSides: false, needsReview: false, reviewReason: null });
  assertEquals(plan(r({ lado: "verso" }), REQ, RG, cur()), { action: "merge", isIncomplete: false, bothSides: true, needsReview: false, reviewReason: null });
});

Deno.test("RG: o mesmo lado de novo substitui; frente e verso juntos já chegam completos", () => {
  assertEquals(plan(r(), REQ, RG, cur()).action, "replace");
  assertEquals(plan(r({ lado: "frente_e_verso" }), REQ, RG, null), { action: "insert", isIncomplete: false, bothSides: true, needsReview: false, reviewReason: null });
});

Deno.test("só um lado basta quando a org configura; lado não identificado vai para conferir", () => {
  assertEquals((plan(r({ tipo: "CNH" }), REQ, CNH, null, { singleSideOk: ["CNH"] }) as { isIncomplete: boolean }).isIncomplete, false);
  const p = plan(r({ lado: "nao_se_aplica" }), REQ, RG, null);
  assert(p.action === "insert" && !p.isIncomplete && p.needsReview && p.reviewReason === "lado não identificado");
});

Deno.test("cortado e legível guarda para conferir; ilegível ou não pedido não guarda", () => {
  const p = plan(r({ cortado: true }), REQ, RG, null);
  assert(p.action === "insert" && p.needsReview && p.reviewReason === "documento cortado");
  assertEquals(plan(r({ legivel: false }), REQ, RG, null), { action: "skip", why: "retry" });
  assertEquals(plan(r({ tipo: "CNH" }), ["RG"], CNH, null), { action: "skip", why: "not_requested" });
});

Deno.test("certidão de outra pessoa (gêmeos) junta as duas; da mesma pessoa vira nova versão", () => {
  const prev = cur({ isIncomplete: false, reading: { nome_titular: "Bebê Um da Silva" } });
  const twin = plan(r({ tipo: "CERTIDAO_NASCIMENTO", lado: "nao_se_aplica", nome_titular: "Bebê Dois da Silva" }), REQ, CERT, prev);
  assert(twin.action === "merge" && twin.needsReview && !twin.isIncomplete);
  assertEquals(plan(r({ tipo: "CERTIDAO_NASCIMENTO", lado: "nao_se_aplica", nome_titular: "bebe um  DA SILVA" }), REQ, CERT, prev).action, "replace");
  assert(samePerson("Ana Maria Souza", "ana maria  SOUZA") && !samePerson("Maria Clara Souza", "Maria Eduarda Souza") && !samePerson("Ana Souza", null));
});

Deno.test("atestado aceita vários: sempre um novo; revisão de tudo quando a org pede", () => {
  assertEquals(plan(r({ tipo: "ATESTADO_MEDICO", lado: "nao_se_aplica" }), REQ, ATEST, cur()).action, "insert");
  const all = plan(r({ lado: "frente_e_verso" }), REQ, RG, null, { reviewAll: true });
  assert(all.action === "insert" && all.needsReview && all.reviewReason === "conferência de todos os documentos");
});

Deno.test("PDF: imagem vira página de pé; junta com PDF existente somando o giro", async () => {
  const one = await buildPdf([{ bytes: PNG, mimeType: "image/png", rotate: 90 }]);
  const doc = await PDFDocument.load(one!);
  assertEquals([doc.getPageCount(), doc.getPage(0).getRotation().angle], [1, 90]);
  const merged = await buildPdf([{ bytes: one!, mimeType: "application/pdf", rotate: 0 }, { bytes: PNG, mimeType: "image/png", rotate: 270 }]);
  const m = await PDFDocument.load(merged!);
  assertEquals(m.getPages().map((p) => p.getRotation().angle), [90, 270]);
  assertEquals(await buildPdf([{ bytes: PNG, mimeType: "image/webp", rotate: 0 }]), null);
});

/** Armazenamento falso em memória. */
function fakeDeps(over: Partial<StoreDeps> = {}) {
  const log: string[] = [];
  const files = new Map<string, Uint8Array>();
  const finished: Record<string, unknown>[] = [];
  let n = 0;
  const deps: StoreDeps = {
    alreadyStored: async () => false,
    loadType: async (code) => ({ RG, CNH, CERTIDAO_NASCIMENTO: CERT, ATESTADO_MEDICO: ATEST } as Record<string, StoreDocType>)[code] ?? null,
    loadCurrent: async () => null,
    download: async (_b, p) => files.get(p) ?? null,
    upload: async (p, b) => { files.set(p, b); log.push(`upload ${p}`); return true; },
    remove: async (p) => { files.delete(p); log.push(`remove ${p}`); },
    insert: async (row) => { log.push(`insert ${row.document_type_id} ${row.entity_id}`); return { id: "d-new" }; },
    replace: async (old) => { log.push(`replace ${old}`); return { id: "d-v2" }; },
    finish: async (_id, f) => { finished.push(f); },
    sha256: async () => "hash",
    newPath: (ext) => `org/f${++n}.${ext}`,
    ...over,
  };
  return { deps, log, files, finished };
}
const input = (over: Record<string, unknown> = {}) => ({
  organizationId: "org", contactId: "c1", messageId: "m1", media: { bytes: PNG, mimeType: "image/png" },
  reading: r(), requested: REQ, contactName: "Fulana de Tal", ...over,
});

Deno.test("guardar: primeira frente vira documento novo incompleto, com a origem e o que o leitor viu", async () => {
  const { deps, log, finished } = fakeDeps();
  const out = await storeReading(deps, input());
  assertEquals(out, { status: "stored", action: "insert", documentId: "d-new", typeName: "RG / Carteira de Identidade", isIncomplete: true, needsReview: false });
  assertEquals(log, ["upload org/f1.pdf", "insert t-rg c1"]);
  assertEquals([finished[0].external_source, finished[0].external_ref, finished[0].is_incomplete], ["ai_agent", "m1", true]);
});

Deno.test("guardar: o verso baixa o PDF da frente, junta e grava nova versão completa", async () => {
  const front = (await buildPdf([{ bytes: PNG, mimeType: "image/png", rotate: 0 }]))!;
  const { deps, log, files, finished } = fakeDeps({ loadCurrent: async () => cur() });
  files.set("org/old.pdf", front);
  const out = await storeReading(deps, input({ reading: r({ lado: "verso" }), messageId: "m2" }));
  assert(out.status === "stored" && out.action === "merge" && !out.isIncomplete);
  assertEquals(log, ["upload org/f1.pdf", "replace d-old"]);
  assertEquals((await PDFDocument.load(files.get("org/f1.pdf")!)).getPageCount(), 2);
  assertEquals((finished[0].ai_reading as any).lado, "frente_e_verso");
});

Deno.test("guardar: foto repetida apaga o arquivo enviado; mensagem já guardada nem começa", async () => {
  const dup = fakeDeps({ insert: async () => ({ duplicate: true }) });
  assertEquals(await storeReading(dup.deps, input()), { status: "skipped", why: "duplicate" });
  assertEquals(dup.log, ["upload org/f1.pdf", "remove org/f1.pdf"]);
  const again = fakeDeps({ alreadyStored: async () => true });
  assertEquals(await storeReading(again.deps, input()), { status: "skipped", why: "already_stored" });
  assertEquals(again.log, []);
});

Deno.test("guardar: tipo fora do catálogo, falha de envio ou exceção viram resultado, nunca erro", async () => {
  assertEquals(await storeReading(fakeDeps().deps, input({ reading: r({ tipo: "PASSAPORTE" }), requested: ["PASSAPORTE"] })), { status: "skipped", why: "unknown_type" });
  assertEquals((await storeReading(fakeDeps({ upload: async () => false }).deps, input())).status, "failed");
  assertEquals((await storeReading(fakeDeps({ loadType: () => Promise.reject(new Error("banco fora")) }).deps, input())), { status: "failed", why: "banco fora" });
});

Deno.test("RG: mesmo lado duas vezes no mesmo envio junta como frente e verso, a conferir; depois de uma resposta, substitui", () => {
  const since = "2026-01-10T12:00:00Z";
  const sameBatch = plan(r({ cortado: true }), REQ, RG, cur({ createdAt: "2026-01-10T12:06:07Z" }), { batchSince: since });
  assertEquals(sameBatch, {
    action: "merge", isIncomplete: false, bothSides: true, needsReview: true,
    reviewReason: "documento cortado; duas fotos lidas como o mesmo lado; confira se são frente e verso",
  });
  // A frente guardada antes da resposta do agente: a nova é foto refeita.
  assertEquals(plan(r(), REQ, RG, cur({ createdAt: "2026-01-10T11:59:00Z" }), { batchSince: since }).action, "replace");
  // Sem a hora da resposta, como antes.
  assertEquals(plan(r(), REQ, RG, cur({ createdAt: "2026-01-10T12:06:07Z" })).action, "replace");
});

Deno.test("guardar: arquivo que não é do catálogo (OUTRO) volta como não pedido, sem consultar o tipo", async () => {
  let looked = false;
  const out = await storeReading({ alreadyStored: async () => false, loadType: async () => { looked = true; return null; } } as never, {
    organizationId: "o", contactId: "c", messageId: "m", media: { bytes: PNG, mimeType: "image/png" }, reading: r({ tipo: "OUTRO", lado: "nao_se_aplica" }), requested: REQ, contactName: null,
  });
  assertEquals(out, { status: "skipped", why: "not_requested" });
  assertEquals(looked, false);
});
