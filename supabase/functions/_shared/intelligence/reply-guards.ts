// Duas regras pequenas da resposta do agente, separadas para teste.

/** Dono da conversa no momento de enviar cada mensagem. */
export interface ThreadOwnerNow {
  ai_agent_id?: string | null;
  ai_agent_released_at?: string | null;
  assigned_user_id?: string | null;
}

/**
 * Parar de enviar o resto da resposta: a conversa foi para a equipe ou passou para outro agente
 * enquanto a resposta era montada (ex.: contrato assinado → agente de atendimento). Sem isso os
 * dois agentes falam ao mesmo tempo com a cliente.
 */
export function stopSending(owner: ThreadOwnerNow | null | undefined, agent: { id: string; agent_type?: string | null }): boolean {
  if (!owner) return false;
  if (owner.ai_agent_released_at) return true;
  if (owner.ai_agent_id && owner.ai_agent_id !== agent.id) return true;
  // Atendimento responde conversas que já têm responsável: só a passagem para a equipe o faz parar.
  return agent.agent_type !== "support" && !!owner.assigned_user_id;
}

/** Modelos usados nos lembretes do contrato (tool_settings.send_contract.reminders). */
export function contractReminderTemplateIds(rawSendContract: unknown): Set<string> {
  const steps = (rawSendContract as { reminders?: unknown } | null)?.reminders;
  const ids = new Set<string>();
  if (!Array.isArray(steps)) return ids;
  for (const s of steps as any[]) if (s?.kind === "template" && typeof s.template_id === "string") ids.add(s.template_id);
  return ids;
}

/** A cliente está respondendo ao lembrete do contrato: a última mensagem nossa antes das dela é o modelo do lembrete. */
export function repliesToContractReminder(
  history: Array<{ direction?: string | null; template_id?: string | null }>,
  templateIds: Set<string>,
): boolean {
  if (!templateIds.size || !history.length || history[history.length - 1]?.direction !== "inbound") return false;
  for (let i = history.length - 1; i >= 0; i--) {
    const m = history[i];
    if (m.direction === "inbound" || m.direction === "internal") continue;
    return !!m.template_id && templateIds.has(m.template_id);
  }
  return false;
}

export const CONTRACT_REMINDER_REPLY_NOTE =
  "A cliente está respondendo ao lembrete do contrato, que ela ainda não assinou. Se ela quer assinar, pediu o link " +
  "ou não acha o contrato, use agora a ferramenta send_contract: ela manda o link de novo. Não diga que o link está " +
  "nas mensagens de cima, porque ele pode estar lá há dias. Se ela disse que não tem interesse, respeite.";

/**
 * A partir de quando uma mensagem do cliente conta como "chegou durante a resposta".
 * É a hora da mensagem que esta chamada leu e marcou para responder; sem ela, o início da chamada.
 * Contar desde o início parava a resposta por causa de uma mensagem que a própria chamada já tinha
 * lido (chegou logo depois do início) e a outra chamada não respondia porque a marcação era dela:
 * a cliente ficava sem resposta.
 */
export function newerThan(answeredInboundAt: string | null | undefined, startedAtMs: number): string {
  // Devolve o texto do banco como veio: ele tem microssegundos. Converter para Date corta para
  // milissegundos, e aí a própria mensagem respondida parece "mais nova" e a resposta não sai.
  if (answeredInboundAt && Number.isFinite(Date.parse(answeredInboundAt))) return answeredInboundAt;
  return new Date(startedAtMs).toISOString();
}
