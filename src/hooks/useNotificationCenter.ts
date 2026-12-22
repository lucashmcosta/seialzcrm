import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { NOTIFICATION_CENTER_QUERY_KEY, type CenterNotification } from '@/lib/notificationCenter';

// Tempo real: NotificationsLive (montado uma vez no App) invalida estas consultas a cada notificação nova.
// A consulta a cada minuto e no foco da janela fica como reserva, se o canal cair.

/** Contador do menu lateral. */
export function useNotificationUnreadCount(organizationId?: string | null): number {
  const { data } = useQuery({
    queryKey: [...NOTIFICATION_CENTER_QUERY_KEY, 'unread', organizationId ?? null],
    enabled: !!organizationId,
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('notifications_center_unread_count_v1', {
        _organization_id: organizationId as string,
      });
      if (error) throw error;
      return (data as number | null) ?? 0;
    },
  });
  return data ?? 0;
}

/** Lista da tela /notifications e as ações sobre ela. */
export function useNotificationCenter(organizationId?: string | null) {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: [...NOTIFICATION_CENTER_QUERY_KEY, 'list', organizationId ?? null],
    enabled: !!organizationId,
    staleTime: 15_000,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('notifications_center_list_v1', {
        _organization_id: organizationId as string,
        _limit: 100,
      });
      if (error) throw error;
      return (data ?? []) as CenterNotification[];
    },
  });

  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey: NOTIFICATION_CENTER_QUERY_KEY }),
    [queryClient],
  );

  const setRead = useCallback(async (id: string, read: boolean) => {
    const { error } = await supabase
      .from('notifications')
      .update({ read_at: read ? new Date().toISOString() : null })
      .eq('id', id);
    await refresh();
    return error;
  }, [refresh]);

  const markAllRead = useCallback(async () => {
    const { error } = await supabase.rpc('notifications_center_mark_all_read_v1', {
      _organization_id: organizationId as string,
    });
    await refresh();
    return error;
  }, [organizationId, refresh]);

  return { ...query, setRead, markAllRead };
}
