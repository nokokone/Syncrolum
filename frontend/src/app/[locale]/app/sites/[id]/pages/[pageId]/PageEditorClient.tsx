'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import type { Block } from '@/lib/syncrolum/site-blocks';
import { blockTemplate } from '@/lib/syncrolum/site-blocks';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  Plus,
  Save,
  Trash2,
  Loader2,
  Image as ImageIcon,
  Type,
  Layout,
  MousePointerClick,
  FileText,
  Star,
  CreditCard,
} from 'lucide-react';

type PageDetail = {
  id: string;
  slug: string;
  title: string;
  seoTitle: string | null;
  seoDescription: string | null;
  blocksJson: Block[];
  isPublished: boolean;
  publishedAt: string | null;
  site: { id: string; slug: string; name: string; isPublished: boolean };
};

type FormListItem = { id: string; name: string; isPublished: boolean };
type ProductListItem = { id: string; name: string; priceCents: number; currency: string };

const BLOCK_KINDS: { kind: Block['kind']; label: string; icon: React.ReactNode }[] = [
  { kind: 'hero', label: 'Hero', icon: <ImageIcon className="h-4 w-4" /> },
  { kind: 'markdown', label: 'Texte riche', icon: <Type className="h-4 w-4" /> },
  { kind: 'features', label: 'Grille atouts', icon: <Layout className="h-4 w-4" /> },
  { kind: 'cta', label: "Appel à l'action", icon: <MousePointerClick className="h-4 w-4" /> },
  { kind: 'form', label: 'Formulaire', icon: <FileText className="h-4 w-4" /> },
  { kind: 'testimonials', label: 'Témoignages', icon: <Star className="h-4 w-4" /> },
  { kind: 'checkout', label: 'Vente & Paiement', icon: <CreditCard className="h-4 w-4" /> },
];

