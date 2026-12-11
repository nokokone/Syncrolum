'use client';

import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Copy, Check, ExternalLink, Code2 } from 'lucide-react';

interface Props {
  widgetId: string | null;
  widgetName: string;
  open: boolean;
  onClose: () => void;
}

export function WidgetEmbedCodeModal({ widgetId, widgetName, open, onClose }: Props) {
  const [copiedScript, setCopiedScript] = useState(false);
  const [copiedIframe, setCopiedIframe] = useState(false);

  if (!widgetId) return null;

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://app.syncrolum.com';
  const embedUrl = `${origin}/embed/reputation/${widgetId}`;

  const iframeCode = `<iframe
  src="${embedUrl}"
  width="100%"
  height="600"
  frameborder="0"
  style="border: none; overflow: hidden; border-radius: 12px;"
  title="${widgetName}"
></iframe>`;

  const scriptCode = `<!-- Intégration Widget Syncrolum -->
<div id="syncrolum-reviews-widget" data-widget-id="${widgetId}"></div>
<script src="${origin}/widgets/reputation.js" async></script>`;

  function copy(text: string, type: 'script' | 'iframe') {
    navigator.clipboard.writeText(text);
    if (type === 'script') {
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2000);
    } else {
      setCopiedIframe(true);
      setTimeout(() => setCopiedIframe(false), 2000);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={`Code d’intégration : ${widgetName}`} maxWidth="lg">
      <div className="space-y-6">
        <p className="text-sm text-slate-600">
          Copiez et collez l’un des codes ci-dessous directement sur votre site web (WordPress,
          Shopify, Webflow, React, HTML pur) pour afficher vos avis en direct.
        </p>

        {/* Option 1: IFRAME */}
        <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Code2 className="w-4 h-4 text-teal-600" />
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Option 1 : Intégration Iframe (Recommandé)
              </span>
            </div>
            <button
              type="button"
              onClick={() => copy(iframeCode, 'iframe')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white shadow-sm transition-colors"
            >
              {copiedIframe ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  Code copié !
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copier le code Iframe
                </>
              )}
            </button>
          </div>

          <pre className="text-xs bg-slate-900 text-slate-100 p-3 rounded-lg overflow-x-auto font-mono whitespace-pre-wrap">
            {iframeCode}
          </pre>
        </div>

        {/* Option 2: Script Tag */}
        <div className="border border-slate-200 rounded-xl p-4 bg-slate-50 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Code2 className="w-4 h-4 text-teal-600" />
              <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Option 2 : Script JavaScript
              </span>
            </div>
            <button
              type="button"
              onClick={() => copy(scriptCode, 'script')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-sm transition-colors"
            >
              {copiedScript ? (
                <>
                  <Check className="w-3.5 h-3.5 text-teal-600" />
                  Code copié !
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  Copier le script
                </>
              )}
            </button>
          </div>

          <pre className="text-xs bg-slate-900 text-slate-100 p-3 rounded-lg overflow-x-auto font-mono whitespace-pre-wrap">
            {scriptCode}
          </pre>
        </div>

        {/* Lien de test en direct */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-200 text-xs">
          <a
            href={embedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-teal-700 hover:text-teal-800 font-semibold"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Ouvrir la page du widget dans un nouvel onglet
          </a>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-semibold rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-800 transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </Modal>
  );
}
