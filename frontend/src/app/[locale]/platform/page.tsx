import { redirect } from 'next/navigation';

export default function PlatformPage({ params }: { params: { locale: string } }) {
  redirect(`/${params.locale}/platform/dashboard`);
}
