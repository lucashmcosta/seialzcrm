// Dependências reais da ferramenta "Conferir documentos" (cliente service role do Supabase).
import { logAiUsage } from "../intelligence/log-usage.ts";
import { estimateTextCostUsd } from "../intelligence/pricing.ts";
import type { DocsAgentDeps, InboundMedia } from "./agente.ts";
import { EXTERNAL_SOURCE, storeReading, supabaseStoreDeps } from "./guardar.ts";
import { readDocument } from "./leitor.ts";

const EXT_MIME: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", pdf: "application/pdf" };

export function supabaseDocsAgentDeps(admin: any, ctx: {
  organizationId: string;
  contactId: string;
  threadId: string;
  integrationSlug: string;
  supabaseUrl: string;
}): DocsAgentDeps {
  const { organizationId, contactId, threadId } = ctx;
  const lastOutboundAt = async (): Promise<string | null> => {
    const { data } = await admin.from("messages").select("created_at")
      .eq("thread_id", threadId).eq("direction", "outbound").is("deleted_at", null)
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
    return data?.created_at ?? null;
  };
  return {
    async lastReplyAt() {
      return await lastOutboundAt();
    },
    async pendingMedia(limit) {
      const since = await lastOutboundAt();
      let q = admin.from("messages").select("id, media_urls, media_type, created_at")
        .eq("thread_id", threadId).eq("direction", "inbound").is("deleted_at", null)
        .or("media_type.ilike.image%,media_type.ilike.document%")
        .order("created_at", { ascending: true }).limit(limit * 2);
      if (since) q = q.gt("created_at", since);
      const { data: rows } = await q;
      const media: InboundMedia[] = (rows ?? [])
        .map((r: any) => ({ id: r.id as string, url: Array.isArray(r.media_urls) ? String(r.media_urls[0] ?? "") : "" }))
        .filter((m: InboundMedia) => m.url);
      if (!media.length) return [];
      const { data: done } = await admin.from("documents")
        .select("external_ref, ai_reading, document_types!inner(name)")
        .eq("organization_id", organizationId).eq("external_source", EXTERNAL_SOURCE)
        .in("external_ref", media.map((m) => m.id));
      const byRef = new Map((done ?? []).map((d: any) => [d.external_ref, d]));
      const out: InboundMedia[] = [];
      let toRead = 0;
      for (const m of media) {
        const d: any = byRef.get(m.id);
        if (d) out.push({ ...m, stored: { typeName: d.document_types.name, lado: d.ai_reading?.lado ?? null } });
        else if (toRead < limit) { out.push(m); toRead++; }
      }
      return out;
    },
    async knownTypes() {
      const { data } = await admin.from("organization_document_types")
        .select("is_enabled, document_types!inner(code, name, has_two_sides, deleted_at, is_active)")
        .eq("organization_id", organizationId).eq("is_enabled", true);
      return (data ?? [])
        .map((r: any) => r.document_types)
        .filter((t: any) => t && !t.deleted_at && t.is_active !== false)
        .map((t: any) => ({ code: t.code, name: t.name, hasTwoSides: !!t.has_two_sides }));
    },
    async fetchMedia(m) {
      // Só arquivos do nosso armazenamento; link externo (ex.: Twilio) fica para a equipe.
      if (!m.url.startsWith(`${ctx.supabaseUrl}/storage/v1/object/`)) return null;
      const res = await fetch(m.url);
      if (!res.ok) return null;
      const ext = m.url.split("?")[0].split(".").pop()?.toLowerCase() ?? "";
      const header = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
      const mimeType = header && header !== "application/octet-stream" ? header : (EXT_MIME[ext] ?? "");
      return { bytes: new Uint8Array(await res.arrayBuffer()), mimeType };
    },
    read: (input) => readDocument(input),
    store: (input) => storeReading(supabaseStoreDeps(admin, organizationId, contactId), input),
    async currentDocs() {
      const { data } = await admin.from("documents")
        .select("is_incomplete, document_types!inner(code)")
        .eq("organization_id", organizationId).eq("entity_type", "contact").eq("entity_id", contactId)
        .eq("is_current", true);
      return (data ?? []).map((d: any) => ({ code: d.document_types.code, isIncomplete: !!d.is_incomplete }));
    },
    async fieldValues() {
      const { data: opp } = await admin.from("opportunities").select("id")
        .eq("organization_id", organizationId).eq("contact_id", contactId).is("deleted_at", null)
        .in("status", ["open", "won"]).order("updated_at", { ascending: false }).limit(1).maybeSingle();
      const ids = [contactId, ...(opp?.id ? [opp.id] : [])];
      const { data } = await admin.from("custom_field_values")
        .select("record_id, value, custom_field_definitions!inner(name, module, organization_id)")
        .eq("custom_field_definitions.organization_id", organizationId).in("record_id", ids);
      const out: Record<string, string> = {};
      // Contato primeiro; a oportunidade, por cima.
      for (const module of ["contacts", "opportunities"]) {
        for (const r of (data ?? []) as any[]) {
          const d = r.custom_field_definitions;
          if (d?.module !== module) continue;
          const v = r.value;
          const text = Array.isArray(v) ? v.map(String).join(", ") : v == null ? "" : String(v).trim();
          if (text) out[d.name] = text;
        }
      }
      return out;
    },
    async stamp(messageId, typeName) {
      const { data } = await admin.from("messages").select("metadata").eq("id", messageId).maybeSingle();
      const metadata = { ...(data?.metadata ?? {}), attached_document: { type_name: typeName, at: new Date().toISOString(), by: "ai_agent" } };
      await admin.from("messages").update({ metadata }).eq("id", messageId);
    },
    async logUsage(model, inputTokens, outputTokens) {
      await logAiUsage(admin, {
        organization_id: organizationId,
        provider: "anthropic",
        model,
        source: "customer_key",
        action: "read_document",
        integration_slug: ctx.integrationSlug,
        prompt_tokens: inputTokens,
        completion_tokens: outputTokens,
        total_tokens: inputTokens + outputTokens,
        estimated_cost_usd: await estimateTextCostUsd(admin, "anthropic", model, inputTokens, outputTokens),
        entity_type: "message",
        entity_id: threadId,
      });
    },
  };
}
