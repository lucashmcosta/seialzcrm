// Webhook SuvSign Signing Engine V2 → Seialz.
// Função SEPARADA do suvsign-webhook (V1), que permanece intacto.
// Pública (verify_jwt=false) porque a SuvSign não tem JWT do Seialz; a autenticidade
// é provada por HMAC com o secret V2 da organização dona da operação.
// Organização resolvida SOMENTE por data.operation_id → signature_requests (nunca pelo payload).
import { createClient } from "jsr:@supabase/supabase-js@2";
import { hmacHex, loadV2Credentials, mapOperationStatus, suvsignFetch, timingSafeEqualHex } from "../_shared/suvsign-v2.ts";
import { dispatchWhatsAppSend } from "../_shared/dispatch-whatsapp-send.ts";
import { thankAfterSigned } from "../_shared/agent-signed-message.ts";
import { salesHandoffEnabled } from "../_shared/intelligence/inbound-agent.ts";

// deno-lint-ignore no-explicit-any
type Any = any;
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  const raw = await req.text();
  if (raw.length > 1_000_000) return json({ error: "payload_too_large" }, 413);
  let payload: Any;
  try { payload = JSON.parse(raw); } catch { return json({ error: "invalid_json" }, 400); }
  // Webhook é por conta na SuvSign: eventos V1 também chegam aqui. 200 evita retry; nada é gravado.
  if (payload?.engine !== "v2") return json({ ok: true, skipped: "not_v2" }, 200);

  const event = String(req.headers.get("x-suvsign-event") ?? payload.event ?? "");
  const delivery = req.headers.get("x-suvsign-delivery") ?? "";
  const opId = String(payload?.data?.operation_id ?? "");
  if (!opId || opId.length > 100) return json({ error: "operation_id_required" }, 400);

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: r } = await admin.from("signature_requests").select("*").eq("provider_operation_id", opId).maybeSingle();
  // Não revela existência: 404 genérico.
  if (!r) return json({ error: "not_found" }, 404);

  const creds = await loadV2Credentials(admin, r.organization_id);
  if (!creds?.webhookSecret) return json({ error: "not_configured" }, 401);
  const ts = req.headers.get("x-suvsign-timestamp");
  const sigNew = (req.headers.get("x-suvsign-signature") ?? "").toLowerCase();
  const sigLegacy = (req.headers.get("x-webhook-signature") ?? "").toLowerCase();
  let valid = false;
  if (ts && sigNew) {
    const age = Math.abs(Date.now() - Date.parse(ts));
    valid = Number.isFinite(age) && age < 15 * 60_000 && timingSafeEqualHex(await hmacHex(creds.webhookSecret, `${ts}.${raw}`), sigNew);
  }
  if (!valid && sigLegacy) valid = timingSafeEqualHex(await hmacHex(creds.webhookSecret, raw), sigLegacy);
  if (!valid) return json({ error: "invalid_signature" }, 401);

  const logical = `suvsign_v2:${opId}:${event}:${payload?.data?.signatory?.id ?? payload?.data?.document_id ?? ""}`;
  const { data: seen } = await admin.from("activities").select("id").eq("organization_id", r.organization_id).eq("source_external_id", logical).maybeSingle();

  // Status autoritativo: GET da operação (idempotente).
  const g = await suvsignFetch(creds, "api-v2", `/signing-operations/${encodeURIComponent(opId)}`, { method: "GET" });
  if (g.ok) await sync(admin, r, g.body);

  if (event === "document.completed") {
    const res = await storePdf(admin, r, payload);
    if (!res.ok) return json({ error: res.error }, 500); // retry da SuvSign mantém o mesmo delivery
    // Paridade Nammux: mesmo chokepoint da V1 (trigger fn_emit_nammux_contact_contract_v1 no insert
    // + replay idempotente por idempotency_key). Reforço explícito cobre o caminho "documento já existia".
    const docRef = String(payload?.data?.document_id ?? payload?.document?.id ?? "");
    if (docRef) {
      const { data: d } = await admin.from("documents").select("id").eq("organization_id", r.organization_id)
        .eq("external_source", "suvsign_v2").eq("external_ref", docRef).is("deleted_at", null).maybeSingle();
      if (d?.id) {
        const { error: e } = await admin.rpc("fn_enqueue_nammux_contact_contract_replays_v1", { _document_id: d.id, _replay_reason: "document_added_after_win" });
        if (e) return json({ error: "nammux_enqueue_failed" }, 500);
      }
    }
  }

  const { data: fresh } = await admin.from("signature_requests").select("status, completed_at").eq("id", r.id).maybeSingle();
  if (fresh?.status === "completed") {
    // Agradecimento configurado no agente, para contrato do agente ou da equipe. Sai antes da
    // passagem para a equipe, ainda como mensagem do agente.
    await sendSignedThanks(admin, r, fresh.completed_at);
    // Contrato que o agente de IA enviou: assinado → oportunidade ganha e conversa para a equipe.
    // O enviado por uma pessoa segue como antes (quem move é ela). Idempotente: só oportunidade aberta.
    if (r.created_via === "ai_agent") await winAfterAgentContract(admin, r);
  }

  if (!seen) {
    const title = event === "document.sent" ? "Contrato enviado (SuvSign)"
      : event === "signatory.signed" ? `Contrato assinado por ${payload?.data?.signatory?.name ?? "signatário"}`
      : event === "document.completed" ? "Contrato concluído — PDF salvo" : `Evento SuvSign: ${event}`;
    await admin.from("activities").insert({
      organization_id: r.organization_id, opportunity_id: r.opportunity_id, contact_id: r.contact_id,
      activity_type: "system", title, body: r.template_name ?? null, source_external_id: logical,
    });
  }
  return json({ ok: true, duplicate: !!seen, delivery });
});

