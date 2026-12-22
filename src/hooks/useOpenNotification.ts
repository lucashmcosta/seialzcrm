import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { notificationTarget, threadRoute, type CenterNotification } from '@/lib/notificationCenter';

/** A notificação pode apontar para a conversa ou para uma mensagem dela. */
async function resolveThread(entityId: string): Promise<string> {
  const { data: thread } = await supabase
    .from('message_threads').select('id, business_context').eq('id', entityId).maybeSingle();
  if (thread) return threadRoute(thread.id, thread.business_context);
  const { data: message } = await supabase
    .from('messages').select('thread_id, message_threads ( id, business_context )').eq('id', entityId).maybeSingle();
  const row = message as { thread_id: string | null; message_threads: { id: string; business_context: string | null } | null } | null;
  return threadRoute(row?.message_threads?.id ?? row?.thread_id ?? null, row?.message_threads?.business_context ?? null);
}

/** Rota da notificação, ou null quando ela não aponta para nada que abra. */
export async function notificationRoute(n: Pick<CenterNotification, 'entity_type' | 'entity_id'>): Promise<string | null> {
  const target = notificationTarget(n);
  if (!target) return null;
  return target.kind === 'route' ? target.to : resolveThread(target.id);
}

/**
 * Abrir uma notificação: marca como lida e navega. Usado pela prévia, pela página e pelo aviso do navegador.
 * Devolve true quando navegou.
 */
export function useOpenNotification(setRead: (id: string, read: boolean) => Promise<unknown>) {
  const navigate = useNavigate();
  return useCallback(async (n: CenterNotification): Promise<boolean> => {
    if (!n.read_at) void setRead(n.id, true);
    const to = await notificationRoute(n);
    if (!to) return false;
    navigate(to);
    return true;
  }, [navigate, setRead]);
}
