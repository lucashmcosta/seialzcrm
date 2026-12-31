# ADR-0016 — Saída de dados genérica por organização

Status: proposto (2026-12-31).

## Contexto
Um sistema externo de uma organização precisava ler as vendas ganhas com contato, contrato, conversa e alguns campos personalizados. A primeira versão foi uma função feita para essa organização, com o id dela e os campos em secrets com o nome dela. Isso põe regra de um cliente no núcleo multi-tenant.

## Decisão
- Uma integração do catálogo, `data-export` ("Saída de dados"), ligada e configurada por organização em Configurações → Integrações.
- O que sai fica em `organization_integrations.config_values`: dados do contato marcados, contrato, conversa e campos personalizados (por id, com o nome de saída escolhido). Módulo e tipo de cada campo são gravados pelo servidor a partir de `custom_field_definitions`.
- Acesso só de leitura, por chave (`data_export_credentials.key_id`) mais assinatura HMAC com horário (`_shared/client-portal/hmac.ts`). O segredo é gerado no servidor, mostrado uma vez e guardado cifrado com `INTEGRATION_CREDENTIALS_KEY`. Trocar a chave deixa a anterior valer 24 horas.
- O Seialz entrega fatos (quem assinou e quando); o que conta como "contrato assinado" é decidido por quem recebe.
- Fica de fora, sempre: arquivos, imagens e números de documento, texto de conversa, senhas.

## Por quê
- Nada fixo de uma organização no código; outra organização usa a mesma integração sem deploy.
- As chaves de `organization_api_keys` ficam legíveis por qualquer membro e não são cifradas: servem para receber leads, não para mandar dado pessoal para fora.
- Pull assinado é o formato que o primeiro consumidor já usa. Envio por evento (`integration_jobs` + `webhook:dispatch`) pode vir depois sem mudar a configuração.

## Consequências
- Campo apagado ou com tipo trocado faz a saída responder 409 `campo_ausente`, em vez de mandar em branco.
- Cada leitura grava uma linha em `integration_audit_logs` só com a quantidade, e atualiza `last_used_at` da chave.
- Documentos e situação da conversa entram como opções (desligadas por padrão). O que falta de documento usa a regra do agente de atendimento (`_shared/documentos/grupos.ts`), para os dois lados nunca discordarem.
