// Prévia do HTML próprio de um modelo de e-mail. SEMPRE isolada: sandbox vazio (sem scripts, formulários, popups,
// navegação nem acesso à página do CRM). É o único lugar do app que mostra HTML de modelo; não renderize esse HTML
// de outro jeito (o HTML vem de admin da org e de valores de contato).
import { uiText } from '@/lib/ui-locale';

export function EmailHtmlPreview({ html, height = 420 }: { html: string; height?: number }) {
  return (
    <iframe
      title={uiText('Prévia do e-mail')}
      sandbox=""
      referrerPolicy="no-referrer"
      srcDoc={html}
      style={{ height }}
      className="w-full rounded-md border bg-white"
    />
  );
}
