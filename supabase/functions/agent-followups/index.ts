// Rotina dos agentes de IA (a cada 10 min):
// 1. Retomada: quem parou de responder enquanto a conversa está com o agente recebe uma
//    retomada curta escrita pelo próprio agente (ai-agent-respond com followUp).
// 2. Mensagens que o agente agendou (scheduled_messages, created_by = 'agent').
// 3. Conversa quente parada: o cliente recebeu o resultado de um widget (ex.: o cálculo), não
//    respondeu a nenhuma retomada e passaram 2 h da última. Vai para a equipe (rodízio).
// 4. Funil pelo agente (classify_lead): os follow-ups acabaram e a lead não respondeu por N horas.
//    A oportunidade é perdida com o detalhe configurado para a etapa. Não manda mensagem.
// 5. Cobrança de documentos (agente de atendimento com "Conferir documentos" e lembretes configurados):
//    lembrete do agente na janela, modelos aprovados fora dela e, no fim, a conversa para a equipe.
// Tudo só dentro da janela de 24 h do WhatsApp e em conversas que continuam com o agente.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";
import { verifyServiceRoleAuth } from "../_shared/auth.ts";
import { dispatchWhatsAppSend } from "../_shared/dispatch-whatsapp-send.ts";
import { checkProactiveContact, DO_NOT_CONTACT_REASON } from "../_shared/contact-consent.ts";
import { SILENT_HANDOFF_AFTER_MS, shouldHandOffSilent } from "../_shared/intelligence/agent-gate.ts";
import { missingForCase, parseReadDocumentsSettings, READ_DOCUMENTS_TOOL } from "../_shared/documentos/agente.ts";
import { supabaseDocsAgentDeps } from "../_shared/documentos/agente-supabase.ts";
import {
  decideReminder, markDone, parseReminders, reminderAnchor, type ReminderState, templateValues,
} from "../_shared/documentos/lembretes.ts";
import {
  applyFunnelAction, CLASSIFY_LEAD_TOOL, decideLoss, loadFunnelDeps, parseFunnelSettings, silenceLossDetail,
} from "../_shared/intelligence/funnel-tool.ts";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

