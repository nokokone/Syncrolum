/**
 * Thin wrapper over the Vercel REST API for the custom-domain workflow.
 *
 * All functions no-op (return `{ configured: false, ... }`) when the required
 * env is missing, so routes keep working in dev without a Vercel token.
 *
 * Required env for live mode:
 *   - VERCEL_API_TOKEN   : an account or team token with "project:write"
 *   - VERCEL_PROJECT_ID  : the project id (or name) to attach domains to
 *   - VERCEL_TEAM_ID     : optional, required when the project lives in a team
 */
import 'server-only';

const API = 'https://api.vercel.com';

function cfg() {
  const token = process.env.VERCEL_API_TOKEN;
  const projectId = process.env.VERCEL_PROJECT_ID;
  const teamId = process.env.VERCEL_TEAM_ID || null;
  if (!token || !projectId) return null;
  return { token, projectId, teamId };
}

export function vercelConfigured(): boolean {
  return cfg() !== null;
}

function headers(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

function withTeam(url: URL, teamId: string | null): URL {
  if (teamId) url.searchParams.set('teamId', teamId);
  return url;
}

export type AttachResult =
  | {
      ok: true;
      verified: boolean;
      verification?: Array<{ type: string; domain: string; value: string; reason?: string }>;
    }
  | { ok: false; error: string; retryable: boolean };

/** Attach a domain to the configured Vercel project. Idempotent on 409. */
export async function attachDomain(hostname: string): Promise<AttachResult> {
  const c = cfg();
  if (!c) return { ok: false, error: 'VERCEL_NOT_CONFIGURED', retryable: false };

  const url = withTeam(new URL(`${API}/v10/projects/${c.projectId}/domains`), c.teamId);
  const res = await fetch(url, {
    method: 'POST',
    headers: headers(c.token),
    body: JSON.stringify({ name: hostname }),
  });
  const payload = (await res.json().catch(() => null)) as {
    verified?: boolean;
    verification?: Array<{ type: string; domain: string; value: string; reason?: string }>;
    error?: { code?: string; message?: string };
  } | null;

  if (res.status === 409) {
    // Already attached — treat as success and fetch status.
    return getDomainStatus(hostname);
  }
  if (!res.ok) {
    const message = payload?.error?.message ?? `Vercel HTTP ${res.status}`;
    return { ok: false, error: message, retryable: res.status >= 500 };
  }
  return {
    ok: true,
    verified: Boolean(payload?.verified),
    ...(payload?.verification && { verification: payload.verification }),
  };
}

/** Fetch current attachment status (verified, misconfigured, pending DNS). */
export async function getDomainStatus(hostname: string): Promise<AttachResult> {
  const c = cfg();
  if (!c) return { ok: false, error: 'VERCEL_NOT_CONFIGURED', retryable: false };

  const url = withTeam(
    new URL(`${API}/v9/projects/${c.projectId}/domains/${encodeURIComponent(hostname)}`),
    c.teamId,
  );
  const res = await fetch(url, { headers: headers(c.token) });
  const payload = (await res.json().catch(() => null)) as {
    verified?: boolean;
    verification?: Array<{ type: string; domain: string; value: string; reason?: string }>;
    error?: { code?: string; message?: string };
  } | null;

  if (res.status === 404) {
    return { ok: false, error: 'DOMAIN_NOT_ATTACHED', retryable: false };
  }
  if (!res.ok) {
    return {
      ok: false,
      error: payload?.error?.message ?? `Vercel HTTP ${res.status}`,
      retryable: res.status >= 500,
    };
  }
  return {
    ok: true,
    verified: Boolean(payload?.verified),
    ...(payload?.verification && { verification: payload.verification }),
  };
}

/** Trigger a re-verification pass (useful right after the user updates DNS). */
export async function verifyDomain(hostname: string): Promise<AttachResult> {
  const c = cfg();
  if (!c) return { ok: false, error: 'VERCEL_NOT_CONFIGURED', retryable: false };

  const url = withTeam(
    new URL(`${API}/v9/projects/${c.projectId}/domains/${encodeURIComponent(hostname)}/verify`),
    c.teamId,
  );
  const res = await fetch(url, { method: 'POST', headers: headers(c.token) });
  const payload = (await res.json().catch(() => null)) as {
    verified?: boolean;
    verification?: Array<{ type: string; domain: string; value: string; reason?: string }>;
    error?: { code?: string; message?: string };
  } | null;

  if (!res.ok) {
    return {
      ok: false,
      error: payload?.error?.message ?? `Vercel HTTP ${res.status}`,
      retryable: res.status >= 500,
    };
  }
  return {
    ok: true,
    verified: Boolean(payload?.verified),
    ...(payload?.verification && { verification: payload.verification }),
  };
}

export async function detachDomain(hostname: string): Promise<{ ok: boolean; error?: string }> {
  const c = cfg();
  if (!c) return { ok: false, error: 'VERCEL_NOT_CONFIGURED' };

  const url = withTeam(
    new URL(`${API}/v9/projects/${c.projectId}/domains/${encodeURIComponent(hostname)}`),
    c.teamId,
  );
  const res = await fetch(url, { method: 'DELETE', headers: headers(c.token) });
  // 404 on delete = already gone — treat as success.
  if (res.status === 404 || res.ok) return { ok: true };
  const payload = (await res.json().catch(() => null)) as {
    error?: { message?: string };
  } | null;
  return { ok: false, error: payload?.error?.message ?? `Vercel HTTP ${res.status}` };
}
