# Modelo de dados — Tarefas

| Tabela | Linhas (2026-07-04) | Papel |
|---|---|---|
| `tasks` | 1.322 | Tarefa (23 col — título, tipo, due_at, owner, contact_id/opportunity_id) |
| `scheduled_messages` | 3 | ⚠️ Function deployada sem cron (drift #3) |

## Triggers em `tasks` (7)
- `task_activity_trigger` (AFTER INS) → `create_task_activity`.
- `task_assigned_notification` (AFTER INS/UPD) → `notify_task_assigned`: avisa o novo responsável de tarefa aberta, menos quando é ele mesmo quem atribui. Desde 2026-12-16 também avisa tarefa criada por automação e não falha ao tirar o responsável.
- `update_tasks_updated_at`.
- ⚠️ **Auditoria duplicada** (drift P0 #1): `audit_tasks_delete/insert/update` **+** `tasks_audit_trigger` combinada.

## Notificações (central do usuário)
- `notifications` (≈1,1 mi linhas): tabela única de avisos por usuário, alimentada por triggers de vários módulos. RLS `user_id = current_user_id()` (ler e atualizar as próprias).
- A central (`/notifications`) lê só pelas RPCs `notifications_center_list_v1`, `notifications_center_unread_count_v1` e `notifications_center_mark_all_read_v1`. Elas excluem os tipos de conversa (`whatsapp_message`, `new_message`, `handoff`) e o que tem mais de 30 dias. Índice parcial `idx_notifications_center` com o mesmo predicado.
- `task_due_notifications`: registro dos lembretes de prazo já enviados (chave: tarefa, tipo, prazo). Tarefa adiada avisa de novo. Só service_role.
- Cron `notify-tasks-due` (5 em 5 min) → `fn_notify_tasks_due_v1()`: `task_due_soon` (vence na próxima hora) e `task_overdue` (venceu nas últimas 24h) para o responsável.
- `notification_types`: catálogo global dos interruptores da tela de preferências. Aviso de widget/integração tem `module_key`/`module_label` e `group_key = 'modulo'` (contrato em `docs/modules/widgets/README.md`). Cada linha cobre um ou mais valores de `notifications.type` (`codes`), tem grupo, padrão (`default_enabled`) e `audience` (quem vê o interruptor: `all`, `admins`, `module:<widget_key>`, `flag:<feature_flags.name>`). Tipo fora do catálogo (`warning`, `info`, `reminder`…) sempre é entregue.
- `notification_preferences`: só o que a pessoa mudou (usuário, organização, interruptor). Leitura das próprias; escrita só por `notification_preferences_set_v1`. Lista da tela: `notification_preferences_list_v1`.
- Gatilho `trg_notifications_apply_preferences` (BEFORE INSERT em `notifications`, fora os tipos de conversa): descarta o aviso desligado (`fn_notification_enabled_v1`). Vale para triggers e edge functions. Antes disso, gera as cópias de acompanhamento.
- Produtores: gatilhos `trg_notify_*` em `opportunities`, `thread_assignment_history`, `signature_requests`, `calls`, `scheduled_messages`, `compliance_blocks` e `whatsapp_templates`, via `fn_notify_user_v1` / `fn_notify_org_admins_v1` (lista no ADR-0015). Os do Nammux, `trg_nammux_notify_*`, ficam na integração.
- `notification_follows`: o que cada um acompanha: pessoa, equipe ou a organização inteira (`target_type` `user`|`team`|`organization`, `target_id`). Só quem acompanha lê; escrita por `notification_follows_set_v1`, lista por `notification_follows_list_v1`. Exige `ferramentas.acompanhar_notificacoes` (perfil de sistema sempre tem), conferida a cada cópia.
- `notifications.about_user_id`: preenchida só nas cópias (pessoa acompanhada). Só tipos com `notification_types.followable` geram cópia. Ver [ADR-0015](../../decisions/0015-notification-preferences-follows.md).
- `notifications` está na publicação `supabase_realtime`: o front assina só INSERT com `user_id=eq.<usuário>` (`NotificationsLive`), e a RLS vale também no Realtime.
- O push do app (`push_delivery_jobs` → `push-dispatch`) é outro caminho e não lê `notifications`.

RLS padrão. 3 policies em `tasks`, 5 em `scheduled_messages`.