serve(async (req) => {
  const auth = await verifyServiceRoleAuth(req);
  if (!auth.ok) return json({ error: "unauthorized", reason: auth.error }, 401);

  const url = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(url, serviceKey);
  // Repassa a mesma credencial interna que chamou esta rotina (o JWT de service_role do agendador):
  // a variável SUPABASE_SERVICE_ROLE_KEY pode estar no formato novo, que o agente não reconhece.
  const forwardAuth = req.headers.get("authorization") ?? `Bearer ${serviceKey}`;
  const result = { followups: 0, followup_errors: 0, scheduled_sent: 0, scheduled_skipped: 0, silent_handoffs: 0, silence_losses: 0, doc_reminders: 0, doc_reminder_errors: 0 };

  // 1. Retomadas
  const { data: due, error: claimError } = await supabase.rpc("fn_agent_followup_claim", { _limit: 20 });
  if (claimError) console.error("[agent-followups] claim", claimError.message);
  for (const row of (due ?? []) as Array<{ thread_id: string; contact_id: string; agent_id: string; attempt: number; total: number }>) {
    try {
      const res = await fetch(`${url}/functions/v1/ai-agent-respond`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: forwardAuth },
        body: JSON.stringify({
          agentId: row.agent_id, contactId: row.contact_id, threadId: row.thread_id,
          message: "", followUp: { attempt: row.attempt, total: row.total },
        }),
      });
      if (!res.ok) throw new Error(`http_${res.status}`);
      result.followups++;
    } catch (e) {
      result.followup_errors++;
      console.error("[agent-followups] retomada falhou", row.thread_id, (e as Error).message);
    }
  }

  // 2. Mensagens agendadas pelo agente (só as do último dia; as antigas ficam como estão)
  const { data: scheduled } = await supabase.from("scheduled_messages")
    .select("id, organization_id, contact_id, thread_id, content, ai_agent_id")
    .eq("status", "pending").eq("created_by", "agent")
    .lte("scheduled_at", new Date().toISOString())
    .gte("scheduled_at", new Date(Date.now() - 24 * 3600 * 1000).toISOString())
    .limit(50);
  for (const msg of scheduled ?? []) {
    // Mensagem agendada é contato proativo: não vai para quem pediu para não ser contatado.
    const consent = await checkProactiveContact(supabase, msg.organization_id, msg.contact_id);
    if (consent === "unknown") { result.scheduled_skipped++; continue; } // tenta na próxima execução
    if (consent === "blocked") {
      await supabase.from("scheduled_messages")
        .update({ status: "cancelled", error_message: DO_NOT_CONTACT_REASON })
        .eq("id", msg.id);
      result.scheduled_skipped++;
      continue;
    }
    // Contato numa régua ativa: quem conduz é a régua, o agente não manda o agendado.
    const { count: inCadence, error: cadenceError } = await supabase.from("cadence_enrollments")
      .select("id", { count: "exact", head: true })
      .eq("contact_id", msg.contact_id).eq("status", "active");
    if (cadenceError) { result.scheduled_skipped++; continue; } // na dúvida, tenta na próxima execução
    if ((inCadence ?? 0) > 0) {
      await supabase.from("scheduled_messages")
        .update({ status: "cancelled", error_message: "contato numa régua ativa" })
        .eq("id", msg.id);
      result.scheduled_skipped++;
      continue;
    }
    const { data: thread } = await supabase.from("message_threads")
      .select("ai_agent_id, ai_agent_released_at, assigned_user_id, ai_agents:ai_agent_id(name, is_enabled)")
      .eq("id", msg.thread_id).maybeSingle();
    const { data: lastIn } = await supabase.from("messages").select("sent_at")
      .eq("thread_id", msg.thread_id).eq("direction", "inbound").is("deleted_at", null)
      .order("sent_at", { ascending: false }).limit(1).maybeSingle();
    const agent = (thread as { ai_agents?: { name: string; is_enabled: boolean } } | null)?.ai_agents;
    const withAgent = thread?.ai_agent_id && !thread.ai_agent_released_at && !thread.assigned_user_id && agent?.is_enabled;
    const inWindow = lastIn?.sent_at && Date.now() - new Date(lastIn.sent_at).getTime() < 23 * 3600 * 1000;
    if (!withAgent || !inWindow) {
      await supabase.from("scheduled_messages")
        .update({ status: "cancelled", error_message: !withAgent ? "conversa não está mais com o agente" : "fora da janela de 24 h" })
        .eq("id", msg.id);
      result.scheduled_skipped++;
      continue;
    }
    const { error } = await dispatchWhatsAppSend({
      organizationId: msg.organization_id, contactId: msg.contact_id, threadId: msg.thread_id,
      message: msg.content, isAgentMessage: true, agentId: thread!.ai_agent_id!, senderName: agent?.name,
    });
    await supabase.from("scheduled_messages")
      .update(error ? { status: "failed", error_message: error.message } : { status: "sent", sent_at: new Date().toISOString() })
      .eq("id", msg.id);
    if (!error) result.scheduled_sent++;
  }

  // 3. Conversa quente parada vai para a equipe
  const { data: silent } = await supabase.from("message_threads")
    .select("id, ai_followup_count, ai_followup_last_at, ai_agents:ai_agent_id!inner(is_enabled, followup_enabled, followup_delays_minutes)")
    .not("ai_agent_id", "is", null).is("ai_agent_released_at", null).is("assigned_user_id", null)
    .gte("ai_followup_count", 1)
    .lte("ai_followup_last_at", new Date(Date.now() - SILENT_HANDOFF_AFTER_MS).toISOString())
    .gte("ai_followup_last_at", new Date(Date.now() - 48 * 3600 * 1000).toISOString())
    .limit(50);
  for (const t of (silent ?? []) as any[]) {
    const agent = t.ai_agents as { is_enabled: boolean; followup_enabled: boolean; followup_delays_minutes: number[] | null } | null;
    if (!agent?.is_enabled || !agent.followup_enabled) continue;
    const { data: lastIn } = await supabase.from("messages").select("sent_at")
      .eq("thread_id", t.id).eq("direction", "inbound").is("deleted_at", null)
      .order("sent_at", { ascending: false }).limit(1).maybeSingle();
    const { count: widgetResults } = await supabase.from("messages").select("id", { count: "exact", head: true })
      .eq("thread_id", t.id).eq("is_internal_note", true).not("metadata->agent_widget_result", "is", null);
    const go = shouldHandOffSilent({
      hasWidgetResult: (widgetResults ?? 0) > 0,
      followupCount: t.ai_followup_count ?? 0,
      followupTotal: agent.followup_delays_minutes?.length ?? 0,
      lastFollowupAt: t.ai_followup_last_at,
      lastInboundAt: lastIn?.sent_at ?? null,
    });
    if (!go) continue;
    const { error } = await supabase.rpc("fn_agent_release_thread", {
      _thread: t.id, _reason: "silent_after_widget_result",
      _summary: "O cliente recebeu o resultado (ex.: o cálculo) e não respondeu às retomadas do agente. Vale uma pessoa da equipe tentar.",
    });
    if (error) console.error("[agent-followups] não passou a conversa parada", t.id, error.message);
    else result.silent_handoffs++;
  }

  // 4. Funil pelo agente: perda por silêncio
  try {
    result.silence_losses = await silenceLosses(supabase);
  } catch (e) {
    console.error("[agent-followups] perda por silêncio", (e as Error).message);
  }

  // 5. Cobrança de documentos
  try {
    const docs = await documentReminders(supabase, url, forwardAuth);
    result.doc_reminders = docs.done;
    result.doc_reminder_errors = docs.errors;
  } catch (e) {
    console.error("[agent-followups] cobrança de documentos", (e as Error).message);
  }

  console.log("[agent-followups]", result);
  return json({ ok: true, ...result });
});