export function PageEditorClient({ siteId, pageId }: { siteId: string; pageId: string }) {
  const [page, setPage] = useState<PageDetail | null>(null);
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forms, setForms] = useState<FormListItem[]>([]);
  const [products, setProducts] = useState<ProductListItem[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [p, f, prod] = await Promise.all([
        api<{ page: PageDetail }>(`/api/syncrolum/sites/${siteId}/pages/${pageId}`),
        api<{ items: FormListItem[] }>(`/api/syncrolum/forms`).catch(() => ({ items: [] })),
        api<{ items: ProductListItem[] }>(`/api/syncrolum/products`).catch(() => ({ items: [] })),
      ]);
      setPage(p.page);
      setBlocks(Array.isArray(p.page.blocksJson) ? p.page.blocksJson : []);
      setTitle(p.page.title);
      setSlug(p.page.slug);
      setSeoTitle(p.page.seoTitle ?? '');
      setSeoDescription(p.page.seoDescription ?? '');
      const formItems = Array.isArray(f?.items) ? f.items : [];
      setForms(formItems.filter((x) => x.isPublished));
      setProducts(Array.isArray(prod?.items) ? prod.items : []);
    } finally {
      setLoading(false);
    }
  }, [siteId, pageId]);
  useEffect(() => {
    void load();
  }, [load]);

  function updateBlock(idx: number, patch: Partial<Block>) {
    setBlocks((bs) => bs.map((b, i) => (i === idx ? ({ ...b, ...patch } as Block) : b)));
  }
  function removeBlock(idx: number) {
    setBlocks((bs) => bs.filter((_, i) => i !== idx));
  }
  function moveBlock(idx: number, dir: -1 | 1) {
    setBlocks((bs) => {
      const target = idx + dir;
      if (target < 0 || target >= bs.length) return bs;
      const next = [...bs];
      const a = next[idx];
      const b = next[target];
      if (!a || !b) return bs;
      next[idx] = b;
      next[target] = a;
      return next;
    });
  }
  function addBlock(kind: Block['kind']) {
    setBlocks((bs) => [...bs, blockTemplate(kind)]);
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await api(`/api/syncrolum/sites/${siteId}/pages/${pageId}`, {
        method: 'PATCH',
        body: {
          title,
          slug,
          seoTitle: seoTitle || null,
          seoDescription: seoDescription || null,
          blocksJson: blocks,
        },
      });
      await load();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Erreur';
      setError(
        msg === 'SLUG_TAKEN'
          ? 'Ce slug est déjà utilisé par une autre page de ce site.'
          : "Impossible d'enregistrer. Vérifiez les champs.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish() {
    if (!page) return;
    try {
      await api(`/api/syncrolum/sites/${siteId}/pages/${pageId}`, {
        method: 'PATCH',
        body: { isPublished: !page.isPublished },
      });
      await load();
    } catch {
      /* silent */
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[200px] items-center justify-center text-ink-500">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }
  if (!page) {
    return (
      <div className="card p-6 text-center text-ink-700">
        Page introuvable.{' '}
        <Link href={`/app/sites/${siteId}`} className="font-medium text-brand-700 hover:underline">
          Retour au site
        </Link>
      </div>
    );
  }

  const publicUrl = `/s/${page.site.slug}/${page.slug}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Link
          href={`/app/sites/${siteId}`}
          className="inline-flex items-center gap-1 text-sm text-ink-500 hover:text-ink-900"
        >
          <ArrowLeft className="h-4 w-4" />
          {page.site.name}
        </Link>
        <div className="flex items-center gap-2">
          {page.isPublished && page.site.isPublished && (
            <a
              href={publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
            >
              <ExternalLink className="h-4 w-4" />
              Voir en ligne
            </a>
          )}
          <button type="button" onClick={togglePublish} className="btn btn-secondary">
            {page.isPublished ? 'Dépublier' : 'Publier'}
          </button>
          <button type="button" onClick={save} disabled={saving} className="btn btn-primary">
            <Save className="h-4 w-4" />
            {saving ? 'Enregistrement…' : 'Enregistrer'}
          </button>
        </div>
      </div>

      {error && <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}

      <div className="card p-6">
        <h2 className="text-lg font-semibold text-ink-900">Paramètres de la page</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Titre</label>
            <input
              type="text"
              className="input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={120}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">Slug (URL)</label>
            <input
              type="text"
              className="input"
              value={slug}
              onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
              maxLength={48}
            />
            <p className="mt-1 text-xs text-ink-500">
              Accessible sur{' '}
              <code className="text-ink-700">
                /s/{page.site.slug}/{slug}
              </code>
            </p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              SEO — Titre (optionnel)
            </label>
            <input
              type="text"
              className="input"
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              placeholder="Titre affiché par Google"
              maxLength={200}
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-800">
              SEO — Description (optionnel)
            </label>
            <input
              type="text"
              className="input"
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              placeholder="2 lignes maximum, pour Google"
              maxLength={400}
            />
          </div>
        </div>
      </div>

      <div className="card p-6">
        <div className="flex items-center justify-between border-b border-ink-200 pb-4">
          <h2 className="text-lg font-semibold text-ink-900">Blocs de contenu</h2>
          <span className="text-xs text-ink-500">
            {blocks.length} bloc{blocks.length > 1 ? 's' : ''}
          </span>
        </div>

        <div className="mt-4 space-y-4">
          {blocks.map((block, idx) => (
            <BlockEditor
              key={idx}
              index={idx}
              total={blocks.length}
              block={block}
              forms={forms}
              products={products}
              onChange={(patch) => updateBlock(idx, patch)}
              onMove={(dir) => moveBlock(idx, dir)}
              onRemove={() => removeBlock(idx)}
            />
          ))}

          {blocks.length === 0 && (
            <p className="rounded-lg border border-dashed border-ink-300 bg-ink-50 py-6 text-center text-sm text-ink-600">
              Aucun bloc. Ajoutez-en un ci-dessous.
            </p>
          )}
        </div>

        <div className="mt-5 border-t border-ink-200 pt-4">
          <p className="mb-3 text-xs font-medium uppercase tracking-wide text-ink-500">
            Ajouter un bloc
          </p>
          <div className="flex flex-wrap gap-2">
            {BLOCK_KINDS.map((k) => (
              <button
                key={k.kind}
                type="button"
                onClick={() => addBlock(k.kind)}
                className="inline-flex items-center gap-2 rounded-lg border border-ink-200 bg-white px-3 py-2 text-sm font-medium text-ink-700 hover:border-brand-500 hover:text-brand-700"
              >
                {k.icon}
                <Plus className="h-3 w-3" />
                {k.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// Per-block editor. One switch, one form each.
function BlockEditor({
  index,
  total,
  block,
  forms,
  products,
  onChange,
  onMove,
  onRemove,
}: {
  index: number;
  total: number;
  block: Block;
  forms: FormListItem[];
  products: ProductListItem[];
  onChange: (patch: Partial<Block>) => void;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
}) {
  const KIND_LABEL: Record<Block['kind'], string> = {
    hero: 'Hero',
    markdown: 'Texte riche',
    features: 'Grille atouts',
    cta: "Appel à l'action",
    form: 'Formulaire',
    testimonials: 'Témoignages',
    checkout: 'Vente & Paiement',
    optin_form: 'Capture WhatsApp',
    OPTIN_FORM: 'Capture WhatsApp',
    booking_embed: 'Prise de RDV',
    BOOKING_EMBED: 'Prise de RDV',
    vsl_video: 'Vidéo VSL',
    VSL_VIDEO: 'Vidéo VSL',
    countdown_timer: 'Compte à rebours',
    COUNTDOWN_TIMER: 'Compte à rebours',
    social_proof: 'Preuve sociale',
    SOCIAL_PROOF: 'Preuve sociale',
    faq_accordion: 'FAQ Accordéon',
    FAQ_ACCORDION: 'FAQ Accordéon',
    pricing_cards: 'Grille de tarifs',
    PRICING_CARDS: 'Grille de tarifs',
    checkout_bump: 'Commande & Bump',
    CHECKOUT_BUMP: 'Commande & Bump',
    upsell_decision: 'Upsell Décision',
    UPSELL_DECISION: 'Upsell Décision',
    delivery_action: 'Action Livraison',
    DELIVERY_ACTION: 'Action Livraison',
  };

  return (
    <div className="rounded-xl border border-ink-200 bg-white">
      <div className="flex items-center justify-between border-b border-ink-200 bg-ink-50 px-4 py-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-ink-700">
          {KIND_LABEL[block.kind]}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onMove(-1)}
            disabled={index === 0}
            className="rounded p-1 text-ink-400 hover:bg-white hover:text-ink-900 disabled:opacity-30"
            aria-label="Monter"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onMove(1)}
            disabled={index === total - 1}
            className="rounded p-1 text-ink-400 hover:bg-white hover:text-ink-900 disabled:opacity-30"
            aria-label="Descendre"
          >
            <ArrowDown className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            className="rounded p-1 text-ink-400 hover:bg-white hover:text-danger"
            aria-label="Supprimer"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="space-y-3 p-4">
        {block.kind === 'hero' && (
          <>
            <TextField label="Titre" value={block.title} onChange={(v) => onChange({ title: v })} />
            <TextField
              label="Sous-titre"
              value={block.subtitle ?? ''}
              onChange={(v) => onChange({ subtitle: v })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label="Texte du bouton"
                value={block.ctaLabel ?? ''}
                onChange={(v) => onChange({ ctaLabel: v })}
              />
              <TextField
                label="Lien du bouton"
                value={block.ctaHref ?? ''}
                onChange={(v) => onChange({ ctaHref: v })}
                placeholder="https://… ou #form"
              />
            </div>
          </>
        )}

        {block.kind === 'markdown' && (
          <TextAreaField
            label="Contenu Markdown"
            value={block.body}
            onChange={(v) => onChange({ body: v })}
            rows={8}
            placeholder="## Titre&#10;&#10;Votre texte en **gras**, _italique_, [lien](https://exemple.com)."
          />
        )}

        {block.kind === 'features' && (
          <>
            <TextField
              label="Titre de section (optionnel)"
              value={block.title ?? ''}
              onChange={(v) => onChange({ title: v })}
            />
            <TextField
              label="Sous-titre (optionnel)"
              value={block.subtitle ?? ''}
              onChange={(v) => onChange({ subtitle: v })}
            />
            <div className="space-y-2">
              {block.items.map((item, i) => (
                <div
                  key={i}
                  className="grid gap-2 rounded-lg border border-ink-200 p-3 sm:grid-cols-5"
                >
                  <input
                    className="input sm:col-span-2"
                    placeholder="Titre"
                    value={item.title}
                    onChange={(e) => {
                      const next = [...block.items];
                      const cur = next[i];
                      if (!cur) return;
                      next[i] = { ...cur, title: e.target.value };
                      onChange({ items: next });
                    }}
                  />
                  <input
                    className="input sm:col-span-3"
                    placeholder="Description"
                    value={item.body}
                    onChange={(e) => {
                      const next = [...block.items];
                      const cur = next[i];
                      if (!cur) return;
                      next[i] = { ...cur, body: e.target.value };
                      onChange({ items: next });
                    }}
                  />
                </div>
              ))}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onChange({ items: [...block.items, { title: 'Atout', body: 'Description.' }] })
                  }
                  disabled={block.items.length >= 12}
                  className="btn btn-secondary"
                >
                  <Plus className="h-4 w-4" />
                  Ajouter un atout
                </button>
                {block.items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onChange({ items: block.items.slice(0, -1) })}
                    className="btn btn-secondary"
                  >
                    <Trash2 className="h-4 w-4" />
                    Retirer le dernier
                  </button>
                )}
              </div>
            </div>
          </>
        )}

        {block.kind === 'cta' && (
          <>
            <TextField label="Titre" value={block.title} onChange={(v) => onChange({ title: v })} />
            <TextField
              label="Sous-titre"
              value={block.subtitle ?? ''}
              onChange={(v) => onChange({ subtitle: v })}
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <TextField
                label="Texte du bouton"
                value={block.buttonLabel}
                onChange={(v) => onChange({ buttonLabel: v })}
              />
              <TextField
                label="Lien du bouton"
                value={block.buttonHref}
                onChange={(v) => onChange({ buttonHref: v })}
                placeholder="https://… ou /app/signup"
              />
            </div>
          </>
        )}

        {block.kind === 'testimonials' && (
          <>
            <TextField
              label="Titre de section (optionnel)"
              value={block.title ?? ''}
              onChange={(v) => onChange({ title: v })}
            />
            <TextField
              label="Sous-titre (optionnel)"
              value={block.subtitle ?? ''}
              onChange={(v) => onChange({ subtitle: v })}
            />
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">
                Nombre à afficher
              </label>
              <input
                type="number"
                min={1}
                max={50}
                className="input"
                value={block.limit ?? 6}
                onChange={(e) =>
                  onChange({ limit: Math.max(1, Math.min(50, Number(e.target.value) || 6)) })
                }
              />
              <p className="mt-1 text-xs text-ink-500">
                Les témoignages affichés sont ceux approuvés dans la section Réputation.
              </p>
            </div>
          </>
        )}

        {block.kind === 'form' && (
          <>
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">
                Formulaire à afficher
              </label>
              <select
                className="input"
                value={block.formId}
                onChange={(e) => onChange({ formId: e.target.value })}
              >
                <option value="">— Choisir —</option>
                {forms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
              {forms.length === 0 && (
                <p className="mt-2 text-xs text-ink-500">
                  Aucun formulaire publié.{' '}
                  <Link href="/app/forms" className="font-medium text-brand-700 hover:underline">
                    Créer un formulaire
                  </Link>
                </p>
              )}
            </div>
            <TextField
              label="Titre (optionnel)"
              value={block.title ?? ''}
              onChange={(v) => onChange({ title: v })}
            />
            <TextField
              label="Sous-titre (optionnel)"
              value={block.subtitle ?? ''}
              onChange={(v) => onChange({ subtitle: v })}
            />
          </>
        )}

        {block.kind === 'checkout' && (
          <>
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-800">
                Produit à encaisser
              </label>
              <select
                className="input"
                value={block.productId}
                onChange={(e) => onChange({ productId: e.target.value })}
              >
                <option value="">— Choisir un produit —</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.priceCents.toLocaleString('fr-FR')} {p.currency})
                  </option>
                ))}
              </select>
              {products.length === 0 && (
                <p className="mt-2 text-xs text-ink-500">
                  Aucun produit créé dans ce sous-compte.{' '}
                  <Link href="/app/products" className="font-medium text-brand-700 hover:underline">
                    Créer un produit
                  </Link>
                </p>
              )}
            </div>
            <TextField
              label="Titre du bloc de paiement (optionnel)"
              value={block.title ?? ''}
              onChange={(v) => onChange({ title: v })}
              placeholder="Ex: Obtenez votre accès maintenant"
            />
            <TextField
              label="Sous-titre (optionnel)"
              value={block.subtitle ?? ''}
              onChange={(v) => onChange({ subtitle: v })}
              placeholder="Ex: Paiement 100% sécurisé via Mobile Money ou Carte"
            />
            <TextField
              label="URL de redirection après succès (optionnel)"
              value={block.successRedirectUrl ?? ''}
              onChange={(v) => onChange({ successRedirectUrl: v })}
              placeholder="Ex: /s/mon-site/merci ou https://monsite.com/merci"
            />
          </>
        )}
      </div>
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-ink-800">{label}</label>
      <input
        type="text"
        className="input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        {...(placeholder !== undefined ? { placeholder } : {})}
      />
    </div>
  );
}

function TextAreaField({
  label,
  value,
  onChange,
  rows = 4,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  rows?: number;
  placeholder?: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-sm font-medium text-ink-800">{label}</label>
      <textarea
        className="input font-mono text-sm"
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        {...(placeholder !== undefined ? { placeholder } : {})}
      />
    </div>
  );
}
