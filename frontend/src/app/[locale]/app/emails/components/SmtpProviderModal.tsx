'use client';

import { useState, useEffect, useCallback } from 'react';
import { Server, Plus, Copy, Check, Trash2, Loader2, X, Key } from 'lucide-react';

export interface SmtpCredentialItem {
  id: string;
  name: string;
  username: string;
  allowedDomainId: string | null;
  isActive: boolean;
  lastUsedAt: string | null;
  createdAt: string;
}

export function SmtpProviderModal({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const [credentials, setCredentials] = useState<SmtpCredentialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [name, setName] = useState('');
  const [generating, setGenerating] = useState(false);
  const [newPassword, setNewPassword] = useState<string | null>(null);
  const [newUsername, setNewUsername] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const loadCredentials = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/syncrolum/emails/smtp-credentials');
      if (res.ok) {
        const d = await res.json();
        setCredentials(d.credentials || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) void loadCredentials();
  }, [isOpen, loadCredentials]);

  const handleCopy = (val: string, key: string) => {
    navigator.clipboard.writeText(val);
    setCopiedField(key);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setGenerating(true);
    try {
      const res = await fetch('/api/syncrolum/emails/smtp-credentials', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        const d = await res.json();
        setNewUsername(d.credential.username);
        setNewPassword(d.clearPassword);
        setName('');
        void loadCredentials();
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Voulez-vous révoquer définitivement ces identifiants SMTP ?')) return;
    try {
      await fetch(`/api/syncrolum/emails/smtp-credentials?id=${id}`, { method: 'DELETE' });
      void loadCredentials();
    } catch {
      alert('Erreur lors de la suppression');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-6 animate-in fade-in zoom-in-95 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Server className="w-5 h-5 text-indigo-600" />
              Identifiants Fournisseur SMTP Syncrolum
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Connectez WordPress, WooCommerce, n8n, Make ou vos applications personnalisées.
            </p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 space-y-5 pr-1">
          {/* Paramètres Serveur Standards */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-[11px] font-bold text-slate-400 block">Hôte (Host)</span>
              <span className="font-mono font-bold text-slate-800">smtp.syncrolum.com</span>
            </div>
            <div>
              <span className="text-[11px] font-bold text-slate-400 block">Port STARTTLS</span>
              <span className="font-mono font-bold text-slate-800">587</span>
            </div>
            <div>
              <span className="text-[11px] font-bold text-slate-400 block">Port SSL/TLS</span>
              <span className="font-mono font-bold text-slate-800">465</span>
            </div>
            <div>
              <span className="text-[11px] font-bold text-slate-400 block">Chiffrement</span>
              <span className="font-bold text-emerald-600">TLS 1.3 / SSL</span>
            </div>
          </div>

          {/* Mot de passe nouvellement généré (affiché une seule fois) */}
          {newPassword && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs space-y-3">
              <div className="flex items-center justify-between font-bold text-amber-900">
                <span className="flex items-center gap-1.5">
                  <Key className="w-4 h-4 text-amber-600" /> Nouveaux identifiants générés avec
                  succès
                </span>
                <span className="text-[10px] uppercase bg-amber-200 text-amber-800 px-2 py-0.5 rounded font-black">
                  À copier maintenant
                </span>
              </div>
              <p className="text-[11px] text-amber-800">
                Le mot de passe ne sera plus jamais réaffiché. Copiez-le dès maintenant dans votre
                configuration.
              </p>
              <div className="space-y-2">
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-amber-200 font-mono">
                  <span>Username: {newUsername}</span>
                  <button
                    onClick={() => handleCopy(newUsername || '', 'user')}
                    className="text-amber-700 hover:text-amber-900 p-1"
                  >
                    {copiedField === 'user' ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-between p-2 rounded-lg bg-white border border-amber-200 font-mono">
                  <span>Password: {newPassword}</span>
                  <button
                    onClick={() => handleCopy(newPassword, 'pass')}
                    className="text-amber-700 hover:text-amber-900 p-1"
                  >
                    {copiedField === 'pass' ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Formulaire de génération rapide */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800 uppercase">
              Clés d&apos;accès actives
            </span>
            <button
              onClick={() => setIsGenerateOpen(!isGenerateOpen)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> + Créer des identifiants
            </button>
          </div>

          {isGenerateOpen && (
            <form
              onSubmit={handleGenerate}
              className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/50 space-y-3 text-xs"
            >
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Nom descriptif de l&apos;application *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex : WordPress Boutique WooCommerce, n8n Workflow"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-medium"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsGenerateOpen(false)}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 font-bold hover:bg-white"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={generating}
                  className="px-4 py-1.5 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 flex items-center gap-1"
                >
                  {generating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Générer</span>
                </button>
              </div>
            </form>
          )}

          {/* Liste des identifiants existants */}
          {loading ? (
            <div className="py-8 text-center text-slate-400">
              <Loader2 className="w-5 h-5 animate-spin mx-auto mb-1 text-indigo-600" />
              Chargement des identifiants...
            </div>
          ) : credentials.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 border border-slate-100 rounded-xl bg-slate-50">
              Aucun identifiant SMTP dédié généré. Cliquez sur le bouton ci-dessus pour connecter
              une application tierce.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {credentials.map((cred) => (
                <div
                  key={cred.id}
                  className="p-3.5 flex items-center justify-between text-xs hover:bg-slate-50"
                >
                  <div>
                    <h5 className="font-bold text-slate-900">{cred.name}</h5>
                    <p className="font-mono text-slate-500 text-[11px] mt-0.5">{cred.username}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[10px] text-slate-400 font-medium">
                      Créé le {new Date(cred.createdAt).toLocaleDateString('fr-FR')}
                    </span>
                    <button
                      onClick={() => handleDelete(cred.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition"
                      title="Révoquer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
