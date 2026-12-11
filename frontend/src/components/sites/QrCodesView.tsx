'use client';

import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { QrCode, Plus, Trash2, ExternalLink, Copy, Check, Download } from 'lucide-react';
import { Modal, ConfirmDelete } from '@/components/ui/Modal';
import { useToast } from '@/contexts/ToastContext';

type QrItem = {
  id: string;
  name: string;
  targetUrl: string;
  scansCount: number;
  lastScannedAt: string | null;
  primaryColor: string;
  backgroundColor: string;
  createdAt: string;
};

export function QrCodesView() {
  const { toast } = useToast();
  const [items, setItems] = useState<QrItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [name, setName] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#0d9488');
  const [deleting, setDeleting] = useState<QrItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api<{ items?: QrItem[] }>('/api/syncrolum/sites/qr-codes');
      setItems(data.items || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!name || !targetUrl) return;
    try {
      await api('/api/syncrolum/sites/qr-codes', {
        method: 'POST',
        body: { name, targetUrl, primaryColor },
      });
      setShowNew(false);
      setName('');
      setTargetUrl('');
      toast('QR Code dynamique généré avec succès !', 'success');
      void load();
    } catch {
      toast('Impossible de générer le QR Code', 'error');
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    try {
      await api(`/api/syncrolum/sites/qr-codes/${deleting.id}`, { method: 'DELETE' });
      setDeleting(null);
      void load();
    } catch {
      /* silent */
    }
  }

  function copyTrackingLink(qr: QrItem) {
    const link = `${window.location.origin}/api/public/qr/${qr.id}`;
    navigator.clipboard.writeText(link);
    setCopiedId(qr.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">QR Codes Traçables</h2>
          <p className="text-xs text-slate-500 mt-1">
            Générez des QR codes avec comptage en direct des scans pour vos supports papier, cartes
            de visite et événements.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowNew(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-teal-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-teal-700 transition"
        >
          <Plus className="h-4 w-4" />
          Nouveau QR Code
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 text-xs">Chargement des QR codes…</div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-2xs">
          <QrCode className="h-10 w-10 text-teal-600 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-slate-900">Aucun QR code créé</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Créez votre premier QR code traçable pour relier vos prospects du monde physique à vos
            tunnels de vente.
          </p>
          <button
            type="button"
            onClick={() => setShowNew(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-700"
          >
            <Plus className="h-4 w-4" />
            Créer un QR code
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((qr) => {
            const trackingUrl =
              typeof window !== 'undefined'
                ? `${window.location.origin}/api/public/qr/${qr.id}`
                : '';
            return (
              <div
                key={qr.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:shadow-xs transition space-y-4 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-bold text-slate-900 truncate" title={qr.name}>
                      {qr.name}
                    </h4>
                    <span className="rounded-md bg-teal-50 border border-teal-200 px-2 py-0.5 text-[11px] font-bold text-teal-700 shrink-0">
                      {qr.scansCount} {qr.scansCount > 1 ? 'scans' : 'scan'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-1" title={qr.targetUrl}>
                    Cible : {qr.targetUrl}
                  </p>

                  {/* QR Code SVG / Visual Display */}
                  <div className="mt-4 flex items-center justify-center p-4 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="h-28 w-28 bg-white border border-slate-200 rounded-lg p-2 flex flex-col items-center justify-center text-center shadow-2xs">
                      <QrCode className="h-20 w-20 text-teal-700" />
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => copyTrackingLink(qr)}
                    className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-teal-700"
                  >
                    {copiedId === qr.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-600">Copié !</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copier le lien
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-1">
                    <a
                      href={trackingUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 text-slate-400 hover:text-slate-700"
                      title="Tester la redirection"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </a>
                    <button
                      type="button"
                      onClick={() => setDeleting(qr)}
                      className="p-1.5 text-slate-400 hover:text-rose-600"
                      title="Supprimer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal New QR Code */}
      <Modal
        open={showNew}
        onClose={() => setShowNew(false)}
        title="Nouveau QR Code Traçable"
        maxWidth="md"
      >
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 mb-1">Nom du QR Code</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Prospectus Salon Abidjan 2026"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">URL de destination</label>
            <input
              type="url"
              required
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="https://syncrolum.com/s/mon-tunnel"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-slate-900 outline-none focus:border-teal-500"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Couleur principale</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="h-9 w-12 rounded border border-slate-200 cursor-pointer"
              />
              <span className="font-mono text-slate-600">{primaryColor}</span>
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNew(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 font-semibold text-slate-700 hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-lg bg-teal-600 px-4 py-2 font-bold text-white hover:bg-teal-700"
            >
              Générer le QR Code
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete */}
      <ConfirmDelete
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        itemLabel={deleting?.name || 'ce QR Code'}
      />
    </div>
  );
}
