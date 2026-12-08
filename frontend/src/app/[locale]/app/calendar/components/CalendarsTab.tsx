'use client';

import { useState } from 'react';
import {
  Calendar as CalendarIcon,
  Plus,
  Share2,
  Edit2,
  Trash2,
  Layers,
  DoorOpen,
  Wrench,
  ExternalLink,
  Clock,
  CreditCard,
  X,
  Info,
  HelpCircle,
  Search,
} from 'lucide-react';

export interface CalendarItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  color: string;
  type: string;
  isActive: boolean;
  meetingIntervalMinutes: number;
  durationsMinutesJson: unknown;
  totalPriceCents: number;
  currency: string;
  groupId: string | null;
  group?: { id: string; name: string } | null;
  staff?: Array<{ id: string; user: { name: string; avatarUrl: string | null } }>;
}

export interface CalendarGroupItem {
  id: string;
  name: string;
  slug: string;
}

export interface ServiceMenuItem {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  items: Array<{ id: string; categoryName: string; calendar: { name: string; slug: string } }>;
}

export interface RoomItem {
  id: string;
  name: string;
  description: string | null;
  totalCapacity: number;
  calendars?: Array<{ calendar: { id: string; name: string } }>;
}

export interface EquipmentItem {
  id: string;
  name: string;
  description: string | null;
  totalQuantity: number;
  outOfServiceQuantity: number;
  calendars?: Array<{ calendar: { id: string; name: string } }>;
}

interface CalendarsTabProps {
  calendars: CalendarItem[];
  groups: CalendarGroupItem[];
  serviceMenus: ServiceMenuItem[];
  rooms: RoomItem[];
  equipment: EquipmentItem[];
  onRefresh: () => void;
  onEditCalendar: (cal: CalendarItem) => void;
  onNewCalendar: () => void;
  onShareCalendar: (cal: CalendarItem) => void;
  onDeleteCalendar: (id: string) => void;
  onTroubleshootCalendar: (cal: CalendarItem) => void;
}

