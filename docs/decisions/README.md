# Architecture Decision Records (ADRs)

Numeração `NNNN`. Cada ADR captura contexto → decisão → consequências. Não deletar; revisar por status.

| # | Título | Status |
|---|---|---|
| [0001](0001-multi-tenancy-organization-id.md) | Multi-tenancy via `organization_id` + RLS `ANY(current_user_org_ids())` | Aceito |
| [0002](0002-admin-surface-separate-mfa.md) | Superfície admin separada (`admin_users` + MFA obrigatório) | Aceito |
| [0003](0003-byok-ai-providers.md) | BYOK para providers de IA | Aceito |
| [0004](0004-inbound-events-queue.md) | Pipeline de ingest: fila `integration_inbound_events` + dispatcher | Adotado (legado paralelo) |
| [0005](0005-design-system-seialz-v1.md) | Design System Seialz v1 | Aceito |
| [0006](0006-event-idempotency.md) | Idempotência obrigatória em publicação de eventos | Aceito |
| [0007](0007-drift-rule.md) | Regra do Drift (banco vs repo) | Aceito |
| [0008](0008-domain-ownership-catalog.md) | Ownership por domínio em `reference/catalog.md` | Aceito (markdown por decisão consciente) |
| [0009](0009-inbox-messages-separation.md) | Separação Inbox e Messages (decisão de negócio) | Aceito |
| [0010](0010-post-win-document-sync.md) | Documentos pós-venda via outbox do Nammux | Aceito |
| [0013](0013-loss-reasons.md) | Motivos de perda com detalhe e histórico de perdas | Aceito |
| [0014](0014-conversation-analysis.md) | Análise da conversa inteira, dentro da org | Proposto |
| [0015](0015-notification-preferences-follows.md) | Preferências de notificação e acompanhamento de usuários | Aceito |
| [0016](0016-data-export.md) | Saída de dados genérica por organização | Proposto |
