// Webhook Meta WhatsApp Cloud (verify_jwt=false).
// build: 2026-06-27 (Fase 4 — paridade funcional com Twilio inbound)
//
// Hotfix:
// - Honra inbound_settings (endpoint → integration → fallback)
// - Cria contato com normalizePhoneForSearch (variações BR do 9º dígito)
// - Auto-cria oportunidade quando configurado
// - Captura CTWA (messages[].referral) e popula ad_referral_*
// - Resolve reply_to_message_id via msg.context.id
// - Cria notification e activity
// - Dispara AI agent SDR ou marca needs_human_attention
//
// Mídia, outbound, templates e handleStatus permanecem inalterados.
import { metaInboundInteractiveReply } from "../_shared/whatsapp-interactive.ts";
import { pickInboundAgent } from "../_shared/intelligence/inbound-agent.ts";
import { inboundEventKey, isDuplicateAuditError } from "./audit-key.ts";
import { classifySpecialInbound, replyTargetWamid } from "./special-inbound.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "../_shared/cors.ts";
import { metaWaGetMediaUrl, metaWaDownloadMedia, MetaWaGraphError } from "../_shared/meta-whatsapp/graph.ts";
import { resolveSalesWhatsappThread } from "../_shared/sales-thread.ts";
import { salesCanonicalInboundEnabled } from "../_shared/sales-canonical-gate.ts";
import { resolveInboundSuggestedAssignee } from "../_shared/inbound-assignee.ts";
import { autoCreateInboundOpportunity, type OpportunityTrigger } from "../_shared/inbound-opportunity.ts";
import { buildReferralContactUpdate, type CtwaReferral, parseCloudApiReferral } from "../_shared/ctwa-referral.ts";

import {
  resolveVerifyTokenForOi,
  resolveMetaCredentials,
} from "../_shared/meta-whatsapp/credentials.ts";
import { accountEventWabaIds, describeAccountEvent } from "../_shared/meta-whatsapp/account-events.ts";
import { templateStatusPatch } from "../_shared/meta-whatsapp/template-status.ts";
import { notifyOrgSystemAdmins } from "../_shared/notify.ts";
import { accountStateFromUpdate, isLockFailure, sendBlockFromStatus, sendBlockTransition } from "../_shared/meta-whatsapp/send-block.ts";

type MediaKind = "image" | "audio" | "video" | "document" | "sticker";
const MEDIA_KINDS: MediaKind[] = ["image", "audio", "video", "document", "sticker"];

interface InboundSettings {
  auto_create_contact: boolean;
  default_lifecycle_stage: string;
  auto_create_opportunity: boolean;
  default_pipeline_id?: string | null;
  default_stage_id?: string | null;
  default_opportunity_owner?: string;
  opportunity_trigger?: OpportunityTrigger | null;
  reopen_skip_won_days?: number | null;
  reopen_skip_lost_hours?: number | null;
}

const DEFAULT_INBOUND_SETTINGS: InboundSettings = {
  auto_create_contact: true,
  default_lifecycle_stage: "lead",
  auto_create_opportunity: false,
  default_stage_id: null,
};

function extFromMime(mime: string): string {
  const m = (mime || "").toLowerCase().split(";")[0].trim();
  const map: Record<string, string> = {
    "audio/ogg": "ogg", "audio/mpeg": "mp3", "audio/mp4": "m4a", "audio/aac": "aac",
    "audio/wav": "wav", "audio/amr": "amr", "audio/webm": "webm",
    "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp",
    "video/mp4": "mp4", "video/3gpp": "3gp",
    "application/pdf": "pdf",
    "application/msword": "doc",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
    "application/vnd.ms-excel": "xls",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
    "text/plain": "txt", "text/csv": "csv",
  };
  return map[m] || "bin";
}

function placeholderForInbound(kind: MediaKind): string {
  switch (kind) {
    case "audio": return "[Áudio]";
    case "image": return "[Imagem]";
    case "video": return "[Vídeo]";
    case "document": return "[Documento]";
    case "sticker": return "[Sticker]";
  }
}

// ===== Phone matching BR (replicado do twilio-whatsapp-webhook) =====
function normalizePhoneForSearch(phone: string): string[] {
  const cleaned = phone.replace("whatsapp:", "").replace(/[^\d+]/g, "");
  const variations = new Set<string>();
  variations.add(phone);
  variations.add(cleaned);
  if (cleaned.startsWith("+")) variations.add(cleaned.slice(1));
  else variations.add("+" + cleaned);

  const digits = cleaned.replace("+", "");
  if (digits.startsWith("55") && digits.length >= 12) {
    const withoutCountry = digits.slice(2);
    variations.add(withoutCountry);
    variations.add("+55" + withoutCountry);
    variations.add("55" + withoutCountry);
  }
  if (!digits.startsWith("55") && digits.length >= 10 && digits.length <= 11) {
    variations.add("55" + digits);
    variations.add("+55" + digits);
  }
  if (digits.startsWith("55") && digits.length >= 12) {
    const ddd = digits.slice(2, 4);
    const local = digits.slice(4);
    if (local.length === 9 && local.startsWith("9")) {
      const without9 = ddd + local.slice(1);
      variations.add("+55" + without9);
      variations.add("55" + without9);
      variations.add(without9);
    } else if (local.length === 8) {
      const with9 = ddd + "9" + local;
      variations.add("+55" + with9);
      variations.add("55" + with9);
      variations.add(with9);
    }
  }
  return Array.from(variations);
}

