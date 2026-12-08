'use client';

import React, { useState } from 'react';
import { DNS_RECORDS_DATA, SMTP_BOUNCES_DATA } from '@/data/emailStudioMockData';

export interface DnsAndSmtpDiagnosticsProps {
  onToast?: (message: string) => void;
}

export function DnsAndSmtpDiagnostics({ onToast = () => {} }: DnsAndSmtpDiagnosticsProps) {
  const [subView, setSubView] = useState<'dns' | 'audit' | 'logs'>('dns');
  const [newDomain, setNewDomain] = useState<string>('send.clinique-abidjan-nord.ci');
  const [domainType, setDomainType] = useState<'subdomain' | 'apex'>('subdomain');
  const [isAddDomainModalOpen, setIsAddDomainModalOpen] = useState<boolean>(false);

  const copyRecord = (val: string, label: string) => {
    navigator.clipboard?.writeText(val);
    onToast(`${label} copié dans le presse-papier.`);
  };

  return (
    <div className="space-y-6">
      {/* Sous-navigation DNS / Audit 10/10 / Logs SMTP */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-3">
        <div className="flex items-center gap-1.5 flex-wrap text-xs">
          <button
            type="button"
            onClick={() => setSubView('dns')}
            className={`px-3 py-1.5 rounded-lg font-medium ${
              subView === 'dns'
                ? 'bg-[#00685f] text-white font-semibold'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Domaines DNS (SPF / DKIM / DMARC)
          </button>
          <button
            type="button"
            onClick={() => setSubView('audit')}
            className={`px-3 py-1.5 rounded-lg font-medium ${
              subView === 'audit'
                ? 'bg-[#00685f] text-white font-semibold'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Audit Délivrabilité (Score 10/10)
          </button>
          <button
            type="button"
            onClick={() => setSubView('logs')}
            className={`px-3 py-1.5 rounded-lg font-medium ${
              subView === 'logs'
                ? 'bg-[#00685f] text-white font-semibold'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Logs & Rebonds SMTP (RFC 5321)
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsAddDomainModalOpen(true)}
          className="h-8 px-3.5 rounded-lg bg-[#00685f] hover:bg-[#0F766E] text-white text-xs font-semibold"
        >
          + Ajouter un domaine d&apos;envoi
        </button>
      </div>

      {/* Vue Domaines DNS */}
      {subView === 'dns' && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-lg font-bold font-mono text-slate-900">syncrolum.com</h2>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  ✓ Vérifié & Opérationnel (100% Pass)
                </span>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-slate-100 text-slate-600">
                  Domaine Primaire • IP 185.190.22.41
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1.5">
                Sélecteur DKIM :{' '}
                <code className="font-mono text-slate-800">sync1._domainkey.syncrolum.com</code> •
                Certificat TLS 1.3 Actif • Délivrabilité :{' '}
                <strong className="text-emerald-700">99,8%</strong>
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onToast('Vérification DNS effectuée : 6/6 enregistrements valides.')}
                className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700"
              >
                Vérifier les DNS maintenant
              </button>
              <button
                type="button"
                onClick={() => setSubView('audit')}
                className="h-9 px-3.5 rounded-lg border border-teal-200 bg-[#F0FDFA] text-xs font-semibold text-[#00685f]"
              >
                Tester la délivrabilité (10/10)
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 text-slate-500 uppercase text-[11px] border-b border-slate-200">
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Nom d&apos;hôte / Clé</th>
                    <th className="py-3 px-4">Valeur / Cible Requise</th>
                    <th className="py-3 px-4">Statut & TTL</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {DNS_RECORDS_DATA.map((rec) => (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono font-semibold text-slate-800 whitespace-nowrap">
                        {rec.type}
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                        {rec.host}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-700 break-all">
                        &quot;{rec.value}&quot;
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {rec.statusLabel}
                        </span>
                        <span className="text-slate-400 font-mono ml-1.5">· TTL {rec.ttl}</span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => copyRecord(rec.value, rec.type)}
                          className="h-7 px-2.5 rounded border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium"
                        >
                          Copier
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Vue Audit Délivrabilité 10/10 */}
      {subView === 'audit' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  ✓ RFC 5321 Certifié • Score Maximal
                </span>
                <h3 className="text-lg font-bold text-slate-900 mt-0.5">
                  Score de Réputation : 10 / 10 (Indice de confiance 99.98%)
                </h3>
              </div>
              <span className="text-2xl font-bold font-mono text-emerald-700 tabular-nums">
                10/10
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-semibold text-slate-900">SPF / DKIM 2048 / DMARC p=reject</div>
                <p className="text-slate-600 mt-1">
                  +3.0 / 3.0 pts • Signature rsa-sha256 intacte • Rapports RUA actifs.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-semibold text-slate-900">SpamAssassin & RBL (0 / 84)</div>
                <p className="text-slate-600 mt-1">
                  Pénalité -0.001 • 0 liste noire active • IP Abidjan DC1 réchauffée 99.8%.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-semibold text-slate-900">
                  En-tête RFC 8058 List-Unsubscribe
                </div>
                <p className="text-slate-600 mt-1">
                  Désinscription 1-clic validée • Ratio texte/image 68% / 32%.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="font-semibold text-slate-900">Poids HTML & TLS 1.3</div>
                <p className="text-slate-600 mt-1">
                  48.2 Ko (&lt; 102 Ko Gmail cut) • Chiffrement TLS_AES_256_GCM_SHA384.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3 text-xs">
            <h4 className="font-bold text-slate-900">Placement en Boîte Réelle (100% Inbox)</h4>
            {[
              { provider: 'Google Workspace (Gmail)', status: 'Principale' },
              { provider: 'Microsoft 365 (Exchange)', status: 'Prioritaire' },
              { provider: 'Yahoo Mail / AOL', status: 'Principale' },
              { provider: 'Apple Mail / iCloud', status: 'Principale' },
            ].map((item) => (
              <div
                key={item.provider}
                className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between"
              >
                <span className="font-medium text-slate-800">{item.provider}</span>
                <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold text-[11px]">
                  {item.status}
                </span>
              </div>
            ))}
            <div className="p-2.5 rounded-lg bg-slate-900 text-slate-200 font-mono text-[11px] break-all">
              https://audit.syncrolum.com/report/mt-abj-910492 (SHA-256: a8f9c1...33d2)
            </div>
          </div>
        </div>
      )}

      {/* Vue Logs & Rebonds SMTP */}
      {subView === 'logs' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <div className="xl:col-span-6 bg-slate-900 text-slate-300 rounded-xl p-4 font-mono text-[11px] space-y-1.5 overflow-x-auto">
            <div className="text-teal-400 font-semibold pb-2 border-b border-slate-800">
              Console d&apos;Audit des Anomalies & Rejets SMTP (4xx / 5xx) — TLS 1.3
            </div>
            <div>[14:39:12.418 UTC] [SMTP-OUT] CONNECT 185.190.22.41:25 -&gt; 104.47.54.36:25</div>
            <div>
              [14:39:12.721 UTC] [TLS-HANDSHAKE] Cipher: TLS_AES_256_GCM_SHA384 | Cert: Valid
            </div>
            <div className="text-red-400 bg-red-950/40 p-1.5 rounded">
              [14:39:12.910 UTC] [SMTP-IN:550] &lt;-- 550 5.1.1 User unknown (Rebond Dur)
              [AUTO-DROPPED]
            </div>
            <div className="text-amber-400 bg-amber-950/40 p-1.5 rounded">
              [14:38:07.410 UTC] [SMTP-IN:451] &lt;-- 451 4.4.0 Mailbox temporarily unavailable
              (Rebond Doux) [RETRY: H+1]
            </div>
          </div>

          <div className="xl:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 text-xs font-bold text-slate-900">
              Registre d&apos;Analyse des Échecs & Rebonds Récents
            </div>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-500 uppercase text-[10px] border-b border-slate-200">
                  <th className="py-2.5 px-3">Horodatage</th>
                  <th className="py-2.5 px-3">Destinataire</th>
                  <th className="py-2.5 px-3">Code</th>
                  <th className="py-2.5 px-3">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {SMTP_BOUNCES_DATA.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 px-3 font-mono text-slate-500">{b.timestamp}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-900">{b.recipient}</td>
                    <td className="py-2.5 px-3 font-mono font-semibold">{b.smtpCode}</td>
                    <td className="py-2.5 px-3 text-slate-700">{b.actionTaken}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modale d'ajout de domaine d'envoi */}
      {isAddDomainModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-white rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Ajouter un domaine d&apos;envoi personnalisé (Étape 1 / 2)
              </h3>
              <button
                type="button"
                onClick={() => setIsAddDomainModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-sm"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <button
                type="button"
                onClick={() => setDomainType('subdomain')}
                className={`p-3 rounded-xl border text-left ${
                  domainType === 'subdomain'
                    ? 'border-[#00685f] bg-[#F0FDFA] font-semibold text-[#00685f]'
                    : 'border-slate-200 text-slate-700'
                }`}
              >
                Sous-domaine dédié (Recommandé)
              </button>
              <button
                type="button"
                onClick={() => setDomainType('apex')}
                className={`p-3 rounded-xl border text-left ${
                  domainType === 'apex'
                    ? 'border-[#00685f] bg-[#F0FDFA] font-semibold text-[#00685f]'
                    : 'border-slate-200 text-slate-700'
                }`}
              >
                Domaine racine
              </button>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-700">
                FQDN du domaine / sous-domaine
              </label>
              <input
                type="text"
                value={newDomain}
                onChange={(e) => setNewDomain(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 font-mono text-xs text-slate-900"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAddDomainModalOpen(false)}
                className="h-9 px-4 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAddDomainModalOpen(false);
                  onToast(
                    `5 enregistrements DNS (SPF, DKIM 2048, DMARC p=reject, CNAME, MX) générés pour ${newDomain}.`,
                  );
                }}
                className="h-9 px-4 rounded-lg bg-[#00685f] text-white text-xs font-semibold"
              >
                Continuer & Générer les clés DNS →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
