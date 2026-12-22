-- Preferências de notificação por usuário (entrega 2a da central de notificações).
--   * Catálogo `notification_types`: cada linha é um interruptor da tela de preferências e cobre um ou mais
--     valores de notifications.type. Tipo fora do catálogo (warning, info, reminder…) sempre é entregue.
--   * `notification_preferences`: só o que a pessoa mudou; sem linha vale o padrão do catálogo.
--   * Gatilho BEFORE INSERT em notifications descarta o aviso desligado. É o ponto único: vale para triggers do
--     banco e para as edge functions. Os tipos de conversa (whatsapp_message, new_message, handoff) nem passam
--     pelo gatilho (cláusula WHEN), então o volume do WhatsApp não muda.
--   * O push do app (push_delivery_jobs) não lê notifications e não muda.
-- Rollback: supabase/rollback/20261222120000_notification_preferences_DOWN.sql

-- 1. Catálogo. Global (não é dado de organização): leitura liberada para quem está logado.
CREATE TABLE public.notification_types (
  key text PRIMARY KEY,
  codes text[] NOT NULL CHECK (cardinality(codes) > 0),
  group_key text NOT NULL CHECK (group_key IN ('tarefas', 'oportunidades', 'conversas', 'documentos', 'telefonia', 'juridico', 'administracao')),
  label text NOT NULL,
  description text,
  default_enabled boolean NOT NULL,
  -- Quem vê o interruptor: all | admins | module:<widget_key> | flag:<feature_flags.name>
  audience text NOT NULL DEFAULT 'all' CHECK (audience ~ '^(all|admins|module:[a-z0-9_]+|flag:[a-z0-9_]+)$'),
  sort_order integer NOT NULL
);
ALTER TABLE public.notification_types ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Catálogo de notificações legível por usuários logados" ON public.notification_types
  FOR SELECT TO authenticated USING (true);
REVOKE ALL ON public.notification_types FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.notification_types TO authenticated;
GRANT ALL ON public.notification_types TO service_role;

INSERT INTO public.notification_types (key, codes, group_key, label, description, default_enabled, audience, sort_order) VALUES
  ('tarefa_atribuida',   '{task_assigned}', 'tarefas', 'Tarefa atribuída a mim', 'Quando outra pessoa ou uma automação passa uma tarefa para você.', true, 'all', 10),
  ('tarefa_vence',       '{task_due_soon}', 'tarefas', 'Tarefa vence em 1 hora', NULL, true, 'all', 20),
  ('tarefa_atrasada',    '{task_overdue}', 'tarefas', 'Tarefa atrasada', NULL, true, 'all', 30),
  ('oportunidade_ganha', '{opportunity_won}', 'oportunidades', 'Oportunidade ganha', 'Quando uma oportunidade sua é marcada como ganha.', true, 'all', 110),
  ('classificacao',      '{classification_certified_confirmed,classification_certified_reduced,classification_correction_requested,classification_correction_released,classification_correction_refused}',
                         'oportunidades', 'Classificação do processo', 'Certificação e pedidos de correção da classificação.', true, 'module:process_classification', 120),
  ('conversa_atribuida', '{thread_assigned,bulk_assignment,assignment}', 'conversas', 'Conversa transferida para mim', NULL, true, 'all', 210),
  ('resposta_email',     '{email_reply}', 'conversas', 'Resposta por e-mail', 'Quando um cliente responde um e-mail enviado pelo Seialz.', true, 'all', 220),
  ('chat_app_cliente',   '{client_portal_chat}', 'conversas', 'Mensagem no chat do App do cliente', NULL, true, 'flag:client_portal_chat', 230),
  ('alerta_whatsapp',    '{whatsapp_account_alert}', 'administracao', 'Alerta da conta WhatsApp', 'Qualidade, limites e bloqueios dos números na Meta.', true, 'admins', 710);

-- 2. Preferências: uma linha por usuário, organização e interruptor alterado.
CREATE TABLE public.notification_preferences (
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  type_key text NOT NULL REFERENCES public.notification_types(key) ON DELETE CASCADE,
  enabled boolean NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, organization_id, type_key)
);
-- Cada um lê as próprias; escrita só pela RPC (confere organização e quem pode ver o interruptor).
ALTER TABLE public.notification_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Usuário lê as próprias preferências de notificação" ON public.notification_preferences
  FOR SELECT TO authenticated
  USING (user_id = public.current_user_id() AND organization_id = ANY (public.current_user_org_ids()));