async function hmacSha256Hex(key: string, message: Uint8Array): Promise<string> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw", new TextEncoder().encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const ownedMessage = new Uint8Array(message.byteLength);
  ownedMessage.set(message);
  const sig = await crypto.subtle.sign("HMAC", cryptoKey, ownedMessage.buffer);
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const url = new URL(req.url);

  // ===== GET = verification handshake =====
  if (req.method === "GET") {
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");

    if (mode !== "subscribe" || !token) {
      return new Response("forbidden", { status: 403, headers: corsHeaders });
    }

    // Embedded Signup: o webhook do app da plataforma (FACEBOOK_APP_ID) é
    // configurado uma vez no App Dashboard, antes de existir qualquer org
    // conectada — por isso o verify token dele vem de env, não de uma integração.
    // Sem o secret definido, o comportamento é exatamente o anterior.
    const platformVerifyToken = Deno.env.get("META_WA_WEBHOOK_VERIFY_TOKEN")?.trim();
    if (platformVerifyToken && timingSafeEqual(token, platformVerifyToken)) {
      console.log("[meta-wa-webhook] GET handshake", { matched: true, via: "platform_env" });
      return new Response(challenge ?? "", { status: 200, headers: corsHeaders });
    }

    const { data: rows } = await supabase
      .from("organization_integrations")
      .select("id, connected_account, meta_credentials_id, admin_integrations!inner(slug)")
      .eq("is_enabled", true)
      .eq("admin_integrations.slug", "meta-whatsapp-cloud");

    let matched = false;
    let matchedIntegrationId: string | null = null;
    for (const row of rows ?? []) {
      const expected = await resolveVerifyTokenForOi(supabase, row as any);
      if (expected && timingSafeEqual(token, expected)) {
        matched = true;
        matchedIntegrationId = (row as any).id;
        break;
      }
    }

    console.log("[meta-wa-webhook] GET handshake", {
      matched,
      via: matched ? "per_integration" : "none",
      matched_integration_id: matchedIntegrationId,
    });

    if (matched) {
      return new Response(challenge ?? "", { status: 200, headers: corsHeaders });
    }
    return new Response("forbidden", { status: 403, headers: corsHeaders });
  }

  // ===== POST = inbound / status =====
  if (req.method !== "POST") {
    return new Response("method_not_allowed", { status: 405, headers: corsHeaders });
  }

  const rawBody = new Uint8Array(await req.arrayBuffer());
  const signature = req.headers.get("x-hub-signature-256") ?? "";

  let peek: any = null;
  const peekedPhoneIds: string[] = [];
  try {
    peek = JSON.parse(new TextDecoder().decode(rawBody));
    for (const entry of peek?.entry ?? []) {
      for (const change of entry?.changes ?? []) {
        const pid = change?.value?.metadata?.phone_number_id;
        if (pid) peekedPhoneIds.push(String(pid));
      }
    }
  } catch {
    return new Response("invalid_json", { status: 400, headers: corsHeaders });
  }

  let appSecret: string | undefined;
  let matchedIntegrationId: string | null = null;
  if (peekedPhoneIds.length > 0) {
    const { data: ep } = await supabase
      .from("communication_endpoints")
      .select("organization_integration_id")
      .eq("provider", "meta_cloud_api")
      .eq("sender_sid", peekedPhoneIds[0])
      .maybeSingle();
    if (ep?.organization_integration_id) {
      matchedIntegrationId = ep.organization_integration_id;
      try {
        const resolved = await resolveMetaCredentials(supabase, ep.organization_integration_id);
        appSecret = resolved.appSecret;
      } catch (e) {
        console.warn("[meta-wa-webhook] resolve_credentials_failed", (e as Error).message);
      }
    }
  }

  // Eventos de conta (account_update, qualidade, template) não trazem
  // phone_number_id: o segredo vem das integrações da WABA (entry.id) ou do app
  // da plataforma. Com phone_number_id o caminho acima segue idêntico.
  const candidateSecrets: string[] = appSecret ? [appSecret] : [];
  let via = "per_integration";
  if (peekedPhoneIds.length === 0) {
    const wabaIds = accountEventWabaIds(peek);
    if (wabaIds.length > 0) {
      via = "account_event";
      candidateSecrets.push(...(await secretsForWabas(supabase, wabaIds)));
    }
  }

  if (candidateSecrets.length === 0) {
    console.warn("[meta-wa-webhook] no_app_secret_available", { peekedPhoneIds });
    return new Response("invalid_signature", { status: 401, headers: corsHeaders });
  }

  let signatureMatch = false;
  for (const secret of candidateSecrets) {
    const expected = "sha256=" + (await hmacSha256Hex(secret, rawBody));
    if (timingSafeEqual(signature, expected)) {
      signatureMatch = true;
      break;
    }
  }

  console.log("[meta-wa-webhook] POST", JSON.stringify({
    has_x_hub_signature_256: !!signature,
    content_length: rawBody.length,
    signature_match: signatureMatch,
    phone_number_ids: peekedPhoneIds,
    matched_integration_id: matchedIntegrationId,
    via,
  }));

  if (!signatureMatch) {
    return new Response("invalid_signature", { status: 401, headers: corsHeaders });
  }

  const payload = peek;

  // Extrai headers relevantes para auditoria (não incluir Authorization/x-hub-signature)
  const auditHeaders: Record<string, string> = {};
  for (const [k, v] of req.headers.entries()) {
    const kl = k.toLowerCase();
    if (kl === "authorization" || kl === "cookie" || kl === "x-hub-signature-256" || kl === "x-hub-signature") continue;
    auditHeaders[k] = v;
  }

  try {
    for (const entry of payload?.entry ?? []) {
      for (const change of entry?.changes ?? []) {
        const value = change?.value ?? {};
        const phoneNumberId = value?.metadata?.phone_number_id;
        if (!phoneNumberId) {
          await handleAccountEvent(supabase, entry, change, signatureMatch, auditHeaders);
          continue;
        }

        const { data: endpoint } = await supabase
          .from("communication_endpoints")
          .select("id, organization_id, organization_integration_id")
          .eq("provider", "meta_cloud_api")
          .eq("sender_sid", phoneNumberId)
          .maybeSingle();

        const wabaId = entry?.id ?? null;

        if (!endpoint) {
          console.warn("[meta-wa-webhook] no_endpoint", { phoneNumberId });
          // PR-B: registrar mesmo sem endpoint resolvido, para auditoria
          await recordInboundEvent(supabase, {
            organizationId: null,
            endpointId: null,
            phoneNumberId,
            wabaId,
            fromE164: null,
            messageType: null,
            wamid: null,
            contextId: null,
            signatureValid: signatureMatch,
            rawPayload: change,
            rawHeaders: auditHeaders,
            kind: "unknown",
          }).then((auditId) => updateInboundEventStatus(supabase, auditId, {
            processStatus: "failed",
            processError: "no_endpoint_for_phone_number_id",
          }));
          continue;
        }

        // Hardening (SHADOW): valida phone_number_id + waba_id (entry.id)
        // Não bloqueia — apenas loga. Depois de N dias sem mismatch podemos
        // trocar para bloqueio explícito.
        let wabaMismatch: { expected: string | null; received: string | null } | null = null;
        if (endpoint.organization_integration_id) {
          const { data: oiWaba } = await supabase
            .from("organization_integrations")
            .select("meta_waba_id, connected_account")
            .eq("id", endpoint.organization_integration_id)
            .maybeSingle();
          const expectedWaba =
            (oiWaba?.meta_waba_id as string | null | undefined) ??
            ((oiWaba?.connected_account as any)?.waba_id as string | null | undefined) ??
            null;
          if (expectedWaba && wabaId && String(expectedWaba) !== String(wabaId)) {
            wabaMismatch = { expected: String(expectedWaba), received: String(wabaId) };
            console.warn("[meta-wa-webhook][shadow] waba_mismatch (não-bloqueante)", {
              phoneNumberId,
              endpoint_id: endpoint.id,
              organization_integration_id: endpoint.organization_integration_id,
              expected_waba_id: expectedWaba,
              received_waba_id: wabaId,
            });
          }
        }

        const headersForAudit: Record<string, string> = wabaMismatch
          ? {
              ...auditHeaders,
              waba_shadow_mismatch: "true",
              waba_shadow_expected: wabaMismatch.expected ?? "",
              waba_shadow_received: wabaMismatch.received ?? "",
            }
          : auditHeaders;



        for (const msg of value?.messages ?? []) {
          const messageType = msg?.type ?? "unknown";
          const fromE164 = msg?.from ? "+" + String(msg.from).replace(/^\+/, "") : null;
          const wamid = msg?.id ?? null;
          const contextId = msg?.context?.id ?? null;

          // PR-B: registrar ANTES do parse
          const auditId = await recordInboundEvent(supabase, {
            organizationId: endpoint.organization_id,
            endpointId: endpoint.id,
            phoneNumberId,
            wabaId,
            fromE164,
            messageType,
            wamid,
            contextId,
            signatureValid: signatureMatch,
            rawPayload: msg,
            rawHeaders: headersForAudit,
            kind: "message",
          });

          // Sem auditId = a Meta reenviou o mesmo wamid (ou a auditoria falhou).
          // Reenvio já tratado ou em andamento não pode gravar nem acionar a IA de novo.
          if (!auditId && wamid && await isInboundAlreadyHandled(supabase, endpoint.organization_id, wamid)) {
            console.log("[meta-wa-webhook] duplicate_inbound_skipped", { wamid });
            continue;
          }

          try {
            const result = await handleInbound(supabase, endpoint, msg, value);
            await updateInboundEventStatus(supabase, auditId, {
              processStatus: result.error ? "failed" : result.skipped ? "skipped" : "processed",
              processError: result.error ?? null,
              resultingMessageId: result.messageId,
              resultingThreadId: result.threadId,
            });
          } catch (e) {
            const errMsg = (e as Error)?.message ?? String(e);
            console.error("[meta-wa-webhook] handleInbound_exception", { wamid, errMsg });
            await updateInboundEventStatus(supabase, auditId, {
              processStatus: "failed",
              processError: `exception:${errMsg}`,
            });
          }
        }

        for (const st of value?.statuses ?? []) {
          const wamid = st?.id ?? null;
          const auditId = await recordInboundEvent(supabase, {
            organizationId: endpoint.organization_id,
            endpointId: endpoint.id,
            phoneNumberId,
            wabaId,
            fromE164: st?.recipient_id ? "+" + String(st.recipient_id).replace(/^\+/, "") : null,
            messageType: st?.status ?? "unknown",
            wamid,
            contextId: null,
            signatureValid: signatureMatch,
            rawPayload: st,
            rawHeaders: headersForAudit,
            kind: "status",
          });

          try {
            const result = await handleStatus(supabase, endpoint, st);
            await updateInboundEventStatus(supabase, auditId, {
              processStatus: result.error ? "failed" : "processed",
              processError: result.error ?? null,
              resultingMessageId: result.messageId,
            });
          } catch (e) {
            const errMsg = (e as Error)?.message ?? String(e);
            console.error("[meta-wa-webhook] handleStatus_exception", { wamid, errMsg });
            await updateInboundEventStatus(supabase, auditId, {
              processStatus: "failed",
              processError: `exception:${errMsg}`,
            });
          }

          // Bloqueio de envio visto na resposta da Meta (sem prazo fixo). Nunca derruba o webhook.
          try {
            await trackSendBlock(supabase, endpoint, st);
          } catch (e) {
            console.error("[meta-wa-webhook] send_block_exception", { wamid, err: (e as Error)?.message });
          }
        }
      }
    }
  } catch (e) {
    console.error("[meta-wa-webhook] processing error", e);
  }

  return new Response("ok", { status: 200, headers: corsHeaders });
});