export function CalendarsTab({
  calendars,
  groups,
  serviceMenus,
  rooms,
  equipment,
  onRefresh,
  onEditCalendar,
  onNewCalendar,
  onShareCalendar,
  onDeleteCalendar,
  onTroubleshootCalendar,
}: CalendarsTabProps) {
  const [subTab, setSubTab] = useState<'CALENDARS' | 'SERVICE_MENU' | 'ROOMS' | 'EQUIPMENT'>(
    'CALENDARS',
  );
  const [selectedGroupId, setSelectedGroupId] = useState<string>('ALL');

  // Modals pour Rooms / Equipment / Service Menu
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [roomName, setRoomName] = useState('');
  const [roomCapacity, setRoomCapacity] = useState(1);
  const [roomDesc, setRoomDesc] = useState('');
  const [roomCalIds, setRoomCalIds] = useState<string[]>([]);

  const [showEquipmentModal, setShowEquipmentModal] = useState(false);
  const [eqSearch, setEqSearch] = useState('');
  const [eqName, setEqName] = useState('');
  const [eqTotal, setEqTotal] = useState(1);
  const [eqOutOfService, setEqOutOfService] = useState(0);
  const [eqDesc, setEqDesc] = useState('');
  const [eqCalIds, setEqCalIds] = useState<string[]>([]);

  const [showMenuModal, setShowMenuModal] = useState(false);
  const [menuTitle, setMenuTitle] = useState('');
  const [menuSlug, setMenuSlug] = useState('');
  const [menuDesc, setMenuDesc] = useState('');

  // Création d'une salle
  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/syncrolum/calendar-rooms', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: roomName,
        capacity: roomCapacity,
        description: roomDesc,
        calendarIds: roomCalIds,
      }),
    });
    setShowRoomModal(false);
    setRoomName('');
    setRoomCapacity(1);
    setRoomDesc('');
    setRoomCalIds([]);
    onRefresh();
  };

  // Création d'un équipement
  const handleSaveEquipment = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/syncrolum/calendar-equipment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: eqName,
        totalQuantity: eqTotal,
        outOfServiceQuantity: eqOutOfService,
        description: eqDesc,
        calendarIds: eqCalIds,
      }),
    });
    setShowEquipmentModal(false);
    setEqName('');
    setEqTotal(1);
    setEqOutOfService(0);
    setEqDesc('');
    setEqCalIds([]);
    onRefresh();
  };

  // Création d'un menu de services
  const handleSaveMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    await fetch('/api/syncrolum/service-menus', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: menuTitle,
        slug: menuSlug,
        description: menuDesc,
        items: [],
      }),
    });
    setShowMenuModal(false);
    setMenuTitle('');
    setMenuSlug('');
    setMenuDesc('');
    onRefresh();
  };

  const filteredCalendars =
    selectedGroupId === 'ALL' ? calendars : calendars.filter((c) => c.groupId === selectedGroupId);

  return (
    <div className="space-y-6">
      {/* 4 Sous-onglets de Calendars */}
      <div className="flex border-b border-[#E3DDD2] gap-6">
        <button
          type="button"
          onClick={() => setSubTab('CALENDARS')}
          className={`pb-3 text-sm font-bold border-b-2 transition flex items-center gap-1.5 ${
            subTab === 'CALENDARS'
              ? 'border-[#0E1512] text-[#0E1512] font-semibold'
              : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
          }`}
        >
          <CalendarIcon className="h-4 w-4" /> Calendriers
        </button>
        <button
          type="button"
          onClick={() => setSubTab('SERVICE_MENU')}
          className={`pb-3 text-sm font-bold border-b-2 transition flex items-center gap-1.5 ${
            subTab === 'SERVICE_MENU'
              ? 'border-[#0E1512] text-[#0E1512] font-semibold'
              : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
          }`}
        >
          <Layers className="h-4 w-4" /> Menu de services
        </button>
        <button
          type="button"
          onClick={() => setSubTab('ROOMS')}
          className={`pb-3 text-sm font-bold border-b-2 transition flex items-center gap-1.5 ${
            subTab === 'ROOMS'
              ? 'border-[#0E1512] text-[#0E1512] font-semibold'
              : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
          }`}
        >
          <DoorOpen className="h-4 w-4" /> Salles (Rooms)
        </button>
        <button
          type="button"
          onClick={() => setSubTab('EQUIPMENT')}
          className={`pb-3 text-sm font-bold border-b-2 transition flex items-center gap-1.5 ${
            subTab === 'EQUIPMENT'
              ? 'border-[#0E1512] text-[#0E1512] font-semibold'
              : 'border-transparent text-[#6E7A74] hover:text-[#0E1512] hover:border-[#E3DDD2]'
          }`}
        >
          <Wrench className="h-4 w-4" /> Équipement
        </button>
      </div>

      {/* SOUS-ONGLET 1 : CALENDARS (Liste & Groupes) */}
      {subTab === 'CALENDARS' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Panneau gauche : Filtres par Groupes */}
          <div className="lg:col-span-3 space-y-4">
            <div className="bg-white border border-[#E3DDD2] rounded-[16px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] p-4 space-y-2">
              <div className="flex items-center justify-between pb-2 border-b border-[#E3DDD2]">
                <span className="text-xs font-bold uppercase tracking-wider text-[#6E7A74]">
                  Groupes
                </span>
                <span className="text-[11px] font-semibold text-[#6E7A74]">
                  {groups.length} groupes
                </span>
              </div>

              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => setSelectedGroupId('ALL')}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition flex items-center justify-between ${
                    selectedGroupId === 'ALL'
                      ? 'bg-[#1FD67A]/15 text-[#0B5D35]'
                      : 'text-[#0E1512] hover:bg-[#FAF8F4]'
                  }`}
                >
                  <span>Tous les calendriers</span>
                  <span className="text-[10px] font-bold bg-white px-2 py-0.5 rounded-full border border-[#E3DDD2]">
                    {calendars.length}
                  </span>
                </button>

                {groups.map((g) => {
                  const count = calendars.filter((c) => c.groupId === g.id).length;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => setSelectedGroupId(g.id)}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition flex items-center justify-between ${
                        selectedGroupId === g.id
                          ? 'bg-[#1FD67A]/15 text-[#0B5D35]'
                          : 'text-[#0E1512] hover:bg-[#FAF8F4]'
                      }`}
                    >
                      <span className="truncate">{g.name}</span>
                      <span className="text-[10px] font-bold bg-white px-2 py-0.5 rounded-full border border-[#E3DDD2]">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Table / Cartes des calendriers */}
          <div className="lg:col-span-9 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#0E1512]">
                {selectedGroupId === 'ALL' ? 'Tous les calendriers' : 'Calendriers du groupe'} (
                {filteredCalendars.length})
              </h3>
              <button
                type="button"
                onClick={onNewCalendar}
                className="btn bg-[#1FD67A] hover:bg-[#19BE6B] text-[#0E1512] font-semibold px-4 py-2 rounded-[10px] text-xs transition cursor-pointer text-xs py-1.5 px-3 flex items-center gap-1.5"
              >
                <Plus className="h-3.5 w-3.5" /> Nouveau calendrier
              </button>
            </div>

            {filteredCalendars.length === 0 ? (
              <div className="bg-white border border-[#E3DDD2] rounded-[16px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] p-10 text-center text-[#6E7A74]">
                <CalendarIcon className="mx-auto h-8 w-8 text-[#A2ADA7] mb-2" />
                <p className="text-sm font-bold text-[#0E1512]">Aucun calendrier trouvé</p>
                <p className="text-xs text-[#6E7A74] mt-1">
                  Créez votre premier calendrier pour commencer à recevoir des réservations.
                </p>
                <button
                  type="button"
                  onClick={onNewCalendar}
                  className="btn bg-[#1FD67A] hover:bg-[#19BE6B] text-[#0E1512] font-semibold px-4 py-2 rounded-[10px] text-xs transition cursor-pointer text-xs mt-4"
                >
                  Créer un calendrier
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredCalendars.map((cal) => {
                  const durations: number[] = Array.isArray(cal.durationsMinutesJson)
                    ? cal.durationsMinutesJson
                    : [30];
                  return (
                    <div
                      key={cal.id}
                      className="bg-white border border-[#E3DDD2] rounded-[16px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] p-4.5 flex flex-wrap items-center justify-between gap-4 hover:border-[#1FD67A]/30 transition"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className="h-10 w-10 rounded-xl text-white font-bold flex items-center justify-center text-sm shadow-xs"
                          style={{ backgroundColor: cal.color || '#2563EB' }}
                        >
                          {cal.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-bold text-[#0E1512]">{cal.name}</h4>
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#FAF8F4] text-blue-700">
                              {cal.type.replace('_', ' ')}
                            </span>
                            {cal.isActive ? (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                                Actif
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">
                                Inactif
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-4 text-xs text-[#6E7A74] mt-1">
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {durations.join(', ')} min
                            </span>
                            {cal.totalPriceCents > 0 && (
                              <span className="flex items-center gap-1 font-semibold text-emerald-600">
                                <CreditCard className="h-3 w-3" />{' '}
                                {cal.totalPriceCents.toLocaleString()} {cal.currency}
                              </span>
                            )}
                            <span className="font-mono text-[#6E7A74]">
                              /widget/bookings/{cal.slug}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onShareCalendar(cal)}
                          className="btn bg-white hover:bg-[#FAF8F4] text-[#0E1512] font-medium border border-[#E3DDD2] px-3 py-1.5 rounded-[10px] text-xs transition cursor-pointer text-xs py-1.5 px-3 flex items-center gap-1"
                        >
                          <Share2 className="h-3.5 w-3.5" /> Partager (5 en 1)
                        </button>
                        <button
                          type="button"
                          onClick={() => onTroubleshootCalendar(cal)}
                          title="Troubleshooting view — Diagnostiquer les créneaux"
                          className="p-1.5 rounded-lg border border-[#E3DDD2] text-[#4A5550] hover:text-[#0E1512] hover:bg-[#1FD67A]/15 transition"
                        >
                          <HelpCircle className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditCalendar(cal)}
                          title="Éditer le calendrier"
                          className="p-1.5 rounded-lg border border-[#E3DDD2] text-[#4A5550] hover:bg-[#FAF8F4]"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCalendar(cal.id)}
                          title="Supprimer le calendrier"
                          className="p-1.5 rounded-lg border border-[#E3DDD2] text-[#6E7A74] hover:text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SOUS-ONGLET 2 : MENU DE SERVICES */}
      {subTab === 'SERVICE_MENU' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#0E1512]">Menus de services</h3>
              <p className="text-xs text-[#6E7A74]">
                Regroupez vos prestations par catégories sur un catalogue interactif.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowMenuModal(true)}
              className="btn bg-[#1FD67A] hover:bg-[#19BE6B] text-[#0E1512] font-semibold px-4 py-2 rounded-[10px] text-xs transition cursor-pointer text-xs py-1.5 px-3 flex items-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" /> + Nouveau menu
            </button>
          </div>

          {serviceMenus.length === 0 ? (
            <div className="bg-white border border-[#E3DDD2] rounded-[16px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] p-10 text-center text-[#6E7A74]">
              <Layers className="mx-auto h-8 w-8 text-[#A2ADA7] mb-2" />
              <p className="text-sm font-bold text-[#0E1512]">Aucun menu de services</p>
              <p className="text-xs text-[#6E7A74] mt-1">
                Créez votre premier catalogue de services.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {serviceMenus.map((sm) => (
                <div
                  key={sm.id}
                  className="bg-white border border-[#E3DDD2] rounded-[16px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] p-5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-base font-bold text-[#0E1512]">{sm.title}</h4>
                    <a
                      href={`/widget/service-menus/${sm.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold text-[#0E1512] hover:underline flex items-center gap-1"
                    >
                      Aperçu <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  {sm.description && <p className="text-xs text-[#4A5550]">{sm.description}</p>}
                  <div className="pt-2 border-t border-[#E3DDD2] flex items-center justify-between text-xs text-[#6E7A74]">
                    <span>{sm.items?.length || 0} services inclus</span>
                    <span className="font-mono">/widget/service-menus/{sm.slug}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SOUS-ONGLET 3 : SALLES (ROOMS) */}
      {subTab === 'ROOMS' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-[#0E1512]">Salles de réunion & Cabines</h3>
              <p className="text-xs text-[#6E7A74]">
                Gérez les capacités d&apos;accueil de vos espaces physiques.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowRoomModal(true)}
              className="btn bg-[#1FD67A] hover:bg-[#19BE6B] text-[#0E1512] font-semibold px-4 py-2 rounded-[10px] text-xs transition cursor-pointer text-xs py-1.5 px-3 flex items-center gap-1"
            >
              <Plus className="h-3.5 w-3.5" /> + Nouvelle salle
            </button>
          </div>

          {rooms.length === 0 ? (
            <div className="bg-white border border-[#E3DDD2] rounded-[16px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] p-10 text-center text-[#6E7A74]">
              <DoorOpen className="mx-auto h-8 w-8 text-[#A2ADA7] mb-2" />
              <p className="text-sm font-bold text-[#0E1512]">Aucune salle configurée</p>
              <p className="text-xs text-[#6E7A74] mt-1">
                Ajoutez vos salles de rendez-vous physiques.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {rooms.map((room) => (
                <div
                  key={room.id}
                  className="bg-white border border-[#E3DDD2] rounded-[16px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] p-5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-[#0E1512]">{room.name}</h4>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#FAF8F4] text-blue-700">
                      Capacité : {room.totalCapacity}
                    </span>
                  </div>
                  {room.description && <p className="text-xs text-[#6E7A74]">{room.description}</p>}
                  <p className="text-[11px] text-[#6E7A74] pt-2 border-t border-[#E3DDD2]">
                    {room.calendars?.length || 0} calendrier(s) associé(s)
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SOUS-ONGLET 4 : ÉQUIPEMENT (calqué sur Screen 10) */}
      {subTab === 'EQUIPMENT' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-[#0E1512]">Equipment</h3>
              <p className="text-xs text-[#6E7A74]">
                Manage inventory and availability of physical equipment required for appointments.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6E7A74]" />
                <input
                  type="text"
                  value={eqSearch}
                  onChange={(e) => setEqSearch(e.target.value)}
                  placeholder="Name"
                  className="input text-xs py-1.5 pl-8 pr-3 w-48 font-medium"
                />
              </div>

              <button
                type="button"
                onClick={() => setShowEquipmentModal(true)}
                className="btn bg-[#1FD67A] hover:bg-[#19BE6B] text-[#0E1512] font-semibold px-4 py-2 rounded-[10px] text-xs transition cursor-pointer text-xs py-1.5 px-3 flex items-center gap-1.5 font-semibold"
              >
                <Plus className="h-3.5 w-3.5" /> + Create equipment
              </button>
            </div>
          </div>

          {/* Table conforme capture 10 (Name, Total quantity, Action dropdown) */}
          <div className="bg-white border border-[#E3DDD2] rounded-[16px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF8F4]/70 border-b border-[#E3DDD2] text-[#4A5550] font-semibold uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Total quantity</th>
                  <th className="py-3 px-4 text-right">Action dropdown</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {equipment.filter((eq) => eq.name.toLowerCase().includes(eqSearch.toLowerCase()))
                  .length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-12 text-center text-[#6E7A74]">
                      <Wrench className="mx-auto h-7 w-7 text-[#A2ADA7] mb-2" />
                      <p className="font-semibold text-[#0E1512]">No equipment found</p>
                      <p className="text-[11px] text-[#6E7A74] mt-0.5">
                        Click &quot;+ Create equipment&quot; to register microphones, projectors or
                        devices.
                      </p>
                    </td>
                  </tr>
                ) : (
                  equipment
                    .filter((eq) => eq.name.toLowerCase().includes(eqSearch.toLowerCase()))
                    .map((eq) => (
                      <tr key={eq.id} className="hover:bg-[#FAF8F4]/40 transition">
                        <td className="py-3 px-4">
                          <p className="font-bold text-[#0E1512]">{eq.name}</p>
                          {eq.description && (
                            <p className="text-[11px] text-[#6E7A74] truncate max-w-xs">
                              {eq.description}
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-semibold text-[#0E1512]">{eq.totalQuantity}</span>
                          {eq.outOfServiceQuantity > 0 && (
                            <span className="ml-2 text-[10px] font-medium text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">
                              ({eq.outOfServiceQuantity} out of service)
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={async () => {
                              if (confirm(`Delete equipment "${eq.name}"?`)) {
                                await fetch(`/api/syncrolum/calendar-equipment?id=${eq.id}`, {
                                  method: 'DELETE',
                                });
                                onRefresh();
                              }
                            }}
                            className="p-1 text-[#6E7A74] hover:text-rose-600 rounded transition"
                            title="Delete equipment"
                          >
                            <Trash2 className="h-4 w-4 inline" />
                          </button>
                        </td>
                      </tr>
                    ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL SALLE */}
      {showRoomModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1512]/60 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSaveRoom}
            className="bg-white border border-[#E3DDD2] rounded-[16px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] w-full max-w-md p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-[#0E1512]">Ajouter une salle</h3>
            <div>
              <label className="text-xs font-semibold text-[#0E1512]">Nom de la salle *</label>
              <input
                type="text"
                required
                value={roomName}
                onChange={(e) => setRoomName(e.target.value)}
                placeholder="Ex: Salle de formation A"
                className="mt-1 input text-sm w-full"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#0E1512]">
                Capacité d&apos;accueil *
              </label>
              <input
                type="number"
                min={1}
                required
                value={roomCapacity}
                onChange={(e) => setRoomCapacity(parseInt(e.target.value, 10))}
                className="mt-1 input text-sm w-full"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#0E1512]">Description</label>
              <textarea
                rows={2}
                value={roomDesc}
                onChange={(e) => setRoomDesc(e.target.value)}
                className="mt-1 input text-sm w-full"
              />
            </div>
            <div className="pt-4 border-t border-[#E3DDD2] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowRoomModal(false)}
                className="btn bg-white hover:bg-[#FAF8F4] text-[#0E1512] font-medium border border-[#E3DDD2] px-3 py-1.5 rounded-[10px] text-xs transition cursor-pointer text-xs"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="btn bg-[#1FD67A] hover:bg-[#19BE6B] text-[#0E1512] font-semibold px-4 py-2 rounded-[10px] text-xs transition cursor-pointer text-xs"
              >
                Créer la salle
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL ÉQUIPEMENT (Conforme capture 10) */}
      {showEquipmentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1512]/60 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSaveEquipment}
            className="bg-white border border-[#E3DDD2] rounded-[16px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-[#0E1512]">Add/edit equipment</h3>
                <p className="text-xs text-[#6E7A74] mt-0.5">Add or edit an equipment.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowEquipmentModal(false)}
                className="text-[#6E7A74] hover:text-[#4A5550] p-1 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#0E1512]">Name *</label>
              <input
                type="text"
                required
                value={eqName}
                onChange={(e) => setEqName(e.target.value)}
                placeholder="Name"
                className="mt-1 input text-sm w-full"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-[#0E1512]">Description</label>
              <textarea
                rows={2}
                value={eqDesc}
                onChange={(e) => setEqDesc(e.target.value)}
                placeholder="Description"
                className="mt-1 input text-sm w-full"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-[#0E1512] flex items-center gap-1">
                  Total quantity <Info className="h-3 w-3 text-[#6E7A74]" />
                </label>
                <div className="mt-1 flex items-center border border-[#E3DDD2] rounded-lg overflow-hidden bg-white">
                  <button
                    type="button"
                    onClick={() => setEqTotal((prev) => Math.max(1, prev - 1))}
                    className="px-2.5 py-1.5 bg-[#FAF8F4] hover:bg-[#FAF8F4] text-[#4A5550] font-bold border-r border-[#E3DDD2]"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min={1}
                    value={eqTotal}
                    onChange={(e) => setEqTotal(parseInt(e.target.value, 10) || 1)}
                    className="w-full text-center text-sm py-1 font-semibold text-[#0E1512] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setEqTotal((prev) => prev + 1)}
                    className="px-2.5 py-1.5 bg-[#FAF8F4] hover:bg-[#FAF8F4] text-[#4A5550] font-bold border-l border-[#E3DDD2]"
                  >
                    +
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-[#0E1512] flex items-center gap-1">
                  Out of service quantity <Info className="h-3 w-3 text-[#6E7A74]" />
                </label>
                <div className="mt-1 flex items-center border border-[#E3DDD2] rounded-lg overflow-hidden bg-white">
                  <button
                    type="button"
                    onClick={() => setEqOutOfService((prev) => Math.max(0, prev - 1))}
                    className="px-2.5 py-1.5 bg-[#FAF8F4] hover:bg-[#FAF8F4] text-[#4A5550] font-bold border-r border-[#E3DDD2]"
                  >
                    -
                  </button>
                  <input
                    type="number"
                    min={0}
                    value={eqOutOfService}
                    onChange={(e) => setEqOutOfService(parseInt(e.target.value, 10) || 0)}
                    className="w-full text-center text-sm py-1 font-semibold text-[#0E1512] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setEqOutOfService((prev) => prev + 1)}
                    className="px-2.5 py-1.5 bg-[#FAF8F4] hover:bg-[#FAF8F4] text-[#4A5550] font-bold border-l border-[#E3DDD2]"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Select calendar (conforme capture 10) */}
            <div>
              <label className="text-xs font-semibold text-[#0E1512] block">Select calendar</label>
              <p className="text-[11px] text-[#6E7A74] mb-1">
                You can select multiple service calendars to associate with equipment.
              </p>
              <select
                multiple
                value={eqCalIds}
                onChange={(e) => {
                  const selected = Array.from(e.target.selectedOptions, (opt) => opt.value);
                  setEqCalIds(selected);
                }}
                className="select text-xs w-full py-1.5 min-h-[70px]"
              >
                {calendars.map((cal) => (
                  <option key={cal.id} value={cal.id}>
                    {cal.name} ({cal.slug})
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-4 border-t border-[#E3DDD2] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowEquipmentModal(false)}
                className="btn bg-white hover:bg-[#FAF8F4] text-[#0E1512] font-medium border border-[#E3DDD2] px-3 py-1.5 rounded-[10px] text-xs transition cursor-pointer text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn bg-[#1FD67A] hover:bg-[#19BE6B] text-[#0E1512] font-semibold px-4 py-2 rounded-[10px] text-xs transition cursor-pointer text-xs"
              >
                Create
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL MENU DE SERVICES */}
      {showMenuModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1512]/60 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSaveMenu}
            className="bg-white border border-[#E3DDD2] rounded-[16px] shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)] w-full max-w-md p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-[#0E1512]">Créer un menu de services</h3>
            <div>
              <label className="text-xs font-semibold text-[#0E1512]">Titre du catalogue *</label>
              <input
                type="text"
                required
                value={menuTitle}
                onChange={(e) => {
                  setMenuTitle(e.target.value);
                  if (!menuSlug) {
                    setMenuSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
                  }
                }}
                placeholder="Ex: Formations & Masterclasses VIP"
                className="mt-1 input text-sm w-full"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#0E1512]">Slug public *</label>
              <input
                type="text"
                required
                value={menuSlug}
                onChange={(e) => setMenuSlug(e.target.value)}
                placeholder="formations-vip"
                className="mt-1 input text-sm w-full font-mono"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[#0E1512]">Description</label>
              <textarea
                rows={2}
                value={menuDesc}
                onChange={(e) => setMenuDesc(e.target.value)}
                className="mt-1 input text-sm w-full"
              />
            </div>
            <div className="pt-4 border-t border-[#E3DDD2] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowMenuModal(false)}
                className="btn bg-white hover:bg-[#FAF8F4] text-[#0E1512] font-medium border border-[#E3DDD2] px-3 py-1.5 rounded-[10px] text-xs transition cursor-pointer text-xs"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="btn bg-[#1FD67A] hover:bg-[#19BE6B] text-[#0E1512] font-semibold px-4 py-2 rounded-[10px] text-xs transition cursor-pointer text-xs"
              >
                Créer le menu
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
