'use client';

import React, { useState } from 'react';
import { Users, Workflow, GraduationCap, Settings, Plus } from 'lucide-react';
import { BUTTON_CLASSES } from '@/config/syncrolumDesignSystem';
import { IvoryModuleFrame } from '@/components/brand/IvoryModuleFrame';

type RemainingModuleKey = 'crm' | 'automations' | 'courses' | 'settings';

export function IvoryRemainingModulesSuite() {
  const [activeModule, setActiveModule] = useState<RemainingModuleKey>('crm');
  const [notice, setNotice] = useState<string | null>(null);

  const tabs = [
    { id: 'crm', label: 'CRM & Contacts' },
    { id: 'automations', label: 'Automatisations & Séquences' },
    { id: 'courses', label: 'Formations' },
    { id: 'settings', label: 'Paramètres' },
  ];

  return (
    <IvoryModuleFrame
      breadcrumb="Syncrolum OS V2 / Espaces Métier"
      title="CRM, Automatisations, Formations & Paramètres"
      subtitle="Interface harmonisée sur fond ivoire, surfaces blanches, contrastes sombres et vert signature."
      workspaceBadge="Charte Unifiée Active"
      tabs={tabs}
      activeTab={activeModule}
      onTabChange={(id) => setActiveModule(id as RemainingModuleKey)}
      primaryActionLabel="Nouvelle action"
      onPrimaryAction={() =>
        setNotice(`Action rapide déclenchée dans l'onglet « ${activeModule.toUpperCase()} ».`)
      }
      notice={notice}
      onDismissNotice={() => setNotice(null)}
    >
      {activeModule === 'crm' && (
        <div className="bg-white border border-[#E3DDD2] rounded-[16px] overflow-hidden shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
          <div className="px-5 py-4 border-b border-[#E3DDD2] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0B5D35]" />
              <h2 className="text-sm font-bold text-[#0E1512]">Contacts & Opportunités</h2>
            </div>
            <button type="button" className={`${BUTTON_CLASSES.primary} h-8 px-3 text-xs`}>
              <Plus className="w-3.5 h-3.5" />
              <span>Ajouter un contact</span>
            </button>
          </div>
          <div className="divide-y divide-[#E3DDD2]/70 text-xs">
            {[
              {
                name: 'Client Entreprise #104',
                stage: 'Qualification',
                owner: 'Équipe Vente',
                value: '2 400 000 XOF',
              },
              {
                name: 'Compte Partenaire #208',
                stage: 'Proposition',
                owner: 'Koné Noko',
                value: '1 850 000 XOF',
              },
              {
                name: 'Nouveau Prospect #312',
                stage: 'Contact initial',
                owner: 'Support Client',
                value: '950 000 XOF',
              },
            ].map((row) => (
              <div
                key={row.name}
                className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#FAF8F4]"
              >
                <div>
                  <div className="font-semibold text-[#0E1512]">{row.name}</div>
                  <div className="text-[11px] text-[#6E7A74]">{row.owner}</div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#1FD67A]/15 text-[#0B5D35]">
                    {row.stage}
                  </span>
                  <span className="font-mono font-semibold text-[#0E1512] tabular-nums">
                    {row.value}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeModule === 'automations' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          {[
            { title: 'Accueil & Qualification', runs: '1 240 exécutions', rate: '99,4 % succès' },
            { title: 'Relance Proposition', runs: '540 exécutions', rate: '31,2 % réponse' },
            { title: 'Suivi Post-Livraison', runs: '890 exécutions', rate: '4,8 / 5 satisfaction' },
          ].map((wf) => (
            <div
              key={wf.title}
              className="bg-white border border-[#E3DDD2] rounded-[16px] p-5 space-y-2 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]"
            >
              <div className="flex items-center justify-between">
                <Workflow className="w-4 h-4 text-[#0B5D35]" />
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#1FD67A]/15 text-[#0B5D35]">
                  Actif
                </span>
              </div>
              <h3 className="text-sm font-bold text-[#0E1512]">{wf.title}</h3>
              <p className="font-mono text-[11px] text-[#4A5550]">{wf.runs}</p>
              <p className="font-semibold text-[#0B5D35]">{wf.rate}</p>
            </div>
          ))}
        </div>
      )}

      {activeModule === 'courses' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {[
            {
              title: 'Fondamentaux de la prospection et du suivi',
              lessons: '12 modules',
              progress: '75 %',
            },
            {
              title: 'Structurer ses campagnes et automatisations',
              lessons: '8 modules',
              progress: '40 %',
            },
          ].map((course) => (
            <div
              key={course.title}
              className="bg-white border border-[#E3DDD2] rounded-[16px] p-5 space-y-3 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]"
            >
              <div className="flex items-center justify-between">
                <GraduationCap className="w-4 h-4 text-[#0E1512]" />
                <span className="font-mono text-[11px] text-[#6E7A74]">{course.lessons}</span>
              </div>
              <h3 className="text-sm font-bold text-[#0E1512]">{course.title}</h3>
              <div className="w-full h-2 rounded-full bg-[#F4F1EA] overflow-hidden">
                <div
                  style={{ width: course.progress }}
                  className="h-full bg-[#1FD67A] rounded-full"
                />
              </div>
              <div className="text-[11px] font-semibold text-[#0B5D35]">
                Progression : {course.progress}
              </div>
            </div>
          ))}
        </div>
      )}

      {activeModule === 'settings' && (
        <div className="bg-white border border-[#E3DDD2] rounded-[16px] p-6 space-y-4 text-xs shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
          <div className="flex items-center gap-2">
            <Settings className="w-4 h-4 text-[#0E1512]" />
            <h2 className="text-sm font-bold text-[#0E1512]">
              Paramètres généraux de l&apos;espace
            </h2>
          </div>
          <p className="text-[#4A5550]">
            Les paramètres de domaine, notifications, fuseau horaire et activation de modules
            optionnels suivent la même charte visuelle sur l&apos;ensemble de la plateforme.
          </p>
        </div>
      )}
    </IvoryModuleFrame>
  );
}
