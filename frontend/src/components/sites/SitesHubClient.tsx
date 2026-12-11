'use client';

import { useState } from 'react';
import {
  Layers,
  Globe,
  Store,
  Video,
  BarChart3,
  BookOpen,
  UserCheck,
  FileSpreadsheet,
  CheckSquare,
  HelpCircle,
  MessageSquare,
  QrCode,
  Settings,
  ChevronDown,
} from 'lucide-react';
import { ProjectsListView } from './ProjectsListView';
import { ProjectDetailView } from './ProjectDetailView';
import { BlogsView } from './BlogsView';
import { ChatWidgetView } from './ChatWidgetView';
import { QrCodesView } from './QrCodesView';
import { DomainsView } from './DomainsView';
import { SecondaryTabsView } from './SecondaryTabsView';

export type SitesTab =
  | 'funnels'
  | 'websites'
  | 'stores'
  | 'webinars'
  | 'analytics'
  | 'blogs'
  | 'wordpress'
  | 'client-portal'
  | 'forms'
  | 'surveys'
  | 'quiz'
  | 'chat-widget'
  | 'qr-codes'
  | 'domains';

export function SitesHubClient({ locale = 'fr' }: { locale?: string }) {
  const [activeTab, setActiveTab] = useState<SitesTab>('funnels');
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  // When switching tabs, clear selected project
  function handleSelectTab(tab: SitesTab) {
    setActiveTab(tab);
    setSelectedProjectId(null);
  }

  const tabs: Array<{
    id: SitesTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'funnels', label: 'Tunnels', icon: Layers },
    { id: 'websites', label: 'Sites web', icon: Globe },
    { id: 'stores', label: 'Boutiques', icon: Store },
    { id: 'webinars', label: 'Webinaires', icon: Video },
    { id: 'analytics', label: 'Analytique', icon: BarChart3 },
    { id: 'blogs', label: 'Blogs', icon: BookOpen },
    { id: 'wordpress', label: 'WordPress', icon: Globe },
    { id: 'client-portal', label: 'Portail client', icon: UserCheck },
    { id: 'forms', label: 'Formulaires', icon: FileSpreadsheet },
    { id: 'surveys', label: 'Sondages', icon: CheckSquare },
    { id: 'quiz', label: 'Quiz', icon: HelpCircle },
    { id: 'chat-widget', label: 'Chat Widget', icon: MessageSquare },
    { id: 'qr-codes', label: 'QR Codes', icon: QrCode },
    { id: 'domains', label: 'Paramètres', icon: Settings },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* ───────── Top Navigation 13 Tabs Bar ───────── */}
      <div className="border-b border-slate-200 overflow-x-auto scrollbar-none">
        <nav className="flex space-x-1 pb-px min-w-max">
          {tabs.map((t) => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTab(t.id)}
                className={`inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-xs font-bold transition whitespace-nowrap ${
                  isActive
                    ? 'border-teal-600 text-teal-800 bg-teal-50/40 rounded-t-lg'
                    : 'border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-800'
                }`}
              >
                <Icon className={`h-4 w-4 ${isActive ? 'text-teal-600' : 'text-slate-400'}`} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* ───────── Dynamic Content Rendering ───────── */}
      {selectedProjectId ? (
        <ProjectDetailView
          projectId={selectedProjectId}
          locale={locale}
          onBack={() => setSelectedProjectId(null)}
        />
      ) : activeTab === 'funnels' ? (
        <ProjectsListView
          kind="TUNNEL"
          locale={locale}
          onSelectProject={(id) => setSelectedProjectId(id)}
        />
      ) : activeTab === 'websites' ? (
        <ProjectsListView
          kind="WEBSITE"
          locale={locale}
          onSelectProject={(id) => setSelectedProjectId(id)}
        />
      ) : activeTab === 'stores' ? (
        <ProjectsListView
          kind="STORE"
          locale={locale}
          onSelectProject={(id) => setSelectedProjectId(id)}
        />
      ) : activeTab === 'blogs' ? (
        <BlogsView />
      ) : activeTab === 'chat-widget' ? (
        <ChatWidgetView />
      ) : activeTab === 'qr-codes' ? (
        <QrCodesView />
      ) : activeTab === 'domains' ? (
        <DomainsView />
      ) : (
        <SecondaryTabsView
          tab={activeTab}
          onNavigateTab={(target) => handleSelectTab(target as SitesTab)}
        />
      )}
    </div>
  );
}
