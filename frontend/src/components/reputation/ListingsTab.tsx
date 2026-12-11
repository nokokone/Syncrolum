'use client';

import { useState } from 'react';
import {
  Globe,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Clock,
  RefreshCw,
  Star,
  Link as LinkIcon,
  Loader2,
  Check,
} from 'lucide-react';
import { api } from '@/lib/api';

export interface ListingItem {
  id: string;
  platform: 'GOOGLE' | 'FACEBOOK' | 'TRUSTPILOT' | 'YELP' | 'TRIPADVISOR';
  status: 'CONNECTED' | 'DISCONNECTED' | 'PENDING_VERIFICATION';
  url: string | null;
  rating: number | null;
  reviewCount: number | null;
  lastSyncedAt: string | null;
}

interface Props {
  listings: ListingItem[];
  loading: boolean;
  onReload: () => void;
}

export function ListingsTab({ listings, loading, onReload }: Props) {
  const [editingPlatform, setEditingPlatform] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [saving, setSaving] = useState(false);

  const platformMeta: Record<string, { name: string; desc: string; iconUrl: string }> = {
    GOOGLE: {
      name: 'Google Business Profile',
      desc: 'La plateforme n°1 pour le référencement local et Google Maps.',
      iconUrl: 'https://www.google.com/favicon.ico',
    },
    FACEBOOK: {
      name: 'Facebook Recommandations',
      desc: 'Avis et recommandations de votre communauté sur votre page Facebook.',
      iconUrl: 'https://www.facebook.com/favicon.ico',
    },
    TRUSTPILOT: {
      name: 'Trustpilot',
      desc: 'Plateforme d’avis ouverts reconnue pour la confiance e-commerce.',
      iconUrl: 'https://www.trustpilot.com/favicon.ico',
    },
    YELP: {
      name: 'Yelp',
      desc: 'Recommandations pour commerces, restaurants et prestataires de services.',
      iconUrl: 'https://www.yelp.com/favicon.ico',
    },
    TRIPADVISOR: {
      name: 'TripAdvisor',
      desc: 'Idéal pour les établissements hôteliers, restauration et activités.',
      iconUrl: 'https://www.tripadvisor.com/favicon.ico',
    },
  };

  async function handleSaveConnection(platform: string) {
    setSaving(true);
    try {
      await api('/api/syncrolum/reputation/listings', {
        method: 'PATCH',
        body: JSON.stringify({
          platform,
          status: urlInput.trim() ? 'CONNECTED' : 'DISCONNECTED',
          url: urlInput.trim() || null,
        }),
      });
      setEditingPlatform(null);
      setUrlInput('');
      onReload();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Annuaires & Plateformes d'avis connectées
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Synchronisez vos profils d'avis majeurs pour centraliser et afficher vos preuves
            sociales partout.
          </p>
        </div>
        <button
          type="button"
          onClick={onReload}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition-colors self-start"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Actualiser les données
        </button>
      </div>

      {/* Grille des plateformes */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {listings.map((l) => {
          const meta = platformMeta[l.platform] || {
            name: l.platform,
            desc: '',
            iconUrl: '',
          };
          const isEditing = editingPlatform === l.platform;

          return (
            <div
              key={l.id}
              className={`rounded-2xl border p-5 bg-white transition-all flex flex-col justify-between ${
                l.status === 'CONNECTED' ? 'border-teal-200 shadow-sm' : 'border-slate-200'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden">
                      {meta.iconUrl ? (
                        <img
                          src={meta.iconUrl}
                          alt={meta.name}
                          className="w-4 h-4 object-contain"
                          onError={(e) => {
                            (e.target as HTMLElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <Globe className="w-4 h-4 text-slate-400" />
                      )}
                    </div>
                    <div>
                      <h3 className="font-bold text-xs text-slate-900">{meta.name}</h3>
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          l.status === 'CONNECTED'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {l.status === 'CONNECTED' ? (
                          <>
                            <CheckCircle2 className="w-2.5 h-2.5 text-emerald-600" />
                            Connecté
                          </>
                        ) : (
                          'Non connecté'
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-slate-500 leading-relaxed">{meta.desc}</p>

                {l.status === 'CONNECTED' && (
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                    <div className="flex items-center gap-1 text-amber-500 font-bold">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{l.rating || 4.9}</span>
                    </div>
                    <span className="text-slate-500">{l.reviewCount || 12} avis enregistrés</span>
                  </div>
                )}

                {isEditing ? (
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <label className="block text-[11px] font-semibold text-slate-700">
                      URL de votre fiche publique :
                    </label>
                    <input
                      type="url"
                      value={urlInput}
                      onChange={(e) => setUrlInput(e.target.value)}
                      placeholder="https://..."
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingPlatform(null)}
                        className="px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-100 rounded"
                      >
                        Annuler
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveConnection(l.platform)}
                        disabled={saving}
                        className="px-3 py-1 text-xs font-semibold bg-teal-600 text-white rounded hover:bg-teal-700"
                      >
                        {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Enregistrer'}
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>

              {!isEditing && (
                <div className="pt-4 mt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  {l.url ? (
                    <a
                      href={l.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-teal-600 hover:underline text-[11px]"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Voir le profil
                    </a>
                  ) : (
                    <span className="text-[11px] text-slate-400">Aucun lien défini</span>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setEditingPlatform(l.platform);
                      setUrlInput(l.url || '');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-teal-700 px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
                  >
                    <LinkIcon className="w-3 h-3" />
                    {l.status === 'CONNECTED' ? 'Modifier le lien' : 'Connecter'}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
