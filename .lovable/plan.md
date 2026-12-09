# Nome do cliente no envio de contrato (SuvSign V2)

## Causa confirmada
O cadastro do Marcus tem três campos de nome:
- Nome completo: "Marcus Vinicius Oliveira da Silva Junior" (o que aparece no contato)
- Primeiro nome: "Marcus"
- Sobrenome: "Oliveira da Silva Junior"

A tela de envio monta o nome juntando **primeiro nome + sobrenome**, e só usa o nome completo quando esses dois estão vazios. Como "Vinicius" não está em nenhum dos dois, ele some do contrato e do signatário.

## Correção
- No envio de contrato, usar o **nome completo** do contato como nome do cliente e do signatário.
- Primeiro nome e sobrenome do contrato passam a sair do nome completo (primeira palavra / restante); os campos separados só são usados se o nome completo estiver vazio.
- Vale para a tela "Dados e signatários", para o signatário e para as variáveis do documento.
- Nada muda no cadastro do contato, no Comercial ou no Atendimento.

## Detalhes técnicos
- `supabase/functions/signature-requests/index.ts` (~linhas 328–360): `name = full_name` quando preenchido; `first_name`/`last_name` derivados de `full_name`, com fallback para as colunas.
- Teste Deno para a regra (full_name divergente das colunas → usa full_name).
- Republicar `signature-requests`.
