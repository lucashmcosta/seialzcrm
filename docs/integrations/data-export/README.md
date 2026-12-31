# Saída de dados (`data-export`)

Deixa um sistema externo ler, de uma organização, as vendas ganhas com o que ela marcar. Só leitura. Decisão: [ADR-0016](../../decisions/0016-data-export.md).

## Ligar
Configurações → Integrações → Saída de dados (precisa de `can_manage_integrations`):
1. Marcar o que sai: nome, CPF, telefone, e-mail, endereço, contrato, conversa e campos personalizados. Em "Acompanhamento": documentos e situação da conversa (com o texto do motivo da passagem, se marcado).
2. Salvar (cria a conexão ligada).
3. Gerar chave. O segredo aparece uma vez.

## Pedido
`POST {SUPABASE_URL}/functions/v1/data-export`

| Cabeçalho | Valor |
|---|---|
| `x-seialz-key-id` | a chave (`sd_` + 20 hex) |
| `x-seialz-timestamp` | segundos Unix; tolerância de 300 s |
| `x-seialz-signature` | `sha256=` + hex(HMAC-SHA256(segredo, `"{timestamp}.{corpo}"`)) |

Corpo (campo desconhecido é recusado com 400):
- `{"op":"ganhas","desde":"<ISO>","ids":["<uuid>"],"somente_ids":false}`: vendas ganhas, com ganho desde `desde` (ou sem data de ganho), mais as de `ids`. Até 2000 ids.
- `{"op":"resumo","ids":["<uuid>"]}`: `id`, `status` e `ganha_em` de todas as ganhas e das de `ids`, em qualquer situação.

## Resposta de `ganhas`
```json
{ "vendas": [{
  "id": "…", "status": "won", "ganha_em": "…",
  "contato": { "id": "…", "nome": "…", "cpf": "…", "telefone": "…", "email": null,
               "endereco": { "cep": "…", "logradouro": "…", "numero": "…", "complemento": null, "bairro": "…", "cidade": "…", "uf": "…" } },
  "campos": { "<nome de saída>": "texto | AAAA-MM-DD | número | true/false | [lista]" },
  "conversa_id": "…",
  "contratos": [{ "id": "…", "status": "completed", "enviado_em": "…", "concluido_em": "…",
                  "assinantes": [{ "papel": "…", "status": "signed", "assinado_em": "…" }] }]
}]}
```
Só aparecem as chaves marcadas. `contato.id` sempre vem. `contratos` vem do mais novo para o mais antigo.

Com **Documentos** marcado:
```json
"documentos": {
  "itens": [{ "tipo": "RG", "nome": "RG / Carteira de Identidade", "de": "contato", "recebido_em": "…",
              "a_conferir": true, "conferido_em": null, "so_um_lado": false }],
  "faltando": ["a certidão de nascimento do bebê"]
}
```
- Só documentos atuais (sem versões substituídas, apagados ou de exemplo), do contato e da venda, do mais novo para o mais antigo.
- `faltando` segue os grupos de `tool_settings.read_documents` do agente de atendimento ativo da organização, com as condições pelos campos da venda e do contato (mesma regra do agente, `_shared/documentos/grupos.ts`). Sem agente configurado: `null`.
- Nunca sai arquivo, caminho, nome do arquivo, leitura da IA ou número do documento.

Com **Situação da conversa** marcado (conversa principal: aberta primeiro, depois a mais recente):
```json
"situacao_conversa": {
  "status": "open", "com": "equipe", "passou_para_equipe_em": "…", "motivo": "documents_complete",
  "motivo_texto": null,
  "ultima_mensagem_de": "cliente", "ultima_mensagem_em": "…", "esperando_desde": "…",
  "lembretes_documento": { "feitos": 2, "total": 3, "ultimo_em": "…" }
}
```
- `motivo`: o código gravado pelo agente (`contract_signed`, `documents_complete`, `human_took_over`…) ou `texto` quando é texto livre.
- `motivo_texto` só aparece se a organização marcar; traz o texto livre (até 500 letras). Pode ter detalhe do caso.
- `esperando_desde`: a última mensagem é da cliente. `lembretes_documento`: cobrança de documentos do agente desde a última mensagem dela (`total` = passos configurados, sem a passagem para a equipe).

## Erros
| Código | Quando |
|---|---|
| 401 `unauthorized` | chave desconhecida, revogada, vencida, assinatura errada, horário fora da tolerância, corpo acima de 200 KB |
| 403 `integracao_desligada` | a organização desligou a integração |
| 409 `configuracao_invalida` | configuração gravada fora do formato |
| 409 `campo_ausente` | um campo marcado foi apagado ou mudou de tipo; `campo` diz qual |
| 400 `invalid_input` | corpo fora do formato |

## Tabelas
- `data_export_credentials`: chaves; segredo cifrado (`INTEGRATION_CREDENTIALS_KEY`); só `service_role`.
- `organization_integrations` (slug `data-export`): `is_enabled` e `config_values`.
- `integration_audit_logs`: `read.ganhas` / `read.resumo` com a quantidade; `config.saved`, `credential.created`, `credential.revoked`.

## Nunca sai
Arquivos, imagens, números de documento, texto de conversa, senhas. Novos dados entram só por mudança revisada nesta função.
