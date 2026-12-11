'use client';

import { useState } from 'react';
import {
  TrendingUp,
  Users,
  Eye,
  MousePointerClick,
  ShoppingBag,
  Sparkles,
  ArrowUpRight,
  Filter,
} from 'lucide-react';

export function StatsTab() {
  const [useSampleData, setUseSampleData] = useState(true);

  // Données réelles ou de démonstration
  const stats = useSampleData
    ? {
        delivered: 12450,
        opened: 7980,
        clicked: 3540,
        ordered: 1395,
        openRate: '64.1%',
        clickRate: '28.4%',
        conversionRate: '11.2%',
        revenueXof: '4 850 000 FCFA',
      }
    : {
        delivered: 0,
        opened: 0,
        clicked: 0,
        ordered: 0,
        openRate: '0%',
        clickRate: '0%',
        conversionRate: '0%',
        revenueXof: '0 FCFA',
      };

  const topEmails = useSampleData
    ? [
        {
          id: '1',
          subject: '🎉 Offre spéciale lancement : -30% sur votre abonnement',
          sentAt: 'Hier à 14:00',
          sentCount: 3400,
          openRate: '72.4%',
          clickRate: '38.1%',
          revenue: '1 820 000 FCFA',
        },
        {
          id: '2',
          subject: '🚀 Découvrez les 5 secrets d’automatisation WhatsApp pour votre business',
          sentAt: 'Il y a 3 jours',
          sentCount: 4200,
          openRate: '68.9%',
          clickRate: '31.2%',
          revenue: '1 450 000 FCFA',
        },
        {
          id: '3',
          subject: 'Votre panier Syncrolum vous attend : finalisez votre commande',
          sentAt: 'Il y a 5 jours',
          sentCount: 1850,
          openRate: '58.3%',
          clickRate: '24.6%',
          revenue: '980 000 FCFA',
        },
      ]
    : [];

  return (
    <div className="space-y-8">
      {/* Barre d'action supérieure */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-white border border-slate-200">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-teal-600" />
            Statistiques & Performance Marketing
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Analysez l&apos;entonnoir d&apos;engagement, le taux d&apos;ouverture et les revenus
            générés par vos emails.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setUseSampleData(!useSampleData)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition flex items-center gap-1.5 ${
              useSampleData
                ? 'bg-teal-50 text-teal-700 border-teal-200 shadow-2xs'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5 text-teal-600" />
            {useSampleData ? 'Données d’exemple activées' : 'Essayer avec des données d’exemple'}
          </button>
        </div>
      </div>

      {/* Entonnoir d'Engagement (GHL Funnel) */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-6 shadow-2xs">
        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider text-xs">
          Entonnoir d&apos;Engagement Global
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Étape 1 : Livrés */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60 relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-slate-600">1. Emails Livrés</span>
              <Users className="h-4 w-4 text-slate-400" />
            </div>
            <p className="text-2xl font-extrabold text-slate-900">
              {stats.delivered.toLocaleString()}
            </p>
            <div className="mt-3 w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
              <div className="bg-slate-600 h-full w-full" />
            </div>
            <span className="text-[10px] text-slate-500 mt-1 block">100% réception</span>
          </div>

          {/* Étape 2 : Ouverts */}
          <div className="p-4 rounded-2xl bg-teal-50/60 border border-teal-200/60 relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-teal-800">2. Ouvertures</span>
              <Eye className="h-4 w-4 text-teal-600" />
            </div>
            <p className="text-2xl font-extrabold text-teal-900">{stats.opened.toLocaleString()}</p>
            <div className="mt-3 w-full bg-teal-200/60 h-1.5 rounded-full overflow-hidden">
              <div className="bg-teal-600 h-full w-[64%]" />
            </div>
            <span className="text-[10px] text-teal-700 font-semibold mt-1 block">
              {stats.openRate} d&apos;ouverture
            </span>
          </div>

          {/* Étape 3 : Cliqués */}
          <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/60 relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-emerald-800">3. Clics</span>
              <MousePointerClick className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-extrabold text-emerald-900">
              {stats.clicked.toLocaleString()}
            </p>
            <div className="mt-3 w-full bg-emerald-200/60 h-1.5 rounded-full overflow-hidden">
              <div className="bg-emerald-600 h-full w-[28%]" />
            </div>
            <span className="text-[10px] text-emerald-700 font-semibold mt-1 block">
              {stats.clickRate} de clics
            </span>
          </div>

          {/* Étape 4 : Commandes */}
          <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/60 relative overflow-hidden">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-amber-800">4. Ventes & Conversions</span>
              <ShoppingBag className="h-4 w-4 text-amber-600" />
            </div>
            <p className="text-2xl font-extrabold text-amber-900">
              {stats.ordered.toLocaleString()}
            </p>
            <div className="mt-3 w-full bg-amber-200/60 h-1.5 rounded-full overflow-hidden">
              <div className="bg-amber-500 h-full w-[11%]" />
            </div>
            <span className="text-[10px] text-amber-700 font-semibold mt-1 block">
              {stats.revenueXof} générés
            </span>
          </div>
        </div>
      </div>

      {/* Tableau des Emails les Plus Performants */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-4 shadow-2xs">
        <h3 className="text-sm font-bold text-slate-900">Emails les plus performants</h3>

        {topEmails.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">
            Aucune donnée de campagne pour l&apos;instant.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold uppercase tracking-wider text-[10px] border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Sujet de l&apos;email</th>
                  <th className="py-3 px-4">Envoyé</th>
                  <th className="py-3 px-4">Destinataires</th>
                  <th className="py-3 px-4">Taux d&apos;ouverture</th>
                  <th className="py-3 px-4">Taux de clics</th>
                  <th className="py-3 px-4 text-right">Chiffre d&apos;affaires</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topEmails.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 transition">
                    <td className="py-3 px-4 font-semibold text-slate-900">{item.subject}</td>
                    <td className="py-3 px-4 text-slate-500">{item.sentAt}</td>
                    <td className="py-3 px-4 text-slate-700">{item.sentCount.toLocaleString()}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 font-bold border border-teal-200">
                        {item.openRate}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                        {item.clickRate}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-slate-900">
                      {item.revenue}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
