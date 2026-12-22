# ADR-0015 — Preferências de notificação e acompanhamento de usuários

Status: aceito (2026-12-22). Migrations `20261222120000_notification_preferences` e `20261222130000_notification_follows`.

## Decisão
- **Regra no banco, num ponto só.** Os avisos são gravados por várias triggers e por edge functions com service_role. Por isso as preferências valem num gatilho `BEFORE INSERT` em `notifications` (`trg_notifications_apply_preferences`), e não em cada produtor. Os tipos de conversa (`whatsapp_message`, `new_message`, `handoff`) ficam fora pela cláusula `WHEN`, então o volume do WhatsApp não passa pelo gatilho.
- **Catálogo** `notification_types`: um interruptor cobre um ou mais `notifications.type`. Sem linha em `notification_preferences` vale `default_enabled`. Tipo fora do catálogo sempre é entregue. Aviso novo = linha nova no catálogo, junto com o produtor.
- **Módulos publicam os próprios avisos.** A central é serviço da plataforma e não conhece widget nem integração. O aviso de módulo tem `module_key` (`widget:<key>` ou `integration:<nome>`), `module_label` e `group_key = 'modulo'`. A linha do catálogo vem na migration do módulo, e o frontend só lê `notificationTypes` do registry de widgets para ícone e filtro. Contrato em `docs/modules/widgets/README.md`, seção Notificações.
- **Acompanhar = cópia, não visão.** O alvo pode ser uma pessoa, uma equipe ou a organização inteira (`notification_follows.target_type`). Equipe e organização valem para os membros de agora e os que entrarem depois. Quem acompanha recebe uma linha própria em `notifications` (`about_user_id` = dono do aviso), com leitura separada. É uma cópia por pessoa, mesmo que ela acompanhe o dono por mais de um caminho, e nunca do próprio aviso. A RLS de `notifications` (`user_id = current_user_id()`) continua igual, e a pessoa acompanhada não vê nada.
  - A cópia é feita no mesmo gatilho, antes de aplicar a preferência do dono. Então ela sai mesmo que o dono tenha desligado aquele aviso. A cópia passa pelos interruptores de quem acompanha. `about_user_id` preenchido impede cópia da cópia.
  - Só tipos com `notification_types.followable` geram cópia. Avisos para a organização inteira e o alerta de WhatsApp (já vai para todos os admins) duplicariam.
  - Sem retroativo: só avisos gravados depois de começar a acompanhar.
- **Permissão** `ferramentas.acompanhar_notificacoes` (Perfis › Ferramentas). O perfil de sistema sempre tem. Ela é conferida a cada cópia (`fn_can_follow_notifications_v1`): quem perde a permissão para de receber cópias, mesmo com o acompanhamento salvo.
- Preferências e acompanhamento ficam em `/notifications/preferences`, fora de Configurações, porque todo usuário precisa acessar.

- **Produtores** (`20261222140000`): gatilhos `trg_notify_*` gravam pelos helpers `fn_notify_user_v1` e `fn_notify_org_admins_v1`.
  - Ninguém é avisado do que ele mesmo fez: o helper compara com o usuário logado.
  - Uma falha ao gravar o aviso vira WARNING e não derruba a operação de negócio.
  - Audience `iflag:<flag_key>` serve para avisos de integração (`integration_feature_flags`).

| Aviso | Origem | Recebe |
|---|---|---|
| Oportunidade passada para mim | `opportunities` INSERT/UPDATE de responsável | novo responsável |
| Nova oportunidade automática (desligado por padrão) | INSERT sem usuário logado | responsável |
| Oportunidade perdida (desligado por padrão) | status vira `lost` | responsável |
| Conversa transferida | `thread_assignment_history` (`manual_assignment`, `round_robin`, `initial_assignment`) | `to_user_id` |
| Contrato assinado / assinatura cancelada | `signature_requests.status` | responsável pela oportunidade / quem enviou |
| Ligação perdida | `calls` recebida com `result = missed` | pessoa da ligação |
| Mensagem agendada não enviada | `scheduled_messages.status = failed` | responsável pela conversa |
| Bloqueio de compliance, template rejeitado | `compliance_blocks`, `whatsapp_templates` | admins |

Os avisos do Nammux ficam em migration própria; ver `docs/integrations/nammux/README.md`.

## Por quê
Uma visão "ver como" daria ao gestor o estado de leitura da outra pessoa e exigiria abrir a RLS de `notifications`. Com cópias, cada um tem a própria leitura e o Realtime, o contador e a prévia funcionam sem mudança. Mudar cada produtor (SQL e edge) para consultar preferências espalharia a regra e deixaria caminhos de fora.
