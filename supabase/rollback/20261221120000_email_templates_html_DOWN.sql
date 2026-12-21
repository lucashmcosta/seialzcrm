-- Rollback de 20261221120000_email_templates_html.sql.
-- Rodar só DEPOIS de reverter as edges. Volta fn_cadence_prepare_send ao texto anterior.
-- A coluna html e a concessão por coluna FICAM de propósito: apagar a coluna perderia os HTML gravados, e devolver
-- a escrita da tabela inteira deixaria o navegador gravar html sem limpeza. Para voltar todos os modelos ao e-mail
-- padrão: UPDATE public.email_templates SET html = NULL WHERE html IS NOT NULL;
BEGIN;
DO $$ DECLARE d text; n text; i int; j int; BEGIN
  d := pg_get_functiondef('public.fn_cadence_prepare_send(uuid)'::regprocedure);
  i := position('  -- O modelo pode ter virado marketing depois de o passo ser salvo' in d);
  j := position($a$  IF st.is_marketing AND NOT fn_contact_marketing_allowed($a$ in d);
  n := CASE WHEN i > 0 AND j > i THEN substr(d, 1, i - 1) || substr(d, j) ELSE d END;
  IF position('vale o mais restritivo' in n) > 0 THEN
    RAISE EXCEPTION 'DOWN email html: não consegui remover o trecho de fn_cadence_prepare_send';
  END IF;
  EXECUTE n;
END $$;
COMMIT;
