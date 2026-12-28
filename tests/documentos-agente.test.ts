import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@1";
import {
  activeGroups, documentsStatusNote, type DocsAgentDeps, kickoffInstruction, missingForCase, missingGroups, parseReadDocumentsSettings,
  processInboundDocuments, type ReadDocumentsSettings, requestedCodes,
} from "../supabase/functions/_shared/documentos/agente.ts";
import { keepsOwner, salesHandoffEnabled } from "../supabase/functions/_shared/intelligence/inbound-agent.ts";
import type { DocReading, ReadInput, ReadOutcome } from "../supabase/functions/_shared/documentos/leitor.ts";
import type { StoreInput, StoreOutcome } from "../supabase/functions/_shared/documentos/guardar.ts";

const PNG = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));
const SETTINGS: ReadDocumentsSettings = {
  groups: [
    { label: "Documento de identidade", any_of: ["RG", "CNH"] },
    { label: "Comprovante de residência", any_of: ["COMPROVANTE_RESIDENCIA"] },
  ],
};
const KNOWN = [
  { code: "RG", name: "RG / Carteira de Identidade", hasTwoSides: true },
  { code: "CNH", name: "CNH", hasTwoSides: true },
  { code: "COMPROVANTE_RESIDENCIA", name: "Comprovante de residência", hasTwoSides: false },
];
const reading = (over: Partial<DocReading> = {}): DocReading => ({
  tipo: "RG", lado: "frente", legivel: true, cortado: false, nome_titular: null, data_referencia: null, giro: 0, problema: null, ...over,
});
const ok = (r: DocReading): ReadOutcome => ({ status: "read", reading: r, model: "claude-haiku-5-5", usage: { inputTokens: 3000, outputTokens: 100 } });
const ctx = { organizationId: "org", contactId: "c1", contactName: "Fulana", target: { provider: "anthropic" as const, apiKey: "k", model: "claude-haiku-5-5" }, settings: SETTINGS };

/** Leitor e cadastro falsos: as leituras saem na ordem dada; o cadastro guarda o estado por tipo. */
function fake(reads: ReadOutcome[], media: Array<string | { id: string; stored: { typeName: string; lado: string | null } }> = ["m1"]) {
  const current = new Map<string, boolean>(); // código -> incompleto
  const stamps: string[] = [];
  const usage: number[] = [];
  const readInputs: ReadInput[] = [];
  const batchSeen: Array<string | null> = [];
  const deps: DocsAgentDeps = {
    pendingMedia: async () => media.map((m) => (typeof m === "string" ? { id: m, url: `https://x/${m}.png` } : { ...m, url: `https://x/${m.id}.png` })),
    lastReplyAt: async () => "2026-01-10T12:00:00Z",
    knownTypes: async () => KNOWN,
    fetchMedia: async () => ({ bytes: PNG, mimeType: "image/png" }),
    read: async (input) => { readInputs.push(input); return reads.shift() ?? { status: "not_read", reason: "ai_failure" }; },
    store: async (input: StoreInput): Promise<StoreOutcome> => {
      const r = input.reading;
      batchSeen.push(input.options?.batchSince ?? null);
      if (!input.requested.includes(r.tipo)) return { status: "skipped", why: "not_requested" };
      if (!r.legivel) return { status: "skipped", why: "retry" };
      const had = current.get(r.tipo);
      const isIncomplete = r.tipo === "RG" ? !(r.lado === "frente_e_verso" || (had === true && r.lado !== "frente")) : false;
      current.set(r.tipo, isIncomplete);
      return { status: "stored", action: had === undefined ? "insert" : "merge", documentId: "d", typeName: KNOWN.find((k) => k.code === r.tipo)!.name, isIncomplete, needsReview: false };
    },
    currentDocs: async () => [...current].map(([code, isIncomplete]) => ({ code, isIncomplete })),
    fieldValues: async () => ({}),
    stamp: async (id, t) => { stamps.push(`${id}:${t}`); },
    logUsage: async (_m, i) => { usage.push(i); },
  };
  return { deps, stamps, usage, readInputs, batchSeen };
}

