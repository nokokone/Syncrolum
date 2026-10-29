import { redirect } from 'next/navigation';
import { getCurrentUser, getCurrentOrg } from '@/lib/syncrolum/current-user';

// Hitting /{locale}/app bounces to /{locale}/app/dashboard, or to the
// onboarding flow if the user has no Organization yet.
export default async function AppRoot({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  const org = await getCurrentOrg(user.id);
  redirect(org ? `/${locale}/app/dashboard` : `/${locale}/app/onboarding`);
}
