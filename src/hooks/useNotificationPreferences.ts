import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

/** Um interruptor da tela de preferências (catálogo notification_types + escolha da pessoa). */
export interface NotificationPreference {
  key: string;
  group_key: string;
  label: string;
  description: string | null;
  enabled: boolean;
  default_enabled: boolean;
  sort_order: number;
  /** Aviso de widget/integração (widget:<key> | integration:<nome>); null = núcleo do CRM. */
  module_key: string | null;
  module_label: string | null;
}

const key = (orgId?: string | null) => ['notification-preferences', orgId ?? null] as const;

/** Preferências do usuário logado na organização. O banco descarta o aviso desligado antes de gravar. */
export function useNotificationPreferences(organizationId?: string | null) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: key(organizationId),
    enabled: !!organizationId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('notification_preferences_list_v1', {
        _organization_id: organizationId as string,
      });
      if (error) throw error;
      return (data ?? []) as NotificationPreference[];
    },
  });

  const mutation = useMutation({
    mutationFn: async ({ typeKey, enabled }: { typeKey: string; enabled: boolean }) => {
      const { error } = await supabase.rpc('notification_preferences_set_v1', {
        _organization_id: organizationId as string,
        _key: typeKey,
        _enabled: enabled,
      });
      if (error) throw error;
    },
    // Otimista: o interruptor muda na hora; se o banco recusar, volta.
    onMutate: async ({ typeKey, enabled }) => {
      await qc.cancelQueries({ queryKey: key(organizationId) });
      const previous = qc.getQueryData<NotificationPreference[]>(key(organizationId));
      qc.setQueryData<NotificationPreference[]>(key(organizationId), (rows) =>
        rows?.map((r) => (r.key === typeKey ? { ...r, enabled } : r)));
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(key(organizationId), ctx.previous);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key(organizationId) }),
  });

  return { ...query, setPreference: mutation.mutateAsync };
}
