import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, Briefcase, Browser, Buildings, ChatsCircle, CheckSquare, Eye, MagnifyingGlass, PhoneX, PuzzlePiece, ShieldWarning,
  Signature, UsersThree,
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import { Layout } from '@/components/Layout';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useOrganization } from '@/hooks/useOrganization';
import { useNotificationPreferences, type NotificationPreference } from '@/hooks/useNotificationPreferences';
import { useNotificationAlerts } from '@/hooks/useNotificationAlerts';
import { useNotificationFollows, type FollowTarget } from '@/hooks/useNotificationFollows';
import { widgetByKey } from '@/widgets/notifications';
import { toast } from '@/hooks/use-toast';
import { uiText, useUiLocale } from '@/lib/ui-locale';

const GROUPS: { key: string; label: string; icon: Icon }[] = [
  { key: 'tarefas', label: 'Tarefas', icon: CheckSquare },
  { key: 'oportunidades', label: 'Oportunidades', icon: Briefcase },
  { key: 'conversas', label: 'Conversas', icon: ChatsCircle },
  { key: 'documentos', label: 'Documentos e assinatura', icon: Signature },
  { key: 'telefonia', label: 'Telefonia', icon: PhoneX },
  { key: 'administracao', label: 'Administração', icon: ShieldWarning },
];

function Row({ title, hint, checked, disabled, onChange, id }: {
  title: string; hint?: string | null; checked: boolean; disabled?: boolean; onChange: (v: boolean) => void; id: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3">
      <label htmlFor={id} className="min-w-0 cursor-pointer text-sm">
        {title}
        {hint && <span className="mt-0.5 block text-xs text-muted-foreground">{hint}</span>}
      </label>
      <Switch id={id} checked={checked} disabled={disabled} onCheckedChange={onChange} />
    </div>
  );
}

function Group({ icon: GroupIcon, title, children }: { icon: Icon; title: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-lg border bg-card">
      <h2 className="flex items-center gap-2 border-b px-4 py-2.5 text-sm font-semibold">
        <GroupIcon size={18} className="text-primary" />
        {title}
      </h2>
      <div className="divide-y">{children}</div>
    </section>
  );
}

/** Uma linha com interruptor para um alvo de acompanhamento. */
function FollowRow({ t, icon, title, hint, onChange }: {
  t: FollowTarget; icon: ReactNode; title: string; hint?: string | null; onChange: (t: FollowTarget, v: boolean) => void;
}) {
  const id = `follow-${t.target_type}-${t.target_id ?? 'org'}`;
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-2.5">
      <label htmlFor={id} className="flex min-w-0 cursor-pointer items-center gap-3 text-sm">
        {icon}
        <span className="min-w-0">
          <span className="block truncate">{title}</span>
          {hint && <span className="block truncate text-xs text-muted-foreground">{hint}</span>}
        </span>
      </label>
      <Switch id={id} checked={t.following} onCheckedChange={(v) => onChange(t, v)} />
    </div>
  );
}

function SubHeading({ children }: { children: ReactNode }) {
  return <p className="bg-muted/40 px-4 py-1.5 text-xs font-semibold text-muted-foreground">{children}</p>;
}

/** Acompanhar: organização inteira, equipes ou pessoas. Só para quem tem a permissão (o banco decide). */
function FollowSection({ organizationId }: { organizationId: string }) {
  const { allowed, organization, teams, people, isLoading, setFollow } = useNotificationFollows(organizationId);
  const [search, setSearch] = useState('');
  if (isLoading || !allowed) return null;

  const term = search.trim().toLowerCase();
  const shownPeople = people.filter((p) =>
    !term || (p.name ?? '').toLowerCase().includes(term) || (p.detail ?? '').toLowerCase().includes(term));
  const wholeOrg = !!organization?.following;

  const change = async (t: FollowTarget, follow: boolean) => {
    try {
      await setFollow({ type: t.target_type, id: t.target_id, follow });
    } catch (e) {
      toast({ title: uiText('Não foi possível salvar o acompanhamento'), description: (e as Error).message, variant: 'destructive' });
    }
  };
  const iconBox = (I: Icon) => (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground"><I size={14} /></span>
  );

  return (
    <Group icon={Eye} title={uiText('Acompanhar')}>
      <p className="px-4 py-3 text-xs text-muted-foreground">
        {uiText('Você recebe uma cópia dos avisos de quem acompanhar, a partir de agora, e lê separado: ninguém fica sabendo e a notificação da pessoa continua não lida. As cópias seguem os seus interruptores acima.')}
      </p>
      {organization && (
        <FollowRow
          t={organization}
          icon={iconBox(Buildings)}
          title={uiText('Toda a organização')}
          hint={uiText('Avisos de todas as pessoas, inclusive de quem entrar depois.')}
          onChange={(t, v) => void change(t, v)}
        />
      )}
      {teams.length > 0 && (
        <>
          <SubHeading>{uiText('Equipes')}</SubHeading>
          {teams.map((t) => (
            <FollowRow
              key={t.target_id}
              t={t}
              icon={iconBox(UsersThree)}
              title={t.name ?? '—'}
              hint={wholeOrg ? uiText('Já incluída em toda a organização') : uiText('{0} membros, e quem entrar depois', { 0: t.detail ?? '0' })}
              onChange={(x, v) => void change(x, v)}
            />
          ))}
        </>
      )}
      <SubHeading>{uiText('Pessoas')}</SubHeading>
      {people.length > 8 && (
        <div className="relative px-4 py-2">
          <MagnifyingGlass size={14} className="absolute left-6 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={uiText('Buscar pessoa')} className="h-8 pl-8" />
        </div>
      )}
      {shownPeople.map((p) => {
        const name = p.name || '—';
        return (
          <FollowRow
            key={p.target_id}
            t={p}
            icon={(
              <Avatar className="h-7 w-7">
                {p.avatar_url && <AvatarImage src={p.avatar_url} alt="" />}
                <AvatarFallback className="text-xs">{name.slice(0, 1).toUpperCase()}</AvatarFallback>
              </Avatar>
            )}
            title={name}
            hint={p.detail && p.detail !== name ? p.detail : null}
            onChange={(x, v) => void change(x, v)}
          />
        );
      })}
      {shownPeople.length === 0 && <p className="px-4 py-3 text-sm text-muted-foreground">{uiText('Ninguém encontrado.')}</p>}
    </Group>
  );
}

