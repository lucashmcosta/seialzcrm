-- Rollback de 20261221180000_email_templates_html_source.sql. Rodar só depois de reverter a edge email-settings e a
-- tela. Apaga o código-fonte guardado; o html final (enviado) fica intacto.
BEGIN;
ALTER TABLE public.email_templates DROP CONSTRAINT IF EXISTS email_templates_html_source_only_with_html;
ALTER TABLE public.email_templates DROP CONSTRAINT IF EXISTS email_templates_html_source_size;
ALTER TABLE public.email_templates DROP COLUMN IF EXISTS html_source;
COMMIT;