REVOKE ALL ON public.notification_preferences FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.notification_preferences TO authenticated;
GRANT ALL ON public.notification_preferences TO service_role;

-- 3. O aviso está ligado para essa pessoa? Tipo fora do catálogo: sempre.
CREATE OR REPLACE FUNCTION public.fn_notification_enabled_v1(_user_id uuid, _organization_id uuid, _type text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(
    (SELECT coalesce(p.enabled, t.default_enabled)
       FROM public.notification_types t
       LEFT JOIN public.notification_preferences p
         ON p.type_key = t.key AND p.user_id = _user_id AND p.organization_id = _organization_id
      WHERE _type = ANY (t.codes)
      LIMIT 1),
    true);
$$;
REVOKE ALL ON FUNCTION public.fn_notification_enabled_v1(uuid, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_notification_enabled_v1(uuid, uuid, text) TO service_role;

CREATE OR REPLACE FUNCTION public.fn_notifications_apply_preferences()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.fn_notification_enabled_v1(NEW.user_id, NEW.organization_id, NEW.type) THEN
    RETURN NULL; -- desligado: o aviso não é gravado
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.fn_notifications_apply_preferences() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER trg_notifications_apply_preferences
  BEFORE INSERT ON public.notifications
  FOR EACH ROW
  WHEN (NEW.type <> ALL ('{whatsapp_message,new_message,handoff}'::text[]))
  EXECUTE FUNCTION public.fn_notifications_apply_preferences();

-- 4. Quem vê o interruptor (só a tela; quem recebe o aviso continua decidido por quem o grava).
CREATE OR REPLACE FUNCTION public.fn_notification_audience_ok_v1(_organization_id uuid, _audience text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _audience = 'all' THEN
    RETURN true;
  ELSIF _audience = 'admins' THEN
    RETURN public.is_org_system_admin(_organization_id);
  ELSIF _audience LIKE 'module:%' THEN
    RETURN EXISTS (SELECT 1 FROM public.organization_widgets w
                    WHERE w.organization_id = _organization_id AND w.widget_key = substr(_audience, 8) AND w.is_enabled);
  ELSIF _audience LIKE 'flag:%' THEN
    RETURN EXISTS (SELECT 1 FROM public.feature_flags f
                    WHERE f.name = substr(_audience, 6) AND f.is_enabled
                      AND (coalesce(cardinality(f.organization_ids), 0) = 0 OR _organization_id = ANY (f.organization_ids)));
  END IF;
  RETURN false;
END;
$$;
REVOKE ALL ON FUNCTION public.fn_notification_audience_ok_v1(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_notification_audience_ok_v1(uuid, text) TO service_role;

-- 5. RPCs da tela de preferências.
CREATE OR REPLACE FUNCTION public.notification_preferences_list_v1(_organization_id uuid)
RETURNS TABLE (key text, group_key text, label text, description text, enabled boolean, default_enabled boolean, sort_order integer)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := public.current_user_id();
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
END;
$$;

CREATE OR REPLACE FUNCTION public.notification_preferences_set_v1(_organization_id uuid, _key text, _enabled boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := public.current_user_id();
  v_audience text;
BEGIN
  IF v_user IS NULL OR NOT (_organization_id = ANY (public.current_user_org_ids())) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  IF _enabled IS NULL THEN
    RAISE EXCEPTION 'enabled_required' USING ERRCODE = '22023';
  END IF;
  SELECT audience INTO v_audience FROM public.notification_types WHERE key = _key;
  IF NOT FOUND OR NOT public.fn_notification_audience_ok_v1(_organization_id, v_audience) THEN
    RAISE EXCEPTION 'notification_type_not_found' USING ERRCODE = '22023';
  END IF;
  INSERT INTO public.notification_preferences (user_id, organization_id, type_key, enabled)
  VALUES (v_user, _organization_id, _key, _enabled)
  ON CONFLICT (user_id, organization_id, type_key) DO UPDATE SET enabled = EXCLUDED.enabled, updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.notification_preferences_list_v1(uuid),
  public.notification_preferences_set_v1(uuid, text, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.notification_preferences_list_v1(uuid),
  public.notification_preferences_set_v1(uuid, text, boolean) TO authenticated, service_role;

SELECT pg_notify('pgrst', 'reload schema');
