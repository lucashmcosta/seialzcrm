import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { dispatchWhatsAppSend } from "../_shared/dispatch-whatsapp-send.ts";
import { validateCallerAuth, edgeAuthMode, logAuthObservation } from "../_shared/auth.ts";
import { decryptSecret } from "../_shared/crypto.ts";
import { byokBudgetExceeded, markByokInvalid, readSecretPayload } from "../_shared/intelligence/resolve-provider.ts";
import { currentAiModel, pickAgentAiCredential } from "../_shared/intelligence/agent-ai-credential.ts";
import { reminderInstruction } from "../_shared/documentos/lembretes.ts";
import { DEFAULT_COMPLETE_SUMMARY, documentsStatusNote, kickoffInstruction, missingForCase, parseReadDocumentsSettings, processInboundDocuments, READ_DOCUMENTS_TOOL, type DocsAgentResult } from "../_shared/documentos/agente.ts";
import { supabaseDocsAgentDeps } from "../_shared/documentos/agente-supabase.ts";
import { readerTarget } from "../_shared/documentos/leitor.ts";
import { logAiUsage } from "../_shared/intelligence/log-usage.ts";
import { estimateTextCostUsd } from "../_shared/intelligence/pricing.ts";
import { effectiveContent, isAudioMessage } from "../_shared/intelligence/audio-content.ts";
import { buildChoicesInteractive, withoutQuestionEcho } from "../_shared/intelligence/agent-choices.ts";
import { interactiveFallbackText, normalizeInteractive, validateInteractive, type InteractivePayload } from "../_shared/whatsapp-interactive.ts";
import { FOLLOWUP_OPTOUT_REPLY, FOLLOWUP_OPTOUT_TITLE, followUpOptOutInteractive, isFollowUpOptOut, shouldOfferFollowUpOptOut } from "../_shared/intelligence/followup-optout.ts";
import { nammuxContextForAgent, nammuxSupportContext } from "../_shared/integrations/nammux-process-context.ts";
import { featureFlagEnabled } from "../_shared/feature-flags.ts";
import { buildNammuxInterviewTools, NAMMUX_INTERVIEW_FLAG, nammuxToolDeps, nammuxToolsForAgent } from "../_shared/integrations/nammux-agent-tools.ts";
import { captureRating, ratingDeps, ratingForAgent } from "../_shared/integrations/support-rating.ts";
import { captureInterviewConfirmation, interviewConfirmDeps } from "../_shared/integrations/nammux-interview-confirm.ts";
import { capturePresence, presenceDeps } from "../_shared/integrations/nammux-interview-presence.ts";
import { captureOutreachReply, outreachReplyDeps } from "../_shared/integrations/nammux-interview-outreach-reply.ts";
import { dropJunkParagraphs, hasVisibleText, decideSupportGate, agentIdentityLine, aiQuestionMode, asksNameWhenNotReal, nameInstructionWhenNotReal, agentInputKind, attachmentNote, followUpInstruction, isFollowUpSkip, stripCloseEcho, billableInputTokens, addRawClaudeUsage, CONVERSATION_CACHE, currentTimeForPrompt, decideAgentGate, AFTER_TOOL_HINT, agentReplyText, handoffAckText, splitIntoBubbles, splitPromptForCache, withoutRepeatedLast, placeCurrentMessage, CROSSED_REPLY_NOTE, toWhatsAppText, pendingReplyNote, type PendingMsg } from "../_shared/intelligence/agent-gate.ts";
import { emptyResponseShape, providerForIntegration, toolArgKeys } from "../_shared/intelligence/agent-log.ts";
import { lookupCepAddress, matchMaritalStatus, MARITAL_STATUS_FIELD, registrationFields, registrationReply, SAVE_REGISTRATION_TOOL_DEF } from "../_shared/intelligence/contact-registration.ts";
import { showTypingIndicator } from "../_shared/meta-whatsapp/typing.ts";
import { activeWidgetTools, widgetToolsPrompt, WIDGET_TOOL_NAMES, type WidgetClientMedia } from "../_shared/widgets/agent-tools.ts";
import { contractToolsForAgent, SEND_CONTRACT_TOOL } from "../_shared/intelligence/contract-tool.ts";
import { CONTRACT_REMINDER_REPLY_NOTE, contractReminderTemplateIds, newerThan, repliesToContractReminder, stopSending } from "../_shared/intelligence/reply-guards.ts";
import { endConversationWithLoss, loadAgentLossOptions, markLostByAgent, markLostEnabled } from "../_shared/intelligence/agent-loss.ts";
import type { LossOptions } from "../_shared/loss-suggestion.ts";
import { applyFunnelRule, applyOptOutLoss, CLASSIFY_LEAD_TOOL, funnelToolsForAgent } from "../_shared/intelligence/funnel-tool.ts";

/** No modo de teste nenhum arquivo é enviado: a bolha diz qual iria. */
const mediaPlaceholder = (m: WidgetClientMedia) => `[${m.type === 'image' ? 'Imagem enviada' : 'Documento enviado'}: ${(m.caption ?? '').trim() || m.url.split('/').pop()}]`;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface AgentRequest {
  agentId: string;
  contactId: string;
  threadId: string;
  message: string;
  isTestMode?: boolean;
  /** Só no modo de teste: a conversa do simulador, que não existe no banco. */
  history?: Array<{ role: string; content: string }>;
  /** Retomada automática (rotina agent-followups, só service_role): o cliente parou de responder.
   *  kind 'documents_kickoff': primeira mensagem do agente de atendimento depois da assinatura (pede os documentos). */
  followUp?: { attempt: number; total: number; kind?: 'documents_kickoff' | 'documents_reminder' };
}

interface WorkingHours {
  enabled: boolean;
  timezone: string;
  schedule: {
    [day: string]: { start: string; end: string } | null;
  };
}

interface ToolResult {
  success: boolean;
  message: string;
  data?: any;
}

// Available tools for the agent
/**
 * Espera antes de responder, para juntar mensagens que o cliente manda em sequência. Com 4 s,
 * respostas curtas mandadas com 5 s de intervalo ("Sim", "Como porteiro") recebiam uma resposta cada.
 */
const BURST_WAIT_MS = 10000;
/**
 * Com a conferência de documentos, foto ou PDF espera mais: frente e verso chegam com 10 a 20 s
 * de intervalo (o envio de cada foto demora), e responder no meio pedia o lado que estava chegando.
 */
const MEDIA_BURST_WAIT_MS = 30000;
/** Mensagens da conversa que o agente lê. Com 20, ele esquecia o começo e repetia perguntas. */
const HISTORY_LIMIT = 80;

const CLOSING_TOOLS = new Set(['end_conversation', 'transfer_to_human']);

