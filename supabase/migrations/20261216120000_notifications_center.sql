-- Central de notificações do usuário (sino no menu lateral).
-- Reaproveita a tabela `notifications`, que já existia e era alimentada por vários triggers, mas não aparecia na tela.
--   * A central não mostra notificações de conversa (whatsapp_message, new_message, handoff): são ~99% do volume
--     e a Inbox/Comercial já cumprem esse papel. Nada é apagado; os triggers que criam essas linhas não mudam.
--   * A central olha só os últimos 30 dias: o acumulado antigo (milhares de avisos repetidos) não vira contador.
--   * Tarefas: "atribuída a você" (trigger existente, corrigido), "vence em 1 hora" e "atrasada" (cron, 5 em 5 min).
-- Push do app (push_delivery_jobs / push-dispatch) não é tocado.
-- O índice da central é criado em 20261216120100 (CONCURRENTLY, fora de transação).
-- Rollback: supabase/rollback/20261216120000_notifications_center_DOWN.sql

-- 1. "Tarefa atribuída": o trigger existia, mas
--    - não avisava tarefas criadas por automação (sem usuário logado, a comparação com NULL descartava o aviso);
--    - ao tirar o responsável da tarefa, tentava gravar notificação sem usuário e a edição falhava.
--    Agora avisa quando a tarefa aberta ganha um responsável que não é quem fez a mudança.
CREATE OR REPLACE FUNCTION public.notify_task_assigned()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor uuid;
BEGIN
  IF NEW.assigned_user_id IS NULL OR NEW.status <> 'open' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' AND NEW.assigned_user_id IS NOT DISTINCT FROM OLD.assigned_user_id THEN
    RETURN NEW;
  END IF;

  SELECT id INTO v_actor FROM public.users WHERE auth_user_id = auth.uid();
  IF NEW.assigned_user_id IS NOT DISTINCT FROM v_actor THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.notifications (user_id, organization_id, type, title, body, entity_type, entity_id)
  VALUES (NEW.assigned_user_id, NEW.organization_id, 'task_assigned', 'Nova tarefa atribuída',
          'Você recebeu a tarefa: ' || NEW.title, 'task', NEW.id);
  RETURN NEW;
END;
$$;

-- 2. Lembretes de prazo. O registro evita repetir o aviso; a chave inclui o prazo, então tarefa adiada avisa de novo.
CREATE TABLE public.task_due_notifications (
  task_id uuid NOT NULL REFERENCES public.tasks(id) ON DELETE CASCADE,
  kind text NOT NULL CHECK (kind IN ('due_soon', 'overdue')),
  due_at timestamptz NOT NULL,
  notified_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (task_id, kind, due_at)
);
-- Só o cron (SECURITY DEFINER) mexe aqui.
ALTER TABLE public.task_due_notifications ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.task_due_notifications FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.task_due_notifications TO service_role;

CREATE OR REPLACE FUNCTION public.fn_notify_tasks_due_v1()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count integer := 0;
  v_rows integer;
BEGIN
  -- Vence na próxima hora.
  WITH due AS (
    INSERT INTO public.task_due_notifications (task_id, kind, due_at)
    SELECT t.id, 'due_soon', t.due_at
    FROM public.tasks t
    WHERE t.status = 'open' AND t.deleted_at IS NULL AND t.assigned_user_id IS NOT NULL
      AND t.due_at > now() AND t.due_at <= now() + interval '1 hour'
    ON CONFLICT DO NOTHING
    RETURNING task_id
  )
  INSERT INTO public.notifications (user_id, organization_id, type, title, body, entity_type, entity_id)
  SELECT t.assigned_user_id, t.organization_id, 'task_due_soon', 'Tarefa vence em breve',
         t.title || ' — vence às ' || to_char(t.due_at AT TIME ZONE 'America/Sao_Paulo', 'HH24:MI'), 'task', t.id
  FROM due JOIN public.tasks t ON t.id = due.task_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  v_count := v_count + v_rows;

  -- Venceu. Só o que venceu nas últimas 24h: o atraso antigo não vira avalanche na primeira execução.
  WITH late AS (
    INSERT INTO public.task_due_notifications (task_id, kind, due_at)
    SELECT t.id, 'overdue', t.due_at
    FROM public.tasks t
    WHERE t.status = 'open' AND t.deleted_at IS NULL AND t.assigned_user_id IS NOT NULL
      AND t.due_at <= now() AND t.due_at > now() - interval '24 hours'
    ON CONFLICT DO NOTHING
    RETURNING task_id
  )
  INSERT INTO public.notifications (user_id, organization_id, type, title, body, entity_type, entity_id)
  SELECT t.assigned_user_id, t.organization_id, 'task_overdue', 'Tarefa atrasada', t.title, 'task', t.id
  FROM late JOIN public.tasks t ON t.id = late.task_id;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  v_count := v_count + v_rows;

  RETURN v_count;
END;
$$;
REVOKE ALL ON FUNCTION public.fn_notify_tasks_due_v1() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_notify_tasks_due_v1() TO service_role;

-- 3. Leitura da central. SECURITY INVOKER: a RLS existente (user_id = current_user_id()) continua valendo.
--    O filtro de tipo é o mesmo predicado do índice parcial (20261216120100).
CREATE OR REPLACE FUNCTION public.notifications_center_list_v1(_organization_id uuid, _limit integer DEFAULT 50)
RETURNS SETOF public.notifications
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT n.*
  FROM public.notifications n
  WHERE n.user_id = public.current_user_id()
    AND n.type <> ALL ('{whatsapp_message,new_message,handoff}'::text[])
    AND n.created_at > now() - interval '30 days'
    AND n.organization_id = _organization_id
  ORDER BY n.created_at DESC
  LIMIT least(greatest(coalesce(_limit, 50), 1), 200);
$$;

CREATE OR REPLACE FUNCTION public.notifications_center_unread_count_v1(_organization_id uuid)
RETURNS integer
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT count(*)::integer
  FROM public.notifications n
  WHERE n.user_id = public.current_user_id()
    AND n.type <> ALL ('{whatsapp_message,new_message,handoff}'::text[])
    AND n.created_at > now() - interval '30 days'
    AND n.organization_id = _organization_id
    AND n.read_at IS NULL;
$$;

CREATE OR REPLACE FUNCTION public.notifications_center_mark_all_read_v1(_organization_id uuid)
RETURNS integer
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_count integer;
BEGIN
  UPDATE public.notifications n
  SET read_at = now()
  WHERE n.user_id = public.current_user_id()
    AND n.type <> ALL ('{whatsapp_message,new_message,handoff}'::text[])
    AND n.created_at > now() - interval '30 days'
    AND n.organization_id = _organization_id
    AND n.read_at IS NULL;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.notifications_center_list_v1(uuid, integer),
  public.notifications_center_unread_count_v1(uuid),
  public.notifications_center_mark_all_read_v1(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.notifications_center_list_v1(uuid, integer),
  public.notifications_center_unread_count_v1(uuid),
  public.notifications_center_mark_all_read_v1(uuid) TO authenticated, service_role;

-- 4. Cron dos lembretes (pg_cron existe em produção; no banco de teste pode não existir).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'cron') THEN
    PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'notify-tasks-due';
    PERFORM cron.schedule('notify-tasks-due', '*/5 * * * *', 'SELECT public.fn_notify_tasks_due_v1()');
  END IF;
END $$;

SELECT pg_notify('pgrst', 'reload schema');
