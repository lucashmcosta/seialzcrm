import type { ComponentType } from 'react';
import type { Icon as PhosphorIcon } from '@phosphor-icons/react';

/** Telas que publicam contexto e guardam pins próprios. Widgets em si são globais. */
export type WidgetScreen = 'commercial' | 'inbox' | 'opportunities' | 'contacts';

/** Contexto opcional entregue ao widget. Sem contexto (ex.: aberto pelo catálogo) = null. */
export type WidgetContext =
  | { screen: 'commercial'; organizationId: string; threadId: string | null; contactId: string | null }
  | { screen: 'inbox'; organizationId: string; threadId: string | null; contactId: string | null }
  | { screen: 'opportunities'; organizationId: string; opportunityId: string | null }
  | { screen: 'contacts'; organizationId: string; contactId: string | null };

export interface WidgetDefinition {
  key: string;
  name: string;
  description: string;
  icon: PhosphorIcon;
  /** none = independente (qualquer tela); contact/thread/opportunity = usa o contexto atual ou mostra estado vazio. */
  contextMode?: 'none' | 'contact' | 'thread' | 'opportunity';
  Component: ComponentType<{ context: WidgetContext }>;
  /** Prévia estática para a galeria /widgets. Nunca monta o widget funcional. */
  Preview?: ComponentType;
  /** Página de configuração do widget em /settings/widgets/:key (carregada sob demanda). Cada página faz o próprio controle de acesso. */
  settings?: () => Promise<{ default: ComponentType<{ organizationId: string }> }>;
  /** Ferramentas que o widget dá ao agente de IA (o servidor só as usa com o widget ligado na org). */
  agentTools?: WidgetAgentToolInfo[];
  /**
   * Valores de notifications.type que o widget grava. A central usa só para mostrar o ícone do widget e agrupar em
   * "Widgets e integrações"; o interruptor de cada aviso vem do catálogo notification_types (module_key = widget:<key>),
   * registrado na migration do widget. Ver docs/modules/widgets/README.md, seção Notificações.
   */
  notificationTypes?: string[];
}

export interface WidgetAgentToolInfo {
  /** Nome da ferramenta no servidor (_shared/widgets/agent-tools.ts). */
  id: string;
  name: string;
  description: string;
  /** Gatilho sugerido no assistente do agente. */
  trigger: string;
}
