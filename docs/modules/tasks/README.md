# Módulo: Tarefas

## Rota
- `/tasks` — `src/pages/tasks/TasksList.tsx`. `/tasks?task=<id>` abre a tarefa (link das notificações).
- `/notifications` — `src/pages/notifications/NotificationsPage.tsx`: histórico da central de notificações ("Ver todas"), com filtro por lidas e por grupo.
- `/notifications/preferences` — `src/pages/notifications/NotificationPreferencesPage.tsx`: preferências de notificação do usuário (interruptores por tipo + aviso e som deste computador) e, com a permissão `ferramentas.acompanhar_notificacoes`, "Acompanhar" (cópia dos avisos de pessoas, equipes ou da organização inteira; ADR-0015). Na página "Ver todas", filtro "De quem". Atalhos: engrenagem da prévia e cartão em Meu Perfil.
- Item Notificações do menu lateral: abre a prévia (`src/components/notifications/NotificationsPopover.tsx`) com os 10 avisos mais recentes, sem trocar de tela.
- Aviso e som no navegador (`src/components/notifications/NotificationsLive.tsx`, montado uma vez no `App`): um canal Realtime por aba, filtrado pelo usuário, que atualiza contador e prévia, toca um som curto e mostra o aviso do sistema operacional quando o Seialz não está em foco. Ligado por computador (localStorage `notifications.alerts.v1`), pelo convite da prévia ou pela engrenagem. Só com o Seialz aberto em alguma aba; não usa service worker.

## Comportamentos
- Tipos em `src/lib/taskTypes.ts`.
- Criável por agente IA via tool `create_task` (ver `docs/modules/ai-agent/`).
