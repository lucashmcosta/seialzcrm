-- Rollback de 20261222140100_nammux_notifications.sql. Avisos já gravados ficam.
BEGIN;
DROP TRIGGER IF EXISTS trg_nammux_notify_notice_review_v1 ON public.nammux_notices;
DROP TRIGGER IF EXISTS trg_nammux_notify_movement_v1 ON public.nammux_process_movements;
DROP TRIGGER IF EXISTS trg_nammux_notify_interview_v1 ON public.nammux_interview_requests;
DROP FUNCTION IF EXISTS public.fn_nammux_notify_notice_review_v1(), public.fn_nammux_notify_movement_v1(),
  public.fn_nammux_notify_interview_v1();
DROP FUNCTION IF EXISTS public.fn_nammux_notify_owner_v1(uuid, uuid, uuid, text, text, text);
DELETE FROM public.notification_types WHERE module_key = 'integration:nammux';
SELECT pg_notify('pgrst', 'reload schema');
COMMIT;
