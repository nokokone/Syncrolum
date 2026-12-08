'use client';

import React from 'react';

export interface SkeletonBlockProps {
  className?: string;
}

/** Bloc squelette de base aux surfaces Ivoire / Pierre chaude */
export function SkeletonBlock({ className = 'h-4 w-full' }: SkeletonBlockProps) {
  return (
    <div aria-hidden="true" className={`animate-pulse rounded-lg bg-[#EAE5DC] ${className}`} />
  );
}

/** Squelette pour carte KPI ou module */
export function CardSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Chargement du bloc"
      className="bg-white border border-[#E3DDD2] rounded-[16px] p-5 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] space-y-3"
    >
      <div className="flex items-center justify-between">
        <SkeletonBlock className="h-3.5 w-28" />
        <SkeletonBlock className="h-4 w-4 rounded-md" />
      </div>
      <SkeletonBlock className="h-7 w-32" />
      {Array.from({ length: lines }).map((_, i) => (
        <SkeletonBlock key={i} className={`h-3 ${i === lines - 1 ? 'w-2/3' : 'w-full'}`} />
      ))}
    </div>
  );
}

/** Squelette pour tableau ou liste (Contacts, Activités, Journal) */
export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div
      aria-busy="true"
      aria-label="Chargement des données"
      className="bg-white border border-[#E3DDD2] rounded-[16px] overflow-hidden shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]"
    >
      <div className="px-5 py-4 border-b border-[#E3DDD2] bg-[#FAF8F4] flex items-center justify-between gap-4">
        <SkeletonBlock className="h-4 w-44" />
        <SkeletonBlock className="h-8 w-32 rounded-[10px]" />
      </div>
      <div className="divide-y divide-[#E3DDD2]/70">
        {Array.from({ length: rows }).map((_, idx) => (
          <div key={idx} className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div className="space-y-1.5 flex-1">
              <SkeletonBlock className="h-3.5 w-48" />
              <SkeletonBlock className="h-3 w-32" />
            </div>
            <SkeletonBlock className="h-5 w-20 rounded-full" />
            <SkeletonBlock className="h-3.5 w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Squelette dédié à la page Paramètres */
export function SettingsPageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Chargement des paramètres" className="space-y-6">
      <div className="bg-white border border-[#E3DDD2] rounded-[16px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <SkeletonBlock className="h-5 w-48" />
          <SkeletonBlock className="h-3.5 w-72" />
        </div>
        <SkeletonBlock className="h-9 w-36 rounded-[10px]" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-white border border-[#E3DDD2] rounded-[16px] p-4 space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonBlock key={i} className="h-9 w-full rounded-[10px]" />
          ))}
        </div>
        <div className="lg:col-span-8 bg-white border border-[#E3DDD2] rounded-[16px] p-6 space-y-4">
          <SkeletonBlock className="h-4 w-40" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SkeletonBlock className="h-10 w-full rounded-[10px]" />
            <SkeletonBlock className="h-10 w-full rounded-[10px]" />
          </div>
          <SkeletonBlock className="h-24 w-full rounded-[12px]" />
          <div className="flex justify-end">
            <SkeletonBlock className="h-9 w-32 rounded-[10px]" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Squelette dédié au module Calendriers & Planification */
export function CalendarGridSkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Chargement du calendrier"
      className="bg-white border border-[#E3DDD2] rounded-[16px] p-4 space-y-4"
    >
      <div className="flex items-center justify-between">
        <SkeletonBlock className="h-4 w-48" />
        <SkeletonBlock className="h-8 w-40 rounded-[10px]" />
      </div>
      <div className="grid grid-cols-7 gap-2">
        {Array.from({ length: 14 }).map((_, idx) => (
          <div
            key={idx}
            className="h-28 rounded-xl border border-[#E3DDD2] bg-[#FAF8F4] p-2 space-y-2"
          >
            <SkeletonBlock className="h-3 w-8" />
            <SkeletonBlock className="h-4 w-full rounded-md" />
            <SkeletonBlock className="h-3 w-3/4 rounded-md" />
          </div>
        ))}
      </div>
    </div>
  );
}