async function sync(admin: Any, r: Any, op: Any) {
  const status = mapOperationStatus(op?.status);
  const patch: Record<string, unknown> = {};
  if (status && status !== "draft") patch.status = status;
  if (status && status !== "draft" && !r.sent_at) patch.sent_at = op.sent_at ?? new Date().toISOString();
  if (status === "completed" && !r.completed_at) patch.completed_at = op.completed_at ?? new Date().toISOString();
  if (status === "cancelled" && !r.cancelled_at) patch.cancelled_at = op.cancelled_at ?? new Date().toISOString();
  if (Array.isArray(op?.documents)) {
    patch.provider_documents = op.documents.map((d: Any) => ({
      document_id: d.id, provider_document_id: d.document_id ?? null, ref: d.ref ?? null, title: d.title ?? null,
      status: d.render_status ?? null, content_sha256: d.content_sha256 ?? null, final_sha256: d.final_sha256 ?? null,
      verification_code: d.verification_code ?? null,
    }));
  }
  if (Object.keys(patch).length) await admin.from("signature_requests").update(patch).eq("id", r.id);
  for (const p of (Array.isArray(op?.participants) ? op.participants : [])) {
    if (!p?.ref) continue;
    await admin.from("signature_request_participants").update({
      provider_participant_id: p.id ?? null, status: p.status ?? "invited", opened_at: p.opened_at ?? null, signed_at: p.signed_at ?? null,
    }).eq("request_id", r.id).eq("ref", p.ref);
  }
}

