'use client';

import { Download, GraduationCap, MessageCircle, ExternalLink, ArrowRight } from 'lucide-react';

export interface DeliveryActionBlockProps {
  actionType: 'DOWNLOAD' | 'COURSE_ACCESS' | 'WHATSAPP_CHAT' | 'AFFILIATE_REDIRECT';
  targetUrl?: string | undefined;
  whatsappNumber?: string | undefined;
  whatsappMessage?: string | undefined;
  label?: string | undefined;
  title?: string | undefined;
  subtitle?: string | undefined;
}

export function DeliveryActionBlock({
  actionType = 'COURSE_ACCESS',
  targetUrl,
  whatsappNumber = '+2250700000000',
  whatsappMessage = 'Bonjour, je viens de finaliser mon inscription sur Syncrolum et je souhaite démarrer.',
  label,
  title,
  subtitle,
}: DeliveryActionBlockProps) {
  let defaultLabel = 'Continuer';
  let icon = <ArrowRight className="w-5 h-5" />;
  let resolvedHref = targetUrl || '#';

  if (actionType === 'DOWNLOAD') {
    defaultLabel = label || 'Télécharger mon Guide PDF';
    icon = <Download className="w-5 h-5" />;
    resolvedHref = targetUrl || '/assets/plan-48h-syncrolum.pdf';
  } else if (actionType === 'COURSE_ACCESS') {
    defaultLabel = label || 'Accéder à mon Espace Formation';
    icon = <GraduationCap className="w-5 h-5" />;
    resolvedHref = targetUrl || '/m';
  } else if (actionType === 'WHATSAPP_CHAT') {
    defaultLabel = label || 'Échanger avec mon Coach sur WhatsApp';
    icon = <MessageCircle className="w-5 h-5" />;
    const cleanNumber = whatsappNumber.replace(/[^\d+]/g, '');
    resolvedHref = `https://wa.me/${cleanNumber.replace('+', '')}?text=${encodeURIComponent(whatsappMessage)}`;
  } else if (actionType === 'AFFILIATE_REDIRECT') {
    defaultLabel = label || 'Rejoindre le Groupe VIP des Affiliés';
    icon = <ExternalLink className="w-5 h-5" />;
    resolvedHref = targetUrl || '#';
  }

  return (
    <div className="w-full max-w-xl mx-auto bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 text-center space-y-4 shadow-sm">
      {title && <h3 className="text-xl sm:text-2xl font-black text-slate-900">{title}</h3>}
      {subtitle && <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{subtitle}</p>}

      <div className="pt-2">
        <a
          href={resolvedHref}
          target={actionType === 'WHATSAPP_CHAT' || actionType === 'DOWNLOAD' ? '_blank' : '_self'}
          rel="noreferrer"
          className={`w-full py-4 px-6 rounded-2xl font-black text-base shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
            actionType === 'WHATSAPP_CHAT'
              ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/30'
              : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-indigo-600/25'
          }`}
        >
          {icon}
          <span>{label || defaultLabel}</span>
        </a>
      </div>
    </div>
  );
}
