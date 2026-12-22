-- Avisos novos (20261222140000 e 20261222140100): banco descartável, fixture mínima própria.
-- psql -d BANCO_DESCARTAVEL -v ON_ERROR_STOP=1 -f supabase/tests/notification_producers.sql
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
CREATE TABLE public.contacts(id uuid PRIMARY KEY, organization_id uuid, full_name text, owner_user_id uuid);
CREATE TABLE public.opportunities(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid, title text, contact_id uuid,
  owner_user_id uuid, status text DEFAULT 'open', deleted_at timestamptz, is_sample boolean DEFAULT false);
CREATE TABLE public.message_threads(id uuid PRIMARY KEY, organization_id uuid, contact_id uuid, assigned_user_id uuid);
CREATE TABLE public.thread_assignment_history(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid, thread_id uuid,
  action_type text, from_user_id uuid, to_user_id uuid, performed_by_user_id uuid);
CREATE TABLE public.signature_requests(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid, opportunity_id uuid,
  contact_id uuid, created_by uuid, template_name text, status text, last_error text);
CREATE TABLE public.calls(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid, contact_id uuid, user_id uuid,
  current_agent_user_id uuid, direction text, result text, from_number text, deleted_at timestamptz);
CREATE TABLE public.scheduled_messages(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid, contact_id uuid,
  thread_id uuid, status text, error_message text);
CREATE TABLE public.compliance_blocks(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid, thread_id uuid,
  contact_id uuid, template_name text, block_reason text);
CREATE TABLE public.whatsapp_templates(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid, friendly_name text,
  meta_template_name text, status text, rejection_reason text);
CREATE TABLE public.nammux_notices(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid, opportunity_id uuid,
  contact_id uuid, kind text, status text);
CREATE TABLE public.nammux_process_movements(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid,
  opportunity_id uuid, text text, notify boolean);
CREATE TABLE public.nammux_interview_requests(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid,
  opportunity_id uuid, contact_id uuid, requested_start_at timestamptz, status text);
CREATE TABLE public.integration_feature_flags(flag_key text, organization_id uuid, enabled boolean);
CREATE FUNCTION public.fn_feature_flag_enabled(_flag_key text, _organization_id uuid DEFAULT NULL) RETURNS boolean LANGUAGE sql STABLE AS $$
  SELECT coalesce((SELECT enabled FROM public.integration_feature_flags WHERE flag_key = _flag_key AND organization_id = _organization_id), false)$$;
CREATE FUNCTION public.current_user_id() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT id FROM public.users WHERE auth_user_id = auth.uid()$$;
CREATE FUNCTION public.current_user_org_ids() RETURNS uuid[] LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT coalesce(array_agg(organization_id), '{}') FROM public.user_organizations WHERE user_id = public.current_user_id()$$;
CREATE FUNCTION public.is_org_system_admin(_org uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_organizations WHERE user_id = public.current_user_id() AND organization_id = _org AND is_admin)$$;
GRANT USAGE ON SCHEMA public, auth TO authenticated, service_role;



\ir ../migrations/20261222120000_notification_preferences.sql
\ir ../migrations/20261222130000_notification_follows.sql
\ir ../migrations/20261222140000_notification_producers.sql
\ir ../migrations/20261222140100_nammux_notifications.sql

CREATE FUNCTION pg_temp.assert(ok boolean, message text) RETURNS void LANGUAGE plpgsql AS $$BEGIN IF ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'FAIL: %', message; END IF; END$$;
CREATE FUNCTION pg_temp.n(_user uuid, _type text) RETURNS integer LANGUAGE sql AS $$
  SELECT count(*)::integer FROM public.notifications WHERE user_id = _user AND type = _type$$;
CREATE FUNCTION pg_temp.as_user(_auth text) RETURNS void LANGUAGE sql AS $$ SELECT set_config('test.auth', _auth, true) $$;

\set org1 '''00000000-0000-0000-0000-000000000001'''
\set chefe '''00000000-0000-0000-0000-0000000000c1'''
\set ana  '''00000000-0000-0000-0000-0000000000a1'''
\set beto '''00000000-0000-0000-0000-0000000000b2'''
\set psis '''00000000-0000-0000-0000-00000000aa01'''
\set pven '''00000000-0000-0000-0000-00000000aa02'''
\set cli '''00000000-0000-0000-0000-00000000cc01'''
\set opp '''00000000-0000-0000-0000-00000000dd01'''
\set thr '''00000000-0000-0000-0000-00000000ee01'''
INSERT INTO public.organizations VALUES (:org1, 'Org');
INSERT INTO public.users(id, auth_user_id, full_name) VALUES (:chefe, '00000000-0000-0000-0000-0000000000f0', 'Chefe'),
  (:ana, '00000000-0000-0000-0000-0000000000f1', 'Ana'), (:beto, '00000000-0000-0000-0000-0000000000f2', 'Beto');
