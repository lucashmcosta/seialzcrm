# Saída de dados (`data-export`)

Deixa um sistema externo ler, de uma organização, as vendas ganhas com o que ela marcar. Só leitura. Decisão: [ADR-0016](../../decisions/0016-data-export.md).

## Ligar
Configurações → Integrações → Saída de dados (precisa de `can_manage_integrations`):
1. Marcar o que sai: nome, CPF, telefone, e-mail, endereço, contrato, conversa e campos personalizados.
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
