-- HTML próprio nos modelos de e-mail: concessão por coluna, limite de tamanho e o rollback.
-- Postgres descartável (só o necessário do esquema real, de 20261122150000_email_resend.sql):
-- psql -d BANCO_DESCARTAVEL -v ON_ERROR_STOP=1 -f supabase/tests/email_templates_html.sql
DO $$ BEGIN IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
  IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF; END $$;
CREATE TABLE organizations(id uuid PRIMARY KEY);
CREATE TABLE cadence_sends(id uuid PRIMARY KEY, is_marketing boolean, updated_at timestamptz);
CREATE TABLE cadence_steps(id uuid PRIMARY KEY, kind text, is_marketing boolean);
CREATE FUNCTION current_user_id() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT nullif(current_setting('test.user_id',true),'')::uuid$$;
CREATE FUNCTION is_org_system_admin(_org uuid) RETURNS boolean LANGUAGE sql STABLE AS $$SELECT current_user_id() = '00000000-0000-0000-0000-0000000000a1'$$;
CREATE FUNCTION user_has_org_access(_org uuid) RETURNS boolean LANGUAGE sql STABLE AS $$SELECT current_user_id() IS NOT NULL$$;
CREATE FUNCTION fn_contact_marketing_allowed(uuid, text) RETURNS boolean LANGUAGE sql AS $$SELECT coalesce(current_setting('test.aceite', true), '') = 'sim'$$;
-- Recorte de fn_cadence_prepare_send com o mesmo trecho-âncora da função real: aqui só a mecânica da injeção e do
-- rollback. O comportamento na função REAL (WhatsApp e e-mail) está em email_templates_html_regua.sql.
CREATE FUNCTION fn_cadence_prepare_send(p_send_id uuid) RETURNS jsonb LANGUAGE plpgsql AS $function$
DECLARE
  s cadence_sends%ROWTYPE;
  st cadence_steps%ROWTYPE;
  v_email_tpl record;
BEGIN
  SELECT * INTO s FROM cadence_sends WHERE id = p_send_id;
  SELECT * INTO st FROM cadence_steps LIMIT 1;
  SELECT is_marketing INTO v_email_tpl FROM email_templates LIMIT 1;

  IF st.is_marketing AND NOT fn_contact_marketing_allowed(p_send_id, 'email') THEN
    RETURN jsonb_build_object('action', 'skipped', 'reason', 'sem aceite de marketing');
  END IF;
  RETURN jsonb_build_object('action', 'send', 'is_marketing', st.is_marketing);
END $function$;

CREATE TABLE public.email_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(trim(name)) > 0),
  subject text NOT NULL CHECK (length(trim(subject)) > 0),
  body text NOT NULL CHECK (length(trim(body)) > 0),
  is_marketing boolean NOT NULL DEFAULT false,
  created_by uuid, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now(), deleted_at timestamptz
);
ALTER TABLE public.email_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Org members read email_templates" ON public.email_templates FOR SELECT TO authenticated USING (user_has_org_access(organization_id));
CREATE POLICY "Org admins write email_templates" ON public.email_templates
  FOR ALL TO authenticated USING (is_org_system_admin(organization_id)) WITH CHECK (is_org_system_admin(organization_id));
GRANT SELECT, INSERT, UPDATE, DELETE ON public.email_templates TO authenticated;
INSERT INTO organizations VALUES ('00000000-0000-0000-0000-0000000000c7');

\ir ../migrations/20261221120000_email_templates_html.sql
\ir ../migrations/20261221120000_email_templates_html.sql
\ir ../migrations/20261221180000_email_templates_html_source.sql
\ir ../migrations/20261221180000_email_templates_html_source.sql