/** Preferências de notificação: o que cada pessoa recebe na central. Fora de Configurações, porque todo usuário acessa. */
export default function NotificationPreferencesPage() {
  useUiLocale();
  const { organization } = useOrganization();
  const { data, isLoading, error, setPreference } = useNotificationPreferences(organization?.id);
  const alerts = useNotificationAlerts();

  const change = async (p: NotificationPreference, enabled: boolean) => {
    try {
      await setPreference({ typeKey: p.key, enabled });
    } catch (e) {
      toast({ title: uiText('Não foi possível salvar a preferência'), description: (e as Error).message, variant: 'destructive' });
    }
  };

  const rows = data ?? [];
  // Avisos de widget ou integração: um grupo por módulo, com o nome que o módulo registrou no catálogo.
  const modules = [...new Map(rows.filter((r) => r.module_key).map((r) => [r.module_key as string, r.module_label ?? ''])).entries()]
    .sort((a, b) => a[1].localeCompare(b[1]));
  const prefRow = (p: NotificationPreference) => (
    <Row
      key={p.key}
      id={`pref-${p.key}`}
      title={uiText(p.label)}
      hint={p.description ? uiText(p.description) : null}
      checked={p.enabled}
      onChange={(v) => void change(p, v)}
    />
  );
  const desktopBlocked = alerts.permission === 'denied' || alerts.permission === 'unsupported';

  return (
    <Layout>
      <div className="mx-auto max-w-3xl space-y-4 p-4">
        <Link to="/notifications" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft size={14} />
          {uiText('Notificações')}
        </Link>
        <header>
          <h1 className="text-xl font-semibold">{uiText('Preferências de notificação')}</h1>
          <p className="text-sm text-muted-foreground">
            {uiText('Escolha o que chega na sua central. O que você desligar deixa de ser gravado. O push do celular não muda.')}
          </p>
        </header>

        <Group icon={Browser} title={uiText('No navegador (este computador)')}>
          <Row
            id="pref-desktop"
            title={uiText('Mostrar aviso na tela do computador')}
            hint={alerts.permission === 'denied'
              ? uiText('Bloqueado no navegador. Libere nas configurações do site.')
              : alerts.permission === 'unsupported' ? uiText('Este navegador não mostra avisos.') : uiText('Funciona com o Seialz aberto em alguma aba.')}
            checked={alerts.settings.desktop && alerts.permission === 'granted'}
            disabled={desktopBlocked}
            onChange={(v) => void alerts.setDesktop(v)}
          />
          <Row id="pref-sound" title={uiText('Tocar som')} checked={alerts.settings.sound} onChange={alerts.setSound} />
        </Group>

        {isLoading && <p className="text-sm text-muted-foreground">{uiText('Carregando…')}</p>}
        {error && <p className="text-sm text-destructive">{uiText('Não foi possível carregar as preferências. Tente de novo.')}</p>}

        {GROUPS.map((g) => {
          const items = rows.filter((r) => r.group_key === g.key);
          if (items.length === 0) return null;
          return (
            <Group key={g.key} icon={g.icon} title={uiText(g.label)}>
              {items.map(prefRow)}
            </Group>
          );
        })}

        {modules.map(([moduleKey, label]) => {
          const [kind, name] = moduleKey.split(':');
          const widget = kind === 'widget' ? widgetByKey(name) : undefined;
          return (
            <Group key={moduleKey} icon={widget?.icon ?? PuzzlePiece} title={uiText(label)}>
              {rows.filter((r) => r.module_key === moduleKey).map(prefRow)}
            </Group>
          );
        })}

        {organization?.id && <FollowSection organizationId={organization.id} />}
      </div>
    </Layout>
  );
}
