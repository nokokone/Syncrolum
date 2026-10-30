import { setRequestLocale } from 'next-intl/server';
import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';
import { SmsClient } from './SmsClient';

export default async function PhonePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const org = await getCurrentOrg(user.id);
  if (!org) redirect(`/${locale}/app/onboarding`);
  const encryptionConfigured = !!process.env.ENCRYPTION_KEY;
  return <SmsClient encryptionConfigured={encryptionConfigured} />;
}
