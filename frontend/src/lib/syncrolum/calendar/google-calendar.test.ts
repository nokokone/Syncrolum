import { describe, it, expect } from 'vitest';
import {
  encryptCalendarToken,
  decryptCalendarToken,
  getGoogleCalendarAuthUrl,
} from './google-calendar';

describe('Google Calendar OAuth & Encryption (Lot C)', () => {
  it('chiffre et déchiffre les refresh tokens en AES-256-GCM', () => {
    const secretRefreshToken = '1//0gM_TestRefreshTokenFromGoogleOAuthConsentScreen_987654321';
    const encrypted = encryptCalendarToken(secretRefreshToken);

    expect(encrypted).toContain(':');
    expect(encrypted).not.toBe(secretRefreshToken);

    const decrypted = decryptCalendarToken(encrypted);
    expect(decrypted).toBe(secretRefreshToken);
  });

  it('génère une URL d autorisation Google avec les scopes Calendar et access_type=offline', () => {
    const redirectUri = 'https://syncrolum.com/api/syncrolum/oauth/google-calendar/callback';
    const state = 'eyJvcmdJZCI6Im9yZ18xMjMifQ';

    const url = getGoogleCalendarAuthUrl(state, redirectUri);

    expect(url).toContain('https://accounts.google.com/o/oauth2/v2/auth');
    expect(url).toContain('access_type=offline');
    expect(url).toContain('prompt=consent');
    expect(url).toContain('calendar.events');
    expect(url).toContain('calendar.readonly');
    expect(url).toContain(encodeURIComponent(redirectUri));
  });
});
