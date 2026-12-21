-- HTML próprio: o código que a pessoa colou (já limpo) fica separado do HTML final enviado.
-- Rollback: supabase/rollback/20261221180000_email_templates_html_source_DOWN.sql
-- Por quê: no salvamento o CSS do <style> é aplicado nos elementos (inline, para o Gmail). Se o editor recarregasse
-- o HTML final, os style="" já copiados ganhariam do <style> e editar a fonte ou a cor não mudaria mais nada.
-- Agora o editor mostra html_source, e o servidor refaz o inline a partir dele a cada salvamento; o envio continua
-- lendo html.
-- Concessão: como a escrita de email_templates é por coluna (20261221120000), a coluna nova NÃO é gravável pelo
-- navegador (nenhum GRANT para ela). Só a edge email-settings grava, como o html.

ALTER TABLE public.email_templates ADD COLUMN IF NOT EXISTS html_source text NULL;
ALTER TABLE public.email_templates DROP CONSTRAINT IF EXISTS email_templates_html_source_size;
ALTER TABLE public.email_templates ADD CONSTRAINT email_templates_html_source_size CHECK (html_source IS NULL OR octet_length(html_source) <= 65536);
-- Modelo sem HTML não tem código-fonte.
ALTER TABLE public.email_templates DROP CONSTRAINT IF EXISTS email_templates_html_source_only_with_html;
ALTER TABLE public.email_templates ADD CONSTRAINT email_templates_html_source_only_with_html CHECK (html_source IS NULL OR html IS NOT NULL);
