-- HTML próprio (opcional) nos modelos de e-mail. Plano: ~/.claude/plans/email-html-proprio.md (v2).
-- Rollback: supabase/rollback/20261221120000_email_templates_html_DOWN.sql
--
-- 1. Coluna html (nula = e-mail padrão de hoje, sem mudança nenhuma).
-- 2. Só o servidor grava o html: concessão por coluna, como em organization_email_settings. O navegador continua
--    gravando o resto do modelo com o mesmo payload de hoje (EmailSettings.tsx manda organization_id e updated_at
--    tanto no insert quanto no update; excluir manda deleted_at). A RLS de admin continua valendo por cima.
--    ATENÇÃO: com concessão por coluna, toda coluna nova desta tabela que a tela grave precisa de GRANT explícito.
-- 3. Régua: o modelo que virou marketing depois de entrar no passo passa a valer como marketing (aceite, limite
--    semanal e descadastro). Antes, valia só o is_marketing copiado para o passo quando ele foi salvo.

ALTER TABLE public.email_templates ADD COLUMN IF NOT EXISTS html text NULL;
ALTER TABLE public.email_templates DROP CONSTRAINT IF EXISTS email_templates_html_size;
ALTER TABLE public.email_templates ADD CONSTRAINT email_templates_html_size CHECK (html IS NULL OR octet_length(html) <= 65536);

REVOKE INSERT, UPDATE ON public.email_templates FROM authenticated;
GRANT INSERT (organization_id, name, subject, body, is_marketing, updated_at, created_by) ON public.email_templates TO authenticated;
GRANT UPDATE (organization_id, name, subject, body, is_marketing, updated_at, deleted_at) ON public.email_templates TO authenticated;

-- is_marketing efetivo na régua: injeta e confere que entrou (mesmo método das migrações do avaliador).
DO $$ DECLARE d text; n text; BEGIN
  d := pg_get_functiondef('public.fn_cadence_prepare_send(uuid)'::regprocedure);
  IF position('vale o mais restritivo' in d) > 0 THEN RETURN; END IF; -- já aplicada
  n := replace(d, $a$  IF st.is_marketing AND NOT fn_contact_marketing_allowed($a$,
$b$  -- O modelo pode ter virado marketing depois de o passo ser salvo: vale o mais restritivo.
  -- IF aninhado de propósito: em passo de WhatsApp, v_email_tpl nunca recebe valor, e ler um campo dele dá erro
  -- mesmo atrás de um AND (o PL/pgSQL precisa do tipo do campo para montar a expressão).
  IF st.kind = 'email' THEN
    IF coalesce(v_email_tpl.is_marketing, false) AND NOT coalesce(st.is_marketing, false) THEN
      st.is_marketing := true;
      UPDATE cadence_sends SET is_marketing = true, updated_at = now() WHERE id = s.id;
    END IF;
  END IF;

  IF st.is_marketing AND NOT fn_contact_marketing_allowed($b$);
  IF position('vale o mais restritivo' in n) = 0 THEN
    RAISE EXCEPTION 'email html: trecho de fn_cadence_prepare_send não encontrado';
  END IF;
  EXECUTE n;
END $$;
