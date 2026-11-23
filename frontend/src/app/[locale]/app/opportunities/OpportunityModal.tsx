'use client';

import { useState, useEffect } from 'react';
import { X, User, Tag, Search, Trash2, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import type { OpportunityItem } from './OpportunityCard';

interface PipelineItem {
  id: string;
  name: string;
  stages: Array<{ id: string; name: string; color: string; position: number }>;
}

interface OpportunityModalProps {
  open: boolean;
  onClose: () => void;
  opportunity?: OpportunityItem | null;
  pipelines: PipelineItem[];
  defaultPipelineId?: string;
  defaultStageId?: string;
  onSaved: () => void;
  onDeleted?: (id: string) => void;
}

export function OpportunityModal({
  open,
  onClose,
  opportunity,
  pipelines,
  defaultPipelineId,
  defaultStageId,
  onSaved,
  onDeleted,
}: OpportunityModalProps) {
  const [pipelineId, setPipelineId] = useState(defaultPipelineId || '');
  const [stageId, setStageId] = useState(defaultStageId || '');
  const [name, setName] = useState('');
  const [value, setValue] = useState<number>(0);
  const [currency, setCurrency] = useState('XOF');
  const [status, setStatus] = useState<'OPEN' | 'WON' | 'LOST' | 'ABANDONED'>('OPEN');
  const [lostReason, setLostReason] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [source, setSource] = useState('Prospection');
  const [expectedCloseAt, setExpectedCloseAt] = useState('');
  const [notes, setNotes] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [newTagInput, setNewTagInput] = useState('');

  // Contact lookup state
  const [contactId, setContactId] = useState<string | null>(null);
  const [selectedContactLabel, setSelectedContactLabel] = useState<string>('');
  const [contactSearchQuery, setContactSearchQuery] = useState('');
  const [contactResults, setContactResults] = useState<
    Array<{ id: string; firstName?: string; lastName?: string; email?: string; company?: string }>
  >([]);
  const [isSearchingContacts, setIsSearchingContacts] = useState(false);
  const [showContactDropdown, setShowContactDropdown] = useState(false);

  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Synchronisation lors de l'ouverture
  useEffect(() => {
    if (opportunity) {
      setName(opportunity.name || '');
      setValue(opportunity.value || 0);
      setCurrency(opportunity.currency || 'XOF');
      setStatus(opportunity.status || 'OPEN');
      setLostReason(opportunity.lostReason || '');
      setBusinessName(opportunity.businessName || '');
      setSource(opportunity.source || 'Prospection');
      setExpectedCloseAt(
        opportunity.expectedCloseAt
          ? (new Date(opportunity.expectedCloseAt).toISOString().split('T')[0] ?? '')
          : '',
      );
      setNotes(opportunity.notes || '');

      const parsedTags = Array.isArray(opportunity.tags)
        ? opportunity.tags
        : typeof opportunity.tags === 'string'
          ? (opportunity.tags as string)
              .split(',')
              .map((t) => t.trim())
              .filter(Boolean)
          : [];
      setTags(parsedTags);

      if (opportunity.contact) {
        setContactId(opportunity.contact.id);
        const lbl =
          `${opportunity.contact.firstName || ''} ${opportunity.contact.lastName || ''}`.trim() ||
          opportunity.contact.email ||
          'Contact';
        setSelectedContactLabel(lbl);
      } else {
        setContactId(null);
        setSelectedContactLabel('');
      }

      setPipelineId(opportunity.pipelineId || defaultPipelineId || pipelines[0]?.id || '');
      setStageId(opportunity.stageId || defaultStageId || '');
    } else {
      // New opportunity
      setName('');
      setValue(0);
      setCurrency('XOF');
      setStatus('OPEN');
      setLostReason('');
      setBusinessName('');
      setSource('Prospection');
      setExpectedCloseAt('');
      setNotes('');
      setTags([]);
      setContactId(null);
      setSelectedContactLabel('');
      setContactSearchQuery('');

      const pId = defaultPipelineId || pipelines[0]?.id || '';
      setPipelineId(pId);
      const currentPip = pipelines.find((p) => p.id === pId);
      setStageId(defaultStageId || currentPip?.stages[0]?.id || '');
    }
    setErrorMsg('');
  }, [opportunity, open, defaultPipelineId, defaultStageId, pipelines]);

  // Update stages when pipeline changes
  const activePipeline = pipelines.find((p) => p.id === pipelineId);
  const stages = activePipeline?.stages || [];

  useEffect(() => {
    if (stages.length > 0 && !stages.some((s) => s.id === stageId)) {
      setStageId(stages[0]?.id || '');
    }
  }, [pipelineId, stages, stageId]);

  // Debounced contact search
  useEffect(() => {
    if (!contactSearchQuery || contactSearchQuery.trim().length < 2) {
      setContactResults([]);
      setIsSearchingContacts(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearchingContacts(true);
      try {
        const res = await api.get<{
          contacts?: Array<{
            id: string;
            firstName?: string;
            lastName?: string;
            email?: string;
            company?: string;
          }>;
          items?: Array<{
            id: string;
            firstName?: string;
            lastName?: string;
            email?: string;
            company?: string;
          }>;
        }>(`/api/syncrolum/contacts?search=${encodeURIComponent(contactSearchQuery)}&limit=8`);

        const found = res?.contacts || res?.items || [];
        setContactResults(found);
      } catch {
        setContactResults([]);
      } finally {
        setIsSearchingContacts(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [contactSearchQuery]);

  if (!open) return null;

  const handleAddTag = () => {
    if (!newTagInput.trim()) return;
    if (!tags.includes(newTagInput.trim())) {
      setTags([...tags, newTagInput.trim()]);
    }
    setNewTagInput('');
  };

  const handleRemoveTag = (index: number) => {
    setTags(tags.filter((_, i) => i !== index));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg("Veuillez renseigner le nom de l'opportunité.");
      return;
    }

    setIsSaving(true);
    setErrorMsg('');

    try {
      const payload = {
        name: name.trim(),
        pipelineId,
        stageId,
        contactId,
        value: Number(value) || 0,
        currency,
        status,
        lostReason: status === 'LOST' ? lostReason : null,
        businessName: businessName.trim() || null,
        source: source.trim() || null,
        tags,
        expectedCloseAt: expectedCloseAt ? new Date(expectedCloseAt).toISOString() : null,
        notes: notes.trim() || null,
      };

      if (opportunity) {
        // PATCH
        await api.patch(`/api/syncrolum/opportunities/${opportunity.id}`, payload);
      } else {
        // POST
        await api.post('/api/syncrolum/opportunities', payload);
      }

      onSaved();
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur lors de la sauvegarde');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!opportunity) return;
    if (!confirm('Confirmez-vous la suppression définitive de cette opportunité ?')) return;

    setIsDeleting(true);
    try {
      await api.delete(`/api/syncrolum/opportunities/${opportunity.id}`);
      if (onDeleted) onDeleted(opportunity.id);
      onSaved();
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Erreur lors de la suppression');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-in fade-in zoom-in-95 duration-200"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">
              {opportunity ? "Modifier l'opportunité" : 'Ajouter une opportunité'}
            </h3>
            <p className="text-xs text-slate-500">
              Renseignez les détails commerciaux et associez un contact
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body form */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4">
          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
              {errorMsg}
            </div>
          )}

          {/* Nom de l'opportunité */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nom de l'opportunité *
            </label>
            <input
              type="text"
              required
              placeholder="Ex: Contrat Partenaire Gold, Pack Démarrage MLM..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>

          {/* Pipeline & Étape */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Pipeline</label>
              <select
                value={pipelineId}
                onChange={(e) => setPipelineId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 bg-white"
              >
                {pipelines.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Étape</label>
              <select
                value={stageId}
                onChange={(e) => setStageId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 bg-white"
              >
                {stages.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Montant & Devise & Statut */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Valeur / Montant
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={value}
                onChange={(e) => setValue(parseFloat(e.target.value) || 0)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Devise</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 bg-white"
              >
                <option value="XOF">XOF (Franc CFA)</option>
                <option value="EUR">EUR (€)</option>
                <option value="USD">USD ($)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Statut</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'OPEN' | 'WON' | 'LOST' | 'ABANDONED')}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20 bg-white"
              >
                <option value="OPEN">Ouverte (En cours)</option>
                <option value="WON">Gagnée</option>
                <option value="LOST">Perdue</option>
                <option value="ABANDONED">Abandonnée</option>
              </select>
            </div>
          </div>

          {/* Raison de la perte (conditionnelle) */}
          {status === 'LOST' && (
            <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3">
              <label className="block text-xs font-semibold text-rose-800 mb-1">
                Raison de la perte
              </label>
              <input
                type="text"
                placeholder="Ex: Budget insuffisant, concurrent choisi, projet reporté..."
                value={lostReason}
                onChange={(e) => setLostReason(e.target.value)}
                className="w-full rounded-lg border border-rose-300 px-3 py-1.5 text-xs text-rose-900 focus:border-rose-500 focus:outline-none bg-white"
              />
            </div>
          )}

          {/* Contact lié avec autocomplétion */}
          <div className="relative">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Contact lié</label>
            {contactId ? (
              <div className="flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50/60 px-3.5 py-2 text-sm text-teal-900">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-teal-600" />
                  <span className="font-medium">{selectedContactLabel}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setContactId(null);
                    setSelectedContactLabel('');
                  }}
                  className="text-xs text-teal-700 hover:text-teal-900 underline"
                >
                  Dissocier
                </button>
              </div>
            ) : (
              <div className="relative">
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Rechercher un contact (nom, email)..."
                    value={contactSearchQuery}
                    onChange={(e) => {
                      setContactSearchQuery(e.target.value);
                      setShowContactDropdown(true);
                    }}
                    onFocus={() => setShowContactDropdown(true)}
                    className="w-full rounded-xl border border-slate-300 pl-9 pr-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
                  />
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  {isSearchingContacts && (
                    <Loader2 className="absolute right-3 top-2.5 h-4 w-4 animate-spin text-teal-600" />
                  )}
                </div>

                {showContactDropdown && contactResults.length > 0 && (
                  <div className="absolute left-0 top-full z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                    {contactResults.map((c) => {
                      const cName =
                        `${c.firstName || ''} ${c.lastName || ''}`.trim() || c.email || 'Contact';
                      return (
                        <div
                          key={c.id}
                          onClick={() => {
                            setContactId(c.id);
                            setSelectedContactLabel(cName);
                            setShowContactDropdown(false);
                            setContactSearchQuery('');
                            if (c.company && !businessName) {
                              setBusinessName(c.company);
                            }
                          }}
                          className="flex cursor-pointer items-center justify-between px-3.5 py-2 text-xs hover:bg-teal-50 text-slate-700 hover:text-teal-900"
                        >
                          <div>
                            <span className="font-semibold block">{cName}</span>
                            {c.email && (
                              <span className="text-[11px] text-slate-400">{c.email}</span>
                            )}
                          </div>
                          {c.company && (
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-600">
                              {c.company}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Entreprise & Source */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Nom de l'entreprise
              </label>
              <input
                type="text"
                placeholder="Ex: Ivoire Distribution, Sahel Tech..."
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Source</label>
              <input
                type="text"
                placeholder="Ex: Recommandation, Facebook, Appel direct..."
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
              />
            </div>
          </div>

          {/* Tags */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tags</label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {tags.map((t, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 rounded-md bg-teal-50 px-2 py-1 text-xs font-medium text-teal-800 border border-teal-200"
                >
                  <Tag className="h-3 w-3 text-teal-600" />
                  {t}
                  <button
                    type="button"
                    onClick={() => handleRemoveTag(idx)}
                    className="hover:text-rose-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Ajouter un tag (ex: VIP, Distributeur)..."
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
                className="flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200"
              >
                + Ajouter
              </button>
            </div>
          </div>

          {/* Date de clôture prévisionnelle */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Date de clôture estimée
            </label>
            <input
              type="date"
              value={expectedCloseAt}
              onChange={(e) => setExpectedCloseAt(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>

          {/* Notes internes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Notes internes
            </label>
            <textarea
              rows={3}
              placeholder="Informations complémentaires, points d'attention, objectifs du prospect..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
            />
          </div>

          {/* Actions Footer */}
          <div className="flex items-center justify-between border-t border-slate-100 pt-4 mt-6">
            {opportunity ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition-colors"
              >
                <Trash2 className="h-4 w-4" />
                <span>{isDeleting ? 'Suppression...' : 'Supprimer'}</span>
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500/30 transition-colors disabled:opacity-50"
              >
                {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{isSaving ? 'Enregistrement...' : 'Enregistrer'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