async function storePdf(admin: Any, r: Any, payload: Any): Promise<{ ok: boolean; error?: string }> {
  const docId = String(payload?.data?.document_id ?? payload?.document?.id ?? "");
  const fileUrl = payload?.data?.signed_file_url ?? payload?.document?.signed_file_url;
  if (!docId || !fileUrl || !r.contact_id) return { ok: true };
  const { data: exists } = await admin.from("documents").select("id").eq("organization_id", r.organization_id)
    .eq("external_source", "suvsign_v2").eq("external_ref", docId).maybeSingle();
  if (exists) return { ok: true };
  let u: URL;
  try { u = new URL(fileUrl); } catch { return { ok: false, error: "invalid_file_url" }; }
  if (u.protocol !== "https:") return { ok: false, error: "invalid_file_url" };
  const res = await fetch(u.toString());
  if (!res.ok) return { ok: false, error: "pdf_download_failed" };
  const buf = new Uint8Array(await res.arrayBuffer());
  const title = String(payload?.data?.title ?? r.template_name ?? "Contrato").replace(/[^\p{L}\p{N} _.-]/gu, "").slice(0, 120) || "Contrato";
  const path = `${r.contact_id}/suvsign_v2_${docId}.pdf`;
  const up = await admin.storage.from("attachments").upload(path, buf, { contentType: "application/pdf", upsert: true });
  if (up.error) return { ok: false, error: "upload_failed" };
  // Tipo de documento vinculado ao modelo (Configurações → SuvSign V2). Sem vínculo → como antes.
  let entityType = "contact", entityId = r.contact_id, documentTypeId: string | null = null;
  const pd = (Array.isArray(r.provider_documents) ? r.provider_documents : []).find((d: Any) => String(d?.document_id) === docId);
  const snapDocs = Array.isArray(r.snapshot?.documents) ? r.snapshot.documents : [];
  const templateId = snapDocs.find((d: Any) => pd?.ref && d?.ref === pd.ref)?.template_id ?? (snapDocs.length === 1 ? snapDocs[0]?.template_id : null);
  if (templateId) {
    const { data: m } = await admin.from("suvsign_v2_template_document_types")
      .select("document_type_id, document_types(owner_type)").eq("organization_id", r.organization_id)
      .eq("template_id", String(templateId)).maybeSingle();
    if (m?.document_type_id) {
      documentTypeId = m.document_type_id;
      if (m.document_types?.owner_type === "opportunity" && r.opportunity_id) { entityType = "opportunity"; entityId = r.opportunity_id; }
    }
  }
  const { error } = await admin.from("documents").insert({
    organization_id: r.organization_id, entity_type: entityType, entity_id: entityId, document_type_id: documentTypeId,
    file_name: `${title} - Assinado.pdf`, storage_path: path, bucket: "attachments", mime_type: "application/pdf",
    size_bytes: buf.byteLength, external_source: "suvsign_v2", external_ref: docId,
  });
  if (error && error.code !== "23505") return { ok: false, error: "document_insert_failed" };
  return { ok: true };
}

/**
 * Passa a conversa para o agente de atendimento da org com a opção sales_handoff ligada e manda a
 * primeira mensagem dele (pede os documentos). Sem esse agente, devolve false e segue como antes.
 */
