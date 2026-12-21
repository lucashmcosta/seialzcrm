-- Definição de public.fn_cadence_prepare_send em PRODUÇÃO (pg_get_functiondef, 21/12/2026; última migração 20261216120100).
-- Usada para testar a migração 20261221120000 contra a função real, não contra um recorte.
CREATE OR REPLACE FUNCTION public.fn_cadence_prepare_send(p_send_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  s cadence_sends%ROWTYPE;
  st cadence_steps%ROWTYPE;
  e cadence_enrollments%ROWTYPE;
  r record;
  v_contact record;
  v_opp record;
  v_tpl record;
  v_next timestamptz;
  v_count integer;
  v_oldest timestamptz;
  v_endpoint uuid;
  v_tpl_provider text;
  v_tpl_integration uuid;
  v_thread uuid;
  v_email_tpl record;
  v_settings record;
BEGIN
  SELECT * INTO s FROM cadence_sends WHERE id = p_send_id AND status = 'sending' FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('action', 'gone'); END IF;
  SELECT * INTO e FROM cadence_enrollments WHERE id = s.enrollment_id;
  SELECT * INTO st FROM cadence_steps WHERE id = s.step_id;
  SELECT * INTO r FROM fn_cadence_rules(e.cadence_id);

  IF st.id IS NULL THEN
    UPDATE cadence_sends SET status = 'skipped', result_reason = 'passo removido da régua', updated_at = now() WHERE id = s.id;
    RETURN jsonb_build_object('action', 'skipped', 'reason', 'passo removido da régua');
  END IF;

  SELECT id, do_not_contact, deleted_at, phone, email, email_invalid_at, owner_user_id INTO v_contact FROM contacts WHERE id = s.contact_id;
  IF v_contact.id IS NULL OR v_contact.deleted_at IS NOT NULL OR v_contact.do_not_contact IS TRUE THEN
    UPDATE cadence_sends SET status = 'cancelled', result_reason = 'não contatar', updated_at = now() WHERE id = s.id;
    PERFORM fn_cadence_end_enrollment(e.id, 'cancelled', 'não contatar');
    RETURN jsonb_build_object('action', 'cancelled', 'reason', 'não contatar');
  END IF;
  SELECT id, status, deleted_at, owner_user_id INTO v_opp FROM opportunities WHERE id = s.opportunity_id;
  IF v_opp.id IS NULL OR v_opp.deleted_at IS NOT NULL OR v_opp.status <> 'open' THEN
    UPDATE cadence_sends SET status = 'cancelled', result_reason = 'oportunidade não está aberta', updated_at = now() WHERE id = s.id;
    PERFORM fn_cadence_end_enrollment(e.id, 'cancelled', 'oportunidade não está aberta');
    RETURN jsonb_build_object('action', 'cancelled', 'reason', 'oportunidade não está aberta');
  END IF;

  -- Ramo: condição por campo, lida agora (o campo pode ter sido preenchido depois da inscrição).
  IF NOT fn_cadence_condition_ok(st.condition, s.opportunity_id, s.contact_id) THEN
    UPDATE cadence_sends SET status = 'skipped', result_reason = 'condição do passo não atendida', updated_at = now() WHERE id = s.id;
    RETURN jsonb_build_object('action', 'skipped', 'reason', 'condição do passo não atendida');
  END IF;

  -- Passo marcado por uma data de campo: recalcula com o valor atual do campo.
  IF st.timing = 'field_date' THEN
    v_next := fn_cadence_step_at(st.id, s.opportunity_id, s.contact_id, e.enrolled_at, r.windows, r.tz);
    IF v_next IS NULL THEN
      UPDATE cadence_sends SET status = 'skipped', result_reason = 'campo de data vazio', updated_at = now() WHERE id = s.id;
      RETURN jsonb_build_object('action', 'skipped', 'reason', 'campo de data vazio');
    END IF;
    IF v_next > now() + interval '1 minute' THEN
      UPDATE cadence_sends SET status = 'pending', scheduled_at = v_next, updated_at = now() WHERE id = s.id;
      RETURN jsonb_build_object('action', 'rescheduled', 'reason', 'aguardando a data do campo', 'scheduled_at', v_next);
    END IF;
    IF v_next < now() - interval '1 day' THEN
      UPDATE cadence_sends SET status = 'skipped', result_reason = 'a data do campo já passou', updated_at = now() WHERE id = s.id;
      RETURN jsonb_build_object('action', 'skipped', 'reason', 'a data do campo já passou');
    END IF;
  END IF;

  IF NOT st.ignore_send_window THEN
    v_next := fn_cadence_window_at(now(), r.windows, r.tz);
    IF v_next > now() + interval '1 minute' THEN
      UPDATE cadence_sends SET status = 'pending', scheduled_at = v_next, updated_at = now() WHERE id = s.id;
      RETURN jsonb_build_object('action', 'rescheduled', 'reason', 'fora da janela de envio', 'scheduled_at', v_next);
    END IF;
  END IF;

  IF st.kind = 'task' THEN
    RETURN jsonb_build_object('action', 'send', 'kind', 'task',
      'organization_id', s.organization_id, 'contact_id', s.contact_id, 'opportunity_id', s.opportunity_id,
      'assigned_user_id', coalesce(v_opp.owner_user_id, v_contact.owner_user_id),
      'task_title', st.task_title, 'task_description', st.task_description,
      'task_due_minutes', st.task_due_minutes, 'task_priority', st.task_priority);
  END IF;

  -- Comum a WhatsApp e e-mail: aceite de marketing, repetição em 7 dias, limite diário e semanal.
  IF st.kind = 'whatsapp_template' THEN
    SELECT id, status, is_active INTO v_tpl FROM whatsapp_templates WHERE id = st.template_id AND organization_id = s.organization_id;
    IF v_tpl.id IS NULL OR v_tpl.status <> 'approved' OR v_tpl.is_active IS FALSE THEN
      UPDATE cadence_sends SET status = 'failed', result_reason = 'template não aprovado ou desativado', updated_at = now() WHERE id = s.id;
      RETURN jsonb_build_object('action', 'failed', 'reason', 'template não aprovado ou desativado');
    END IF;
    IF coalesce(v_contact.phone, '') = '' THEN
      UPDATE cadence_sends SET status = 'skipped', result_reason = 'contato sem telefone', updated_at = now() WHERE id = s.id;
      RETURN jsonb_build_object('action', 'skipped', 'reason', 'contato sem telefone');
    END IF;
  ELSE
    SELECT id, is_marketing, deleted_at INTO v_email_tpl FROM email_templates WHERE id = st.email_template_id AND organization_id = s.organization_id;
    IF v_email_tpl.id IS NULL OR v_email_tpl.deleted_at IS NOT NULL THEN
      UPDATE cadence_sends SET status = 'failed', result_reason = 'modelo de e-mail removido', updated_at = now() WHERE id = s.id;
      RETURN jsonb_build_object('action', 'failed', 'reason', 'modelo de e-mail removido');
    END IF;
    SELECT status, from_email INTO v_settings FROM organization_email_settings WHERE organization_id = s.organization_id;
    IF v_settings.status IS DISTINCT FROM 'connected' OR coalesce(v_settings.from_email, '') = '' THEN
      UPDATE cadence_sends SET status = 'failed', result_reason = 'e-mail da organização não conectado', updated_at = now() WHERE id = s.id;
      RETURN jsonb_build_object('action', 'failed', 'reason', 'e-mail da organização não conectado');
    END IF;
    IF coalesce(v_contact.email, '') = '' THEN
      UPDATE cadence_sends SET status = 'skipped', result_reason = 'contato sem e-mail', updated_at = now() WHERE id = s.id;
      RETURN jsonb_build_object('action', 'skipped', 'reason', 'contato sem e-mail');
    END IF;
    IF v_contact.email_invalid_at IS NOT NULL THEN
      UPDATE cadence_sends SET status = 'skipped', result_reason = 'e-mail do contato inválido (devolvido ou spam)', updated_at = now() WHERE id = s.id;
      RETURN jsonb_build_object('action', 'skipped', 'reason', 'e-mail do contato inválido (devolvido ou spam)');
    END IF;
  END IF;

  IF st.is_marketing AND NOT fn_contact_marketing_allowed(s.contact_id, CASE WHEN st.kind = 'email' THEN 'email' ELSE 'whatsapp' END) THEN
    UPDATE cadence_sends SET status = 'skipped', result_reason = 'sem aceite de marketing', updated_at = now() WHERE id = s.id;
    RETURN jsonb_build_object('action', 'skipped', 'reason', 'sem aceite de marketing');
  END IF;

  IF st.kind = 'whatsapp_template' AND EXISTS (SELECT 1 FROM cadence_sends x WHERE x.contact_id = s.contact_id AND x.status = 'sent'
             AND x.template_id = st.template_id AND x.sent_at > now() - interval '7 days') THEN
    UPDATE cadence_sends SET status = 'skipped', result_reason = 'mesmo template enviado nos últimos 7 dias', updated_at = now() WHERE id = s.id;
    RETURN jsonb_build_object('action', 'skipped', 'reason', 'mesmo template enviado nos últimos 7 dias');
  END IF;
  IF st.kind = 'email' AND EXISTS (SELECT 1 FROM email_messages x WHERE x.contact_id = s.contact_id AND x.template_id = st.email_template_id
             AND x.status NOT IN ('failed', 'queued') AND x.created_at > now() - interval '7 days') THEN
    UPDATE cadence_sends SET status = 'skipped', result_reason = 'mesmo modelo de e-mail enviado nos últimos 7 dias', updated_at = now() WHERE id = s.id;
    RETURN jsonb_build_object('action', 'skipped', 'reason', 'mesmo modelo de e-mail enviado nos últimos 7 dias');
  END IF;

  SELECT count(*) INTO v_count FROM cadence_sends x
  WHERE x.organization_id = s.organization_id AND x.status = 'sent' AND x.kind IN ('whatsapp_template', 'email')
    AND x.sent_at >= (date_trunc('day', now() AT TIME ZONE r.tz) AT TIME ZONE r.tz);
  IF v_count >= r.daily_limit THEN
    v_next := fn_cadence_window_at((date_trunc('day', now() AT TIME ZONE r.tz) + interval '1 day') AT TIME ZONE r.tz, r.windows, r.tz);
    UPDATE cadence_sends SET status = 'pending', scheduled_at = v_next, updated_at = now() WHERE id = s.id;
    RETURN jsonb_build_object('action', 'rescheduled', 'reason', 'limite diário de envios da organização', 'scheduled_at', v_next);
  END IF;

  IF st.is_marketing THEN
    SELECT count(*), min(x.sent_at) INTO v_count, v_oldest FROM (
      SELECT sent_at FROM cadence_sends WHERE contact_id = s.contact_id AND status = 'sent' AND is_marketing
        AND sent_at > now() - interval '7 days' ORDER BY sent_at DESC LIMIT greatest(r.weekly_limit, 1)) x;
    IF v_count >= r.weekly_limit THEN
      v_next := CASE WHEN r.weekly_limit = 0 THEN NULL ELSE fn_cadence_window_at(v_oldest + interval '7 days', r.windows, r.tz) END;
      IF v_next IS NULL THEN
        UPDATE cadence_sends SET status = 'skipped', result_reason = 'limite semanal de marketing é zero', updated_at = now() WHERE id = s.id;
        RETURN jsonb_build_object('action', 'skipped', 'reason', 'limite semanal de marketing é zero');
      END IF;
      UPDATE cadence_sends SET status = 'pending', scheduled_at = v_next, updated_at = now() WHERE id = s.id;
      RETURN jsonb_build_object('action', 'rescheduled', 'reason', 'limite semanal de marketing do contato', 'scheduled_at', v_next);
    END IF;
  END IF;

  IF st.kind = 'email' THEN
    RETURN jsonb_build_object('action', 'send', 'kind', 'email',
      'organization_id', s.organization_id, 'contact_id', s.contact_id, 'opportunity_id', s.opportunity_id,
      'owner_user_id', v_opp.owner_user_id, 'email_template_id', st.email_template_id, 'to_email', v_contact.email,
      'is_marketing', st.is_marketing);
  END IF;

  -- WhatsApp: número comercial ativo do mesmo provedor (e integração) do template.
  SELECT provider, organization_integration_id INTO v_tpl_provider, v_tpl_integration FROM whatsapp_templates WHERE id = st.template_id;
  SELECT ce.id INTO v_endpoint
  FROM communication_endpoints ce
  LEFT JOIN messaging_lines l ON l.active_endpoint_id = ce.id AND l.organization_id = ce.organization_id
    AND l.key = 'commercial' AND l.channel = 'whatsapp'
  LEFT JOIN LATERAL (
    SELECT max(t.updated_at) AS ts FROM message_threads t
    WHERE t.contact_id = s.contact_id AND t.primary_endpoint_id = ce.id AND t.merged_into_thread_id IS NULL
  ) ct ON true
  WHERE ce.organization_id = s.organization_id AND ce.is_active AND ce.channel = 'whatsapp' AND ce.purpose = 'commercial'
    AND ce.provider = v_tpl_provider
    AND (v_tpl_integration IS NULL OR ce.organization_integration_id = v_tpl_integration)
  ORDER BY (l.id IS NOT NULL) DESC, ct.ts DESC NULLS LAST, ce.created_at
  LIMIT 1;
  IF v_endpoint IS NULL THEN
    UPDATE cadence_sends SET status = 'failed', result_reason = 'nenhum WhatsApp comercial ativo do mesmo provedor do template', updated_at = now() WHERE id = s.id;
    RETURN jsonb_build_object('action', 'failed', 'reason', 'nenhum WhatsApp comercial ativo do mesmo provedor do template');
  END IF;
  SELECT t.id INTO v_thread FROM message_threads t
  WHERE t.organization_id = s.organization_id AND t.contact_id = s.contact_id AND t.channel = 'whatsapp'
    AND t.merged_into_thread_id IS NULL AND t.primary_endpoint_id = v_endpoint
  ORDER BY t.updated_at DESC LIMIT 1;

  UPDATE cadence_sends SET template_id = st.template_id, updated_at = now() WHERE id = s.id;
  RETURN jsonb_build_object('action', 'send', 'kind', 'whatsapp_template',
    'organization_id', s.organization_id, 'contact_id', s.contact_id, 'opportunity_id', s.opportunity_id,
    'owner_user_id', v_opp.owner_user_id, 'template_id', st.template_id, 'template_variables', st.template_variables,
    'endpoint_id', v_endpoint, 'thread_id', v_thread);
END $function$
;
