'use client';

import React from 'react';
import { BrandButton } from '@/components/brand/BrandButton';
import { IvoryModuleFrame } from '@/components/brand/IvoryModuleFrame';

export function PageBrandTemplate({
  breadcrumb,
  title,
  subtitle,
  actionLabel,
  onAction,
  children,
}: {
  breadcrumb: string;
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
  children: React.ReactNode;
}) {
  return (
    <IvoryModuleFrame
      breadcrumb={breadcrumb}
      title={title}
      subtitle={subtitle}
      tabs={[{ id: 'overview', label: 'Vue principale' }]}
      activeTab="overview"
      onTabChange={() => {}}
    >
      <div className="space-y-4">
        {actionLabel && onAction && (
          <div className="flex justify-end">
            <BrandButton variant="primary" size="md" onClick={onAction}>
              {actionLabel}
            </BrandButton>
          </div>
        )}
        {children}
      </div>
    </IvoryModuleFrame>
  );
}
