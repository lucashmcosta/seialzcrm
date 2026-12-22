import { useState, type ReactElement } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Bell, CheckCircle, GearSix, SlidersHorizontal } from '@phosphor-icons/react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useOrganization } from '@/hooks/useOrganization';
import { useNotificationCenter } from '@/hooks/useNotificationCenter';
import { useNotificationFollows } from '@/hooks/useNotificationFollows';
import { useOpenNotification } from '@/hooks/useOpenNotification';
import { useNotificationAlerts } from '@/hooks/useNotificationAlerts';
import { toast } from '@/hooks/use-toast';
import { shouldOfferAlerts } from '@/lib/notificationAlerts';
import { uiText, useUiLocale } from '@/lib/ui-locale';
import { NotificationItem } from './NotificationItem';

const PREVIEW_SIZE = 10;

/** Prévia da central no menu lateral: o item do menu vira o gatilho; a página completa abre em "Ver todas". */
export function NotificationsPopover({ trigger }: { trigger: ReactElement }) {
  useUiLocale();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { organization } = useOrganization();
  const { data, isLoading, error, setRead, markAllRead } = useNotificationCenter(open ? organization?.id : null);
  const { names } = useNotificationFollows(open ? organization?.id : null);
  const openNotification = useOpenNotification(setRead);
  const alerts = useNotificationAlerts();

  const items = (data ?? []).slice(0, PREVIEW_SIZE);
  const unread = (data ?? []).some((n) => !n.read_at);
  const offer = shouldOfferAlerts(alerts.settings, alerts.permission);

  const readAll = async () => {
    const err = await markAllRead();
    if (err) toast({ title: uiText('Não foi possível marcar como lidas'), description: err.message, variant: 'destructive' });
  };

  const seeAll = () => {
    setOpen(false);
    navigate('/notifications');
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{trigger}</PopoverTrigger>
      <PopoverContent side="right" align="end" sideOffset={10} collisionPadding={12} className="w-[380px] max-w-[calc(100vw-24px)] p-0">
        <header className="flex items-center justify-between gap-2 border-b px-3 py-2.5">
          <span className="text-sm font-semibold">{uiText('Notificações')}</span>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => void readAll()} disabled={!unread}>
              <CheckCircle size={14} className="mr-1" />
              {uiText('Marcar todas como lidas')}
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={uiText('Aviso e som')}>
                  <GearSix size={16} />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72">
                <DropdownMenuLabel>{uiText('Aviso e som neste computador')}</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <label className="flex cursor-pointer items-center justify-between gap-3 px-2 py-1.5 text-sm">
                  <span>
                    {uiText('Mostrar aviso na tela do computador')}
                    {alerts.permission === 'denied' && (
                      <span className="block text-xs text-muted-foreground">{uiText('Bloqueado no navegador. Libere nas configurações do site.')}</span>
                    )}
                    {alerts.permission === 'unsupported' && (
                      <span className="block text-xs text-muted-foreground">{uiText('Este navegador não mostra avisos.')}</span>
                    )}
                  </span>
                  <Switch
                    checked={alerts.settings.desktop && alerts.permission === 'granted'}
                    disabled={alerts.permission === 'denied' || alerts.permission === 'unsupported'}
                    onCheckedChange={(v) => void alerts.setDesktop(v)}
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between gap-3 px-2 py-1.5 text-sm">
                  <span>{uiText('Tocar som')}</span>
                  <Switch checked={alerts.settings.sound} onCheckedChange={alerts.setSound} />
                </label>
                <p className="px-2 pb-1.5 pt-1 text-xs text-muted-foreground">
                  {uiText('Funciona com o Seialz aberto em alguma aba.')}
                </p>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => { setOpen(false); navigate('/notifications/preferences'); }}>
                  <SlidersHorizontal size={16} className="mr-2" />
                  {uiText('Escolher o que receber')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {offer && (
          <div className="flex flex-col gap-2 border-b bg-muted/40 px-3 py-2.5 text-sm">
            <div>
              <span className="font-medium">{uiText('Receber avisos mesmo em outra aba?')}</span>
              <span className="block text-xs text-muted-foreground">
                {uiText('Mostramos o aviso no canto da tela e tocamos um som curto.')}
              </span>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" className="h-7" onClick={alerts.dismiss}>{uiText('Agora não')}</Button>
              <Button size="sm" className="h-7" onClick={() => void alerts.enable()}>{uiText('Ativar')}</Button>
            </div>
          </div>
        )}

        <div className="max-h-[min(420px,60vh)] overflow-y-auto">
          {isLoading && <p className="px-3 py-6 text-center text-sm text-muted-foreground">{uiText('Carregando…')}</p>}
          {error && <p className="px-3 py-6 text-center text-sm text-destructive">{(error as Error).message}</p>}
          {!isLoading && !error && items.length === 0 && (
            <div className="flex flex-col items-center gap-2 px-3 py-8 text-center text-sm text-muted-foreground">
              <Bell size={24} weight="light" />
              {uiText('Nenhuma notificação.')}
            </div>
          )}
          {items.length > 0 && (
            <ul className="divide-y">
              {items.map((n) => (
                <NotificationItem
                  key={n.id}
                  n={n}
                  compact
                  aboutName={n.about_user_id ? names.get(n.about_user_id) : undefined}
                  onOpen={(x) => {
                    void openNotification(x).then((went) => { if (went) setOpen(false); });
                  }}
                />
              ))}
            </ul>
          )}
        </div>

        <footer className="border-t p-1.5">
          <Button variant="ghost" size="sm" className="w-full text-primary" onClick={seeAll}>
            {uiText('Ver todas')}
            <ArrowRight size={14} className="ml-1" />
          </Button>
        </footer>
      </PopoverContent>
    </Popover>
  );
}