Deno.test("configuração: sem grupos não liga; grupos sem rótulo ou sem tipo são ignorados", () => {
  assertEquals(parseReadDocumentsSettings({}), null);
  assertEquals(parseReadDocumentsSettings({ groups: [{ label: "", any_of: ["RG"] }, { label: "X", any_of: [] }] }), null);
  const s = parseReadDocumentsSettings({ groups: [{ label: " Identidade ", any_of: ["RG", " CNH ", 3] }], review_all: true, model: " claude-sonnet-5-5 " })!;
  assertEquals(s, { model: "claude-sonnet-5-5", groups: [{ label: "Identidade", any_of: ["RG", "CNH"] }], single_side_ok: [], review_all: true, screenshot_ok: [] });
  assertEquals(requestedCodes(SETTINGS), ["RG", "CNH", "COMPROVANTE_RESIDENCIA"]);
});

Deno.test("o que falta: grupo atendido some; só um lado do RG pede o outro lado", () => {
  const name = (c: string) => KNOWN.find((k) => k.code === c)?.name ?? c;
  assertEquals(missingGroups(SETTINGS.groups, [], name), ["Documento de identidade", "Comprovante de residência"]);
  assertEquals(missingGroups(SETTINGS.groups, [{ code: "RG", isIncomplete: true }], name),
    ["Documento de identidade (falta o outro lado do RG / Carteira de Identidade)", "Comprovante de residência"]);
  assertEquals(missingGroups(SETTINGS.groups, [{ code: "CNH", isIncomplete: false }, { code: "COMPROVANTE_RESIDENCIA", isIncomplete: false }], name), []);
});

Deno.test("sem arquivo novo, nada acontece e o agente segue como antes", async () => {
  const f = fake([], []);
  assertEquals(await processInboundDocuments(f.deps, ctx), { files: [], missing: [], note: null });
  assertEquals(f.readInputs.length, 0);
});

Deno.test("frente e verso em mensagens seguidas: as duas são lidas em ordem e o documento completa", async () => {
  const f = fake([ok(reading()), ok(reading({ lado: "verso" }))], ["m1", "m2"]);
  const out = await processInboundDocuments(f.deps, ctx);
  assertEquals(out.files.map((x) => x.line), [
    "RG / Carteira de Identidade (frente): guardado no cadastro, falta o outro lado",
    "RG / Carteira de Identidade (verso): guardado no cadastro",
  ]);
  assertEquals(out.missing, ["Comprovante de residência"]);
  assertEquals(f.stamps, ["m1:RG / Carteira de Identidade", "m2:RG / Carteira de Identidade"]);
  assertEquals(f.usage, [3000, 3000]);
  assertStringIncludes(out.note!, "Ainda faltam: Comprovante de residência.");
  assertStringIncludes(out.note!, "Não repita nomes, números nem dados dos documentos.");
});

Deno.test("foto ilegível: não guarda e a nota manda pedir outra foto com o motivo do leitor", async () => {
  const f = fake([ok(reading({ legivel: false, problema: "A foto ficou tremida, pode mandar de novo?" }))]);
  const out = await processInboundDocuments(f.deps, ctx);
  assertEquals(out.files[0].stored, false);
  assertStringIncludes(out.files[0].line, "não deu para ler. Peça outra foto: A foto ficou tremida");
  assertEquals(f.stamps, []);
});

Deno.test("arquivo torto que não foi reconhecido: relê em PDF girado e guarda com o giro da 1ª leitura", async () => {
  const f = fake([ok(reading({ tipo: "OUTRO", lado: "nao_se_aplica", giro: 90 })), ok(reading({ tipo: "COMPROVANTE_RESIDENCIA", lado: "nao_se_aplica", giro: 0 }))]);
  const out = await processInboundDocuments(f.deps, ctx);
  assertEquals(f.readInputs.map((i) => i.media.mimeType), ["image/png", "application/pdf"]);
  assert(out.files[0].stored);
  assertEquals(out.missing, ["Documento de identidade"]);
});

Deno.test("leitor fora do ar ou arquivo que não abre: sem nota, o agente segue como hoje", async () => {
  const down = fake([{ status: "not_read", reason: "rate_limited" }]);
  const out = await processInboundDocuments(down.deps, ctx);
  assertEquals([out.note, out.files[0].line], [null, "um arquivo que não consegui conferir (a equipe confere)"]);
  const broken = fake([]);
  broken.deps.fetchMedia = async () => null;
  assertEquals((await processInboundDocuments(broken.deps, ctx)).note, null);
});

