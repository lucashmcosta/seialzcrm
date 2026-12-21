import { supabase } from '@/integrations/supabase/client';
import { lossErrorMessage } from '@/lib/lossReasons';
import { uiText } from '@/lib/ui-locale';

export type ClosePolicyMode = 'off' | 'monitor' | 'enforce';

export interface OpportunityCloseItem {
  code: string;
  label: string;
  status: 'passed' | 'warning' | 'missing';
  action?: 'edit_contact' | 'edit_opportunity' | 'edit_documents' | 'classify' | 'decide_correction';
  document_type_id?: string; // 1º tipo (compat); veja document_type_ids p/ grupos
  document_type_ids?: string[]; // alternativas do grupo (anyOf); single = 1 elemento
  owner_type?: 'contact' | 'opportunity';
  fallback?: boolean;
}

export interface OpportunityCloseEvaluation {
  organization_id: string;
  opportunity_id: string;
  contact_id: string | null;
  mode: ClosePolicyMode;
  policy_version: number;
  items: OpportunityCloseItem[];
  missing_codes: string[];
  missing_count: number;
  fallback_used: boolean;
  can_close: boolean;
  override_allowed?: boolean;
  ok?: boolean;
  error?: string;
}

export async function evaluateOpportunityClose(organizationId: string, opportunityId: string) {
  const { data, error } = await supabase.rpc('evaluate_opportunity_close_v1', {
    _organization_id: organizationId,
    _opportunity_id: opportunityId,
  });
  if (error) throw error;
  return data as unknown as OpportunityCloseEvaluation;
}

export async function transitionOpportunityStage(input: {
  organizationId: string;
  opportunityId: string;
  targetStageId: string;
  closeDate: string;
  override?: boolean;
  overrideReason?: string;
  source: string;
}) {
  const { data, error } = await supabase.rpc('transition_opportunity_stage_v1', {
    _organization_id: input.organizationId,
    _opportunity_id: input.opportunityId,
    _target_stage_id: input.targetStageId,
    _close_date: input.closeDate,
    _override: input.override ?? false,
    _override_reason: input.overrideReason ?? '',
    _source: input.source,
  });
  if (error) throw error;
  return data as unknown as OpportunityCloseEvaluation & { ok: boolean; status?: string };
}

/**
 * Erro do banco ao criar ou alterar a oportunidade, em texto para a pessoa; null = usar a mensagem genérica.
 * `acao` só muda o texto da recusa por permissão (RLS).
 */
export function mensagemErroStatus(error: unknown, acao: 'criar' | 'alterar' = 'alterar'): string | null {
  const msg = (error as { message?: string } | null)?.message ?? '';
  // Recusa da RLS de oportunidades: o perfil não tem a permissão. Antes caía na mensagem dos motivos de perda.
  if (msg.includes('row-level security')) {
    return acao === 'criar'
      ? uiText('Você não tem permissão para criar oportunidades. Fale com o administrador.')
      : uiText('Você não tem permissão para alterar esta oportunidade. Fale com o administrador.');
  }
  if (msg.includes('reopen_forbidden')) {
    return 'Só quem tem a permissão "Reabrir oportunidade ganha ou perdida" pode tirar uma venda de Ganho ou Perdido. Fale com o administrador.';
  }
  // regras de perda (motivo obrigatório, detalhe, descrição…): mostra a mensagem real em vez da genérica
  return lossErrorMessage(error);
}