INSERT INTO public.permission_profiles VALUES (:psis, true, NULL), (:pven, false, '{}');
INSERT INTO public.user_organizations(user_id, organization_id, permission_profile_id) VALUES
  (:chefe, :org1, :psis), (:ana, :org1, :pven), (:beto, :org1, :pven);
INSERT INTO public.contacts VALUES (:cli, :org1, 'Cliente Silva', :ana);
INSERT INTO public.message_threads VALUES (:thr, :org1, :cli, :ana);
-- Todos os interruptores ligados para Ana (os desligados por padrão inclusive), para testar os produtores.
INSERT INTO public.notification_preferences(user_id, organization_id, type_key, enabled)
  SELECT :ana, :org1, key, true FROM public.notification_types;

-- 1. Oportunidade: criada por integração (sem login) → automática; criada por Beto para Ana → passada; Ana para si → nada
INSERT INTO public.opportunities(id, organization_id, title, contact_id, owner_user_id) VALUES (:opp, :org1, 'Caso Silva', :cli, :ana);
SELECT pg_temp.assert(pg_temp.n(:ana, 'opportunity_auto_created') = 1, 'automática sem login');
SELECT pg_temp.as_user('00000000-0000-0000-0000-0000000000f2');
INSERT INTO public.opportunities(organization_id, title, owner_user_id) VALUES (:org1, 'Outra', :ana);
SELECT pg_temp.assert(pg_temp.n(:ana, 'opportunity_assigned') = 1, 'Beto criou para Ana');
SELECT pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
INSERT INTO public.opportunities(organization_id, title, owner_user_id) VALUES (:org1, 'Minha', :ana);
SELECT pg_temp.assert(pg_temp.n(:ana, 'opportunity_assigned') = 1, 'Ana criou para si: sem aviso');
-- troca de responsável por Beto; perda por Beto; perda pela própria Ana não avisa
SELECT pg_temp.as_user('00000000-0000-0000-0000-0000000000f2');
UPDATE public.opportunities SET owner_user_id = :beto WHERE id = :opp;
UPDATE public.opportunities SET owner_user_id = :ana WHERE id = :opp;
SELECT pg_temp.assert(pg_temp.n(:ana, 'opportunity_assigned') = 2, 'passada de volta para Ana');
SELECT pg_temp.assert(pg_temp.n(:beto, 'opportunity_assigned') = 0, 'Beto pegou para si: sem aviso');
UPDATE public.opportunities SET status = 'lost' WHERE id = :opp;
SELECT pg_temp.assert(pg_temp.n(:ana, 'opportunity_lost') = 1, 'perdida por outra pessoa');
UPDATE public.opportunities SET title = 'Caso Silva 2' WHERE id = :opp;
SELECT pg_temp.assert((SELECT count(*) FROM public.notifications WHERE user_id = :ana) = 4, 'editar título não avisa');
SELECT pg_temp.as_user('');

-- 2. Conversa: rodízio avisa; quem pega para si não
INSERT INTO public.thread_assignment_history(organization_id, thread_id, action_type, to_user_id, performed_by_user_id)
  VALUES (:org1, :thr, 'round_robin', :ana, NULL), (:org1, :thr, 'take_over', :ana, NULL),
         (:org1, :thr, 'manual_assignment', :beto, :beto);
SELECT pg_temp.assert(pg_temp.n(:ana, 'thread_assigned') = 1, 'rodízio avisa');
SELECT pg_temp.assert((SELECT body FROM public.notifications WHERE type = 'thread_assigned') = 'Cliente Silva', 'nome do contato no aviso');
SELECT pg_temp.assert(pg_temp.n(:beto, 'thread_assigned') = 0, 'atribuiu a si mesmo: sem aviso');

-- 3. Assinatura: concluída → responsável pela oportunidade; cancelada → quem enviou
INSERT INTO public.signature_requests(organization_id, opportunity_id, contact_id, created_by, template_name, status)
  VALUES (:org1, :opp, :cli, :beto, 'Contrato', 'sent');
UPDATE public.signature_requests SET status = 'completed';
SELECT pg_temp.assert(pg_temp.n(:ana, 'signature_completed') = 1, 'contrato assinado vai para Ana');
INSERT INTO public.signature_requests(organization_id, opportunity_id, contact_id, created_by, template_name, status)
  VALUES (:org1, :opp, :cli, :beto, 'Procuração', 'sent');
UPDATE public.signature_requests SET status = 'cancelled' WHERE template_name = 'Procuração';
SELECT pg_temp.assert(pg_temp.n(:beto, 'signature_failed') = 1, 'cancelada vai para quem enviou');

-- 4. Ligação perdida: só recebida; INSERT e UPDATE; sem repetir
INSERT INTO public.calls(organization_id, contact_id, user_id, direction, result) VALUES (:org1, :cli, :ana, 'incoming', 'missed');
INSERT INTO public.calls(organization_id, contact_id, user_id, direction, result) VALUES (:org1, :cli, :ana, 'outgoing', 'missed');
INSERT INTO public.calls(organization_id, contact_id, user_id, direction) VALUES (:org1, :cli, :ana, 'incoming');
UPDATE public.calls SET result = 'missed' WHERE result IS NULL;
UPDATE public.calls SET result = 'missed' WHERE direction = 'incoming';
SELECT pg_temp.assert(pg_temp.n(:ana, 'call_missed') = 2, 'duas recebidas perdidas, sem repetir');

