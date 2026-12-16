-- Central de notificações (20261216120000): banco descartável, fixture mínima própria.
-- psql -d BANCO_DESCARTAVEL -v ON_ERROR_STOP=1 -f supabase/tests/notifications_center.sql
BEGIN;
SET LOCAL lc_messages = 'C';
DO $$ BEGIN IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
  IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
  IF NOT EXISTS(SELECT FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role NOLOGIN; END IF; END $$;
CREATE SCHEMA IF NOT EXISTS auth;
CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$SELECT nullif(current_setting('test.auth', true), '')::uuid$$;
CREATE TYPE public.task_status AS ENUM ('open', 'completed', 'canceled');
CREATE TABLE public.users(id uuid PRIMARY KEY, auth_user_id uuid);
CREATE TABLE public.tasks(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL, title text NOT NULL,
  status public.task_status NOT NULL DEFAULT 'open', assigned_user_id uuid, due_at timestamptz, deleted_at timestamptz);
CREATE TABLE public.notifications(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), organization_id uuid NOT NULL, user_id uuid NOT NULL,
  type text NOT NULL, title text NOT NULL, body text, entity_type text, entity_id uuid, read_at timestamptz, created_at timestamptz DEFAULT now());
CREATE FUNCTION public.current_user_id() RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT id FROM public.users WHERE auth_user_id = auth.uid()$$;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY sel ON public.notifications FOR SELECT USING (user_id = public.current_user_id());
CREATE POLICY upd ON public.notifications FOR UPDATE USING (user_id = public.current_user_id());
GRANT USAGE ON SCHEMA public, auth TO authenticated, service_role;
GRANT SELECT, UPDATE ON public.notifications TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.tasks TO authenticated;
-- trigger existente em produção (a migration só troca a função)
CREATE FUNCTION public.notify_task_assigned() RETURNS trigger LANGUAGE plpgsql AS $$BEGIN RETURN NEW; END$$;
CREATE TRIGGER task_assigned_notification AFTER INSERT OR UPDATE ON public.tasks FOR EACH ROW WHEN (NEW.deleted_at IS NULL)
  EXECUTE FUNCTION public.notify_task_assigned();

\ir ../migrations/20261216120000_notifications_center.sql
-- índice sem CONCURRENTLY (dentro de transação), mesmo predicado
CREATE INDEX idx_notifications_center ON public.notifications (user_id, created_at DESC)
  WHERE type <> ALL ('{whatsapp_message,new_message,handoff}'::text[]);

CREATE FUNCTION pg_temp.assert(ok boolean, message text) RETURNS void LANGUAGE plpgsql AS $$BEGIN IF ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'FAIL: %', message; END IF; END$$;
CREATE FUNCTION pg_temp.n(_user uuid, _type text) RETURNS integer LANGUAGE sql AS $$
  SELECT count(*)::integer FROM public.notifications WHERE user_id = _user AND type = _type$$;

-- org 0001/0002; Ana = user ...a1 (auth ...f1), Beto = user ...b2 (auth ...f2)
\set org1 '''00000000-0000-0000-0000-000000000001'''
\set org2 '''00000000-0000-0000-0000-000000000002'''
\set ana  '''00000000-0000-0000-0000-0000000000a1'''
\set beto '''00000000-0000-0000-0000-0000000000b2'''
INSERT INTO public.users VALUES (:ana, '00000000-0000-0000-0000-0000000000f1'), (:beto, '00000000-0000-0000-0000-0000000000f2');

-- 1. Tarefa atribuída
-- automação (sem usuário logado) cria tarefa para Ana → avisa (antes não avisava)
SELECT set_config('test.auth', '', true);
INSERT INTO public.tasks(id, organization_id, title, assigned_user_id) VALUES ('10000000-0000-0000-0000-000000000001', :org1, 'Ligar', :ana);
SELECT pg_temp.assert(pg_temp.n(:ana, 'task_assigned') = 1, 'automação atribuindo avisa');
-- Ana cria tarefa para si mesma → não avisa
SELECT set_config('test.auth', '00000000-0000-0000-0000-0000000000f1', true);
INSERT INTO public.tasks(id, organization_id, title, assigned_user_id) VALUES ('10000000-0000-0000-0000-000000000002', :org1, 'Minha', :ana);
SELECT pg_temp.assert(pg_temp.n(:ana, 'task_assigned') = 1, 'atribuir a si mesmo não avisa');
-- Ana passa a tarefa para Beto → avisa Beto
UPDATE public.tasks SET assigned_user_id = :beto WHERE id = '10000000-0000-0000-0000-000000000002';
SELECT pg_temp.assert(pg_temp.n(:beto, 'task_assigned') = 1, 'reatribuir avisa o novo responsável');
-- editar outro campo não avisa de novo
UPDATE public.tasks SET title = 'Minha 2' WHERE id = '10000000-0000-0000-0000-000000000002';
SELECT pg_temp.assert(pg_temp.n(:beto, 'task_assigned') = 1, 'editar título não avisa');
-- tirar o responsável não quebra a edição (antes: NOT NULL em notifications.user_id)
UPDATE public.tasks SET assigned_user_id = NULL WHERE id = '10000000-0000-0000-0000-000000000002';
SELECT pg_temp.assert((SELECT assigned_user_id IS NULL FROM public.tasks WHERE id = '10000000-0000-0000-0000-000000000002'), 'desatribuir funciona');
-- tarefa concluída que muda de responsável não avisa
INSERT INTO public.tasks(id, organization_id, title, status, assigned_user_id) VALUES ('10000000-0000-0000-0000-000000000003', :org1, 'Feita', 'completed', :ana);
UPDATE public.tasks SET assigned_user_id = :beto WHERE id = '10000000-0000-0000-0000-000000000003';
SELECT pg_temp.assert(pg_temp.n(:beto, 'task_assigned') = 1, 'tarefa concluída não avisa');

