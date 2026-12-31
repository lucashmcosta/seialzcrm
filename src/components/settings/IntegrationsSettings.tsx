import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useTranslation } from '@/lib/i18n';
import { useOrganization } from '@/hooks/useOrganization';
import { 
  ChatCircle, Phone, EnvelopeSimple, Plugs, Warning, Plus, Robot, Sparkle,
  UploadSimple, ArrowsClockwise, PenNib, CheckCircle, XCircle, Clock, Users, Briefcase, SlidersHorizontal,
  FacebookLogo
} from '@phosphor-icons/react';
import { IntegrationConnectDialog } from './IntegrationConnectDialog';
import { IntegrationDetailDialog } from './IntegrationDetailDialog';
import { SuvSignDialog } from '@/components/integrations/suvsign/SuvSignDialog';
import { PhoneNumberSettings } from './PhoneNumberSettings';
import { TelephonyAvailabilitySettings } from './TelephonyAvailabilitySettings';
import { KommoMigrationDialog } from './KommoMigrationDialog';
import { MetaLeadAdsDialog } from '@/components/integrations/meta-lead-ads/MetaLeadAdsDialog';
import { MetaCapiDialog } from '@/components/integrations/meta-capi/MetaCapiDialog';
import { NammuxDialog } from '@/components/integrations/nammux/NammuxDialog';
import { DataExportDialog } from '@/components/integrations/data-export/DataExportDialog';
import { MetaWhatsAppCloudDialog } from '@/components/integrations/meta-whatsapp-cloud/MetaWhatsAppCloudDialog';
import { EvolutionWhatsAppDialog } from '@/components/integrations/evolution-whatsapp/EvolutionWhatsAppDialog';
import { EvolutionIntegrationCard } from '@/components/integrations/evolution-whatsapp/EvolutionIntegrationCard';
import { AIProviderCard } from './AIProviderCard';
import { useAIProviders } from '@/hooks/useAIProviders';
import { usePermissions } from '@/hooks/usePermissions';
import { useTelephonyV2Flag } from '@/hooks/useTelephonyV2Flag';
import { format } from 'date-fns';
import { uiDateLocale, uiDatePattern, uiText, useUiLocale } from '@/lib/ui-locale';

import { toast } from 'sonner';

const iconMap: Record<string, any> = {
  whatsapp: ChatCircle,
  telephony: Phone,
  'twilio-voice': Phone,
  'twilio-whatsapp': ChatCircle,
  'meta-whatsapp-cloud': ChatCircle,
  'evolution-whatsapp': ChatCircle,
  email: EnvelopeSimple,
  webhooks: Plugs,
  ai: Robot,
  'claude-ai': Sparkle,
  'openai-gpt': Robot,
  automation: ArrowsClockwise,
  suvsign: PenNib,
  kommo: ArrowsClockwise,
  other: Plugs,
  default: Plugs,
};

const categories = [
  { id: 'all', label: 'Ver todos' },
  { id: 'ai', label: 'Inteligência Artificial' },
  { id: 'telephony', label: 'Telefonia' },
  { id: 'whatsapp', label: 'WhatsApp' },
  { id: 'email', label: 'Email' },
  { id: 'webhooks', label: 'Webhooks' },
  { id: 'automation', label: 'Automação' },
];

