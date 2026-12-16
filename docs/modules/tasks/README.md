# Módulo: Tarefas

## Rota
- `/tasks` — `src/pages/tasks/TasksList.tsx`. `/tasks?task=<id>` abre a tarefa (link das notificações).
- `/notifications` — `src/pages/notifications/NotificationsPage.tsx`: central de notificações do usuário (item com contador no menu lateral).

## Comportamentos
- Tipos em `src/lib/taskTypes.ts`.
- Criável por agente IA via tool `create_task` (ver `docs/modules/ai-agent/`).
