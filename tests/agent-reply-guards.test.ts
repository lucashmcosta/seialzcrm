import { assert, assertEquals } from "jsr:@std/assert";
import {
  contractReminderTemplateIds, repliesToContractReminder, stopSending,
} from "../supabase/functions/_shared/intelligence/reply-guards.ts";

const SALES = { id: "agente-comercial", agent_type: "sdr" };
const SUPPORT = { id: "agente-atendimento", agent_type: "support" };
const TPL = "11111111-1111-4111-8111-111111111111";

Deno.test("para de enviar quando a conversa passou para outro agente", () => {
  assert(stopSending({ ai_agent_id: SUPPORT.id }, SALES));
  assert(!stopSending({ ai_agent_id: SALES.id }, SALES));
});

Deno.test("para de enviar quando foi para a equipe; atendimento segue com responsável", () => {
  assert(stopSending({ ai_agent_id: SALES.id, ai_agent_released_at: "2026-01-01T10:00:00Z" }, SALES));
  assert(stopSending({ ai_agent_id: SALES.id, assigned_user_id: "u1" }, SALES));
  assert(!stopSending({ ai_agent_id: SUPPORT.id, assigned_user_id: "u1" }, SUPPORT));
  assert(!stopSending(null, SALES));
});

Deno.test("modelos do lembrete do contrato vêm só dos passos de modelo", () => {
  const ids = contractReminderTemplateIds({ reminders: [{ kind: "template", template_id: TPL }, { kind: "handoff" }, { kind: "text" }] });
  assertEquals([...ids], [TPL]);
  assertEquals(contractReminderTemplateIds(null).size, 0);
});

Deno.test("resposta ao lembrete: última mensagem nossa antes das da cliente é o modelo", () => {
  const ids = new Set([TPL]);
  assert(repliesToContractReminder([
    { direction: "outbound" }, { direction: "outbound", template_id: TPL }, { direction: "inbound" }, { direction: "inbound" },
  ], ids));
  // O agente já respondeu depois do lembrete: a nota não vale mais.
  assert(!repliesToContractReminder([
    { direction: "outbound", template_id: TPL }, { direction: "inbound" }, { direction: "outbound" }, { direction: "inbound" },
  ], ids));
  // Outro modelo, ou nenhum modelo configurado.
  assert(!repliesToContractReminder([{ direction: "outbound", template_id: "outro" }, { direction: "inbound" }], ids));
  assert(!repliesToContractReminder([{ direction: "outbound", template_id: TPL }, { direction: "inbound" }], new Set()));
  // Última mensagem não é da cliente.
  assert(!repliesToContractReminder([{ direction: "outbound", template_id: TPL }], ids));
});
