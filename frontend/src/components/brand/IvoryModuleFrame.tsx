'use client';

import React from 'react';
import { BUTTON_CLASSES } from '@/config/syncrolumDesignSystem';

export interface ModuleSubTab {
  id: string;
  label: string;
}

interface IvoryModuleFrameProps {
  breadcrumb: string;
  title: string;
  subtitle: string;
  workspaceBadge?: string;
  tabs: ModuleSubTab[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  notice?: string | null;
  onDismissNotice?: () => void;
  children: React.ReactNode;
}

export function IvoryModuleFrame({
  breadcrumb,
  title,
  subtitle,
  workspaceBadge,
  tabs,
  activeTab,
  onTabChange,
  primaryActionLabel,
  onPrimaryAction,
  notice,
  onDismissNotice,
  children,
}: IvoryModuleFrameProps) {
  return (
    <div className="min-h-screen bg-[#F4F1EA] text-[#0E1512]">
      <div className="max-w-[1600px] mx-auto p-6 space-y-6">
        <header className="bg-white border border-[#E3DDD2] rounded-[16px] p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 shadow-[0_8px_24px_-8px_rgba(14,21,18,0.06)]">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap text-xs font-mono text-[#6E7A74]">
              <span>{breadcrumb}</span>
              {workspaceBadge && (
                <span className="px-2 py-0.5 rounded-full bg-[#1FD67A]/15 text-[#0B5D35] font-semibold">
                  {workspaceBadge}
                </span>
              )}
            </div>
            <h1 className="text-xl font-bold tracking-tight text-[#0E1512]">{title}</h1>
            <p className="text-xs text-[#4A5550]">{subtitle}</p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <nav
              aria-label="Navigation du module"
              className="inline-flex bg-[#F4F1EA] p-1 rounded-[10px] border border-[#E3DDD2] text-xs flex-wrap"
            >
              {tabs.map((tab) => {
                const active = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onTabChange(tab.id)}
                    className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                      active
                        ? 'bg-[#0E1512] text-[#1FD67A] font-semibold'
                        : 'text-[#4A5550] hover:text-[#0E1512]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            {primaryActionLabel && onPrimaryAction && (
              <button
                type="button"
                onClick={onPrimaryAction}
                className={`${BUTTON_CLASSES.primary} h-9 px-4 text-xs`}
              >
                {primaryActionLabel}
              </button>
            )}
          </div>
        </header>

        {notice && (
          <div className="px-4 py-2.5 rounded-[12px] bg-[#1FD67A]/15 border border-[#1FD67A]/40 text-xs text-[#0E1512] flex items-center justify-between">
            <span>{notice}</span>
            {onDismissNotice && (
              <button
                type="button"
                onClick={onDismissNotice}
                className="font-semibold text-[#0B5D35]"
              >
                Fermer
              </button>
            )}
          </div>
        )}

        <div>{children}</div>
      </div>
    </div>
  );
}
