'use client';

import React, { useState } from 'react';
import { ChevronLeft, X, Clock, Radio, Linkedin } from 'lucide-react';

export interface EditAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  topicTitle: string;
  initialAlertName?: string;
  initialSensitivity?: 'MAJOR_SPIKES' | 'BALANCED' | 'CATCH_ALL';
  initialFrequency?: 'DAILY' | 'WEEKLY';
  initialRecipientEmail?: string;
  onSave: (data: {
    name: string;
    watchedMetrics: string[];
    sensitivity: 'MAJOR_SPIKES' | 'BALANCED' | 'CATCH_ALL';
    frequency: 'DAILY' | 'WEEKLY';
    recipientEmails: string[];
  }) => Promise<void>;
}

export function EditAlertModal({
  isOpen,
  onClose,
  topicTitle,
  initialAlertName = 'New alert',
  initialSensitivity = 'BALANCED',
  initialFrequency = 'DAILY',
  initialRecipientEmail = 'me@yourbrand.com',
  onSave,
}: EditAlertModalProps) {
  const [alertName, setAlertName] = useState(initialAlertName);
  const [alertSensitivity, setAlertSensitivity] = useState<
    'MAJOR_SPIKES' | 'BALANCED' | 'CATCH_ALL'
  >(initialSensitivity);
  const [alertFrequency, setAlertFrequency] = useState<'DAILY' | 'WEEKLY'>(initialFrequency);
  const [alertSendTo, setAlertSendTo] = useState(initialRecipientEmail);
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave({
        name: alertName,
        watchedMetrics: ['MENTIONS', 'NEGATIVE_SENTIMENT'],
        sensitivity: alertSensitivity,
        frequency: alertFrequency,
        recipientEmails: [alertSendTo],
      });
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div>
              <h3 className="text-base font-black text-slate-900">Edit alert</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Notify me when &quot;{topicTitle}&quot; moves
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Split Screen Body */}
        <div className="grid md:grid-cols-2 flex-1 overflow-y-auto divide-y md:divide-y-0 md:divide-x divide-slate-100">
          {/* Left Column : Configuration Form */}
          <div className="p-6 space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">Alert name</label>
              <input
                type="text"
                value={alertName}
                onChange={(e) => setAlertName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 font-medium"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">What to watch</label>
              <div className="relative">
                <select className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer appearance-none">
                  <option>2 metrics selected</option>
                  <option>Negative sentiment &amp; Mentions spike</option>
                  <option>All volume shifts</option>
                </select>
                <div className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </div>
              </div>
            </div>

            {/* Sensitivity Slider */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-800">How sensitive?</label>
              <input
                type="range"
                min="0"
                max="2"
                step="1"
                value={
                  alertSensitivity === 'MAJOR_SPIKES' ? 0 : alertSensitivity === 'BALANCED' ? 1 : 2
                }
                onChange={(e) => {
                  const v = Number(e.target.value);
                  if (v === 0) setAlertSensitivity('MAJOR_SPIKES');
                  else if (v === 1) setAlertSensitivity('BALANCED');
                  else setAlertSensitivity('CATCH_ALL');
                }}
                className="w-full accent-blue-600 cursor-pointer h-1.5 bg-slate-200 rounded-lg appearance-none"
              />

              <div className="flex justify-between text-[11px] font-semibold text-slate-500">
                <span
                  className={alertSensitivity === 'MAJOR_SPIKES' ? 'text-blue-600 font-bold' : ''}
                >
                  Only major spikes
                </span>
                <span className={alertSensitivity === 'BALANCED' ? 'text-blue-600 font-bold' : ''}>
                  Balanced
                </span>
                <span className={alertSensitivity === 'CATCH_ALL' ? 'text-blue-600 font-bold' : ''}>
                  Catch everything
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 mt-2">
                <span className="text-xs font-bold text-slate-800">
                  {alertSensitivity === 'MAJOR_SPIKES'
                    ? 'Triggers at ±50% moves'
                    : alertSensitivity === 'BALANCED'
                      ? 'Triggers at ±25% moves'
                      : 'Triggers at ±10% moves'}
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700">
                  Recommended
                </span>
              </div>
            </div>

            {/* Frequency Buttons */}
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">How often?</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAlertFrequency('DAILY')}
                  className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    alertFrequency === 'DAILY'
                      ? 'border-2 border-blue-600 text-blue-600 bg-blue-50/40 shadow-xs'
                      : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Daily
                </button>
                <button
                  type="button"
                  onClick={() => setAlertFrequency('WEEKLY')}
                  className={`py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    alertFrequency === 'WEEKLY'
                      ? 'border-2 border-blue-600 text-blue-600 bg-blue-50/40 shadow-xs'
                      : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Weekly
                </button>
              </div>
              <span className="text-[11px] text-slate-500 mt-1.5 flex items-center gap-1.5">
                <Clock className="w-3 h-3 text-slate-400" />
                <span>
                  {alertFrequency === 'DAILY'
                    ? 'Sends every morning at 9:00 AM'
                    : 'Sends every Monday morning at 9:00 AM'}
                </span>
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">Send to</label>
              <div className="flex items-center justify-between px-3.5 py-2 rounded-xl border border-slate-200 bg-white">
                <input
                  type="email"
                  value={alertSendTo}
                  onChange={(e) => setAlertSendTo(e.target.value)}
                  className="w-full text-xs font-medium text-slate-800 focus:outline-none"
                  placeholder="alerts@yourbrand.com"
                />
              </div>
            </div>
          </div>

          {/* Right Column : EMAIL PREVIEW */}
          <div className="p-6 bg-slate-50/60 space-y-4">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span>EMAIL PREVIEW</span>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
              <h4 className="text-sm font-black text-slate-900">
                1 spike detected for &quot;{topicTitle}&quot;
              </h4>

              <div className="flex items-center justify-between text-xs text-slate-500 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
                    <Radio className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 flex items-center gap-1">
                      <span>Social intelligence</span>
                      <span className="font-normal text-slate-400">
                        &lt;alerts@yourbrand.com&gt;
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400 flex items-center gap-0.5">
                      <span>to me</span>
                      <svg
                        className="w-3 h-3 inline"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M19 9l-7 7-7-7"
                        />
                      </svg>
                    </div>
                  </div>
                </div>
                <span className="text-[11px] text-slate-400 font-mono">9:41 AM</span>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                1 of 2 watched metrics are moving on &quot;{topicTitle}&quot; ·{' '}
                {alertSensitivity === 'MAJOR_SPIKES'
                  ? 'major sensitivity (±50%)'
                  : alertSensitivity === 'BALANCED'
                    ? 'balanced sensitivity (±25%)'
                    : 'catch-all sensitivity (±10%)'}
                .
              </p>

              {/* BIGGEST MOVER BOX */}
              <div className="p-4 rounded-2xl bg-[#FFF5F5] border border-rose-200/70 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-rose-600 block">
                  BIGGEST MOVER
                </span>
                <div className="text-xs font-semibold text-slate-800">Negative sentiment</div>
                <div className="flex items-baseline justify-between pt-1">
                  <div className="text-2xl font-black text-slate-900 flex items-baseline gap-1.5">
                    <span>269</span>
                    <span className="text-xs font-normal text-slate-500">negative mentions</span>
                  </div>
                  {/* Ascending Smooth Sparkline */}
                  <svg
                    className="w-20 h-8 text-rose-500 stroke-current"
                    fill="none"
                    viewBox="0 0 100 40"
                  >
                    <path
                      d="M 5 35 Q 25 32, 40 28 T 70 18 T 95 6"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <span className="text-[11px] text-rose-600 font-semibold block pt-0.5">
                  ↑ 28% from 210 the previous 7 days
                </span>
              </div>

              {/* WHAT'S DRIVING IT BOX */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200/90 space-y-2.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                  WHAT&apos;S DRIVING IT
                </span>
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Linkedin className="w-4 h-4 text-blue-600 fill-blue-600" />
                  <span>LinkedIn drove +62% of the lift</span>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs text-slate-700 space-y-1.5 leading-relaxed">
                  <p>
                    &quot;Your Brand just shipped the feature we have all been waiting for. This
                    changes how we run client reporting. 🚀&quot;
                  </p>
                  <div className="text-[10px] text-slate-400 font-medium">
                    @growthmarketer · 4.2K reactions · 312 reposts
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-100 bg-white flex items-center justify-between">
          <span className="text-xs text-slate-500 font-medium">2 metrics</span>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 cursor-pointer transition-all disabled:opacity-50"
          >
            {isSaving ? 'Enregistrement...' : 'Save changes'}
          </button>
        </div>
      </div>
    </div>
  );
}