Deno.test("documento que não foi pedido entra na nota com a frase do leitor", async () => {
  const f = fake([ok(reading({ tipo: "OUTRO", lado: "nao_se_aplica", problema: "Isso é um comprovante de Pix; preciso do RG ou da CNH." }))]);
  const out = await processInboundDocuments(f.deps, ctx);
  assertEquals(out.files[0].line, "um arquivo que não é nenhum dos documentos pedidos. Isso é um comprovante de Pix; preciso do RG ou da CNH.");
});

const CASE_SETTINGS: ReadDocumentsSettings = {
  groups: [
    { label: "Documento de identidade", any_of: ["RG", "CNH"] },
    { label: "Certidão de nascimento do bebê", any_of: ["CERTIDAO_NASCIMENTO", "CERTIDAO_NATIMORTO"], when: { field: "fato_gerador", in: ["Nascimento"] } },
  ],
};

Deno.test("grupo com condição: só entra quando o campo tem o valor; campo vazio não pede", () => {
  assertEquals(activeGroups(CASE_SETTINGS.groups, { fato_gerador: "nascimento " }).length, 2);
  assertEquals(activeGroups(CASE_SETTINGS.groups, { fato_gerador: "Gestação" }).map((g) => g.label), ["Documento de identidade"]);
  assertEquals(activeGroups(CASE_SETTINGS.groups, {}).map((g) => g.label), ["Documento de identidade"]);
  const parsed = parseReadDocumentsSettings({ groups: [{ label: "Certidão", any_of: ["X"], when: { field: " fato_gerador ", in: ["Nascimento", ""] } }, { label: "Y", any_of: ["Z"], when: { field: "", in: ["a"] } }], complete_summary: " Falta a senha. " })!;
  assertEquals(parsed.groups, [{ label: "Certidão", any_of: ["X"], when: { field: "fato_gerador", in: ["Nascimento"] } }, { label: "Y", any_of: ["Z"] }]);
  assertEquals(parsed.complete_summary, "Falta a senha.");
});

Deno.test("o que falta para o caso: gestante não recebe pedido de certidão", async () => {
  const deps = (fato: string) => ({ currentDocs: async () => [{ code: "CNH", isIncomplete: false }], fieldValues: async () => ({ fato_gerador: fato }) });
  assertEquals(await missingForCase(deps("Gestação"), CASE_SETTINGS, (c) => c), []);
  assertEquals(await missingForCase(deps("Nascimento"), CASE_SETTINGS, (c) => c), ["Certidão de nascimento do bebê"]);
});

Deno.test("primeira mensagem e situação: pede só o que falta, e para de pedir quando está completo", () => {
  assertStringIncludes(kickoffInstruction(["Documento de identidade", "Comprovante de residência"]), "Documento de identidade; Comprovante de residência");
  assertStringIncludes(kickoffInstruction(["X"]), "não agradeça de novo");
  assertStringIncludes(kickoffInstruction([]), "já recebemos tudo");
  assertStringIncludes(documentsStatusNote([]), "Não peça mais nenhum documento");
  assertStringIncludes(documentsStatusNote(["Comprovante de residência"]), "Peça só estes");
});

Deno.test("passagem: só agente de atendimento ligado e com a opção fica com a conversa", () => {
  const base = { id: "a", is_enabled: true, max_messages_per_conversation: null, agent_type: "support", tool_settings: { sales_handoff: { enabled: true } } };
  assert(keepsOwner(base));
  assert(!keepsOwner({ ...base, is_enabled: false }));
  assert(!keepsOwner({ ...base, agent_type: "sdr" }));
  assert(!keepsOwner({ ...base, tool_settings: {} }));
  assert(!keepsOwner(null));
  assert(!salesHandoffEnabled({ sales_handoff: { enabled: "true" } }));
});

Deno.test("foto que outra resposta já guardou neste envio entra no resumo sem ler de novo", async () => {
  const f = fake([ok(reading({ lado: "verso" }))], [{ id: "m1", stored: { typeName: "RG / Carteira de Identidade", lado: "frente" } }, "m2"]);
  const out = await processInboundDocuments(f.deps, ctx);
  assertEquals(f.readInputs.length, 1);
  assertEquals(out.files.map((x) => x.line), [
    "RG / Carteira de Identidade (frente): guardado no cadastro",
    "RG / Carteira de Identidade (verso): guardado no cadastro, falta o outro lado",
  ]);
  assertEquals(f.batchSeen, ["2026-01-10T12:00:00Z"]);
  assert(out.note);
});
