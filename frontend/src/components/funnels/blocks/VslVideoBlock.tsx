'use client';

import { useState, useEffect } from 'react';
import { ArrowRight, ShieldCheck, Zap } from 'lucide-react';

export interface VslVideoBlockProps {
  title?: string | undefined;
  provider: 'youtube' | 'vimeo' | 'cloudinary' | 'direct';
  videoUrl: string;
  autoplay?: boolean | undefined;
  revealCtaAfterSec?: number | undefined;
  ctaLabel?: string | undefined;
  ctaHref?: string | undefined;
}

export function VslVideoBlock({
  title,
  provider,
  videoUrl,
  autoplay = false,
  revealCtaAfterSec = 0,
  ctaLabel = 'Rejoindre le Programme Maintenant',
  ctaHref = '#checkout',
}: VslVideoBlockProps) {
  const [ctaVisible, setCtaVisible] = useState(revealCtaAfterSec <= 0);

  // Watch timer simulation for delayed CTA reveal
  useEffect(() => {
    if (revealCtaAfterSec <= 0) {
      setCtaVisible(true);
      return;
    }

    const timer = setTimeout(() => {
      setCtaVisible(true);
    }, revealCtaAfterSec * 1000);

    return () => clearTimeout(timer);
  }, [revealCtaAfterSec]);

  // Transform video URL into embed URL
  const getEmbedUrl = (url: string) => {
    if (provider === 'youtube') {
      const match = url.match(
        /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/,
      );
      const id = match ? match[1] : url;
      return `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1${autoplay ? '&autoplay=1' : ''}`;
    }
    if (provider === 'vimeo') {
      const match = url.match(
        /vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/(?:[^/]*)\/videos\/|album\/(?:\d+)\/video\/|video\/|)(\d+)/,
      );
      const id = match ? match[1] : url;
      return `https://player.vimeo.com/video/${id}`;
    }
    return url;
  };

  const embedUrl = getEmbedUrl(videoUrl);

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {title && (
        <h2 className="text-2xl sm:text-3xl font-black text-slate-900 text-center tracking-tight">
          {title}
        </h2>
      )}

      {/* Video Container (16:9 responsive) */}
      <div className="relative aspect-video w-full rounded-3xl overflow-hidden shadow-2xl border-4 border-slate-900 bg-slate-950">
        {provider === 'direct' || provider === 'cloudinary' ? (
          <video
            src={videoUrl}
            controls
            autoPlay={autoplay}
            className="w-full h-full object-cover"
          />
        ) : (
          <iframe
            src={embedUrl}
            title="Video Sales Letter"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full border-0"
          />
        )}
      </div>

      {/* Delayed CTA Section */}
      {ctaVisible && (
        <div className="text-center pt-4 animate-in fade-in zoom-in-95 duration-500 space-y-3">
          <a
            href={ctaHref}
            className="inline-flex items-center justify-center gap-2 px-8 py-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-lg sm:text-xl shadow-2xl shadow-emerald-600/30 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <Zap className="w-6 h-6 fill-white" />
            <span>{ctaLabel}</span>
            <ArrowRight className="w-6 h-6" />
          </a>

          <div className="flex items-center justify-center gap-3 text-xs text-slate-500 font-medium">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-4 h-4 text-emerald-600" /> Accès immédiat
            </span>
            <span>•</span>
            <span>Garantie Satisfait ou Remboursé</span>
          </div>
        </div>
      )}
    </div>
  );
}
