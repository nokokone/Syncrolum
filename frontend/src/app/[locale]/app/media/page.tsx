import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/syncrolum/current-user';
import { MediaClient } from './MediaClient';

export default async function MediaPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME ?? '';
  return <MediaClient cloudName={cloudName} />;
}
