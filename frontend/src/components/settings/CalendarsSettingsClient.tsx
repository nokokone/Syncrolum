'use client';

import React, { useState } from 'react';
import {
  Calendar,
  Plus,
  Clock,
  Settings,
  Link2,
  Users,
  Layers,
  GraduationCap,
  CalendarCheck,
  CheckCircle2,
  Copy,
  ExternalLink,
} from 'lucide-react';
import { useToast } from '@/contexts/ToastContext';

export function CalendarsSettingsClient() {
  const { toast } = useToast();
  const [tab, setTab] = useState<'CALENDARS' | 'PREFERENCES' | 'AVAILABILITY' | 'CONNECTIONS'>(
    'CALENDARS',
  );
  const [showTypeModal, setShowTypeModal] = useState(false);

  const CALENDAR_TYPES = [
    {
      id: 'SERVICE',
      title: 'Calendrier de services',
      desc: 'Pour prestations avec durée, lieu et technicien/prestataire spécifique.',
      icon: CalendarCheck,
    },
    {
      id: 'SIMPLE',
      title: 'Calendrier simple',
      desc: 'Réservation 1-à-1 classique pour rendez-vous direct avec un collaborateur.',
      icon: Calendar,
    },
    {
      id: 'ROUND_ROBIN',
      title: 'Round Robin',
      desc: 'Distribution équitable ou prioritaire des rendez-vous entre plusieurs membres d’équipe.',
      icon: Users,
    },
    {
      id: 'CLASS',
      title: 'Réservation de cours',
      desc: 'Sessions de formation avec plusieurs participants sur un même créneau horaire.',
      icon: GraduationCap,
    },
    {
      id: 'COLLECTIVE',
      title: 'Réservation collective',
      desc: 'Rendez-vous nécessitant la présence simultanée de tous les collaborateurs choisis.',
      icon: Layers,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-teal-700" />
            <span>Paramètres des Calendriers</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configurez vos calendriers de prise de rendez-vous en ligne, créneaux de disponibilité
            et synchronisations Google / Outlook.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowTypeModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold rounded-lg shadow-sm transition"
        >
          <Plus className="w-4 h-4" />
          <span>+ Nouveau Calendrier</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200">
        {[
          { id: 'CALENDARS', label: 'Calendriers actifs' },
          { id: 'PREFERENCES', label: 'Préférences générales' },
          { id: 'AVAILABILITY', label: 'Disponibilités d’équipe' },
          { id: 'CONNECTIONS', label: 'Connexions (Google / Outlook)' },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition ${
              tab === t.id
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'CALENDARS' && (
        <div className="space-y-4">
          <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center font-bold">
                <CalendarCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Rendez-vous Découverte (30 min)
                </h3>
                <p className="text-xs text-slate-500">
                  Type : Calendrier simple • Durée : 30 min • Lien : /book/rdv-decouverte
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText('https://syncrolum.com/book/rdv-decouverte');
                  toast('Lien copié dans le presse-papier !', 'success');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copier le lien</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'PREFERENCES' && (
        <div className="p-6 bg-white border border-slate-200 rounded-xl space-y-4 shadow-sm text-xs">
          <h3 className="text-sm font-bold text-slate-900">
            Préférences Générales de Planification
          </h3>
          <div className="space-y-3">
            <label className="flex items-center gap-2">
              <input type="checkbox" defaultChecked className="w-4 h-4 text-teal-600 rounded" />
              <span>Afficher les créneaux horaires dans le fuseau horaire du prospect</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" defaultChecked className="w-4 h-4 text-teal-600 rounded" />
              <span>Envoyer automatiquement une confirmation email avec lien Google Calendar</span>
            </label>
          </div>
        </div>
      )}

      {tab === 'AVAILABILITY' && (
        <div className="p-6 bg-white border border-slate-200 rounded-xl space-y-4 shadow-sm text-xs">
          <h3 className="text-sm font-bold text-slate-900">Horaires d'Ouverture du Sous-Compte</h3>
          <p className="text-slate-500">Du Lundi au Vendredi : 08h30 - 18h00</p>
        </div>
      )}

      {tab === 'CONNECTIONS' && (
        <div className="p-6 bg-white border border-slate-200 rounded-xl space-y-4 shadow-sm text-xs">
          <h3 className="text-sm font-bold text-slate-900">Synchronisation des Agendas Externes</h3>
          <p className="text-slate-500">
            Connectez Google Calendar ou Microsoft Outlook pour synchroniser les créneaux occupés en
            temps réel et éviter les doubles réservations.
          </p>
          <button
            type="button"
            onClick={() => toast('Connexion Google Calendar en cours...', 'info')}
            className="px-4 py-2 bg-slate-900 text-white rounded-lg font-semibold hover:bg-slate-800"
          >
            Connecter Google Calendar
          </button>
        </div>
      )}

      {/* 5-Card Planning Type Modal */}
      {showTypeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 space-y-5 shadow-2xl">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                Sélectionnez le Type de Planification
              </h3>
              <p className="text-xs text-slate-500">
                Choisissez l'architecture de prise de rendez-vous adaptée à votre organisation :
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[60vh] overflow-y-auto pr-1">
              {CALENDAR_TYPES.map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setShowTypeModal(false);
                      toast(`Modèle « ${t.title} » initialisé.`, 'success');
                    }}
                    className="p-4 rounded-xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50/30 text-left transition space-y-2 group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center group-hover:bg-teal-600 group-hover:text-white transition">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900">{t.title}</h4>
                      <p className="text-[11px] text-slate-500 mt-0.5">{t.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowTypeModal(false)}
                className="px-4 py-2 border border-slate-200 text-xs font-semibold rounded-lg hover:bg-slate-100"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
