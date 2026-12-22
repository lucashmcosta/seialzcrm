-- Rollback de 20261222140000_notification_producers.sql (rodar antes o de 20261222140100, se aplicado).
-- Avisos já gravados ficam; preferências dos interruptores removidos são apagadas (FK em cascata).
BEGIN;
DROP TRIGGER IF EXISTS trg_notify_opportunity_created_v1 ON public.opportunities;
DROP TRIGGER IF EXISTS trg_notify_opportunity_changed_v1 ON public.opportunities;
DROP TRIGGER IF EXISTS trg_notify_thread_assigned_v1 ON public.thread_assignment_history;
DROP TRIGGER IF EXISTS trg_notify_signature_v1 ON public.signature_requests;
DROP TRIGGER IF EXISTS trg_notify_call_missed_v1 ON public.calls;
DROP TRIGGER IF EXISTS trg_notify_scheduled_message_failed_v1 ON public.scheduled_messages;
DROP TRIGGER IF EXISTS trg_notify_compliance_block_v1 ON public.compliance_blocks;
DROP TRIGGER IF EXISTS trg_notify_template_rejected_v1 ON public.whatsapp_templates;
DROP FUNCTION IF EXISTS public.fn_notify_opportunity_events_v1(), public.fn_notify_thread_assigned_v1(),
  public.fn_notify_signature_v1(), public.fn_notify_call_missed_v1(), public.fn_notify_scheduled_message_failed_v1(),
  public.fn_notify_compliance_block_v1(), public.fn_notify_template_rejected_v1();
DROP FUNCTION IF EXISTS public.fn_notify_org_admins_v1(uuid, text, text, text, text, uuid);
DROP FUNCTION IF EXISTS public.fn_notify_user_v1(uuid, uuid, text, text, text, text, uuid);
DELETE FROM public.notification_types WHERE key IN ('oportunidade_minha', 'oportunidade_automatica', 'oportunidade_perdida',
  'mensagem_agendada_falhou', 'contrato_assinado', 'assinatura_falhou', 'ligacao_perdida', 'bloqueio_compliance', 'template_rejeitado');
-- audience volta sem iflag (só se nenhuma linha usar)
CREATE OR REPLACE FUNCTION public.fn_notification_audience_ok_v1(_organization_id uuid, _audience text)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF _audience = 'all' THEN RETURN true;
  ELSIF _audience = 'admins' THEN RETURN public.is_org_system_admin(_organization_id);
  ELSIF _audience LIKE 'module:%' THEN
    RETURN EXISTS (SELECT 1 FROM public.organization_widgets w
                    WHERE w.organization_id = _organization_id AND w.widget_key = substr(_audience, 8) AND w.is_enabled);
  ELSIF _audience LIKE 'flag:%' THEN
    RETURN EXISTS (SELECT 1 FROM public.feature_flags f
                    WHERE f.name = substr(_audience, 6) AND f.is_enabled
                      AND (coalesce(cardinality(f.organization_ids), 0) = 0 OR _organization_id = ANY (f.organization_ids)));
  END IF;
  RETURN false;
END $$;
ALTER TABLE public.notification_types DROP CONSTRAINT notification_types_audience_check;
ALTER TABLE public.notification_types ADD CONSTRAINT notification_types_audience_check
  CHECK (audience ~ '^(all|admins|module:[a-z0-9_]+|flag:[a-z0-9_]+)$');
SELECT pg_notify('pgrst', 'reload schema');
COMMIT;
