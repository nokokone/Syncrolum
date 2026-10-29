import { redirect } from 'next/navigation';
import { routing } from '@/i18n/routing';

export const runtime = 'nodejs';

// Root entry — delegate to the default locale.
// (next-intl middleware normally handles this, but a direct hit on "/"
//  without the middleware running still lands here.)
export default function RootRedirect() {
  redirect(`/${routing.defaultLocale}`);
}
