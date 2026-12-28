// Qual agente responde a mensagem que chegou. Vale para os webhooks do WhatsApp (Meta, Evolution, Twilio).
// Regra antiga: pelo contexto da conversa (atendimento → agente de atendimento; o resto → comercial).
// Regra nova, por agente: a conversa que o agente comercial passou para um agente de atendimento com a
// opção "assume as clientes do comercial" (ex.: cliente que assinou, no mesmo número) fica com ele.
import { agentTypeForThread } from "./agent-gate.ts";

/** Opção do agente de atendimento (tool_settings.sales_handoff.enabled): assume as clientes que assinaram com o comercial. */
export const SALES_HANDOFF_KEY = "sales_handoff";
export function salesHandoffEnabled(toolSettings: unknown): boolean {
  const s = (toolSettings as Record<string, { enabled?: unknown } | undefined> | null)?.[SALES_HANDOFF_KEY];
  return s?.enabled === true;
}

export interface InboundAgent {
  id: string;
  is_enabled: boolean;
  max_messages_per_conversation: number | null;
}

interface OwnerAgent extends InboundAgent {
  agent_type: string | null;
  tool_settings: unknown;
}

/** A dona da conversa é um agente de atendimento ligado, com a opção? Então é ela que responde. */
export function keepsOwner(owner: OwnerAgent | null): boolean {
  return !!owner && owner.is_enabled && owner.agent_type === "support" && salesHandoffEnabled(owner.tool_settings);
}

// deno-lint-ignore no-explicit-any
export async function pickInboundAgent(supabase: any, organizationId: string, threadId: string | null | undefined): Promise<InboundAgent | null> {
  const { data: thread } = threadId
    ? await supabase.from("message_threads").select("business_context, ai_agent_id").eq("id", threadId).maybeSingle()
    : { data: null };
  if (thread?.ai_agent_id) {
    const { data: owner } = await supabase.from("ai_agents")
      .select("id, is_enabled, max_messages_per_conversation, agent_type, tool_settings")
      .eq("id", thread.ai_agent_id).eq("organization_id", organizationId).maybeSingle();
    if (keepsOwner(owner)) return { id: owner.id, is_enabled: owner.is_enabled, max_messages_per_conversation: owner.max_messages_per_conversation };
  }
  const agentType = agentTypeForThread(thread?.business_context);
  const { data: agents, error } = await supabase.from("ai_agents")
    .select("id, is_enabled, max_messages_per_conversation")
    .eq("organization_id", organizationId).eq("agent_type", agentType).eq("is_enabled", true)
    .order("created_at", { ascending: false }).limit(1);
  if (error) console.error("[inbound-agent] ai_agents fetch error", error.message);
  return (agents?.[0] as InboundAgent | undefined) ?? null;
}
