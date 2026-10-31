import type { SocialProvider, SocialProviderDescriptor } from './types';
import { FacebookProvider } from './providers/facebook';
import { InstagramProvider } from './providers/instagram';
import { LinkedInProvider } from './providers/linkedin';

const PROVIDERS: SocialProvider[] = [FacebookProvider, InstagramProvider, LinkedInProvider];
const byKey = new Map(PROVIDERS.map((p) => [p.descriptor.key, p]));

export function getSocialProvider(key: string): SocialProvider | null {
  return byKey.get(key) ?? null;
}
export function requireSocialProvider(key: string): SocialProvider {
  const p = byKey.get(key);
  if (!p) throw new Error(`Unknown social provider: ${key}`);
  return p;
}
export function listSocialProviders(): SocialProviderDescriptor[] {
  return PROVIDERS.map((p) => p.descriptor);
}
export function listConfiguredSocialProviders(): SocialProviderDescriptor[] {
  return PROVIDERS.filter((p) => p.isConfigured()).map((p) => p.descriptor);
}
