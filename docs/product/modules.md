# Módulos do produto

Extraído das rotas registradas em `src/App.tsx` e das páginas em `src/pages/`.

## CRM (usuário final — layout `Layout` / `MobileLayout`)

| Módulo | Rotas principais | Página raiz |
|---|---|---|
| Dashboard | `/dashboards` | `src/pages/Dashboard.tsx` |
| Contatos | `/contacts`, `/contacts/new`, `/contacts/:id`, `/contacts/:id/edit` | `src/pages/contacts/` |
| Empresas | `/companies`, `/companies/new`, `/companies/:id`, `/companies/:id/edit` | `src/pages/companies/` |
| Oportunidades | `/opportunities` (Kanban), `/opportunities/:id` | `src/pages/opportunities/` |
| Tarefas | `/tasks` | `src/pages/tasks/TasksList.tsx` |
| Notificações | Item do menu abre a prévia; `/notifications` ("Ver todas") — avisos do próprio usuário (tarefas, oportunidades, alertas), últimos 30 dias, sem mensagens de conversa; aviso e som no navegador opcionais; `/notifications/preferences` — o que cada usuário recebe | `src/pages/notifications/NotificationsPage.tsx` |
| Mensagens (comercial / pré-venda) | `/messages` — ver [`channel-boundaries.md`](channel-boundaries.md) | `src/pages/` (MessagesList) |
| Inbox (atendimento / pós-venda) | `/inbox` — feature-flag off, rollout em curso (specs em `docs/inbox-v2/`); ver [`channel-boundaries.md`](channel-boundaries.md) | `src/pages/inbox/InboxPage.tsx` |
| Avisos ao cliente (integração Nammux) | `/inbox/avisos` — só com a flag `nammux_notices` da organização; aprovação de aviso automático e lista do que não saiu | `src/pages/inbox/NammuxNoticesPage.tsx` |
| Marketing | `/marketing`, `/marketing/ads`, `/marketing/ads/:id`, `/marketing/funnel`, `/marketing/timeline` | `src/pages/marketing/` |
| WhatsApp Templates | `/whatsapp/templates[/new|/:id|/:id/edit]` | `src/pages/whatsapp/` |
| Perfil | `/profile` | `src/pages/Profile.tsx` |

## Settings (aninhado em `/settings/*`)

Layout `SettingsLayout` (breadcrumbs, sem headers próprios). Sub-rotas:

`general`, `theme`, `users`, `permissions`, `billing`, `pipeline`, `loss-reasons` (motivos de perda — [ADR-0013](../decisions/0013-loss-reasons.md)), `duplicates`, `custom-fields`, `tags`, `documents`, `integrations`, `customer-service`, `whatsapp-templates`, `whatsapp-snippets`, `ai-agent`, `ai-providers`, `intelligence`, `api-webhooks`, `products`, `knowledge-base`, `edit-kb`, `audit-logs`, `round-robin`, `trash`.

## Admin (`AdminProtectedRoute` — layout `AdminLayout`, MFA obrigatório)

Rotas: `/admin`, `/admin/organizations[/:id]`, `/admin/logs`, `/admin/users`, `/admin/feature-flags`, `/admin/security`, `/admin/impersonations`, `/admin/plans`, `/admin/coupons`, `/admin/integrations[/:id]`, `/admin/integration-health`, `/admin/documentation[/:module]`, `/obs`, `/admin/obs`.

## Público

`/`, `/health`, `/dev/health`, `/docs*`, `/auth/*`, `/invite/:token`, `/impersonate/callback`.
