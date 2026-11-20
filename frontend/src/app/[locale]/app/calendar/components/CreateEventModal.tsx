'use client';

import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Loader2 } from 'lucide-react';

interface CreateEventModalProps {
  open: boolean;
  onClose: () => void;
  calendars: Array<{ id: string; name: string }>;
  onCreated: () => void;
}

export function CreateEventModal({ open, onClose, calendars, onCreated }: CreateEventModalProps) {
  const [title, setTitle] = useState('');
  const [calendarId, setCalendarId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('10:30');
  const [meetingUrl, setMeetingUrl] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const startAt = new Date(`${date}T${startTime}:00.000Z`).toISOString();
      const endAt = new Date(`${date}T${endTime}:00.000Z`).toISOString();

      const res = await fetch('/api/syncrolum/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          calendarId: calendarId || null,
          startAt,
          endAt,
          meetingUrl: meetingUrl || null,
          description: description || null,
          status: 'CONFIRMED',
        }),
      });

      if (res.ok) {
        onCreated();
        onClose();
        setTitle('');
        setDescription('');
        setMeetingUrl('');
      } else {
        const err = await res.json();
        alert(err.error || 'Erreur lors de la création');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Planifier un rendez-vous" maxWidth="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-xs font-semibold text-ink-700">Titre de l&apos;événement *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex: Coaching 1-to-1 avec Kouassi"
            className="mt-1 input text-sm w-full"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-ink-700">Calendrier associé</label>
          <select
            value={calendarId}
            onChange={(e) => setCalendarId(e.target.value)}
            className="mt-1 select text-sm w-full"
          >
            <option value="">Aucun (Événement libre)</option>
            {calendars.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-semibold text-ink-700">Date *</label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1 input text-sm w-full"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-ink-700">Début *</label>
            <input
              type="time"
              required
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="mt-1 input text-sm w-full text-center"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-ink-700">Fin *</label>
            <input
              type="time"
              required
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="mt-1 input text-sm w-full text-center"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-ink-700">
            Lien de visioconférence (Google Meet / Zoom)
          </label>
          <input
            type="url"
            value={meetingUrl}
            onChange={(e) => setMeetingUrl(e.target.value)}
            placeholder="https://meet.google.com/..."
            className="mt-1 input text-sm w-full font-mono"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-ink-700">Notes & Description</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1 input text-sm w-full"
          />
        </div>

        <div className="pt-4 border-t border-ink-100 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn btn-secondary text-xs">
            Annuler
          </button>
          <button type="submit" disabled={loading} className="btn btn-primary text-xs">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Créer le rendez-vous'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
