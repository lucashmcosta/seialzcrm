import { assertEquals } from "jsr:@std/assert@1";
import { silenceCandidates } from "../supabase/functions/_shared/intelligence/silence-candidates.ts";

Deno.test("perda por silêncio: pula quem já foi perdida e mantém a ordem", () => {
  const threads = [
    { id: "t1", contact_id: "c1" }, // já perdida
    { id: "t2", contact_id: "c2" },
    { id: "t3", contact_id: null },
    { id: "t4", contact_id: "c4" },
  ];
  assertEquals(silenceCandidates(threads, new Set(["c2", "c4"])).map((t) => t.id), ["t2", "t4"]);
  assertEquals(silenceCandidates(threads, new Set()), []);
});
