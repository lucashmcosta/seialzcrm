import { assertEquals } from "jsr:@std/assert@1";
import {
  firstName, insideWindow, renderSignedMessage, signedMessageTemplate, type SignedThanksDeps, thankAfterSigned,
} from "../supabase/functions/_shared/agent-signed-message.ts";

const TEXT = "Contrato assinado, {primeiro_nome}! Obrigada pela confiança. Em breve a equipe entra em contato.";
const settings = (signed_message: unknown) => ({ send_contract: { template_ids: ["x"], signed_message } });
const NOW = Date.parse("2026-12-22T15:00:00Z");

function deps(over: Partial<SignedThanksDeps> = {}) {
  const sent: string[] = [];
  const notes: string[] = [];
  const d: SignedThanksDeps = {
    toolSettings: settings(TEXT),
    claim: async () => true,
    contactName: async () => "fulana de tal",
    lastInboundAt: async () => "2026-12-22T14:30:00Z",
    send: async (m) => { sent.push(m); return { ok: true }; },
    notSent: async (why) => { notes.push(why); },
    now: NOW,
    ...over,
  };
  return { d, sent, notes };
}

Deno.test("texto: só string não vazia, cortada no limite", () => {
  assertEquals(signedMessageTemplate(settings("  oi  ")), "oi");
  assertEquals(signedMessageTemplate(settings("   ")), null);
  assertEquals(signedMessageTemplate(settings(null)), null);
  assertEquals(signedMessageTemplate({}), null);
  assertEquals(signedMessageTemplate(null), null);
  assertEquals(signedMessageTemplate(settings("a".repeat(1500)))!.length, 1000);
});

Deno.test("nome: primeiro nome capitalizado; telefone não vira nome", () => {
  assertEquals(firstName("FULANA DE TAL"), "Fulana");
  assertEquals(firstName("  beltrana  "), "Beltrana");
  assertEquals(firstName("5511999990000"), "");
  assertEquals(firstName(null), "");
});

Deno.test("mensagem: com nome troca o marcador; sem nome tira a vírgula junto", () => {
  assertEquals(renderSignedMessage(TEXT, "fulana de tal"),
    "Contrato assinado, Fulana! Obrigada pela confiança. Em breve a equipe entra em contato.");
  assertEquals(renderSignedMessage(TEXT, ""),
    "Contrato assinado! Obrigada pela confiança. Em breve a equipe entra em contato.");
  assertEquals(renderSignedMessage("Obrigada {primeiro_nome}, até logo", null), "Obrigada, até logo");
});

Deno.test("janela: menos de 23 h desde a última mensagem da cliente", () => {
  assertEquals(insideWindow("2026-12-21T16:01:00Z", NOW), true);
  assertEquals(insideWindow("2026-12-21T15:59:00Z", NOW), false);
  assertEquals(insideWindow(null, NOW), false);
  assertEquals(insideWindow("não é data", NOW), false);
});

Deno.test("envia uma vez, com o nome", async () => {
  const { d, sent, notes } = deps();
  assertEquals(await thankAfterSigned(d), "sent");
  assertEquals(sent, ["Contrato assinado, Fulana! Obrigada pela confiança. Em breve a equipe entra em contato."]);
  assertEquals(notes, []);
});

Deno.test("sem texto no agente: nada acontece, nem a trava", async () => {
  let claimed = false;
  const { d, sent } = deps({ toolSettings: settings(""), claim: async () => { claimed = true; return true; } });
  assertEquals(await thankAfterSigned(d), "not_configured");
  assertEquals(claimed, false);
  assertEquals(sent, []);
});

Deno.test("evento repetido da mesma assinatura: não manda de novo", async () => {
  const { d, sent } = deps({ claim: async () => false });
  assertEquals(await thankAfterSigned(d), "already_done");
  assertEquals(sent, []);
});

Deno.test("fora da janela: não envia e deixa o motivo para a equipe", async () => {
  const { d, sent, notes } = deps({ lastInboundAt: async () => "2026-12-20T10:00:00Z" });
  assertEquals(await thankAfterSigned(d), "outside_window");
  assertEquals(sent, []);
  assertEquals(notes, ["fora da janela de 24 h do WhatsApp"]);
});

Deno.test("envio recusado ou erro: registra e nunca lança", async () => {
  const refused = deps({ send: async () => ({ ok: false, error: "recusado" }) });
  assertEquals(await thankAfterSigned(refused.d), "failed");
  assertEquals(refused.notes, ["recusado"]);

  const thrown = deps({ send: async () => { throw new Error("timeout"); } });
  assertEquals(await thankAfterSigned(thrown.d), "failed");
  assertEquals(thrown.notes, ["timeout"]);
});
