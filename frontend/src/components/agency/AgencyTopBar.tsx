/* eslint-disable @typescript-eslint/no-unused-vars */
'use client';

import React, { useState } from 'react';
import { Search, Phone, Bell, HelpCircle, Globe, ChevronDown, User } from 'lucide-react';
import Link from 'next/link';

interface AgencyTopBarProps {
  locale?: string;
  adminName?: string;
  adminRole?: string;
}

export function AgencyTopBar({
  locale = 'fr',
  adminName = 'Koné Noko',
  adminRole = 'Administrateur',
}: AgencyTopBarProps) {
  const [searchQuery, setSearchQuery] = useState('');

  return (
    <header className="h-14 shrink-0 border-b border-slate-200 bg-white px-4 sm:px-6 flex items-center justify-between z-20">
      {/* Recherche globale 56px */}
      <div className="flex items-center gap-4 flex-1 max-w-md">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un sous-compte, un client... ⌘K"
            className="w-full pl-9 pr-12 py-1.5 text-xs text-slate-800 placeholder-slate-400 bg-slate-50 border border-slate-200 rounded-lg focus:outline-hidden focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition"
          />
          <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-slate-400 bg-white border border-slate-200 rounded px-1.5 py-0.5">
            ⌘K
          </kbd>
        </div>
      </div>

      {/* Actions rapides & Profil */}
      <div className="flex items-center gap-3">
        {/* Téléphonie / Appel */}
        <button
          type="button"
          title="Composer un numéro"
          className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition"
        >
          <Phone className="h-4 w-4 stroke-[1.5]" />
        </button>

        {/* Notifications */}
        <button
          type="button"
          title="Notifications"
          className="relative p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition"
        >
          <Bell className="h-4 w-4 stroke-[1.5]" />
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-teal-500 ring-2 ring-white" />
        </button>

        {/* Aide */}
        <button
          type="button"
          title="Centre d'aide & Documentation"
          className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition"
        >
          <HelpCircle className="h-4 w-4 stroke-[1.5]" />
        </button>

        <div className="h-4 w-px bg-slate-200 mx-1" />

        {/* Sélecteur de langue */}
        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 px-2 py-1.5 rounded-lg hover:bg-slate-100 cursor-pointer transition">
          <Globe className="h-3.5 w-3.5 text-slate-500" />
          <span>{locale.toUpperCase()}</span>
          <ChevronDown className="h-3 w-3 text-slate-400" />
        </div>

        {/* Profil Utilisateur */}
        <div className="flex items-center gap-2.5 pl-2">
          <div className="h-8 w-8 rounded-full bg-[#0F766E] flex items-center justify-center text-white font-medium shadow-xs">
            <User className="h-4 w-4 stroke-[2]" />
          </div>
          <div className="hidden sm:flex flex-col text-left">
            <span className="text-xs font-bold text-slate-900 leading-tight">{adminName}</span>
            <span className="text-[10px] text-slate-500 leading-tight font-medium">
              {adminRole}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
