-- Rollback de 20261222130000_notification_follows.sql. Quem acompanha quem é apagado; as cópias já gravadas ficam
-- (viram avisos comuns de quem acompanhava, sem about_user_id).
BEGIN;
DROP FUNCTION IF EXISTS public.notification_follows_set_v1(uuid, text, uuid, boolean);
DROP FUNCTION IF EXISTS public.notification_follows_list_v1(uuid);
-- volta o gatilho à versão de 20261222120000 (sem cópias)
CREATE OR REPLACE FUNCTION public.fn_notifications_apply_preferences()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.fn_notification_enabled_v1(NEW.user_id, NEW.organization_id, NEW.type) THEN
    RETURN NULL;
  END IF;
  RETURN NEW;
END;
$$;
DROP TABLE IF EXISTS public.notification_follows;
DROP FUNCTION IF EXISTS public.fn_can_follow_notifications_v1(uuid, uuid);
DO $$ DECLARE d text; n text; BEGIN
  d := pg_get_functiondef('public.rbac_full_perms()'::regprocedure);
  n := replace(d, ',"acompanhar_notificacoes":true}', '}');
  IF n <> d THEN EXECUTE n; END IF;
END $$;
-- lista de preferências volta ao formato de 20261222120000
DROP FUNCTION IF EXISTS public.notification_preferences_list_v1(uuid);
CREATE FUNCTION public.notification_preferences_list_v1(_organization_id uuid)
RETURNS TABLE (key text, group_key text, label text, description text, enabled boolean, default_enabled boolean, sort_order integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_user uuid := public.current_user_id();
BEGIN
  IF v_user IS NULL OR NOT (_organization_id = ANY (public.current_user_org_ids())) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
    SELECT t.key, t.group_key, t.label, t.description, coalesce(p.enabled, t.default_enabled), t.default_enabled, t.sort_order
      FROM public.notification_types t
      LEFT JOIN public.notification_preferences p
        ON p.type_key = t.key AND p.user_id = v_user AND p.organization_id = _organization_id
     WHERE public.fn_notification_audience_ok_v1(_organization_id, t.audience)
     ORDER BY t.sort_order;
END $$;
REVOKE ALL ON FUNCTION public.notification_preferences_list_v1(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.notification_preferences_list_v1(uuid) TO authenticated, service_role;
ALTER TABLE public.notification_types DROP CONSTRAINT IF EXISTS notification_types_group_module_chk;
ALTER TABLE public.notification_types DROP CONSTRAINT IF EXISTS notification_types_group_key_check;
UPDATE public.notification_types SET group_key = 'oportunidades', label = 'Classificação do processo',
  description = 'Certificação e pedidos de correção da classificação.' WHERE key = 'classificacao';
ALTER TABLE public.notification_types ADD CONSTRAINT notification_types_group_key_check
  CHECK (group_key IN ('tarefas', 'oportunidades', 'conversas', 'documentos', 'telefonia', 'juridico', 'administracao'));
ALTER TABLE public.notification_types DROP COLUMN IF EXISTS module_label;
ALTER TABLE public.notification_types DROP COLUMN IF EXISTS module_key;
ALTER TABLE public.notification_types DROP COLUMN IF EXISTS followable;
ALTER TABLE public.notifications DROP COLUMN IF EXISTS about_user_id;
SELECT pg_notify('pgrst', 'reload schema');
COMMIT;
