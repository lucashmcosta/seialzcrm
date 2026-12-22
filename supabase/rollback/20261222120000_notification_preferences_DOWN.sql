-- Rollback de 20261222120000_notification_preferences.sql. As preferências salvas são apagadas.
BEGIN;
DROP TRIGGER IF EXISTS trg_notifications_apply_preferences ON public.notifications;
DROP FUNCTION IF EXISTS public.fn_notifications_apply_preferences();
DROP FUNCTION IF EXISTS public.notification_preferences_set_v1(uuid, text, boolean);
DROP FUNCTION IF EXISTS public.notification_preferences_list_v1(uuid);
DROP FUNCTION IF EXISTS public.fn_notification_audience_ok_v1(uuid, text);
DROP FUNCTION IF EXISTS public.fn_notification_enabled_v1(uuid, uuid, text);
DROP TABLE IF EXISTS public.notification_preferences;
DROP TABLE IF EXISTS public.notification_types;
SELECT pg_notify('pgrst', 'reload schema');
COMMIT;
