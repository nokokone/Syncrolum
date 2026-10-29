import { getRequestConfig } from 'next-intl/server';
import { routing, type Locale } from './routing';

function isSupported(l: string | undefined): l is Locale {
  return !!l && (routing.locales as readonly string[]).includes(l);
}

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale: Locale = isSupported(requested) ? requested : routing.defaultLocale;
  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
  };
});
