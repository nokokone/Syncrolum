'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Phone,
  PhoneCall,
  PhoneIncoming,
  Plus,
  Play,
  Square,
  Volume2,
  Trash2,
  Pencil,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Mic,
  Activity,
  Sparkles,
  X,
  Radio,
  Clock,
  Shield,
} from 'lucide-react';

interface VoiceAgent {
  id: string;
  name: string;
  greetingMessage: string;
  voiceProfile: string;
  language: string;
  phoneNumber?: string | null;
  isActive: boolean;
  createdAt: string;
}

interface CallSimulation {
  callId: string;
  status: string;
  agentName: string;
  voiceProfile: string;
  language: string;
  greetingMessage: string;
  userSpeech: string;
  aiResponse: string;
  latencyMs: number;
}

const VOICE_PROFILES = [
  { id: 'Alloy', label: 'Alloy (Neutre & Polyvalent)' },
  { id: 'Echo', label: 'Echo (Chaleureux & Posé)' },
  { id: 'Fable', label: 'Fable (Expressif & Dynamique)' },
  { id: 'Onyx', label: 'Onyx (Grave & Autoritaire)' },
  { id: 'Nova', label: 'Nova (Énergique & Bienveillant)' },
  { id: 'Shimmer', label: 'Shimmer (Clair & Mélodieux)' },
];

