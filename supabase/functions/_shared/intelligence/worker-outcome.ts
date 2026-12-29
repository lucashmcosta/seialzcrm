// Classificação da resposta de um handler do intelligence-worker (regra pura, testada em
// tests/intelligence-worker-outcome.test.ts).
//
// Os handlers devolvem 502 com { error: "ai_failure" | "transcription_failed", kind } quando o
// provedor de IA da própria org recusa (limite, falta de crédito, instabilidade). Isso não é falha
// da plataforma: tratar como plataforma desfazia a tentativa e o pedido voltava para a frente da
// fila para sempre, e uma org com chave ruim travava a fila de todas (29/12/2026).

const PROVIDER_FAILURES = new Set(["ai_failure", "transcription_failed"]);

/** true quando o 5xx veio do provedor de IA da org, e não do runtime do Supabase. */
export function isOrgProviderFailure(status: number, body: unknown): boolean {
  if (status < 500) return false;
  const error = (body as { error?: unknown } | null)?.error;
  return typeof error === "string" && PROVIDER_FAILURES.has(error);
}
