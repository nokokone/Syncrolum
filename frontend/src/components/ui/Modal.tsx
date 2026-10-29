'use client';

import { useEffect } from 'react';
import { X } from 'lucide-react';

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl';
};

const WIDTH = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
} as const;

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidth = 'md',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/40 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`card w-full ${WIDTH[maxWidth]} max-h-[90vh] overflow-y-auto`}
      >
        <div className="flex items-start justify-between border-b border-ink-200 p-5">
          <div>
            <h2 className="text-lg font-bold text-ink-900">{title}</h2>
            {description && <p className="mt-1 text-sm text-ink-600">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-ink-500 hover:bg-ink-100 hover:text-ink-900"
            aria-label="Fermer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDelete({
  open,
  onClose,
  onConfirm,
  itemLabel,
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  itemLabel: string;
  loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Supprimer ?" maxWidth="sm">
      <p className="text-sm text-ink-700">
        Confirmer la suppression de <strong>{itemLabel}</strong> ? Cette action est irréversible.
      </p>
      <div className="mt-5 flex gap-3">
        <button type="button" onClick={onClose} className="btn btn-secondary flex-1">
          Annuler
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className="btn flex-1 bg-danger text-white hover:bg-red-700"
        >
          {loading ? 'Suppression…' : 'Supprimer'}
        </button>
      </div>
    </Modal>
  );
}
