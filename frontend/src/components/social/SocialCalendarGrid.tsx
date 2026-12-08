'use client';

import React, { useMemo, useState } from 'react';
import { ScheduledSocialPost, SocialNetwork } from '@/types/socialPlanner';

interface SocialCalendarGridProps {
  mode: 'week' | 'month';
  posts: ScheduledSocialPost[];
  timezone?: string;
  onCreateInSlot: (dateLabel: string, timeText: string) => void;
  onSelectPost: (post: ScheduledSocialPost) => void;
  onMovePost: (postId: string, targetDateText: string, targetIsoDate: string) => void;
}

interface CalendarDayCell {
  isoKey: string;
  dayNumber: number;
  shortDayName: string;
  fullDayName: string;
  headerLabel: string;
  dateTextValue: string;
  isCurrentMonth: boolean;
  isToday: boolean;
  isWeekend: boolean;
  dayIndex: number;
}

const WEEK_HEADERS = [
  { key: 'lun', label: 'Lundi', isWeekend: false },
  { key: 'mar', label: 'Mardi', isWeekend: false },
  { key: 'mer', label: 'Mercredi', isWeekend: false },
  { key: 'jeu', label: 'Jeudi', isWeekend: false },
  { key: 'ven', label: 'Vendredi', isWeekend: false },
  { key: 'sam', label: 'Samedi', isWeekend: true },
  { key: 'dim', label: 'Dimanche', isWeekend: true },
];

const CHANNEL_BADGE_STYLES: Record<SocialNetwork, string> = {
  FB: 'bg-blue-50 text-blue-700 border-blue-200',
  IG: 'bg-pink-50 text-pink-700 border-pink-200',
  TH: 'bg-slate-100 text-slate-800 border-slate-300',
  LI: 'bg-sky-50 text-sky-800 border-sky-200',
  X: 'bg-slate-100 text-slate-900 border-slate-300',
  GBP: 'bg-amber-50 text-amber-800 border-amber-200',
  PI: 'bg-rose-50 text-rose-700 border-rose-200',
  TT: 'bg-teal-50 text-teal-800 border-teal-200',
};

const STATUS_BADGE_STYLES: Record<ScheduledSocialPost['status'], string> = {
  Programmé: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Publié: 'bg-slate-100 text-slate-700 border-slate-200',
  'En attente': 'bg-amber-50 text-amber-800 border-amber-200',
  Brouillon: 'bg-slate-100 text-slate-500 border-slate-200',
};

function buildNovember2026Cells(): CalendarDayCell[] {
  const cells: CalendarDayCell[] = [];
  const start = new Date(Date.UTC(2026, 9, 26));

  for (let i = 0; i < 35; i++) {
    const current = new Date(start.getTime() + i * 86_400_000);
    const dayNumber = current.getUTCDate();
    const month = current.getUTCMonth();
    const weekdayIdx = i % 7;
    const headerInfo = WEEK_HEADERS[weekdayIdx]!;
    const isCurrentMonth = month === 10;
    const isToday = month === 10 && dayNumber === 27;

    const monthShort = month === 9 ? 'oct.' : month === 10 ? 'nov.' : 'déc.';
    const formattedDate = `${String(dayNumber).padStart(2, '0')} ${monthShort} 2026`;

    cells.push({
      isoKey: current.toISOString().slice(0, 10),
      dayNumber,
      shortDayName: headerInfo.key,
      fullDayName: headerInfo.label,
      headerLabel: `${headerInfo.label.slice(0, 3)} ${String(dayNumber).padStart(2, '0')} ${monthShort}`,
      dateTextValue: isToday ? `Aujourd'hui · ${formattedDate}` : formattedDate,
      isCurrentMonth,
      isToday,
      isWeekend: headerInfo.isWeekend,
      dayIndex: i,
    });
  }

  return cells;
}

