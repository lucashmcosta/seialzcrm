-- Acompanhar notificações de outros usuários (entrega 3 da central de notificações).
--   * Quem tem a permissão "Acompanhar notificações de outros usuários" (Perfis › Ferramentas; perfil de
--     sistema sempre tem) escolhe o que acompanhar: pessoas, equipes inteiras ou a organização toda. Ninguém é avisado.
--   * A partir daí, cada aviso pessoal de quem está no alvo gera uma cópia para quem acompanha: linha própria em
--     notifications (about_user_id = dono do aviso), com leitura separada. Sem retroativo.
--   * Também separa avisos de módulo (widgets e integrações) do núcleo: ver module_key em notification_types.
--   * A cópia passa pelos interruptores de quem acompanha. Não depende dos interruptores da pessoa acompanhada.
--   * Só tipos do catálogo com followable = true geram cópia. Avisos para a organização inteira (warning, info) e
--     o alerta de WhatsApp (já vai para todos os admins) não geram cópia, para não duplicar.
-- Rollback: supabase/rollback/20261222130000_notification_follows_DOWN.sql

-- 1. Coluna da cópia. Sem FK de propósito: a validação varreria ~1,2 mi de linhas; o nome vem da lista de acompanhamento.
ALTER TABLE public.notifications ADD COLUMN about_user_id uuid;
COMMENT ON COLUMN public.notifications.about_user_id IS 'Preenchida só em cópias de acompanhamento: usuário dono do aviso original.';

-- Catálogo: quem gera cópia, e avisos que pertencem a um módulo (widget ou integração).
--   * A central não conhece módulo nenhum: o módulo registra os próprios tipos com module_key/module_label na
--     migration dele, e a tela de preferências agrupa pelo module_label. Quem vê o interruptor continua em audience
--     (ex.: module:<widget_key> = widget ligado na org; flag:<nome> = integração liberada).
ALTER TABLE public.notification_types ADD COLUMN followable boolean NOT NULL DEFAULT true;
ALTER TABLE public.notification_types ADD COLUMN module_key text CHECK (module_key ~ '^(widget|integration):[a-z0-9_]+$');
ALTER TABLE public.notification_types ADD COLUMN module_label text;
ALTER TABLE public.notification_types ADD CONSTRAINT notification_types_module_label_chk
  CHECK ((module_key IS NULL) = (module_label IS NULL));
-- Grupos fixos só para avisos do núcleo do CRM; aviso de módulo usa o grupo 'modulo'.
ALTER TABLE public.notification_types DROP CONSTRAINT notification_types_group_key_check;
ALTER TABLE public.notification_types ADD CONSTRAINT notification_types_group_key_check
  CHECK (group_key IN ('tarefas', 'oportunidades', 'conversas', 'documentos', 'telefonia', 'administracao', 'modulo'));
ALTER TABLE public.notification_types ADD CONSTRAINT notification_types_group_module_chk
  CHECK ((group_key = 'modulo') = (module_key IS NOT NULL));

UPDATE public.notification_types SET followable = false WHERE key = 'alerta_whatsapp';
-- A classificação é do widget process_classification, não da central.
UPDATE public.notification_types
   SET group_key = 'modulo', module_key = 'widget:process_classification', module_label = 'Classificação do processo',
       label = 'Certificação e correção da classificação', description = NULL
 WHERE key = 'classificacao';

-- 2. Permissão nova: o perfil de sistema (rbac_full_perms) recebe a chave.
DO $$ DECLARE d text; n text; BEGIN
  d := pg_get_functiondef('public.rbac_full_perms()'::regprocedure);
  n := replace(d, '"corrigir_motivo_perda":true}', '"corrigir_motivo_perda":true,"acompanhar_notificacoes":true}');
  IF n = d THEN RAISE EXCEPTION 'follows: trecho de rbac_full_perms não encontrado'; END IF;
  EXECUTE n;
END $$;

