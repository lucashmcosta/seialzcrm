-- Avisos novos da central de notificações (entrega 2b): oportunidades, conversas, assinatura, telefonia e administração.
--   * Cada aviso é uma linha do catálogo notification_types + um gatilho que grava em notifications. Preferências e
--     acompanhamento ficam por conta do gatilho que já existe em notifications (ADR-0015).
--   * Ninguém é avisado do que ele mesmo fez (fn_notify_user_v1 compara com o usuário logado).
--   * Falha ao gravar o aviso nunca derruba a operação de negócio: vira WARNING no log.
--   * Avisos de integração (Nammux) ficam em migration própria, com module_key.
-- Rollback: supabase/rollback/20261222140000_notification_producers_DOWN.sql

-- 1. Audience genérica para integrações: iflag:<flag_key> = integration_feature_flags ligada para a org.
ALTER TABLE public.notification_types DROP CONSTRAINT notification_types_audience_check;
ALTER TABLE public.notification_types ADD CONSTRAINT notification_types_audience_check
  CHECK (audience ~ '^(all|admins|module:[a-z0-9_]+|flag:[a-z0-9_]+|iflag:[a-z0-9_.]+)$');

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
  ELSIF _audience LIKE 'iflag:%' THEN
    RETURN coalesce(public.fn_feature_flag_enabled(substr(_audience, 7), _organization_id), false);
  END IF;
  RETURN false;
END;
$$;

