import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, Briefcase, Browser, ChatsCircle, CheckSquare, PhoneX, Scales, ShieldWarning, Signature,
} from '@phosphor-icons/react';
import type { Icon } from '@phosphor-icons/react';
import { Layout } from '@/components/Layout';
import { Switch } from '@/components/ui/switch';
import { useOrganization } from '@/hooks/useOrganization';
import { useNotificationPreferences, type NotificationPreference } from '@/hooks/useNotificationPreferences';
import { useNotificationAlerts } from '@/hooks/useNotificationAlerts';
import { toast } from '@/hooks/use-toast';
import { uiText, useUiLocale } from '@/lib/ui-locale';

const GROUPS: { key: string; label: string; icon: Icon }[] = [
  { key: 'tarefas', label: 'Tarefas', icon: CheckSquare },
  { key: 'oportunidades', label: 'Oportunidades', icon: Briefcase },
  { key: 'conversas', label: 'Conversas', icon: ChatsCircle },
  { key: 'documentos', label: 'Documentos e assinatura', icon: Signature },
  { key: 'telefonia', label: 'Telefonia', icon: PhoneX },
  { key: 'juridico', label: 'Jurídico', icon: Scales },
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
              {items.map((p) => (
                <Row
                  key={p.key}
                  id={`pref-${p.key}`}
                  title={uiText(p.label)}
                  hint={p.description ? uiText(p.description) : null}
                  checked={p.enabled}
                  onChange={(v) => void change(p, v)}
                />
              ))}
            </Group>
          );
        })}
      </div>
    </Layout>
  );
}
