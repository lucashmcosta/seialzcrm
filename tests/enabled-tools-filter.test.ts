import { assertEquals } from "jsr:@std/assert";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { enabledToolFilter } from "../supabase/functions/_shared/enabled-tools-filter.ts";

Deno.test("filtro de ferramenta: JSON válido para coluna jsonb", () => {
  assertEquals(enabledToolFilter("send_contract"), '["send_contract"]');
  assertEquals(JSON.parse(enabledToolFilter("read_documents")), ["read_documents"]);
});

Deno.test("filtro de ferramenta: o supabase-js manda o JSON, não {x}", () => {
  // deno-lint-ignore no-explicit-any
  const q: any = createClient("https://example.supabase.co", "chave-falsa")
    .from("ai_agents").select("id").contains("enabled_tools", enabledToolFilter("send_contract"));
  assertEquals(new URL(q.url).searchParams.get("enabled_tools"), 'cs.["send_contract"]');
});