// ============================================================
// Helpers de regra de negócio (paridade com Twilio inbound)
// ============================================================

async function resolveInboundSettings(
  supabase: any,
  endpoint: { id: string; organization_integration_id: string | null },
): Promise<{ settings: InboundSettings; source: string }> {
  const { data: epRow } = await supabase
    .from("communication_endpoints")
    .select("inbound_settings")
    .eq("id", endpoint.id)
    .maybeSingle();
  const epInbound = (epRow?.inbound_settings as InboundSettings | null) ?? null;
  if (epInbound) {
    return { settings: { ...DEFAULT_INBOUND_SETTINGS, ...epInbound }, source: "endpoint" };
  }

  if (endpoint.organization_integration_id) {
    const { data: oi } = await supabase
      .from("organization_integrations")
      .select("whatsapp_inbound_settings")
      .eq("id", endpoint.organization_integration_id)
      .maybeSingle();
    const intInbound = (oi?.whatsapp_inbound_settings as InboundSettings | null) ?? null;
    if (intInbound) {
      return { settings: { ...DEFAULT_INBOUND_SETTINGS, ...intInbound }, source: "integration" };
    }
  }

  return { settings: { ...DEFAULT_INBOUND_SETTINGS }, source: "default" };
}

async function findOrCreateContact(
  supabase: any,
  endpoint: { id: string; organization_id: string },
  fromE164: string,
  profileName: string,
  inbound: InboundSettings,
): Promise<{ contactId: string | null; contactOwnerId: string | null; created: boolean }> {
  const phoneVariations = normalizePhoneForSearch(fromE164);
  const orConditions = phoneVariations.map((p) => `phone.eq.${p}`).join(",");

  const { data: existing } = await supabase
    .from("contacts")
    .select("id, owner_user_id")
    .eq("organization_id", endpoint.organization_id)
    .or(orConditions)
    .is("deleted_at", null)
    .limit(1)
    .maybeSingle();

  if (existing) {
    return { contactId: existing.id, contactOwnerId: existing.owner_user_id ?? null, created: false };
  }

  if (!inbound.auto_create_contact) {
    return { contactId: null, contactOwnerId: null, created: false };
  }

  const { data: organization } = await supabase
    .from("organizations")
    .select("operating_country_code")
    .eq("id", endpoint.organization_id)
    .maybeSingle();
  const operatingCountry = organization?.operating_country_code ?? null;
  if (operatingCountry !== "BR") {
    const reason = operatingCountry === "US" ? "name_parts_required" : "operating_country_required";
    const encoder = new TextEncoder();
    const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "whatsapp-ingress";
    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const signature = await crypto.subtle.sign("HMAC", key, encoder.encode(fromE164));
    const externalId = Array.from(new Uint8Array(signature))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
    const { data: openFailure } = await supabase
      .from("contact_ingress_failures")
      .select("id, attempt_count")
      .eq("organization_id", endpoint.organization_id)
      .eq("source", "meta_whatsapp")
      .eq("external_id", externalId)
      .eq("reason", reason)
      .eq("status", "pending")
      .limit(1)
      .maybeSingle();
    const safePayload = {
      profile_name: profileName || null,
      phone_suffix: fromE164.slice(-4),
    };
    if (openFailure) {
      await supabase.from("contact_ingress_failures").update({
        payload: safePayload,
        attempt_count: Number(openFailure.attempt_count ?? 1) + 1,
        last_error_code: reason,
        updated_at: new Date().toISOString(),
      }).eq("id", openFailure.id);
    } else {
      await supabase.from("contact_ingress_failures").insert({
        organization_id: endpoint.organization_id,
        source: "meta_whatsapp",
        external_id: externalId,
        reason,
        payload: safePayload,
        last_error_code: reason,
      });
    }
    return { contactId: null, contactOwnerId: null, created: false };
  }

  const contactName = profileName || `WhatsApp ${fromE164}`;
  // Owner sugerido: só existe quando o endpoint de entrada é pessoal com dono
  // válido. NULL ⇒ payload idêntico ao anterior ⇒ round-robin atual roda igual.
  const suggestedOwnerId = await resolveInboundSuggestedAssignee(
    supabase, endpoint.organization_id, endpoint.id,
  );
  const contactInsert: Record<string, unknown> = {
    organization_id: endpoint.organization_id,
    full_name: contactName,
    address_country_code: operatingCountry,
    phone: fromE164,
    source: "whatsapp",
    lifecycle_stage: inbound.default_lifecycle_stage || "lead",
  };
  if (suggestedOwnerId) contactInsert.owner_user_id = suggestedOwnerId;

  const { data: newContact, error } = await supabase
    .from("contacts")
    .insert(contactInsert)
    .select("id, owner_user_id")
    .single();

  if (error || !newContact) {
    console.error("[meta-wa-webhook] contact insert error", error);
    return { contactId: null, contactOwnerId: null, created: false };
  }
  return { contactId: newContact.id, contactOwnerId: newContact.owner_user_id ?? null, created: true };
}