-- 2. Helpers dos produtores.
-- Grava um aviso para uma pessoa. Não grava para ninguém (NULL) nem para quem fez a ação.
CREATE OR REPLACE FUNCTION public.fn_notify_user_v1(
  _organization_id uuid, _user_id uuid, _type text, _title text, _body text, _entity_type text, _entity_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _user_id IS NULL OR _user_id IS NOT DISTINCT FROM public.current_user_id() THEN
    RETURN;
  END IF;
  BEGIN
    INSERT INTO public.notifications (organization_id, user_id, type, title, body, entity_type, entity_id)
    VALUES (_organization_id, _user_id, _type, _title, left(_body, 500), _entity_type, _entity_id);
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'fn_notify_user_v1(%): %', _type, SQLERRM;
  END;
END;
$$;

-- Grava um aviso para cada admin (perfil de sistema) ativo da organização.
CREATE OR REPLACE FUNCTION public.fn_notify_org_admins_v1(
  _organization_id uuid, _type text, _title text, _body text, _entity_type text, _entity_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid;
BEGIN
  FOR v_user IN
    SELECT uo.user_id
      FROM public.user_organizations uo
      JOIN public.permission_profiles p ON p.id = uo.permission_profile_id
     WHERE uo.organization_id = _organization_id AND uo.is_active AND p.is_system
  LOOP
    PERFORM public.fn_notify_user_v1(_organization_id, v_user, _type, _title, _body, _entity_type, _entity_id);
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public.fn_notify_user_v1(uuid, uuid, text, text, text, text, uuid),
  public.fn_notify_org_admins_v1(uuid, text, text, text, text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_notify_user_v1(uuid, uuid, text, text, text, text, uuid),
  public.fn_notify_org_admins_v1(uuid, text, text, text, text, uuid) TO service_role;

-- 3. Catálogo.
INSERT INTO public.notification_types (key, codes, group_key, label, description, default_enabled, audience, sort_order, followable) VALUES
  ('oportunidade_minha', '{opportunity_assigned}', 'oportunidades', 'Oportunidade passada para mim',
     'Quando outra pessoa ou o rodízio coloca você como responsável.', true, 'all', 112, true),
  ('oportunidade_automatica', '{opportunity_auto_created}', 'oportunidades', 'Nova oportunidade automática',
     'Criada por formulário, anúncio, agente ou integração com você como responsável.', false, 'all', 114, true),
  ('oportunidade_perdida', '{opportunity_lost}', 'oportunidades', 'Oportunidade perdida',
     'Quando outra pessoa ou uma automação marca uma oportunidade sua como perdida.', false, 'all', 116, true),
  ('mensagem_agendada_falhou', '{scheduled_message_failed}', 'conversas', 'Mensagem agendada não enviada',
     'Depois de 3 tentativas. Vai para o responsável pela conversa.', true, 'all', 240, true),
  ('contrato_assinado', '{signature_completed}', 'documentos', 'Contrato assinado por todos',
     'Vai para o responsável pela oportunidade.', true, 'all', 310, true),
  ('assinatura_falhou', '{signature_failed}', 'documentos', 'Assinatura cancelada',
     'Vai para quem enviou para assinatura.', true, 'all', 320, true),
  ('ligacao_perdida', '{call_missed}', 'telefonia', 'Ligação perdida', 'Ligação recebida que ninguém atendeu.', true, 'flag:telephony_v2', 410, true),
  ('bloqueio_compliance', '{compliance_block}', 'administracao', 'Envio bloqueado pela regra da Meta',
     'Template ou mensagem barrados fora da janela ou sem permissão.', true, 'admins', 720, false),
  ('template_rejeitado', '{template_rejected}', 'administracao', 'Template rejeitado pela Meta', NULL, true, 'admins', 730, false);

-- 4. Oportunidades.
CREATE OR REPLACE FUNCTION public.fn_notify_opportunity_events_v1()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.deleted_at IS NOT NULL OR coalesce(NEW.is_sample, false) THEN
    RETURN NULL;
  END IF;
  IF TG_OP = 'INSERT' THEN
    -- Sem usuário logado = criada por formulário, anúncio, agente ou integração. Com usuário logado = alguém criou
    -- já colocando outra pessoa como responsável (fn_notify_user_v1 ignora quem criou para si mesmo).
    IF public.current_user_id() IS NULL THEN
      PERFORM public.fn_notify_user_v1(NEW.organization_id, NEW.owner_user_id, 'opportunity_auto_created',
        'Nova oportunidade para você', NEW.title, 'opportunity', NEW.id);
    ELSE
      PERFORM public.fn_notify_user_v1(NEW.organization_id, NEW.owner_user_id, 'opportunity_assigned',
        'Oportunidade passada para você', NEW.title, 'opportunity', NEW.id);
    END IF;
    RETURN NULL;
  END IF;
  IF NEW.owner_user_id IS DISTINCT FROM OLD.owner_user_id THEN
    PERFORM public.fn_notify_user_v1(NEW.organization_id, NEW.owner_user_id, 'opportunity_assigned',
      'Oportunidade passada para você', NEW.title, 'opportunity', NEW.id);
  END IF;
  IF NEW.status::text = 'lost' AND OLD.status IS DISTINCT FROM NEW.status THEN
    PERFORM public.fn_notify_user_v1(NEW.organization_id, NEW.owner_user_id, 'opportunity_lost',
      'Oportunidade perdida', NEW.title, 'opportunity', NEW.id);
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_notify_opportunity_created_v1
  AFTER INSERT ON public.opportunities
  FOR EACH ROW WHEN (NEW.owner_user_id IS NOT NULL)
  EXECUTE FUNCTION public.fn_notify_opportunity_events_v1();
CREATE TRIGGER trg_notify_opportunity_changed_v1
  AFTER UPDATE OF owner_user_id, status ON public.opportunities
  FOR EACH ROW WHEN (NEW.owner_user_id IS DISTINCT FROM OLD.owner_user_id
                     OR (NEW.status::text = 'lost' AND OLD.status IS DISTINCT FROM NEW.status))
  EXECUTE FUNCTION public.fn_notify_opportunity_events_v1();

-- 5. Conversa transferida (manual, rodízio ou primeira atribuição feita por outra pessoa ou pelo sistema).
CREATE OR REPLACE FUNCTION public.fn_notify_thread_assigned_v1()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_contact text;
BEGIN
  IF NEW.to_user_id IS NOT DISTINCT FROM NEW.performed_by_user_id THEN
    RETURN NULL;
  END IF;
  SELECT c.full_name INTO v_contact
    FROM public.message_threads t LEFT JOIN public.contacts c ON c.id = t.contact_id
   WHERE t.id = NEW.thread_id;
  PERFORM public.fn_notify_user_v1(NEW.organization_id, NEW.to_user_id, 'thread_assigned',
    'Conversa transferida para você', coalesce(v_contact, 'Conversa sem contato'), 'message_thread', NEW.thread_id);
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_notify_thread_assigned_v1
  AFTER INSERT ON public.thread_assignment_history
  FOR EACH ROW WHEN (NEW.action_type IN ('manual_assignment', 'round_robin', 'initial_assignment') AND NEW.to_user_id IS NOT NULL)
  EXECUTE FUNCTION public.fn_notify_thread_assigned_v1();

-- 6. Assinatura: concluída → responsável pela oportunidade (sem ele, quem enviou); cancelada → quem enviou.
CREATE OR REPLACE FUNCTION public.fn_notify_signature_v1()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_owner uuid;
  v_contact text;
  v_body text;
BEGIN
  SELECT o.owner_user_id INTO v_owner FROM public.opportunities o WHERE o.id = NEW.opportunity_id;
  SELECT c.full_name INTO v_contact FROM public.contacts c WHERE c.id = NEW.contact_id;
  v_body := concat_ws(' · ', v_contact, NEW.template_name);
  IF NEW.status = 'completed' THEN
    PERFORM public.fn_notify_user_v1(NEW.organization_id, coalesce(v_owner, NEW.created_by), 'signature_completed',
      'Contrato assinado por todos', v_body,
      CASE WHEN NEW.opportunity_id IS NOT NULL THEN 'opportunity' ELSE 'contact' END, coalesce(NEW.opportunity_id, NEW.contact_id));
  ELSE
    PERFORM public.fn_notify_user_v1(NEW.organization_id, NEW.created_by, 'signature_failed',
      'Assinatura cancelada', concat_ws(' · ', v_body, NEW.last_error),
      CASE WHEN NEW.opportunity_id IS NOT NULL THEN 'opportunity' ELSE 'contact' END, coalesce(NEW.opportunity_id, NEW.contact_id));
  END IF;
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_notify_signature_v1
  AFTER UPDATE OF status ON public.signature_requests
  FOR EACH ROW WHEN (NEW.status IN ('completed', 'cancelled') AND OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.fn_notify_signature_v1();

-- 7. Ligação recebida perdida → pessoa da ligação.
CREATE OR REPLACE FUNCTION public.fn_notify_call_missed_v1()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_contact text;
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.result IS NOT DISTINCT FROM NEW.result THEN
    RETURN NULL;
  END IF;
  SELECT c.full_name INTO v_contact FROM public.contacts c WHERE c.id = NEW.contact_id;
  PERFORM public.fn_notify_user_v1(NEW.organization_id, coalesce(NEW.user_id, NEW.current_agent_user_id), 'call_missed',
    'Ligação perdida', coalesce(v_contact, NEW.from_number),
    CASE WHEN NEW.contact_id IS NOT NULL THEN 'contact' END, NEW.contact_id);
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_notify_call_missed_v1
  AFTER INSERT OR UPDATE OF result ON public.calls
  FOR EACH ROW WHEN (NEW.direction = 'incoming' AND NEW.result = 'missed' AND NEW.deleted_at IS NULL)
  EXECUTE FUNCTION public.fn_notify_call_missed_v1();

-- 8. Mensagem agendada que falhou 3 vezes → responsável pela conversa (sem ele, dono do contato).
CREATE OR REPLACE FUNCTION public.fn_notify_scheduled_message_failed_v1()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid;
  v_contact text;
BEGIN
  SELECT t.assigned_user_id INTO v_user FROM public.message_threads t WHERE t.id = NEW.thread_id;
  SELECT coalesce(v_user, c.owner_user_id), c.full_name INTO v_user, v_contact FROM public.contacts c WHERE c.id = NEW.contact_id;
  PERFORM public.fn_notify_user_v1(NEW.organization_id, v_user, 'scheduled_message_failed',
    'Mensagem agendada não enviada', concat_ws(' · ', v_contact, NEW.error_message),
    CASE WHEN NEW.thread_id IS NOT NULL THEN 'message_thread' ELSE 'contact' END, coalesce(NEW.thread_id, NEW.contact_id));
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_notify_scheduled_message_failed_v1
  AFTER UPDATE OF status ON public.scheduled_messages
  FOR EACH ROW WHEN (NEW.status = 'failed' AND OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION public.fn_notify_scheduled_message_failed_v1();

-- 9. Administração: bloqueio de compliance e template rejeitado → admins.
CREATE OR REPLACE FUNCTION public.fn_notify_compliance_block_v1()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.fn_notify_org_admins_v1(NEW.organization_id, 'compliance_block',
    'Envio bloqueado pela regra da Meta', concat_ws(' · ', NEW.template_name, NEW.block_reason),
    CASE WHEN NEW.thread_id IS NOT NULL THEN 'message_thread' WHEN NEW.contact_id IS NOT NULL THEN 'contact' END,
    coalesce(NEW.thread_id, NEW.contact_id));
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_notify_compliance_block_v1
  AFTER INSERT ON public.compliance_blocks
  FOR EACH ROW EXECUTE FUNCTION public.fn_notify_compliance_block_v1();

CREATE OR REPLACE FUNCTION public.fn_notify_template_rejected_v1()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status IS NOT DISTINCT FROM NEW.status THEN
    RETURN NULL;
  END IF;
  PERFORM public.fn_notify_org_admins_v1(NEW.organization_id, 'template_rejected',
    'Template rejeitado pela Meta', concat_ws(' · ', coalesce(NEW.meta_template_name, NEW.friendly_name), NEW.rejection_reason),
    NULL, NULL);
  RETURN NULL;
END;
$$;

CREATE TRIGGER trg_notify_template_rejected_v1
  AFTER INSERT OR UPDATE OF status ON public.whatsapp_templates
  FOR EACH ROW WHEN (NEW.status = 'rejected')
  EXECUTE FUNCTION public.fn_notify_template_rejected_v1();

REVOKE ALL ON FUNCTION public.fn_notify_opportunity_events_v1(), public.fn_notify_thread_assigned_v1(),
  public.fn_notify_signature_v1(), public.fn_notify_call_missed_v1(), public.fn_notify_scheduled_message_failed_v1(),
  public.fn_notify_compliance_block_v1(), public.fn_notify_template_rejected_v1() FROM PUBLIC, anon, authenticated;

SELECT pg_notify('pgrst', 'reload schema');
