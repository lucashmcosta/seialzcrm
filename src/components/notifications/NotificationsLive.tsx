import { useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useOrganization } from '@/hooks/useOrganization';
import { notificationRoute } from '@/hooks/useOpenNotification';
import {
  NOTIFICATION_CENTER_QUERY_KEY, isCenterNotification, type CenterNotification,
} from '@/lib/notificationCenter';
import {
  claimAlert, desktopPermission, playChime, readAlertSettings, shouldShowDesktop, unlockAudio,
} from '@/lib/notificationAlerts';

/**
 * Notificação nova em tempo real: atualiza contador e prévia, toca o som e mostra o aviso do navegador.
 * Montado uma vez, fora das rotas (o Layout remonta a cada tela). Um canal por aba, filtrado pelo próprio usuário;
 * a RLS de notifications (user_id = current_user_id()) vale também para o Realtime.
 */
export function NotificationsLive() {
  const { isAuthenticated } = useAuth();
  const { organization, userProfile } = useOrganization();
  const { pathname } = useLocation();
  const blocked = pathname.startsWith('/admin') || pathname.startsWith('/auth') || pathname.startsWith('/saas-admin');
  if (!isAuthenticated || !organization?.id || !userProfile?.id || blocked) return null;
  // key: trocar de usuário ou organização recria o canal, sem vazar avisos entre tenants.
  return <LiveChannel key={`${userProfile.id}:${organization.id}`} userId={userProfile.id} orgId={organization.id} />;
}

function LiveChannel({ userId, orgId }: { userId: string; orgId: string }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const navigateRef = useRef(navigate);
  navigateRef.current = navigate;

  // O navegador só libera o som depois do primeiro clique na página.
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  useEffect(() => {
    const channel = supabase
      .channel(`notifications-live-${userId}-${Math.random().toString(36).slice(2, 8)}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        (payload) => {
          const n = payload.new as CenterNotification;
          if (!isCenterNotification(n, orgId)) return;
          void qc.invalidateQueries({ queryKey: NOTIFICATION_CENTER_QUERY_KEY });

          const settings = readAlertSettings();
          if (!settings.sound && !settings.desktop) return;
          if (!claimAlert(n.id, window.localStorage)) return;

          if (settings.sound) playChime();
          if (shouldShowDesktop(settings, desktopPermission(), document.visibilityState === 'visible' && document.hasFocus())) {
            try {
              const shown = new Notification(n.title, { body: n.body ?? undefined, tag: n.id, icon: '/favicon.png' });
              shown.onclick = () => {
                window.focus();
                shown.close();
                void supabase.from('notifications').update({ read_at: new Date().toISOString() }).eq('id', n.id)
                  .then(() => qc.invalidateQueries({ queryKey: NOTIFICATION_CENTER_QUERY_KEY }));
                void notificationRoute(n).then((to) => { if (to) navigateRef.current(to); });
              };
            } catch {
              /* navegador sem suporte ao construtor (ex.: Android): fica só o som */
            }
          }
        },
      )
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [userId, orgId, qc]);

  return null;
}
