'use client';

import React, { useState, useEffect } from 'react';
import { Bot, Settings2, ShieldAlert, Save, Sparkles, Loader2, CheckCircle2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { updateAISettings, type AISettingsPayload } from '@/app/actions/ai-settings';

export interface AIAgentSettingsProps {
  embedded?: boolean | undefined;
  organizationId?: string | undefined;
  initialSettings?:
    | {
        isAiEnabled?: boolean | undefined;
        isEnabled?: boolean | undefined;
        agentName?: string | undefined;
        tone?: ('CHALEUREUX' | 'PRO' | 'DIRECT') | undefined;
        objective?: ('PLAN_48H' | 'CALL' | 'FAQ') | undefined;
        customRules?: string | undefined;
      }
    | undefined;
  onSaved?: ((settings: unknown) => void) | undefined;
}

export default function AIAgentSettings({
  embedded = false,
  organizationId,
  initialSettings,
  onSaved,
}: AIAgentSettingsProps) {
  // États de configuration du distributeur
  const [isAiEnabled, setIsAiEnabled] = useState(
    initialSettings?.isAiEnabled ?? initialSettings?.isEnabled ?? false,
  );
  const [agentName, setAgentName] = useState(initialSettings?.agentName ?? 'Assistant Virtuel');
  const [tone, setTone] = useState<'CHALEUREUX' | 'PRO' | 'DIRECT'>(
    initialSettings?.tone ?? 'CHALEUREUX',
  );
  const [objective, setObjective] = useState<'PLAN_48H' | 'CALL' | 'FAQ'>(
    initialSettings?.objective ?? 'PLAN_48H',
  );
  const [customRules, setCustomRules] = useState(
    initialSettings?.customRules ??
      'Tutoyer le prospect. Ne jamais garantir de revenus financiers précis.',
  );

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; message: string } | null>(
    null,
  );

  // Chargement des paramètres distants si non injectés via les props
  useEffect(() => {
    let mounted = true;
    if (!initialSettings) {
      api<{
        ok: boolean;
        settings: {
          isEnabled: boolean;
          agentName: string;
          tone: 'CHALEUREUX' | 'PRO' | 'DIRECT';
          objective: 'PLAN_48H' | 'CALL' | 'FAQ';
          customRules: string;
        };
      }>('/api/syncrolum/ai/settings')
        .then((res) => {
          if (mounted && res?.settings) {
            setIsAiEnabled(res.settings.isEnabled);
            setAgentName(res.settings.agentName);
            setTone(res.settings.tone);
            setObjective(res.settings.objective);
            setCustomRules(res.settings.customRules);
          }
        })
        .catch(() => {
          // Utilise les valeurs par défaut locales si non initialisé
        });
    }
    return () => {
      mounted = false;
    };
  }, [initialSettings]);

  // Générateur dynamique du Prompt pour rassurer l'utilisateur en temps réel
  const generateSystemPromptPreview = () => {
    const toneText =
      tone === 'CHALEUREUX'
        ? 'amical, chaleureux et enthousiaste (utilise quelques emojis)'
        : tone === 'PRO'
          ? 'professionnel, poli et rassurant (vouvoiement de rigueur)'
          : 'direct, persuasif et orienté action';

    const objectiveText =
      objective === 'PLAN_48H'
        ? 'le pousser à cliquer sur le lien de son Plan 48h pour démarrer'
        : objective === 'CALL'
          ? 'le convaincre de réserver un appel téléphonique avec moi'
          : 'répondre à ses questions sur les produits';

    return `Tu es ${agentName || 'Assistant Virtuel'}, l'assistant de qualification. 
Ton ton doit être ${toneText}.
Ton objectif final dans cette conversation est de ${objectiveText}.
Règles strictes : ${customRules}`;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    const payload: AISettingsPayload = {
      isAiEnabled,
      agentName: agentName.trim() || 'Assistant Virtuel',
      tone,
      objective,
      customRules: customRules.trim(),
    };

    try {
      if (organizationId) {
        const res = await updateAISettings(organizationId, payload);
        if (!res.success) {
          throw new Error(res.error || 'Impossible de sauvegarder.');
        }
        setFeedback({
          kind: 'success',
          message: res.message || 'Configuration IA sauvegardée avec succès.',
        });
        if (onSaved) onSaved(res.data);
      } else {
        const res = await api<{ ok: boolean; settings: unknown }>('/api/syncrolum/ai/settings', {
          method: 'PATCH',
          body: payload,
        });
        setFeedback({
          kind: 'success',
          message: 'Configuration de l’Agent IA enregistrée avec succès !',
        });
        if (onSaved) onSaved(res.settings);
      }
    } catch (err) {
      const msg =
        err instanceof ApiError && err.code === 'VALIDATION_FAILED'
          ? 'Paramètres invalides. Vérifiez les champs saisis.'
          : err instanceof Error
            ? err.message
            : 'Impossible de sauvegarder la configuration.';
      setFeedback({ kind: 'error', message: msg });
    } finally {
      setSaving(false);
      window.setTimeout(() => setFeedback(null), 4000);
    }
  };

  return (
    <div
      className={embedded ? 'space-y-6 font-sans' : 'min-h-screen bg-gray-50 p-4 sm:p-8 font-sans'}
    >
      <div className={embedded ? 'space-y-6' : 'max-w-5xl mx-auto space-y-8'}>
        {/* Header avec Toggle Principal */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div>
            <h1 className="text-2xl font-black text-gray-900 tracking-tight flex items-center gap-3">
              <Bot className="text-blue-600" size={28} />
              Agent de Closing IA
            </h1>
            <p className="text-sm text-gray-500 mt-1">
              Configurez votre assistant virtuel autonome (Claude/DeepSeek) pour qualifier vos
              prospects 24/7.
            </p>
          </div>

          <div className="flex items-center gap-4 bg-gray-50 px-4 py-3 rounded-xl border border-gray-100">
            <span
              className={`text-sm font-bold ${isAiEnabled ? 'text-blue-600' : 'text-gray-400'}`}
            >
              {isAiEnabled ? 'Agent Actif' : 'Agent Désactivé'}
            </span>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                className="sr-only peer"
                checked={isAiEnabled}
                onChange={() => setIsAiEnabled(!isAiEnabled)}
              />
              <div className="w-14 h-7 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-100 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-blue-600"></div>
            </label>
          </div>
        </div>

        {/* Message de notification */}
        {feedback && (
          <div
            role="status"
            className={`flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium ${
              feedback.kind === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            {feedback.kind === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            ) : (
              <ShieldAlert className="h-4 w-4 text-red-600 shrink-0" />
            )}
            {feedback.message}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Colonne Gauche : Formulaire de Paramétrage */}
          <form onSubmit={handleSave} className="space-y-6">
            <div
              className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm space-y-5 transition-opacity"
              style={{ opacity: isAiEnabled ? 1 : 0.6 }}
            >
              <div className="flex items-center gap-2 mb-2">
                <Settings2 size={18} className="text-gray-400" />
                <h3 className="text-base font-bold text-gray-900">Personnalité</h3>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5">
                  Nom de l'Agent
                </label>
                <input
                  type="text"
                  value={agentName}
                  onChange={(e) => setAgentName(e.target.value)}
                  disabled={!isAiEnabled}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-50 transition-all disabled:cursor-not-allowed text-gray-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">
                    Ton de la voix
                  </label>
                  <select
                    value={tone}
                    onChange={(e) => setTone(e.target.value as 'CHALEUREUX' | 'PRO' | 'DIRECT')}
                    disabled={!isAiEnabled}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium focus:bg-white focus:border-blue-500 transition-all disabled:cursor-not-allowed text-gray-900"
                  >
                    <option value="CHALEUREUX">Chaleureux & Amical</option>
                    <option value="PRO">Professionnel & Formel</option>
                    <option value="DIRECT">Direct & Persuasif</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1.5">
                    Objectif Principal
                  </label>
                  <select
                    value={objective}
                    onChange={(e) => setObjective(e.target.value as 'PLAN_48H' | 'CALL' | 'FAQ')}
                    disabled={!isAiEnabled}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium focus:bg-white focus:border-blue-500 transition-all disabled:cursor-not-allowed text-gray-900"
                  >
                    <option value="PLAN_48H">Vendre le Plan 48h</option>
                    <option value="CALL">Générer un Appel</option>
                    <option value="FAQ">Répondre aux questions</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1.5 flex justify-between">
                  Règles sur-mesure
                  <span className="text-xs text-gray-400 font-normal">Directives strictes</span>
                </label>
                <textarea
                  value={customRules}
                  onChange={(e) => setCustomRules(e.target.value)}
                  disabled={!isAiEnabled}
                  placeholder="Ex: Ne mentionne jamais le nom de la société MLM avant d'avoir validé l'intérêt..."
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-medium focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-50 transition-all resize-none h-24 disabled:cursor-not-allowed text-gray-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={!isAiEnabled || saving}
              className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-blue-600 text-white font-black rounded-xl shadow-md hover:bg-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
              {saving ? 'Sauvegarde en cours...' : 'Sauvegarder la configuration'}
            </button>
          </form>

          {/* Colonne Droite : Le Cerveau en temps réel */}
          <div className="space-y-6">
            <div className="bg-gradient-to-br from-gray-900 to-gray-800 p-6 rounded-2xl shadow-xl text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/20 rounded-full blur-2xl -translate-y-1/2 translate-x-1/3" />

              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-4">
                  <Sparkles size={18} className="text-blue-400" />
                  <h3 className="text-base font-bold text-gray-100">Ce que l'IA va comprendre</h3>
                </div>

                <p className="text-sm text-gray-400 mb-3">
                  Voici les instructions exactes (le &quot;Prompt Système&quot;) qui seront envoyées
                  au modèle DeepSeek/Claude avant chaque réponse :
                </p>

                <div className="bg-black/40 border border-gray-700/50 rounded-xl p-4 font-mono text-xs text-emerald-400 whitespace-pre-wrap leading-relaxed">
                  {generateSystemPromptPreview()}
                </div>
              </div>
            </div>

            {/* Avertissement financier */}
            <div className="bg-orange-50 border border-orange-200 rounded-2xl p-5 flex gap-4">
              <ShieldAlert className="text-orange-500 shrink-0 mt-0.5" size={20} />
              <div>
                <h4 className="text-sm font-bold text-orange-800">Facturation au Token</h4>
                <p className="text-xs text-orange-700 mt-1 leading-relaxed">
                  Chaque message entrant traité par cet agent débitera votre Wallet d'environ{' '}
                  <strong>40 à 60 XOF</strong>. Si votre solde est insuffisant, l'agent se mettra en
                  pause automatiquement et les messages apparaîtront dans votre CRM pour une réponse
                  manuelle.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