-- 2. Lembretes de prazo
DELETE FROM public.tasks;
INSERT INTO public.tasks(id, organization_id, title, assigned_user_id, due_at) VALUES
  ('20000000-0000-0000-0000-000000000001', :org1, 'Em 30 min', :ana, now() + interval '30 minutes'),
  ('20000000-0000-0000-0000-000000000002', :org1, 'Em 3 h', :ana, now() + interval '3 hours'),
  ('20000000-0000-0000-0000-000000000003', :org1, 'Venceu há 10 min', :ana, now() - interval '10 minutes'),
  ('20000000-0000-0000-0000-000000000004', :org1, 'Venceu há 3 dias', :ana, now() - interval '3 days'),
  ('20000000-0000-0000-0000-000000000005', :org1, 'Sem responsável', NULL, now() + interval '10 minutes');
INSERT INTO public.tasks(id, organization_id, title, status, assigned_user_id, due_at) VALUES
  ('20000000-0000-0000-0000-000000000006', :org1, 'Concluída', 'completed', :ana, now() + interval '10 minutes');
DELETE FROM public.notifications;
SELECT pg_temp.assert(public.fn_notify_tasks_due_v1() = 2, 'cron: 1 vence em breve + 1 atrasada');
SELECT pg_temp.assert(pg_temp.n(:ana, 'task_due_soon') = 1, 'vence em breve só dentro de 1h');
SELECT pg_temp.assert(pg_temp.n(:ana, 'task_overdue') = 1, 'atraso antigo (3 dias) não avisa');
SELECT pg_temp.assert(public.fn_notify_tasks_due_v1() = 0, 'segunda execução não repete');
-- adiar a tarefa atrasada para daqui a 20 min → avisa "vence em breve" de novo
UPDATE public.tasks SET due_at = now() + interval '20 minutes' WHERE id = '20000000-0000-0000-0000-000000000003';
SELECT pg_temp.assert(public.fn_notify_tasks_due_v1() = 1, 'prazo novo avisa de novo');
SELECT pg_temp.assert(pg_temp.n(:ana, 'task_due_soon') = 2, 'duas tarefas em breve');
-- cron não é executável por usuário
SELECT pg_temp.assert(NOT has_function_privilege('authenticated', 'public.fn_notify_tasks_due_v1()', 'EXECUTE'), 'cron fechado para authenticated');

-- 3. Central: lista, contador, marcar todas
DELETE FROM public.notifications;
INSERT INTO public.notifications(organization_id, user_id, type, title, created_at, read_at) VALUES
  (:org1, :ana, 'task_assigned', 'visível', now(), NULL),
  (:org1, :ana, 'opportunity_won', 'visível lida', now() - interval '1 hour', now()),
  (:org1, :ana, 'whatsapp_message', 'conversa', now(), NULL),
  (:org1, :ana, 'new_message', 'conversa', now(), NULL),
  (:org1, :ana, 'handoff', 'conversa', now(), NULL),
  (:org1, :ana, 'warning', 'antiga', now() - interval '40 days', NULL),
  (:org2, :ana, 'task_assigned', 'outra org', now(), NULL),
  (:org1, :beto, 'task_assigned', 'do Beto', now(), NULL);

SET LOCAL ROLE authenticated;
SELECT set_config('test.auth', '00000000-0000-0000-0000-0000000000f1', true);
SELECT pg_temp.assert((SELECT count(*) FROM public.notifications_center_list_v1(:org1)) = 2, 'lista: sem conversa, sem antiga, sem outra org, sem do Beto');
SELECT pg_temp.assert(public.notifications_center_unread_count_v1(:org1) = 1, 'contador: só não lidas visíveis');
SELECT pg_temp.assert((SELECT title FROM public.notifications_center_list_v1(:org1) LIMIT 1) = 'visível', 'ordem: mais nova primeiro');
SELECT pg_temp.assert(public.notifications_center_mark_all_read_v1(:org1) = 1, 'marcar todas: 1');
SELECT pg_temp.assert(public.notifications_center_unread_count_v1(:org1) = 0, 'contador zera');
SELECT pg_temp.assert(public.notifications_center_unread_count_v1(:org2) = 1, 'outra org intacta');
-- Beto não vê nada da Ana
SELECT set_config('test.auth', '00000000-0000-0000-0000-0000000000f2', true);
SELECT pg_temp.assert((SELECT count(*) FROM public.notifications_center_list_v1(:org1)) = 1, 'Beto só vê a dele');
RESET ROLE;
SELECT pg_temp.assert((SELECT read_at IS NULL FROM public.notifications WHERE type = 'whatsapp_message'), 'marcar todas não mexe nas de conversa');
SELECT pg_temp.assert((SELECT read_at IS NULL FROM public.notifications WHERE title = 'antiga'), 'marcar todas não mexe nas antigas');
SELECT pg_temp.assert(NOT has_function_privilege('anon', 'public.notifications_center_list_v1(uuid, integer)', 'EXECUTE'), 'anon fora');

\echo 'notifications_center: OK'
ROLLBACK;
