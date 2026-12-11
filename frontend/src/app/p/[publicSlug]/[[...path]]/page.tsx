export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { prisma } from '@/lib/server/prisma';
import { SandboxBundler } from '@/lib/ai-studio/creation-engine/sandbox-bundler';
import type { DeploymentSnapshot } from '@/lib/ai-studio/deployment-engine';

interface PageProps {
  params: Promise<{
    publicSlug: string;
    path?: string[];
  }>;
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { publicSlug, path } = await props.params;

  const deployment = await prisma.aIStudioDeployment.findFirst({
    where: {
      publicSlug,
      status: 'LIVE',
    },
    select: {
      bundleSnapshotJson: true,
    },
  });

  if (!deployment) {
    return {
      title: 'Page non trouvée | Syncrolum AI Studio',
    };
  }

  const snapshot = deployment.bundleSnapshotJson as unknown as DeploymentSnapshot;
  const requestedPath = path && path.length > 0 ? `/${path.join('/')}` : '/';

  const pages = snapshot?.pages || [];
  const currentPage =
    pages.find((p) => p.path === requestedPath || p.slug === path?.[0]) ||
    pages.find((p) => p.isHomePage) ||
    pages[0];

  const title =
    currentPage?.seoTitle || currentPage?.title || snapshot?.projectName || 'Site Syncrolum';
  const description =
    currentPage?.seoDescription ||
    `Site web créé avec Syncrolum AI Studio — ${snapshot?.projectName || ''}`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: snapshot?.projectName || 'Syncrolum AI Studio',
      type: 'website',
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}

export default async function PublicDeployedSitePage(props: PageProps) {
  const { publicSlug, path } = await props.params;

  // 1. Récupérer le déploiement LIVE
  const deployment = await prisma.aIStudioDeployment.findFirst({
    where: {
      publicSlug,
      status: 'LIVE',
    },
  });

  // 404 propre si aucun déploiement actif (non publié ou dépublié)
  if (!deployment) {
    notFound();
  }

  const snapshot = deployment.bundleSnapshotJson as unknown as DeploymentSnapshot;
  if (!snapshot || !snapshot.pages) {
    notFound();
  }

  const requestedPath = path && path.length > 0 ? `/${path.join('/')}` : '/';

  // 2. Assembler le document HTML autonome via le SandboxBundler
  const htmlDoc = SandboxBundler.bundle({
    pages: snapshot.pages,
    files: snapshot.files,
    activePath: requestedPath,
    designDna: snapshot.designDna,
    previewMode: 'standalone',
    projectId: snapshot.projectId,
    integrations: (snapshot.integrations || []).map((i) => ({
      provider: i.provider,
      enabled: i.isEnabled,
      configJson: i.config,
    })),
  });

  // 3. Rendu HTML plein écran avec isolation de styles
  return (
    <div
      dangerouslySetInnerHTML={{ __html: htmlDoc }}
      style={{ minHeight: '100vh', width: '100%', margin: 0, padding: 0 }}
    />
  );
}
