-- Migração 20261221120000 contra a fn_cadence_prepare_send REAL de produção (fixture), não um recorte.
-- A auditoria da Fase 1 achou que a primeira versão quebrava todo passo de WhatsApp ("record v_email_tpl is not
-- assigned yet"); o recorte antigo não pegava porque sempre atribuía a variável.
-- psql -d BANCO_DESCARTAVEL -v ON_ERROR_STOP=1 -f supabase/tests/email_templates_html_regua.sql
\set QUIET on
\ir fixtures/cadence_prepare_stub.sql
\ir fixtures/fn_cadence_prepare_send_prod.sql
DO $$ BEGIN IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF; END $$;

INSERT INTO cadence_enrollments VALUES ('00000000-0000-0000-0000-000000000e01', null, now());
INSERT INTO contacts VALUES ('00000000-0000-0000-0000-0000000000c1', false, null, '+5511999999999', 'ana@exemplo.com.br', null, null);
INSERT INTO opportunities VALUES ('00000000-0000-0000-0000-0000000000d1', 'open', null, null);
INSERT INTO whatsapp_templates VALUES ('00000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000a1', 'approved', true, 'meta', null);
INSERT INTO email_templates (id, organization_id, name, subject, body, is_marketing) VALUES
  ('00000000-0000-0000-0000-0000000000e7', '00000000-0000-0000-0000-0000000000a1', 'Modelo', 'Oi', 'Texto', false);
INSERT INTO organization_email_settings VALUES ('00000000-0000-0000-0000-0000000000a1', 'connected', 'contato@exemplo.com.br');
INSERT INTO cadence_steps (id, kind, is_marketing, timing, ignore_send_window, template_id, email_template_id) VALUES
  ('00000000-0000-0000-0000-0000000000b1', 'whatsapp_template', false, 'delay', true, '00000000-0000-0000-0000-0000000000f1', null),
  ('00000000-0000-0000-0000-0000000000b2', 'email', false, 'delay', true, null, '00000000-0000-0000-0000-0000000000e7');
INSERT INTO cadence_sends (id, organization_id, enrollment_id, step_id, contact_id, opportunity_id, kind, status, is_marketing) VALUES
  ('00000000-0000-0000-0000-000000000501', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000e01', '00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000d1', 'whatsapp_template', 'sending', false),
  ('00000000-0000-0000-0000-000000000502', '00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000e01', '00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000d1', 'email', 'sending', false);

-- Resultado de ANTES da migração (função de produção intacta)
CREATE TABLE antes AS SELECT fn_cadence_prepare_send('00000000-0000-0000-0000-000000000501') AS whatsapp,
                             fn_cadence_prepare_send('00000000-0000-0000-0000-000000000502') AS email;
UPDATE cadence_sends SET status = 'sending';

\ir ../migrations/20261221120000_email_templates_html.sql

-- Sessão NOVA, e o WhatsApp primeiro (sem plano em cache de uma chamada de e-mail).
\c
CREATE FUNCTION pg_temp.assert(ok boolean, message text) RETURNS void LANGUAGE plpgsql AS $$BEGIN IF ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'FAIL: %',message; END IF; END$$;
SELECT pg_temp.assert(fn_cadence_prepare_send('00000000-0000-0000-0000-000000000501') = (SELECT whatsapp FROM antes), 'WhatsApp: igual ao de antes, numa sessão nova');
SELECT pg_temp.assert(fn_cadence_prepare_send('00000000-0000-0000-0000-000000000502') = (SELECT email FROM antes), 'e-mail operacional: igual ao de antes');
SELECT pg_temp.assert((SELECT email->>'action' = 'send' AND email->>'is_marketing' = 'false' FROM antes), 'o caso de e-mail chega mesmo ao envio');

-- Modelo vira marketing depois do passo
UPDATE cadence_sends SET status = 'sending';
UPDATE email_templates SET is_marketing = true;
SELECT set_config('test.aceite', 'nao', false);
SELECT pg_temp.assert(fn_cadence_prepare_send('00000000-0000-0000-0000-000000000502') @> '{"action":"skipped","reason":"sem aceite de marketing"}', 'virou marketing sem aceite: não sai');
SELECT pg_temp.assert((SELECT is_marketing FROM cadence_sends WHERE id = '00000000-0000-0000-0000-000000000502'), 'envio passa a contar como marketing');
UPDATE cadence_sends SET status = 'sending';
SELECT set_config('test.aceite', 'sim', false);
SELECT pg_temp.assert(fn_cadence_prepare_send('00000000-0000-0000-0000-000000000502') @> '{"action":"send","is_marketing":true}', 'virou marketing com aceite: sai como marketing');
-- e o WhatsApp continua igual depois de chamadas de e-mail também
UPDATE cadence_sends SET status = 'sending';
SELECT pg_temp.assert(fn_cadence_prepare_send('00000000-0000-0000-0000-000000000501') = (SELECT whatsapp FROM antes), 'WhatsApp: igual ao de antes, depois de e-mail');

-- Rollback devolve a função de produção byte a byte
\ir ../rollback/20261221120000_email_templates_html_DOWN.sql
CREATE TEMP TABLE prod_def(d text);
\set prod `cat supabase/tests/fixtures/fn_cadence_prepare_send_prod.sql | sed '1,2d;$d'`
SELECT pg_temp.assert(position('vale o mais restritivo' in pg_get_functiondef('fn_cadence_prepare_send(uuid)'::regprocedure)) = 0, 'DOWN remove o trecho');
SELECT pg_temp.assert(rtrim(pg_get_functiondef('fn_cadence_prepare_send(uuid)'::regprocedure), E'\n') = rtrim(:'prod', E'\n'), 'DOWN devolve a função de produção idêntica');
SELECT 'email_templates_html_regua: OK' AS resultado;
