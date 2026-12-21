-- Migração 20261221120000 contra a fn_cadence_prepare_send REAL: os passos que NÃO são e-mail ficam iguais.
-- WhatsApp chegando ao envio (com número comercial ativo) e marcado como marketing, tarefa e um tipo desconhecido,
-- numa sessão nova; a migração e o DOWN aplicados duas vezes. Casos da reauditoria da Fase 1.
-- psql -d BANCO_DESCARTAVEL -v ON_ERROR_STOP=1 -f supabase/tests/email_templates_html_regua_outros.sql
\set QUIET on
\ir fixtures/cadence_prepare_stub.sql
\ir fixtures/fn_cadence_prepare_send_prod.sql
DO $$ BEGIN IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF; END $$;

INSERT INTO cadence_enrollments VALUES ('00000000-0000-0000-0000-000000000e01', null, now());
INSERT INTO contacts VALUES ('00000000-0000-0000-0000-0000000000c1', false, null, '+5511999999999', 'ana@exemplo.com.br', null, null);
INSERT INTO opportunities VALUES ('00000000-0000-0000-0000-0000000000d1', 'open', null, null);
INSERT INTO whatsapp_templates VALUES ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000a1', 'approved', true, 'meta', null);
INSERT INTO communication_endpoints VALUES ('00000000-0000-0000-0000-0000000000aa','00000000-0000-0000-0000-0000000000a1',true,'whatsapp','commercial','meta',null,now());
INSERT INTO email_templates (id, organization_id, name, subject, body, is_marketing) VALUES
  ('00000000-0000-0000-0000-0000000000e7', '00000000-0000-0000-0000-0000000000a1', 'Modelo', 'Oi', 'Texto', true);
INSERT INTO organization_email_settings VALUES ('00000000-0000-0000-0000-0000000000a1', 'connected', 'contato@exemplo.com.br');
INSERT INTO cadence_steps (id, kind, is_marketing, timing, ignore_send_window, template_id, email_template_id, task_title) VALUES
  ('00000000-0000-0000-0000-0000000000b1', 'whatsapp_template', true, 'delay', true, '00000000-0000-0000-0000-0000000000f1', null, null),
  ('00000000-0000-0000-0000-0000000000b3', 'task', false, 'delay', true, null, null, 'Ligar'),
  ('00000000-0000-0000-0000-0000000000b4', 'sms', false, 'delay', true, null, '00000000-0000-0000-0000-0000000000e7', null);
INSERT INTO cadence_sends (id, organization_id, enrollment_id, step_id, contact_id, opportunity_id, kind, status, is_marketing) VALUES
  ('00000000-0000-0000-0000-000000000501', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000e01', '00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000d1', 'whatsapp_template', 'sending', true),
  ('00000000-0000-0000-0000-000000000503', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000e01', '00000000-0000-0000-0000-0000000000b3', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000d1', 'task', 'sending', false),
  ('00000000-0000-0000-0000-000000000504', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000e01', '00000000-0000-0000-0000-0000000000b4', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000d1', 'sms', 'sending', false);

CREATE TABLE antes AS SELECT fn_cadence_prepare_send('00000000-0000-0000-0000-000000000501') AS whatsapp,
                             fn_cadence_prepare_send('00000000-0000-0000-0000-000000000503') AS tarefa,
                             fn_cadence_prepare_send('00000000-0000-0000-0000-000000000504') AS outro;
CREATE TABLE marcas_antes AS SELECT id, is_marketing FROM cadence_sends;
UPDATE cadence_sends SET status = 'sending';

\ir ../migrations/20261221120000_email_templates_html.sql
\ir ../migrations/20261221120000_email_templates_html.sql

\c
CREATE FUNCTION pg_temp.assert(ok boolean, message text) RETURNS void LANGUAGE plpgsql AS $$BEGIN IF ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'FAIL: %',message; END IF; END$$;
SELECT pg_temp.assert((SELECT whatsapp->>'action' = 'send' FROM antes), 'o WhatsApp do teste chega mesmo ao envio');
SELECT pg_temp.assert(fn_cadence_prepare_send('00000000-0000-0000-0000-000000000501') = (SELECT whatsapp FROM antes), 'WhatsApp de marketing (envio): igual, sessão nova');
SELECT pg_temp.assert(fn_cadence_prepare_send('00000000-0000-0000-0000-000000000503') = (SELECT tarefa FROM antes), 'tarefa: igual');
SELECT pg_temp.assert(fn_cadence_prepare_send('00000000-0000-0000-0000-000000000504') = (SELECT outro FROM antes), 'tipo desconhecido: igual');
SELECT pg_temp.assert((SELECT bool_and(a.is_marketing = c.is_marketing) FROM marcas_antes a JOIN cadence_sends c USING (id)), 'nenhuma marca de marketing mudou');

\ir ../rollback/20261221120000_email_templates_html_DOWN.sql
\ir ../rollback/20261221120000_email_templates_html_DOWN.sql
SELECT pg_temp.assert(position('vale o mais restritivo' in pg_get_functiondef('fn_cadence_prepare_send(uuid)'::regprocedure)) = 0, 'DOWN (duas vezes) remove o trecho');
SELECT 'email_templates_html_regua_outros: OK' AS resultado;
