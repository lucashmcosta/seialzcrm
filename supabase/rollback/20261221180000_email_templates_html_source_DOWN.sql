-- Rollback de 20261221180000_email_templates_html_source.sql.
-- ORDEM (na mesma janela): 1) reverter a tela; 2) rodar este arquivo; 3) reverter a edge email-settings.
-- A regra "código-fonte só com html" cai primeiro: com ela, a edge antiga não conseguiria "Remover HTML"
-- (grava html nulo sem mexer no html_source). O html final (enviado) fica intacto; o código-fonte guardado é apagado.
BEGIN;
ALTER TABLE public.email_templates DROP CONSTRAINT IF EXISTS email_templates_html_source_only_with_html;
ALTER TABLE public.email_templates DROP CONSTRAINT IF EXISTS email_templates_html_source_size;
ALTER TABLE public.email_templates DROP COLUMN IF EXISTS html_source;
COMMIT;