export function IntegrationsSettings() {
  const { locale, organization } = useOrganization();
  useUiLocale();
  const navigate = useNavigate();
  const { t } = useTranslation(locale as any);
  const queryClient = useQueryClient();
  const { permissions } = usePermissions();
  const { enabled: telephonyV2 } = useTelephonyV2Flag(organization?.id);
  const canManageAI = permissions.canManageIntegrations;
  const canManagePhoneNumbers = telephonyV2 ? permissions.canManageTelephony : permissions.canManageIntegrations;
  const { data: aiProviderMap = {} } = useAIProviders(organization?.id);
  const [selectedIntegration, setSelectedIntegration] = useState<any>(null);
  const [connectDialogOpen, setConnectDialogOpen] = useState(false);
  // SuvSign: tela própria; a configuração antiga (V1) só abre a pedido (ex.: Viagi).
  const [suvsignLegacyOpen, setSuvsignLegacyOpen] = useState(false);
  const [detailDialogOpen, setDetailDialogOpen] = useState(false);
  const [selectedOrgIntegration, setSelectedOrgIntegration] = useState<any>(null);
  const [disconnectConfirmOpen, setDisconnectConfirmOpen] = useState(false);
  const [disconnectingId, setDisconnectingId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [kommoMigrationOpen, setKommoMigrationOpen] = useState(false);

  // Fetch available integrations
  const { data: availableIntegrations, isLoading: loadingIntegrations } = useQuery({
    queryKey: ['available-integrations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('admin_integrations')
        .select('*')
        .in('status', ['available', 'beta'])
        .order('sort_order');
      if (error) throw error;
      return data;
    },
  });

  // Fetch organization's connected integrations
  const { data: orgIntegrations, isLoading: loadingOrgIntegrations } = useQuery({
    queryKey: ['organization-integrations', organization?.id],
    queryFn: async () => {
      if (!organization) return [];
      const { data, error } = await supabase
        .from('organization_integrations')
        .select('*, integration:admin_integrations(*)')
        .eq('organization_id', organization.id);
      if (error) throw error;
      return data;
    },
    enabled: !!organization,
  });

  // Fetch last Kommo import log
  const { data: lastKommoImport } = useQuery({
    queryKey: ['kommo-last-import', organization?.id],
    queryFn: async () => {
      if (!organization) return null;
      const { data } = await supabase
        .from('import_logs')
        .select('*')
        .eq('organization_id', organization.id)
        .eq('integration_slug', 'kommo')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      return data;
    },
    enabled: !!organization,
  });

  // Status do e-mail da org (conta Resend da própria org), para o card "E-mail".
  const { data: emailConn } = useQuery({
    queryKey: ['email-settings-status', organization?.id],
    enabled: !!organization?.id,
    queryFn: async () => {
      const { data } = await supabase.from('organization_email_settings' as never)
        .select('status, from_email').eq('organization_id', organization!.id).maybeSingle();
      return (data as unknown as { status: string; from_email: string | null } | null) ?? null;
    },
  });

  // Status da conexão Meta canônica (para o card único "Meta")
  const { data: metaConn } = useQuery({
    queryKey: ['meta-conn-status', organization?.id],
    enabled: !!organization?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from('meta_connections')
        .select('status')
        .eq('organization_id', organization!.id)
        .order('created_at', { ascending: false })
        .limit(1);
      return (data?.[0] as { status: string } | undefined) ?? null;
    },
  });
  // Slugs de capabilities da Meta consolidados no card único "Meta".
  const META_CAPABILITY_SLUGS = ['meta-lead-ads', 'meta-capi', 'meta-whatsapp-cloud'];

  // Filter integrations by category
  const filteredIntegrations = useMemo(() => {
    if (!availableIntegrations) return [];
    if (selectedCategory === 'all') return availableIntegrations;
    return availableIntegrations.filter(
      (integration) => integration.category === selectedCategory || integration.slug === selectedCategory
    );
  }, [availableIntegrations, selectedCategory]);

  const disconnectMutation = useMutation({
    mutationFn: async (orgIntegrationId: string) => {
      const { error } = await supabase
        .from('organization_integrations')
        .update({ is_enabled: false })
        .eq('id', orgIntegrationId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(uiText('Integração desconectada com sucesso!'));
      queryClient.invalidateQueries({ queryKey: ['organization-integrations'] });
      setDetailDialogOpen(false);
    },
    onError: (error: any) => {
      toast.error(uiText('Erro ao desconectar: {0}', { 0: error.message }));
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ orgIntegrationId, enabled }: { orgIntegrationId: string; enabled: boolean }) => {
      const { error } = await supabase
        .from('organization_integrations')
        .update({ is_enabled: enabled })
        .eq('id', orgIntegrationId);
      if (error) throw error;
    },
    onSuccess: (_, { enabled }) => {
      toast.success(enabled ? uiText('Integração ativada!') : uiText('Integração desativada!'));
      queryClient.invalidateQueries({ queryKey: ['organization-integrations'] });
    },
    onError: (error: any) => {
      toast.error(uiText('Erro: {0}', { 0: error.message }));
    },
  });

  const getIntegrationStatus = (integrationId: string) => {
    return orgIntegrations?.find((oi) => oi.integration_id === integrationId);
  };

  const handleConnect = (integration: any) => {
    setSelectedIntegration(integration);
    setConnectDialogOpen(true);
  };

  const handleConfigure = (integration: any, orgIntegration: any) => {
    setSelectedIntegration(integration);
    setSelectedOrgIntegration(orgIntegration);
    setDetailDialogOpen(true);
  };

  const handleToggle = (integration: any, orgIntegration: any, newState: boolean) => {
    if (orgIntegration) {
      toggleMutation.mutate({ orgIntegrationId: orgIntegration.id, enabled: newState });
    } else if (newState) {
      handleConnect(integration);
    }
  };

  const handleDisconnectClick = (orgIntegrationId: string) => {
    setDisconnectingId(orgIntegrationId);
    setDisconnectConfirmOpen(true);
  };

  const handleDisconnectConfirm = () => {
    if (disconnectingId) {
      disconnectMutation.mutate(disconnectingId);
    }
    setDisconnectConfirmOpen(false);
    setDisconnectingId(null);
  };

  const handleReconfigure = () => {
    setDetailDialogOpen(false);
    setConnectDialogOpen(true);
  };

  const openTelephonyControl = () => {
    setSelectedCategory('telephony');
    window.setTimeout(() => {
      document.getElementById('telephony-control-center')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  // Kommo token expiry check
  const getKommoTokenExpiry = (connection: any) => {
    if (!connection?.config_values?.token_expires_at) return null;
    const expiresAt = new Date(connection.config_values.token_expires_at);
    const now = new Date();
    const daysLeft = Math.ceil((expiresAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return { expiresAt, daysLeft, isExpiring: daysLeft <= 30, isExpired: daysLeft <= 0 };
  };

  const renderKommoCard = (integration: any, connection: any, isConnected: boolean, isBeta: boolean) => {
    const Icon = iconMap[integration.slug] || iconMap.default;
    const tokenExpiry = getKommoTokenExpiry(connection);

    // Determine connection status
    let statusBadge;
    if (tokenExpiry?.isExpired) {
      statusBadge = <Badge variant="destructive" className="text-xs">{uiText("Token expirado")}</Badge>;
    } else if (tokenExpiry?.isExpiring) {
      statusBadge = <Badge variant="outline" className="text-xs border-yellow-500 text-yellow-600">{uiText("Token expirando")}</Badge>;
    } else if (isConnected) {
      statusBadge = <Badge className="text-xs bg-green-600">{uiText("Conectado")}</Badge>;
    } else {
      statusBadge = <Badge variant="secondary" className="text-xs">{uiText("Desconectado")}</Badge>;
    }

    return (
      <Card key={integration.id} className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            {integration.logo_url ? (
              <img
                src={integration.logo_url}
                alt={integration.name}
                className="w-10 h-10 rounded-lg object-contain bg-muted p-1 shrink-0"
              />
            ) : (
              <div className="p-2 rounded-lg bg-muted shrink-0">
                <Icon className="h-6 w-6 text-muted-foreground" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-medium text-foreground truncate">{integration.name}</h3>
                {statusBadge}
                {isBeta && (
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Badge variant="outline" className="flex items-center gap-1 shrink-0">
                          <Warning className="w-3 h-3" />
                          {uiText("Beta")}
                        </Badge>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p className="max-w-xs">
                          {uiText("Esta integração está em fase beta e pode apresentar comportamentos instáveis.")}
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )}
              </div>
              <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                {integration.description ? uiText(integration.description) : integration.description}
              </p>
            </div>
          </div>
          <Switch
            checked={isConnected}
            onCheckedChange={(checked) => handleToggle(integration, connection, checked)}
            disabled={toggleMutation.isPending}
          />
        </div>

        {/* Token expiry warning */}
        {isConnected && tokenExpiry?.isExpiring && !tokenExpiry?.isExpired && (
          <Alert className="mt-3 border-yellow-500/50 bg-yellow-500/5 py-2">
            <Warning className="h-3.5 w-3.5 text-yellow-600" />
            <AlertDescription className="text-xs text-yellow-700 dark:text-yellow-400">
              {uiText("Token expira em {0} dia(s). Reconecte a integração para renovar.", { 0: tokenExpiry.daysLeft })}
            </AlertDescription>
          </Alert>
        )}

        {isConnected && tokenExpiry?.isExpired && (
          <Alert variant="destructive" className="mt-3 py-2">
            <XCircle className="h-3.5 w-3.5" />
            <AlertDescription className="text-xs">
              {uiText("Token expirado. Reconecte a integração para continuar importando dados.")}
            </AlertDescription>
          </Alert>
        )}

        {/* Last import summary */}
        {isConnected && lastKommoImport && (
          <div className="mt-3 p-2.5 rounded-md bg-muted/50 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{uiText("Última importação")}</span>
              <Badge variant={lastKommoImport.status === 'completed' ? 'default' : 'secondary'} className="text-[10px] h-5">
                {lastKommoImport.status === 'completed' ? uiText('Concluída') : 
                 lastKommoImport.status === 'running' ? uiText('Em andamento') :
                 lastKommoImport.status === 'failed' ? uiText('Falhou') : lastKommoImport.status}
              </Badge>
            </div>
            {lastKommoImport.completed_at && (
              <p className="text-[11px] text-muted-foreground">
                {format(new Date(lastKommoImport.completed_at), uiDatePattern(true), { locale: uiDateLocale() })}
              </p>
            )}
            <div className="flex gap-3 text-[11px] text-muted-foreground">
              <span className="flex items-center gap-1">
                <Users className="h-3 w-3" />
                {uiText("{0} contatos", { 0: lastKommoImport.imported_contacts || 0 })}
              </span>
              <span className="flex items-center gap-1">
                <Briefcase className="h-3 w-3" />
                {uiText("{0} oportunidades", { 0: lastKommoImport.imported_opportunities || 0 })}
              </span>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="mt-3 flex justify-end gap-2">
          {isConnected && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setKommoMigrationOpen(true)}
            >
              <UploadSimple className="h-4 w-4 mr-1" />
              {uiText("Importar dados")}
            </Button>
          )}
          <Button
            variant="link"
            size="sm"
            className="h-auto p-0 text-primary"
            onClick={() => {
              if (connection) {
                handleConfigure(integration, connection);
              } else {
                handleConnect(integration);
              }
            }}
          >
            {t('settings.viewIntegration') || uiText('Ver integração')}
          </Button>
        </div>
      </Card>
    );
  };

  const isLoading = loadingIntegrations || loadingOrgIntegrations;

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              {t('settings.integrationsTitle') || 'Integrações e apps conectados'}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {t('settings.integrationsDescription') || 'Potencialize seu workflow conectando ferramentas do dia a dia.'}
            </p>
          </div>
          <Button variant="outline" className="shrink-0">
            <Plus className="h-4 w-4 mr-2" />
            {t('settings.requestIntegration') || 'Solicitar integração'}
          </Button>
        </div>

        {/* Category Filter */}
        <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
          <TabsList variant="pills" className="flex-wrap">
            {categories.map((category) => (
              <TabsTrigger key={category.id} value={category.id} variant="pills">
                {uiText(category.label)}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>


        {selectedCategory === 'telephony' && (
          <section id="telephony-control-center" className="scroll-mt-6 space-y-4">
            <div>
              <h3 className="text-base font-semibold">{uiText("Operação da telefonia")}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{uiText("Gerencie disponibilidade, números, destinatários, saída, horários e fallback.")}</p>
            </div>
            <TelephonyAvailabilitySettings />
            {canManagePhoneNumbers ? (
              <PhoneNumberSettings />
            ) : (
              <Alert>
                <Warning className="h-4 w-4" />
                <AlertDescription>
                  {uiText("Você pode controlar sua disponibilidade, mas precisa da permissão “Gerenciar Telefonia” para alterar números e equipes.")}
                </AlertDescription>
              </Alert>
            )}
          </section>
        )}

        {/* WhatsApp Comercial agora tem entrada própria em Configurações — aqui fica apenas o atalho. */}
        {(selectedCategory === 'whatsapp' || selectedCategory === 'all') && (
          <div
            id="whatsapp-comercial"
            className="scroll-mt-6 flex flex-wrap items-center justify-between gap-3 rounded-md border border-border/60 px-4 py-3"
          >
            <div className="min-w-0">
              <p className="text-sm font-medium text-foreground">{uiText("WhatsApp Comercial")}</p>
              <p className="text-xs text-muted-foreground">
                {uiText("Gerencie os números comerciais utilizados pelo CRM.")}
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-xs"
              onClick={() => navigate('/settings/whatsapp-comercial')}
            >
              {uiText("Abrir módulo →")}
            </Button>
          </div>

        )}


        {/* Integrations Grid */}
        {isLoading ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">{uiText("Carregando integrações...")}</p>
          </div>
        ) : filteredIntegrations && filteredIntegrations.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(selectedCategory === 'all' || selectedCategory === 'email') && (
              <Card key="email-resend" className="p-4">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-2 rounded-lg bg-muted shrink-0"><EnvelopeSimple className="h-6 w-6 text-muted-foreground" /></div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-medium text-foreground">{uiText("E-mail")}</h3>
                      {emailConn?.status === 'connected'
                        ? <Badge className="text-[10px] bg-green-600 text-white">{uiText("Conectado")}</Badge>
                        : <Badge variant="secondary" className="text-[10px]">{uiText("Não conectado")}</Badge>}
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {emailConn?.from_email ? emailConn.from_email : uiText("Envie os e-mails das réguas com o seu domínio, pela sua conta Resend.")}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex justify-end">
                  <Button variant="outline" size="sm" onClick={() => navigate('/settings/integrations/email')}>
                    {emailConn?.status === 'connected' ? uiText("Ver integração") : uiText("Conectar")}
                  </Button>
                </div>
              </Card>
            )}
            {/* Card único "Meta" — consolida Lead Generation, Conversions API e WhatsApp Cloud.
                A superfície completa (Conexão, Ativos, Performance, Orgânico e módulos) abre em /settings/integrations/meta. */}
            {filteredIntegrations.some((i) => META_CAPABILITY_SLUGS.includes(i.slug)) && (
              <Card key="meta" className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="p-2 rounded-lg bg-muted shrink-0"><FacebookLogo className="h-6 w-6 text-muted-foreground" weight="fill" /></div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-medium text-foreground">Meta</h3>
                        {metaConn?.status === 'connected'
                          ? <Badge className="text-[10px] bg-green-600 text-white">{uiText("Conectado")}</Badge>
                          : <Badge variant="secondary" className="text-[10px]">{uiText("Não conectado")}</Badge>}
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">{uiText("Ads, Orgânico, Lead Generation, Conversions API, WhatsApp.")}</p>
                    </div>
                  </div>
                </div>
                <div className="mt-4 flex justify-end">
                  <Button variant="outline" size="sm" onClick={() => navigate('/settings/integrations/meta')}>{uiText("Ver integração")}</Button>
                </div>
              </Card>
            )}
            {filteredIntegrations.filter((i) => !META_CAPABILITY_SLUGS.includes(i.slug)).map((integration) => {
              const Icon = iconMap[integration.slug] || iconMap[integration.category] || iconMap.default;
              const connection = getIntegrationStatus(integration.id);
              const isConnected = !!connection?.is_enabled;
              const isBeta = integration.status === 'beta';

              // Route AI providers (BYOK) to dedicated card
              const isAIProvider =
                (integration.config_schema as any)?.integration_kind === 'ai_provider';
              if (isAIProvider && organization?.id) {
                const providerKey = (integration.config_schema as any)?.provider;
                return (
                  <AIProviderCard
                    key={integration.id}
                    integration={integration}
                    organizationId={organization.id}
                    info={providerKey ? aiProviderMap[providerKey] : undefined}
                    legacyConnection={connection}
                    canManage={canManageAI}
                  />
                );
              }

              // Use expanded Kommo card
              if (integration.slug === 'kommo') {
                return renderKommoCard(integration, connection, isConnected, isBeta);
              }

              // Evolution: sem toggle (is_enabled não reflete estado real); badge derivado das instâncias.
              if (integration.slug === 'evolution-whatsapp') {
                return (
                  <EvolutionIntegrationCard
                    key={integration.id}
                    integration={integration}
                    onOpen={() => {
                      if (connection) {
                        handleConfigure(integration, connection);
                      } else {
                        handleConnect(integration);
                      }
                    }}
                  />
                );
              }

              return (
                <Card key={integration.id} className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      {integration.logo_url ? (
                        <img
                          src={integration.logo_url}
                          alt={integration.name}
                          className="w-10 h-10 rounded-lg object-contain bg-muted p-1 shrink-0"
                        />
                      ) : (
                        <div className="p-2 rounded-lg bg-muted shrink-0">
                          <Icon className="h-6 w-6 text-muted-foreground" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-medium text-foreground truncate">{integration.name}</h3>
                          {isConnected && (
                            (connection?.connected_account as any)?.test_event_code ? (
                              <Badge className="text-[10px] bg-amber-500 text-white">{uiText("Modo teste")}</Badge>
                            ) : (
                              <Badge className="text-[10px] bg-green-600 text-white">{uiText("Conectado")}</Badge>
                            )
                          )}
                          {isBeta && (
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Badge variant="outline" className="flex items-center gap-1 shrink-0">
                                    <Warning className="w-3 h-3" />
                                    {uiText("Beta")}
                                  </Badge>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p className="max-w-xs">
                                    {uiText("Esta integração está em fase beta e pode apresentar comportamentos instáveis.")}
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                          {integration.description ? uiText(integration.description) : integration.description}
                        </p>
                      </div>
                    </div>
                    <Switch
                      checked={isConnected}
                      onCheckedChange={(checked) => handleToggle(integration, connection, checked)}
                      disabled={toggleMutation.isPending}
                    />
                  </div>
                  <div className="mt-4 flex justify-end gap-2">
                    {integration.category === 'telephony' && isConnected && canManagePhoneNumbers && (
                      <Button
                        variant="default"
                        size="sm"
                        onClick={openTelephonyControl}
                      >
                        <SlidersHorizontal className="mr-1 h-4 w-4" />
                        {uiText("Gerenciar números e equipe")}
                      </Button>
                    )}
                    <Button
                      variant="link"
                      size="sm"
                      className="h-auto p-0 text-primary"
                      onClick={() => {
                        if (connection) {
                          handleConfigure(integration, connection);
                        } else {
                          handleConnect(integration);
                        }
                      }}
                    >
                      {t('settings.viewIntegration') || uiText('Ver integração')}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8">
            <p className="text-muted-foreground">{uiText("Nenhuma integração encontrada nesta categoria.")}</p>
          </div>
        )}

      </div>

      {selectedIntegration && !['meta-lead-ads', 'meta-capi', 'nammux', 'meta-whatsapp-cloud', 'evolution-whatsapp', 'suvsign', 'data-export'].includes(selectedIntegration.slug) && (
        <IntegrationConnectDialog
          open={connectDialogOpen}
          onOpenChange={setConnectDialogOpen}
          integration={selectedIntegration}
        />
      )}

      {selectedIntegration?.slug === 'suvsign' && (
        <SuvSignDialog
          open={(detailDialogOpen || connectDialogOpen) && !suvsignLegacyOpen}
          onOpenChange={(o) => {
            if (!o) {
              setDetailDialogOpen(false);
              setConnectDialogOpen(false);
            }
          }}
          integration={selectedIntegration}
          onOpenLegacy={selectedOrgIntegration ? () => setSuvsignLegacyOpen(true) : undefined}
        />
      )}

      {selectedIntegration && selectedOrgIntegration && !['meta-lead-ads', 'meta-capi', 'nammux', 'meta-whatsapp-cloud', 'evolution-whatsapp', 'data-export'].includes(selectedIntegration.slug) && (selectedIntegration.slug !== 'suvsign' || suvsignLegacyOpen) && (
        <IntegrationDetailDialog
          open={selectedIntegration.slug === 'suvsign' ? suvsignLegacyOpen : detailDialogOpen}
          onOpenChange={selectedIntegration.slug === 'suvsign' ? setSuvsignLegacyOpen : setDetailDialogOpen}
          integration={selectedIntegration}
          orgIntegration={selectedOrgIntegration}
          onDisconnect={() => handleDisconnectClick(selectedOrgIntegration.id)}
          onReconfigure={handleReconfigure}
          onConfigUpdated={() => queryClient.invalidateQueries({ queryKey: ['organization-integrations', organization?.id] })}
          onOpenMigration={selectedIntegration?.slug === 'kommo' ? () => {
            setDetailDialogOpen(false);
            setKommoMigrationOpen(true);
          } : undefined}
        />
      )}

      {selectedIntegration?.slug === 'meta-lead-ads' && (
        <MetaLeadAdsDialog
          open={detailDialogOpen || connectDialogOpen}
          onOpenChange={(o) => {
            if (!o) {
              setDetailDialogOpen(false);
              setConnectDialogOpen(false);
            }
          }}
          integration={selectedIntegration}
          orgIntegration={selectedOrgIntegration}
        />
      )}

      {selectedIntegration?.slug === 'meta-capi' && (
        <MetaCapiDialog
          open={detailDialogOpen || connectDialogOpen}
          onOpenChange={(o) => {
            if (!o) {
              setDetailDialogOpen(false);
              setConnectDialogOpen(false);
            }
          }}
          integration={selectedIntegration}
          orgIntegration={selectedOrgIntegration}
        />
      )}

      {selectedIntegration?.slug === 'nammux' && (
        <NammuxDialog
          open={detailDialogOpen || connectDialogOpen}
          onOpenChange={(o) => {
            if (!o) {
              setDetailDialogOpen(false);
              setConnectDialogOpen(false);
            }
          }}
          integration={selectedIntegration}
          orgIntegration={selectedOrgIntegration}
        />
      )}

      {selectedIntegration?.slug === 'data-export' && (
        <DataExportDialog
          open={detailDialogOpen || connectDialogOpen}
          onOpenChange={(o) => {
            if (!o) {
              setDetailDialogOpen(false);
              setConnectDialogOpen(false);
            }
          }}
        />
      )}

      {selectedIntegration?.slug === 'meta-whatsapp-cloud' && (
        <MetaWhatsAppCloudDialog
          open={detailDialogOpen || connectDialogOpen}
          onOpenChange={(o) => {
            if (!o) {
              setDetailDialogOpen(false);
              setConnectDialogOpen(false);
            }
          }}
          integration={selectedIntegration}
          orgIntegration={selectedOrgIntegration}
        />
      )}

      {selectedIntegration?.slug === 'evolution-whatsapp' && (
        <EvolutionWhatsAppDialog
          open={detailDialogOpen || connectDialogOpen}
          onOpenChange={(o) => {
            if (!o) {
              setDetailDialogOpen(false);
              setConnectDialogOpen(false);
            }
          }}
        />
      )}

      <ConfirmDialog
        open={disconnectConfirmOpen}
        onOpenChange={setDisconnectConfirmOpen}
        title={uiText("Desconectar Integração")}
        description={uiText("Tem certeza que deseja desconectar esta integração? Você precisará configurá-la novamente para usá-la.")}
        confirmText={uiText("Desconectar")}
        variant="destructive"
        onConfirm={handleDisconnectConfirm}
        loading={disconnectMutation.isPending}
      />

      <KommoMigrationDialog
        open={kommoMigrationOpen}
        onOpenChange={setKommoMigrationOpen}
      />
    </>
  );
}
