'use client';

import { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { api, ApiError } from '@/lib/api';
import { Users, Copy, Check, Share2, Loader2, AlertCircle, Search } from 'lucide-react';

interface ContactItem {
  id: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  email: string | null;
}

interface EnrollContactModalProps {
  open: boolean;
  onClose: () => void;
  courseId: string;
  courseTitle: string;
  onEnrolled?: () => void;
}

interface EnrollResult {
  enrollment: {
    id: string;
    accessToken: string;
    status: string;
  };
  magicLink: string;
}

export function EnrollContactModal({
  open,
  onClose,
  courseId,
  courseTitle,
  onEnrolled,
}: EnrollContactModalProps) {
  const [contacts, setContacts] = useState<ContactItem[]>([]);
  const [search, setSearch] = useState('');
  const [selectedContactId, setSelectedContactId] = useState<string>('');
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<EnrollResult | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    async function loadContacts() {
      setLoadingContacts(true);
      setError(null);
      try {
        const res = await api<{ contacts: ContactItem[] }>('/api/syncrolum/contacts?limit=100');
        setContacts(res.contacts || []);
      } catch {
        setError('Impossible de charger les contacts.');
      } finally {
        setLoadingContacts(false);
      }
    }
    loadContacts();
  }, [open]);

  function resetModal() {
    setSearch('');
    setSelectedContactId('');
    setError(null);
    setResult(null);
    setCopied(false);
  }

  function handleClose() {
    const shouldNotify = Boolean(result);
    resetModal();
    onClose();
    if (shouldNotify && onEnrolled) {
      onEnrolled();
    }
  }

  const selectedContact = contacts.find((c) => c.id === selectedContactId);

  const filteredContacts = contacts.filter((c) => {
    const term = search.toLowerCase();
    const name = `${c.firstName || ''} ${c.lastName || ''}`.toLowerCase();
    const phone = (c.phone || '').toLowerCase();
    const email = (c.email || '').toLowerCase();
    return name.includes(term) || phone.includes(term) || email.includes(term);
  });

  async function handleEnroll(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedContactId) {
      setError('Veuillez sélectionner un contact à inscrire.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const data = await api<EnrollResult>(
        `/api/syncrolum/memberships/courses/${courseId}/enrollments`,
        {
          method: 'POST',
          body: JSON.stringify({ contactId: selectedContactId }),
        },
      );
      setResult(data);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message || 'Échec de l’inscription.');
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Une erreur inattendue est survenue.');
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = url;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  function getWhatsAppUrl(): string {
    if (!result || !selectedContact) return '';
    const cleanPhone = (selectedContact.phone || '').replace(/[^0-9]/g, '');
    const name = [selectedContact.firstName, selectedContact.lastName].filter(Boolean).join(' ');
    const greeting = name ? `Bonjour ${name}, ` : 'Bonjour, ';
    const msg = `${greeting}voici ton lien d'accès personnel pour suivre la formation « ${courseTitle} » :\n\n${result.magicLink}\n\n(Clique simplement sur le lien pour commencer directement, zéro mot de passe requis !)`;

    if (cleanPhone) {
      return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
    }
    return `https://wa.me/?text=${encodeURIComponent(msg)}`;
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={result ? 'Inscription confirmée !' : 'Inscrire un filleul ou client'}
      description={
        result
          ? 'Le lien magique WhatsApp est prêt à être envoyé à votre contact.'
          : `Générez un accès instantané sans mot de passe à « ${courseTitle} » pour un contact CRM.`
      }
      maxWidth="md"
    >
      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/10 p-3 text-sm text-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {result ? (
        <div className="space-y-4">
          <div className="rounded-lg border border-success/30 bg-success/5 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-success">
              Accès activé avec succès
            </p>
            <h4 className="mt-1 font-semibold text-ink-900">
              {selectedContact
                ? [selectedContact.firstName, selectedContact.lastName].filter(Boolean).join(' ') ||
                  selectedContact.phone
                : 'Filleul'}
            </h4>
            <p className="text-xs text-ink-500 mt-0.5">Formation : {courseTitle}</p>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-ink-500">
              Lien magique WhatsApp (sans mot de passe)
            </label>
            <div className="mt-1 flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={result.magicLink}
                className="input flex-1 bg-ink-50 font-mono text-xs text-ink-800"
                onClick={(e) => (e.target as HTMLInputElement).select()}
              />
              <button
                type="button"
                onClick={() => handleCopy(result.magicLink)}
                className={`btn ${copied ? 'btn-success' : 'btn-secondary'} shrink-0`}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-success" />
                    <span>Copié !</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copier</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="pt-2">
            <a
              href={getWhatsAppUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary w-full justify-center gap-2 bg-[#25D366] text-white hover:bg-[#1EBE5D] border-transparent"
            >
              <Share2 className="h-4 w-4" />
              <span>Envoyer l'accès sur WhatsApp</span>
            </a>
          </div>

          <div className="border-t border-ink-100 pt-3 text-right">
            <button type="button" onClick={handleClose} className="btn btn-secondary">
              Fermer
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleEnroll} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink-800">
              Rechercher un prospect ou filleul dans le CRM
            </label>
            <div className="relative mt-1">
              <input
                type="text"
                placeholder="Nom, prénom, téléphone..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input pl-9 w-full"
                disabled={loadingContacts}
              />
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            </div>
          </div>

          <div className="max-h-56 overflow-y-auto rounded-lg border border-ink-200 divide-y divide-ink-100 bg-white">
            {loadingContacts ? (
              <div className="flex items-center justify-center p-6 text-sm text-ink-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Chargement des contacts...
              </div>
            ) : filteredContacts.length === 0 ? (
              <div className="p-6 text-center text-sm text-ink-500">Aucun contact trouvé.</div>
            ) : (
              filteredContacts.map((contact) => {
                const name =
                  [contact.firstName, contact.lastName].filter(Boolean).join(' ') ||
                  'Contact sans nom';
                const isSelected = selectedContactId === contact.id;
                return (
                  <div
                    key={contact.id}
                    onClick={() => setSelectedContactId(contact.id)}
                    className={`flex items-center justify-between p-3 cursor-pointer transition-colors ${
                      isSelected ? 'bg-brand-50 border-l-4 border-brand-600' : 'hover:bg-ink-50/70'
                    }`}
                  >
                    <div>
                      <p className="font-medium text-sm text-ink-900">{name}</p>
                      <p className="text-xs text-ink-500">
                        {contact.phone || contact.email || 'Aucune coordonnée'}
                      </p>
                    </div>
                    <div
                      className={`h-4 w-4 rounded-full border flex items-center justify-center ${
                        isSelected ? 'border-brand-600 bg-brand-600 text-white' : 'border-ink-300'
                      }`}
                    >
                      {isSelected && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-ink-100">
            <button
              type="button"
              onClick={handleClose}
              className="btn btn-secondary"
              disabled={submitting}
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={!selectedContactId || submitting}
              className="btn btn-primary gap-2 min-w-[150px] justify-center"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Inscription...</span>
                </>
              ) : (
                <>
                  <Users className="h-4 w-4" />
                  <span>Inscrire le contact</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
