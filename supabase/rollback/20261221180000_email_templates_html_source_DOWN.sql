-- Rollback de 20261221180000_email_templates_html_source.sql.
-- Tira só as regras de integridade; a COLUNA html_source FICA (como a html): sem janela em que a edge nova grave
-- numa coluna que não existe, e a edge antiga simplesmente a ignora. Ordem: este arquivo, depois reverter a edge
-- email-settings e a tela (em qualquer ordem). Para apagar o código-fonte guardado (opcional, depois):
--   ALTER TABLE public.email_templates DROP COLUMN html_source;
BEGIN;
ALTER TABLE public.email_templates DROP CONSTRAINT IF EXISTS email_templates_html_source_only_with_html;
ALTER TABLE public.email_templates DROP CONSTRAINT IF EXISTS email_templates_html_source_size;
COMMIT;
