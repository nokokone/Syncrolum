import { redirect } from 'next/navigation';

export default async function DirectPayPage({
  params,
}: {
  params: Promise<{ publicToken: string }>;
}) {
  const { publicToken } = await params;
  redirect(`/fr/pay/${publicToken}`);
}