BEGIN;
CREATE FUNCTION pg_temp.assert(ok boolean, message text) RETURNS void LANGUAGE plpgsql AS $$BEGIN IF ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'FAIL: %',message; END IF; END$$;
CREATE FUNCTION pg_temp.expect_error(q text, pattern text, message text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  BEGIN EXECUTE q; EXCEPTION WHEN OTHERS THEN
    IF SQLERRM LIKE pattern THEN RETURN; END IF;
    RAISE EXCEPTION 'FAIL: % (erro inesperado: %)', message, SQLERRM;
  END;
  RAISE EXCEPTION 'FAIL: % (não deu erro)', message;
END$$;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA pg_temp TO authenticated;

-- ===== A tela de hoje continua funcionando, com os payloads exatos de EmailSettings.tsx =====
SET LOCAL ROLE authenticated;
SELECT set_config('test.user_id', '00000000-0000-0000-0000-0000000000a1', true);
-- criar: { organization_id, name, subject, body, is_marketing, updated_at }
INSERT INTO email_templates (organization_id, name, subject, body, is_marketing, updated_at)
VALUES ('00000000-0000-0000-0000-0000000000c7', 'Boas-vindas', 'Oi {{contact.first_name}}', 'Texto', false, now());
-- editar: o MESMO objeto, inclusive organization_id
UPDATE email_templates SET organization_id = '00000000-0000-0000-0000-0000000000c7', name = 'Boas-vindas 2', subject = 'Oi',
  body = 'Texto 2', is_marketing = true, updated_at = now() WHERE name = 'Boas-vindas';
SELECT pg_temp.assert((SELECT name = 'Boas-vindas 2' AND is_marketing FROM email_templates), 'tela edita');
-- excluir (soft delete): só deleted_at
UPDATE email_templates SET deleted_at = now() WHERE name = 'Boas-vindas 2';
SELECT pg_temp.assert((SELECT deleted_at IS NOT NULL FROM email_templates), 'tela exclui');
-- criar com created_by (a tela não manda hoje, mas a coluna é gravável)
INSERT INTO email_templates (organization_id, name, subject, body, created_by)
VALUES ('00000000-0000-0000-0000-0000000000c7', 'Outro', 'A', 'B', '00000000-0000-0000-0000-0000000000a1');

-- ===== O navegador não grava html, nem no insert nem no update =====
SELECT pg_temp.expect_error($q$INSERT INTO email_templates (organization_id, name, subject, body, html) VALUES ('00000000-0000-0000-0000-0000000000c7','X','A','B','<p>x</p>')$q$,
  '%permission denied%', 'navegador não cria com html');
SELECT pg_temp.expect_error($q$UPDATE email_templates SET html = '<script>x</script>' WHERE name = 'Outro'$q$, '%permission denied%', 'navegador não grava html');
SELECT pg_temp.expect_error($q$UPDATE email_templates SET id = gen_random_uuid() WHERE name = 'Outro'$q$, '%permission denied%', 'navegador não troca o id');
SELECT pg_temp.expect_error($q$UPDATE email_templates SET html_source = '<p>x</p>' WHERE name = 'Outro'$q$, '%permission denied%', 'navegador não grava o código-fonte');
-- quem não é admin continua barrado pela RLS
SELECT set_config('test.user_id', '00000000-0000-0000-0000-0000000000b1', true);
SELECT pg_temp.expect_error($q$INSERT INTO email_templates (organization_id, name, subject, body) VALUES ('00000000-0000-0000-0000-0000000000c7','X','A','B')$q$,
  '%row-level security%', 'não admin não cria');
RESET ROLE;

-- ===== O servidor (dono da tabela, como o service_role) grava html; limite de 64 KB =====
SELECT pg_temp.expect_error($q$UPDATE email_templates SET html_source = '<p>x</p>' WHERE name = 'Outro'$q$, '%html_source_only_with_html%', 'código-fonte sem html é recusado');
UPDATE email_templates SET html = '<p>ok</p>', html_source = '<p>ok</p>' WHERE name = 'Outro';
SELECT pg_temp.expect_error($q$UPDATE email_templates SET html_source = repeat('a', 65537) WHERE name = 'Outro'$q$, '%html_source_size%', 'código-fonte acima de 64 KB recusado');
UPDATE email_templates SET html_source = NULL WHERE name = 'Outro';
SELECT pg_temp.assert((SELECT html = '<p>ok</p>' FROM email_templates WHERE name = 'Outro'), 'servidor grava html');
UPDATE email_templates SET html = repeat('a', 65536) WHERE name = 'Outro';
SELECT pg_temp.expect_error($q$UPDATE email_templates SET html = repeat('a', 65537) WHERE name = 'Outro'$q$, '%email_templates_html_size%', 'acima de 64 KB recusado');
SELECT pg_temp.expect_error($q$UPDATE email_templates SET html = repeat('é', 32769) WHERE name = 'Outro'$q$, '%email_templates_html_size%', 'limite em bytes, não em letras');

-- ===== Régua: modelo virou marketing depois do passo =====
INSERT INTO cadence_sends VALUES ('00000000-0000-0000-0000-0000000005e1', false, NULL);
INSERT INTO cadence_steps VALUES ('00000000-0000-0000-0000-0000000005f1', 'email', false);
DELETE FROM email_templates WHERE name <> 'Outro';
UPDATE email_templates SET is_marketing = false;
SELECT pg_temp.assert(fn_cadence_prepare_send('00000000-0000-0000-0000-0000000005e1') @> '{"action":"send","is_marketing":false}', 'operacional segue igual');
UPDATE email_templates SET is_marketing = true;
SELECT pg_temp.assert(fn_cadence_prepare_send('00000000-0000-0000-0000-0000000005e1') @> '{"action":"skipped","reason":"sem aceite de marketing"}', 'modelo virou marketing: exige aceite');
SELECT pg_temp.assert((SELECT is_marketing FROM cadence_sends), 'o envio passa a contar como marketing (limite semanal)');
SELECT set_config('test.aceite', 'sim', true);
SELECT pg_temp.assert(fn_cadence_prepare_send('00000000-0000-0000-0000-0000000005e1') @> '{"action":"send","is_marketing":true}', 'com aceite: sai como marketing (descadastro)');
-- WhatsApp: este recorte sempre atribui v_email_tpl, então NÃO serve para provar que o WhatsApp não é afetado
-- (a auditoria da Fase 1 achou exatamente esse furo). Isso é testado contra a função real em
-- supabase/tests/email_templates_html_regua.sql.
COMMIT;

-- ===== Rollback: devolve a função exata e mantém a coluna e a concessão =====
SELECT CASE WHEN (length(pg_get_functiondef('fn_cadence_prepare_send(uuid)'::regprocedure)) - length(replace(pg_get_functiondef('fn_cadence_prepare_send(uuid)'::regprocedure), 'vale o mais restritivo', ''))) / length('vale o mais restritivo') = 1
  THEN 'migração idempotente: OK' ELSE 'FAIL: trecho injetado mais de uma vez' END AS idempotencia;
\ir ../rollback/20261221180000_email_templates_html_source_DOWN.sql
SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname LIKE 'email_templates_html_source%')
  AND EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'email_templates' AND column_name = 'html_source')
  THEN 'DOWN html_source: OK' ELSE 'FAIL: DOWN html_source' END AS down_source;
\ir ../rollback/20261221120000_email_templates_html_DOWN.sql
SELECT CASE WHEN position('vale o mais restritivo' in pg_get_functiondef('fn_cadence_prepare_send(uuid)'::regprocedure)) = 0
  THEN 'email_templates_html: OK' ELSE 'FAIL: rollback' END AS resultado;
