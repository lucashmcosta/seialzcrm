import { assertEquals } from "jsr:@std/assert@1";
import {
  decideReminder, joinMissing, markDone, parseReminders, reminderAnchor, reminderInstruction, templateValues,
} from "../supabase/functions/_shared/documentos/lembretes.ts";

const T1 = "11111111-1111-4111-8111-111111111111";
const T2 = "22222222-2222-4222-8222-222222222222";
const STEPS = parseReminders([
  { after_hours: 72, kind: "template", template_id: T2, variables: { "1": "first_name" } },
  { after_hours: 20, kind: "text" },
  { after_hours: 24, kind: "template", template_id: T1, variables: { "1": "first_name", "2": "missing" } },
  { after_hours: 240, kind: "handoff", summary: " Sem documentos. " },
  { after_hours: 30, kind: "template" },
  { after_hours: -1, kind: "text" },
]);
const ANCHOR = "2026-01-10T12:00:00Z";
const at = (h: number) => Date.parse(ANCHOR) + h * 3600_000;
const base = { steps: STEPS, state: null, anchor: ANCHOR, localHour: 10, windowOpen: false };

Deno.test("passos: em ordem de tempo; modelo sem id e tempo inválido saem", () => {
  assertEquals(STEPS.map((s) => [s.after_hours, s.kind]), [[20, "text"], [24, "template"], [72, "template"], [240, "handoff"]]);
  assertEquals(STEPS[3].summary, "Sem documentos.");
});

Deno.test("ponto de partida: a última mensagem da cliente ou a passagem, a mais recente", () => {
  assertEquals(reminderAnchor("2026-01-10T12:00:00Z", "2026-01-11T09:00:00Z"), "2026-01-11T09:00:00Z");
  assertEquals(reminderAnchor("2026-01-12T08:00:00Z", "2026-01-11T09:00:00Z"), "2026-01-12T08:00:00Z");
  assertEquals(reminderAnchor(null, null), null);
});

Deno.test("decisão: espera o tempo; texto só na janela (fora dela, pula); modelo depois", () => {
  assertEquals(decideReminder({ ...base, now: at(19) }), { action: "wait" });
  assertEquals(decideReminder({ ...base, now: at(21), windowOpen: true }), { action: "run", index: 0, step: STEPS[0] });
  assertEquals(decideReminder({ ...base, now: at(21) }), { action: "skip", index: 0 });
  const afterText = markDone(null, ANCHOR, 0);
  assertEquals(decideReminder({ ...base, state: afterText, now: at(23) }), { action: "wait" });
  assertEquals(decideReminder({ ...base, state: afterText, now: at(25) }), { action: "run", index: 1, step: STEPS[1] });
});

Deno.test("decisão: só das 8h às 20h; resposta da cliente (novo ponto de partida) recomeça a contagem", () => {
  assertEquals(decideReminder({ ...base, now: at(25), localHour: 21, state: markDone(null, ANCHOR, 0) }), { action: "wait" });
  assertEquals(decideReminder({ ...base, now: at(25), localHour: 7, state: markDone(null, ANCHOR, 0) }), { action: "wait" });
  const all = [0, 1, 2].reduce((s, i) => markDone(s, ANCHOR, i), null as ReturnType<typeof markDone> | null);
  assertEquals(decideReminder({ ...base, state: all, now: at(241) }), { action: "run", index: 3, step: STEPS[3] });
  // Nova mensagem dela: o estado antigo não vale para o novo ponto de partida.
  const newer = "2026-01-12T12:00:00Z";
  assertEquals(decideReminder({ ...base, anchor: newer, state: all, now: Date.parse(newer) + 2 * 3600_000 }), { action: "wait" });
  assertEquals(markDone(all, newer, 1), { anchor: newer, done: [1] });
});

Deno.test("variáveis do modelo: primeiro nome e o que falta; vazio não envia", () => {
  assertEquals(joinMissing(["a", "b", "c"]), "a, b e c");
  assertEquals(templateValues(STEPS[1], "Maria", ["um documento com foto (RG ou CNH)", "um comprovante de residência"]),
    { "1": "Maria", "2": "um documento com foto (RG ou CNH) e um comprovante de residência" });
  assertEquals(templateValues(STEPS[1], " ", ["x"]), null);
  assertEquals(reminderInstruction(["x", "y"]).includes("x; y"), true);
});

Deno.test("passos vencidos juntos não saem em sequência: o próximo espera o intervalo da configuração", () => {
  const steps = parseReminders([
    { after_hours: 24, kind: "template", template_id: T1, variables: { "1": "first_name" } },
    { after_hours: 72, kind: "template", template_id: T2, variables: { "1": "first_name" } },
  ]);
  const old = "2026-01-01T12:00:00Z";
  const now = Date.parse("2026-01-10T12:00:00Z");
  const i = { steps, anchor: old, localHour: 10, windowOpen: false, scope: "contract" };
  assertEquals(decideReminder({ ...i, state: null, now }), { action: "run", index: 0, step: steps[0] });
  const after = markDone(null, old, 0, { scope: "contract", at: "2026-01-10T12:00:00Z" });
  assertEquals(decideReminder({ ...i, state: after, now: now + 10 * 60_000 }), { action: "wait" });
  assertEquals(decideReminder({ ...i, state: after, now: now + 49 * 3600_000 }), { action: "run", index: 1, step: steps[1] });
});

Deno.test("estado de outra cobrança não vale (contrato x documentos)", () => {
  const steps = parseReminders([{ after_hours: 24, kind: "template", template_id: T1 }]);
  const contractDone = markDone(null, ANCHOR, 0, { scope: "contract", at: ANCHOR });
  assertEquals(contractDone.scope, "contract");
  assertEquals(decideReminder({ steps, state: contractDone, anchor: ANCHOR, now: at(25), localHour: 10, windowOpen: false }), { action: "run", index: 0, step: steps[0] });
  assertEquals(decideReminder({ steps, state: contractDone, anchor: ANCHOR, now: at(25), localHour: 10, windowOpen: false, scope: "contract" }), { action: "wait" });
});
