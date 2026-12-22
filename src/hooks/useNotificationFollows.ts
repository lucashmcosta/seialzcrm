import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export type FollowTargetType = 'organization' | 'team' | 'user';

/** O que dá para acompanhar: a organização, uma equipe ou uma pessoa. */
export interface FollowTarget {
  target_type: FollowTargetType;
  target_id: string | null;
  name: string | null;
  /** Equipe: número de membros. Pessoa: e-mail. */
  detail: string | null;
  avatar_url: string | null;
  following: boolean;
}

const key = (orgId?: string | null) => ['notification-follows', orgId ?? null] as const;
const same = (a: FollowTarget, type: FollowTargetType, id: string | null) => a.target_type === type && a.target_id === id;

/**
 * O que o usuário logado acompanha. Sem a permissão "Acompanhar notificações de outros usuários" o banco
 * responde 42501: aí `allowed` fica false e a seção não aparece.
 */
export function useNotificationFollows(organizationId?: string | null) {
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: key(organizationId),
    enabled: !!organizationId,
    staleTime: 60_000,
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('notification_follows_list_v1', {
        _organization_id: organizationId as string,
      });
      if (error?.code === '42501') return null;
      if (error) throw error;
      return (data ?? []) as FollowTarget[];
    },
  });

  const mutation = useMutation({
    mutationFn: async ({ type, id, follow }: { type: FollowTargetType; id: string | null; follow: boolean }) => {
      const { error } = await supabase.rpc('notification_follows_set_v1', {
        _organization_id: organizationId as string,
        _target_type: type,
        _target_id: id as string,
        _follow: follow,
      });
      if (error) throw error;
    },
    onMutate: async ({ type, id, follow }) => {
      await qc.cancelQueries({ queryKey: key(organizationId) });
      const previous = qc.getQueryData<FollowTarget[] | null>(key(organizationId));
      qc.setQueryData<FollowTarget[] | null>(key(organizationId), (rows) =>
        rows?.map((r) => (same(r, type, id) ? { ...r, following: follow } : r)) ?? rows);
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous !== undefined) qc.setQueryData(key(organizationId), ctx.previous);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key(organizationId) }),
  });

  const rows = query.data ?? [];
  /** Nome das pessoas da organização, para a linha "Acompanhando Fulano" das cópias. */
  const names = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of query.data ?? []) if (r.target_type === 'user' && r.target_id) m.set(r.target_id, r.name ?? '');
    return m;
  }, [query.data]);

  return {
    ...query,
    allowed: query.data != null,
    organization: rows.find((r) => r.target_type === 'organization') ?? null,
    teams: rows.filter((r) => r.target_type === 'team'),
    people: rows.filter((r) => r.target_type === 'user'),
    names,
    setFollow: mutation.mutateAsync,
  };
}