async function handOffToSupportAgent(admin: Any, r: Any, threadId: string): Promise<boolean> {
  const { data: agents } = await admin.from("ai_agents").select("id, name, tool_settings")
    .eq("organization_id", r.organization_id).eq("agent_type", "support").eq("is_enabled", true)
    .order("created_at", { ascending: false });
  const support = (agents ?? []).find((a: Any) => salesHandoffEnabled(a.tool_settings));
  if (!support) return false;
  const { error } = await admin.from("message_threads").update({
    ai_agent_id: support.id, ai_agent_released_at: null, ai_agent_release_reason: null,
    needs_human_attention: false, ai_followup_count: 0, ai_followup_last_at: null,
    last_routing_decision: { action: "agent_to_agent", reason: "contract_signed", decided_at: new Date().toISOString(), agent_name: support.name },
  }).eq("id", threadId);
  if (error) {
    console.warn("[suvsign-v2-webhook] passagem para o agente de atendimento falhou", error.message);
    return false;
  }
  await admin.from("messages").insert({
    organization_id: r.organization_id, thread_id: threadId, direction: "internal", is_internal_note: true,
    sender_type: "system", sender_agent_id: support.id, sender_name: support.name, sent_at: new Date().toISOString(),
    content: `Contrato assinado e oportunidade em Ganho. A conversa passou para o agente de atendimento (${support.name}), que pede os documentos e devolve para a equipe quando chegarem.`,
  });
  const url = Deno.env.get("SUPABASE_URL")!;
  const res = await fetch(`${url}/functions/v1/ai-agent-respond`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}` },
    body: JSON.stringify({ agentId: support.id, contactId: r.contact_id, threadId, message: "", followUp: { attempt: 0, total: 0, kind: "documents_kickoff" } }),
  }).catch((e) => { console.warn("[suvsign-v2-webhook] primeira mensagem do atendimento falhou", (e as Error).message); return null; });
  if (res && !res.ok) console.warn("[suvsign-v2-webhook] primeira mensagem do atendimento recusada", res.status);
  return true;
}

/** O agente pediu para seguir com a conversa depois da assinatura até o ganho? */
async function keepsAgentUntilWon(admin: Any, agentId: string | null): Promise<boolean> {
  if (!agentId) return false;
  const { data } = await admin.from("ai_agents").select("tool_settings").eq("id", agentId).maybeSingle();
  return data?.tool_settings?.send_contract?.after_signed === "keep_agent_until_won";
}

/** Assinatura antiga que recebe evento atrasado não ganha agradecimento. */
const SIGNED_THANKS_MAX_AGE_MS = 6 * 3600 * 1000;

/**
 * Mensagem de agradecimento (tool_settings.send_contract.signed_message), uma vez por contrato.
 * Vale para contrato do agente e da equipe: usa o agente da conversa mais recente do contato
 * ou, se ela não tem agente, o agente SDR da organização (o mesmo que o cartão de configuração edita).
 */
async function sendSignedThanks(admin: Any, r: Any, completedAt: string | null) {
  if (!r.contact_id) return;
  const done = completedAt ? Date.parse(completedAt) : NaN;
  if (Number.isFinite(done) && Date.now() - done > SIGNED_THANKS_MAX_AGE_MS) return;
  const { data: thread } = await admin.from("message_threads").select("id, ai_agent_id")
    .eq("organization_id", r.organization_id).eq("contact_id", r.contact_id)
    .order("last_message_at", { ascending: false, nullsFirst: false }).limit(1).maybeSingle();
  if (!thread?.id) return;
  const agentQuery = admin.from("ai_agents").select("id, name, tool_settings").eq("organization_id", r.organization_id);
  const { data: agent } = thread.ai_agent_id
    ? await agentQuery.eq("id", thread.ai_agent_id).maybeSingle()
    : await agentQuery.eq("agent_type", "sdr").order("is_enabled", { ascending: false })
      .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (!agent?.id) return;
  const key = `suvsign_v2:${r.id}:signed_thanks`;
  const result = await thankAfterSigned({
    toolSettings: agent?.tool_settings,
    claim: async () => {
      // Índice único (organization_id, source_external_id): o segundo evento da mesma assinatura não passa.
      const { error } = await admin.from("activities").insert({
        organization_id: r.organization_id, opportunity_id: r.opportunity_id, contact_id: r.contact_id,
        activity_type: "system", title: "Agradecimento pela assinatura enviado", source_external_id: key,
      });
      if (error && error.code !== "23505") throw new Error(`trava do agradecimento: ${error.message}`);
      return !error;
    },
    contactName: async () => {
      const { data } = await admin.from("contacts").select("full_name")
        .eq("id", r.contact_id).eq("organization_id", r.organization_id).maybeSingle();
      return data?.full_name;
    },
    lastInboundAt: async () => {
      const { data } = await admin.from("messages").select("sent_at")
        .eq("thread_id", thread.id).eq("direction", "inbound").is("deleted_at", null)
        .order("sent_at", { ascending: false }).limit(1).maybeSingle();
      return data?.sent_at ?? null;
    },
    send: async (message) => {
      const res = await dispatchWhatsAppSend({
        organizationId: r.organization_id, contactId: r.contact_id, threadId: thread.id,
        message, isAgentMessage: true, agentId: agent.id, senderName: agent.name,
      }, { supabase: admin });
      const ok = !res.error && res.data?.success === true;
      return ok ? { ok } : { ok, error: String(res.error?.message ?? "envio recusado").slice(0, 300) };
    },
    notSent: async (why) => {
      await admin.from("activities").update({ title: "Agradecimento pela assinatura não enviado", body: why })
        .eq("organization_id", r.organization_id).eq("source_external_id", key);
      await admin.from("messages").insert({
        organization_id: r.organization_id, thread_id: thread.id, direction: "internal", is_internal_note: true,
        sender_type: "system", sender_agent_id: agent.id, sent_at: new Date().toISOString(),
        content: `O agradecimento pela assinatura não foi enviado (${why}). Se fizer sentido, mande pela conversa.`,
      });
    },
  });
  if (result === "failed" || result === "outside_window") console.warn("[suvsign-v2-webhook] agradecimento não enviado", { request: r.id, result });
}

/** Dia de hoje em Brasília (AAAA-MM-DD). */
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });

async function winAfterAgentContract(admin: Any, r: Any) {
  if (!r.opportunity_id) return;
  const { data: opp } = await admin.from("opportunities").select("status, deleted_at")
    .eq("id", r.opportunity_id).eq("organization_id", r.organization_id).maybeSingle();
  if (!opp || opp.deleted_at || opp.status !== "open") return;
  const { data: stage } = await admin.from("pipeline_stages").select("id")
    .eq("organization_id", r.organization_id).eq("type", "won").order("order_index", { ascending: true }).limit(1).maybeSingle();
  let won = false;
  let reason = "";
  if (stage) {
    // Mesmas regras de fechamento da tela (política da org); sem override.
    const { data, error } = await admin.rpc("transition_opportunity_stage_v1", {
      _organization_id: r.organization_id, _opportunity_id: r.opportunity_id, _target_stage_id: stage.id,
      _close_date: today(), _override: false, _override_reason: "", _source: "ai_agent_contract_signed",
    });
    won = !error && data?.ok === true;
    if (!won) reason = String(error?.message ?? data?.error ?? "regra de fechamento");
  } else reason = "a org não tem etapa de ganho";
  if (!won) console.warn("[suvsign-v2-webhook] ganho automático não aplicado", { opp: r.opportunity_id, reason });

  // A conversa do agente com a cliente passa para a equipe, com o próximo passo.
  const { data: thread } = await admin.from("message_threads").select("id, ai_agent_id")
    .eq("organization_id", r.organization_id).eq("contact_id", r.contact_id).not("ai_agent_id", "is", null)
    .order("last_message_at", { ascending: false, nullsFirst: false }).limit(1).maybeSingle();
  // Agente de atendimento com a opção "assume as clientes do comercial": com o ganho aplicado, a
  // conversa passa para ele (em vez de ir para a equipe), que pede os documentos e devolve quando chegarem.
  if (thread?.id && won && await handOffToSupportAgent(admin, r, thread.id)) return;
  // Opção do agente (tool_settings.send_contract.after_signed = "keep_agent_until_won"): se o ganho
  // ainda não foi aplicado (ex.: faltam documentos da regra de fechamento), a conversa fica com o
  // agente, que segue pedindo os documentos e passa para a equipe quando chegarem.
  if (thread?.id && !won && await keepsAgentUntilWon(admin, thread.ai_agent_id)) {
    const { error } = await admin.from("messages").insert({
      organization_id: r.organization_id, thread_id: thread.id, direction: "internal", is_internal_note: true,
      sender_type: "system", sender_agent_id: thread.ai_agent_id,
      content: `Contrato assinado pela cliente. Ainda não foi para Ganho (${reason}). O agente segue pedindo os documentos e passa para a equipe quando chegarem.`,
      sent_at: new Date().toISOString(),
    });
    if (error) console.warn("[suvsign-v2-webhook] nota do contrato assinado falhou", error.message);
    return;
  }
  if (thread?.id) {
    const summary = won
      ? "Contrato assinado pela cliente. A oportunidade foi marcada como Ganho. Próximo passo: seguir com os documentos e o pedido."
      : `Contrato assinado pela cliente, mas a oportunidade não foi para Ganho automaticamente (${reason}). Confira e mova manualmente.`;
    const { error } = await admin.rpc("fn_agent_release_thread", { _thread: thread.id, _reason: "contract_signed", _summary: summary });
    if (error) console.warn("[suvsign-v2-webhook] passagem para a equipe falhou", error.message);
  }
}
