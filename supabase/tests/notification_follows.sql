-- Acompanhar notificações (20261222130000): banco descartável, fixture mínima própria.
-- psql -d BANCO_DESCARTAVEL -v ON_ERROR_STOP=1 -f supabase/tests/notification_follows.sql
BEGIN;
SET LOCAL lc_messages = 'C';
DO $$ BEGIN IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
  IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
  IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role NOLOGIN; END IF; END $$;
CREATE SCHEMA IF NOT EXISTS auth;
CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT nullif(current_setting('test.auth', true), '')::uuid$$;
CREATE TABLE public.users(id uuid PRIMARY KEY, auth_user_id uuid, full_name text, email text, avatar_url text);
CREATE TABLE public.organizations(id uuid PRIMARY KEY, name text);
CREATE TABLE public.teams(id uuid PRIMARY KEY, organization_id uuid, name text);
CREATE TABLE public.team_members(team_id uuid, user_id uuid, organization_id uuid);
CREATE TABLE public.permission_profiles(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), is_system boolean DEFAULT false, permissions_v2 jsonb);
CREATE TABLE public.user_organizations(user_id uuid, organization_id uuid, is_admin boolean DEFAULT false, permission_profile_id uuid, is_active boolean DEFAULT true);
CREATE FUNCTION public.rbac_full_perms() RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
  SELECT '{"ferramentas":{"reabrir_oportunidade":true,"corrigir_motivo_perda":true}}'::jsonb $$;
CREATE TABLE public.organization_widgets(organization_id uuid, widget_key text, is_enabled boolean);
CREATE TABLE public.feature_flags(name text, is_enabled boolean, organization_ids uuid[]);
CREATE TABLE public.notifications(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL, user_id uuid NOT NULL,
  type text NOT NULL, title text NOT NULL, body text, entity_type text, entity_id uuid, read_at timestamptz, created_at timestamptz DEFAULT now());
CREATE FUNCTION public.current_user_id() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT id FROM public.users WHERE auth_user_id = auth.uid()$$;
CREATE FUNCTION public.current_user_org_ids() RETURNS uuid[] LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT coalesce(array_agg(organization_id), '{}') FROM public.user_organizations WHERE user_id = public.current_user_id()$$;
CREATE FUNCTION public.is_org_system_admin(_org uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_organizations WHERE user_id = public.current_user_id() AND organization_id = _org AND is_admin)$$;
GRANT USAGE ON SCHEMA public, auth TO authenticated, service_role;


\ir ../migrations/20261222120000_notification_preferences.sql
\ir ../migrations/20261222130000_notification_follows.sql

CREATE FUNCTION pg_temp.assert(ok boolean, message text) RETURNS void LANGUAGE plpgsql AS $$BEGIN IF ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'FAIL: %', message; END IF; END$$;
CREATE FUNCTION pg_temp.n(_user uuid, _type text) RETURNS integer LANGUAGE sql AS $$
  SELECT count(*)::integer FROM public.notifications WHERE user_id = _user AND type = _type$$;
CREATE FUNCTION pg_temp.notify(_org uuid, _user uuid, _type text) RETURNS void LANGUAGE sql AS $$
  INSERT INTO public.notifications(organization_id, user_id, type, title) VALUES (_org, _user, _type, 'x')$$;

\set org1 '''00000000-0000-0000-0000-000000000001'''
\set org2 '''00000000-0000-0000-0000-000000000002'''
\set chefe '''00000000-0000-0000-0000-0000000000c1'''
\set ana  '''00000000-0000-0000-0000-0000000000a1'''
\set beto '''00000000-0000-0000-0000-0000000000b2'''
\set psis '''00000000-0000-0000-0000-00000000aa01'''
\set pven '''00000000-0000-0000-0000-00000000aa02'''
\set pger '''00000000-0000-0000-0000-00000000aa03'''
INSERT INTO public.organizations VALUES (:org1), (:org2);
INSERT INTO public.users(id, auth_user_id, full_name) VALUES (:chefe, '00000000-0000-0000-0000-0000000000f0', 'Chefe'), (:ana, '00000000-0000-0000-0000-0000000000f1', 'Ana'), (:beto, '00000000-0000-0000-0000-0000000000f2', 'Beto');
INSERT INTO public.permission_profiles VALUES (:psis, true, NULL),
  (:pven, false, '{"ferramentas":{"acompanhar_notificacoes":false}}'), (:pger, false, '{"ferramentas":{"acompanhar_notificacoes":true}}');
