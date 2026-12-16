-- Rollback de 20261216120000_notifications_center.sql (e do índice de 20261216120100).
-- As notificações já criadas ficam na tabela. O trigger de tarefa volta à versão anterior.
DROP INDEX CONCURRENTLY IF EXISTS public.idx_notifications_center;

BEGIN;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'cron') THEN
    PERFORM cron.unschedule(jobid) FROM cron.job WHERE jobname = 'notify-tasks-due';
  END IF;
END $$;
DROP FUNCTION IF EXISTS public.notifications_center_mark_all_read_v1(uuid);
DROP FUNCTION IF EXISTS public.notifications_center_unread_count_v1(uuid);
DROP FUNCTION IF EXISTS public.notifications_center_list_v1(uuid, integer);
DROP FUNCTION IF EXISTS public.fn_notify_tasks_due_v1();
DROP TABLE IF EXISTS public.task_due_notifications;

CREATE OR REPLACE FUNCTION public.notify_task_assigned()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_user_id UUID;
BEGIN
  SELECT id INTO v_user_id FROM users WHERE auth_user_id = auth.uid();
  IF (TG_OP = 'UPDATE' AND NEW.assigned_user_id IS DISTINCT FROM OLD.assigned_user_id)
     OR (TG_OP = 'INSERT' AND NEW.assigned_user_id != v_user_id AND NEW.assigned_user_id IS NOT NULL) THEN
    INSERT INTO notifications (user_id, organization_id, type, title, body, entity_type, entity_id)
    VALUES (NEW.assigned_user_id, NEW.organization_id, 'task_assigned', 'Nova tarefa atribuída',
            'Você recebeu a tarefa: ' || NEW.title, 'task', NEW.id);
  END IF;
  RETURN NEW;
END;
$function$;
COMMIT;
