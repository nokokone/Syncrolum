'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Target,
  Plus,
  Search,
  Sparkles,
  ExternalLink,
  Building2,
  Phone,
  Mail,
  MapPin,
  CheckCircle2,
  TrendingUp,
  ArrowRight,
  Loader2,
  X,
  FileText,
} from 'lucide-react';

export default function AgencyProspectingPage() {
  const [prospects, setProspects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Modal: New Prospect
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    businessName: '',
    contactFirstName: '',
    contactLastName: '',
    email: '',
    phone: '',
    city: 'Abidjan',
    country: 'Côte d’Ivoire',
    website: '',
  });
  const [submitting, setSubmitting] = useState(false);

  async function loadProspects() {
    setLoading(true);
    try {
      const res = await fetch(`/api/syncrolum/agency/prospecting?search=${encodeURIComponent(search)}`);
      if (res.ok) {
        const json = await res.json();
        setProspects(json.prospects || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProspects();
  }, [search]);

  async function handleCreateProspect(e: React.FormEvent) {
    e.preventDefault();
    if (!form.businessName.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/syncrolum/agency/prospecting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setModalOpen(false);
        setForm({
          businessName: '',
          contactFirstName: '',
          contactLastName: '',
          email: '',
          phone: '',
          city: 'Abidjan',
          country: 'Côte d’Ivoire',
          website: '',
        });
        loadProspects();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConvert(prospectId: string) {
    if (!confirm('Convertir ce prospect en sous-compte client réel ?')) return;
    try {
      const res = await fetch(`/api/syncrolum/agency/prospecting/${prospectId}/convert`, {
        method: 'POST',
      });
      if (res.ok) {
        const json = await res.json();
        window.location.href = `/fr/agency/sub-accounts/${json.subAccount.id}`;
      }
    } catch (e) {
      console.error(e);
    }
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Moteur de Prospection & Audits Marketing
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Générez des rapports d'audit web à fort impact pour convertir vos leads en clients d’agence fidèles.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-teal-700 transition"
        >
          <Plus className="h-4 w-4" />
          + Nouveau Prospect & Audit
        </button>
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
        <Search className="h-4 w-4 text-slate-400 ml-1" />
        <input
          type="text"
          placeholder="Rechercher par nom d'entreprise, ville ou email..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
        />
      </div>

      {/* Prospects Grid */}
      {loading ? (
        <div className="flex h-64 items-center justify-center text-slate-400">
          <Loader2 className="h-6 w-6 animate-spin text-teal-600 mr-2" />
          <span className="text-xs">Chargement des prospects...</span>
        </div>
      ) : prospects.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white p-12 text-center space-y-3">
          <Target className="h-10 w-10 text-teal-600 mx-auto" />
          <h3 className="text-sm font-bold text-slate-900">Aucun prospect enregistré</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Ajoutez votre premier prospect pour générer automatiquement son rapport d'audit marketing en ligne.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
          >
            <Plus className="h-3.5 w-3.5" /> Ajouter un prospect
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {prospects.map((p) => {
            const latestAudit = p.auditReports?.[0];
            const isWon = p.status === 'CLOSED_WON';

            return (
              <div
                key={p.id}
                className="relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:border-teal-400 hover:shadow-md transition"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{p.businessName}</h3>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="h-3 w-3 text-slate-400" />
                        {p.city}, {p.country}
                      </p>
                    </div>

                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        isWon
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-teal-50 text-teal-700 border border-teal-200'
                      }`}
                    >
                      {isWon ? 'Client Gagné' : `${p.conversionScore}% probabilité`}
                    </span>
                  </div>

                  {/* Audit Score Pill */}
                  <div className="mt-4 rounded-xl bg-slate-50 p-3 border border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400">Score de Santé Web</span>
                      <p className="text-base font-bold text-teal-700">
                        {latestAudit?.onlineHealthScore || 70} / 100
                      </p>
                    </div>
                    <Link
                      href={`/fr/agency/prospecting/${p.id}/audit`}
                      className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:text-teal-700 border border-slate-200 shadow-2xs"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                      Voir rapport
                    </Link>
                  </div>

                  {p.phone && (
                    <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-3">
                      <Phone className="h-3.5 w-3.5 text-slate-400" /> {p.phone}
                    </p>
                  )}
                  {p.email && (
                    <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-1 truncate">
                      <Mail className="h-3.5 w-3.5 text-slate-400" /> {p.email}
                    </p>
                  )}
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <Link
                    href={`/fr/agency/prospecting/${p.id}/audit`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 transition"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Audit Web
                  </Link>

                  {!isWon && (
                    <button
                      type="button"
                      onClick={() => handleConvert(p.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700 transition shadow-sm"
                    >
                      <Building2 className="h-3.5 w-3.5" />
                      Convertir
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: New Prospect */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Ajouter un Prospect</h2>
                <p className="text-[11px] text-slate-500">
                  L'audit marketing sera automatiquement généré en arrière-plan.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateProspect} className="p-6 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nom de l'entreprise *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Hôtel Palm Club Abidjan"
                  value={form.businessName}
                  onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Prénom contact
                  </label>
                  <input
                    type="text"
                    value={form.contactFirstName}
                    onChange={(e) => setForm({ ...form, contactFirstName: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Nom contact
                  </label>
                  <input
                    type="text"
                    value={form.contactLastName}
                    onChange={(e) => setForm({ ...form, contactLastName: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Téléphone
                  </label>
                  <input
                    type="tel"
                    placeholder="+225..."
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Site Web du prospect (Optionnel)
                </label>
                <input
                  type="url"
                  placeholder="https://..."
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs text-slate-600 hover:bg-slate-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Créer & Lancer l'Audit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
