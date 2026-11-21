'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  Calendar as CalendarIcon,
  Settings2,
  Clock,
  Link2,
  Plus,
  LayoutGrid,
  ListFilter,
  Loader2,
} from 'lucide-react';
import { AgendaView, type AppointmentItem } from './components/AgendaView';
import {
  CalendarsTab,
  type CalendarItem,
  type CalendarGroupItem,
  type ServiceMenuItem,
  type RoomItem,
  type EquipmentItem,
} from './components/CalendarsTab';
import { PreferencesTab } from './components/PreferencesTab';
import { AvailabilityTab } from './components/AvailabilityTab';
import { ConnectionsTab } from './components/ConnectionsTab';
import { CalendarEditorModal } from './components/CalendarEditorModal';
import { ShareModal } from './components/ShareModal';
import { CreateEventModal } from './components/CreateEventModal';
import { TroubleshootingModal } from './components/TroubleshootingModal';

type MainTab = 'CALENDARS' | 'PREFERENCES' | 'AVAILABILITY' | 'CONNECTIONS';

export function CalendarClient() {
  const [activeTab, setActiveTab] = useState<MainTab>('CALENDARS');
  const [viewMode, setViewMode] = useState<'AGENDA' | 'CONFIG'>('AGENDA');
  const [loading, setLoading] = useState(true);

  // Données
  const [appointments, setAppointments] = useState<AppointmentItem[]>([]);
  const [calendars, setCalendars] = useState<CalendarItem[]>([]);
  const [groups, setGroups] = useState<CalendarGroupItem[]>([]);
  const [serviceMenus, setServiceMenus] = useState<ServiceMenuItem[]>([]);
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [equipment, setEquipment] = useState<EquipmentItem[]>([]);

  // Modals
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCalendar, setEditingCalendar] = useState<CalendarItem | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [sharingCalendar, setSharingCalendar] = useState<CalendarItem | null>(null);
  const [troubleshootOpen, setTroubleshootOpen] = useState(false);
  const [troubleshootCalendar, setTroubleshootCalendar] = useState<CalendarItem | null>(null);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupSlug, setNewGroupSlug] = useState('');

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const [apptsRes, calsRes, grpsRes, menusRes, roomsRes, eqRes] = await Promise.all([
        fetch('/api/syncrolum/appointments'),
        fetch('/api/syncrolum/calendars'),
        fetch('/api/syncrolum/calendar-groups'),
        fetch('/api/syncrolum/service-menus'),
        fetch('/api/syncrolum/calendar-rooms'),
        fetch('/api/syncrolum/calendar-equipment'),
      ]);

      if (apptsRes.ok) {
        const d = await apptsRes.json();
        setAppointments(d.items || []);
      }
      if (calsRes.ok) {
        const d = await calsRes.json();
        setCalendars(d.items || d.calendars || []);
      }
      if (grpsRes.ok) {
        const d = await grpsRes.json();
        setGroups(d.items || []);
      }
      if (menusRes.ok) {
        const d = await menusRes.json();
        setServiceMenus(d.items || []);
      }
      if (roomsRes.ok) {
        const d = await roomsRes.json();
        setRooms(d.items || []);
      }
      if (eqRes.ok) {
        const d = await eqRes.json();
        setEquipment(d.items || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName) return;
    try {
      await fetch('/api/syncrolum/calendar-groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newGroupName,
          slug: newGroupSlug || newGroupName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        }),
      });
      setGroupModalOpen(false);
      setNewGroupName('');
      setNewGroupSlug('');
      void loadAll();
    } catch {
      /* ignore */
    }
  };

  const handleDeleteCalendar = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce calendrier ?')) return;
    try {
      await fetch(`/api/syncrolum/calendars/${id}`, { method: 'DELETE' });
      void loadAll();
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="p-6 sm:p-8 space-y-6 max-w-7xl mx-auto">
      {/* En-tête Principal */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-ink-100">
        <div>
          <h1 className="text-2xl font-extrabold text-ink-900 tracking-tight">
            Calendriers & Prise de Rendez-vous
          </h1>
          <p className="mt-1 text-xs text-ink-500">
            Gérez vos disponibilités, vos liens de réservation et vos réunions clients.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeTab === 'CALENDARS' && (
            <div className="flex items-center rounded-xl border border-ink-200 bg-ink-50/60 p-1 mr-2">
              <button
                type="button"
                onClick={() => setViewMode('AGENDA')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  viewMode === 'AGENDA'
                    ? 'bg-white text-brand-600 shadow-xs'
                    : 'text-ink-600 hover:text-ink-900'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> Agenda Vue Grille
              </button>
              <button
                type="button"
                onClick={() => setViewMode('CONFIG')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                  viewMode === 'CONFIG'
                    ? 'bg-white text-brand-600 shadow-xs'
                    : 'text-ink-600 hover:text-ink-900'
                }`}
              >
                <ListFilter className="h-3.5 w-3.5" /> Gestion Calendriers
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setEventModalOpen(true)}
            className="btn btn-secondary text-xs py-2 px-3 flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" /> + Rendez-vous
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingCalendar(null);
              setEditorOpen(true);
            }}
            className="btn btn-primary text-xs py-2 px-3.5 flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" /> + Nouveau calendrier
          </button>
        </div>
      </div>

      {/* 4 Onglets Principaux */}
      <div className="flex border-b border-ink-200 gap-8">
        <button
          type="button"
          onClick={() => setActiveTab('CALENDARS')}
          className={`pb-3 text-sm font-extrabold border-b-2 transition flex items-center gap-2 ${
            activeTab === 'CALENDARS'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-ink-500 hover:text-ink-800'
          }`}
        >
          <CalendarIcon className="h-4 w-4" /> Calendriers
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('PREFERENCES')}
          className={`pb-3 text-sm font-extrabold border-b-2 transition flex items-center gap-2 ${
            activeTab === 'PREFERENCES'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-ink-500 hover:text-ink-800'
          }`}
        >
          <Settings2 className="h-4 w-4" /> Préférences
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('AVAILABILITY')}
          className={`pb-3 text-sm font-extrabold border-b-2 transition flex items-center gap-2 ${
            activeTab === 'AVAILABILITY'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-ink-500 hover:text-ink-800'
          }`}
        >
          <Clock className="h-4 w-4" /> Disponibilité
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('CONNECTIONS')}
          className={`pb-3 text-sm font-extrabold border-b-2 transition flex items-center gap-2 ${
            activeTab === 'CONNECTIONS'
              ? 'border-brand-600 text-brand-600'
              : 'border-transparent text-ink-500 hover:text-ink-800'
          }`}
        >
          <Link2 className="h-4 w-4" /> Connexions (Google, Zoom, Teams)
        </button>
      </div>

      {/* Contenu de l'onglet actif */}
      {loading ? (
        <div className="card p-16 text-center text-ink-500">
          <Loader2 className="mx-auto h-7 w-7 animate-spin text-brand-600 mb-2" />
          Chargement du module Calendrier...
        </div>
      ) : (
        <div>
          {/* ONGLET 1 : CALENDARS */}
          {activeTab === 'CALENDARS' && (
            <div>
              {viewMode === 'AGENDA' ? (
                <AgendaView
                  appointments={appointments}
                  onNewEvent={() => setEventModalOpen(true)}
                />
              ) : (
                <CalendarsTab
                  calendars={calendars}
                  groups={groups}
                  serviceMenus={serviceMenus}
                  rooms={rooms}
                  equipment={equipment}
                  onRefresh={loadAll}
                  onEditCalendar={(cal) => {
                    setEditingCalendar(cal);
                    setEditorOpen(true);
                  }}
                  onNewCalendar={() => {
                    setEditingCalendar(null);
                    setEditorOpen(true);
                  }}
                  onShareCalendar={(cal) => {
                    setSharingCalendar(cal);
                    setShareOpen(true);
                  }}
                  onTroubleshootCalendar={(cal) => {
                    setTroubleshootCalendar(cal);
                    setTroubleshootOpen(true);
                  }}
                  onDeleteCalendar={handleDeleteCalendar}
                />
              )}
            </div>
          )}

          {/* ONGLET 2 : PREFERENCES */}
          {activeTab === 'PREFERENCES' && <PreferencesTab onSaved={loadAll} />}

          {/* ONGLET 3 : AVAILABILITY */}
          {activeTab === 'AVAILABILITY' && <AvailabilityTab />}

          {/* ONGLET 4 : CONNECTIONS */}
          {activeTab === 'CONNECTIONS' && <ConnectionsTab />}
        </div>
      )}

      {/* MODAL ÉDITEUR DE CALENDRIER (9 SECTIONS) */}
      <CalendarEditorModal
        open={editorOpen}
        onClose={() => {
          setEditorOpen(false);
          setEditingCalendar(null);
        }}
        calendar={editingCalendar}
        groups={groups}
        onSaved={loadAll}
      />

      {/* MODAL DE PARTAGE 5-EN-1 */}
      <ShareModal
        open={shareOpen}
        onClose={() => {
          setShareOpen(false);
          setSharingCalendar(null);
        }}
        calendar={sharingCalendar}
      />

      {/* MODAL TROUBLESHOOTING VIEW */}
      <TroubleshootingModal
        open={troubleshootOpen}
        onClose={() => {
          setTroubleshootOpen(false);
          setTroubleshootCalendar(null);
        }}
        calendar={troubleshootCalendar}
      />

      {/* MODAL CRÉATION RAPIDE D'ÉVÉNEMENT */}
      <CreateEventModal
        open={eventModalOpen}
        onClose={() => setEventModalOpen(false)}
        calendars={calendars.map((c) => ({ id: c.id, name: c.name }))}
        onCreated={loadAll}
      />

      {/* MODAL CRÉATION DE GROUPE */}
      {groupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/40 backdrop-blur-xs p-4">
          <form onSubmit={handleCreateGroup} className="card w-full max-w-md p-6 space-y-4">
            <h3 className="text-base font-bold text-ink-900">Nouveau groupe de calendriers</h3>
            <div>
              <label className="text-xs font-semibold text-ink-700">Nom du groupe *</label>
              <input
                type="text"
                required
                value={newGroupName}
                onChange={(e) => {
                  setNewGroupName(e.target.value);
                  if (!newGroupSlug) {
                    setNewGroupSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                  }
                }}
                placeholder="Ex: Équipe Vente & Parrainage"
                className="mt-1 input text-sm w-full"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-ink-700">Slug public *</label>
              <input
                type="text"
                required
                value={newGroupSlug}
                onChange={(e) => setNewGroupSlug(e.target.value)}
                placeholder="equipe-vente"
                className="mt-1 input text-sm w-full font-mono"
              />
            </div>
            <div className="pt-4 border-t border-ink-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setGroupModalOpen(false)}
                className="btn btn-secondary text-xs"
              >
                Annuler
              </button>
              <button type="submit" className="btn btn-primary text-xs">
                Créer le groupe
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
