-- Preferências de notificação (20261222120000): banco descartável, fixture mínima própria.
-- psql -d BANCO_DESCARTAVEL -v ON_ERROR_STOP=1 -f supabase/tests/notification_preferences.sql
BEGIN;
SET LOCAL lc_messages = 'C';
DO $$ BEGIN IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
  IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
  IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role NOLOGIN; END IF; END $$;
CREATE SCHEMA IF NOT EXISTS auth;
CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT nullif(current_setting('test.auth', true), '')::uuid$$;
CREATE TABLE public.users(id uuid PRIMARY KEY, auth_user_id uuid);
CREATE TABLE public.organizations(id uuid PRIMARY KEY);
CREATE TABLE public.user_organizations(user_id uuid, organization_id uuid, is_admin boolean DEFAULT false);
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

CREATE FUNCTION pg_temp.assert(ok boolean, message text) RETURNS void LANGUAGE plpgsql AS $$BEGIN IF ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'FAIL: %', message; END IF; END$$;
CREATE FUNCTION pg_temp.n(_user uuid, _type text) RETURNS integer LANGUAGE sql AS $$
  SELECT count(*)::integer FROM public.notifications WHERE user_id = _user AND type = _type$$;
CREATE FUNCTION pg_temp.notify(_org uuid, _user uuid, _type text) RETURNS void LANGUAGE sql AS $$
  INSERT INTO public.notifications(organization_id, user_id, type, title) VALUES (_org, _user, _type, 'x')$$;

\set org1 '''00000000-0000-0000-0000-000000000001'''
\set org2 '''00000000-0000-0000-0000-000000000002'''
\set ana  '''00000000-0000-0000-0000-0000000000a1'''
\set beto '''00000000-0000-0000-0000-0000000000b2'''
INSERT INTO public.organizations VALUES (:org1), (:org2);
INSERT INTO public.users VALUES (:ana, '00000000-0000-0000-0000-0000000000f1'), (:beto, '00000000-0000-0000-0000-0000000000f2');
-- Ana: admin na org1 e membro da org2. Beto: só org1, sem admin.
INSERT INTO public.user_organizations VALUES (:ana, :org1, true), (:ana, :org2, false), (:beto, :org1, false);

-- 1. Sem preferência salva vale o padrão do catálogo; tipo fora do catálogo sempre passa; conversa nem passa pelo gatilho.
SELECT pg_temp.notify(:org1, :ana, 'opportunity_won');
SELECT pg_temp.notify(:org1, :ana, 'warning');
SELECT pg_temp.notify(:org1, :ana, 'whatsapp_message');
SELECT pg_temp.assert(pg_temp.n(:ana, 'opportunity_won') = 1, 'padrão ligado entrega');
SELECT pg_temp.assert(pg_temp.n(:ana, 'warning') = 1, 'tipo fora do catálogo entrega');
SELECT pg_temp.assert(pg_temp.n(:ana, 'whatsapp_message') = 1, 'conversa não é afetada');

-- 2. Ana desliga "oportunidade ganha" na org1: deixa de receber só na org1; Beto continua recebendo.
SET LOCAL ROLE authenticated;
SELECT set_config('test.auth', '00000000-0000-0000-0000-0000000000f1', true);
SELECT public.notification_preferences_set_v1(:org1, 'oportunidade_ganha', false);
SELECT pg_temp.assert((SELECT NOT enabled FROM public.notification_preferences_list_v1(:org1) WHERE key = 'oportunidade_ganha'), 'lista mostra desligado');
SELECT pg_temp.assert((SELECT count(*) FROM public.notification_preferences) = 1, 'Ana lê só as próprias preferências');
RESET ROLE;
SELECT pg_temp.notify(:org1, :ana, 'opportunity_won');
SELECT pg_temp.notify(:org2, :ana, 'opportunity_won');
SELECT pg_temp.notify(:org1, :beto, 'opportunity_won');
SELECT pg_temp.assert((SELECT count(*) FROM public.notifications WHERE user_id = :ana AND type = 'opportunity_won' AND organization_id = :org1) = 1, 'desligado não grava na org1');
SELECT pg_temp.assert((SELECT count(*) FROM public.notifications WHERE user_id = :ana AND type = 'opportunity_won' AND organization_id = :org2) = 1, 'outra org segue o padrão');
SELECT pg_temp.assert(pg_temp.n(:beto, 'opportunity_won') = 1, 'preferência de Ana não afeta Beto');