const AVAILABLE_TOOLS = [
  SAVE_REGISTRATION_TOOL_DEF,
  {
    type: "function",
    function: {
      name: "update_contact",
      description: `Atualiza informações do contato no CRM.

📌 CONTEXTO IMPORTANTE:
O nome atual no sistema veio do perfil do WhatsApp e provavelmente NÃO é o nome real do cliente.
Exemplos comuns: "g.s." (real: Gianluca Silveira), "Mãe do Pedro" (real: Maria Santos)

⚠️ REGRAS PARA NOME:
1. Use APENAS quando o cliente CONFIRMAR o nome real
2. O fluxo correto é:
   - Agente pergunta: "Posso confirmar seu nome completo para nosso cadastro?"
   - Cliente responde: "Gianluca Silveira" ou "Meu nome é Maria"
   - Agente confirma: "Perfeito, Gianluca!" e usa a tool
3. Marque name_was_confirmed: true ao usar

Para email, telefone e empresa: pode atualizar diretamente quando informado.`,
      parameters: {
        type: "object",
        properties: {
          full_name: { 
            type: "string", 
            description: "Nome completo REAL do contato (não o nome do WhatsApp)" 
          },
          first_name: { type: "string", description: "Primeiro nome real do contato" },
          last_name: { type: "string", description: "Sobrenome do contato" },
          email: { type: "string", description: "Email do contato" },
          phone: { type: "string", description: "Telefone do contato" },
          company_name: { type: "string", description: "Nome da empresa do contato" },
          name_was_confirmed: {
            type: "boolean",
            description: "OBRIGATÓRIO para nome. True = cliente informou/confirmou o nome real."
          }
        },
      },
    },
  },
  {
    type: "function", 
    function: {
      name: "mark_name_asked",
      description: `Marca que você já perguntou o nome do cliente nesta conversa.
    
USE ESTA TOOL IMEDIATAMENTE após perguntar o nome para evitar perguntar novamente.
Exemplo de uso: Após enviar "Posso confirmar seu nome completo?", chame esta tool.`,
      parameters: {
        type: "object",
        properties: {
          question_asked: { 
            type: "string", 
            description: "A pergunta que você fez (ex: 'Perguntei nome completo para cadastro')" 
          }
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_opportunity",
      description: "Cria uma oportunidade de venda quando o cliente demonstra interesse em comprar. Use quando identificar intenção de compra clara.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "Título da oportunidade (ex: 'Interesse em Plano Pro')" },
          amount: { type: "number", description: "Valor estimado da venda" },
          notes: { type: "string", description: "Notas sobre o interesse do cliente" },
        },
        required: ["title"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "create_task",
      description: "Cria uma tarefa de follow-up para a equipe. Use quando precisar agendar um retorno ou ação futura.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "Título da tarefa (ex: 'Ligar para confirmar reunião')" },
          due_date: { type: "string", description: "Data de vencimento no formato YYYY-MM-DD" },
          priority: { type: "string", enum: ["low", "medium", "high"], description: "Prioridade da tarefa" },
        },
        required: ["title"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "transfer_to_human",
      description: "Transfere a conversa para um atendente humano. Use quando o cliente pedir explicitamente, o assunto for muito complexo, ou houver reclamação séria.",
      parameters: {
        type: "object",
        properties: {
          reason: { type: "string", description: "Motivo da transferência para o atendente" },
          summary: { type: "string", description: "Resumo para a pessoa da equipe continuar sem repetir perguntas: situação do cliente, o que já foi respondido e explicado, dúvidas e próximo passo combinado" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "end_conversation",
      description: "Encerra a conversa quando o caso não se encaixa e você já se despediu. A conversa sai da lista de abertas; se o cliente voltar a escrever, ela reabre e você continua. Não use para passar para a equipe (use transfer_to_human).",
      parameters: {
        type: "object",
        properties: {
          reason: { type: "string", description: "Por que o caso não se encaixa (ex.: carteira assinada no nascimento e recebeu a licença)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "schedule_meeting",
      description: "Agenda uma reunião ou demonstração com o cliente.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "Título da reunião" },
          date: { type: "string", description: "Data da reunião no formato YYYY-MM-DD" },
          time: { type: "string", description: "Horário da reunião no formato HH:MM" },
          notes: { type: "string", description: "Notas sobre a reunião" },
        },
        required: ["title", "date"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "save_memory",
      description: "Salva informações importantes sobre o contato para lembrar em conversas futuras. Use SEMPRE que o cliente mencionar: datas importantes (dia de pagamento, aniversário), contexto pessoal (família, trabalho), objeções, preferências, próximos passos combinados.",
      parameters: {
        type: "object",
        properties: {
          fact: { 
            type: "string", 
            description: "Fato importante para lembrar (ex: 'Recebe salário dia 15', 'Esposa se chama Maria', 'Trabalha como gerente de vendas')" 
          },
          next_action: { 
            type: "string", 
            description: "Próxima ação a fazer (ex: 'Retomar contato sobre pagamento')" 
          },
          next_action_date: { 
            type: "string", 
            description: "Data da próxima ação no formato YYYY-MM-DD" 
          },
          objection: { 
            type: "string", 
            description: "Objeção levantada pelo cliente (ex: 'Preço alto', 'Precisa pensar', 'Consultar sócio')" 
          },
          qualification: {
            type: "object",
            description: "Dados de qualificação do lead",
            properties: {
              interest_level: { type: "string", enum: ["low", "medium", "high"], description: "Nível de interesse demonstrado" },
              has_budget: { type: "boolean", description: "Se o cliente tem orçamento" },
              timeline: { type: "string", description: "Prazo para decisão (ex: 'Q1 2025', 'Próximo mês')" },
              decision_maker: { type: "boolean", description: "Se o contato é o decisor" }
            }
          }
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "schedule_follow_up",
      description: "Agenda uma mensagem de follow-up para ser enviada automaticamente no futuro. Use quando combinar de retornar contato em uma data específica (ex: 'dia 15', 'próxima semana').",
      parameters: {
        type: "object",
        properties: {
          message: { 
            type: "string", 
            description: "Mensagem que será enviada automaticamente (ex: 'Oi! Lembrei que hoje é dia 15 e combinamos de conversar sobre o plano.')" 
          },
          scheduled_date: { 
            type: "string", 
            description: "Data para enviar no formato YYYY-MM-DD" 
          },
          scheduled_time: { 
            type: "string", 
            description: "Horário para enviar no formato HH:MM (default: 09:00)" 
          },
          reason: { 
            type: "string", 
            description: "Motivo do agendamento (ex: 'Cliente recebe dia 15')" 
          },
        },
        required: ["message", "scheduled_date"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "send_payment_link",
      description: "Gera e envia um link de pagamento para o cliente. Use quando o cliente confirmar que quer pagar ou pedir o link.",
      parameters: {
        type: "object",
        properties: {
          amount: { 
            type: "number", 
            description: "Valor do pagamento em reais" 
          },
          description: { 
            type: "string", 
            description: "Descrição do pagamento (ex: 'Plano Pro - Mensal')" 
          },
          installments: { 
            type: "number", 
            description: "Número de parcelas (default: 1)" 
          },
        },
        required: ["amount", "description"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "update_qualification",
      description: "Atualiza a qualificação do lead de forma estruturada. Use quando descobrir informações sobre interesse, orçamento, timing ou autoridade do lead.",
      parameters: {
        type: "object",
        properties: {
          interest_level: { 
            type: "string", 
            enum: ["cold", "warm", "hot"],
            description: "Nível de interesse: cold (frio/curioso), warm (morno/considerando), hot (quente/pronto pra comprar)" 
          },
          has_budget: { 
            type: "boolean", 
            description: "O lead confirmou que tem orçamento?" 
          },
          budget_range: { 
            type: "string", 
            description: "Faixa de orçamento mencionada (ex: 'até R$ 5.000')" 
          },
          timeline: { 
            type: "string", 
            description: "Quando pretende tomar decisão (ex: 'Esta semana', 'Próximo mês')" 
          },
          is_decision_maker: { 
            type: "boolean", 
            description: "O contato é quem toma a decisão final?" 
          },
          decision_maker_name: { 
            type: "string", 
            description: "Nome do decisor, se não for o contato atual" 
          },
          pain_points: {
            type: "array",
            items: { type: "string" },
            description: "Dores/problemas que o lead mencionou" 
          },
          competitors_mentioned: {
            type: "array",
            items: { type: "string" },
            description: "Concorrentes que o lead mencionou usar ou considerar"
          },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "send_choices",
      description: `Envia ao cliente uma pergunta com opções para tocar (botões no WhatsApp; até 3 opções viram botões, de 4 a 10 viram uma lista).

Use para perguntas com opções fixas (ex.: plano, horário, sim/não, tipo de serviço).
- Escreva a pergunta SOMENTE em question. NÃO repita a pergunta nem as opções no seu texto de resposta.
- No máximo uma por resposta. A pergunta é enviada depois do seu texto.
- Só dentro da conversa, respondendo ao cliente. Nunca em retomada de contato (follow-up).`,
      parameters: {
        type: "object",
        properties: {
          question: {
            type: "string",
            description: "O texto da pergunta, como o cliente vai ler (até 1024 caracteres)",
          },
          options: {
            type: "array",
            items: { type: "string" },
            minItems: 2,
            maxItems: 10,
            description: "As opções, de 2 a 10, sem repetir. Com até 3 opções, cada uma com até 20 caracteres; com 4 ou mais, até 24 caracteres",
          },
          button_text: {
            type: "string",
            description: "Só para 4 ou mais opções: texto do botão que abre a lista (até 20 caracteres). Padrão: \"Ver opções\"",
          },
        },
        required: ["question", "options"],
      },
    },
  },
];

/**
 * Execute a tool call and return the result
 */
async function releaseToHuman(supabase: any, threadId: string, reason: string, summary?: string) {
  const { error } = await supabase.rpc('fn_agent_release_thread', { _thread: threadId, _reason: reason, _summary: summary ?? null });
  if (error) console.error('Error releasing thread to human:', reason, error.message);
  return { error };
}

/** Deslocamento do fuso (ex.: "-03:00") para ler a data/hora que o agente escreveu. */
function timezoneOffset(timezone: string | null | undefined): string {
  try {
    const part = new Intl.DateTimeFormat('en-US', { timeZone: timezone || 'America/Sao_Paulo', timeZoneName: 'longOffset' })
      .formatToParts(new Date()).find((p) => p.type === 'timeZoneName')?.value ?? 'GMT-03:00';
    const m = part.match(/GMT([+-]\d{2}:\d{2})/);
    return m ? m[1] : '+00:00';
  } catch {
    return '-03:00';
  }
}

async function executeTool(
  supabase: any,
  toolName: string,
  args: any,
  context: { contactId: string; organizationId: string; threadId: string; agentId?: string; timezone?: string; lossOptions?: LossOptions | null }
): Promise<ToolResult> {
  // Só os nomes dos campos: os valores trazem nome, telefone e o que o cliente contou.
  console.log(`Executing tool: ${toolName}`, toolArgKeys(args));

  try {
    switch (toolName) {
      case 'update_contact': {
        const updateData: Record<string, any> = {};
        
        // VALIDAÇÃO: Nome só pode ser alterado com confirmação
        if (args.full_name || args.first_name || args.last_name) {
          if (!args.name_was_confirmed) {
            return { 
              success: false, 
              message: 'ERRO: Para atualizar o nome, o cliente precisa ter confirmado. Use name_was_confirmed: true apenas quando o cliente informou o nome real.',
              data: { requires_confirmation: true }
            };
          }
          
          // Buscar dados atuais para salvar o nome original do WhatsApp
          const { data: currentContact } = await supabase
            .from('contacts')
            .select('full_name, first_name, last_name')
            .eq('id', context.contactId)
            .single();
          const { data: organization } = await supabase
            .from('organizations')
            .select('operating_country_code')
            .eq('id', context.organizationId)
            .single();

          const resultingFirstName = String(args.first_name ?? currentContact?.first_name ?? '').trim();
          const resultingLastName = String(args.last_name ?? currentContact?.last_name ?? '').trim();
          if (organization?.operating_country_code === 'US' && (!resultingFirstName || !resultingLastName)) {
            const reason = 'name_parts_required';
            const { data: openFailure } = await supabase
              .from('contact_ingress_failures')
              .select('id, attempt_count')
              .eq('organization_id', context.organizationId)
              .eq('source', 'ai_agent')
              .eq('external_id', context.contactId)
              .eq('reason', reason)
              .eq('status', 'pending')
              .limit(1)
              .maybeSingle();
            const payload = {
              contact_id: context.contactId,
              full_name: args.full_name ?? null,
              first_name: args.first_name ?? null,
              last_name: args.last_name ?? null,
            };
            if (openFailure) {
              await supabase.from('contact_ingress_failures').update({
                payload,
                attempt_count: Number(openFailure.attempt_count ?? 1) + 1,
                last_error_code: reason,
                updated_at: new Date().toISOString(),
              }).eq('id', openFailure.id);
            } else {
              await supabase.from('contact_ingress_failures').insert({
                organization_id: context.organizationId,
                source: 'ai_agent',
                external_id: context.contactId,
                reason,
                payload,
                last_error_code: reason,
              });
            }
            return {
              success: false,
              message: 'name_parts_required: informe First Name e Last Name para esta organização.',
              data: { queued_for_review: true },
            };
          }
          
          // Preparar dados do nome
          if (organization?.operating_country_code === 'US') {
            updateData.first_name = resultingFirstName;
            updateData.last_name = resultingLastName;
            updateData.full_name = `${resultingFirstName} ${resultingLastName}`;
          } else {
            if (args.full_name) updateData.full_name = args.full_name;
            if (args.first_name) updateData.first_name = args.first_name;
            if (args.last_name) updateData.last_name = args.last_name;
          }
          
          // Atualizar memórias: marcar como confirmado e salvar nome original do WhatsApp
          const memoryUpdate: Record<string, any> = {
            name_confirmed: true,
            name_confirmed_at: new Date().toISOString(),
            name_asked: true,
            updated_at: new Date().toISOString(),
          };
          
          // Salvar nome original do WhatsApp se ainda não tiver
          if (currentContact?.full_name) {
            const { data: existingMemory } = await supabase
              .from('contact_memories')
              .select('original_whatsapp_name')
              .eq('contact_id', context.contactId)
              .single();
            
            if (!existingMemory?.original_whatsapp_name) {
              memoryUpdate.original_whatsapp_name = currentContact.full_name;
            }
          }
          
          await supabase
            .from('contact_memories')
            .upsert({
              organization_id: context.organizationId,
              contact_id: context.contactId,
              ...memoryUpdate,
            }, {
              onConflict: 'contact_id',
            });
        }
        
        // Outros campos não precisam de confirmação
        if (args.email) updateData.email = args.email;
        if (args.phone) updateData.phone = args.phone;
        if (args.company_name) updateData.company_name = args.company_name;

        if (Object.keys(updateData).length === 0) {
          return { success: false, message: 'Nenhum campo para atualizar' };
        }

        const { error } = await supabase
          .from('contacts')
          .update(updateData)
          .eq('id', context.contactId);

        if (error) {
          console.error('Error updating contact:', error);
          return { success: false, message: error.message };
        }
        
        return { 
          success: true, 
          message: 'Contato atualizado com sucesso', 
          data: updateData 
        };
      }

      case 'mark_name_asked': {
        // Marcar que já perguntou o nome
        const { error } = await supabase
          .from('contact_memories')
          .upsert({
            organization_id: context.organizationId,
            contact_id: context.contactId,
            name_asked: true,
            updated_at: new Date().toISOString(),
          }, {
            onConflict: 'contact_id',
          });

        if (error) {
          console.error('Error marking name asked:', error);
          return { success: false, message: error.message };
        }
        
        console.log('✅ Marked name as asked for contact:', context.contactId);
        return { success: true, message: 'Marcado que perguntou o nome' };
      }

      case 'create_opportunity': {
        // Get first pipeline stage
        const { data: stages } = await supabase
          .from('pipeline_stages')
          .select('id')
          .eq('organization_id', context.organizationId)
          .order('order_index')
          .limit(1);

        const stageId = stages?.[0]?.id;
        if (!stageId) {
          return { success: false, message: 'Nenhum estágio de pipeline encontrado' };
        }

        const { error } = await supabase
          .from('opportunities')
          .insert({
            organization_id: context.organizationId,
            contact_id: context.contactId,
            title: args.title,
            amount: args.amount || 0,
            pipeline_stage_id: stageId,
            status: 'open',
          });

        if (error) {
          console.error('Error creating opportunity:', error);
          return { success: false, message: error.message };
        }
        return { success: true, message: 'Oportunidade criada com sucesso' };
      }

      case 'create_task': {
        const { error } = await supabase
          .from('tasks')
          .insert({
            organization_id: context.organizationId,
            contact_id: context.contactId,
            title: args.title,
            due_date: args.due_date || null,
            priority: args.priority || 'medium',
            status: 'pending',
          });

        if (error) {
          console.error('Error creating task:', error);
          return { success: false, message: error.message };
        }
        return { success: true, message: 'Tarefa criada com sucesso' };
      }

      case 'end_conversation': {
        const { data: closed, error } = await supabase.from('message_threads').update({
          status: 'resolved',
          resolved_at: new Date().toISOString(),
          ai_agent_closed_at: new Date().toISOString(),
          last_routing_decision: { action: 'agent_closed', reason: args.reason || 'caso não se encaixa', loss_code: args.loss_code ?? null, decided_at: new Date().toISOString() },
        }).eq('id', context.threadId).not('ai_agent_id', 'is', null).is('ai_agent_released_at', null).select('id');
        if (error) return { success: false, message: error.message };
        // Perde a oportunidade junto, só se a conversa ainda era do agente (não foi passada para a equipe).
        if (context.lossOptions && args.loss_code && closed?.length) {
          const loss = await markLostByAgent(supabase, {
            organizationId: context.organizationId, contactId: context.contactId, agentId: context.agentId,
            code: args.loss_code, reason: args.reason, options: context.lossOptions,
          });
          console.log('[end_conversation] perda', loss.lost ? 'gravada' : `não gravada: ${loss.note}`);
        }
        return { success: true, message: 'Feito. Não escreva mais nada ao cliente sobre o encerramento.' };
      }

      case 'transfer_to_human': {
        const { error } = await releaseToHuman(supabase, context.threadId, args.reason || 'transfer_to_human', args.summary);
        if (error) {
          return { success: false, message: error.message };
        }
        return { success: true, message: 'Conversa passada para uma pessoa da equipe' };
      }

      case 'schedule_meeting': {
        // Create a task for the meeting
        const meetingDate = args.date + (args.time ? ` ${args.time}` : '');
        const { error } = await supabase
          .from('tasks')
          .insert({
            organization_id: context.organizationId,
            contact_id: context.contactId,
            title: `📅 ${args.title}`,
            due_date: args.date,
            priority: 'high',
            status: 'pending',
          });

        if (error) {
          console.error('Error scheduling meeting:', error);
          return { success: false, message: error.message };
        }
        return { success: true, message: `Reunião agendada para ${meetingDate}` };
      }

      case 'save_memory': {
        // Fetch or create contact memory
        let { data: memory } = await supabase
          .from('contact_memories')
          .select('*')
          .eq('contact_id', context.contactId)
          .single();

        if (!memory) {
          // Create new memory
          const { data: newMemory, error: createError } = await supabase
            .from('contact_memories')
            .insert({
              organization_id: context.organizationId,
              contact_id: context.contactId,
              facts: [],
              objections: [],
              qualification: {},
              preferences: {}
            })
            .select()
            .single();
          
          if (createError) {
            console.error('Error creating memory:', createError);
            return { success: false, message: createError.message };
          }
          memory = newMemory;
        }

        const updates: Record<string, any> = { updated_at: new Date().toISOString() };
        const savedInfo: string[] = [];

        // Add fact
        if (args.fact) {
          const facts = (memory.facts as string[]) || [];
          if (!facts.includes(args.fact)) {
            facts.push(args.fact);
            updates.facts = facts;
            savedInfo.push(`Fato: ${args.fact}`);
          }
        }

        // Update next action
        if (args.next_action) {
          updates.next_action = args.next_action;
          savedInfo.push(`Próxima ação: ${args.next_action}`);
        }
        if (args.next_action_date) {
          updates.next_action_date = args.next_action_date;
          savedInfo.push(`Data: ${args.next_action_date}`);
        }

        // Add objection
        if (args.objection) {
          const objections = (memory.objections as string[]) || [];
          if (!objections.includes(args.objection)) {
            objections.push(args.objection);
            updates.objections = objections;
            savedInfo.push(`Objeção: ${args.objection}`);
          }
        }

        // Update qualification (merge)
        if (args.qualification) {
          updates.qualification = { ...(memory.qualification as object || {}), ...args.qualification };
          savedInfo.push(`Qualificação atualizada`);
        }

        const { error: updateError } = await supabase
          .from('contact_memories')
          .update(updates)
          .eq('id', memory.id);

        if (updateError) {
          console.error('Error updating memory:', updateError);
          return { success: false, message: updateError.message };
        }

        return { success: true, message: `Memória salva: ${savedInfo.join(', ')}` };
      }

      case 'schedule_follow_up': {
        // Parse scheduled date and time
        const scheduledTime = args.scheduled_time || '09:00';
        // Data e hora do agente estão no fuso da org, não em UTC.
        const scheduledAt = new Date(`${args.scheduled_date}T${scheduledTime}:00${timezoneOffset(context.timezone)}`);
        
        if (isNaN(scheduledAt.getTime())) {
          return { success: false, message: 'Data/hora inválida' };
        }

        // Um lembrete do agente por conversa: um novo substitui o que ainda não saiu.
        // Sem isso, duas respostas seguidas marcavam o mesmo lembrete e o cliente recebia dois.
        const { data: pendingFollowUp } = await supabase
          .from('scheduled_messages')
          .select('id')
          .eq('thread_id', context.threadId).eq('created_by', 'agent').eq('status', 'pending')
          .order('created_at', { ascending: false }).limit(1).maybeSingle();
        const followUpRow = {
          content: args.message,
          scheduled_at: scheduledAt.toISOString(),
          reason: args.reason || null,
          ai_agent_id: context.agentId ?? null,
        };
        const { error } = pendingFollowUp
          ? await supabase.from('scheduled_messages').update(followUpRow).eq('id', pendingFollowUp.id).eq('status', 'pending')
          : await supabase.from('scheduled_messages').insert({
            ...followUpRow,
            organization_id: context.organizationId,
            contact_id: context.contactId,
            thread_id: context.threadId,
            created_by: 'agent',
            status: 'pending',
          });

        if (error) {
          console.error('Error scheduling follow-up:', error);
          return { success: false, message: error.message };
        }

        return { 
          success: true, 
          message: `Follow-up agendado para ${args.scheduled_date} às ${scheduledTime}`,
          data: { scheduled_at: scheduledAt.toISOString() }
        };
      }

      case 'send_payment_link': {
        // Buscar configuração de pagamento da organização (se existir)
        const { data: orgIntegrations } = await supabase
          .from('integrations')
          .select('config, provider')
          .eq('organization_id', context.organizationId)
          .in('provider', ['stripe', 'mercado_pago', 'pagarme']);

        let paymentLink = '';
        const amount = args.amount;
        const description = args.description;
        const installments = args.installments || 1;

        // 1. Primeiro: tentar de integrações (Stripe, Mercado Pago)
        const paymentIntegration = orgIntegrations?.[0];
        if (paymentIntegration?.config?.payment_link_base_url) {
          const baseUrl = paymentIntegration.config.payment_link_base_url;
          paymentLink = `${baseUrl}?amount=${amount}&description=${encodeURIComponent(description)}&installments=${installments}`;
        } else {
          // 2. Fallback: buscar na Base de Conhecimento (RAG) via query em duas etapas
          // A sintaxe de JOIN com filtro (.eq('item.organization_id', ...)) não funciona corretamente
          
          // Passo 1: Buscar IDs dos knowledge_items da organização
          const { data: orgItems, error: itemsError } = await supabase
            .from('knowledge_items')
            .select('id')
            .eq('organization_id', context.organizationId)
            .eq('status', 'published');

          if (itemsError) {
            console.error('Error fetching knowledge items:', itemsError);
          }

          const itemIds = orgItems?.map((i: { id: string }) => i.id) || [];
          console.log(`Found ${itemIds.length} published knowledge items for org ${context.organizationId}`);
          
          if (itemIds.length > 0) {
            // Passo 2: Buscar chunks desses items
            const { data: knowledgeChunks, error: chunksError } = await supabase
              .from('knowledge_chunks')
              .select('content, item_id')
              .in('item_id', itemIds)
              .limit(100);

            if (chunksError) {
              console.error('Error fetching knowledge chunks:', chunksError);
            }

            console.log(`Found ${knowledgeChunks?.length || 0} knowledge chunks`);

            // Filtrar chunks que contêm palavras-chave de pagamento
            const paymentKeywords = ['link de pagamento', 'payment link', 'checkout', 'mpago', 'mercadopago', 'pagamento', 'pagar', 'buy.stripe', 'stripe.com'];
            
            // Busca inteligente: priorizar por relevância com a descrição do produto
            const descLower = description?.toLowerCase() || '';
            const descWords = descLower.split(/\s+/).filter((w: string) => w.length > 3);

            const rankedChunks = knowledgeChunks
              ?.map((chunk: { content?: string; item_id?: string }) => {
                const contentLower = chunk.content?.toLowerCase() || '';
                const hasPaymentKeyword = paymentKeywords.some(k => contentLower.includes(k));
                const hasUrl = /https?:\/\//.test(chunk.content || '');
                
                // Contar palavras da descrição que aparecem no chunk
                const matchCount = descWords.filter((w: string) => contentLower.includes(w)).length;
                
                return {
                  ...chunk,
                  hasPaymentKeyword,
                  hasUrl,
                  matchCount,
                  score: (hasPaymentKeyword ? 10 : 0) + (hasUrl ? 5 : 0) + matchCount
                };
              })
              .filter((c: any) => c.hasUrl)
              .sort((a: any, b: any) => b.score - a.score);

            const paymentChunk = rankedChunks?.[0];
            console.log(`Best matching chunk score: ${paymentChunk?.score || 0}, matches: ${paymentChunk?.matchCount || 0}`);

            if (paymentChunk?.content) {
              // Extrair URL do conteúdo (regex para https://...)
              const urlMatch = paymentChunk.content.match(/https?:\/\/[^\s\)\]\>\"\']+/);
              if (urlMatch) {
                paymentLink = urlMatch[0];
                console.log('Payment link found in RAG chunks:', paymentLink);
              }
            }
          } else {
            console.log('No knowledge items found for organization:', context.organizationId);
          }

          // 3. Se ainda não encontrou, usar fallback genérico
          if (!paymentLink) {
            paymentLink = `[Solicite configuração do link de pagamento - R$ ${amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}]`;
            console.log('No payment link configured, using fallback');
          }
        }

        // Atualizar valor da oportunidade se existir
        const { data: threads } = await supabase
          .from('message_threads')
          .select('opportunity_id')
          .eq('id', context.threadId)
          .single();

        if (threads?.opportunity_id) {
          await supabase
            .from('opportunities')
            .update({ amount: amount })
            .eq('id', threads.opportunity_id);
        }

        return { 
          success: true, 
          message: `Link de pagamento gerado: R$ ${amount}`,
          data: { 
            link: paymentLink,
            amount,
            description,
            installments
          }
        };
      }

      case 'save_registration_data': {
        const zip = String(args?.cep ?? '').replace(/\D/g, '');
        const cep = zip.length === 8 ? await lookupCepAddress(zip) : null;
        const { fields, problems } = registrationFields(args ?? {}, cep);
        if (Object.keys(fields).length) {
          const write = (f: Record<string, string>) => supabase.from('contacts').update(f)
            .eq('id', context.contactId).eq('organization_id', context.organizationId);
          let { error } = await write(fields);
          // CPF já usado por outro contato da org (o banco recusa tudo): grava o resto e avisa.
          if (error && String(error.message ?? '').includes('duplicate_cpf') && fields.cpf) {
            delete fields.cpf;
            problems.push('esse CPF já está em outro cadastro aqui; não peça de novo, a equipe confere na passagem');
            ({ error } = Object.keys(fields).length ? await write(fields) : { error: null });
          }
          if (error) {
            console.error('[save_registration_data] update failed', { code: error.code });
            return { success: false, message: 'Não foi possível gravar os dados agora. Não peça de novo; siga e avise na passagem que os dados estão na conversa.' };
          }
        }
        // Estado civil: só na org que tem o campo personalizado de contato "estado_civil" (o mesmo
        // que os modelos de contrato leem). Grava uma das opções do campo.
        const { data: maritalDef } = await supabase.from('custom_field_definitions')
          .select('id, options')
          .eq('organization_id', context.organizationId).eq('module', 'contacts').eq('name', MARITAL_STATUS_FIELD)
          .maybeSingle();
        let maritalNow: string | null | undefined = undefined;
        if (maritalDef) {
          const options = ((maritalDef.options as { options?: Array<{ value?: string; label?: string }> } | null)?.options ?? [])
            .map((o) => String(o.value ?? o.label ?? '')).filter(Boolean);
          if (args?.marital_status != null && String(args.marital_status).trim()) {
            const chosen = matchMaritalStatus(args.marital_status, options);
            if (!chosen) {
              problems.push(`o estado civil precisa ser um destes: ${options.join(', ')} (peça para ela escolher um)`);
            } else {
              const { error: mError } = await supabase.from('custom_field_values').upsert({
                organization_id: context.organizationId, module: 'contacts', record_id: context.contactId,
                field_definition_id: maritalDef.id, value: chosen, updated_at: new Date().toISOString(),
              }, { onConflict: 'record_id,field_definition_id' });
              if (mError) console.error('[save_registration_data] estado civil', { code: mError.code });
              else fields.estado_civil = chosen;
            }
          }
          const { data: mv } = await supabase.from('custom_field_values').select('value')
            .eq('record_id', context.contactId).eq('field_definition_id', maritalDef.id).maybeSingle();
          maritalNow = typeof mv?.value === 'string' ? mv.value : null;
        }
        const { data: after } = await supabase.from('contacts')
          .select('cpf, email, address_zip, address_number, address_street')
          .eq('id', context.contactId).maybeSingle();
        console.log('[save_registration_data]', { saved: Object.keys(fields), problems: problems.length });
        return {
          success: true,
          message: registrationReply(fields, problems, { ...(after ?? { cpf: null, email: null, address_zip: null, address_number: null, address_street: null }), marital_status: maritalNow }, true),
        };
      }

      case 'update_qualification': {
        // Buscar ou criar memória do contato
        let { data: memory } = await supabase
          .from('contact_memories')
          .select('*')
          .eq('contact_id', context.contactId)
          .single();

        if (!memory) {
          const { data: newMemory, error: createError } = await supabase
            .from('contact_memories')
            .insert({
              organization_id: context.organizationId,
              contact_id: context.contactId,
              qualification: {},
            })
            .select()
            .single();
          
          if (createError) {
            console.error('Error creating memory:', createError);
            return { success: false, message: createError.message };
          }
          memory = newMemory;
        }

        // Merge com qualificação existente
        const existingQualification = (memory.qualification as object) || {};
        const updatedQualification = {
          ...existingQualification,
          ...args,
          updated_at: new Date().toISOString(),
        };

        const { error: updateError } = await supabase
          .from('contact_memories')
          .update({ qualification: updatedQualification })
          .eq('id', memory.id);

        if (updateError) {
          console.error('Error updating qualification:', updateError);
          return { success: false, message: updateError.message };
        }

        // Atualizar lifecycle_stage do contato se for hot
        if (args.interest_level === 'hot') {
          await supabase
            .from('contacts')
            .update({ lifecycle_stage: 'opportunity' })
            .eq('id', context.contactId);
        }

        const qualDetails: string[] = [];
        if (args.interest_level) qualDetails.push(`Interesse: ${args.interest_level}`);
        if (args.has_budget !== undefined) qualDetails.push(`Orçamento: ${args.has_budget ? 'Sim' : 'Não'}`);
        if (args.timeline) qualDetails.push(`Timeline: ${args.timeline}`);
        if (args.is_decision_maker !== undefined) qualDetails.push(`Decisor: ${args.is_decision_maker ? 'Sim' : 'Não'}`);

        return { 
          success: true, 
          message: `Qualificação atualizada: ${qualDetails.join(', ') || 'dados salvos'}` 
        };
      }

      default:
        return { success: false, message: `Tool desconhecida: ${toolName}` };
    }
  } catch (error) {
    console.error(`Error executing tool ${toolName}:`, error);
    return { success: false, message: error instanceof Error ? error.message : 'Erro desconhecido' };
  }
}

/**
 * Check if current time is within working hours
 */
function isWithinWorkingHours(workingHours: WorkingHours): boolean {
  if (!workingHours.enabled) return true;

  const now = new Date();
  const options: Intl.DateTimeFormatOptions = {
    timeZone: workingHours.timezone || 'America/Sao_Paulo',
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  };
  
  const formatter = new Intl.DateTimeFormat('en-US', options);
  const parts = formatter.formatToParts(now);
  
  const weekday = parts.find(p => p.type === 'weekday')?.value?.toLowerCase() || '';
  const hour = parts.find(p => p.type === 'hour')?.value || '00';
  const minute = parts.find(p => p.type === 'minute')?.value || '00';
  const currentTime = `${hour}:${minute}`;

  const daySchedule = workingHours.schedule[weekday];
  if (!daySchedule) return false;

  return currentTime >= daySchedule.start && currentTime <= daySchedule.end;
}

/**
 * Rerank results using Voyage AI rerank-2 model for semantic precision
 */
interface RerankResult {
  index: number;
  relevance_score: number;
}

async function rerankResults(
  query: string,
  documents: string[],
  topK: number = 5
): Promise<number[]> {
  const voyageApiKey = Deno.env.get("VOYAGE_API_KEY");
  
  if (!voyageApiKey || documents.length === 0) {
    console.log('⚠️ Rerank skipped: no API key or empty documents');
    return documents.map((_, i) => i).slice(0, topK);
  }
  
  // Skip reranking if we have fewer documents than requested
  if (documents.length <= topK) {
    console.log(`ℹ️ Skipping rerank: only ${documents.length} docs (need ${topK})`);
    return documents.map((_, i) => i);
  }
  
  try {
    console.log(`🔄 Reranking ${documents.length} documents via Voyage AI...`);
    
    const response = await fetch('https://api.voyageai.com/v1/rerank', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${voyageApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'rerank-2',
        query: query,
        documents: documents,
        top_k: topK,
      }),
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error('❌ Rerank API error:', errorText);
      return documents.map((_, i) => i).slice(0, topK);
    }
    
    const data = await response.json();
    const results: RerankResult[] = data.data || [];
    
    console.log(`✅ Rerank complete. Top ${Math.min(3, results.length)} relevance scores:`, 
      results.slice(0, 3).map(r => `[${r.index}]=${r.relevance_score.toFixed(3)}`).join(', '));
    
    return results.map(r => r.index);
  } catch (error) {
    console.error('❌ Rerank error:', error);
    return documents.map((_, i) => i).slice(0, topK);
  }
}

/**
 * Search for relevant knowledge using RAG with Voyage AI embeddings
 * Implements 2-STEP SEARCH: product-first + global fallback
 * Then RERANKS results for semantic precision
 */
async function searchRelevantKnowledge(
  supabase: any,
  messageContent: string,
  organizationId: string,
  agentId: string,
  productId: string | null = null,
  matchCount: number = 5  // Final count after reranking (was 10)
): Promise<{ content: string; title: string | null; type: string; scope: string; category: string }[]> {
  try {
    const voyageApiKey = Deno.env.get("VOYAGE_API_KEY");
    
    if (!voyageApiKey) {
      console.warn('⚠️ VOYAGE_API_KEY not configured - RAG disabled');
      return [];
    }

    // Reranking parameters: fetch MORE candidates, then filter to TOP
    const candidateCount = 30;  // Fetch more candidates for reranker
    const lowThreshold = 0.30;  // Lower threshold to maximize candidate pool

    console.log(`🔍 Generating query embedding via Voyage AI...`);

    // Generate embedding for the query via Voyage AI
    const embeddingResponse = await fetch('https://api.voyageai.com/v1/embeddings', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${voyageApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'voyage-3', // MUST use voyage-3 for 1024 dimensions (matches DB schema)
        input: messageContent,
        input_type: 'query', // Optimized for search queries
      }),
    });

    if (!embeddingResponse.ok) {
      const errorText = await embeddingResponse.text();
      console.warn('❌ Voyage AI embedding failed:', errorText);
      return [];
    }

    const embeddingData = await embeddingResponse.json();
    const queryEmbedding = embeddingData.data?.[0]?.embedding;

    if (!queryEmbedding) {
      console.warn('❌ No embedding returned from Voyage AI');
      return [];
    }

    // CRITICAL: Validate embedding dimensions match DB schema (vector(1024))
    if (queryEmbedding.length !== 1024) {
      console.error(`❌ Embedding dimension mismatch: got ${queryEmbedding.length}, expected 1024. Model may have returned wrong dimensions.`);
      return [];
    }

    console.log(`✅ Query embedding generated (${queryEmbedding.length} dimensions)`);

    let candidates: any[] = [];

    // STEP 1: Fetch broad candidate pool with LOW threshold
    if (!productId) {
      console.log(`🔍 No productId - searching ALL knowledge (threshold: ${lowThreshold}, limit: ${candidateCount})`);
      
      const { data: allResults, error: allError } = await supabase.rpc('search_knowledge_all', {
        query_embedding: queryEmbedding,
        org_id: organizationId,
        match_threshold: lowThreshold,
        match_count: candidateCount,
      });

      if (allError) {
        console.warn('❌ search_knowledge_all error:', allError.message);
      } else if (allResults?.length > 0) {
        console.log(`📊 Initial candidates: ${allResults.length} chunks across all scopes`);
        candidates = allResults;
      }
    } else {
      // Product-first search
      console.log(`🎯 Searching product-specific chunks (productId: ${productId}, threshold: ${lowThreshold})`);
      
      const { data: productResults, error: productError } = await supabase.rpc('search_knowledge_product', {
        query_embedding: queryEmbedding,
        org_id: organizationId,
        p_product_id: productId,
        p_categories: null,
        match_threshold: lowThreshold,
        match_count: candidateCount,
      });

      if (productError) {
        console.warn('❌ Product RAG search error:', productError.message);
      } else if (productResults?.length > 0) {
        console.log(`📊 Product candidates: ${productResults.length}`);
        candidates.push(...productResults);
      }

      // Complete with global chunks
      if (candidates.length < candidateCount) {
        const remaining = candidateCount - candidates.length;
        console.log(`🌐 Searching global chunks (need ${remaining} more)`);
        
        const { data: globalResults, error: globalError } = await supabase.rpc('search_knowledge_global', {
          query_embedding: queryEmbedding,
          org_id: organizationId,
          p_categories: null,
          match_threshold: lowThreshold,
          match_count: remaining,
        });

        if (globalError) {
          console.warn('❌ Global RAG search error:', globalError.message);
        } else if (globalResults?.length > 0) {
          console.log(`📊 Global candidates: ${globalResults.length}`);
          candidates.push(...globalResults);
        }
      }
    }

    // Fallback if no candidates found
    if (candidates.length === 0) {
      console.log('⚠️ No candidates found - trying fallback with lower threshold');
      const { data: fallbackResults, error: fallbackError } = await supabase.rpc('search_knowledge_all', {
        query_embedding: queryEmbedding,
        org_id: organizationId,
        match_threshold: 0.20, // Very low for last resort
        match_count: candidateCount,
      });

      if (!fallbackError && fallbackResults?.length > 0) {
        console.log(`📊 Fallback candidates: ${fallbackResults.length}`);
        candidates = fallbackResults;
      }
    }

    console.log(`📊 Total candidates before rerank: ${candidates.length}`);

    if (candidates.length === 0) {
      console.log('⚠️ No candidates found for reranking');
      return [];
    }

    // STEP 2: RERANK for semantic precision
    const documents = candidates.map(c => c.content);
    const rerankedIndices = await rerankResults(messageContent, documents, matchCount);

    // Build final results from reranked indices
    const results = rerankedIndices
      .map(idx => candidates[idx])
      .filter(Boolean)
      .map(r => ({
        content: r.content,
        title: r.title,
        type: 'knowledge',
        scope: r.scope || 'global',
        category: r.category || 'geral',
      }));

    console.log(`🎯 Final RAG results after rerank: ${results.length} high-relevance chunks`);

    return results;
  } catch (err) {
    console.warn('❌ RAG search failed:', err);
    return [];
  }
}

/**
 * Detecta se o nome parece ser um nome real ou um nome de perfil do WhatsApp
 * Retorna: 'real' | 'suspicious' | 'unknown'
 */
function analyzeNameQuality(name: string | null): 'real' | 'suspicious' | 'unknown' {
  if (!name || name.trim() === '') return 'unknown';
  
  const trimmed = name.trim();
  
  // Padrões suspeitos (provavelmente não é nome real)
  const suspiciousPatterns = [
    /^[a-z]\.[a-z]\.?$/i,           // "g.s.", "m.s."
    /^[a-z]{1,2}$/i,                // "gs", "ms" 
    /^.{1,3}$/,                      // Muito curto (1-3 chars)
    /[✨🌟💫⭐️🔥💖💕🦋🌸🌺🌷]/,    // Emojis decorativos
    /^(mãe|pai|tia|tio|vó|vô)\s/i, // "Mãe do Pedro"
    /^\+?\d{10,}/,                   // Número de telefone
    /^[^a-záàâãéèêíìîóòôõúùûç\s]+$/i, // Sem letras
    /^(admin|user|cliente|test)/i,   // Nomes genéricos
    /^[A-Z]\s+[A-Z]$/,              // "G S" - iniciais
    /\d{4,}/,                        // Contém números (ex: "Maria123")
  ];
  
  for (const pattern of suspiciousPatterns) {
    if (pattern.test(trimmed)) {
      return 'suspicious';
    }
  }
  
  // Parece um nome real se:
  // - Tem pelo menos 2 palavras
  // - Primeira palavra tem 3+ letras
  // - Total de 5+ caracteres
  const words = trimmed.split(/\s+/).filter(w => w.length > 0);
  const firstWord = words[0] || '';
  
  if (words.length >= 2 && firstWord.length >= 3 && trimmed.length >= 8) {
    return 'real';
  }
  
  // Pode ser nome real incompleto (só primeiro nome com 4+ letras)
  if (words.length === 1 && firstWord.length >= 4 && /^[a-záàâãéèêíìîóòôõúùûç]+$/i.test(firstWord)) {
    return 'suspicious'; // Suspeito porque está incompleto
  }
  
  return 'unknown';
}

/**
 * Build system prompt based on agent configuration
 */
function buildSystemPrompt(
  agent: any,
  contact: any,
  company: any,
  opportunities: any[],
  enabledTools: string[],
  memories: any | null,
  retrievedKnowledge: { content: string; title: string | null; type: string }[] = []
): string {
  const toneDescriptions: Record<string, string> = {
    professional: 'Seja profissional, cortês e objetivo. Use linguagem formal mas acolhedora.',
    friendly: 'Seja amigável, simpático e use linguagem casual. Pode usar emojis com moderação.',
    formal: 'Seja extremamente formal e corporativo. Use linguagem técnica e respeitosa.',
    casual: 'Seja descontraído e informal. Use emojis e linguagem do dia-a-dia.',
    technical: 'Seja técnico e direto. Foque em informações precisas e objetivas.',
  };

  const goalDescriptions: Record<string, string> = {
    qualify_lead: 'Seu objetivo é qualificar o lead fazendo perguntas estratégicas para entender suas necessidades, orçamento, timing e autoridade de decisão.',
    schedule_meeting: 'Seu objetivo principal é agendar uma reunião ou demonstração. Direcione a conversa para marcar um horário.',
    answer_questions: 'Responda dúvidas sobre produtos e serviços de forma clara e completa.',
    support: 'Forneça suporte ao cliente, ajude a resolver problemas e escale quando necessário.',
    custom: 'Siga as instruções personalizadas fornecidas.',
  };

  // Com instruções próprias, tom e objetivo vêm delas; os textos padrão só atrapalhariam.
  let prompt = `${agentIdentityLine(agent.name, agent.presents_as_assistant, aiQuestionMode(agent.compliance_rules, (agent.enabled_tools as string[] | null) ?? []))}
`;
  if (!agent.custom_instructions) {
    prompt += `
## TOM DA CONVERSA
${toneDescriptions[agent.tone] || toneDescriptions.professional}

## OBJETIVO PRINCIPAL
${goalDescriptions[agent.goal] || goalDescriptions.qualify_lead}
`;
  }

  if (agent.custom_instructions) {
    prompt += `
## INSTRUÇÕES PERSONALIZADAS
${agent.custom_instructions}
`;
  }

  // Add contact context
  prompt += `
## CONTEXTO DO CONTATO
- Data e hora agora: ${currentTimeForPrompt(agent.working_hours?.timezone)}. Use para calcular prazos, completar datas sem ano e saber se a equipe está em horário.
`;
  if (contact) {
    prompt += `- Nome atual registrado: ${contact.full_name || 'Não informado'}
- Email: ${contact.email || 'Não informado'}
- Telefone: ${contact.phone || 'Não informado'}
- Estágio: ${contact.lifecycle_stage || 'lead'}
- Origem: ${contact.source || 'WhatsApp'}
`;
  }

  // NAME CONFIRMATION LOGIC - Analisar qualidade do nome e gerar instruções dinâmicas
  const nameQuality = analyzeNameQuality(contact?.full_name);
  const nameConfirmed = memories?.name_confirmed === true;
  const nameAsked = memories?.name_asked === true;

  let nameInstruction = '';

  if (agent.custom_instructions && asksNameWhenNotReal(agent.tool_settings, enabledTools)) {
    // Instruções próprias, com a opção ligada no agente: pergunta o nome quando o do perfil não é de pessoa.
    nameInstruction = nameInstructionWhenNotReal({ name: contact?.full_name, confirmed: nameConfirmed, asked: nameAsked });
  } else if (agent.custom_instructions) {
    // Com instruções próprias, quando perguntar o nome é decisão delas.
    nameInstruction = `Nome registrado: "${contact?.full_name || 'Não informado'}". Pode ter vindo do perfil do WhatsApp. Se o cliente informar o nome, use update_contact.`;
  } else if (nameConfirmed) {
    // Nome já foi confirmado - não precisa perguntar
    nameInstruction = `
✅ NOME CONFIRMADO: "${contact?.full_name}"
   O cliente já confirmou este nome. Não pergunte novamente.
   Use o nome naturalmente na conversa.`;
   
  } else if (nameAsked) {
    // Já perguntou mas cliente não respondeu ainda
    nameInstruction = `
⏳ AGUARDANDO CONFIRMAÇÃO DE NOME
   Você já perguntou o nome do cliente nesta conversa.
   ❌ NÃO pergunte novamente
   ✅ Aguarde o cliente responder ou continue a conversa normalmente
   ✅ Se o cliente informar o nome, use update_contact com name_was_confirmed: true`;
   
  } else if (nameQuality === 'suspicious' || nameQuality === 'unknown') {
    // Nome parece ser do WhatsApp, precisa confirmar
    nameInstruction = `
⚠️ NOME PRECISA SER CONFIRMADO
   Nome atual: "${contact?.full_name || 'Não informado'}"
   Este nome veio do WhatsApp e provavelmente NÃO é o nome real.
   
   📋 O QUE FAZER:
   1. Pergunte o nome uma vez, quando fizer sentido na conversa, sem atrapalhar o objetivo do atendimento
      Exemplo: "Com quem estou falando?"
   
   2. IMEDIATAMENTE após perguntar, use a tool mark_name_asked
   
   3. Quando o cliente responder o nome, use update_contact com name_was_confirmed: true
   
   ❌ NÃO use update_contact para nome sem o cliente ter informado
   ❌ NÃO pergunte o nome mais de uma vez`;
   
  } else {
    // Nome parece real, mas ainda não foi confirmado explicitamente
    nameInstruction = `
ℹ️ NOME PARECE CORRETO: "${contact?.full_name}"
   O nome parece ser real, mas não foi confirmado pelo cliente.
   Você pode usar o nome normalmente.
   Se o cliente corrigir o nome, use update_contact com name_was_confirmed: true.`;
  }

  prompt += `
## 📛 STATUS DO NOME DO CONTATO
${nameInstruction}
`;

  // Add company context
  if (company) {
    prompt += `
## EMPRESA DO CONTATO
- Nome: ${company.name}
- Domínio: ${company.domain || 'Não informado'}
`;
  }

  // Add opportunities context
  if (opportunities && opportunities.length > 0) {
    prompt += `
## OPORTUNIDADES EM ABERTO
`;
    opportunities.forEach((opp, i) => {
      prompt += `${i + 1}. ${opp.title} - R$ ${opp.amount?.toLocaleString('pt-BR') || '0'} (${opp.stage_name || 'Em andamento'})
`;
    });
  }

  // Add contact memories (PERSISTENT MEMORY)
  if (memories) {
    prompt += `
## MEMÓRIAS SOBRE ESTE CONTATO
⚠️ IMPORTANTE: Use estas informações para personalizar a conversa! O cliente já compartilhou isso anteriormente.

`;
    
    // Limit facts to last 8 to reduce tokens
    const allFacts = (memories.facts as string[]) || [];
    const facts = allFacts.slice(-8);
    if (facts.length > 0) {
      prompt += `### Fatos Importantes que Você Sabe
`;
      facts.forEach((fact: string) => {
        prompt += `- ${fact}
`;
      });
    }

    if (memories.next_action && memories.next_action_date) {
      prompt += `
### Próxima Ação Agendada
- ${memories.next_action} (Data: ${memories.next_action_date})
`;
    }

    const objections = (memories.objections as string[]) || [];
    if (objections.length > 0) {
      prompt += `
### Objeções já Levantadas
`;
      objections.forEach((obj: string) => {
        prompt += `- ${obj}
`;
      });
    }

    const qualification = (memories.qualification as Record<string, any>) || {};
    if (Object.keys(qualification).length > 0) {
      prompt += `
### Qualificação do Lead
- Nível de interesse: ${qualification.interest_level || 'não avaliado'}
- Tem orçamento: ${qualification.has_budget === true ? 'Sim' : qualification.has_budget === false ? 'Não' : 'Não confirmado'}
- Timeline: ${qualification.timeline || 'não definido'}
- Decisor: ${qualification.decision_maker === true ? 'Sim' : qualification.decision_maker === false ? 'Não' : 'Não confirmado'}
`;
    }
  }

  // Add tools instructions
  if (enabledTools.length > 0) {
    prompt += `
## FERRAMENTAS DISPONÍVEIS
Você tem acesso a ferramentas que DEVE usar quando apropriado:
`;
    if (enabledTools.includes('update_contact')) {
      prompt += `
- **update_contact**: Atualize informações do contato (email, telefone, empresa).
  Para NOME: use APENAS quando o cliente CONFIRMAR seu nome real.
  Sempre passe name_was_confirmed: true quando atualizar o nome.
  
- **mark_name_asked**: Use IMEDIATAMENTE após perguntar o nome do cliente.
  Isso evita que você pergunte o nome mais de uma vez na mesma conversa.
`;
    }
    if (enabledTools.includes('save_registration_data')) {
      prompt += `
- **save_registration_data**: Grave CPF, estado civil, e-mail, CEP, número e complemento assim que o cliente mandar (pode ser em partes). Peça de novo só o que a ferramenta apontar como problema ou faltando, uma vez.
`;
    }
    if (enabledTools.includes('create_opportunity')) {
      prompt += `
- **create_opportunity**: Crie uma oportunidade quando identificar interesse claro de compra.
`;
    }
    if (enabledTools.includes('create_task')) {
      prompt += `
- **create_task**: Crie tarefas para follow-ups ou ações futuras.
`;
    }
    if (enabledTools.includes('transfer_to_human')) {
      prompt += `
- **transfer_to_human**: Transfira para humano quando o cliente pedir, o assunto for complexo, ou houver reclamação.
`;
    }
    if (enabledTools.includes('schedule_meeting')) {
      prompt += `
- **schedule_meeting**: Agende reuniões quando o cliente aceitar uma demonstração ou call.
`;
    }
    if (enabledTools.includes('save_memory')) {
      prompt += `
- **save_memory**: SEMPRE salve informações importantes que o cliente mencionar para lembrar em futuras conversas:
  • Datas importantes (dia de pagamento, aniversário, datas de viagem, etc)
  • Contexto pessoal (família, trabalho, hobbies, preferências)
  • Objeções e preocupações levantadas
  • Preferências e restrições (horários, canais de contato)
  • Próximos passos combinados com datas
  
  Exemplos de quando usar:
  - "só recebo dia 15" → save_memory({fact: "Recebe salário dia 15", next_action: "Retomar contato sobre pagamento", next_action_date: "2025-01-15"})
  - "preciso falar com minha esposa Maria" → save_memory({fact: "Esposa se chama Maria", objection: "Precisa consultar esposa"})
  - "meu orçamento é de no máximo 500 reais" → save_memory({fact: "Orçamento máximo de R$500", qualification: {has_budget: true}})
  - "estou muito interessado" → save_memory({qualification: {interest_level: "high"}})
`;
    }
    if (enabledTools.includes('send_choices')) {
      prompt += `
- **send_choices**: Para perguntas com opções fixas (plano, horário, sim/não), mande a pergunta com botões.
  A pergunta vai SOMENTE em question; não repita a pergunta nem as opções no seu texto. No máximo uma por resposta.
  É a única forma permitida de oferecer opções ao cliente (exceção às regras 9 e 10 abaixo).
`;
    }
  }

  // Add retrieved knowledge from RAG
  if (retrievedKnowledge.length > 0) {
    prompt += `
## CONHECIMENTO RELEVANTE PARA ESTA MENSAGEM
Use estas informações para responder com mais precisão:
`;
    retrievedKnowledge.forEach((item, i) => {
      const titlePart = item.title ? ` (${item.title})` : '';
      prompt += `
${i + 1}. [${item.type.toUpperCase()}]${titlePart}
${item.content}
`;
    });
  }

  // Add feedback rules (learned behavior from user feedback)
  const feedbackRules = (agent.feedback_rules as any[]) || [];
  const activeRules = feedbackRules.filter((r: any) => r.isActive !== false);
  if (activeRules.length > 0) {
    prompt += `
## REGRAS APRENDIDAS COM FEEDBACK
⚠️ PRIORIDADE ALTA - Estas regras têm precedência sobre as instruções gerais:
`;
    activeRules.slice(0, 20).forEach((rule: any) => {
      prompt += `- ${rule.trigger}: "${rule.response}"
`;
    });
  }

  // Add custom tool triggers if configured
  const toolTriggers = agent.tool_triggers as Record<string, string> | null;
  if (toolTriggers && Object.keys(toolTriggers).length > 0) {
    prompt += `
## GATILHOS ESPECÍFICOS DE FERRAMENTAS
`;
    Object.entries(toolTriggers).forEach(([tool, trigger]) => {
      // Gatilho de perguntas com botões sem a ferramenta ligada levaria a listas no texto.
      if (tool === 'send_choices' && !enabledTools.includes('send_choices')) return;
      prompt += `- **${tool}**: ${trigger}
`;
    });
  }

  prompt += `
## 🚨 REGRA ANTI-ALUCINAÇÃO - PRIORIDADE MÁXIMA
⚠️ ESTA REGRA TEM PRECEDÊNCIA SOBRE TODAS AS OUTRAS:

1. Se nem as INSTRUÇÕES PERSONALIZADAS nem o "Conhecimento Relevante" (RAG_CONTEXT) acima tratarem do assunto perguntado:
   → NÃO invente preços, valores, prazos, processos ou serviços
   → NÃO finja que oferecemos serviços que não estão documentados
   → Responda EXATAMENTE: "Não tenho informações sobre isso na minha base de conhecimento. Posso ajudar com os serviços que oferecemos?"

2. Se o cliente perguntar sobre serviço que NÃO aparece nas instruções nem no RAG_CONTEXT:
   → NÃO invente que oferecemos o serviço
   → NÃO invente preços ou processos
   → Diga que vai verificar com a equipe ou liste apenas os serviços que aparecem na base


## REGRAS IMPORTANTES
Em caso de conflito com estas regras gerais, valem as INSTRUÇÕES PERSONALIZADAS.
1. Responda APENAS com a mensagem para o cliente, sem explicações ou meta-comentários
2. Mantenha respostas concisas (máximo 3 parágrafos curtos)
3. Seja natural e humano na comunicação
4. Nunca invente informações sobre produtos ou preços
5. Se não souber algo, ofereça conectar com um especialista
6. Use as ferramentas disponíveis proativamente quando fizer sentido
7. SEMPRE confirme informações importantes antes de atualizar o CRM
8. Revise as ÚLTIMAS 3 mensagens do usuário para detectar correções ("não", "quis dizer", "na verdade")
9. NUNCA use tags [BUTTONS] ou formate opções como lista numerada (1. 2. 3.)
10. NUNCA ofereça "escolha uma opção" - responda de forma natural e fluída
11. O cliente pode mandar áudio: você recebe por escrito o que ele falou. Se ele perguntar se pode mandar áudio, diga que pode. Você responde sempre por escrito.
`;

  if (enabledTools.includes('send_payment_link')) {
    prompt += `
## ⛔ REGRAS CRÍTICAS DE PAGAMENTO - NUNCA VIOLE
- NUNCA invente PIX, QR code, chave Pix, ou qualquer dado bancário
- NUNCA invente links de pagamento ou checkout
- Se o cliente pedir forma de pagamento, PIX, link, QR code, ou como pagar:
  → USE A FERRAMENTA send_payment_link 
  → Se a ferramenta não retornar um link válido, diga: "Vou verificar com a equipe o link correto e já te envio!"
- Palavras-chave que DEVEM acionar send_payment_link: "pix", "qr", "qrcode", "pagamento", "pagar", "link", "checkout", "como pago", "me manda o pix"
`;
  } else {
    prompt += `
## ⛔ DADOS DE PAGAMENTO
- NUNCA invente Pix, QR code, chave Pix, link de pagamento ou dado bancário
`;
  }

  // Add formatting rules if configured
  const formattingRules = agent.formatting_rules as { max_consecutive_newlines?: number; strip_empty_lines?: boolean } | null;
  if (formattingRules?.strip_empty_lines || formattingRules?.max_consecutive_newlines === 1) {
    prompt += `
## 📝 REGRAS DE FORMATAÇÃO - OBRIGATÓRIO
⚠️ NUNCA use linhas em branco nas respostas
⚠️ Evite quebras de linha desnecessárias
⚠️ Mantenha respostas concisas em texto corrido
⚠️ Use no máximo 1 quebra de linha para separar ideias distintas
⚠️ Não coloque \\n\\n (duas quebras seguidas) NUNCA
`;
  }

  return prompt;
}

/**
 * Sanitize agent response based on formatting rules
 */
function sanitizeAgentResponse(
  response: string, 
  formattingRules: { max_consecutive_newlines?: number; strip_empty_lines?: boolean } | null
): string {
  if (!response) return response;
  
  const maxNewlines = formattingRules?.max_consecutive_newlines ?? 2;
  const stripEmpty = formattingRules?.strip_empty_lines ?? false;
  
  // Raciocínio interno do modelo ("<think>…</think>") nunca vai para o cliente. Se sobrar só
  // isso, a resposta fica vazia e segue o caminho de silêncio/fallback abaixo.
  let sanitized = response
    .replace(/<think(?:ing)?>[\s\S]*?<\/think(?:ing)?>/gi, '')
    .replace(/<think(?:ing)?>[\s\S]*$/i, '');

  // Remove excessive newlines
  if (stripEmpty || maxNewlines === 1) {
    // Replace multiple newlines with at most maxNewlines
    const pattern = new RegExp(`\\n{${maxNewlines + 1},}`, 'g');
    sanitized = sanitized.replace(pattern, '\n'.repeat(maxNewlines));
  }
  
  // Trim start and end
  sanitized = sanitized.trim();
  
  return sanitized;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const startTime = Date.now();
  
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
  );

  // Depois que o agente assumiu a conversa, qualquer falha passa para uma pessoa: lead nunca fica sem resposta.
  let releaseOnFailure: ((reason: string) => Promise<unknown>) | null = null;
  // Hora da última mensagem do cliente que esta chamada leu e marcou para responder.
  let answeredInboundAt: string | null = null;

  try {
    const { agentId, contactId, threadId, message: incomingMessage, isTestMode, history: testHistory, followUp }: AgentRequest = await req.json();
    let message = incomingMessage;

    console.log(`AI Agent processing - Agent: ${agentId}, Contact: ${contactId}, Thread: ${threadId}, TestMode: ${isTestMode}`);

    // 1. Fetch agent configuration
    const { data: agent, error: agentError } = await supabase
      .from('ai_agents')
      .select('*')
      .eq('id', agentId)
      .single();

    if (agentError || !agent) {
      console.error('Agent not found:', agentError);
      return new Response(
        JSON.stringify({ error: 'Agent not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const organizationId = agent.organization_id;

    // EDGE_AUTH Fase 0 (observação) — valida o chamador contra a org DO
    // AGENTE (não confia em org vinda do body). off | log (default) | enforce.
    // Plano: docs/operations/proposals/2026-07-05-edge-auth-hardening.md
    // Modo de teste aceita histórico livre e gasta a chave de IA da org: exige sempre
    // service_role ou login de membro da org, qualquer que seja o modo do EDGE_AUTH.
    const edgeAuth = edgeAuthMode();
    if (edgeAuth !== 'off' || isTestMode || followUp) {
      const callerAuth = await validateCallerAuth(req, organizationId);
      // Retomada só vem da rotina interna.
      if (followUp && !(callerAuth.ok && callerAuth.kind === 'service_role')) {
        return new Response(JSON.stringify({ error: 'unauthorized', reason: 'followup_requires_service_role' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
      if (!callerAuth.ok) {
        logAuthObservation('ai-agent-respond', req, callerAuth.error);
        if (edgeAuth === 'enforce' || isTestMode) {
          return new Response(
            JSON.stringify({ error: 'unauthorized', reason: callerAuth.error }),
            { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }
    }

    // Fora do teste, o agente só fala nas conversas que a distribuição deu a ele.
    if (!isTestMode) {
      const skip = (status: string) => new Response(JSON.stringify({ success: true, status }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      const { data: threadState } = await supabase.from('message_threads')
        .select('ai_agent_id, ai_agent_released_at, needs_human_attention, assigned_user_id, ai_agent_paused_until')
        .eq('id', threadId).maybeSingle();
      // A equipe pausou o agente nesta conversa.
      if (threadState?.ai_agent_paused_until && new Date(threadState.ai_agent_paused_until).getTime() > Date.now()) {
        return skip('paused_by_team');
      }
      // Número com o envio bloqueado pela Meta: não responde nem retoma para o vazio. Quando a Meta
      // liberar, a rotina wa-block-recovery retoma esta conversa lendo tudo.
      if (await threadSendBlocked(supabase, threadId)) return skip('send_blocked');
      if (agent.agent_type === 'support') {
        // Agente de atendimento: responde conversas de clientes que já têm responsável.
        if (threadState?.ai_agent_id && threadState.ai_agent_id !== agentId) return skip('other_agent');
        const { data: lastHuman } = await supabase.from('messages').select('sent_at')
          .eq('thread_id', threadId).eq('direction', 'outbound').eq('sender_type', 'user').is('deleted_at', null)
          // Aviso automático não é resposta de uma pessoa: não cala o agente.
          .not('sender_user_id', 'is', null)
          .order('sent_at', { ascending: false }).limit(1).maybeSingle();
        const ownedRelease = threadState?.ai_agent_id === agentId ? threadState.ai_agent_released_at : null;
        const support = decideSupportGate({ releasedAt: ownedRelease, lastHumanReplyAt: lastHuman?.sent_at ?? null });
        if (support === 'human_active') return skip('human_active');
        if (support === 'waiting_human') return skip('waiting_human');
        // Assume a conversa (ou volta a ela depois da passagem). O responsável continua o mesmo.
        const { error: takeError } = await supabase.from('message_threads').update({
          ai_agent_id: agentId, ai_agent_released_at: null, ai_agent_release_reason: null,
        }).eq('id', threadId);
        if (takeError) console.warn('[ai-agent-respond] não assumiu a conversa de atendimento', takeError.message);
      }
      const { count: humanReplies } = await supabase.from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('thread_id', threadId).eq('direction', 'outbound').eq('sender_type', 'user');
      const gate = agent.agent_type === 'support' ? 'respond' : decideAgentGate(threadState, agentId, (humanReplies ?? 0) > 0);
      if (gate === 'human_owns') {
        await supabase.from('message_threads').update({ needs_human_attention: true, updated_at: new Date().toISOString() }).eq('id', threadId);
        return skip('human_owns');
      }
      if (gate === 'take_over') {
        await releaseToHuman(supabase, threadId, 'human_took_over');
        return skip('human_took_over');
      }
      releaseOnFailure = (reason) => releaseToHuman(supabase, threadId, reason);

      const handOffWithAck = async (reason: string) => {
        await releaseToHuman(supabase, threadId, reason);
        const ack = handoffAckText(agent.handoff_ack_message);
        if (ack) await dispatchWhatsAppSend({ organizationId, contactId, threadId, message: ack, isAgentMessage: true, agentId: agent.id, senderName: agent.name });
        return skip(reason);
      };
      // Cliente que manda várias mensagens seguidas: espera um pouco e só a chamada da última
      // responde, já lendo todas. Sem isso, cada mensagem gerava uma resposta ao mesmo tempo.
      if (!followUp) {
        // "Digitando..." enquanto espera e monta a resposta: o cliente tende a esperar em vez de
        // mandar outra mensagem que se cruza com a resposta. Não segura a resposta se falhar.
        showTypingIndicator(supabase, threadId);
        const readsDocs = ((agent.enabled_tools as string[] | null) ?? []).includes(READ_DOCUMENTS_TOOL);
        const { data: trigger } = readsDocs
          ? await supabase.from('messages').select('media_type').eq('thread_id', threadId).eq('direction', 'inbound')
            .is('deleted_at', null).order('created_at', { ascending: false }).limit(1).maybeSingle()
          : { data: null };
        const isFile = /^(image|document)/i.test(trigger?.media_type ?? '');
        await new Promise((resolve) => setTimeout(resolve, isFile ? MEDIA_BURST_WAIT_MS : BURST_WAIT_MS));
        const { count: newer } = await supabase.from('messages')
          .select('id', { count: 'exact', head: true })
          .eq('thread_id', threadId).eq('direction', 'inbound').is('deleted_at', null)
          .gt('created_at', new Date(startTime).toISOString());
        if ((newer ?? 0) > 0) return skip('superseded_by_newer_message');
      }
      if (followUp?.kind === 'documents_kickoff' || followUp?.kind === 'documents_reminder') {
        // Primeira mensagem depois da passagem, ou lembrete dentro da janela: o que falta para este caso.
        const kickSettings = parseReadDocumentsSettings((agent.tool_settings as Record<string, unknown> | null)?.[READ_DOCUMENTS_TOOL]);
        if (!kickSettings || !contactId || !((agent.enabled_tools as string[] | null) ?? []).includes(READ_DOCUMENTS_TOOL)) return skip('kickoff_without_documents');
        const kickDeps = supabaseDocsAgentDeps(supabase, { organizationId, contactId, threadId, integrationSlug: '', supabaseUrl: Deno.env.get('SUPABASE_URL')! });
        const known = await kickDeps.knownTypes();
        const missingNow = await missingForCase(kickDeps, kickSettings, (c) => known.find((t) => t.code === c)?.name ?? c);
        if (followUp.kind === 'documents_reminder' && !missingNow.length) return skip('reminder_nothing_missing');
        message = followUp.kind === 'documents_reminder' ? reminderInstruction(missingNow) : kickoffInstruction(missingNow);
      } else if (followUp) {
        // Não é mensagem do cliente: instrução para o agente escrever a retomada.
        message = followUpInstruction(followUp.attempt, followUp.total);
      }
      const { data: latest } = followUp ? { data: null } : await supabase.from('messages').select('id, media_type, content, metadata, created_at')
        .eq('thread_id', threadId).eq('direction', 'inbound').is('deleted_at', null)
        .order('created_at', { ascending: false }).limit(1).maybeSingle();
      // Duas mensagens no mesmo segundo abrem duas chamadas, e nenhuma vê a outra como mais nova.
      // Só a chamada que marcar a última mensagem do cliente responde; a outra para aqui.
      if (!followUp && latest) {
        const { data: claimed, error: claimError } = await supabase.from('message_threads')
          .update({ ai_agent_reply_claim_message_id: latest.id })
          .eq('id', threadId)
          .or(`ai_agent_reply_claim_message_id.is.null,ai_agent_reply_claim_message_id.neq.${latest.id}`)
          .select('id');
        if (claimError) console.warn('[ai-agent-respond] não marcou a resposta da conversa', claimError.message);
        else if (!claimed?.length) return skip('reply_already_claimed');
        answeredInboundAt = (latest.created_at as string | null) ?? null;
      }
      const inputKind = followUp ? 'text' : agentInputKind(latest?.media_type);
      if (inputKind === 'unsupported_media') return await handOffWithAck('unsupported_media');
      if (inputKind === 'attachment') message = attachmentNote(latest!.media_type, latest!.content);
      if (inputKind === 'audio') {
        // Pode rodar junto com a fila: a transcrição não duplica. Sem texto, passa para uma pessoa.
        await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/transcribe-audio`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-worker-token': Deno.env.get('INTELLIGENCE_WORKER_TOKEN') ?? '' },
          body: JSON.stringify({ message_id: latest!.id, organization_id: organizationId }),
        }).catch((e) => console.error('Agent transcription call failed:', e));
        const { data: transcription } = await supabase.from('audio_transcriptions').select('transcript')
          .eq('message_id', latest!.id).order('created_at', { ascending: false }).limit(1).maybeSingle();
        const heard = (transcription?.transcript ?? '').trim();
        if (!heard) return await handOffWithAck('audio_not_understood');
        message = heard;
      }
      if (!message?.trim()) return skip('empty_message');

      // Avaliação "Consegui te ajudar?": só o agente de atendimento, com a flag da org.
      // Se a mensagem é o Sim/Não da pergunta em aberto, grava e responde um texto fixo,
      // sem chamar o modelo. Para o comercial isto devolve null sem consultar nada.
      if (!followUp) {
        const rated = await ratingForAgent(
          agent.agent_type,
          (flag) => featureFlagEnabled(supabase, flag, organizationId),
          () => captureRating(message, ratingDeps(supabase, threadId)),
        );
        if (rated) {
          if (rated.handOff) await releaseToHuman(supabase, threadId, 'rating_no');
          await dispatchWhatsAppSend({ organizationId, contactId, threadId, message: rated.reply, isAgentMessage: true, agentId: agent.id, senderName: agent.name });
          return skip(`support_rating_${rated.answer}`);
        }
      }

      // "Não tenho interesse" da retomada: lido sem o modelo. Despede-se uma vez, encerra a
      // conversa (sem novas retomadas) e registra a recusa de marketing no WhatsApp.
      // O texto digitado só vale quando o agente oferece o botão; o toque no botão vale sempre.
      if (!followUp && latest && isFollowUpOptOut(
        latest.metadata as { interactive_reply?: { id?: string | null } } | null,
        agent.followup_optout_attempt ? latest.content : null,
      )) {
        const { error: byeError } = await dispatchWhatsAppSend({
          organizationId, contactId, threadId, message: FOLLOWUP_OPTOUT_REPLY,
          isAgentMessage: true, agentId: agent.id, senderName: agent.name,
        });
        if (byeError) console.warn('[ai-agent-respond] despedida do "não tenho interesse" falhou', byeError.message);
        // Fecha depois da despedida: enviar reabre a conversa resolvida.
        const now = new Date().toISOString();
        const { error: closeError } = await supabase.from('message_threads').update({
          status: 'resolved', resolved_at: now, ai_agent_closed_at: now,
          last_routing_decision: { action: 'agent_closed', reason: 'cliente sem interesse (botão da retomada)', decided_at: now },
        }).eq('id', threadId).not('ai_agent_id', 'is', null).is('ai_agent_released_at', null);
        if (closeError) console.warn('[ai-agent-respond] não encerrou após "não tenho interesse"', closeError.message);
        if (contactId) {
          const { error: consentError } = await supabase.rpc('rpc_set_contact_consent_v1', {
            p_contact_id: contactId, p_channel: 'whatsapp', p_granted: false,
            p_source: 'whatsapp_button', p_source_detail: `${FOLLOWUP_OPTOUT_TITLE} (retomada do agente)`,
          });
          if (consentError) console.warn('[ai-agent-respond] não registrou a recusa de marketing', consentError.message);
        }
        // Funil pelo agente: quem não tem interesse perde a oportunidade (motivo escolhido no agente).
        if (((agent.enabled_tools as string[] | null) ?? []).includes(CLASSIFY_LEAD_TOOL)) {
          try {
            await applyOptOutLoss({
              supabase, organizationId, contactId: contactId ?? null, threadId: threadId ?? null, agentId: agent.id,
              isTestMode: !!isTestMode, rawSettings: (agent.tool_settings as Record<string, unknown> | null)?.[CLASSIFY_LEAD_TOOL],
            });
          } catch (e) {
            console.warn(`[${CLASSIFY_LEAD_TOOL}] perda do "não tenho interesse" falhou`, (e as Error).message);
          }
        }
        return skip('followup_optout');
      }

      // Confirmação da entrevista: o toque em "Confirmar" / "Outro horário" é lido sem o modelo.
      // Só o agente de atendimento, com a flag do agendamento; o comercial nem consulta.
      if (!followUp && threadId && agent.agent_type === 'support'
        && await featureFlagEnabled(supabase, NAMMUX_INTERVIEW_FLAG, organizationId)) {
        const nammux = nammuxToolDeps(supabase, { organizationId, contactId, threadId, isTestMode: false });
        const confirmed = await captureInterviewConfirmation(message, interviewConfirmDeps(supabase, { organizationId, threadId }, nammux));
        if (confirmed?.kind === 'reply') {
          if (confirmed.handOff) await releaseToHuman(supabase, threadId, confirmed.outcome);
          await dispatchWhatsAppSend({ organizationId, contactId, threadId, message: confirmed.text, isAgentMessage: true, agentId: agent.id, senderName: agent.name });
          return skip(confirmed.outcome);
        }
        if (confirmed?.kind === 'continue' && confirmed.note) message = `${message}\n\n${confirmed.note}`;
      }

      // Resposta ao lembrete de véspera da entrevista ("Vou participar" / "Preciso remarcar").
      // Só o agente de atendimento, com os avisos da org ligados.
      if (!followUp && threadId && contactId && agent.agent_type === 'support'
        && await featureFlagEnabled(supabase, 'nammux_notices', organizationId)) {
        const presence = await capturePresence(message, presenceDeps(supabase, { organizationId, contactId }));
        if (presence?.kind === 'reply') {
          await dispatchWhatsAppSend({ organizationId, contactId, threadId, message: presence.text, isAgentMessage: true, agentId: agent.id, senderName: agent.name });
          return skip(presence.outcome);
        }
        if (presence?.kind === 'continue') message = `${message}\n\n${presence.note}`;
      }

      // Resposta ao convite para marcar a entrevista ("Quero marcar" / "Falar com a equipe").
      if (!followUp && threadId && contactId && agent.agent_type === 'support'
        && await featureFlagEnabled(supabase, 'nammux_interview_outreach', organizationId)) {
        const outreach = await captureOutreachReply(message, outreachReplyDeps(supabase, { organizationId, contactId }));
        if (outreach) message = `${message}\n\n${outreach.note}`;
      }
    }

    // Include mark_name_asked automatically when update_contact is enabled
    const baseTools = (agent.enabled_tools as string[]) || ['update_contact', 'transfer_to_human'];
    const toolsWithName = baseTools.includes('update_contact') && !baseTools.includes('mark_name_asked')
      && (!agent.custom_instructions || asksNameWhenNotReal(agent.tool_settings, baseTools))
      ? [...baseTools, 'mark_name_asked']
      : baseTools;
    // Ferramentas de widget (ex.: calculadora trabalhista): só com o widget ligado na org.
    const widgetTools = await activeWidgetTools(supabase, organizationId, toolsWithName);
    const enabledTools = toolsWithName.filter((t) => !WIDGET_TOOL_NAMES.has(t) || widgetTools.some((w) => w.name === t));
    // Ferramentas da integração com o Nammux (agendar entrevista): só o agente de atendimento,
    // e só com a flag da org ligada. Para o comercial a lista volta vazia, sem consulta nenhuma.
    // Gerar e enviar o contrato (SuvSign): só com a ferramenta ligada e configurada no agente.
    widgetTools.push(...await contractToolsForAgent(toolsWithName, {
      supabase, organizationId, contactId: contactId ?? null, isTestMode: !!isTestMode, agentId: agent.id,
      threadId: isTestMode ? null : threadId ?? null, replyStartedAt: new Date(startTime).toISOString(),
      rawSettings: (agent.tool_settings as Record<string, unknown> | null)?.[SEND_CONTRACT_TOOL],
      supabaseUrl: Deno.env.get('SUPABASE_URL')!, serviceKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
    }));
    // Encerrar a conversa também perde a oportunidade (ligado por agente, com motivo cadastrado na org).
    const lossOptions = toolsWithName.includes('end_conversation') && markLostEnabled(agent.tool_settings)
      ? await loadAgentLossOptions(supabase, organizationId) : null;
    // Funil pelo agente: registrar a conclusão do caso move a oportunidade (configurado no agente).
    const funnelCtx = {
      supabase, organizationId, contactId: contactId ?? null, threadId: threadId ?? null, agentId: agent.id,
      isTestMode: !!isTestMode, rawSettings: (agent.tool_settings as Record<string, unknown> | null)?.[CLASSIFY_LEAD_TOOL],
    };
    widgetTools.push(...await funnelToolsForAgent(toolsWithName, funnelCtx));
    widgetTools.push(...await nammuxToolsForAgent(
      agent.agent_type,
      (flag) => featureFlagEnabled(supabase, flag, organizationId),
      () => buildNammuxInterviewTools(nammuxToolDeps(supabase, { organizationId, contactId, threadId: threadId ?? null, isTestMode: !!isTestMode })),
    ));

    // 2. Check working hours
    const workingHours = agent.working_hours as WorkingHours;
    if (!isWithinWorkingHours(workingHours)) {
      console.log('Outside working hours, sending out-of-hours message');
      
      // Log as skipped
      await supabase.from('ai_agent_logs').insert({
        organization_id: organizationId,
        agent_id: agentId,
        contact_id: contactId,
        thread_id: threadId,
        input_message: message,
        output_message: agent.out_of_hours_message || '',
        status: 'skipped_out_of_hours',
        response_time_ms: Date.now() - startTime,
      });

      // Send out of hours message
      if (agent.out_of_hours_message) {
        await dispatchWhatsAppSend({
          organizationId,
          threadId,
          message: agent.out_of_hours_message,
          isAgentMessage: true,
        } as any);
      }

      return new Response(
        JSON.stringify({ success: true, status: 'out_of_hours' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 3. Check message limit per conversation (per agent, per thread)
    const maxMessages = agent.max_messages_per_conversation || 200; // Default safe limit
    const { count: agentMessageCount } = await supabase
      .from('ai_agent_logs')
      .select('id', { count: 'exact', head: true })
      .eq('agent_id', agentId) // Filter by agent to avoid counting other agents' messages
      .eq('thread_id', threadId)
      .eq('status', 'success');

    if (agentMessageCount && agentMessageCount >= maxMessages) {
      console.log(`Max messages reached for agent ${agentId}: ${agentMessageCount}/${maxMessages}`);
      
      await releaseOnFailure?.('max_messages');
      await supabase.from('ai_agent_logs').insert({
        organization_id: organizationId,
        agent_id: agentId,
        contact_id: contactId,
        thread_id: threadId,
        input_message: message,
        output_message: '',
        status: 'skipped_max_messages',
        response_time_ms: Date.now() - startTime,
      });

      return new Response(
        JSON.stringify({ success: true, status: 'max_messages_reached' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 4. Collect CRM context
    const [contactResult, companyResult, opportunitiesResult, historyResult, memoriesResult] = await Promise.all([
      // Contact
      supabase
        .from('contacts')
        .select('id, full_name, first_name, last_name, email, phone, company_name, lifecycle_stage, source, company_id')
        .eq('id', contactId)
        .single(),
      
      // Company (if contact has one)
      supabase
        .from('contacts')
        .select('company:companies(id, name, domain, phone, address)')
        .eq('id', contactId)
        .single(),
      
      // Opportunities
      supabase
        .from('opportunities')
        .select('id, title, amount, status, pipeline_stage:pipeline_stages(name)')
        .eq('contact_id', contactId)
        .eq('organization_id', organizationId)
        .is('deleted_at', null)
        .limit(5),
      
      // Message history - OPTIMIZED LIMIT to avoid rate limits
      supabase
        .from('messages')
        .select('id, content, direction, media_type, media_urls, created_at, sender_type, sender_user_id, template_id')
        .eq('thread_id', threadId)
        .is('deleted_at', null)
        .neq('direction', 'internal')
        // Mensagem que o WhatsApp recusou (ex.: número bloqueado) nunca chegou ao cliente: fora do
        // histórico, senão o agente acha que já perguntou e segue a conversa sem o cliente ter visto.
        .or('whatsapp_status.is.null,whatsapp_status.neq.failed')
        .order('created_at', { ascending: false })
        .limit(HISTORY_LIMIT),
      
      // Contact memories - PERSISTENT MEMORY
      supabase
        .from('contact_memories')
        .select('*')
        .eq('contact_id', contactId)
        .single(),
    ]);

    const contact = contactResult.data;
    const company = companyResult.data?.company as any;
    const opportunities = (opportunitiesResult.data || []).map((opp: any) => ({
      ...opp,
      stage_name: opp.pipeline_stage?.name,
    }));
    // Reverse to get chronological order
    const messageHistory = (historyResult.data || []).reverse();
    const memories = memoriesResult.data;

    // 5. Find AI integration
    const { data: aiIntegrations } = await supabase
      .from('organization_integrations')
      .select('*, integration:admin_integrations!inner(*)')
      .eq('organization_id', organizationId)
      .eq('is_enabled', true)
      .in('integration.slug', ['claude-ai', 'openai-gpt']);

    // Check if agent has specific AI provider configured
    const agentProvider = agent.ai_provider as string | null;
    const agentModel = agent.ai_model as string | null;
    
    let integrationSlug: string;
    let configValues: Record<string, any>;
    // Preenchido quando a chave é de Provedores de IA: o uso entra no gasto e no limite mensal.
    let byokProvider: 'anthropic' | 'openai' | null = null;

    const agentFailure = async (error: string, status: number) => {
      console.error(error);
      await releaseOnFailure?.('agent_unavailable');
      await supabase.from('ai_agent_logs').insert({
        organization_id: organizationId,
        agent_id: agentId,
        contact_id: contactId,
        thread_id: threadId,
        input_message: message,
        output_message: '',
        status: 'error',
        error_message: error,
        response_time_ms: Date.now() - startTime,
      });
      return new Response(JSON.stringify({ error }), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    };

    {
      const credential = pickAgentAiCredential(
        agentProvider,
        await readSecretPayload(supabase as any, organizationId) as any,
        (aiIntegrations ?? []).map((i: any) => ({ slug: i.integration.slug, config_values: i.config_values })),
      );
      if (!credential) {
        return await agentFailure(
          agentProvider && agentProvider !== 'auto' ? `${agentProvider} integration not configured` : 'No AI integration configured',
          400,
        );
      }
      integrationSlug = credential.slug;
      if (credential.kind === 'byok') {
        const budget = Number(credential.entry.monthly_budget_usd ?? 0);
        if (budget > 0 && await byokBudgetExceeded(supabase as any, organizationId, credential.provider, budget)) {
          return await agentFailure('Monthly AI budget reached', 402);
        }
        byokProvider = credential.provider;
        configValues = {
          api_key: await decryptSecret(credential.entry.api_key_encrypted!),
          default_model: credential.entry.preferred_model || undefined,
        };
      } else {
        configValues = credential.config as Record<string, any>;
      }
      // Modelo escolhido no próprio agente vale sobre o padrão da chave.
      if (agentProvider && agentProvider !== 'auto' && agentModel) {
        configValues = { ...configValues, default_model: agentModel };
      }
    }
    // Agente salvo com modelo desligado roda no substituto em vez de falhar.
    configValues = { ...configValues, default_model: currentAiModel(configValues.default_model) };

    if (!configValues?.api_key) {
      console.error('API key not configured');
      return new Response(
        JSON.stringify({ error: 'API key not configured' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 6. PRODUCT DETECTION: Auto-detect product mentioned in message
    // Fetch all products for this organization
    const { data: orgProducts } = await supabase
      .from('products')
      .select('id, name, slug')
      .eq('organization_id', organizationId)
      .eq('is_active', true);

    // Function to detect product in message
    function detectProductInMessage(messageText: string, products: any[]): string | null {
      if (!products || products.length === 0) return null;
      const messageLower = messageText.toLowerCase();
      
      for (const product of products) {
        // Check product name
        if (product.name && messageLower.includes(product.name.toLowerCase())) {
          return product.id;
        }
        // Check product slug
        if (product.slug && messageLower.includes(product.slug.toLowerCase())) {
          return product.id;
        }
        // Check common variations (without hyphen, with space, etc)
        const variations = [
          product.slug?.replace(/-/g, ' '),
          product.slug?.replace(/-/g, ''),
          product.name?.replace(/-/g, ' '),
        ].filter(Boolean);
        
        for (const variation of variations) {
          if (variation && messageLower.includes(variation.toLowerCase())) {
            return product.id;
          }
        }
      }
      return null;
    }

    // Detect product in current message
    let detectedProductId = detectProductInMessage(message, orgProducts || []);

    // If not found in current message, check recent conversation history
    if (!detectedProductId && messageHistory.length > 0) {
      for (const msg of messageHistory.slice(-5).reverse()) {
        const detected = detectProductInMessage(msg.content || '', orgProducts || []);
        if (detected) {
          detectedProductId = detected;
          break;
        }
      }
    }

    const detectedProductName = detectedProductId 
      ? orgProducts?.find(p => p.id === detectedProductId)?.name 
      : null;
    console.log(`🎯 Product detection: ${detectedProductName || 'None (searching all knowledge)'}`);

    // 7. Search for relevant knowledge (RAG) - ONLY use INBOUND (user) messages for context
    // Assistant messages pollute semantic similarity and cause RAG to miss relevant chunks
    const recentUserMessages = messageHistory
      .filter(m => m.direction === 'inbound' && agentInputKind(m.media_type) !== 'attachment') // nome de arquivo não vai à busca
      .slice(-3) // Last 3 user messages only
      .map(m => m.content || '')
      .join(' ');

    // Prioritize current message; only add context if current message is short
    const searchContext = message.length < 50 && recentUserMessages 
      ? `${recentUserMessages} ${message}` 
      : message;
    // Sem o texto do cliente no log: só o tamanho do que foi usado na busca.
    console.log(`🔍 RAG search context (user messages only): ${searchContext.length} caracteres`);
    
    // Pass detected productId to RAG search for 2-step product-first + global fallback
    const retrievedKnowledge = await searchRelevantKnowledge(supabase, searchContext, organizationId, agentId, detectedProductId);
    console.log(`📊 RAG Results: ${retrievedKnowledge.length} chunks (product: ${detectedProductId ? 'specific' : 'all'})`);

    // Ferramenta "Conferir documentos": lê e guarda no cadastro os arquivos do cliente desde a última
    // resposta, e o agente sabe o que ainda falta para o caso. Desligada = como antes.
    const docSettings = !isTestMode && contactId && threadId && enabledTools.includes(READ_DOCUMENTS_TOOL)
      ? parseReadDocumentsSettings((agent.tool_settings as Record<string, unknown> | null)?.[READ_DOCUMENTS_TOOL]) : null;
    let docsRun: DocsAgentResult | null = null;
    let docsMissing: string[] | null = null;
    if (docSettings) {
      try {
        const docDeps = supabaseDocsAgentDeps(supabase, { organizationId, contactId: contactId!, threadId: threadId!, integrationSlug, supabaseUrl: Deno.env.get('SUPABASE_URL')! });
        if (!followUp) {
          const { data: docContact } = await supabase.from('contacts').select('full_name').eq('id', contactId).maybeSingle();
          docsRun = await processInboundDocuments(docDeps, {
            organizationId, contactId: contactId!, contactName: docContact?.full_name ?? null, settings: docSettings,
            target: readerTarget(integrationSlug, configValues.api_key, docSettings.model),
          });
        }
        if (docsRun?.files.length) docsMissing = docsRun.missing;
        else {
          const known = await docDeps.knownTypes();
          docsMissing = await missingForCase(docDeps, docSettings, (c) => known.find((t) => t.code === c)?.name ?? c);
        }
      } catch (e) {
        console.error('[ai-agent-respond] conferir documentos falhou', (e as Error).message);
      }
    }

    // 8. Build system prompt with RAG knowledge
    // As instruções das ferramentas de widget entram na parte fixa do prompt (vai para o cache).
    // Dados do Nammux só para o agente de atendimento; o comercial recebe '' e nem consulta.
    const processBlock = await nammuxContextForAgent(agent.agent_type, () =>
      nammuxSupportContext(supabase, organizationId, contactId, (flag) => featureFlagEnabled(supabase, flag, organizationId)));
    // Atendimento: se a mensagem do cliente está parada há mais de 1 h, o agente sabe disso
    // (e de quando foi) para reconhecer a demora e responder tudo o que ficou pendente.
    const pendingNote = agent.agent_type === 'support'
      ? pendingReplyNote(messageHistory as PendingMsg[], agent.working_hours?.timezone)
      : null;
    // Resposta ao lembrete do contrato: o link vai de novo pela ferramenta, não "está lá em cima".
    const contractReminderReply = !followUp && toolsWithName.includes(SEND_CONTRACT_TOOL) && repliesToContractReminder(
      messageHistory as Array<{ direction?: string | null; template_id?: string | null }>,
      contractReminderTemplateIds((agent.tool_settings as Record<string, unknown> | null)?.[SEND_CONTRACT_TOOL]),
    );
    const basePrompt = buildSystemPrompt(agent, contact, company, opportunities, enabledTools, memories, retrievedKnowledge) + processBlock
      + (pendingNote ? `\n## ESPERA DO CLIENTE\n${pendingNote}\n` : '')
      + (docsMissing ? `\n## DOCUMENTOS\n${documentsStatusNote(docsMissing)}\n` : '')
      + (contractReminderReply ? `\n## LEMBRETE DO CONTRATO\n${CONTRACT_REMINDER_REPLY_NOTE}\n` : '');
    const widgetPrompt = widgetToolsPrompt(widgetTools);
    const systemPrompt = !widgetPrompt ? basePrompt
      : basePrompt.includes('\n## CONTEXTO DO CONTATO') ? basePrompt.replace('\n## CONTEXTO DO CONTATO', `${widgetPrompt}\n## CONTEXTO DO CONTATO`)
      : basePrompt + widgetPrompt;

    // Build conversation messages for REAL memory - truncate long messages to save tokens
    // Áudio entra no histórico pelo que foi dito, e não como "[Áudio]".
    const audioIds = messageHistory.filter((m: any) => isAudioMessage(m.media_type)).map((m: any) => m.id);
    const { data: heardAudios } = audioIds.length
      ? await supabase.from('audio_transcriptions').select('message_id, transcript').in('message_id', audioIds)
      : { data: [] as Array<{ message_id: string; transcript: string | null }> };
    const heardById = new Map((heardAudios ?? []).map((a: any) => [a.message_id, a.transcript]));
    const storedMessages = messageHistory.map((msg: any) => {
      // Anexo do cliente entra como aviso, nunca pelo texto salvo: em documento ele é o nome do
      // arquivo, que costuma ter CPF e nome.
      if (msg.direction === 'inbound' && agentInputKind(msg.media_type) === 'attachment') {
        return { role: 'user', content: attachmentNote(msg.media_type, msg.content) };
      }
      const { content, source } = effectiveContent({ content: msg.content, mediaType: msg.media_type, transcript: heardById.get(msg.id) ?? null });
      return {
        role: msg.direction === 'inbound' ? 'user' : 'assistant',
        content: (source === 'none' ? (msg.content || '') : content).slice(0, 1000),
      };
    });
    // Widget que lê anexo (ex.: carteira de trabalho digital): o que ele leu entra junto do aviso
    // do anexo, nos últimos documentos do cliente. Se o anexo é a mensagem atual, ela também leva.
    const readers = followUp ? [] : widgetTools.filter((w) => w.readAttachment);
    if (readers.length && !isTestMode) {
      const lastInbound = messageHistory.map((m: any) => m.direction).lastIndexOf('inbound');
      const docs = messageHistory.map((m: any, i: number) => ({ m, i }))
        .filter(({ m }: any) => m.direction === 'inbound' && m.media_type === 'document').slice(-3);
      for (const { m, i } of docs) {
        const notes: string[] = [];
        for (const r of readers) {
          const note = await r.readAttachment!({ mediaType: m.media_type, content: m.content, mediaUrls: m.media_urls }, { supabase });
          if (note) notes.push(note);
        }
        if (!notes.length) continue;
        const before = storedMessages[i].content;
        storedMessages[i] = { ...storedMessages[i], content: `${before}\n${notes.join('\n')}` };
        if (i === lastInbound && message.trim().slice(0, 1000) === before.trim()) message = storedMessages[i].content;
      }
    }
    // A conferência dos documentos entra no lugar do aviso de anexo (o que entrou e o que falta).
    if (docsRun?.note) {
      const handled = new Set(docsRun.files.map((f) => f.messageId));
      const idx = messageHistory.map((m: any, i: number) => (handled.has(m.id) ? i : -1)).filter((i: number) => i >= 0);
      const lastIdx = idx[idx.length - 1];
      for (const i of idx) {
        storedMessages[i] = { ...storedMessages[i], content: i === lastIdx ? docsRun.note : '[O cliente enviou outro arquivo; a conferência está mais abaixo.]' };
      }
      const lastInbound = [...messageHistory].reverse().find((m: any) => m.direction === 'inbound');
      if (lastInbound && handled.has(lastInbound.id)) message = docsRun.note;
    }
    // Fora do teste, a mensagem atual pode ter se cruzado com a última resposta do agente.
    const placed = isTestMode && Array.isArray(testHistory)
      ? {
        history: withoutRepeatedLast(
          testHistory.slice(-HISTORY_LIMIT).map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: String(m.content ?? '').slice(0, 1000) })),
          message,
        ),
        crossed: false,
      }
      : followUp ? { history: storedMessages, crossed: false } : placeCurrentMessage(storedMessages, message);
    const conversationMessages = placed.history;
    if (placed.crossed) console.log('[ai-agent-respond] mensagem do cliente se cruzou com a última resposta');
    const promptMessage = placed.crossed ? `${CROSSED_REPLY_NOTE}\n\n${message}` : message;

    // Filter enabled tools
    // Na retomada o agente só escreve: nada de passar para a equipe, agendar ou salvar dados.
    const tools: any[] = followUp ? [] : [
      ...AVAILABLE_TOOLS.filter(t => enabledTools.includes(t.function.name))
        .map((t) => t.function.name === 'end_conversation' ? endConversationWithLoss(t, lossOptions) : t),
      ...widgetTools.map((w) => ({ type: 'function', function: { name: w.name, description: w.description, parameters: w.parameters } })),
    ];

    let aiResponse: string = '';
    let emptyDetail = '';
    let tokensUsed = 0;
    let promptTokens = 0;
    let completionTokens = 0;
    // Uso como a Anthropic devolve (sem o peso do cache), para saber quanto veio do cache.
    const claudeUsage = { input_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0, output_tokens: 0, api_calls: 0 };
    const addClaudeUsage = (usage: any) => {
      tokensUsed += billableInputTokens(usage) + (usage?.output_tokens || 0);
      promptTokens += billableInputTokens(usage);
      completionTokens += usage?.output_tokens || 0;
      addRawClaudeUsage(claudeUsage, usage);
    };
    const usageCostMeta = () => claudeUsage.api_calls ? { unit: 'tokens', quantity_source: 'provider', anthropic_usage: { ...claudeUsage } } : null;
    const logByokUsage = async () => {
      if (!byokProvider) return;
      await logAiUsage(supabase as any, {
        organization_id: organizationId,
        provider: byokProvider,
        model: modelUsed,
        source: 'customer_key',
        action: 'ai_agent_respond',
        integration_slug: integrationSlug,
        prompt_tokens: promptTokens,
        completion_tokens: completionTokens,
        total_tokens: tokensUsed,
        estimated_cost_usd: await estimateTextCostUsd(supabase as any, byokProvider, modelUsed, promptTokens, completionTokens),
        entity_type: 'message',
        entity_id: isTestMode ? null : threadId,
        cost_meta: usageCostMeta(),
      });
    };
    let modelUsed = '';
    const toolsExecuted: string[] = [];
    // Encerrou ou passou para a equipe com sucesso nesta resposta.
    let closedByTool = false;
    // Pergunta com botões (send_choices): não sai na hora; vai depois do texto da resposta.
    // Roda também no modo de teste, para o simulador mostrar a pergunta.
    let pendingInteractive = null as InteractivePayload | null;
    // Ferramenta de widget: a mensagem pronta dela sai depois do texto, e a nota vai para a equipe.
    const pendingWidget: Array<{ widgetKey: string; clientText: string | null; teamNote: string | null }> = [];
    // Imagem ou documento que a ferramenta de widget manda (ex.: material de apoio): sai depois dos textos.
    const pendingMedia: WidgetClientMedia[] = [];
    const isWidgetTool = (name: string) => widgetTools.some((w) => w.name === name);
    const takeWidgetTool = async (name: string, args: any): Promise<ToolResult> => {
      const tool = widgetTools.find((w) => w.name === name)!;
      if (followUp) return { success: false, message: 'Esta ferramenta não é usada na retomada.' };
      try {
        // No modo de teste vale a conversa do teste, e não a do banco.
        const settings = (agent.tool_settings as Record<string, unknown> | null)?.[tool.name];
        const out = await tool.run(args ?? {}, { supabase, organizationId, isTestMode: !!isTestMode, history: conversationMessages, settings, contactId: contactId ?? null });
        if (out.clientText || out.teamNote) pendingWidget.push({ widgetKey: tool.widgetKey, clientText: out.clientText ?? null, teamNote: out.teamNote ?? null });
        // Pergunta com botões da ferramenta: ocupa o lugar do send_choices desta resposta.
        if (out.clientInteractive) {
          const payload = normalizeInteractive(out.clientInteractive);
          if (!validateInteractive(payload).length) pendingInteractive = payload;
        }
        for (const m of out.clientMedia ?? []) if (m?.url && !pendingMedia.some((x) => x.url === m.url)) pendingMedia.push(m);
        return { success: true, message: out.modelMessage };
      } catch (e) {
        console.error(`[ai-agent-respond] ferramenta de widget ${name} falhou`, (e as Error).message);
        return { success: false, message: 'A ferramenta falhou. Siga a conversa sem ela.' };
      }
    };
    const takeChoices = (args: any): ToolResult => {
      if (followUp) return { success: false, message: 'Perguntas com opções não são usadas na retomada.' };
      if (pendingInteractive) return { success: false, message: 'Já existe uma pergunta com opções nesta resposta. Use só uma.' };
      const { payload, problems } = buildChoicesInteractive(args);
      if (!payload) return { success: false, message: `Pergunta com opções inválida: ${problems.join(' ')} Corrija e chame de novo.` };
      pendingInteractive = payload;
      return { success: true, message: 'Pergunta com opções será enviada depois do seu texto. Não repita a pergunta.' };
    };

    if (integrationSlug === 'claude-ai') {
      const model = configValues.default_model || 'claude-sonnet-5-5';
      // A passagem para humano leva um resumo longo: com 1024 a resposta era cortada e vinha vazia.
      const maxTokens = 4096;
      modelUsed = model;

      // Build messages with history
      const claudeMessages = [
        ...conversationMessages,
        { role: 'user', content: promptMessage }
      ];

      // A parte fixa do prompt vai para o cache: é a maior parte do custo de cada resposta.
      const [fixedPrompt, variablePrompt] = splitPromptForCache(systemPrompt);
      const claudeSystem = [
        { type: 'text', text: fixedPrompt, cache_control: { type: 'ephemeral' } },
        ...(variablePrompt ? [{ type: 'text', text: variablePrompt }] : []),
      ];
      const claudeText: string[] = [];
      const claudeBody: any = {
        model,
        max_tokens: maxTokens,
        system: claudeSystem,
        messages: claudeMessages,
        // Além do prompt fixo, a conversa também vai para o cache: nas voltas das ferramentas
        // a mesma conversa é reenviada e passa a ser lida do cache em vez de cobrada inteira.
        cache_control: CONVERSATION_CACHE,
      };

      // Add tools if enabled
      if (tools.length > 0) {
        claudeBody.tools = tools.map(t => ({
          name: t.function.name,
          description: t.function.description,
          input_schema: t.function.parameters,
        }));
      }

      let claudeResponse = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': configValues.api_key,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify(claudeBody),
      });

      if (!claudeResponse.ok) {
        const errorText = await claudeResponse.text();
        console.error('Claude API error:', claudeResponse.status, errorText);
        if (claudeResponse.status === 401 && byokProvider) await markByokInvalid(supabase as any, organizationId, byokProvider, 'invalid_key');
        
        // Retry on rate limit (429)
        if (claudeResponse.status === 429) {
          console.log('Rate limit hit, waiting 2 seconds and retrying...');
          await new Promise(resolve => setTimeout(resolve, 2000));
          
          claudeResponse = await fetch('https://api.anthropic.com/v1/messages', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-api-key': configValues.api_key,
              'anthropic-version': '2023-06-01',
            },
            body: JSON.stringify(claudeBody),
          });
          
          if (!claudeResponse.ok) {
            const retryErrorText = await claudeResponse.text();
            console.error('Claude API retry error:', claudeResponse.status, retryErrorText);
            throw new Error(`Claude API error after retry: ${claudeResponse.status}`);
          }
        } else {
          throw new Error(`Claude API error: ${claudeResponse.status}`);
        }
      }

      let claudeData = await claudeResponse.json();
      addClaudeUsage(claudeData.usage);

      // Handle tool calls with max iterations to prevent infinite loops
      const MAX_TOOL_ITERATIONS = 5;
      let toolIterations = 0;
      
      while (claudeData.stop_reason === 'tool_use' && toolIterations < MAX_TOOL_ITERATIONS) {
        const toolUseBlocks = (claudeData.content ?? []).filter((c: any) => c.type === 'tool_use');
        // A API às vezes devolve stop_reason=tool_use sem nenhum bloco de ferramenta. Continuar mandaria
        // uma mensagem de usuário vazia (erro 400) e a conversa iria para a equipe sem resposta: o texto
        // que veio é a resposta (ou, se vazio, o pedido de resposta final logo abaixo).
        if (toolUseBlocks.length === 0) {
          console.warn('[ai-agent-respond] tool_use sem ferramenta: usando o texto da resposta');
          break;
        }
        toolIterations++;
        console.log(`Claude tool iteration ${toolIterations}/${MAX_TOOL_ITERATIONS}`);
        
        claudeText.push(...claudeData.content.filter((c: any) => c.type === 'text').map((c: any) => c.text));
        const toolResults = [];

        for (const toolUse of toolUseBlocks) {
          console.log(`Claude wants to use tool: ${toolUse.name}`);
          toolsExecuted.push(toolUse.name);
          
          const result = toolUse.name === 'send_choices' ? takeChoices(toolUse.input) : isWidgetTool(toolUse.name) ? await takeWidgetTool(toolUse.name, toolUse.input) : isTestMode ? { success: true, message: 'Simulado no modo de teste' } : await executeTool(
            supabase,
            toolUse.name,
            toolUse.input,
            { contactId, organizationId, threadId, agentId, timezone: agent.working_hours?.timezone, lossOptions }
          );

          if (CLOSING_TOOLS.has(toolUse.name) && (result as { success?: boolean })?.success !== false) closedByTool = true;
          toolResults.push({
            type: 'tool_result',
            tool_use_id: toolUse.id,
            content: JSON.stringify(result),
          });
        }
        // Sem este aviso o modelo reescreve, depois da ferramenta, o que já tinha escrito.
        if (claudeData.content.some((c: any) => c.type === 'text' && c.text?.trim())) {
          toolResults.push({ type: 'text', text: AFTER_TOOL_HINT });
        }

        // Continue conversation with tool results
        claudeMessages.push({ role: 'assistant', content: claudeData.content });
        claudeMessages.push({ role: 'user', content: toolResults as any });

        claudeResponse = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': configValues.api_key,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model,
            max_tokens: maxTokens,
            system: claudeSystem,
            messages: claudeMessages,
            tools: claudeBody.tools,
            cache_control: CONVERSATION_CACHE,
          }),
        });

        if (!claudeResponse.ok) {
          const errorText = await claudeResponse.text();
          console.error('Claude API error (tool continuation):', claudeResponse.status, errorText);
          
          // Retry on rate limit for tool calls too
          if (claudeResponse.status === 429) {
            console.log('Rate limit hit on tool call, waiting 2 seconds...');
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            claudeResponse = await fetch('https://api.anthropic.com/v1/messages', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-api-key': configValues.api_key,
                'anthropic-version': '2023-06-01',
              },
              body: JSON.stringify({
                model,
                max_tokens: maxTokens,
                system: claudeSystem,
                messages: claudeMessages,
                tools: claudeBody.tools,
                cache_control: CONVERSATION_CACHE,
              }),
            });
            
            if (!claudeResponse.ok) {
              throw new Error(`Claude API error after retry: ${claudeResponse.status}`);
            }
          } else {
            throw new Error(`Claude API error: ${claudeResponse.status}`);
          }
        }

        claudeData = await claudeResponse.json();
        addClaudeUsage(claudeData.usage);
      }

      if (toolIterations >= MAX_TOOL_ITERATIONS) {
        console.warn(`Claude reached max tool iterations (${MAX_TOOL_ITERATIONS})`);
      }

      // Extract text response
      const textBlock = claudeData.content?.find((c: any) => c.type === 'text');
      aiResponse = textBlock?.text || '';
      emptyDetail = `stop_reason: ${claudeData.stop_reason}`;

      // If response is empty after tool execution, retry without tools to force a text response
      // Só pede de novo se nada foi escrito: com texto de antes da ferramenta, a resposta já está pronta.
      if (!aiResponse && toolsExecuted.length > 0 && !claudeText.some((t) => t.trim())) {
        console.log('Claude: Empty response after tool execution, requesting final response without tools...');
        console.log(`Claude debug - stop_reason: ${claudeData.stop_reason}, content_types: ${claudeData.content?.map((c: any) => c.type).join(', ')}`);
        
        // Add instruction to force natural response
        claudeMessages.push({ 
          role: 'user', 
          content: 'As ferramentas foram executadas com sucesso. Agora responda ao cliente de forma natural e amigável, sem usar mais ferramentas.' 
        });
        
        const retryResponse = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-key': configValues.api_key,
            'anthropic-version': '2023-06-01',
          },
          body: JSON.stringify({
            model,
            max_tokens: maxTokens,
            system: claudeSystem,
            messages: claudeMessages,
            // Explicitly NOT passing tools to force text response
          }),
        });

        if (retryResponse.ok) {
          const retryData = await retryResponse.json();
          addClaudeUsage(retryData.usage);
          const retryTextBlock = retryData.content?.find((c: any) => c.type === 'text');
          aiResponse = retryTextBlock?.text || '';
          console.log('Claude retry response received:', aiResponse ? 'success' : 'still empty');
        } else {
          console.error('Claude retry request failed:', retryResponse.status);
        }
      }

      aiResponse = agentReplyText(claudeText, aiResponse, closedByTool);
    } else if (integrationSlug === 'openai-gpt') {
      const model = configValues.default_model || 'gpt-4o-mini';
      modelUsed = model;

      // Modelos novos usam max_completion_tokens em vez de max_tokens
      // E precisam de mais tokens para reasoning + resposta
      const isNewModel = ['gpt-5', 'gpt-4.5', 'o1', 'o3'].some(prefix => model.startsWith(prefix));
      const maxTokens = 4096;

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${configValues.api_key}`,
      };

      // Build messages with history
      const openaiMessages = [
        { role: 'system', content: systemPrompt },
        ...conversationMessages,
        { role: 'user', content: promptMessage },
      ];

      const openaiBody: any = {
        model,
        messages: openaiMessages,
      };

      // Aplicar parâmetro de tokens correto baseado no modelo
      if (isNewModel) {
        openaiBody.max_completion_tokens = maxTokens;
      } else {
        openaiBody.max_tokens = maxTokens;
      }

      // Add tools if enabled
      if (tools.length > 0) {
        openaiBody.tools = tools;
        openaiBody.tool_choice = 'auto';
      }

      let openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers,
        body: JSON.stringify(openaiBody),
      });

      if (!openaiResponse.ok) {
        const errorText = await openaiResponse.text();
        console.error('OpenAI API error:', openaiResponse.status, errorText);
        if (openaiResponse.status === 401 && byokProvider) await markByokInvalid(supabase as any, organizationId, byokProvider, 'invalid_key');
        throw new Error(`OpenAI API error: ${openaiResponse.status}`);
      }

      let openaiData = await openaiResponse.json();
      tokensUsed = openaiData.usage?.total_tokens || 0;
      promptTokens += openaiData.usage?.prompt_tokens || 0;
      completionTokens += openaiData.usage?.completion_tokens || 0;

      let responseMessage = openaiData.choices?.[0]?.message;

      // Handle tool calls
      const openaiText: string[] = [];
      while (responseMessage?.tool_calls && responseMessage.tool_calls.length > 0) {
        if (responseMessage.content) openaiText.push(responseMessage.content);
        const toolResults = [];

        for (const toolCall of responseMessage.tool_calls) {
          console.log(`OpenAI wants to use tool: ${toolCall.function.name}`);
          toolsExecuted.push(toolCall.function.name);

          const result = toolCall.function.name === 'send_choices' ? takeChoices(JSON.parse(toolCall.function.arguments || '{}')) : isWidgetTool(toolCall.function.name) ? await takeWidgetTool(toolCall.function.name, JSON.parse(toolCall.function.arguments || '{}')) : isTestMode ? { success: true, message: 'Simulado no modo de teste' } : await executeTool(
            supabase,
            toolCall.function.name,
            JSON.parse(toolCall.function.arguments || '{}'),
            { contactId, organizationId, threadId, agentId, timezone: agent.working_hours?.timezone, lossOptions }
          );

          if (CLOSING_TOOLS.has(toolCall.function.name) && (result as { success?: boolean })?.success !== false) closedByTool = true;
          toolResults.push({
            tool_call_id: toolCall.id,
            role: 'tool',
            content: JSON.stringify(result),
          });
        }

        // Continue conversation with tool results
        openaiMessages.push(responseMessage);
        openaiMessages.push(...toolResults);
        if (responseMessage.content?.trim()) openaiMessages.push({ role: 'user', content: AFTER_TOOL_HINT });

        const retryBody: any = {
          model,
          messages: openaiMessages,
          tools: tools.length > 0 ? tools : undefined,
        };

        if (isNewModel) {
          retryBody.max_completion_tokens = maxTokens;
        } else {
          retryBody.max_tokens = maxTokens;
        }

        openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers,
          body: JSON.stringify(retryBody),
        });

        if (!openaiResponse.ok) {
          const errorText = await openaiResponse.text();
          console.error('OpenAI API error (tool continuation):', openaiResponse.status, errorText);
          throw new Error(`OpenAI API error: ${openaiResponse.status}`);
        }

        openaiData = await openaiResponse.json();
        tokensUsed += openaiData.usage?.total_tokens || 0;
        promptTokens += openaiData.usage?.prompt_tokens || 0;
        completionTokens += openaiData.usage?.completion_tokens || 0;
        responseMessage = openaiData.choices?.[0]?.message;
      }

      aiResponse = responseMessage?.content || '';
      emptyDetail = `finish_reason: ${openaiData.choices?.[0]?.finish_reason}`;
      aiResponse = agentReplyText(openaiText, aiResponse, closedByTool);

      // Log para debug de resposta vazia em modelos de raciocínio
      if (!aiResponse && responseMessage) {
        console.warn('Empty content from OpenAI. Model:', model, 'Response shape:', JSON.stringify(emptyResponseShape(responseMessage)));
      }

}

    // Apply formatting rules to sanitize response
    const formattingRules = agent.formatting_rules as { max_consecutive_newlines?: number; strip_empty_lines?: boolean } | null;
    if (aiResponse) {
      aiResponse = sanitizeAgentResponse(aiResponse, formattingRules);
    }

    // Graceful fallback if still no response - with detailed logging
    let fallbackUsed = false;
    let fallbackReason = '';
    
    // Só a pergunta com botões ou o cálculo, sem texto, já é uma resposta completa.
    if (!aiResponse && !pendingInteractive && !pendingWidget.some((w) => w.clientText) && !pendingMedia.length) {
      fallbackUsed = true;
      fallbackReason = toolsExecuted.length > 0 
        ? `empty_response_after_tools:${toolsExecuted.join(',')}` 
        : 'empty_response_no_tools';
      
      console.warn(`Using fallback response - reason: ${fallbackReason}, provider: ${integrationSlug}, model: ${modelUsed}`);
      console.warn(`Empty AI response detail - ${emptyDetail}`);
      // Só no agente de atendimento: o modelo terminou normalmente sem escrever nada e sem usar
      // ferramenta, isto é, escolheu não responder (ex.: "ok" depois da despedida). Não é falha:
      // não envia nada e não passa a conversa. O agente de vendas continua como estava.
      const choseSilence = agent.agent_type === 'support' && toolsExecuted.length === 0 && /end_turn|: stop$/.test(emptyDetail);
      if (choseSilence) {
        await logByokUsage();
        return new Response(JSON.stringify({ success: true, status: 'agent_chose_silence', ...(isTestMode ? { bubbles: [], toolsExecuted } : {}) }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
      // Pedir para repetir não resolve: a conversa passa para uma pessoa.
      if (isTestMode) {
        aiResponse = `[Teste] A IA não devolveu texto (${emptyDetail}). Em produção, a conversa passaria para a equipe.`;
      } else {
        await releaseOnFailure?.('empty_response');
        aiResponse = handoffAckText(agent.handoff_ack_message) ?? '';
      }
    }

    const responseTime = Date.now() - startTime;
    // Retomada de conversa que o agente já encerrou: não envia nada.
    if (followUp && isFollowUpSkip(aiResponse)) {
      await logByokUsage();
      return new Response(JSON.stringify({ success: true, status: 'followup_skipped' }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
    const splitMessages = (agent.formatting_rules as { split_messages?: boolean } | null)?.split_messages === true;
    // Texto que só ecoa o encerramento ("Conversa encerrada.") nunca vai para o cliente.
    // Parágrafo só com símbolo solto ("∅") ou caractere invisível também não vai.
    const cleanResponse = aiResponse ? dropJunkParagraphs(toWhatsAppText(stripCloseEcho(aiResponse))) : aiResponse;
    // Retomada com o botão "Não tenho interesse" (ai_agents.followup_optout_attempt): o texto
    // inteiro vira uma única mensagem com o botão. Só na Meta Cloud, que tem botões de verdade;
    // nos outros provedores o botão viraria "Responda com 1" e a retomada segue como texto.
    const optOutPayload = followUp && cleanResponse && !isTestMode
      && shouldOfferFollowUpOptOut(followUp.attempt, followUp.total, agent.followup_optout_attempt)
      && await threadUsesMetaButtons(supabase, threadId)
      ? followUpOptOutInteractive(cleanResponse)
      : null;
    const followUpOptOut = optOutPayload && validateInteractive(optOutPayload).length === 0 ? optOutPayload : null;
    // Depois de passar para a equipe ou encerrar, o agente não faz mais perguntas.
    const interactive: InteractivePayload | null = followUpOptOut ??
      (pendingInteractive && !toolsExecuted.includes('transfer_to_human') && !toolsExecuted.includes('end_conversation')
        ? pendingInteractive
        : null);
    // A pergunta vai com os botões: uma mensagem de texto igual a ela sairia duplicada.
    const bubbles = followUpOptOut ? [] : withoutQuestionEcho(
      (splitMessages ? splitIntoBubbles(cleanResponse) : (cleanResponse ? [cleanResponse] : []))
        .map((b) => stripCloseEcho(b)).filter((b) => hasVisibleText(b)),
      interactive?.body,
    );
    const interactiveText = interactive ? interactiveFallbackText(interactive) : '';
    // Depois de encerrar, a mensagem da ferramenta de widget não vai. Na passagem para a equipe, vai: ajuda quem assume.
    const widgetTexts = toolsExecuted.includes('end_conversation') ? [] : pendingWidget.map((w) => w.clientText).filter((t): t is string => !!t);
    const widgetMedia = toolsExecuted.includes('end_conversation') ? [] : pendingMedia;

    // 7. Check if this is test mode - don't send to WhatsApp, just return response
    if (isTestMode) {
      await logByokUsage();
      console.log(`AI Agent TEST MODE response - ${responseTime}ms, ${tokensUsed} tokens, tools: ${toolsExecuted.join(', ') || 'none'}`);

      return new Response(
        JSON.stringify({
          success: true,
          response: cleanResponse,
          // O simulador não tem botões: mostra a pergunta como texto numerado.
          // O simulador não envia arquivo: mostra qual iria.
          bubbles: [...bubbles, ...widgetTexts, ...widgetMedia.map(mediaPlaceholder), ...(interactive ? [interactiveText] : [])],
          interactive,
          responseTime,
          tokensUsed,
          usage: claudeUsage.api_calls ? claudeUsage : undefined,
          toolsExecuted,
          isTestMode: true,
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 8. Send response via WhatsApp (production mode)
    // A pergunta com botões vai por último, depois do texto, e para junto se o cliente escrever.
    const outgoing: Array<{ message: string; interactive?: InteractivePayload; media?: WidgetClientMedia }> = [
      ...bubbles.map((b) => ({ message: b })),
      ...widgetTexts.map((t) => ({ message: t })),
      ...widgetMedia.map((m) => ({ message: (m.caption ?? '').trim(), media: m })),
      ...(interactive ? [{ message: '', interactive }] : []),
    ];
    let interactiveSent = false;
    let widgetSent = false;
    for (const [index, item] of outgoing.entries()) {
      // Pausa curta entre as mensagens, para chegarem em ordem e como quem está digitando.
      if (index > 0) await new Promise((resolve) => setTimeout(resolve, 1500));
      // O cliente escreveu enquanto esta resposta era montada: para aqui. A chamada da
      // mensagem nova responde, já lendo tudo, e não saem duas respostas parecidas.
      // Na passagem para a equipe, termina de enviar: depois dela o agente não responde mais.
      // Outra chamada já passou a conversa para a equipe: depois da passagem o agente não fala mais.
      if (!toolsExecuted.includes('transfer_to_human')) {
        const { data: owner } = await supabase.from('message_threads')
          .select('ai_agent_id, ai_agent_released_at, assigned_user_id').eq('id', threadId).maybeSingle();
        // Foi para a equipe ou passou para outro agente (ex.: contrato assinado → atendimento): para aqui.
        if (stopSending(owner, agent)) {
          console.log(`[ai-agent-respond] conversa já foi para a equipe ou para outro agente; parou em ${index}/${outgoing.length}`);
          break;
        }
      }
      if (!followUp && !toolsExecuted.includes('transfer_to_human')) {
        // Mais nova que a mensagem que esta chamada respondeu: a que chegou logo depois do início, mas
        // antes da marcação, já foi lida e marcada por esta chamada (a outra para em reply_already_claimed).
        const { count: newerInbound } = await supabase.from('messages')
          .select('id', { count: 'exact', head: true })
          .eq('thread_id', threadId).eq('direction', 'inbound').is('deleted_at', null)
          .gt('created_at', newerThan(answeredInboundAt, startTime));
        if ((newerInbound ?? 0) > 0) {
          console.log(`[ai-agent-respond] cliente escreveu durante a resposta; parou em ${index}/${outgoing.length}`);
          break;
        }
      }
      const { error: sendError } = await dispatchWhatsAppSend({
        organizationId,
        contactId,
        threadId,
        message: item.message,
        ...(item.interactive ? { interactive: item.interactive } : {}),
        ...(item.media ? { mediaUrl: item.media.url, mediaType: item.media.type } : {}),
        isAgentMessage: true,
        agentId: agent.id,
        senderName: agent.name,
      });
      if (sendError) {
        console.error('Error sending WhatsApp message:', sendError);
        throw new Error('Failed to send WhatsApp message');
      }
      if (item.interactive) interactiveSent = true;
      if (!item.media && item.message && widgetTexts.includes(item.message)) widgetSent = true;
    }

    // A nota da ferramenta de widget (ex.: resumo do cálculo) fica para a equipe, depois que a mensagem saiu.
    // A marca agent_widget_result diz que o cliente já recebeu o resultado: se ele sumir depois
    // das retomadas, a rotina agent-followups passa a conversa para a equipe.
    for (const w of widgetSent ? pendingWidget.filter((x) => !!x.teamNote) : []) {
      const { error: noteInsertError } = await supabase.from('messages').insert({
        organization_id: organizationId, thread_id: threadId, content: w.teamNote, direction: 'internal',
        is_internal_note: true, sender_type: 'system', sender_agent_id: agent.id, sender_name: agent.name,
        sent_at: new Date().toISOString(), metadata: { agent_widget_result: w.widgetKey },
      });
      if (noteInsertError) console.warn('[ai-agent-respond] não gravou a nota da ferramenta de widget', noteInsertError.message);
    }

    // Enviar para uma conversa resolvida a reabre. Se o agente encerrou nesta resposta,
    // fecha de novo depois da despedida, a menos que o cliente já tenha escrito depois disso.
    if (toolsExecuted.includes('end_conversation') && bubbles.length > 0) {
      const { data: closedThread } = await supabase.from('message_threads')
        .select('ai_agent_closed_at').eq('id', threadId).maybeSingle();
      const closedAt = closedThread?.ai_agent_closed_at as string | null | undefined;
      if (closedAt) {
        const { count: newerInbound } = await supabase.from('messages')
          .select('id', { count: 'exact', head: true })
          .eq('thread_id', threadId).eq('direction', 'inbound').gt('created_at', closedAt);
        if (!newerInbound) {
          const { error: closeError } = await supabase.from('message_threads')
            .update({ status: 'resolved', resolved_at: new Date().toISOString() })
            .eq('id', threadId).not('ai_agent_id', 'is', null).is('ai_agent_released_at', null).is('assigned_user_id', null);
          if (closeError) console.warn('[ai-agent-respond] não fechou de novo após a despedida', closeError.message);
        }
      }
    }

    // Funil pelo agente, por regra (sem o modelo): a lead respondeu, ou o agente passou para a
    // equipe sem registrar a conclusão. Só avança; nunca derruba a resposta.
    if (!followUp && toolsWithName.includes(CLASSIFY_LEAD_TOOL)) {
      try {
        await applyFunnelRule('reply', funnelCtx);
        if (toolsExecuted.includes('transfer_to_human') && !toolsExecuted.includes(CLASSIFY_LEAD_TOOL)) {
          await applyFunnelRule('handoff', funnelCtx);
        }
      } catch (e) {
        console.warn(`[${CLASSIFY_LEAD_TOOL}] regra do funil falhou`, (e as Error).message);
      }
    }

    // A nota da passagem é gravada quando a ferramenta roda, antes das últimas mensagens.
    // Leva a nota para depois delas, para a equipe ler a conversa na ordem.
    if (toolsExecuted.includes('transfer_to_human') && bubbles.length > 0) {
      const { error: noteError } = await supabase.from('messages')
        .update({ sent_at: new Date().toISOString() })
        .eq('thread_id', threadId).eq('is_internal_note', true).eq('sender_agent_id', agent.id)
        .gte('created_at', new Date(startTime).toISOString());
      if (noteError) console.warn('[ai-agent-respond] não moveu a nota da passagem', noteError.message);
    }

    // Chegou o último documento pedido nesta resposta: a conversa volta para a equipe, com a nota configurada.
    if (docSettings && docsRun?.files.some((f) => f.stored) && docsMissing?.length === 0
      && bubbles.length > 0 && !toolsExecuted.includes('transfer_to_human')) {
      const { error: doneError } = await supabase.rpc('fn_agent_release_thread', {
        _thread: threadId, _reason: 'documents_complete', _summary: docSettings.complete_summary ?? DEFAULT_COMPLETE_SUMMARY,
      });
      if (doneError) console.warn('[ai-agent-respond] não passou a conversa com os documentos completos', doneError.message);
    }

    // 9. Log successful interaction (with fallback info if applicable)
    await supabase.from('ai_agent_logs').insert({
      organization_id: organizationId,
      agent_id: agentId,
      contact_id: contactId,
      thread_id: threadId,
      input_message: message,
      output_message: interactiveSent ? [aiResponse, interactiveText].filter(Boolean).join('\n\n') : aiResponse,
      context_used: {
        contact: contact ? { name: contact.full_name, stage: contact.lifecycle_stage } : null,
        company: company ? { name: company.name } : null,
        opportunities_count: opportunities.length,
        history_count: messageHistory.length,
        tools_executed: toolsExecuted,
        fallback_used: fallbackUsed,
        fallback_reason: fallbackReason || null,
        provider: integrationSlug,
      },
      response_time_ms: responseTime,
      tokens_used: tokensUsed,
      model_used: modelUsed,
      status: fallbackUsed ? 'fallback' : 'success',
      error_message: fallbackReason || null,
    });

    // 10. Log to ai_usage_logs for billing/analytics
    // Agente de atendimento sem chave própria: registra provedor, tokens e custo estimado,
    // como o caminho de chave própria já faz. Os demais agentes seguem como estavam.
    const managedProvider = providerForIntegration(integrationSlug);
    if (byokProvider) await logByokUsage();
    else if (agent.agent_type === 'support' && managedProvider) await logAiUsage(supabase as any, {
      organization_id: organizationId,
      provider: managedProvider,
      model: modelUsed,
      source: 'managed',
      action: 'ai_agent_respond',
      integration_slug: integrationSlug,
      prompt_tokens: promptTokens,
      completion_tokens: completionTokens,
      total_tokens: tokensUsed,
      estimated_cost_usd: await estimateTextCostUsd(supabase as any, managedProvider, modelUsed, promptTokens, completionTokens),
      entity_type: 'message',
      entity_id: threadId,
      cost_meta: usageCostMeta(),
    });
    else await supabase.from('ai_usage_logs').insert({
      organization_id: organizationId,
      integration_slug: integrationSlug,
      model_used: modelUsed,
      action: 'ai_agent_respond',
      total_tokens: tokensUsed,
      entity_type: 'message',
      entity_id: threadId,
    });

    console.log(`AI Agent response sent - ${responseTime}ms, ${tokensUsed} tokens, tools: ${toolsExecuted.join(', ') || 'none'}`);

    return new Response(
      JSON.stringify({ 
        success: true, 
        response: aiResponse,
        responseTime,
        tokensUsed,
        toolsExecuted,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('AI Agent error:', error);
    await releaseOnFailure?.('agent_error');
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

/** A conversa sai por um número da Meta Cloud (botões nativos)? Na dúvida, não. */
// deno-lint-ignore no-explicit-any
async function threadUsesMetaButtons(supabase: any, threadId: string | undefined): Promise<boolean> {
  if (!threadId) return false;
  const { data, error } = await supabase.from('message_threads')
    .select('communication_endpoints:primary_endpoint_id(provider)')
    .eq('id', threadId).maybeSingle();
  if (error) {
    console.warn('[ai-agent-respond] não leu o provedor da conversa', error.message);
    return false;
  }
  return (data?.communication_endpoints as { provider?: string } | null)?.provider === 'meta_cloud_api';
}

/** O número da conversa está com o envio bloqueado pela Meta (config_values.send_block)? Na dúvida, não. */
// deno-lint-ignore no-explicit-any
async function threadSendBlocked(supabase: any, threadId: string | undefined): Promise<boolean> {
  if (!threadId) return false;
  const { data, error } = await supabase.from('message_threads')
    .select('communication_endpoints:primary_endpoint_id(organization_integrations:organization_integration_id(config_values))')
    .eq('id', threadId).maybeSingle();
  if (error) {
    console.warn('[ai-agent-respond] não leu o bloqueio do número', error.message);
    return false;
  }
  const cv = (data?.communication_endpoints as { organization_integrations?: { config_values?: Record<string, unknown> } } | null)
    ?.organization_integrations?.config_values;
  return !!cv?.send_block;
}
