'use client';

import React from 'react';
import { Check, ArrowRight } from 'lucide-react';
import { BUTTON_CLASSES } from '@/config/syncrolumDesignSystem';

interface ExecutiveSummaryPanelProps {
  title: string;
  subtitle: string;
  highlights: string[];
  primaryCtaLabel: string;
  onPrimaryAction: () => void;
}

export function ExecutiveSummaryPanel({
  title,
  subtitle,
  highlights,
  primaryCtaLabel,
  onPrimaryAction,
}: ExecutiveSummaryPanelProps) {
  return (
    <section className="rounded-[16px] bg-[#0E1512] text-[#F4F1EA] p-6 lg:p-7 shadow-[0_18px_40px_-16px_rgba(14,21,18,0.28)] border border-[#1F2B26] flex flex-col lg:flex-row lg:items-center justify-between gap-6">
      <div className="space-y-3 max-w-2xl">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#1FD67A]/15 text-[#1FD67A] text-[11px] font-mono font-semibold">
          <span>ESPACE SYNTHÈSE</span>
        </div>

        <h2 className="text-xl lg:text-2xl font-bold tracking-tight text-white leading-snug">
          {title}
        </h2>

        <p className="text-xs lg:text-sm text-[#9AA6A0] leading-relaxed">{subtitle}</p>

        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs text-[#F4F1EA]">
          {highlights.map((line) => (
            <li key={line} className="flex items-center gap-2">
              <span className="w-4 h-4 rounded-full bg-[#1FD67A] text-[#0E1512] flex items-center justify-center shrink-0">
                <Check className="w-3 h-3" strokeWidth={2.5} />
              </span>
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="shrink-0">
        <button
          type="button"
          onClick={onPrimaryAction}
          className={`${BUTTON_CLASSES.primary} h-10 px-4 text-xs`}
        >
          <span>{primaryCtaLabel}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </section>
  );
}
