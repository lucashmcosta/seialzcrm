-- Avisos da integração Nammux na central de notificações. Módulo próprio (module_key integration:nammux): a central
-- não conhece o Nammux; esta migration registra os avisos no catálogo e os gatilhos que os gravam
-- (contrato em docs/modules/widgets/README.md, seção Notificações). Cada interruptor só aparece com a flag da
-- funcionalidade ligada para a org (integration_feature_flags).
-- Todos vão para o responsável pela oportunidade (sem oportunidade, dono do contato).
-- Rollback: supabase/rollback/20261222140100_nammux_notifications_DOWN.sql

INSERT INTO public.notification_types (key, codes, group_key, label, description, default_enabled, audience, sort_order, followable, module_key, module_label) VALUES
  ('nammux_aviso_revisao', '{nammux_notice_review}', 'modulo', 'Aviso ao cliente aguardando aprovação',
     'Aviso automático que precisa de aprovação ou revisão antes de ir para o cliente.', true, 'iflag:nammux_notices', 810, true,
     'integration:nammux', 'Nammux'),
  ('nammux_movimentacao', '{nammux_process_movement}', 'modulo', 'Movimentação do processo', NULL, false,
     'iflag:nammux_agent_movements', 820, true, 'integration:nammux', 'Nammux'),
  ('nammux_entrevista', '{nammux_interview_request}', 'modulo', 'Pedido de entrevista', NULL, false,
     'iflag:nammux_interview_scheduling', 830, true, 'integration:nammux', 'Nammux');

-- Responsável: dono da oportunidade; sem ela, dono do contato.
CREATE OR REPLACE FUNCTION public.fn_nammux_notify_owner_v1(
  _organization_id uuid, _opportunity_id uuid, _contact_id uuid, _type text, _title text, _body text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid;
  v_contact text;
BEGIN
  SELECT o.owner_user_id INTO v_user FROM public.opportunities o WHERE o.id = _opportunity_id;
  SELECT coalesce(v_user, c.owner_user_id), c.full_name INTO v_user, v_contact FROM public.contacts c WHERE c.id = _contact_id;
  PERFORM public.fn_notify_user_v1(_organization_id, v_user, _type, _title, concat_ws(' · ', v_contact, _body),
    CASE WHEN _opportunity_id IS NOT NULL THEN 'opportunity' WHEN _contact_id IS NOT NULL THEN 'contact' END,
    coalesce(_opportunity_id, _contact_id));
END;
$$;
REVOKE ALL ON FUNCTION public.fn_nammux_notify_owner_v1(uuid, uuid, uuid, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_nammux_notify_owner_v1(uuid, uuid, uuid, text, text, text) TO service_role;

-- Aviso ao cliente parado em aprovação ou revisão.
CREATE OR REPLACE FUNCTION public.fn_nammux_notify_notice_review_v1()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND OLD.status IS NOT DISTINCT FROM NEW.status THEN
    RETURN NULL;
  END IF;
  PERFORM public.fn_nammux_notify_owner_v1(NEW.organization_id, NEW.opportunity_id, NEW.contact_id, 'nammux_notice_review',
    CASE WHEN NEW.status = 'needs_review' THEN 'Aviso ao cliente precisa de revisão' ELSE 'Aviso ao cliente aguardando aprovação' END,
    NEW.kind);
  RETURN NULL;
END;
$$;
CREATE TRIGGER trg_nammux_notify_notice_review_v1
  AFTER INSERT OR UPDATE OF status ON public.nammux_notices
  FOR EACH ROW WHEN (NEW.status IN ('pending_approval', 'needs_review'))
  EXECUTE FUNCTION public.fn_nammux_notify_notice_review_v1();

-- Movimentação do processo marcada para avisar (notify = true).
CREATE OR REPLACE FUNCTION public.fn_nammux_notify_movement_v1()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_contact uuid;
BEGIN
  SELECT o.contact_id INTO v_contact FROM public.opportunities o WHERE o.id = NEW.opportunity_id;
  PERFORM public.fn_nammux_notify_owner_v1(NEW.organization_id, NEW.opportunity_id, v_contact, 'nammux_process_movement',
    'Movimentação no processo', left(NEW.text, 200));
  RETURN NULL;
END;
$$;
CREATE TRIGGER trg_nammux_notify_movement_v1
  AFTER INSERT ON public.nammux_process_movements
  FOR EACH ROW WHEN (NEW.notify)
  EXECUTE FUNCTION public.fn_nammux_notify_movement_v1();

-- Pedido de entrevista novo.
CREATE OR REPLACE FUNCTION public.fn_nammux_notify_interview_v1()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.fn_nammux_notify_owner_v1(NEW.organization_id, NEW.opportunity_id, NEW.contact_id, 'nammux_interview_request',
    'Pedido de entrevista',
    to_char(NEW.requested_start_at AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY HH24:MI'));
  RETURN NULL;
END;
$$;
CREATE TRIGGER trg_nammux_notify_interview_v1
  AFTER INSERT ON public.nammux_interview_requests
  FOR EACH ROW EXECUTE FUNCTION public.fn_nammux_notify_interview_v1();

REVOKE ALL ON FUNCTION public.fn_nammux_notify_notice_review_v1(), public.fn_nammux_notify_movement_v1(),
  public.fn_nammux_notify_interview_v1() FROM PUBLIC, anon, authenticated;

SELECT pg_notify('pgrst', 'reload schema');
