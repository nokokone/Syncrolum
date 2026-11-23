import { redirect } from 'next/navigation';

export default async function SettingsRootPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  redirect(`/${locale}/app/settings/business-profile`);
}