export default function VoiceAgentsView() {
  const [voiceAgents, setVoiceAgents] = useState<VoiceAgent[]>([]);
  const [loading, setLoading] = useState(true);

  // Modale création/édition
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<VoiceAgent | null>(null);
  const [name, setName] = useState('');
  const [greetingMessage, setGreetingMessage] = useState('');
  const [voiceProfile, setVoiceProfile] = useState('Alloy');
  const [language, setLanguage] = useState('fr-FR');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  // Modale de simulation d'appel
  const [simulatingAgent, setSimulatingAgent] = useState<VoiceAgent | null>(null);
  const [userSpeech, setUserSpeech] = useState(
    'Bonjour, est-il possible de fixer un rendez-vous avec un conseiller ?',
  );
  const [simulationResult, setSimulationResult] = useState<CallSimulation | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [callActive, setCallActive] = useState(false);

  const fetchVoiceAgents = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/syncrolum/ai-agents/voice-agents');
      if (res.ok) {
        const data = await res.json();
        setVoiceAgents(data.voiceAgents || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchVoiceAgents();
  }, [fetchVoiceAgents]);

  const handleOpenModal = (agent?: VoiceAgent) => {
    if (agent) {
      setEditingAgent(agent);
      setName(agent.name);
      setGreetingMessage(agent.greetingMessage);
      setVoiceProfile(agent.voiceProfile);
      setLanguage(agent.language);
      setPhoneNumber(agent.phoneNumber || '');
      setIsActive(agent.isActive);
    } else {
      setEditingAgent(null);
      setName('');
      setGreetingMessage(
        "Bonjour et bienvenue chez Syncrolum ! Comment puis-je vous orienter aujourd'hui ?",
      );
      setVoiceProfile('Alloy');
      setLanguage('fr-FR');
      setPhoneNumber('+225 07 ');
      setIsActive(true);
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !greetingMessage.trim()) return;
    setSaving(true);
    try {
      const payload = {
        name,
        greetingMessage,
        voiceProfile,
        language,
        phoneNumber: phoneNumber.trim() || null,
        isActive,
      };

      if (editingAgent) {
        const res = await fetch(`/api/syncrolum/ai-agents/voice-agents/${editingAgent.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          setIsModalOpen(false);
          void fetchVoiceAgents();
        }
      } else {
        const res = await fetch('/api/syncrolum/ai-agents/voice-agents', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          setIsModalOpen(false);
          void fetchVoiceAgents();
        }
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer cet agent vocal ?')) return;
    try {
      const res = await fetch(`/api/syncrolum/ai-agents/voice-agents/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setVoiceAgents((prev) => prev.filter((a) => a.id !== id));
      }
    } catch {
      alert('Erreur lors de la suppression');
    }
  };

  const handleStartCallSimulation = async (agent: VoiceAgent) => {
    setSimulatingAgent(agent);
    setSimulationResult(null);
    setCallActive(true);
    setSimulating(true);
    try {
      const res = await fetch('/api/syncrolum/ai-agents/voice-agents/simulate-call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agentId: agent.id,
          userSpeech,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setSimulationResult(data.simulation);
      }
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Parcours de Démarrage Guidé (3 Étapes) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <PhoneCall className="w-5 h-5 text-teal-600" />
              <span>Démarrage Guidé : Vos Agents Vocaux IA (Voice AI)</span>
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Configurez des agents capables de décrocher le téléphone, répondre courtoisement en
              français et planifier des RDV.
            </p>
          </div>
          <button
            onClick={() => handleOpenModal()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ Créer un agent vocal</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-teal-700">Étape 1</span>
              <CheckCircle2 className="w-4 h-4 text-teal-600" />
            </div>
            <h3 className="text-xs font-bold text-slate-900">1. Créer votre agent vocal</h3>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Choisissez le timbre de voix (Alloy, Nova, Echo) et formulez le message d&apos;accueil
              téléphonique.
            </p>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-teal-700">Étape 2</span>
              <Mic className="w-4 h-4 text-teal-600" />
            </div>
            <h3 className="text-xs font-bold text-slate-900">2. Tester en appel simulé</h3>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Vérifiez la latence (inférieure à 400 ms) et la fluidité de réponse grâce au
              simulateur d&apos;appel intégré.
            </p>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200/80 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-teal-700">Étape 3</span>
              <Phone className="w-4 h-4 text-teal-600" />
            </div>
            <h3 className="text-xs font-bold text-slate-900">
              3. Assigner un numéro & passer en direct
            </h3>
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Rattachez un numéro VoIP/SIP ou mobile pour router vos appels entrants 24h/24 sans
              interruption.
            </p>
          </div>
        </div>
      </div>

      {/* Liste des Agents Vocaux */}
      {loading ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-slate-500">
          <Loader2 className="w-6 h-6 animate-spin text-teal-600 mx-auto mb-2" />
          Chargement de vos agents vocaux...
        </div>
      ) : voiceAgents.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center">
          <Phone className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-800">Aucun agent vocal configuré</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Automatisez vos réceptions d&apos;appels et ne manquez plus aucun prospect avec votre
            premier agent vocal IA.
          </p>
          <button
            onClick={() => handleOpenModal()}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Créer mon premier agent vocal</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {voiceAgents.map((agent) => (
            <div
              key={agent.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-teal-300 hover:shadow-md transition flex flex-col justify-between group"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-teal-50 border border-teal-200 text-teal-700">
                      <Volume2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 group-hover:text-teal-700 transition">
                        {agent.name}
                      </h4>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                          {agent.voiceProfile}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {agent.language}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition">
                    <button
                      onClick={() => handleOpenModal(agent)}
                      className="p-1 text-slate-400 hover:text-teal-600 rounded-lg hover:bg-slate-50 transition"
                      title="Modifier"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(agent.id)}
                      className="p-1 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-50 transition"
                      title="Supprimer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="bg-slate-50 rounded-xl p-3 text-xs text-slate-600 border border-slate-100 space-y-1">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">
                    Message d&apos;accueil téléphonique
                  </span>
                  <p className="line-clamp-2 italic text-slate-700">
                    &quot;{agent.greetingMessage}&quot;
                  </p>
                </div>

                {agent.phoneNumber && (
                  <div className="text-xs text-slate-500 flex items-center gap-1.5 font-mono">
                    <Phone className="w-3.5 h-3.5 text-teal-600" />
                    <span>{agent.phoneNumber}</span>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    agent.isActive
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {agent.isActive ? 'En service 24/7' : 'En pause'}
                </span>

                <button
                  onClick={() => handleStartCallSimulation(agent)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 text-xs font-bold transition cursor-pointer"
                >
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>Tester l&apos;appel</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modale Simulateur d'Appel Vocal */}
      {simulatingAgent && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
                <h3 className="text-sm font-bold text-slate-900">
                  Simulation d&apos;Appel Téléphonique
                </h3>
              </div>
              <button
                onClick={() => {
                  setSimulatingAgent(null);
                  setCallActive(false);
                }}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Téléphone / Écran d'appel */}
            <div className="bg-slate-950 text-white rounded-2xl p-6 text-center space-y-4 shadow-inner">
              <div className="w-16 h-16 rounded-full bg-teal-500/20 border border-teal-500/40 text-teal-400 mx-auto flex items-center justify-center animate-pulse">
                <Volume2 className="w-8 h-8" />
              </div>
              <div>
                <h4 className="text-base font-bold text-white">{simulatingAgent.name}</h4>
                <div className="text-xs text-teal-400 font-mono mt-0.5">
                  Voix : {simulatingAgent.voiceProfile} • En communication
                </div>
              </div>

              {/* Ondes sonores simulées */}
              <div className="flex items-center justify-center gap-1 h-8">
                {[40, 70, 90, 50, 100, 60, 80, 45, 95, 65].map((h, i) => (
                  <div
                    key={i}
                    className="w-1 rounded-full bg-teal-400 animate-pulse"
                    style={{ height: `${h}%`, animationDelay: `${i * 100}ms` }}
                  />
                ))}
              </div>
            </div>

            {/* Formulaire de parole utilisateur */}
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Parole de l&apos;interlocuteur (Prospect)
                </label>
                <input
                  type="text"
                  value={userSpeech}
                  onChange={(e) => setUserSpeech(e.target.value)}
                  placeholder="Posez une question à l'agent vocal..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <button
                type="button"
                disabled={simulating}
                onClick={() => handleStartCallSimulation(simulatingAgent)}
                className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {simulating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Mic className="w-3.5 h-3.5" />
                )}
                <span>{simulating ? 'Synthèse en cours...' : 'Envoyer la réplique vocale'}</span>
              </button>
            </div>

            {/* Transcription et Latence */}
            {simulationResult && (
              <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-xs space-y-2">
                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <span className="font-bold uppercase tracking-wider text-teal-700">
                    Transcription directe
                  </span>
                  <span className="font-mono bg-teal-50 text-teal-700 px-1.5 py-0.5 rounded border border-teal-200">
                    Latence : {simulationResult.latencyMs} ms
                  </span>
                </div>
                <div className="text-slate-800 leading-relaxed font-medium">
                  {simulationResult.aiResponse}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modale Création / Édition Agent Vocal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {editingAgent ? "Modifier l'agent vocal" : 'Nouvel Agent Vocal IA'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Nom de l&apos;agent vocal *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Standardiste Commerciale Abidjan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Timbre de voix</label>
                  <select
                    value={voiceProfile}
                    onChange={(e) => setVoiceProfile(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                  >
                    {VOICE_PROFILES.map((vp) => (
                      <option key={vp.id} value={vp.id}>
                        {vp.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Langue principale</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                  >
                    <option value="fr-FR">Français (France / Afrique)</option>
                    <option value="en-US">English (US)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Numéro de téléphone assigné (optionnel)
                </label>
                <input
                  type="text"
                  placeholder="+225 07 00 00 00 00"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 font-mono"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Message d&apos;accueil téléphonique *
                </label>
                <textarea
                  rows={3}
                  required
                  value={greetingMessage}
                  onChange={(e) => setGreetingMessage(e.target.value)}
                  placeholder="Bonjour et bienvenue chez Syncrolum..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-teal-500 text-xs"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="voiceActiveCheck"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="w-4 h-4 text-teal-600 rounded border-slate-300 focus:ring-teal-500 cursor-pointer"
                />
                <label
                  htmlFor="voiceActiveCheck"
                  className="font-bold text-slate-700 cursor-pointer"
                >
                  Activer immédiatement cet agent vocal pour recevoir des appels
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 font-bold cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingAgent ? 'Mettre à jour' : "Créer l'agent vocal"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
