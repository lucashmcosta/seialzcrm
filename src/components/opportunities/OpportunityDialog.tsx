import { CommercialOriginSelection } from '@/components/commercial/CommercialOriginSelection';
import { commercialRpc, emptyCommercialSelection } from '@/lib/commercialOrigins';
import { useState, useEffect } from 'react';
import { useOrganization } from '@/hooks/useOrganization';
import { useTranslation } from '@/lib/i18n';
import { supabase } from '@/integrations/supabase/client';
import { mensagemErroStatus } from '@/lib/opportunityClose';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SpinnerGap } from '@phosphor-icons/react';
import { toast } from 'sonner';
import { OwnerSelector } from '@/components/common/OwnerSelector';

interface Contact {
  id: string;
  full_name: string;
}

interface PipelineStage {
  id: string;
  name: string;
  type?: string;
}

interface Opportunity {
  id?: string;
  title: string;
  amount: number;
  currency: string;
  contact_id: string | null;
  pipeline_stage_id: string;
  close_date: string | null;
}

interface OpportunityDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  opportunity?: Opportunity | null;
  stages: PipelineStage[];
  onSuccess: () => void;
  titleOnly?: boolean;
}

export function OpportunityDialog({ open, onOpenChange, opportunity, stages, onSuccess, titleOnly = false }: OpportunityDialogProps) {
  const [commercialSelection,setCommercialSelection]=useState(emptyCommercialSelection);
  const { organization, locale, userProfile } = useOrganization();
  const { t } = useTranslation(locale as any);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [companies, setCompanies] = useState<Array<{ id: string; name: string }>>([]);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState<Opportunity & { company_id?: string | null; owner_user_id?: string | null }>({
    title: '',
    amount: 0,
    currency: organization?.default_currency || 'BRL',
    contact_id: null,
    company_id: null,
    pipeline_stage_id: stages[0]?.id || '',
    close_date: null,
    owner_user_id: userProfile?.id || null,
  });

  useEffect(() => {
    if (opportunity) {
      setFormData({ ...opportunity, owner_user_id: (opportunity as any).owner_user_id || null });
    } else {
      setFormData({
        title: '',
        amount: 0,
        currency: organization?.default_currency || 'BRL',
        contact_id: null,
        pipeline_stage_id: stages[0]?.id || '',
        close_date: null,
        owner_user_id: userProfile?.id || null,
      });
    }
  }, [opportunity, organization, stages]);

  useEffect(() => {
    if (open && organization?.id) {
      fetchContacts();
      if (organization.enable_companies_module) {
        fetchCompanies();
      }
    }
  }, [open, organization?.id, organization?.enable_companies_module, opportunity?.contact_id]);

  const fetchContacts = async () => {
    if (!organization?.id) return;

    const { data } = await supabase
      .from('contacts')
      .select('id, full_name')
      .eq('organization_id', organization.id)
      .is('deleted_at', null)
      .order('full_name');

    if (data) {
      // Contact-detail creation can preselect a contact outside the first server page.
      const selectedId = opportunity?.contact_id;
      if (selectedId && !data.some((contact) => contact.id === selectedId)) {
        const { data: selected } = await supabase.from('contacts')
          .select('id, full_name').eq('organization_id', organization.id)
          .eq('id', selectedId).is('deleted_at', null).maybeSingle();
        setContacts(selected ? [selected, ...data] : data);
      } else {
        setContacts(data);
      }
    }
  };

  const fetchCompanies = async () => {
    if (!organization?.id) return;

    const { data } = await supabase
      .from('companies')
      .select('id, name')
      .eq('organization_id', organization.id)
      .is('deleted_at', null)
      .order('name');

    if (data) {
      setCompanies(data);
    }
  };

  const selectedStage = stages.find((s) => s.id === formData.pipeline_stage_id);
  const closeDateRequired = selectedStage?.type === 'won' || selectedStage?.type === 'lost';

  useEffect(()=>setCommercialSelection(emptyCommercialSelection),[open,formData.contact_id,organization?.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!organization?.id || !userProfile?.id) return;

    if (!titleOnly && closeDateRequired && !formData.close_date) {
      toast.error('Informe a data de fechamento para etapas de ganho ou perda');
      return;
    }

    setSubmitting(true);
    try {
      if (opportunity?.id) {
        // Update existing opportunity
        const updatePayload = titleOnly
          ? { title: formData.title, updated_by: userProfile?.id || null }
          : {
              title: formData.title,
              amount: formData.amount,
              currency: formData.currency,
              contact_id: formData.contact_id,
              company_id: formData.company_id,
              pipeline_stage_id: formData.pipeline_stage_id,
              close_date: formData.close_date,
              owner_user_id: formData.owner_user_id,
              updated_by: userProfile?.id || null,
            };
        const { error } = await supabase
          .from('opportunities')
          .update(updatePayload as any)
          .eq('id', opportunity.id);

        if (error) throw error;
        toast.success(t('opportunities.updated'));
      } else {
        // Create new opportunity
        const { data: createdOpportunity, error } = await supabase
          .from('opportunities')
          .insert({
            organization_id: organization.id,
            owner_user_id: formData.owner_user_id || userProfile.id,
            title: formData.title,
            amount: formData.amount,
            currency: formData.currency,
            contact_id: formData.contact_id,
            company_id: formData.company_id,
            pipeline_stage_id: formData.pipeline_stage_id,
            close_date: formData.close_date,
            status: 'open',
            created_by: userProfile.id,
          } as any).select('id').single();

        if (error) throw error;
        if(createdOpportunity && (commercialSelection.origin || commercialSelection.event)) {
          try {
            await commercialRpc('commercial_correct',{p_org:organization.id,p_type:'opportunity',p_id:createdOpportunity.id,
              p_origin:commercialSelection.origin||null,p_campaign:commercialSelection.campaign||null,p_event:commercialSelection.event||null,
              p_reason:'Origem informada na criação da oportunidade'});
          } catch {
            // Creation succeeded. Do not offer a retry that would create a duplicate opportunity.
            toast.warning('Oportunidade criada. A origem comercial não foi salva; ajuste no detalhe da oportunidade.');
          }
        }
        toast.success(t('opportunities.created'));
      }

      onSuccess();
      onOpenChange(false);
    } catch (error) {
      console.error('Error saving opportunity:', error);
      toast.error(mensagemErroStatus(error, opportunity?.id ? 'alterar' : 'criar') ?? t('common.error'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[90dvh] flex flex-col overflow-hidden">
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <DialogHeader className="shrink-0">
            <DialogTitle>
              {opportunity?.id ? t('opportunities.editOpportunity') : t('opportunities.newOpportunity')}
            </DialogTitle>
            <DialogDescription>
              {opportunity?.id ? 'Edite os detalhes da oportunidade' : 'Crie uma nova oportunidade no pipeline'}
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto scrollbar-hide -mx-1 px-1">
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">{t('opportunities.title')}</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
                placeholder="Ex: Venda de software"
              />
            </div>
            {!titleOnly && (
              <>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="amount">{t('opportunities.amount')}</Label>
                    <Input
                      id="amount"
                      type="number"
                      step="0.01"
                      min="0"
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="currency">{t('opportunities.currency')}</Label>
                    <Select
                      value={formData.currency}
                      onValueChange={(value) => setFormData({ ...formData, currency: value })}
                    >
                      <SelectTrigger id="currency">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="BRL">BRL</SelectItem>
                        <SelectItem value="USD">USD</SelectItem>
                        <SelectItem value="EUR">EUR</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="stage">{t('opportunities.stage')}</Label>
                  <Select
                    value={formData.pipeline_stage_id}
                    onValueChange={(value) => setFormData({ ...formData, pipeline_stage_id: value })}
                  >
                    <SelectTrigger id="stage">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {stages.filter((stage) => stage.type === 'custom' || stage.id === opportunity?.pipeline_stage_id).map((stage) => (
                        <SelectItem key={stage.id} value={stage.id}>
                          {stage.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">Use “Marcar como ganho/perdido” para etapas de fechamento.</p>
                </div>
                {organization?.enable_companies_module && (
                  <div className="space-y-2">
                    <Label htmlFor="company">{t('opportunities.company')}</Label>
                    <Select
                      value={formData.company_id || 'none'}
                      onValueChange={(value) => setFormData({ ...formData, company_id: value === 'none' ? null : value })}
                    >
                      <SelectTrigger id="company">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Sem empresa</SelectItem>
                        {companies.map((company) => (
                          <SelectItem key={company.id} value={company.id}>
                            {company.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="contact">{t('opportunities.contact')}</Label>
                  <Select
                    value={formData.contact_id || 'none'}
                    onValueChange={(value) => setFormData({ ...formData, contact_id: value === 'none' ? null : value })}
                  >
                    <SelectTrigger id="contact">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Sem contato</SelectItem>
                      {contacts.map((contact) => (
                        <SelectItem key={contact.id} value={contact.id}>
                          {contact.full_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>{t('opportunities.owner') || 'Responsável'}</Label>
                  <OwnerSelector
                    value={formData.owner_user_id || null}
                    onChange={(userId) => setFormData({ ...formData, owner_user_id: userId })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="close_date">
                    {t('opportunities.closeDate')}
                    {closeDateRequired && <span className="text-destructive ml-1">*</span>}
                  </Label>
                  <Input
                    id="close_date"
                    type="date"
                    value={formData.close_date || ''}
                    onChange={(e) => setFormData({ ...formData, close_date: e.target.value || null })}
                    required={closeDateRequired}
                  />
                </div>
              </>
            )}
          </div>
          {!opportunity?.id && <CommercialOriginSelection contactId={formData.contact_id} value={commercialSelection} onChange={setCommercialSelection} />}
          </div>
          <DialogFooter className="shrink-0 pt-4">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting && <SpinnerGap className="mr-2 h-4 w-4 animate-spin" />}
              {t('common.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
