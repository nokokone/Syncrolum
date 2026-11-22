'use client';

import React, { useState } from 'react';
import { FileText, Plus, Search, Download, Send } from 'lucide-react';

export function DocumentsView() {
  const [search, setSearch] = useState('');

  const sampleDocs = [
    {
      id: 'doc-1',
      title: 'Contrat de Partenariat Commercial 2026',
      type: 'CONTRAT',
      client: 'Société Alpha Transit Dakar',
      status: 'SIGNED',
      date: '2026-02-10',
      signedAt: '2026-02-12',
    },
    {
      id: 'doc-2',
      title: 'Accord de Confidentialité & NDA',
      type: 'NDA',
      client: 'Groupe Agro-Industrie Abidjan',
      status: 'PENDING_SIGNATURE',
      date: '2026-02-15',
    },
    {
      id: 'doc-3',
      title: 'Bon de Commande & Conditions Générales de Vente',
      type: 'BON_COMMANDE',
      client: 'Boutique E-commerce Cotonou',
      status: 'DRAFT',
      date: '2026-02-18',
    },
  ];

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">Documents & Contrats Commerciaux</h2>
          <p className="text-xs text-slate-500">
            Émission et signature électronique de contrats, devis et accords conformes
          </p>
        </div>

        <button
          onClick={() => alert('Module de création de modèle de contrat ouvert.')}
          className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-colors flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nouveau contrat / document
        </button>
      </div>

      <div className="relative w-full sm:w-80">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        <input
          type="text"
          placeholder="Rechercher un document ou signataire..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider font-semibold text-[11px] bg-slate-50/50">
              <th className="py-3 px-4">Document</th>
              <th className="py-3 px-4">Type</th>
              <th className="py-3 px-4">Destinataire</th>
              <th className="py-3 px-4">Date</th>
              <th className="py-3 px-4 text-center">Statut</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sampleDocs.map((doc) => (
              <tr key={doc.id} className="hover:bg-slate-50/70 transition-colors">
                <td className="py-3 px-4 font-semibold text-slate-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-teal-600 shrink-0" />
                  {doc.title}
                </td>
                <td className="py-3 px-4">
                  <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full">
                    {doc.type}
                  </span>
                </td>
                <td className="py-3 px-4 font-medium text-slate-800">{doc.client}</td>
                <td className="py-3 px-4 text-slate-500">
                  {new Date(doc.date).toLocaleDateString('fr-FR')}
                </td>
                <td className="py-3 px-4 text-center">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                      doc.status === 'SIGNED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : doc.status === 'PENDING_SIGNATURE'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {doc.status === 'SIGNED'
                      ? 'Signé'
                      : doc.status === 'PENDING_SIGNATURE'
                        ? 'En attente'
                        : 'Brouillon'}
                  </span>
                </td>
                <td className="py-3 px-4 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      title="Envoyer pour signature"
                      className="p-1.5 text-slate-500 hover:text-teal-700 hover:bg-teal-50 rounded-lg transition-colors cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                    <button
                      title="Télécharger PDF"
                      className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
