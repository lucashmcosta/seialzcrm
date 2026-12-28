-- Catálogo global: certidão de natimorto.
-- Usada no salário-maternidade quando o bebê nasce sem vida (no lugar da certidão de nascimento).
-- Só entra no catálogo; cada organização decide se habilita (organization_document_types).
insert into public.document_types
  (organization_id, code, name, category_code, owner_type, cardinality,
   reference_kind, validity_mode, validity_days, has_two_sides,
   is_syncable, is_required, is_active, sort_order)
select null, 'CERTIDAO_NATIMORTO', 'Certidão de natimorto', 'IDENTIFICACAO', 'contact', 'single',
       'none', 'none', null, false, true, false, true, 70
where not exists (
  select 1 from public.document_types
  where organization_id is null and code = 'CERTIDAO_NATIMORTO' and deleted_at is null
);
