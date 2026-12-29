import { assertEquals } from "jsr:@std/assert@1";
import { isOrgProviderFailure } from "../supabase/functions/_shared/intelligence/worker-outcome.ts";

Deno.test("worker: recusa do provedor de IA da org não é erro de plataforma", () => {
  assertEquals(isOrgProviderFailure(502, { error: "ai_failure", kind: "rate_limit" }), true);
  assertEquals(isOrgProviderFailure(502, { error: "transcription_failed", kind: "transient" }), true);
});

Deno.test("worker: 5xx do runtime e outros 502 dos handlers seguem como antes", () => {
  assertEquals(isOrgProviderFailure(502, {}), false);
  assertEquals(isOrgProviderFailure(502, { raw: "Bad Gateway" }), false);
  assertEquals(isOrgProviderFailure(502, { error: "not_archived_yet" }), false);
  assertEquals(isOrgProviderFailure(502, { error: "media_download_failed" }), false);
  assertEquals(isOrgProviderFailure(400, { error: "ai_failure" }), false);
  assertEquals(isOrgProviderFailure(502, null), false);
});