function getPostsForCell(
  posts: ScheduledSocialPost[],
  cell: CalendarDayCell,
): ScheduledSocialPost[] {
  if (!cell.isCurrentMonth) return [];

  return posts.filter((post) => {
    const normalizedDate = post.dateText.toLowerCase();
    if (normalizedDate.includes(cell.isoKey)) return true;
    if (cell.isToday && normalizedDate.includes("aujourd'hui")) return true;
    if (cell.dayNumber === 28 && normalizedDate.includes('28 nov')) return true;
    if (cell.dayNumber === 29 && normalizedDate.includes('29 nov')) return true;
    if (
      cell.dayNumber === 2 &&
      cell.isoKey.startsWith('2026-12') &&
      normalizedDate.includes('02 déc')
    )
      return true;
    if (
      cell.dayNumber === 4 &&
      cell.isoKey.startsWith('2026-12') &&
      normalizedDate.includes('04 déc')
    )
      return true;
    if (
      cell.dayNumber === 27 &&
      cell.isoKey.startsWith('2026-11') &&
      normalizedDate.includes('27 nov')
    )
      return true;
    return false;
  });
}

export function SocialCalendarGrid({
  mode,
  posts,
  timezone = 'GMT+0',
  onCreateInSlot,
  onSelectPost,
  onMovePost,
}: SocialCalendarGridProps) {
  const [weekOffset, setWeekOffset] = useState<number>(3);
  const [draggedPostId, setDraggedPostId] = useState<string | null>(null);
  const [dropTargetIso, setDropTargetIso] = useState<string | null>(null);

  const allCells = useMemo(() => buildNovember2026Cells(), []);

  const visibleCells = useMemo(() => {
    if (mode === 'month') {
      return allCells;
    }
    const clampedStart = Math.max(0, Math.min(28, weekOffset * 7));
    return allCells.slice(clampedStart, clampedStart + 7);
  }, [allCells, mode, weekOffset]);

  const activeWeekRangeLabel = useMemo(() => {
    const first = visibleCells[0];
    const last = visibleCells[visibleCells.length - 1];
    if (!first || !last) return 'Novembre 2026';
    return `${first.headerLabel} — ${last.headerLabel} 2026`;
  }, [visibleCells]);

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, postId: string) => {
    setDraggedPostId(postId);
    e.dataTransfer.setData('text/plain', postId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOverCell = (e: React.DragEvent<HTMLDivElement>, cell: CalendarDayCell) => {
    if (!cell.isCurrentMonth) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dropTargetIso !== cell.isoKey) {
      setDropTargetIso(cell.isoKey);
    }
  };

  const handleDropOnCell = (e: React.DragEvent<HTMLDivElement>, cell: CalendarDayCell) => {
    e.preventDefault();
    const postId = e.dataTransfer.getData('text/plain') || draggedPostId;
    setDropTargetIso(null);
    setDraggedPostId(null);

    if (!postId || !cell.isCurrentMonth) return;
    onMovePost(postId, cell.dateTextValue, cell.isoKey);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs space-y-0">
      <div className="px-4 py-3 bg-slate-50/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-900">
            {mode === 'week' ? `Vue Semaine • ${activeWeekRangeLabel}` : 'Vue Mois • Novembre 2026'}
          </span>
          <span className="px-2 py-0.5 rounded-full text-[11px] font-mono bg-white border border-slate-200 text-slate-600">
            {timezone}
          </span>
        </div>

        <div className="flex items-center gap-1.5 text-xs">
          {mode === 'week' && (
            <>
              <button
                type="button"
                onClick={() => setWeekOffset((w) => Math.max(0, w - 1))}
                disabled={weekOffset === 0}
                className="h-7 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 font-medium"
              >
                ← Semaine préc.
              </button>
              <button
                type="button"
                onClick={() => setWeekOffset(3)}
                className="h-7 px-2.5 rounded-lg border border-teal-200 bg-[#F0FDFA] text-[#00685f] font-semibold"
              >
                Cette semaine
              </button>
              <button
                type="button"
                onClick={() => setWeekOffset((w) => Math.min(4, w + 1))}
                disabled={weekOffset === 4}
                className="h-7 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 text-slate-700 font-medium"
              >
                Semaine suiv. →
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-7 bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
        {WEEK_HEADERS.map((col) => (
          <div
            key={col.key}
            className={`py-2.5 px-2 text-center border-r last:border-r-0 border-slate-200 ${
              col.isWeekend ? 'bg-slate-100/70' : ''
            }`}
          >
            {col.label}
          </div>
        ))}
      </div>

      <div
        className={`grid grid-cols-7 divide-x divide-y divide-slate-200 ${
          mode === 'week' ? 'min-h-[460px]' : 'auto-rows-[minmax(132px,auto)]'
        }`}
      >
        {visibleCells.map((cell) => {
          const cellPosts = getPostsForCell(posts, cell);
          const isDropHovered = dropTargetIso === cell.isoKey && cell.isCurrentMonth;

          return (
            <div
              key={cell.isoKey}
              onDragOver={(e) => handleDragOverCell(e, cell)}
              onDragLeave={() => {
                if (dropTargetIso === cell.isoKey) setDropTargetIso(null);
              }}
              onDrop={(e) => handleDropOnCell(e, cell)}
              className={`p-2 flex flex-col justify-between transition-all group ${
                !cell.isCurrentMonth
                  ? 'bg-slate-50/70 text-slate-400'
                  : isDropHovered
                    ? 'bg-teal-50/90 ring-2 ring-inset ring-[#00685f]'
                    : cell.isToday
                      ? 'bg-[#F0FDFA]/50 ring-1 ring-inset ring-[#00685f]/40'
                      : cell.isWeekend
                        ? 'bg-slate-50/35 hover:bg-slate-50/70'
                        : 'bg-white hover:bg-slate-50/50'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        cell.isToday
                          ? 'w-6 h-6 rounded-full bg-[#00685f] text-white font-bold flex items-center justify-center'
                          : cell.isCurrentMonth
                            ? 'font-semibold text-slate-800'
                            : 'text-slate-400'
                      }`}
                    >
                      {cell.dayNumber}
                    </span>
                    {cell.isToday && (
                      <span className="text-[10px] font-semibold uppercase text-[#00685f]">
                        Aujourd&apos;hui
                      </span>
                    )}
                  </div>

                  {cell.isCurrentMonth && (
                    <button
                      type="button"
                      onClick={() => onCreateInSlot(cell.headerLabel, '09:30')}
                      title={`Planifier sur ${cell.headerLabel}`}
                      className="opacity-0 group-hover:opacity-100 h-5 px-1.5 rounded bg-slate-100 hover:bg-[#00685f] hover:text-white text-[10px] font-semibold text-slate-600 transition-all"
                    >
                      + Post
                    </button>
                  )}
                </div>

                <div className="space-y-1.5">
                  {cellPosts.map((post) => {
                    const isDragging = draggedPostId === post.id;
                    return (
                      <div
                        key={post.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, post.id)}
                        onDragEnd={() => {
                          setDraggedPostId(null);
                          setDropTargetIso(null);
                        }}
                        onClick={() => {
                          if (!draggedPostId) onSelectPost(post);
                        }}
                        className={`p-2 rounded-lg bg-white border border-slate-200 hover:border-[#00685f] shadow-2xs cursor-grab active:cursor-grabbing space-y-1 transition-all ${
                          isDragging ? 'opacity-50 scale-[0.98]' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-mono font-bold text-[#00685f] tabular-nums">
                            ⋮⋮ {post.timeText}
                          </span>
                          <span
                            className={`px-1.5 py-0.2 rounded text-[9px] font-semibold border ${
                              STATUS_BADGE_STYLES[post.status]
                            }`}
                          >
                            {post.status}
                          </span>
                        </div>

                        <p className="text-[11px] font-semibold text-slate-900 line-clamp-2 leading-snug">
                          {post.title}
                        </p>

                        <div className="flex items-center gap-1 flex-wrap pt-0.5">
                          {post.channels.map((ch) => (
                            <span
                              key={ch}
                              className={`px-1 py-0.2 rounded text-[9px] font-mono font-bold border ${
                                CHANNEL_BADGE_STYLES[ch]
                              }`}
                            >
                              {ch}
                            </span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {mode === 'week' && cellPosts.length === 0 && cell.isCurrentMonth && (
                <button
                  type="button"
                  onClick={() => onCreateInSlot(cell.headerLabel, '10:00')}
                  className="my-auto py-4 px-2 rounded-lg border border-dashed border-slate-200 hover:border-[#00685f] text-[11px] text-slate-400 hover:text-[#00685f] text-center transition-colors"
                >
                  {isDropHovered ? 'Déposer ici' : 'Créneau libre • + Ajouter'}
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <div className="flex items-center gap-3 flex-wrap">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-600" />
            Programmé
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            En attente
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-slate-400" />
            Brouillon
          </span>
        </div>
        <span>
          Glissez une carte vers un autre jour ou cliquez pour ouvrir l&apos;édition rapide
        </span>
      </div>
    </div>
  );
}
