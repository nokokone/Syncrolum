'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import {
  MessageSquare,
  Plus,
  Trash2,
  Copy,
  Check,
  Code,
  Smartphone,
  Tablet,
  Monitor,
  Sparkles,
  Send,
  Eye,
} from 'lucide-react';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';

type ChatWidgetConfig = {
  id: string;
  name: string;
  widgetType: 'ALL_IN_ONE' | 'SMS_EMAIL';
  isActive: boolean;
  styleJson: {
    primaryColor: string;
    position: string;
    avatarUrl: string;
    headerText: string;
    subHeaderText: string;
  };
  windowJson: {
    greetingMessage: string;
    requireEmail: boolean;
    requirePhone: boolean;
    showConsentCheckbox: boolean;
    consentText: string;
  };
  messagingJson: {
    channels: string[];
    whatsappNumber: string;
    acknowledgmentMessage: string;
  };
  channelsJson: string[];
  createdAt: string;
};

export function ChatWidgetView() {
  const { toast } = useToast();
  const [widgets, setWidgets] = useState<ChatWidgetConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedWidget, setSelectedWidget] = useState<ChatWidgetConfig | null>(null);
  const [builderTab, setBuilderTab] = useState<'STYLE' | 'WINDOW' | 'MESSAGING'>('STYLE');
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [previewOpen, setPreviewOpen] = useState(true);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [codeTab, setCodeTab] = useState<'SCRIPT' | 'GTM'>('SCRIPT');
  const [copiedCode, setCopiedCode] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ items?: ChatWidgetConfig[] }>('/api/syncrolum/sites/chat-widgets');
      const list = data.items || [];
      setWidgets(list);
      if (list.length > 0 && !selectedWidget) {
        setSelectedWidget(list[0] || null);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedWidget]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreateNew() {
    try {
      const res = await api<{ ok: boolean; widget: ChatWidgetConfig }>(
        '/api/syncrolum/sites/chat-widgets',
        {
          method: 'POST',
          body: { name: 'Nouveau Widget Webchat Omnicanal', widgetType: 'ALL_IN_ONE' },
        },
      );
      await load();
      setSelectedWidget(res.widget);
      toast('Nouveau widget créé avec succès !', 'success');
    } catch {
      toast('Impossible de créer le widget', 'error');
    }
  }

  async function handleSaveCurrent() {
    if (!selectedWidget) return;
    setSaving(true);
    try {
      await api(`/api/syncrolum/sites/chat-widgets/${selectedWidget.id}`, {
        method: 'PATCH',
        body: {
          name: selectedWidget.name,
          widgetType: selectedWidget.widgetType,
          isActive: selectedWidget.isActive,
          styleJson: selectedWidget.styleJson,
          windowJson: selectedWidget.windowJson,
          messagingJson: selectedWidget.messagingJson,
          channelsJson: selectedWidget.channelsJson,
        },
      });
      toast('Widget sauvegardé avec succès !', 'success');
    } catch {
      toast('Erreur lors de la sauvegarde du widget', 'error');
    } finally {
      setSaving(false);
    }
  }

  const scriptTag =
    selectedWidget && typeof window !== 'undefined'
      ? `<script src="${window.location.origin}/api/public/widget/${selectedWidget.id}/loader.js" async></script>`
      : '';

  const gtmTag = `<!-- Syncrolum Webchat Tag -->\n${scriptTag}\n<!-- Fin Syncrolum Webchat Tag -->`;

  function copyCode(text: string) {
    navigator.clipboard.writeText(text);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Chat Widget (Webchat Omnicanal)
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Capturez les visiteurs de vos tunnels et sites web directement dans vos conversations
            WhatsApp, SMS et CRM.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {selectedWidget && (
            <button
              type="button"
              onClick={() => setShowCodeModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-2xs hover:bg-slate-50"
            >
              <Code className="h-4 w-4 text-teal-600" />
              Obtenir le code
            </button>
          )}

          <button
            type="button"
            onClick={handleCreateNew}
            className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-teal-700 transition"
          >
            <Plus className="h-4 w-4" />
            Nouveau Widget
          </button>
        </div>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 text-xs">Chargement du configurateur…</div>
      ) : !selectedWidget ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-2xs">
          <MessageSquare className="h-10 w-10 text-teal-600 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-900">Aucun widget configuré</h3>
          <p className="text-xs text-slate-500 mt-1">
            Créez un widget pour ajouter une bulle de discussion sur tous vos sites.
          </p>
          <button
            type="button"
            onClick={handleCreateNew}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" />
            Créer un widget
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Builder Tabs Form (col-span-7) */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white shadow-2xs overflow-hidden flex flex-col">
            {/* Top Bar of builder */}
            <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <input
                type="text"
                value={selectedWidget.name}
                onChange={(e) => setSelectedWidget({ ...selectedWidget, name: e.target.value })}
                className="text-sm font-bold text-slate-900 border-none outline-none focus:ring-0 w-full"
              />
              <button
                type="button"
                onClick={handleSaveCurrent}
                disabled={saving}
                className="rounded-lg bg-teal-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-teal-700 shrink-0"
              >
                {saving ? 'Enregistrement…' : 'Enregistrer'}
              </button>
            </div>

            {/* Builder 3 Tabs */}
            <div className="flex border-b border-slate-200 bg-slate-50/60 px-4 pt-2 gap-2 text-xs font-bold">
              {[
                { id: 'STYLE', label: '1. Style & Apparence' },
                { id: 'WINDOW', label: '2. Fenêtre de chat' },
                { id: 'MESSAGING', label: '3. Messagerie & Canaux' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBuilderTab(tab.id as 'STYLE' | 'WINDOW' | 'MESSAGING')}
                  className={`py-2 px-3 border-b-2 transition ${
                    builderTab === tab.id
                      ? 'border-teal-600 text-teal-800'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-6 space-y-5 text-xs text-slate-700 flex-1">
              {/* TAB 1 : STYLE */}
              {builderTab === 'STYLE' && (
                <div className="space-y-4">
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">Type de Widget</label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedWidget({ ...selectedWidget, widgetType: 'ALL_IN_ONE' })
                        }
                        className={`p-3 rounded-xl border text-left transition ${
                          selectedWidget.widgetType === 'ALL_IN_ONE'
                            ? 'border-teal-600 bg-teal-50/50 text-teal-900'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <p className="font-bold">Chat Tout-en-Un</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          WhatsApp + Live Chat + SMS / Email
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedWidget({ ...selectedWidget, widgetType: 'SMS_EMAIL' })
                        }
                        className={`p-3 rounded-xl border text-left transition ${
                          selectedWidget.widgetType === 'SMS_EMAIL'
                            ? 'border-teal-600 bg-teal-50/50 text-teal-900'
                            : 'border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <p className="font-bold">Chat SMS / Email</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Formulaire léger de rappel direct
                        </p>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 mb-1">
                      Couleur primaire de marque
                    </label>
                    <div className="flex items-center gap-3">
                      <input
                        type="color"
                        value={selectedWidget.styleJson?.primaryColor || '#0d9488'}
                        onChange={(e) =>
                          setSelectedWidget({
                            ...selectedWidget,
                            styleJson: {
                              ...selectedWidget.styleJson,
                              primaryColor: e.target.value,
                            },
                          })
                        }
                        className="h-9 w-12 rounded border border-slate-200 cursor-pointer"
                      />
                      <span className="font-mono text-slate-700 font-semibold">
                        {selectedWidget.styleJson?.primaryColor || '#0d9488'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 mb-1">
                      Titre de l&apos;en-tête
                    </label>
                    <input
                      type="text"
                      value={selectedWidget.styleJson?.headerText || 'Discutez avec nous'}
                      onChange={(e) =>
                        setSelectedWidget({
                          ...selectedWidget,
                          styleJson: { ...selectedWidget.styleJson, headerText: e.target.value },
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-teal-500"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 mb-1">
                      Sous-titre / Promesse de réponse
                    </label>
                    <input
                      type="text"
                      value={
                        selectedWidget.styleJson?.subHeaderText || 'Réponse en quelques minutes'
                      }
                      onChange={(e) =>
                        setSelectedWidget({
                          ...selectedWidget,
                          styleJson: { ...selectedWidget.styleJson, subHeaderText: e.target.value },
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-teal-500"
                    />
                  </div>
                </div>
              )}

              {/* TAB 2 : WINDOW */}
              {builderTab === 'WINDOW' && (
                <div className="space-y-4">
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">
                      Message d&apos;accueil automatique
                    </label>
                    <textarea
                      rows={3}
                      value={selectedWidget.windowJson?.greetingMessage || ''}
                      onChange={(e) =>
                        setSelectedWidget({
                          ...selectedWidget,
                          windowJson: {
                            ...selectedWidget.windowJson,
                            greetingMessage: e.target.value,
                          },
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-teal-500"
                    />
                  </div>

                  <div className="space-y-2 pt-2">
                    <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                      <input
                        type="checkbox"
                        checked={selectedWidget.windowJson?.requirePhone ?? true}
                        onChange={(e) =>
                          setSelectedWidget({
                            ...selectedWidget,
                            windowJson: {
                              ...selectedWidget.windowJson,
                              requirePhone: e.target.checked,
                            },
                          })
                        }
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      <span>Exiger le numéro de téléphone / WhatsApp (fortement recommandé)</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                      <input
                        type="checkbox"
                        checked={selectedWidget.windowJson?.requireEmail ?? true}
                        onChange={(e) =>
                          setSelectedWidget({
                            ...selectedWidget,
                            windowJson: {
                              ...selectedWidget.windowJson,
                              requireEmail: e.target.checked,
                            },
                          })
                        }
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      <span>Exiger l&apos;adresse Email</span>
                    </label>

                    <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                      <input
                        type="checkbox"
                        checked={selectedWidget.windowJson?.showConsentCheckbox ?? true}
                        onChange={(e) =>
                          setSelectedWidget({
                            ...selectedWidget,
                            windowJson: {
                              ...selectedWidget.windowJson,
                              showConsentCheckbox: e.target.checked,
                            },
                          })
                        }
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                      />
                      <span>Afficher la case à cocher de consentement RGPD</span>
                    </label>
                  </div>
                </div>
              )}

              {/* TAB 3 : MESSAGING */}
              {builderTab === 'MESSAGING' && (
                <div className="space-y-4">
                  <div>
                    <label className="block font-bold text-slate-800 mb-1">
                      Numéro WhatsApp Récepteur
                    </label>
                    <input
                      type="text"
                      placeholder="+2250700000000"
                      value={selectedWidget.messagingJson?.whatsappNumber || ''}
                      onChange={(e) =>
                        setSelectedWidget({
                          ...selectedWidget,
                          messagingJson: {
                            ...selectedWidget.messagingJson,
                            whatsappNumber: e.target.value,
                          },
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-teal-500 font-mono"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      Numéro international avec indicatif (+225, +33, etc.) pour ouvrir la
                      discussion WhatsApp.
                    </p>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-800 mb-1">
                      Message d&apos;accusé de réception
                    </label>
                    <textarea
                      rows={3}
                      value={selectedWidget.messagingJson?.acknowledgmentMessage || ''}
                      onChange={(e) =>
                        setSelectedWidget({
                          ...selectedWidget,
                          messagingJson: {
                            ...selectedWidget.messagingJson,
                            acknowledgmentMessage: e.target.value,
                          },
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 outline-none focus:border-teal-500"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right: Live Interactive Multi-Device Preview (col-span-5) */}
          <div className="lg:col-span-5 flex flex-col items-center">
            {/* Device Switcher */}
            <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-2xs mb-4">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`p-1.5 rounded-lg transition ${
                  previewDevice === 'desktop'
                    ? 'bg-teal-50 text-teal-700'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
                title="Aperçu Ordinateur"
              >
                <Monitor className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('tablet')}
                className={`p-1.5 rounded-lg transition ${
                  previewDevice === 'tablet'
                    ? 'bg-teal-50 text-teal-700'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
                title="Aperçu Tablette"
              >
                <Tablet className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`p-1.5 rounded-lg transition ${
                  previewDevice === 'mobile'
                    ? 'bg-teal-50 text-teal-700'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
                title="Aperçu Mobile"
              >
                <Smartphone className="h-4 w-4" />
              </button>
            </div>

            {/* Simulated Frame */}
            <div
              className={`rounded-3xl border-4 border-slate-800 bg-slate-100 shadow-xl overflow-hidden relative transition-all duration-300 flex flex-col ${
                previewDevice === 'mobile'
                  ? 'w-[320px] h-[540px]'
                  : previewDevice === 'tablet'
                    ? 'w-[380px] h-[540px]'
                    : 'w-[420px] h-[540px]'
              }`}
            >
              {/* Simulated website background */}
              <div className="p-4 bg-white border-b border-slate-200 flex items-center justify-between">
                <span className="font-bold text-xs text-slate-800">Aperçu du site</span>
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
              </div>
              <div className="flex-1 p-4 text-xs text-slate-400 space-y-3">
                <div className="h-4 bg-slate-200 rounded w-3/4 animate-pulse" />
                <div className="h-3 bg-slate-200 rounded w-1/2" />
                <div className="h-24 bg-slate-200 rounded-xl" />
              </div>

              {/* Chat Popup inside frame */}
              {previewOpen && (
                <div className="absolute bottom-16 right-4 w-[280px] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col text-xs animate-in zoom-in-95">
                  <div
                    style={{ backgroundColor: selectedWidget.styleJson?.primaryColor || '#0d9488' }}
                    className="p-3 text-white flex items-center justify-between"
                  >
                    <div>
                      <p className="font-bold">
                        {selectedWidget.styleJson?.headerText || 'Discutez avec nous'}
                      </p>
                      <p className="text-[10px] opacity-90">
                        {selectedWidget.styleJson?.subHeaderText || 'Réponse en quelques minutes'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewOpen(false)}
                      className="text-white hover:opacity-80 font-bold"
                    >
                      ✕
                    </button>
                  </div>
                  <div className="p-3 bg-slate-50 space-y-2 max-h-48 overflow-y-auto">
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200 text-slate-800 leading-relaxed text-[11px]">
                      {selectedWidget.windowJson?.greetingMessage ||
                        'Bonjour ! Comment pouvons-nous vous aider ?'}
                    </div>
                  </div>
                  <div className="p-2.5 bg-white border-t border-slate-100 flex items-center gap-1.5">
                    <input
                      type="text"
                      placeholder="Votre message..."
                      className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] outline-none"
                    />
                    <button
                      type="button"
                      style={{
                        backgroundColor: selectedWidget.styleJson?.primaryColor || '#0d9488',
                      }}
                      className="h-7 w-7 rounded-lg text-white flex items-center justify-center shrink-0"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Launcher bubble */}
              <button
                type="button"
                onClick={() => setPreviewOpen(!previewOpen)}
                style={{ backgroundColor: selectedWidget.styleJson?.primaryColor || '#0d9488' }}
                className="absolute bottom-4 right-4 h-11 w-11 rounded-full text-white shadow-lg flex items-center justify-center hover:scale-105 transition"
              >
                <MessageSquare className="h-5 w-5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Obtenir le Code */}
      <Modal
        open={showCodeModal}
        onClose={() => setShowCodeModal(false)}
        title="Intégrer le Chat Widget"
        maxWidth="lg"
      >
        <div className="space-y-4 text-xs">
          <div className="flex border-b border-slate-200 gap-4">
            <button
              type="button"
              onClick={() => setCodeTab('SCRIPT')}
              className={`pb-2 font-bold transition ${
                codeTab === 'SCRIPT' ? 'border-b-2 border-teal-600 text-teal-800' : 'text-slate-500'
              }`}
            >
              1. Code Direct (Script HTML)
            </button>
            <button
              type="button"
              onClick={() => setCodeTab('GTM')}
              className={`pb-2 font-bold transition ${
                codeTab === 'GTM' ? 'border-b-2 border-teal-600 text-teal-800' : 'text-slate-500'
              }`}
            >
              2. Google Tag Manager (GTM)
            </button>
          </div>

          {codeTab === 'SCRIPT' ? (
            <div className="space-y-2">
              <p className="text-slate-600">
                Copiez et collez cette balise &lt;script&gt; juste avant la balise fermante
                &lt;/body&gt; de n&apos;importe quel site web ou tunnel de vente :
              </p>
              <div className="relative">
                <pre className="p-3.5 rounded-xl bg-slate-900 text-teal-300 font-mono text-[11px] overflow-x-auto">
                  {scriptTag}
                </pre>
                <button
                  type="button"
                  onClick={() => copyCode(scriptTag)}
                  className="absolute top-2 right-2 rounded-lg bg-teal-600 px-2.5 py-1 text-white font-bold text-[11px] flex items-center gap-1 hover:bg-teal-700"
                >
                  {copiedCode ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copiedCode ? 'Copié !' : 'Copier'}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-slate-600">
                Dans votre conteneur Google Tag Manager, créez une nouvelle balise de type{' '}
                <strong>HTML personnalisé</strong> et collez le bloc suivant déclenché sur
                &quot;Toutes les pages&quot; :
              </p>
              <div className="relative">
                <pre className="p-3.5 rounded-xl bg-slate-900 text-teal-300 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap">
                  {gtmTag}
                </pre>
                <button
                  type="button"
                  onClick={() => copyCode(gtmTag)}
                  className="absolute top-2 right-2 rounded-lg bg-teal-600 px-2.5 py-1 text-white font-bold text-[11px] flex items-center gap-1 hover:bg-teal-700"
                >
                  {copiedCode ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                  {copiedCode ? 'Copié !' : 'Copier'}
                </button>
              </div>
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => setShowCodeModal(false)}
              className="rounded-lg bg-slate-100 px-4 py-2 font-bold text-slate-700 hover:bg-slate-200"
            >
              Fermer
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
