import type { SmsProvider, SmsProviderDescriptor } from './types';
import { TwilioProvider } from './providers/twilio';
import { VonageProvider } from './providers/vonage';
import { MessageBirdProvider } from './providers/messagebird';
import { AfricasTalkingProvider } from './providers/africastalking';
import { OrangeProvider } from './providers/orange';
import { InfobipProvider } from './providers/infobip';
import { TermiiProvider } from './providers/termii';
import { HttpGenericProvider } from './providers/http_generic';

/**
 * Registered providers. Add new providers here — the DB stores only the key
 * so adding a provider never needs a migration. Order matters only for the
 * admin UI "Add provider" dialog (first row shown first).
 *
 * The HTTP generic provider is the escape hatch: a tenant can plug ANY SMS
 * API (local operator, aggregator, home-grown gateway) by configuring URL,
 * headers and body template, without any code change on our side.
 */
const PROVIDERS: SmsProvider[] = [
  TwilioProvider,
  VonageProvider,
  MessageBirdProvider,
  InfobipProvider,
  OrangeProvider,
  AfricasTalkingProvider,
  TermiiProvider,
  HttpGenericProvider,
];

const byKey = new Map(PROVIDERS.map((p) => [p.descriptor.key, p]));

export function getProvider(key: string): SmsProvider | null {
  return byKey.get(key) ?? null;
}

export function requireProvider(key: string): SmsProvider {
  const p = byKey.get(key);
  if (!p) throw new Error(`Unknown SMS provider: ${key}`);
  return p;
}

export function listProviderDescriptors(): SmsProviderDescriptor[] {
  return PROVIDERS.map((p) => p.descriptor);
}

export function providerExists(key: string): boolean {
  return byKey.has(key);
}