-- Chefe: perfil de sistema na org1. Ana: vendedora (sem a permissão) na org1. Beto: gestor (com a permissão) na org1.
INSERT INTO public.user_organizations(user_id, organization_id, permission_profile_id) VALUES
  (:chefe, :org1, :psis), (:ana, :org1, :pven), (:beto, :org1, :pger), (:ana, :org2, :pven);

-- 0. A chave nova entrou no perfil de sistema
SELECT pg_temp.assert((public.rbac_full_perms() #>> '{ferramentas,acompanhar_notificacoes}')::boolean, 'rbac_full_perms tem a chave');

-- 1. Chefe acompanha Ana; Ana não tem permissão para acompanhar ninguém
SET LOCAL ROLE authenticated;
SELECT set_config('test.auth', '00000000-0000-0000-0000-0000000000f0', true);
SELECT pg_temp.assert((SELECT count(*) FROM public.notification_follows_list_v1(:org1) WHERE target_type = 'user') = 2, 'lista mostra os outros membros');
SELECT pg_temp.assert((SELECT count(*) FROM public.notification_follows_list_v1(:org1) WHERE target_type = 'organization') = 1, 'lista oferece a organização');
SELECT public.notification_follows_set_v1(:org1, 'user', :ana, true);
SELECT public.notification_follows_set_v1(:org1, 'user', :ana, true); -- idempotente
SELECT pg_temp.assert((SELECT following FROM public.notification_follows_list_v1(:org1) WHERE target_id = :ana), 'lista marca Ana como acompanhada');
DO $$ BEGIN
  PERFORM public.notification_follows_set_v1('00000000-0000-0000-0000-000000000001', 'user', '00000000-0000-0000-0000-0000000000c1', true);
  RAISE EXCEPTION 'FAIL: acompanhou a si mesmo';
EXCEPTION WHEN invalid_parameter_value THEN NULL; END $$;
SELECT set_config('test.auth', '00000000-0000-0000-0000-0000000000f1', true);
DO $$ BEGIN
  PERFORM public.notification_follows_set_v1('00000000-0000-0000-0000-000000000001', 'user', '00000000-0000-0000-0000-0000000000b2', true);
  RAISE EXCEPTION 'FAIL: sem permissão acompanhou';
EXCEPTION WHEN insufficient_privilege THEN NULL; END $$;
-- Ana (acompanhada) não enxerga quem a acompanha
SELECT pg_temp.assert((SELECT count(*) FROM public.notification_follows) = 0, 'acompanhada não vê o acompanhamento');
RESET ROLE;

-- 2. Aviso da Ana gera cópia para o chefe, com leitura separada
SELECT pg_temp.notify(:org1, :ana, 'opportunity_won');
SELECT pg_temp.assert(pg_temp.n(:ana, 'opportunity_won') = 1, 'Ana recebe o original');
SELECT pg_temp.assert((SELECT count(*) FROM public.notifications WHERE user_id = :chefe AND about_user_id = :ana AND type = 'opportunity_won') = 1, 'chefe recebe cópia');
UPDATE public.notifications SET read_at = now() WHERE user_id = :chefe;
SELECT pg_temp.assert((SELECT read_at IS NULL FROM public.notifications WHERE user_id = :ana AND type = 'opportunity_won'), 'leitura do chefe não marca a da Ana');
SELECT pg_temp.assert((SELECT count(*) FROM public.notifications WHERE about_user_id = :chefe) = 0, 'sem cópia da cópia');

-- 3. Sem cópia: aviso para a org inteira, alerta de admin, conversa, outra org
SELECT pg_temp.notify(:org1, :ana, 'warning');
SELECT pg_temp.notify(:org1, :ana, 'whatsapp_account_alert');
SELECT pg_temp.notify(:org1, :ana, 'whatsapp_message');
SELECT pg_temp.notify(:org2, :ana, 'task_assigned');
SELECT pg_temp.assert((SELECT count(*) FROM public.notifications WHERE user_id = :chefe) = 1, 'só tipos pessoais da mesma org geram cópia');

-- 4. Cópia respeita os interruptores de quem acompanha, não os da pessoa acompanhada
SET LOCAL ROLE authenticated;
SELECT set_config('test.auth', '00000000-0000-0000-0000-0000000000f1', true);
SELECT public.notification_preferences_set_v1(:org1, 'tarefa_atribuida', false);
SELECT set_config('test.auth', '00000000-0000-0000-0000-0000000000f0', true);
SELECT public.notification_preferences_set_v1(:org1, 'tarefa_atrasada', false);
RESET ROLE;
SELECT pg_temp.notify(:org1, :ana, 'task_assigned');
SELECT pg_temp.notify(:org1, :ana, 'task_overdue');
SELECT pg_temp.assert((SELECT count(*) FROM public.notifications WHERE user_id = :ana AND organization_id = :org1 AND type = 'task_assigned') = 0, 'Ana desligou: original não grava');
SELECT pg_temp.assert((SELECT count(*) FROM public.notifications WHERE user_id = :chefe AND type = 'task_assigned') = 1, 'cópia sai mesmo com o original desligado');
SELECT pg_temp.assert((SELECT count(*) FROM public.notifications WHERE user_id = :chefe AND type = 'task_overdue') = 0, 'chefe desligou: cópia não grava');
SELECT pg_temp.assert(pg_temp.n(:ana, 'task_overdue') = 1, 'Ana segue recebendo o que ela não desligou');

-- 5. Dois acompanhando: cada um recebe a sua cópia
SET LOCAL ROLE authenticated;
SELECT set_config('test.auth', '00000000-0000-0000-0000-0000000000f2', true);
SELECT public.notification_follows_set_v1(:org1, 'user', :ana, true);
RESET ROLE;
SELECT pg_temp.notify(:org1, :ana, 'task_due_soon');
SELECT pg_temp.assert((SELECT count(*) FROM public.notifications WHERE type = 'task_due_soon') = 3, 'original + 2 cópias');

-- 6. Perdeu a permissão: para de receber cópias, mesmo com o acompanhamento salvo
UPDATE public.permission_profiles SET permissions_v2 = '{"ferramentas":{"acompanhar_notificacoes":false}}' WHERE id = :pger;
SELECT pg_temp.notify(:org1, :ana, 'email_reply');
SELECT pg_temp.assert((SELECT count(*) FROM public.notifications WHERE user_id = :beto) = 1, 'sem permissão, sem cópia nova');
SELECT pg_temp.assert((SELECT count(*) FROM public.notifications WHERE user_id = :chefe AND type = 'email_reply') = 1, 'chefe segue recebendo');

-- 7. Parar de acompanhar
SET LOCAL ROLE authenticated;
SELECT set_config('test.auth', '00000000-0000-0000-0000-0000000000f0', true);
SELECT public.notification_follows_set_v1(:org1, 'user', :ana, false);
RESET ROLE;
SELECT pg_temp.notify(:org1, :ana, 'opportunity_won');
SELECT pg_temp.assert((SELECT count(*) FROM public.notifications WHERE user_id = :chefe AND type = 'opportunity_won') = 1, 'parou de acompanhar, sem cópia nova');

-- 8. Equipe: acompanha os membros de agora e os que entrarem depois
\set time1 '''00000000-0000-0000-0000-00000000bb01'''
\set dani '''00000000-0000-0000-0000-0000000000d4'''
INSERT INTO public.users(id, auth_user_id, full_name) VALUES (:dani, '00000000-0000-0000-0000-0000000000f4', 'Dani');
INSERT INTO public.user_organizations(user_id, organization_id, permission_profile_id) VALUES (:dani, :org1, :pven);
INSERT INTO public.teams VALUES (:time1, :org1, 'Comercial');
INSERT INTO public.team_members VALUES (:time1, :ana, :org1), (:time1, :chefe, :org1);
SET LOCAL ROLE authenticated;
SELECT set_config('test.auth', '00000000-0000-0000-0000-0000000000f0', true);
SELECT public.notification_follows_set_v1(:org1, 'team', :time1, true);
SELECT pg_temp.assert((SELECT following FROM public.notification_follows_list_v1(:org1) WHERE target_type = 'team'), 'lista marca a equipe');
RESET ROLE;
DELETE FROM public.notifications;
SELECT pg_temp.notify(:org1, :ana, 'task_assigned');
SELECT pg_temp.notify(:org1, :dani, 'task_assigned');
SELECT pg_temp.notify(:org1, :chefe, 'task_assigned');
SELECT pg_temp.assert((SELECT count(*) FROM public.notifications WHERE user_id = :chefe AND about_user_id = :ana) = 1, 'membro da equipe gera cópia');
SELECT pg_temp.assert((SELECT count(*) FROM public.notifications WHERE user_id = :chefe AND about_user_id = :dani) = 0, 'fora da equipe não gera');
SELECT pg_temp.assert((SELECT count(*) FROM public.notifications WHERE about_user_id = :chefe) = 0, 'sem cópia do próprio aviso');
INSERT INTO public.team_members VALUES (:time1, :dani, :org1);
SELECT pg_temp.notify(:org1, :dani, 'task_due_soon');
SELECT pg_temp.assert((SELECT count(*) FROM public.notifications WHERE user_id = :chefe AND about_user_id = :dani) = 1, 'quem entra na equipe passa a gerar cópia');

-- 9. Organização inteira + pessoa + equipe ao mesmo tempo: uma cópia só
SET LOCAL ROLE authenticated;
SELECT public.notification_follows_set_v1(:org1, 'organization', NULL, true);
SELECT public.notification_follows_set_v1(:org1, 'user', :ana, true);
RESET ROLE;
DELETE FROM public.notifications;
SELECT pg_temp.notify(:org1, :ana, 'opportunity_won');
SELECT pg_temp.notify(:org1, :beto, 'opportunity_won');
SELECT pg_temp.assert((SELECT count(*) FROM public.notifications WHERE user_id = :chefe AND about_user_id = :ana) = 1, 'três caminhos, uma cópia');
SELECT pg_temp.assert((SELECT count(*) FROM public.notifications WHERE user_id = :chefe AND about_user_id = :beto) = 1, 'organização cobre quem não está em equipe');

-- 10. Equipe de outra organização não pode ser acompanhada
INSERT INTO public.teams VALUES ('00000000-0000-0000-0000-00000000bb02', :org2, 'Outra');
SET LOCAL ROLE authenticated;
DO $$ BEGIN
  PERFORM public.notification_follows_set_v1('00000000-0000-0000-0000-000000000001', 'team', '00000000-0000-0000-0000-00000000bb02', true);
  RAISE EXCEPTION 'FAIL: acompanhou equipe de outra org';
EXCEPTION WHEN invalid_parameter_value THEN NULL; END $$;
-- 11. Lista de preferências traz o módulo do aviso
SELECT pg_temp.assert((SELECT count(*) FROM public.notification_preferences_list_v1(:org1) WHERE module_key IS NOT NULL) = 0, 'módulo desligado: sem aviso de módulo');
RESET ROLE;
INSERT INTO public.organization_widgets VALUES (:org1, 'process_classification', true);
SET LOCAL ROLE authenticated;
SELECT pg_temp.assert((SELECT module_label FROM public.notification_preferences_list_v1(:org1) WHERE key = 'classificacao') = 'Classificação do processo', 'aviso do widget vem com o módulo');
RESET ROLE;

SELECT 'notification_follows: OK';
ROLLBACK;