-- A pessoa pode acompanhar outras nessa organização? (membro ativo + perfil de sistema ou permissão ligada)
CREATE OR REPLACE FUNCTION public.fn_can_follow_notifications_v1(_user_id uuid, _organization_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
      FROM public.user_organizations uo
      JOIN public.permission_profiles p ON p.id = uo.permission_profile_id
     WHERE uo.user_id = _user_id AND uo.organization_id = _organization_id AND uo.is_active
       AND (p.is_system OR coalesce((p.permissions_v2 #>> '{ferramentas,acompanhar_notificacoes}')::boolean, false)));
$$;
REVOKE ALL ON FUNCTION public.fn_can_follow_notifications_v1(uuid, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.fn_can_follow_notifications_v1(uuid, uuid) TO service_role;

-- 3. Quem acompanha o quê: uma pessoa, uma equipe (membros de agora e futuros) ou a organização inteira.
CREATE TABLE public.notification_follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  follower_user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  target_type text NOT NULL CHECK (target_type IN ('user', 'team', 'organization')),
  target_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((target_type = 'organization') = (target_id IS NULL)),
  CHECK (target_type <> 'user' OR target_id <> follower_user_id)
);
CREATE UNIQUE INDEX notification_follows_uq ON public.notification_follows
  (organization_id, follower_user_id, target_type, coalesce(target_id, '00000000-0000-0000-0000-000000000000'::uuid));
-- Para achar quem acompanha a cada aviso.
CREATE INDEX idx_notification_follows_target ON public.notification_follows (organization_id, target_type, target_id);
-- Só quem acompanha lê (a pessoa acompanhada não vê); escrita só pela RPC.
ALTER TABLE public.notification_follows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Usuário lê o que ele acompanha" ON public.notification_follows
  FOR SELECT TO authenticated
  USING (follower_user_id = public.current_user_id() AND organization_id = ANY (public.current_user_org_ids()));
REVOKE ALL ON public.notification_follows FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.notification_follows TO authenticated;
GRANT ALL ON public.notification_follows TO service_role;

-- 4. Gatilho: antes de aplicar a preferência do dono, gera as cópias (assim a cópia sai mesmo que o dono tenha
--    desligado o aviso). Cada cópia volta a passar pelo gatilho e aplica os interruptores de quem acompanha;
--    about_user_id preenchido impede cópia da cópia.
CREATE OR REPLACE FUNCTION public.fn_notifications_apply_preferences()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_copy public.notifications;
  v_follower uuid;
BEGIN
  IF NEW.about_user_id IS NULL
     AND EXISTS (SELECT 1 FROM public.notification_types t WHERE NEW.type = ANY (t.codes) AND t.followable) THEN
    -- Uma cópia por pessoa, mesmo que ela acompanhe o dono por mais de um caminho; nunca para o próprio dono.
    FOR v_follower IN
      SELECT DISTINCT f.follower_user_id
        FROM public.notification_follows f
       WHERE f.organization_id = NEW.organization_id
         AND f.follower_user_id <> NEW.user_id
         AND (f.target_type = 'organization'
              OR (f.target_type = 'user' AND f.target_id = NEW.user_id)
              OR (f.target_type = 'team' AND EXISTS (
                    SELECT 1 FROM public.team_members tm
                     WHERE tm.team_id = f.target_id AND tm.user_id = NEW.user_id)))
         AND public.fn_can_follow_notifications_v1(f.follower_user_id, f.organization_id)
    LOOP
      v_copy := NEW;
      v_copy.id := gen_random_uuid();
      v_copy.user_id := v_follower;
      v_copy.about_user_id := NEW.user_id;
      v_copy.read_at := NULL;
      INSERT INTO public.notifications SELECT (v_copy).*;
    END LOOP;
  END IF;

  IF NOT public.fn_notification_enabled_v1(NEW.user_id, NEW.organization_id, NEW.type) THEN
    RETURN NULL; -- desligado: o aviso não é gravado
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.fn_notifications_apply_preferences() FROM PUBLIC, anon, authenticated;

-- 5. RPCs da tela "Acompanhar".
-- Lista o que dá para acompanhar: a organização, as equipes e as pessoas (membros ativos e quem ainda é acompanhado
-- mas saiu, para poder desmarcar).
CREATE OR REPLACE FUNCTION public.notification_follows_list_v1(_organization_id uuid)
RETURNS TABLE (target_type text, target_id uuid, name text, detail text, avatar_url text, following boolean)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := public.current_user_id();
BEGIN
  IF v_user IS NULL OR NOT (_organization_id = ANY (public.current_user_org_ids()))
     OR NOT public.fn_can_follow_notifications_v1(v_user, _organization_id) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
    SELECT 'organization'::text, NULL::uuid, o.name::text, NULL::text, NULL::text,
           EXISTS (SELECT 1 FROM public.notification_follows f
                    WHERE f.organization_id = _organization_id AND f.follower_user_id = v_user AND f.target_type = 'organization')
      FROM public.organizations o WHERE o.id = _organization_id;
  RETURN QUERY
    SELECT 'team'::text, t.id, t.name, (SELECT count(*) FROM public.team_members tm WHERE tm.team_id = t.id)::text, NULL::text,
           EXISTS (SELECT 1 FROM public.notification_follows f
                    WHERE f.organization_id = _organization_id AND f.follower_user_id = v_user
                      AND f.target_type = 'team' AND f.target_id = t.id)
      FROM public.teams t WHERE t.organization_id = _organization_id
     ORDER BY lower(t.name);
  RETURN QUERY
    SELECT 'user'::text, u.id, coalesce(u.full_name, u.email), u.email, u.avatar_url, (f.id IS NOT NULL)
      FROM public.users u
      LEFT JOIN public.notification_follows f
        ON f.organization_id = _organization_id AND f.follower_user_id = v_user AND f.target_type = 'user' AND f.target_id = u.id
     WHERE u.id <> v_user
       AND (f.id IS NOT NULL
            OR EXISTS (SELECT 1 FROM public.user_organizations uo
                        WHERE uo.user_id = u.id AND uo.organization_id = _organization_id AND uo.is_active))
     ORDER BY lower(coalesce(u.full_name, u.email));
END;
$$;

CREATE OR REPLACE FUNCTION public.notification_follows_set_v1(_organization_id uuid, _target_type text, _target_id uuid, _follow boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := public.current_user_id();
  v_target uuid := CASE WHEN _target_type = 'organization' THEN NULL ELSE _target_id END;
BEGIN
  IF v_user IS NULL OR NOT (_organization_id = ANY (public.current_user_org_ids()))
     OR NOT public.fn_can_follow_notifications_v1(v_user, _organization_id) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  IF _follow IS NULL OR _target_type IS NULL OR _target_type NOT IN ('user', 'team', 'organization')
     OR (_target_type <> 'organization' AND v_target IS NULL)
     OR (_target_type = 'user' AND v_target = v_user) THEN
    RAISE EXCEPTION 'invalid_follow' USING ERRCODE = '22023';
  END IF;
  IF NOT _follow THEN
    DELETE FROM public.notification_follows f
     WHERE f.organization_id = _organization_id AND f.follower_user_id = v_user
       AND f.target_type = _target_type AND f.target_id IS NOT DISTINCT FROM v_target;
    RETURN;
  END IF;
  IF _target_type = 'user' AND NOT EXISTS (SELECT 1 FROM public.user_organizations uo
                  WHERE uo.user_id = v_target AND uo.organization_id = _organization_id AND uo.is_active) THEN
    RAISE EXCEPTION 'user_not_in_organization' USING ERRCODE = '22023';
  END IF;
  IF _target_type = 'team' AND NOT EXISTS (SELECT 1 FROM public.teams t
                  WHERE t.id = v_target AND t.organization_id = _organization_id) THEN
    RAISE EXCEPTION 'team_not_in_organization' USING ERRCODE = '22023';
  END IF;
  INSERT INTO public.notification_follows (organization_id, follower_user_id, target_type, target_id)
  VALUES (_organization_id, v_user, _target_type, v_target)
  ON CONFLICT DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION public.notification_follows_list_v1(uuid),
  public.notification_follows_set_v1(uuid, text, uuid, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.notification_follows_list_v1(uuid),
  public.notification_follows_set_v1(uuid, text, uuid, boolean) TO authenticated, service_role;

-- 6. A lista de preferências passa a dizer o módulo de cada aviso (a tela agrupa por ele).
DROP FUNCTION public.notification_preferences_list_v1(uuid);
CREATE FUNCTION public.notification_preferences_list_v1(_organization_id uuid)
RETURNS TABLE (key text, group_key text, label text, description text, enabled boolean, default_enabled boolean,
               sort_order integer, module_key text, module_label text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := public.current_user_id();
BEGIN
  IF v_user IS NULL OR NOT (_organization_id = ANY (public.current_user_org_ids())) THEN
    RAISE EXCEPTION 'forbidden' USING ERRCODE = '42501';
  END IF;
  RETURN QUERY
    SELECT t.key, t.group_key, t.label, t.description, coalesce(p.enabled, t.default_enabled), t.default_enabled, t.sort_order,
           t.module_key, t.module_label
      FROM public.notification_types t
      LEFT JOIN public.notification_preferences p
        ON p.type_key = t.key AND p.user_id = v_user AND p.organization_id = _organization_id
     WHERE public.fn_notification_audience_ok_v1(_organization_id, t.audience)
     ORDER BY t.sort_order;
END;
$$;
REVOKE ALL ON FUNCTION public.notification_preferences_list_v1(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.notification_preferences_list_v1(uuid) TO authenticated, service_role;

SELECT pg_notify('pgrst', 'reload schema');
