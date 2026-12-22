/**
 * Central de notificações do usuário. Os dados vêm das RPCs notifications_center_*_v1
 * (migration 20261216120000), que já tiram as notificações de conversa e as com mais de 30 dias.
 */

export interface CenterNotification {
  id: string;
  organization_id?: string | null;
  type: string;
  title: string;
  body: string | null;
  entity_type: string | null;
  entity_id: string | null;
  read_at: string | null;
  created_at: string;
  /** Só em cópias de acompanhamento: usuário acompanhado, dono do aviso original. */
  about_user_id?: string | null;
}

export const NOTIFICATION_CENTER_QUERY_KEY = ['notification-center'] as const;
export const NOTIFICATION_CENTER_DAYS = 30;

/** Tipos de conversa que a central não mostra. Mesma lista das RPCs notifications_center_*_v1 e do índice parcial. */
export const CENTER_HIDDEN_TYPES: readonly string[] = ['whatsapp_message', 'new_message', 'handoff'];

/** A notificação aparece na central (e pode alertar no navegador)? */
export function isCenterNotification(n: { type: string; organization_id?: string | null }, organizationId: string): boolean {
  return !CENTER_HIDDEN_TYPES.includes(n.type) && n.organization_id === organizationId;
}

/** Filtro por grupo na página "Ver todas". */
export type NotificationGroup = 'all' | 'task' | 'opportunity' | 'conversation' | 'alert' | 'module' | 'other';

/** Avisos de widget ou integração: quem chama informa (`fromModule`), a central não conhece módulos. */
export function notificationGroup(type: string, fromModule = false): Exclude<NotificationGroup, 'all'> {
  if (fromModule) return 'module';
  const tone = notificationTone(type);
  if (tone === 'task' || tone === 'task_late') return 'task';
  if (tone === 'opportunity' || tone === 'document') return 'opportunity';
  if (tone === 'conversation' || tone === 'call') return 'conversation';
  if (tone === 'alert') return tone;
  return 'other';
}

export type NotificationTone = 'task' | 'task_late' | 'opportunity' | 'document' | 'call' | 'alert' | 'conversation' | 'info';

export function notificationTone(type: string): NotificationTone {
  if (type === 'task_overdue') return 'task_late';
  if (type.startsWith('task_')) return 'task';
  if (type.startsWith('opportunity_')) return 'opportunity';
  if (type === 'signature_completed') return 'document';
  if (type === 'call_missed') return 'call';
  if (type.endsWith('_alert') || type.endsWith('_failed') || type === 'warning' || type === 'compliance_block' || type === 'template_rejected') {
    return 'alert';
  }
  if (type === 'thread_assigned' || type === 'bulk_assignment' || type === 'client_portal_chat' || type === 'email_reply') {
    return 'conversation';
  }
  return 'info';
}

/**
 * Para onde a notificação leva. `thread` precisa de consulta (o id pode ser da conversa ou da mensagem),
 * então quem resolve é a tela. Sem entidade conhecida: não navega.
 */
export type NotificationTarget = { kind: 'route'; to: string } | { kind: 'thread'; id: string } | null;

export function notificationTarget(n: Pick<CenterNotification, 'entity_type' | 'entity_id'>): NotificationTarget {
  if (!n.entity_type || !n.entity_id) return null;
  const id = encodeURIComponent(n.entity_id);
  switch (n.entity_type) {
    case 'task': return { kind: 'route', to: `/tasks?task=${id}` };
    case 'opportunity': return { kind: 'route', to: `/opportunities/${id}` };
    case 'contact': return { kind: 'route', to: `/contacts/${id}` };
    case 'client_portal_chat': return { kind: 'route', to: `/inbox/portal?c=${id}` };
    case 'message_thread':
    case 'message': return { kind: 'thread', id: n.entity_id };
    default: return null;
  }
}

/** Conversa de atendimento abre na Inbox; o resto, no Comercial. */
export function threadRoute(threadId: string | null, businessContext: string | null): string {
  const base = businessContext === 'customer_service' ? '/inbox' : '/commercial';
  return threadId ? `${base}?thread=${encodeURIComponent(threadId)}` : base;
}
