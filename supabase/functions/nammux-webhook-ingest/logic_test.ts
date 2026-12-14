import { assertEquals } from "jsr:@std/assert@1";
import { notaCertificacao } from "./logic.ts";
Deno.test("nota nula vira texto padrão", () => {
  assertEquals(notaCertificacao(null, "Ana"), "Certificado na entrevista por Ana");
  assertEquals(notaCertificacao("  ", "Ana"), "Certificado na entrevista por Ana");
});
Deno.test("nota preenchida é mantida", () => {
  assertEquals(notaCertificacao(" Sem testemunha ", "Ana"), "Sem testemunha");
});
Deno.test("log de entrada usa a chave única da tabela", async () => {
  const { INBOUND_LOG_CONFLICT } = await import("./logic.ts");
  assertEquals(INBOUND_LOG_CONFLICT, "organization_id,direction,external_event_id");
});

Deno.test("retrato mais velho do mesmo processo é ignorado", async () => {
  const { retratoDesatualizado } = await import("./logic.ts");
  const atual = { source_updated_at: "2026-11-10T12:00:00Z", external_process_id: "proc-a" };
  assertEquals(retratoDesatualizado(atual, { sourceUpdatedAt: "2026-11-09T12:00:00Z", externalProcessId: "proc-a" }), true);
  assertEquals(retratoDesatualizado(atual, { sourceUpdatedAt: "2026-11-11T12:00:00Z", externalProcessId: "proc-a" }), false);
  assertEquals(retratoDesatualizado(atual, { sourceUpdatedAt: "2026-11-10T12:00:00Z", externalProcessId: "proc-a" }), false);
});
Deno.test("troca de processo no mesmo negócio é aceita mesmo com data mais antiga", async () => {
  const { retratoDesatualizado } = await import("./logic.ts");
  const atual = { source_updated_at: "2026-11-10T12:00:00Z", external_process_id: "proc-a" };
  assertEquals(retratoDesatualizado(atual, { sourceUpdatedAt: "2026-09-01T12:00:00Z", externalProcessId: "proc-b" }), false);
});
Deno.test("sem retrato gravado ou sem data, nada é ignorado", async () => {
  const { retratoDesatualizado } = await import("./logic.ts");
  assertEquals(retratoDesatualizado(null, { sourceUpdatedAt: "2026-09-01T12:00:00Z", externalProcessId: "p" }), false);
  assertEquals(retratoDesatualizado({ source_updated_at: null, external_process_id: "p" }, { sourceUpdatedAt: "2026-09-01T12:00:00Z", externalProcessId: "p" }), false);
  assertEquals(retratoDesatualizado({ source_updated_at: "2026-11-10T12:00:00Z", external_process_id: "p" }, { sourceUpdatedAt: null, externalProcessId: "p" }), false);
  // Linha antiga sem o id do processo: mantém o comportamento de sempre.
  assertEquals(retratoDesatualizado({ source_updated_at: "2026-11-10T12:00:00Z" }, { sourceUpdatedAt: "2026-09-01T12:00:00Z", externalProcessId: "p" }), true);
});

Deno.test("retrato antigo, sem situação nem desfecho, não mexe nessas colunas", async () => {
  const { situacaoDoRetrato } = await import("./logic.ts");
  assertEquals(situacaoDoRetrato({ id: "p", status_name: "Ativo", phase: "CONHECIMENTO" }), {});
});
Deno.test("retrato de processo encerrado traz situação, desfecho e data", async () => {
  const { situacaoDoRetrato } = await import("./logic.ts");
  assertEquals(
    situacaoDoRetrato({
      id: "p",
      situation: "ENCERRADO",
      outcome_code: "ACORDO_CUMPRIDO",
      outcome_name: " Acordo cumprido ",
      closed_at: "2026-12-10",
    }),
    { situation: "ENCERRADO", outcome_code: "ACORDO_CUMPRIDO", outcome_name: "Acordo cumprido", closed_at: "2026-12-10" },
  );
});
Deno.test("retrato de processo ativo com os campos novos zera o desfecho", async () => {
  const { situacaoDoRetrato } = await import("./logic.ts");
  assertEquals(
    situacaoDoRetrato({ situation: "ATIVO", outcome_code: null, outcome_name: null, closed_at: null }),
    { situation: "ATIVO", outcome_code: null, outcome_name: null, closed_at: null },
  );
});
Deno.test("valor fora do esperado não derruba a gravação", async () => {
  const { situacaoDoRetrato } = await import("./logic.ts");
  assertEquals(situacaoDoRetrato({ situation: "ARQUIVADO" }).situation, "ATIVO");
  assertEquals(situacaoDoRetrato({ situation: "encerrado" }).situation, "ENCERRADO");
  assertEquals(situacaoDoRetrato({ situation: "ENCERRADO", closed_at: "2026-02-30" }).closed_at, null);
  assertEquals(situacaoDoRetrato({ situation: "ENCERRADO", closed_at: "2026-13-45" }).closed_at, null);
  assertEquals(situacaoDoRetrato({ situation: "ENCERRADO", closed_at: "lixo" }).closed_at, null);
  assertEquals(situacaoDoRetrato({ situation: "ENCERRADO", closed_at: "2026-12-10T15:00:00Z" }).closed_at, "2026-12-10");
  assertEquals(situacaoDoRetrato({ situation: "ENCERRADO", outcome_name: "  " }).outcome_name, null);
});
Deno.test("coluna que o banco ainda não tem é reconhecida pelos dois códigos", async () => {
  const { colunaInexistente } = await import("./logic.ts");
  assertEquals(colunaInexistente({ code: "42703" }), true);
  assertEquals(colunaInexistente({ code: "PGRST204" }), true);
  assertEquals(colunaInexistente({ code: "23505" }), false);
  assertEquals(colunaInexistente(null), false);
});
