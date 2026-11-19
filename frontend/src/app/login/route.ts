import { redirect } from 'next/navigation';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const next = url.searchParams.get('next');
  if (next) {
    redirect(`/fr/login?next=${encodeURIComponent(next)}`);
  }
  redirect('/fr/login');
}