async function saveReferralFields(
  supabase: any,
  contactId: string,
  ref: CtwaReferral,
): Promise<void> {
  // Referral sem ctwa_clid (ex.: source_url wa.me) não apaga clid já capturado.
  const { error } = await supabase.from("contacts")
    .update(buildReferralContactUpdate(ref, new Date().toISOString()) as any)
    .eq("id", contactId);
  if (error) {
    console.error("[meta-wa-webhook] referral save error", error);
  } else {
    console.log("[meta-wa-webhook] CTWA referral saved for contact", contactId);
  }
}

async function resolveReplyToMessageId(
  supabase: any,
  organizationId: string,
  contextWamid: string | null | undefined,
): Promise<string | null> {
  if (!contextWamid) return null;
  const { data } = await supabase
    .from("messages")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("whatsapp_message_sid", contextWamid)
    .maybeSingle();
  return data?.id ?? null;
}

async function notifyContactOwner(
  supabase: any,
  organizationId: string,
  contactOwnerId: string | null,
  profileName: string,
  fromE164: string,
  body: string,
  mediaType: MediaKind | null,
  threadId: string,
): Promise<void> {
  if (!contactOwnerId) return;

  let notificationBody = body;
  if (mediaType && !body) {
    const label = mediaType === "audio" ? "🎵 Áudio"
      : mediaType === "image" ? "📷 Imagem"
      : mediaType === "video" ? "🎬 Vídeo"
      : mediaType === "sticker" ? "🩹 Sticker"
      : "📎 Mídia";
    notificationBody = label;
  }

  await supabase.from("notifications").insert({
    user_id: contactOwnerId,
    organization_id: organizationId,
    type: "whatsapp_message",
    title: "Nova mensagem WhatsApp",
    body: `${profileName || fromE164}: ${notificationBody.slice(0, 100)}${notificationBody.length > 100 ? "..." : ""}`,
    entity_type: "message",
    entity_id: threadId,
  });
}

async function insertActivity(
  supabase: any,
  organizationId: string,
  contactId: string,
  body: string,
  mediaType: MediaKind | null,
): Promise<void> {
  let title = "Mensagem WhatsApp recebida";
  if (mediaType) title = `Mensagem WhatsApp recebida (${mediaType})`;

  await supabase.from("activities").insert({
    organization_id: organizationId,
    contact_id: contactId,
    activity_type: "message",
    title,
    body: body.slice(0, 200) || (mediaType ? "[Mídia]" : ""),
    occurred_at: new Date().toISOString(),
  });
}

declare const EdgeRuntime: { waitUntil(promise: Promise<unknown>): void } | undefined;
/** Mantém a função viva até o pedido em segundo plano terminar (fora do runtime da Supabase, nada). */
function keepAlive(p: Promise<unknown>): void {
  try {
    if (typeof EdgeRuntime !== "undefined") EdgeRuntime.waitUntil(p);
  } catch (e) {
    console.warn("[meta-wa-webhook] waitUntil indisponível", (e as Error).message);
  }
}

