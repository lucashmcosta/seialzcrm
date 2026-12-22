import { uiText, useUiLocale } from '@/lib/ui-locale';
import { ReactElement, ReactNode, useEffect, useState } from 'react';
import { useIsPlatformAdmin } from '@/hooks/useIsPlatformAdmin';
import { Link, useNavigate } from 'react-router-dom';
import {
  Buildings,
  UsersThree,
  Briefcase,
  GearSix,
  SignOut,
  House,
  CheckSquare,
  ShieldCheck,
  Question,
  PuzzlePiece,
  ChatCircleText,
  Phone,
  ChartLineUp,
  ChartBar,
  Headset,
  ChatsCircle,
  DeviceMobile,
  Bell,
  BellRinging,
  CalendarCheck,
  CaretDoubleLeft,
  CaretDoubleRight,
} from '@phosphor-icons/react';
import { useClientPortalChatFlag } from '@/hooks/useClientPortalChatFlag';
import { useNammuxNoticesFlag, useNammuxNoticesPendingCount } from '@/hooks/useNammuxNotices';
import { useNammuxHearingCheckFlag, useNammuxHearingCheckUrgentCount } from '@/hooks/useNammuxHearingCheck';
import { useClientPortalUnreadCount } from '@/hooks/useClientPortalUnreadCount';
import type { Icon as PhosphorIcon } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { useAuth } from '@/hooks/useAuth';
import { useOrganization } from '@/hooks/useOrganization';
import { useOrgLogoIcon } from '@/hooks/useOrgLogoIcon';
import { usePermissions } from '@/hooks/usePermissions';
import { areaAllowed } from '@/components/RequirePerm';
import { useTranslation } from '@/lib/i18n';
import { useNotificationUnreadCount } from '@/hooks/useNotificationCenter';
import { NotificationsPopover } from '@/components/notifications/NotificationsPopover';
import { ImpersonationBanner } from '@/components/admin/ImpersonationBanner';
import { SidebarNavigationSimple } from '@/components/application/app-navigation/sidebar-navigation/sidebar-simple';
import { FeaturedCardProgressBar } from '@/components/application/app-navigation/base-components/featured-cards';
import type { NavItemType } from '@/components/application/app-navigation/config';
import { useWhatsAppIntegration } from '@/hooks/useWhatsAppIntegration';
import { useMetaSocialPublishingFlag } from '@/hooks/useMetaSocialPublishingFlag';
import { useTheme } from '@/contexts/ThemeContext';
import { SeialzSidebar, type SeialzNavGroup } from '@/components/seialz/SeialzSidebar';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  useUiLocale();
  const navigate = useNavigate();
  const { signOut, user } = useAuth();
  const { organization, userProfile, locale, loading } = useOrganization();
  const isPlatformAdmin = useIsPlatformAdmin();
  const { permissions } = usePermissions();
  const { t } = useTranslation(locale as 'pt-BR' | 'en-US');
  const { hasWhatsApp } = useWhatsAppIntegration();
  const { enabled: socialEnabled } = useMetaSocialPublishingFlag(organization?.id);
  const portalChatEnabled = useClientPortalChatFlag(organization?.id);
  const portalUnread = useClientPortalUnreadCount(organization?.id, !!portalChatEnabled);
  // Avisos automáticos ao cliente (integração Nammux): só com a flag da organização.
  const noticesEnabled = useNammuxNoticesFlag(organization?.id);
  const noticesPending = useNammuxNoticesPendingCount(organization?.id, noticesEnabled);
  // Conferência "o que o cliente ouviu x a agenda" (integração Nammux): só com a flag da organização.
  const hearingCheckEnabled = useNammuxHearingCheckFlag(organization?.id);
  const hearingCheckUrgent = useNammuxHearingCheckUrgentCount(organization?.id, hearingCheckEnabled);
  const notificationsUnread = useNotificationUnreadCount(organization?.id);
  // Clicar em Notificações abre a prévia ao lado do menu; a página inteira só em "Ver todas".
  const notificationsPreview = (trigger: ReactElement) => <NotificationsPopover trigger={trigger} />;
  const { themePreset } = useTheme();
  // Menu lateral recolhido (só ícones) — preferência por navegador.
  const { data: orgLogoIcon, isPending: orgLogoIconPending } = useOrgLogoIcon(organization?.id);
  const [navCollapsed, setNavCollapsed] = useState<boolean>(() => {
    try { return window.localStorage.getItem('layout.sidebar.collapsed') === '1'; } catch { return false; }
  });
  useEffect(() => {
    try { window.localStorage.setItem('layout.sidebar.collapsed', navCollapsed ? '1' : '0'); } catch { /* storage indisponível */ }
  }, [navCollapsed]);

  // ═══════════════════════════════════════
  // SEIALZ LAYOUT
  // ═══════════════════════════════════════
  if (themePreset === 'seialz') {
    const principalItems: SeialzNavGroup['items'] = [
      { label: t('nav.dashboard'), href: '/dashboard', icon: House },
    ];
    if (permissions.canManageSettings) {
      principalItems.push({ label: t('nav.reports'), href: '/dashboards', icon: ChartLineUp });
      principalItems.push({ label: 'Marketing', href: '/marketing', icon: ChartBar });
    }
    principalItems.push(
      { label: t('nav.opportunities'), href: '/opportunities', icon: Briefcase },
      { label: t('nav.contacts'), href: '/contacts', icon: UsersThree },
      { label: t('nav.tasks'), href: '/tasks', icon: CheckSquare },
    );
    const groups: SeialzNavGroup[] = [
      { label: uiText("PRINCIPAL"), items: principalItems },
    ];

    // Add Companies if enabled (insert before Tasks)
    if (organization?.enable_companies_module) {
      const tasksIdx = groups[0].items.findIndex((i) => i.href === '/tasks');
      const insertAt = tasksIdx >= 0 ? tasksIdx : groups[0].items.length;
      groups[0].items.splice(insertAt, 0, {
        label: t('nav.companies'),
        href: '/companies',
        icon: Buildings,
      });
    }

    // Communication group
    const commItems: SeialzNavGroup['items'] = [];
    // Comercial sempre visível (igual ao Atendimento); a tela avisa se não há número.
    commItems.push({ label: t('nav.commercial'), href: '/commercial', icon: ChatCircleText });
    if (socialEnabled) {
      commItems.push({ label: 'Social', href: '/social', icon: ChatsCircle });
    }
    if (commItems.length > 0) {
      groups.push({ label: uiText("COMUNICAÇÃO"), items: commItems });
    }

    // Atendimento group (módulo independente — pós-venda / jurídico)
    groups.push({
      label: uiText("ATENDIMENTO"),
      items: [
        { label: uiText("Atendimento"), href: '/inbox', icon: Headset },
        ...(portalChatEnabled ? [{ label: 'Chat do App', href: '/inbox/portal', icon: DeviceMobile, badge: portalUnread || undefined }] : []),
        ...(noticesEnabled ? [{ label: 'Avisos ao cliente', href: '/inbox/avisos', icon: BellRinging, badge: noticesPending || undefined }] : []),
        ...(hearingCheckEnabled ? [{ label: 'Audiências x avisos', href: '/inbox/audiencias', icon: CalendarCheck, badge: hearingCheckUrgent || undefined }] : []),
      ],
    });

    // System group
    const sysItems: SeialzNavGroup['items'] = [
      { label: uiText('Notificações'), href: '/notifications', icon: Bell, badge: notificationsUnread || undefined, wrap: notificationsPreview },
    ];
    if (permissions.canManageSettings) {
      sysItems.push({ label: t('nav.settings'), href: '/settings', icon: GearSix });
    }
    if (isPlatformAdmin) {
      sysItems.push({ label: t('nav.admin'), href: '/saas-admin', icon: ShieldCheck });
    }
    sysItems.push({ label: 'Widgets', href: '/widgets', icon: PuzzlePiece });
    groups.push({ label: uiText("SISTEMA"), items: sysItems });
    // RBAC v2: some do menu o que o perfil não permite (sem efeito com o interruptor desligado)
    for (const g of groups) g.items = g.items.filter((i) => areaAllowed(permissions, i.href));
    groups.splice(0, groups.length, ...groups.filter((g) => g.items.length > 0));

    return (
      <div className="flex flex-col h-screen bg-background overflow-hidden">
        <ImpersonationBanner />
        <div className="flex flex-1 min-h-0 overflow-hidden">
          <SeialzSidebar
            groups={groups}
            userProfile={userProfile}
            onSignOut={signOut}
            locale={locale}
          />
          <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
            <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
              {children}
            </main>
          </div>
        </div>
      </div>
    );
  }

  // ═══════════════════════════════════════
  // DEFAULT LAYOUT (unchanged)
  // ═══════════════════════════════════════

  // Build navigation items
  const navItems: NavItemType[] = [
    { label: t('nav.dashboard'), href: '/dashboard', icon: House },
  ];
  if (permissions.canManageSettings) {
    navItems.push({ label: t('nav.reports'), href: '/dashboards', icon: ChartLineUp });
    navItems.push({ label: 'Marketing', href: '/marketing', icon: ChartBar });
  }
  navItems.push(
    { label: t('nav.contacts'), href: '/contacts', icon: UsersThree },
    { label: t('nav.opportunities'), href: '/opportunities', icon: Briefcase },
    { label: t('nav.tasks'), href: '/tasks', icon: CheckSquare },
  );

  // Add Companies menu if module is enabled (insert before Opportunities)
  if (organization?.enable_companies_module) {
    const oppIdx = navItems.findIndex((i) => i.href === '/opportunities');
    const insertAt = oppIdx >= 0 ? oppIdx : navItems.length;
    navItems.splice(insertAt, 0, {
      label: t('nav.companies'),
      href: '/companies',
      icon: Buildings,
    });
  }

  // Comercial sempre visível; a tela avisa se não há número ativo.
  navItems.push({
    label: t('nav.commercial'),
    href: '/commercial',
    icon: ChatCircleText
  });

  if (socialEnabled) {
    navItems.push({ label: 'Social', href: '/social', icon: ChatsCircle });
  }

  // Atendimento (módulo independente — pós-venda / jurídico)
  navItems.push({
    label: uiText("Atendimento"),
    href: '/inbox',
    icon: Headset,
  });
  if (portalChatEnabled) {
    navItems.push({ label: 'Chat do App', href: '/inbox/portal', icon: DeviceMobile, badge: portalUnread || undefined });
  }
  if (noticesEnabled) {
    navItems.push({ label: 'Avisos ao cliente', href: '/inbox/avisos', icon: BellRinging, badge: noticesPending || undefined });
  }
  if (hearingCheckEnabled) {
    navItems.push({ label: 'Audiências x avisos', href: '/inbox/audiencias', icon: CalendarCheck, badge: hearingCheckUrgent || undefined });
  }

  navItems.splice(0, navItems.length, ...navItems.filter((i) => areaAllowed(permissions, i.href)));

  // Build footer items
  const footerItems: NavItemType[] = [
    { label: uiText('Notificações'), href: '/notifications', icon: Bell, badge: notificationsUnread || undefined, wrap: notificationsPreview },
  ];

  if (permissions.canManageSettings) {
    footerItems.push({ label: t('nav.settings'), href: '/settings', icon: GearSix });
  }

  if (isPlatformAdmin) {
    footerItems.push({ label: t('nav.admin'), href: '/saas-admin', icon: ShieldCheck });
  }

  footerItems.push({ label: 'Widgets', href: '/widgets', icon: PuzzlePiece });

  // Logo section with skeleton
  const logoSize = organization?.logo_size || 40;
  const logoSection = loading ? (
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 bg-muted rounded-lg animate-pulse" />
      <div className="space-y-2">
        <div className="h-5 w-24 bg-muted rounded animate-pulse" />
        <div className="h-3 w-16 bg-muted rounded animate-pulse" />
      </div>
    </div>
  ) : (
    <Link to="/dashboard" className="flex items-center gap-3">
      {organization?.logo_url ? (
        <img
          src={organization.logo_url}
          alt={organization.name}
          style={{ height: logoSize }}
          className="object-contain"
        />
      ) : (
        <>
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
            <Buildings size={24} weight="light" className="text-primary-foreground" />
          </div>
          {organization && (
            <div>
              <h1 className="text-xl font-bold text-foreground">{organization.name}</h1>
            </div>
          )}
        </>
      )}
    </Link>
  );

  const userInitial = userProfile?.full_name?.charAt(0) || user?.email?.charAt(0)?.toUpperCase() || '?';
  const userAvatar = (sizeClass: string) => (
    <div className={`${sizeClass} shrink-0 overflow-hidden bg-primary/10 rounded-full flex items-center justify-center`}>
      {userProfile?.avatar_url ? (
        <img src={userProfile.avatar_url} alt="" className="h-full w-full object-cover" />
      ) : (
        <span className="text-sm font-semibold text-primary">{userInitial}</span>
      )}
    </div>
  );
  // Enquanto a org ou o ícone ainda não chegaram (e não há cache), mostra um quadrado neutro
  // em vez de um ícone errado que depois troca.
  const collapsedLogo = loading || (orgLogoIconPending && !!organization?.id) ? (
    <div className="h-9 w-9 rounded-lg bg-muted animate-pulse" aria-hidden />
  ) : (
    <Link to="/dashboard" title={organization?.name || undefined} className="flex items-center justify-center">
      {orgLogoIcon ? (
        <img src={orgLogoIcon} alt={organization?.name} className="h-9 w-9 object-contain rounded-lg" />
      ) : organization?.logo_url ? (
        <img src={organization.logo_url} alt={organization.name} className="h-8 w-10 object-contain" />
      ) : (
        <div className="w-9 h-9 bg-primary rounded-lg flex items-center justify-center">
          <Buildings size={20} weight="light" className="text-primary-foreground" />
        </div>
      )}
    </Link>
  );
  // Dicas rápidas no menu recolhido (a dica nativa do navegador demora ~1s).
  const quickTip = (label: string, node: JSX.Element) => (
    <Tooltip>
      <TooltipTrigger asChild>{node}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={8}>{label}</TooltipContent>
    </Tooltip>
  );
  const collapsedUserSection = (
    <div className="flex flex-col items-center gap-2">
      {quickTip(userProfile?.full_name || user?.email || uiText("Usuário"),
        <Link to="/profile" aria-label={userProfile?.full_name || user?.email || uiText("Usuário")} className="rounded-full hover:ring-2 hover:ring-primary/30">
          {userAvatar('w-9 h-9')}
        </Link>)}
      {quickTip(t('auth.signOut'),
        <Button variant="ghost" size="icon" onClick={signOut} aria-label={t('auth.signOut')} className="h-8 w-8">
          <SignOut size={16} weight="light" />
        </Button>)}
      {quickTip(uiText('Expandir menu'),
        <Button variant="ghost" size="icon" onClick={() => setNavCollapsed(false)} aria-label={uiText('Expandir menu')} aria-expanded={false} className="h-8 w-8">
          <CaretDoubleRight size={16} />
        </Button>)}
    </div>
  );

  // User section with skeleton
  const userSection = loading ? (
    <div className="space-y-2">
      <div className="flex items-center gap-3 p-2">
        <div className="w-10 h-10 bg-muted rounded-full animate-pulse" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-24 bg-muted rounded animate-pulse" />
          <div className="h-3 w-32 bg-muted rounded animate-pulse" />
        </div>
      </div>
      <div className="h-9 w-full bg-muted rounded animate-pulse" />
    </div>
  ) : (
    <div className="space-y-2">
      <Link to="/profile" className="block">
        <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-accent transition-colors">
          {userAvatar('w-10 h-10')}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate text-foreground">
              {userProfile?.full_name || user?.email || uiText("Usuário")}
            </p>
            <p className="text-xs text-muted-foreground truncate">
              {userProfile?.email || user?.email || ''}
            </p>
          </div>
        </div>
      </Link>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={signOut}
          className="flex-1"
        >
          <SignOut size={16} weight="light" className="mr-2" />
          {t('auth.signOut')}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setNavCollapsed(true)}
          title={uiText('Recolher menu')}
          aria-label={uiText('Recolher menu')}
          aria-expanded
          className="px-2"
        >
          <CaretDoubleLeft size={16} />
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col h-screen w-full overflow-hidden bg-background">
      <ImpersonationBanner />

      <div className="relative flex flex-1 min-h-0 w-full overflow-hidden">
        {/* Sidebar */}
        <div className="absolute inset-y-0 left-0 z-40">
          <SidebarNavigationSimple
            items={navItems}
            footerItems={footerItems}
            logo={logoSection}
            userSection={userSection}
            collapsed={navCollapsed}
            collapsedLogo={collapsedLogo}
            collapsedUserSection={collapsedUserSection}
          />
        </div>

        {/* Main content */}
        <div className={`flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden transition-[padding] duration-200 ${navCollapsed ? 'pl-16' : 'pl-64'}`}>
          <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
