-- Desfaz 20261228060000: remove o tipo se nenhum documento o usa; senão só desativa.
delete from public.organization_document_types
 where document_type_id in (select id from public.document_types where organization_id is null and code = 'CERTIDAO_NATIMORTO');
delete from public.document_types t
 where t.organization_id is null and t.code = 'CERTIDAO_NATIMORTO'
   and not exists (select 1 from public.documents d where d.document_type_id = t.id);
update public.document_types set is_active = false
 where organization_id is null and code = 'CERTIDAO_NATIMORTO';