/** Perde as oportunidades das conversas do agente em silêncio depois do último follow-up. */
// deno-lint-ignore no-explicit-any
async function silenceLosses(supabase: any): Promise<number> {
  const { data: agents } = await supabase.from("ai_agents")
    .select("id, organization_id, enabled_tools, tool_settings, followup_enabled, followup_delays_minutes")
    .eq("is_enabled", true).eq("followup_enabled", true).contains("enabled_tools", [CLASSIFY_LEAD_TOOL]);
  let done = 0;
  for (const agent of (agents ?? []) as any[]) {
    const raw = agent.tool_settings?.[CLASSIFY_LEAD_TOOL];
    const settings = parseFunnelSettings(raw);
    const total = agent.followup_delays_minutes?.length ?? 0;
    if (!settings?.silence_rules.length || total < 1) continue;
    const now = Date.now();
    const cutoff = new Date(now - settings.silence_after_hours * 3600_000).toISOString();
    const { data: threads } = await supabase.from("message_threads")
      .select("id, contact_id, ai_followup_count, ai_followup_last_at")
      .eq("ai_agent_id", agent.id).eq("organization_id", agent.organization_id)
      .is("ai_agent_released_at", null).is("assigned_user_id", null).not("status", "in", "(resolved,closed)")
      .not("needs_human_attention", "is", true).gte("ai_followup_count", total)
      .lte("ai_followup_last_at", cutoff)
      // Só o que ficou em silêncio nos últimos 7 dias além do prazo: o resto é a arrumação única.
      .gte("ai_followup_last_at", new Date(now - (settings.silence_after_hours + 7 * 24) * 3600_000).toISOString())
      .order("ai_followup_last_at", { ascending: true }).limit(50);
    for (const t of (threads ?? []) as any[]) {
      const { data: lastIn } = await supabase.from("messages").select("sent_at")
        .eq("thread_id", t.id).eq("direction", "inbound").is("deleted_at", null)
        .order("sent_at", { ascending: false }).limit(1).maybeSingle();
      const deps = await loadFunnelDeps({
        supabase, organizationId: agent.organization_id, contactId: t.contact_id, threadId: t.id,
        agentId: agent.id, isTestMode: false, rawSettings: raw,
      });
      const opp = await deps.openOpportunity();
      const detailId = silenceLossDetail({
        settings, stageId: opp?.pipeline_stage_id ?? null, followupCount: t.ai_followup_count ?? 0, followupTotal: total,
        lastFollowupAt: t.ai_followup_last_at, lastInboundAt: lastIn?.sent_at ?? null, now,
      });
      if (!detailId) continue;
      const action = decideLoss(opp, deps.stages, detailId, settings.silence_rules.map((r) => r.detail_id));
      const detail = deps.lossDetails.find((d) => d.id === detailId);
      const r = await applyFunnelAction(deps, settings.mode, opp, action, {
        origin: "rule_silence", label: detail?.name ?? "Parou de responder", detailName: detail?.name ?? null,
        reason: `sem resposta ${settings.silence_after_hours} h depois do último follow-up.`,
        description: detail?.requires_description ? `Sem resposta ${settings.silence_after_hours} h depois do último follow-up.` : null,
      });
      if (r.applied) done++;
    }
  }
  return done;
}