async function triggerAiAgentOrFlagHuman(
  supabase: any,
  organizationId: string,
  threadId: string,
  contactId: string,
  body: string,
): Promise<void> {
  // Conversa do atendimento vai para o agente de atendimento; as outras, para o de vendas, salvo a
  // conversa que o comercial passou para o atendimento (cliente que assinou, no mesmo número).
  const aiAgent = await pickInboundAgent(supabase, organizationId, threadId);

  // Sem texto também chama: áudio e documento são tratados pelo agente.
  if (aiAgent) {
    console.log("[meta-wa-webhook] AI Agent found", aiAgent.id, "- triggering response");
    try {
      const supabaseUrl = Deno.env.get("SUPABASE_URL");
      const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
      // Sem esperar a resposta do agente, mas sem deixar o pedido se perder se esta função
      // terminar antes de ele sair (o envio "solto" podia não chegar ao agente).
      const call = fetch(`${supabaseUrl}/functions/v1/ai-agent-respond`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${serviceKey}`,
        },
        body: JSON.stringify({
          agentId: aiAgent.id,
          contactId,
          threadId,
          message: body,
        }),
      }).catch((err) => console.error("[meta-wa-webhook] ai-agent-respond call failed", err));
      keepAlive(call);
    } catch (e) {
      console.error("[meta-wa-webhook] ai-agent trigger exception", e);
    }
  } else {
    console.log("[meta-wa-webhook] no AI agent — flagging needs_human_attention", threadId);
    await supabase
      .from("message_threads")
      .update({
        needs_human_attention: true,
        updated_at: new Date().toISOString(),
      })
      .eq("id", threadId);
  }
}

// ============================================================
// Inbound principal
// ============================================================
async function handleInbound(
  supabase: any, endpoint: any, msg: any, value: any,
): Promise<{ messageId: string | null; threadId: string | null; error: string | null; skipped?: string }> {
  const fromE164 = "+" + String(msg.from).replace(/^\+/, "");
  const wamid = msg.id as string;
  const profileName = value?.contacts?.[0]?.profile?.name ?? "";

  // Álbum, reação removida etc.: não vira mensagem (fica só no registro de entrada).
  const special = classifySpecialInbound(msg);
  if (special?.action === "skip") {
    console.log("[meta-wa-webhook] special_inbound_skipped", { wamid, reason: special.reason });
    return { messageId: null, threadId: null, error: null, skipped: special.reason };
  }

  // 1) Resolver inbound_settings
  const { settings: inboundSettings, source: settingsSource } =
    await resolveInboundSettings(supabase, endpoint);
  console.log("[meta-wa-webhook] inbound_settings resolved", JSON.stringify({
    endpoint_id: endpoint.id,
    source: settingsSource,
    auto_create_contact: inboundSettings.auto_create_contact,
    auto_create_opportunity: inboundSettings.auto_create_opportunity,
  }));

  // 2) Parse CTWA referral
  const referral = parseCloudApiReferral(msg);
  const hasReferral = !!referral;
  if (hasReferral) {
    console.log("[meta-wa-webhook] CTWA referral detected", JSON.stringify({
      has_source_id: !!referral!.source_id,
      has_ctwa_clid: !!referral!.ctwa_clid,
      has_headline: !!referral!.headline,
    }));
  }

  // 3) Find or create contact (honra auto_create_contact)
  const { contactId, contactOwnerId, created } = await findOrCreateContact(
    supabase, endpoint, fromE164, profileName, inboundSettings,
  );
  if (!contactId) {
    console.log("[meta-wa-webhook] no contactId (auto_create_contact disabled?) — skipping", { fromE164 });
    return { messageId: null, threadId: null, error: "no_contact" };
  }

  // 4) Auto-oportunidade (regra em _shared/inbound-opportunity.ts)
  const commercialOpportunityId: string | null = await autoCreateInboundOpportunity(supabase, {
    organizationId: endpoint.organization_id,
    contactId,
    contactName: profileName || `WhatsApp ${fromE164}`,
    contactOwnerId,
    contactCreated: created,
    settings: inboundSettings,
    logTag: "meta-wa-webhook",
  });

  // 5) Persistir campos CTWA no contato
  if (hasReferral && referral) {
    await saveReferralFields(supabase, contactId, referral);
  }

  // 6) Find or create thread.
  //    Comercial (purpose sales/commercial) → caminho CANÔNICO compartilhado
  //    (org + contact + whatsapp + business_context='sales' + não consolidada),
  //    sem usar primary_endpoint_id como identidade.
  //    Atendimento / purpose ausente → caminho legado inalterado.
  let threadId: string | undefined;

  // HOTFIX: o lookup canônico do inbound NÃO depende da feature flag — a trigger
  // de canonicidade é global. A flag governa apenas o ENVIO (resolver V2).
  const salesGate = await salesCanonicalInboundEnabled(supabase, {
    organizationId: endpoint.organization_id,
    endpointId: endpoint.id,
  });


  if (salesGate.allowed) {
    const canonical = await resolveSalesWhatsappThread(supabase, {
      organizationId: endpoint.organization_id,
      contactId,
      endpointId: endpoint.id,
      inboundAt: new Date().toISOString(),
    });
    threadId = canonical.threadId ?? undefined;
  } else {
    const { data: threads, error: threadLookupErr } = await supabase
      .from("message_threads")
      .select("id, status, last_message_at, created_at")
      .eq("organization_id", endpoint.organization_id)
      .eq("contact_id", contactId)
      .eq("channel", "whatsapp")
      .eq("primary_endpoint_id", endpoint.id)
      .order("last_message_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .limit(5);

    if (threadLookupErr) {
      console.error("[meta-wa-webhook] thread_lookup_error", {
        contact_id: contactId,
        endpoint_id: endpoint.id,
        error: threadLookupErr,
      });
    }

    const threadCount = threads?.length ?? 0;
    threadId = threads?.[0]?.id;

    if (threadCount > 1) {
      console.warn("[meta-wa-webhook] duplicate_thread_detected", JSON.stringify({
        contact_id: contactId,
        endpoint_id: endpoint.id,
        thread_count: threadCount,
        selected_thread_id: threadId,
        all_thread_ids: (threads ?? []).map((t: any) => t.id),
      }));
    }

    if (!threadId) {
      const { data: createdThread, error: threadInsErr } = await supabase
        .from("message_threads")
        .insert({
          organization_id: endpoint.organization_id,
          contact_id: contactId,
          channel: "whatsapp",
          subject: "WhatsApp",
          primary_endpoint_id: endpoint.id,
          whatsapp_last_inbound_at: new Date().toISOString(),
          last_inbound_at: new Date().toISOString(),
        })
        .select("id")
        .single();
      if (threadInsErr) console.error("[meta-wa-webhook] thread_insert_error", threadInsErr);
      threadId = createdThread?.id;
      // HOTFIX: se a trigger global de canonicidade bloqueou este INSERT legado,
      // resolve a thread canônica em vez de descartar o inbound.
      if (!threadId && /SALES_THREAD_DUPLICATE_BLOCKED/i.test(
        `${threadInsErr?.message ?? ""} ${(threadInsErr as any)?.details ?? ""}`,
      )) {
        console.warn("[meta-wa-webhook] legacy_insert_blocked_by_guard_recovering", {
          contact_id: contactId, endpoint_id: endpoint.id,
        });
        const recovered = await resolveSalesWhatsappThread(supabase, {
          organizationId: endpoint.organization_id,
          contactId,
          endpointId: endpoint.id,
          inboundAt: new Date().toISOString(),
        });
        threadId = recovered.threadId ?? undefined;
      }

      if (threadId) {
        console.log("[meta-wa-webhook] thread_created", JSON.stringify({
          thread_id: threadId, contact_id: contactId, endpoint_id: endpoint.id,
        }));
      }
    } else {
      console.log("[meta-wa-webhook] thread_selected", JSON.stringify({
        thread_id: threadId, thread_count: threadCount, contact_id: contactId,
      }));
    }
  }


  if (!threadId) {
    console.error("[meta-wa-webhook] no_thread_id_after_lookup_and_insert", {
      contact_id: contactId, endpoint_id: endpoint.id,
    });
    return { messageId: null, threadId: null, error: "no_thread_id" };
  }

  // 7) Mídia (inalterado)
  const mediaKind = MEDIA_KINDS.find((k) => msg?.[k]) as MediaKind | undefined;
  let mediaUrls: string[] | null = null;
  let mediaType: MediaKind | null = null;
  let mediaInfo: Record<string, any> = {};

  if (mediaKind) {
    mediaType = mediaKind;
    const mediaObj = msg[mediaKind] ?? {};
    const mediaId = mediaObj?.id as string | undefined;
    const initialMime = mediaObj?.mime_type as string | undefined;
    const sha256 = mediaObj?.sha256 as string | undefined;
    const caption = mediaObj?.caption as string | undefined;
    const filename = mediaObj?.filename as string | undefined;
    mediaInfo = { media_id: mediaId, mime_type: initialMime, sha256, filename, caption };

    if (mediaId) {
      try {
        const resolved = await resolveMetaCredentials(supabase, endpoint.organization_integration_id);
        const accessToken = resolved.accessToken;
        const appSecret = resolved.appSecret;

        const meta = await metaWaGetMediaUrl(mediaId, { accessToken, appSecret });
        const mime = meta.mime_type || initialMime || "application/octet-stream";
        const { bytes } = await metaWaDownloadMedia(meta.url, { accessToken, appSecret });
        const ext = extFromMime(mime);
        const path = `${endpoint.organization_id}/meta-inbound/${mediaId}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("whatsapp-media")
          .upload(path, bytes, { contentType: mime, upsert: true });
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from("whatsapp-media").getPublicUrl(path);
        mediaUrls = pub?.publicUrl ? [pub.publicUrl] : null;
        mediaInfo.mime_type = mime;
        mediaInfo.storage_path = path;
      } catch (e) {
        const errMsg = e instanceof MetaWaGraphError ? e.error.message : (e as Error).message;
        console.error("[meta-wa-webhook] media download/store failed", { mediaId, errMsg });
        mediaInfo.media_download_error = errMsg;
      }
    } else {
      mediaInfo.media_download_error = "missing_media_id";
    }
  }

  // 8) Conteúdo textual / placeholder
  let content: string;
  if (mediaKind) {
    const cap = mediaInfo.caption as string | undefined;
    const fname = mediaInfo.filename as string | undefined;
    if (mediaKind === "image" || mediaKind === "video") content = cap || placeholderForInbound(mediaKind);
    else if (mediaKind === "document") content = cap || fname || placeholderForInbound(mediaKind);
    else content = placeholderForInbound(mediaKind);
  } else {
    // Reaction: emoji + (reação). reaction.message_id fica preservado em metadata.raw.
    const reactionText = msg?.reaction?.emoji
      ? `${msg.reaction.emoji} (reação)`
      : undefined;

    // Location: nome > endereço > lat,lng
    let locationText: string | undefined;
    if (msg?.location) {
      const loc = msg.location as { name?: string; address?: string; latitude?: number; longitude?: number };
      const label = loc.name
        || loc.address
        || (loc.latitude != null && loc.longitude != null ? `${loc.latitude},${loc.longitude}` : null);
      locationText = `📍 Localização${label ? `: ${label}` : ""}`;
    }

    // Contacts: lista de formatted_name (singular/plural)
    let contactsText: string | undefined;
    if (Array.isArray(msg?.contacts) && msg.contacts.length > 0) {
      const names = (msg.contacts as Array<{ name?: { formatted_name?: string } }>)
        .map((c) => c?.name?.formatted_name)
        .filter((n): n is string => !!n);
      const label = names.length > 0 ? names.join(", ") : "";
      const prefix = msg.contacts.length > 1 ? "👤 Contatos compartilhados" : "👤 Contato compartilhado";
      contactsText = label ? `${prefix}: ${label}` : prefix;
    }

    // Sticker
    const stickerText = msg?.type === "sticker" || msg?.sticker ? "🏷️ Sticker" : undefined;

    // WhatsApp Flows / nfm_reply
    let flowReplyText: string | undefined;
    const nfm = msg?.interactive?.nfm_reply as { name?: string } | undefined;
    if (nfm) {
      flowReplyText = `📋 Resposta de formulário: ${nfm.name || "WhatsApp Flow"}`;
    }

    content = msg?.text?.body
      ?? msg?.button?.text
      ?? msg?.interactive?.button_reply?.title
      ?? msg?.interactive?.list_reply?.title
      ?? reactionText
      ?? locationText
      ?? contactsText
      ?? stickerText
      ?? flowReplyText
      ?? `[mensagem não suportada: ${msg?.type ?? "desconhecido"}]`;
  }

  // Escolha num botão ou lista: guarda o id da opção, não só o texto.
  const interactiveReply = metaInboundInteractiveReply(msg);

  // Aviso legível no lugar de "[mensagem não suportada: ...]".
  if (special?.action === "notice") content = special.content;

  // 9) Mensagem respondida ou reagida
  const replyToMessageId = await resolveReplyToMessageId(
    supabase, endpoint.organization_id, replyTargetWamid(msg),
  );

  // 10) Insert message
  const { data: insertedMsg, error: msgInsErr } = await supabase.from("messages").insert({
    organization_id: endpoint.organization_id,
    thread_id: threadId,
    content,
    direction: "inbound",
    whatsapp_message_sid: wamid,
    whatsapp_status: "delivered",
    endpoint_id: endpoint.id,
    sender_type: "contact",
    media_urls: mediaUrls,
    media_type: mediaType,
    reply_to_message_id: replyToMessageId,
    sent_at: new Date().toISOString(),
    metadata: {
      meta_cloud: { ...mediaInfo, raw: msg, referral },
      commercial_entry: { first_contact_entry: created, opportunity_id: commercialOpportunityId },
      ...(interactiveReply ? { interactive_reply: interactiveReply } : {}),
    },
  }).select("id").single();
  if (msgInsErr) {
    console.error("[meta-wa-webhook] message insert error", msgInsErr);
    return { messageId: null, threadId, error: `message_insert_error:${msgInsErr.message ?? msgInsErr.code ?? "unknown"}` };
  }
  const insertedMessageId: string | null = insertedMsg?.id ?? null;

  await supabase
    .from("message_threads")
    .update({
      whatsapp_last_inbound_at: new Date().toISOString(),
      last_inbound_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq("id", threadId);

  // 11) Notificação
  await notifyContactOwner(
    supabase, endpoint.organization_id, contactOwnerId,
    profileName, fromE164, content, mediaType, threadId,
  );

  // 12) Activity
  await insertActivity(
    supabase, endpoint.organization_id, contactId, content, mediaType,
  );

  // 13) AI agent ou needs_human_attention (avisos como "apagou uma mensagem" não pedem resposta)
  if (!(special?.action === "notice" && !special.triggerAi)) {
    await triggerAiAgentOrFlagHuman(
      supabase, endpoint.organization_id, threadId, contactId, content,
    );
  }

  return { messageId: insertedMessageId, threadId, error: null };
}

// Reenvio do mesmo wamid: pula se a mensagem já foi gravada ou se o primeiro
// processamento ainda está em andamento (até 10 min). Se o primeiro falhou, processa de novo.
async function isInboundAlreadyHandled(
  supabase: any, organizationId: string, wamid: string,
): Promise<boolean> {
  const { data: existing } = await supabase
    .from("messages")
    .select("id")
    .eq("organization_id", organizationId)
    .eq("whatsapp_message_sid", wamid)
    .eq("direction", "inbound")
    .limit(1);
  if (existing?.length) return true;

  const { data: event } = await supabase
    .from("integration_inbound_events")
    .select("process_status, received_at")
    .eq("idempotency_key", inboundEventKey({ kind: "message", wamid, messageType: null }))
    .maybeSingle();
  if (!event) return false;
  if (event.process_status === "processed" || event.process_status === "skipped") return true;
  if (event.process_status === "received") {
    return Date.now() - new Date(event.received_at).getTime() < 10 * 60 * 1000;
  }
  return false;
}

async function handleStatus(
  supabase: any, endpoint: any, st: any,
): Promise<{ messageId: string | null; error: string | null }> {
  const wamid = st.id;
  const status = st.status;
  if (!wamid || !status) return { messageId: null, error: "missing_wamid_or_status" };

  const update: Record<string, any> = { whatsapp_status: status };
  if (status === "failed" && st.errors?.length) {
    update.error_code = String(st.errors[0]?.code ?? "");
    update.error_message = st.errors[0]?.message ?? "Meta delivery failed";
  }
  const { data: updated, error } = await supabase
    .from("messages")
    .update(update)
    .eq("whatsapp_message_sid", wamid)
    .eq("organization_id", endpoint.organization_id)
    .select("id");
  if (error) return { messageId: null, error: error.message ?? "status_update_error" };
  return { messageId: updated?.[0]?.id ?? null, error: null };
}

// ============================================================
// PR-B: Observabilidade — persistência raw em integration_inbound_events
// ============================================================
async function recordInboundEvent(
  supabase: any,
  params: {
    organizationId: string | null;
    endpointId: string | null;
    phoneNumberId: string | null;
    wabaId: string | null;
    fromE164: string | null;
    messageType: string | null;
    wamid: string | null;
    contextId: string | null;
    threadId?: string | null;
    signatureValid: boolean;
    rawPayload: any;
    rawHeaders: Record<string, string>;
    kind: "message" | "status" | "unknown";
  },
): Promise<string | null> {
  try {
    const idemKey = inboundEventKey({ kind: params.kind, wamid: params.wamid, messageType: params.messageType });

    const { data, error } = await supabase
      .from("integration_inbound_events")
      .insert({
        organization_id: params.organizationId,
        integration_slug: "meta-whatsapp-cloud",
        source_event: `${params.kind}:${params.messageType ?? "unknown"}`,
        external_id: params.wamid,
        idempotency_key: idemKey,
        raw_payload: params.rawPayload,
        raw_headers: {
          phone_number_id: params.phoneNumberId,
          waba_id: params.wabaId,
          from: params.fromE164,
          endpoint_id: params.endpointId,
          thread_id: params.threadId ?? null,
          context_id: params.contextId ?? null,
          ...params.rawHeaders,
        },
        http_method: "POST",
        request_path: "/meta-whatsapp-webhook",
        received_at: new Date().toISOString(),
        process_status: "received",
        signature_valid: params.signatureValid,
        signature_algo: "sha256",
        aggregate_type: params.kind === "status" ? "message_status" : "whatsapp_message",
        aggregate_id: params.threadId ?? null,
        correlation_id: null,
        handler_key: "meta-whatsapp-webhook",
        parser_function: "meta-whatsapp-webhook",
        parser_version: 1,
      })
      .select("id")
      .single();

    if (error) {
      if (!isDuplicateAuditError(error)) {
        console.error("[meta-wa-webhook] audit_insert_error", { error, wamid: params.wamid });
      }
      return null;
    }
    return data?.id ?? null;
  } catch (e) {
    // Auditoria nunca deve bloquear o webhook
    console.error("[meta-wa-webhook] audit_insert_exception", e);
    return null;
  }
}

async function updateInboundEventStatus(
  supabase: any,
  auditId: string | null,
  fields: {
    processStatus: "processed" | "failed" | "skipped";
    processError?: string | null;
    resultingMessageId?: string | null;
    resultingThreadId?: string | null;
  },
): Promise<void> {
  if (!auditId) return;
  try {
    const patch: Record<string, any> = {
      process_status: fields.processStatus,
      processed_at: new Date().toISOString(),
    };
    if (fields.processError) patch.process_error = fields.processError;
    if (fields.resultingMessageId) patch.resulting_message_id = fields.resultingMessageId;
    if (fields.resultingThreadId) patch.aggregate_id = fields.resultingThreadId;

    const { error } = await supabase
      .from("integration_inbound_events")
      .update(patch)
      .eq("id", auditId);
    if (error) console.error("[meta-wa-webhook] audit_update_error", { error, auditId });
  } catch (e) {
    console.error("[meta-wa-webhook] audit_update_exception", e);
  }
}

// ============================================================
// Eventos de conta (sem phone_number_id): account_update, qualidade do número,
// qualidade/status de template. Antes eram recusados com 401 e se perdiam.
// ============================================================

function wabaOfIntegration(row: any): string | null {
  const id = row?.meta_waba_id ?? row?.connected_account?.waba_id ?? row?.config_values?.waba_id ?? null;
  return id != null ? String(id) : null;
}

/** Integrações (ligadas ou não) cuja WABA está na lista. wabaIds já validados como só dígitos. */
async function integrationsForWabas(supabase: any, wabaIds: string[]): Promise<any[]> {
  if (wabaIds.length === 0) return [];
  const list = wabaIds.join(",");
  const { data, error } = await supabase
    .from("organization_integrations")
    .select("id, organization_id, meta_waba_id, connected_account, config_values")
    .or(`meta_waba_id.in.(${list}),connected_account->>waba_id.in.(${list}),config_values->>waba_id.in.(${list})`);
  if (error) {
    console.error("[meta-wa-webhook] account_event_integrations_lookup_failed", error.message);
    return [];
  }
  return (data ?? []).filter((row: any) => wabaIds.includes(wabaOfIntegration(row) ?? ""));
}

/** Segredos candidatos para validar a assinatura de um evento de conta. */
async function secretsForWabas(supabase: any, wabaIds: string[]): Promise<string[]> {
  const secrets = new Set<string>();
  for (const row of await integrationsForWabas(supabase, wabaIds)) {
    try {
      const resolved = await resolveMetaCredentials(supabase, row.id);
      if (resolved.appSecret) secrets.add(resolved.appSecret);
    } catch (e) {
      console.warn("[meta-wa-webhook] account_event_credentials_failed", { oi: row.id, err: (e as Error).message });
    }
  }
  // App da plataforma (Embedded Signup): cobre WABA ainda sem integração gravada.
  const platform = Deno.env.get("FACEBOOK_APP_SECRET")?.trim();
  if (platform) secrets.add(platform);
  return [...secrets];
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function handleAccountEvent(
  supabase: any,
  entry: any,
  change: any,
  signatureValid: boolean,
  rawHeaders: Record<string, string>,
): Promise<void> {
  const wabaId = entry?.id != null ? String(entry.id) : "";
  const field = String(change?.field ?? "unknown");
  const value = change?.value ?? {};
  const summary = describeAccountEvent(field, value);

  const integrations = /^\d+$/.test(wabaId) ? await integrationsForWabas(supabase, [wabaId]) : [];
  const orgIds = [...new Set(integrations.map((r: any) => r.organization_id as string))];

  console.log("[meta-wa-webhook] account_event", JSON.stringify({
    waba_id: wabaId,
    field,
    event: value?.event ?? value?.new_quality_score ?? null,
    critical: summary.critical,
    orgs: orgIds.length,
  }));

  // A Meta reenvia o mesmo corpo quando não recebe 200: o hash do corpo deduplica,
  // e o aviso só sai quando a gravação é nova.
  const bodyHash = await sha256Hex(JSON.stringify(change ?? {}));
  for (const orgId of orgIds.length > 0 ? orgIds : [null]) {
    try {
      const { error } = await supabase.from("integration_inbound_events").insert({
        organization_id: orgId,
        integration_slug: "meta-whatsapp-cloud",
        source_event: `account:${field}`,
        external_id: wabaId || null,
        idempotency_key: `meta:account:${wabaId}:${field}:${bodyHash}:${orgId ?? "no-org"}`,
        raw_payload: { waba_id: wabaId, time: entry?.time ?? null, field, value },
        raw_headers: { waba_id: wabaId, ...rawHeaders },
        http_method: "POST",
        request_path: "/meta-whatsapp-webhook",
        received_at: new Date().toISOString(),
        process_status: orgId ? "processed" : "skipped",
        process_error: orgId ? null : "no_integration_for_waba",
        signature_valid: signatureValid,
        signature_algo: "sha256",
        aggregate_type: "whatsapp_account",
        handler_key: "meta-whatsapp-webhook",
        parser_function: "meta-whatsapp-webhook",
        parser_version: 1,
      });
      if (isDuplicateAuditError(error)) continue;
      if (error) console.error("[meta-wa-webhook] account_event_insert_error", { error, wabaId, field });
      if (orgId && field === "account_update") {
        await applyAccountState(supabase, integrations.filter((r: any) => r.organization_id === orgId), value);
      }
      if (orgId && field === "message_template_status_update") {
        await applyTemplateStatus(supabase, integrations.filter((r: any) => r.organization_id === orgId), value, entry?.time);
      }
      if (orgId && (summary.critical || summary.good_news)) {
        await notifyOrgSystemAdmins(supabase, orgId, { type: "whatsapp_account_alert", title: summary.title, body: summary.body });
      }
    } catch (e) {
      console.error("[meta-wa-webhook] account_event_exception", { wabaId, field, err: (e as Error).message });
    }
  }
}

// ============================================================
// Estado de envio na integração (config_values):
//   send_block       bloqueio visto no próprio envio; sai no primeiro "sent" posterior.
//   meta_restriction restrição informada pela Meta (data só como referência na tela).
// As gravações são condicionais (send_block vazio / preenchido): com vários status ao mesmo
// tempo, só um marca ou libera e só ele avisa.
// ============================================================

const RESTRICTION_NOTICE_WINDOW_MS = 24 * 3600 * 1000;

async function trackSendBlock(supabase: any, endpoint: any, st: any): Promise<void> {
  if (!endpoint?.organization_integration_id) return;
  if (!isLockFailure(st) && st?.status !== "sent") return;
  const { data: oi } = await supabase.from("organization_integrations")
    .select("id, organization_id, config_values")
    .eq("id", endpoint.organization_integration_id).maybeSingle();
  if (!oi) return;
  const cv = (oi.config_values ?? {}) as Record<string, any>;
  const transition = sendBlockTransition(st, cv.send_block ?? null);
  if (!transition) return;
  const phone = cv.display_phone_number ?? cv.phone_e164 ?? "";
  const who = phone ? `Número ${phone}: ` : "";

  if (transition === "block") {
    const block = sendBlockFromStatus(st);
    const { data: marked } = await supabase.from("organization_integrations")
      .update({ config_values: { ...cv, send_block: block } })
      .eq("id", oi.id).is("config_values->send_block", null).select("id");
    if (!marked?.length) return;
    console.warn("[meta-wa-webhook] send_block_on", { oi: oi.id, code: block.error_code });
    // Se o aviso de restrição da Meta acabou de chegar, ele já avisou.
    const restrictionAt = Date.parse(cv.meta_restriction?.received_at ?? "");
    if (Number.isFinite(restrictionAt) && Date.now() - restrictionAt < RESTRICTION_NOTICE_WINDOW_MS) return;
    await notifyOrgSystemAdmins(supabase, oi.organization_id, {
      type: "whatsapp_account_alert",
      title: "WhatsApp: a Meta bloqueou o envio",
      body: `${who}as mensagens estão sendo recusadas pela Meta${block.error_title ? ` (${block.error_title})` : ""}. O motivo e o pedido de revisão ficam no Business Support Home da Meta.`,
    });
    return;
  }

  const { send_block: block, meta_restriction: _restriction, ...rest } = cv;
  const unblockedAt = new Date().toISOString();
  const { data: cleared } = await supabase.from("organization_integrations")
    .update({ config_values: { ...rest, send_unblocked_at: unblockedAt, block_recovery: recoveryFor(block, unblockedAt) } })
    .eq("id", oi.id).not("config_values->send_block", "is", null).select("id");
  if (!cleared?.length) return;
  console.log("[meta-wa-webhook] send_block_off", { oi: oi.id });
  await notifyOrgSystemAdmins(supabase, oi.organization_id, {
    type: "whatsapp_account_alert",
    title: "WhatsApp: envio liberado de novo",
    body: `${who}a Meta voltou a aceitar as mensagens.`,
  });
}

async function applyAccountState(supabase: any, integrations: any[], value: any): Promise<void> {
  const state = accountStateFromUpdate(value);
  if (!state) return;
  for (const row of integrations) {
    const { data: fresh } = await supabase.from("organization_integrations")
      .select("config_values").eq("id", row.id).maybeSingle();
    const cv = (fresh?.config_values ?? {}) as Record<string, any>;
    let next: Record<string, any>;
    if (state.kind === "restriction") {
      next = { ...cv, meta_restriction: state.restriction };
    } else {
      const { send_block: block, meta_restriction: _r, ...rest } = cv;
      const unblockedAt = new Date().toISOString();
      next = { ...rest, send_unblocked_at: unblockedAt, ...(block?.since ? { block_recovery: recoveryFor(block, unblockedAt) } : {}) };
    }
    const { error } = await supabase.from("organization_integrations").update({ config_values: next }).eq("id", row.id);
    if (error) console.error("[meta-wa-webhook] account_state_update_failed", { oi: row.id, err: error.message });
  }
}

/**
 * Aprovação, rejeição, pausa etc. de template: grava no whatsapp_templates na hora, sem esperar
 * a sincronização manual. Só sobrescreve se o que está gravado não é mais novo que o evento
 * (a Meta pode reenviar um evento antigo depois de uma sincronização).
 */
async function applyTemplateStatus(supabase: any, integrations: any[], value: any, entryTime: unknown): Promise<void> {
  const update = templateStatusPatch(value);
  if (!update || integrations.length === 0) return;
  const seconds = Number(entryTime);
  const eventAt = new Date(Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : Date.now()).toISOString();
  let query = supabase.from("whatsapp_templates")
    .update({ ...update.patch, last_synced_at: eventAt, updated_at: new Date().toISOString() })
    .eq("provider", "meta_cloud_api")
    .in("organization_integration_id", integrations.map((r: any) => r.id))
    .eq("meta_template_name", update.name)
    .or(`last_synced_at.is.null,last_synced_at.lte.${eventAt}`);
  if (update.language) query = query.eq("language", update.language);
  const { data, error } = await query.select("id");
  if (error) {
    console.error("[meta-wa-webhook] template_status_update_failed", { name: update.name, err: error.message });
    return;
  }
  console.log("[meta-wa-webhook] template_status", { name: update.name, event: value?.event ?? null, rows: data?.length ?? 0 });
}

/** Recuperação das conversas sem resposta no período do bloqueio (rotina wa-block-recovery). */
function recoveryFor(block: { since?: string } | undefined, unblockedAt: string) {
  return { status: "pending", block_since: block?.since ?? unblockedAt, unblocked_at: unblockedAt };
}
