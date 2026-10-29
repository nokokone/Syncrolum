import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { ensureDefaultPipeline } from '@/lib/crm/default-pipeline';
import { prisma } from '@/lib/server/prisma';
import { PipelineClient } from './PipelineClient';

export default async function PipelinePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);

  const pipeline = await ensureDefaultPipeline(org.id);
  const stages = await prisma.pipelineStage.findMany({
    where: { pipelineId: pipeline.id },
    orderBy: { position: 'asc' },
    select: { id: true, name: true, color: true, position: true, isWon: true, isLost: true },
  });

  return <PipelineClient stages={stages} />;
}
