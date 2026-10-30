'use client';

import { useEffect, useState } from 'react';
import { Smartphone, Share, Plus, Download, Apple, CheckCircle2 } from 'lucide-react';

// Minimal subset of the (not-yet-standard) BeforeInstallPromptEvent used
// by Chrome/Edge. We don't ship the full type; this one method is all
// we need to trigger the native install dialog.
type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export function MobileClient() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [platform, setPlatform] = useState<'ios' | 'android-chrome' | 'desktop' | 'unknown'>(
    'unknown',
  );

  useEffect(() => {
    // Detect install state
    if (window.matchMedia('(display-mode: standalone)').matches) setInstalled(true);
    // Detect platform
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/i.test(ua)) setPlatform('ios');
    else if (/Android/i.test(ua)) setPlatform('android-chrome');
    else setPlatform('desktop');

    // Capture Chrome/Edge install prompt for later
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    const onInstalled = () => setInstalled(true);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function triggerInstall() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') setInstalled(true);
    setInstallPrompt(null);
  }

  return (
    <div className="p-8">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg">
          <Smartphone className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-ink-900">Syncrolum sur votre téléphone</h1>
          <p className="mt-1 max-w-2xl text-sm text-ink-600">
            Installez Syncrolum comme une vraie app, directement depuis votre navigateur. Pas de
            store, pas de téléchargement — tout tient en 10 secondes.
          </p>
        </div>
      </div>

      {installed ? (
        <div className="mt-6 flex items-center gap-3 rounded-xl border border-success/40 bg-success/5 p-5">
          <CheckCircle2 className="h-6 w-6 text-success" />
          <div>
            <p className="font-semibold text-ink-900">Syncrolum est installé</p>
            <p className="mt-0.5 text-sm text-ink-600">
              Vous accédez à l'application en mode plein écran, directement depuis votre écran
              d'accueil.
            </p>
          </div>
        </div>
      ) : installPrompt ? (
        <div className="mt-6 flex items-center justify-between gap-4 rounded-xl border border-brand-200 bg-brand-50 p-5">
          <div>
            <p className="font-semibold text-ink-900">Prêt à installer</p>
            <p className="mt-0.5 text-sm text-ink-600">
              Un seul clic — l'app s'ajoute à votre écran d'accueil et s'ouvre en plein écran.
            </p>
          </div>
          <button type="button" onClick={triggerInstall} className="btn btn-primary">
            <Download className="h-4 w-4" />
            Installer
          </button>
        </div>
      ) : null}

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        <PlatformCard
          highlighted={platform === 'ios'}
          icon={<Apple className="h-5 w-5" />}
          title="iPhone / iPad (Safari)"
          steps={[
            <>
              Appuyez sur l'icône <Share className="inline h-4 w-4 align-text-bottom" /> en bas de
              Safari.
            </>,
            <>Dans le menu, sélectionnez « Sur l'écran d'accueil ».</>,
            <>Confirmez « Ajouter » en haut à droite. L'icône apparaît sur votre écran.</>,
          ]}
        />
        <PlatformCard
          highlighted={platform === 'android-chrome'}
          icon={<Smartphone className="h-5 w-5" />}
          title="Android (Chrome)"
          steps={[
            <>Ouvrez le menu ⋮ en haut à droite.</>,
            <>Choisissez « Installer l'application » (ou « Ajouter à l'écran d'accueil »).</>,
            <>
              Confirmez. Elle s'installe comme n'importe quelle app, sans passer par le Play Store.
            </>,
          ]}
        />
        <PlatformCard
          highlighted={platform === 'desktop'}
          icon={<Download className="h-5 w-5" />}
          title="Ordinateur (Chrome, Edge, Brave)"
          steps={[
            <>
              Cherchez l'icône <Plus className="inline h-4 w-4 align-text-bottom" /> à droite de la
              barre d'adresse, ou utilisez le bouton « Installer » ci-dessus.
            </>,
            <>L'app s'ouvre dans sa propre fenêtre, sans barre d'adresse.</>,
            <>Elle apparaît dans votre menu Démarrer / Applications comme un vrai programme.</>,
          ]}
        />
        <PlatformCard
          icon={<Smartphone className="h-5 w-5" />}
          title="Pourquoi installer ?"
          steps={[
            <>Ouverture instantanée depuis l'écran d'accueil, sans passer par le navigateur.</>,
            <>Affichage plein écran, sans barre d'adresse ni onglets.</>,
            <>Icône dédiée, splash screen aux couleurs de Syncrolum.</>,
          ]}
        />
      </div>

      <div className="mt-10 rounded-xl border border-ink-200 bg-ink-50/50 p-5 text-sm text-ink-600">
        <p className="font-semibold text-ink-900">Note technique</p>
        <p className="mt-1">
          Syncrolum est une Progressive Web App (PWA). Pas d'app native à télécharger, pas de store
          à publier. Toutes les fonctionnalités du site sont disponibles dans l'app installée.
        </p>
      </div>
    </div>
  );
}

function PlatformCard({
  icon,
  title,
  steps,
  highlighted,
}: {
  icon: React.ReactNode;
  title: string;
  steps: React.ReactNode[];
  highlighted?: boolean;
}) {
  return (
    <div className={`card p-5 ${highlighted ? 'ring-2 ring-brand-500/30' : ''}`}>
      <div className="flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-md bg-ink-100 text-ink-700">
          {icon}
        </div>
        <h3 className="text-sm font-semibold text-ink-900">{title}</h3>
        {highlighted && (
          <span className="ml-auto rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-medium text-brand-700">
            Votre appareil
          </span>
        )}
      </div>
      <ol className="mt-3 space-y-2 text-sm text-ink-700">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-2.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-100 text-[11px] font-semibold text-brand-700">
              {i + 1}
            </span>
            <span className="flex-1 leading-relaxed">{s}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
