import { setRequestLocale } from 'next-intl/server';
import { ContactDetailClient } from './ContactDetailClient';

export default async function ContactDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  return <ContactDetailClient contactId={id} />;
}