/** No máximo tantas ações de cobrança por execução (a rotina roda a cada 10 min). */
const DOC_REMINDERS_PER_RUN = 40;
const DEFAULT_REMINDER_HANDOFF = "A cliente não mandou os documentos depois dos lembretes. A equipe decide o próximo passo.";

/** Cobrança dos documentos que faltam, pelos passos de tool_settings.read_documents.reminders. */
// deno-lint-ignore no-explicit-any
async function documentReminders(supabase: any, url: string, forwardAuth: string): Promise<{ done: number; errors: number }> {
  const out = { done: 0, errors: 0 };
  const { data: agents } = await supabase.from("ai_agents")
    .select("id, name, organization_id, tool_settings, working_hours")
    .eq("is_enabled", true).eq("agent_type", "support").contains("enabled_tools", [READ_DOCUMENTS_TOOL]);
  for (const agent of (agents ?? []) as any[]) {
    const raw = agent.tool_settings?.[READ_DOCUMENTS_TOOL];
    const settings = parseReadDocumentsSettings(raw);
    const steps = parseReminders(raw?.reminders);
    if (!settings || !steps.length) continue;
    const tz = agent.working_hours?.timezone || "America/Sao_Paulo";
    const localHour = Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(new Date())) % 24;
    const { data: threads } = await supabase.from("message_threads")
      .select("id, contact_id, ai_doc_reminder_state, last_routing_decision")
      .eq("ai_agent_id", agent.id).eq("organization_id", agent.organization_id).is("ai_agent_released_at", null)
      .not("status", "in", "(resolved,closed)").not("contact_id", "is", null).limit(300);
    for (const t of (threads ?? []) as any[]) {
      if (out.done >= DOC_REMINDERS_PER_RUN) return out;
      const old: ReminderState | null = t.ai_doc_reminder_state ?? null;
      const setState = (state: ReminderState | null) =>
        supabase.from("message_threads").update({ ai_doc_reminder_state: state }).eq("id", t.id);
      try {
        const { data: lastIn } = await supabase.from("messages").select("sent_at")
          .eq("thread_id", t.id).eq("direction", "inbound").is("deleted_at", null)
          .order("sent_at", { ascending: false }).limit(1).maybeSingle();
        const routing = t.last_routing_decision as { action?: string; decided_at?: string } | null;
        const anchor = reminderAnchor(lastIn?.sent_at ?? null, routing?.action === "agent_to_agent" ? routing.decided_at ?? null : null);
        if (!anchor) continue;
        const now = Date.now();
        const windowOpen = !!lastIn?.sent_at && now - Date.parse(lastIn.sent_at) < 23 * 3600_000;
        const decision = decideReminder({ steps, state: old, anchor, now, localHour, windowOpen });
        if (decision.action === "wait") continue;
        // A equipe falou com a cliente depois disso: quem conduz é ela.
        const { count: human } = await supabase.from("messages").select("id", { count: "exact", head: true })
          .eq("thread_id", t.id).eq("direction", "outbound").not("sender_user_id", "is", null).gt("sent_at", anchor);
        if ((human ?? 0) > 0) continue;
        const deps = supabaseDocsAgentDeps(supabase, { organizationId: agent.organization_id, contactId: t.contact_id, threadId: t.id, integrationSlug: "", supabaseUrl: url });
        const known = await deps.knownTypes();
        const missing = await missingForCase(deps, settings, (c) => known.find((k) => k.code === c)?.name ?? c);
        if (!missing.length) continue;
        if (decision.action === "skip") { await setState(markDone(old, anchor, decision.index)); continue; }

        const step = decision.step;
        if (step.kind !== "handoff") {
          const consent = await checkProactiveContact(supabase, agent.organization_id, t.contact_id);
          if (consent !== "allowed") continue;
          const { count: inCadence } = await supabase.from("cadence_enrollments").select("id", { count: "exact", head: true })
            .eq("contact_id", t.contact_id).eq("status", "active");
          if ((inCadence ?? 0) > 0) continue;
        }
        if (step.kind === "template") {
          // O mesmo modelo já saiu depois do ponto de partida (ex.: o primeiro pedido do piloto): conta como feito.
          const { count: already } = await supabase.from("messages").select("id", { count: "exact", head: true })
            .eq("thread_id", t.id).eq("direction", "outbound").eq("template_id", step.template_id).gt("created_at", anchor);
          if ((already ?? 0) > 0) { await setState(markDone(old, anchor, decision.index)); continue; }
        }
        // Marca antes de agir (a próxima execução não repete); desfaz se a ação falhar.
        await setState(markDone(old, anchor, decision.index));
        let ok = true;
        if (step.kind === "template") {
          const { data: contact } = await supabase.from("contacts").select("first_name, full_name").eq("id", t.contact_id).maybeSingle();
          const first = (contact?.first_name ?? "").trim() || (contact?.full_name ?? "").trim().split(/\s+/)[0] || "";
          const values = templateValues(step, first, missing);
          if (!values) { console.warn("[agent-followups] lembrete sem valor para o modelo", t.id); continue; }
          const { data, error } = await dispatchWhatsAppSend({
            organizationId: agent.organization_id, contactId: t.contact_id, threadId: t.id,
            templateId: step.template_id, templateVariables: values,
            isAgentMessage: true, agentId: agent.id, senderName: agent.name, senderContext: "agent_documents_reminder",
          });
          ok = !error && !(data as { error?: unknown } | null)?.error;
        } else if (step.kind === "text") {
          const res = await fetch(`${url}/functions/v1/ai-agent-respond`, {
            method: "POST", headers: { "Content-Type": "application/json", Authorization: forwardAuth },
            body: JSON.stringify({ agentId: agent.id, contactId: t.contact_id, threadId: t.id, message: "", followUp: { attempt: 0, total: 0, kind: "documents_reminder" } }),
          }).catch(() => null);
          ok = !!res?.ok;
        } else {
          const { error } = await supabase.rpc("fn_agent_release_thread", {
            _thread: t.id, _reason: "documents_reminders_done", _summary: step.summary ?? DEFAULT_REMINDER_HANDOFF,
          });
          ok = !error;
        }
        if (ok) out.done++;
        else { out.errors++; await setState(old); }
      } catch (e) {
        out.errors++;
        console.error("[agent-followups] cobrança de documentos falhou", t.id, (e as Error).message);
      }
    }
  }
  return out;
}
