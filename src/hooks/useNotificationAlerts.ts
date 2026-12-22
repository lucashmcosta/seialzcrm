import { useCallback, useState, useSyncExternalStore } from 'react';
import {
  desktopPermission, readAlertSettings, subscribeAlertSettings, unlockAudio, writeAlertSettings,
  type AlertSettings, type DesktopPermission,
} from '@/lib/notificationAlerts';

let cache: { raw: string; value: AlertSettings } | null = null;

function snapshot(): AlertSettings {
  const value = readAlertSettings();
  const raw = JSON.stringify(value);
  if (!cache || cache.raw !== raw) cache = { raw, value };
  return cache.value;
}

/** Ajustes de aviso e som deste computador, com as ações da prévia. */
export function useNotificationAlerts() {
  const settings = useSyncExternalStore(subscribeAlertSettings, snapshot, snapshot);
  const [permission, setPermission] = useState<DesktopPermission>(desktopPermission);

  /** "Ativar": pede a permissão do navegador e liga aviso e som. Precisa vir de um clique. */
  const enable = useCallback(async () => {
    unlockAudio();
    let next = desktopPermission();
    if (next === 'default') {
      try {
        next = await Notification.requestPermission();
      } catch {
        next = desktopPermission();
      }
    }
    setPermission(next);
    writeAlertSettings({ desktop: next === 'granted', sound: true, dismissed: true });
  }, []);

  const dismiss = useCallback(() => {
    writeAlertSettings({ ...readAlertSettings(), dismissed: true });
  }, []);

  const setDesktop = useCallback(async (on: boolean) => {
    if (on) {
      await enable();
      writeAlertSettings({ ...readAlertSettings(), desktop: desktopPermission() === 'granted' });
      return;
    }
    writeAlertSettings({ ...readAlertSettings(), desktop: false });
  }, [enable]);

  const setSound = useCallback((on: boolean) => {
    if (on) unlockAudio();
    writeAlertSettings({ ...readAlertSettings(), sound: on, dismissed: true });
  }, []);

  return { settings, permission, enable, dismiss, setDesktop, setSound };
}