-- 5. Mensagem agendada falhou → responsável pela conversa
INSERT INTO public.scheduled_messages(organization_id, contact_id, thread_id, status) VALUES (:org1, :cli, :thr, 'pending');
UPDATE public.scheduled_messages SET status = 'failed', error_message = 'janela fechada';
SELECT pg_temp.assert(pg_temp.n(:ana, 'scheduled_message_failed') = 1, 'falha avisa o responsável');

-- 6. Administração: só admins (Chefe), sem cópia para quem acompanha
INSERT INTO public.compliance_blocks(organization_id, thread_id, template_name, block_reason) VALUES (:org1, :thr, 'boas_vindas', 'fora da janela');
INSERT INTO public.whatsapp_templates(organization_id, friendly_name, status) VALUES (:org1, 'promo', 'pending');
UPDATE public.whatsapp_templates SET status = 'rejected', rejection_reason = 'conteúdo';
UPDATE public.whatsapp_templates SET status = 'rejected';
SELECT pg_temp.assert(pg_temp.n(:chefe, 'compliance_block') = 1 AND pg_temp.n(:chefe, 'template_rejected') = 1, 'admins avisados uma vez');
SELECT pg_temp.assert(pg_temp.n(:ana, 'compliance_block') + pg_temp.n(:ana, 'template_rejected') = 0, 'não admin não recebe');

-- 7. Nammux: aviso em revisão, movimentação com notify, pedido de entrevista
INSERT INTO public.nammux_notices(organization_id, opportunity_id, contact_id, kind, status) VALUES (:org1, :opp, :cli, 'audiencia', 'planned');
UPDATE public.nammux_notices SET status = 'pending_approval';
UPDATE public.nammux_notices SET status = 'pending_approval';
INSERT INTO public.nammux_process_movements(organization_id, opportunity_id, text, notify) VALUES (:org1, :opp, 'Sentença publicada', true),
  (:org1, :opp, 'Juntada', false);
INSERT INTO public.nammux_interview_requests(organization_id, opportunity_id, contact_id, requested_start_at, status)
  VALUES (:org1, :opp, :cli, '2026-12-23 13:00Z', 'proposed');
SELECT pg_temp.assert(pg_temp.n(:ana, 'nammux_notice_review') = 1, 'aviso em aprovação, sem repetir');
SELECT pg_temp.assert(pg_temp.n(:ana, 'nammux_process_movement') = 1, 'só movimentação com notify');
SELECT pg_temp.assert((SELECT body FROM public.notifications WHERE type = 'nammux_interview_request') = 'Cliente Silva · 23/12/2026 10:00', 'entrevista com data local');

-- 8. Interruptores do Nammux só aparecem com a flag da org
SET LOCAL ROLE authenticated;
SELECT pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
SELECT pg_temp.assert(NOT EXISTS (SELECT 1 FROM public.notification_preferences_list_v1(:org1) WHERE module_key = 'integration:nammux'), 'sem flag, sem Nammux');
RESET ROLE;
INSERT INTO public.integration_feature_flags VALUES ('nammux_notices', :org1, true);
SET LOCAL ROLE authenticated;
SELECT pg_temp.assert((SELECT count(*) FROM public.notification_preferences_list_v1(:org1) WHERE module_key = 'integration:nammux') = 1, 'flag ligada mostra o interruptor dela');
SELECT pg_temp.assert(NOT EXISTS (SELECT 1 FROM public.notification_preferences_list_v1(:org1) WHERE key = 'ligacao_perdida'), 'sem telefonia, sem ligação perdida');
RESET ROLE;

-- 9. Padrão desligado: Beto não recebe "perdida" sem ligar
DELETE FROM public.notifications;
UPDATE public.opportunities SET owner_user_id = :beto, status = 'open' WHERE id = :opp;
UPDATE public.opportunities SET status = 'lost' WHERE id = :opp;
SELECT pg_temp.assert(pg_temp.n(:beto, 'opportunity_assigned') = 1 AND pg_temp.n(:beto, 'opportunity_lost') = 0, 'perdida vem desligada por padrão');

-- 10. Falha ao gravar aviso não derruba a operação
ALTER TABLE public.notifications ADD CONSTRAINT quebra CHECK (type <> 'call_missed');
INSERT INTO public.calls(organization_id, contact_id, user_id, direction, result) VALUES (:org1, :cli, :ana, 'incoming', 'missed');
SELECT pg_temp.assert((SELECT count(*) FROM public.calls) = 4, 'ligação gravada mesmo com o aviso falhando');

SELECT 'notification_producers: OK';
ROLLBACK;
