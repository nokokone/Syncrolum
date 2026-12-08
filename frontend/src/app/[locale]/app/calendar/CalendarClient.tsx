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
import { BrandButton } from '@/components/brand/BrandButton';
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
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512] p-6 lg:p-8 space-y-6 max-w-7xl mx-auto">
      {/* En-tête Principal & Navigation */}
      <div className="bg-white border border-[#E3DDD2] rounded-[16px] p-6 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#0E1512]">
              Calendriers & Prise de Rendez-vous
            </h1>
            <p className="mt-1 text-xs text-[#4A5550]">
              Gérez vos disponibilités, vos liens de réservation et vos réunions clients.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeTab === 'CALENDARS' && (
              <div className="inline-flex bg-[#F4F1EA] p-1 rounded-[10px] border border-[#E3DDD2] text-xs mr-2">
                <button
                  type="button"
                  onClick={() => setViewMode('AGENDA')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                    viewMode === 'AGENDA'
                      ? 'bg-[#0E1512] text-[#1FD67A] font-semibold shadow-xs'
                      : 'text-[#6E7A74] hover:text-[#0E1512]'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" /> Agenda Vue Grille
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('CONFIG')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition flex items-center gap-1.5 ${
                    viewMode === 'CONFIG'
                      ? 'bg-[#0E1512] text-[#1FD67A] font-semibold shadow-xs'
                      : 'text-[#6E7A74] hover:text-[#0E1512]'
                  }`}
                >
                  <ListFilter className="h-3.5 w-3.5" /> Gestion Calendriers
                </button>
              </div>
            )}

            <BrandButton
              variant="secondary"
              size="sm"
              onClick={() => setEventModalOpen(true)}
              className="flex items-center gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>Rendez-vous</span>
            </BrandButton>

            <BrandButton
              variant="primary"
              size="sm"
              onClick={() => {
                setEditingCalendar(null);
                setEditorOpen(true);
              }}
              className="flex items-center gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>Nouveau calendrier</span>
            </BrandButton>
          </div>
        </div>

        {/* 4 Onglets Principaux (standard Contacts) */}
        <div className="flex space-x-1 overflow-x-auto text-sm font-medium border-t border-[#E3DDD2] pt-2">
          {[
            { id: 'CALENDARS' as const, label: 'Calendriers', icon: CalendarIcon },
            { id: 'PREFERENCES' as const, label: 'Préférences', icon: Settings2 },
            { id: 'AVAILABILITY' as const, label: 'Disponibilité', icon: Clock },
            { id: 'CONNECTIONS' as const, label: 'Connexions (Google, Zoom, Teams)', icon: Link2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 border-b-2 font-medium text-xs transition whitespace-nowrap ${
                  isActive
                    ? 'border-[#0E1512] text-[#0E1512] font-semibold'
                    : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-[#0E1512]' : 'text-[#6E7A74]'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Contenu de l'onglet actif */}
      {loading ? (
        <div className="bg-white border border-[#E3DDD2] rounded-[16px] p-16 text-center text-[#6E7A74] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
          <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#0E1512] mb-2" />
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
