'use client';

import React, { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { SkeletonBlock } from '@/components/ui/IvorySkeletons';

export interface SmoothRouteLinkProps {
  href: string;
  children: React.ReactNode;
  className?: string;
  showInlineSkeletonOnPending?: boolean;
}

/**
 * Navigation fluide côté client via useTransition :
 * déclenche la transition sans bloquer l'UI ni afficher de spinner rond.
 */
export function SmoothRouteLink({
  href,
  children,
  className = '',
  showInlineSkeletonOnPending = false,
}: SmoothRouteLinkProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    startTransition(() => {
      router.push(href);
    });
  };

  return (
    <a
      href={href}
      onClick={handleClick}
      data-navigating={isPending ? 'true' : 'false'}
      className={`transition-colors ${className}`}
    >
      {isPending && showInlineSkeletonOnPending ? <SkeletonBlock className="h-4 w-24" /> : children}
    </a>
  );
}
