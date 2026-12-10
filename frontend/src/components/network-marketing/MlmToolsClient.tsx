'use client';

/* =======================================================================
   V23 — Onglet structurel « Tunnels & Outils d'Équipe ».

   Point d'accès unifié aux Share Funnels (V20) + Scripts Prospection
   (V22) + raccourcis vers Station RezoBrain IA et Studio Vocal, sous
   un angle « boîte à outils du Leader ».
   ======================================================================= */

import { useEffect, useState } from 'react';
import { ArrowUpRight, Layers, MessageCircle, Smartphone, Wand2 } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useToast } from '@/contexts/ToastContext';
import { Link } from '@/i18n/navigation';

interface ShareFunnelItem {
  id: string;
  code: string;
  title: string;
  description: string;
  pack: string;
  segment: string;
  cloneCount: number;
  whatsappScript: string;
}

interface MlmToolsClientProps {
  locale: string;
}

export function MlmToolsClient({ locale }: MlmToolsClientProps) {
  const [funnels, setFunnels] = useState<ShareFunnelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const toast = useToast();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api<{ ok: true; templates: ShareFunnelItem[] }>(
          '/api/syncrolum/network-marketing/share-funnels',
          { method: 'GET' },
        );
        if (!cancelled) setFunnels(res.templates);
      } catch (err) {
        if (cancelled) return;
        if (err instanceof ApiError && err.status === 403) {
          setError('Module Marketing de réseau désactivé pour cet espace.');
        } else if (err instanceof Error) {
          setError(err.message);
        } else {
          setError('Impossible de charger les Share Funnels.');
        }
        toast.toast('Chargement interrompu', 'error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [toast]);

  const handleCopyScript = (code: string, script: string) => {
    navigator.clipboard.writeText(script);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  return (
    <div className="space-y-6">
      {/* Raccourcis outils IA */}
      <section
        aria-label="Raccourcis outils d'équipe"
        className="grid grid-cols-1 gap-4 md:grid-cols-3"
      >
        <ToolShortcut
          icon={Wand2}
          title="Prospection IA"
          description="Pool de scripts WhatsApp localisés par pain point et pays — personnalisation en 10 secondes."
          href={`/${locale}/app/network-marketing/prospection`}
          cta="Ouvrir le générateur"
        />
        <ToolShortcut
          icon={Smartphone}
          title="Station RezoBrain IA"
          description="Studio Vocal + Téléprompteur + scripts audio pour closer en 13 langues ouest-africaines."
          href={`/${locale}/app/network-marketing/station`}
          cta="Ouvrir la station"
        />
        <ToolShortcut
          icon={Layers}
          title="Duplication snapshots"
          description="Partagez votre système complet (tunnels + Closer IA + formations) via un code unique."
          href={`/${locale}/app/duplication`}
          cta="Ouvrir la Duplication"
        />
      </section>

      {/* Share Funnels — liste horizontale pleine */}
      <section aria-label="Tunnels de recrutement prêts à cloner" className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="rounded-[12px] bg-[#1FD67A]/14 p-2 text-[#0B5D35]">
              <Layers className="h-5 w-5" strokeWidth={1.5} />
            </span>
            <div>
              <h2 className="text-lg font-semibold text-[#0E1512]">
                Tunnels de recrutement officiels
              </h2>
              <p className="text-xs text-[#4A5550]">
                Scripts WhatsApp + pages de capture + checkout Mobile Money, prêts à cloner.
              </p>
            </div>
          </div>
          <Link
            href={`/${locale}/app/duplication`}
            className="hidden items-center gap-1 rounded-[12px] border border-[#E3DDD2] bg-[#FFFFFF] px-3 py-2 text-xs font-semibold text-[#0B5D35] transition-colors hover:border-[#1FD67A] hover:bg-[#1FD67A]/10 sm:inline-flex"
          >
            <span>Cloner un tunnel</span>
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </Link>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-[12px] border border-[#FCA5A5] bg-[#FEF2F2] p-4 text-sm text-[#991B1B]"
          >
            <strong className="font-semibold">Chargement interrompu · </strong>
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-56 animate-pulse rounded-[24px] border border-[#E3DDD2] bg-[#FAF8F4]"
              />
            ))}
          </div>
        ) : funnels.length === 0 && !error ? (
          <div
            className="rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-8 text-center text-sm text-[#4A5550]"
            style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
          >
            Aucun Share Funnel disponible pour le moment.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {funnels.map((t) => (
              <article
                key={t.id}
                className="flex flex-col gap-3 rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-5"
                style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-[#1FD67A]/14 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                    {t.segment}
                  </span>
                  <span className="font-mono text-[10px] font-semibold tabular-nums text-[#6E7A74]">
                    {t.cloneCount} clones
                  </span>
                </div>
                <h3 className="text-base font-semibold leading-snug text-[#0E1512]">{t.title}</h3>
                <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
                  {t.code}
                </p>
                <p className="line-clamp-3 text-xs leading-relaxed text-[#4A5550]">
                  {t.description}
                </p>
                <p className="mt-auto rounded-[12px] border border-[#E3DDD2] bg-[#FAF8F4] px-3 py-2 font-mono text-[10px] font-semibold tabular-nums text-[#0E1512]">
                  {t.pack}
                </p>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/${locale}/app/duplication`}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-[12px] bg-[#1FD67A] px-4 py-2.5 text-xs font-semibold text-[#0E1512] shadow-[0_8px_20px_-6px_rgba(31,214,122,0.55)] transition-colors hover:bg-[#19BE6B]"
                  >
                    <span>Cloner ({t.code})</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleCopyScript(t.code, t.whatsappScript)}
                    className="flex cursor-pointer items-center gap-1 rounded-[12px] border border-[#E3DDD2] bg-[#FFFFFF] px-3 py-2.5 text-xs font-semibold text-[#4A5550] transition-colors hover:border-[#1FD67A] hover:bg-[#1FD67A]/10 hover:text-[#0B5D35]"
                    title="Copier le script WhatsApp"
                    aria-label="Copier le script WhatsApp"
                  >
                    <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.5} />
                    <span>{copiedCode === t.code ? 'Copié' : 'Script'}</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function ToolShortcut({
  icon: Icon,
  title,
  description,
  href,
  cta,
}: {
  icon: typeof Wand2;
  title: string;
  description: string;
  href: string;
  cta: string;
}) {
  return (
    <Link
      href={href}
      className="group flex flex-col gap-3 rounded-[24px] border border-[#E3DDD2] bg-[#FFFFFF] p-5 transition-all hover:border-[#1FD67A] hover:shadow-[0_12px_32px_-8px_rgba(14,21,18,0.1)]"
      style={{ boxShadow: '0 8px 24px -8px rgba(14,21,18,0.06)' }}
    >
      <div className="flex items-center justify-between">
        <span className="rounded-[12px] bg-[#1FD67A]/14 p-2 text-[#0B5D35] transition-colors group-hover:bg-[#1FD67A] group-hover:text-[#0E1512]">
          <Icon className="h-5 w-5" strokeWidth={1.5} />
        </span>
        <ArrowUpRight
          className="h-4 w-4 text-[#6E7A74] transition-colors group-hover:text-[#0B5D35]"
          strokeWidth={1.5}
        />
      </div>
      <div>
        <h3 className="text-base font-semibold text-[#0E1512]">{title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-[#4A5550]">{description}</p>
      </div>
      <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#0B5D35]">
        {cta} →
      </span>
    </Link>
  );
}