-- 3. Interruptor com vários códigos: desligar "classificação" corta todos.
INSERT INTO public.organization_widgets VALUES (:org1, 'process_classification', true);
SET LOCAL ROLE authenticated;
SELECT public.notification_preferences_set_v1(:org1, 'classificacao', false);
RESET ROLE;
SELECT pg_temp.notify(:org1, :ana, 'classification_correction_requested');
SELECT pg_temp.notify(:org1, :ana, 'classification_certified_reduced');
SELECT pg_temp.assert(pg_temp.n(:ana, 'classification_correction_requested') + pg_temp.n(:ana, 'classification_certified_reduced') = 0, 'todos os códigos do interruptor desligados');
-- religar volta a entregar
SET LOCAL ROLE authenticated;
SELECT public.notification_preferences_set_v1(:org1, 'classificacao', true);
RESET ROLE;
SELECT pg_temp.notify(:org1, :ana, 'classification_certified_reduced');
SELECT pg_temp.assert(pg_temp.n(:ana, 'classification_certified_reduced') = 1, 'religar entrega');

-- 4. Quem vê cada interruptor
SET LOCAL ROLE authenticated;
SELECT pg_temp.assert(EXISTS (SELECT 1 FROM public.notification_preferences_list_v1(:org1) WHERE key = 'alerta_whatsapp'), 'admin vê alerta WhatsApp');
SELECT pg_temp.assert(NOT EXISTS (SELECT 1 FROM public.notification_preferences_list_v1(:org2) WHERE key = 'alerta_whatsapp'), 'não admin não vê alerta WhatsApp');
SELECT pg_temp.assert(NOT EXISTS (SELECT 1 FROM public.notification_preferences_list_v1(:org2) WHERE key = 'classificacao'), 'sem o módulo não vê classificação');
SELECT pg_temp.assert(NOT EXISTS (SELECT 1 FROM public.notification_preferences_list_v1(:org1) WHERE key = 'chat_app_cliente'), 'flag desligada esconde chat do App');
RESET ROLE;
INSERT INTO public.feature_flags VALUES ('client_portal_chat', true, ARRAY[:org1]::uuid[]);
SET LOCAL ROLE authenticated;
SELECT pg_temp.assert(EXISTS (SELECT 1 FROM public.notification_preferences_list_v1(:org1) WHERE key = 'chat_app_cliente'), 'flag ligada para a org mostra chat do App');
SELECT pg_temp.assert(NOT EXISTS (SELECT 1 FROM public.notification_preferences_list_v1(:org2) WHERE key = 'chat_app_cliente'), 'flag de outra org não mostra');
-- interruptor que não aparece também não pode ser gravado
DO $$ BEGIN
  PERFORM public.notification_preferences_set_v1('00000000-0000-0000-0000-000000000002', 'alerta_whatsapp', false);
  RAISE EXCEPTION 'FAIL: não admin gravou interruptor de admin';
EXCEPTION WHEN invalid_parameter_value THEN NULL; END $$;

-- 5. Organização alheia: Beto não lê nem grava na org2
SELECT set_config('test.auth', '00000000-0000-0000-0000-0000000000f2', true);
DO $$ BEGIN
  PERFORM public.notification_preferences_list_v1('00000000-0000-0000-0000-000000000002');
  RAISE EXCEPTION 'FAIL: leu preferências de outra org';
EXCEPTION WHEN insufficient_privilege THEN NULL; END $$;
DO $$ BEGIN
  PERFORM public.notification_preferences_set_v1('00000000-0000-0000-0000-000000000002', 'oportunidade_ganha', false);
  RAISE EXCEPTION 'FAIL: gravou preferência em outra org';
EXCEPTION WHEN insufficient_privilege THEN NULL; END $$;
-- escrita direta na tabela é bloqueada
DO $$ BEGIN
  INSERT INTO public.notification_preferences VALUES ('00000000-0000-0000-0000-0000000000b2', '00000000-0000-0000-0000-000000000001', 'oportunidade_ganha', false);
  RAISE EXCEPTION 'FAIL: escreveu direto na tabela';
EXCEPTION WHEN insufficient_privilege THEN NULL; END $$;
-- função interna não é chamável por usuário
DO $$ BEGIN
  PERFORM public.fn_notification_enabled_v1('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000001', 'opportunity_won');
  RAISE EXCEPTION 'FAIL: usuário chamou função interna';
EXCEPTION WHEN insufficient_privilege THEN NULL; END $$;
RESET ROLE;

SELECT 'notification_preferences: OK';
ROLLBACK;
