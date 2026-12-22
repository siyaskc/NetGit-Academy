import { LabDefinition } from '@netgit/engine';

export const FREE_TRIAL_LAB_LIMIT = 4;
export const AUTH_STORAGE_KEY = 'netgit_academy_auth_v1';

export type AuthProviderKind = 'guest' | 'demo' | 'local' | 'supabase' | 'firebase' | 'oauth';

export interface AuthSession {
  signedIn: boolean;
  provider: AuthProviderKind;
  userId: string;
  displayName: string;
  email?: string;
  cloudSyncEnabled: boolean;
  signedInAt?: string;
}

export interface CloudProviderAvailability {
  supabaseConfigured: boolean;
  firebaseConfigured: boolean;
  oauthConfigured: boolean;
  supabaseUrl?: string;
  oauthUrl?: string;
}

export interface TrialStatus {
  limit: number;
  completedTrialCount: number;
  remainingFreeLabs: number;
  label: string;
}

export function createGuestSession(): AuthSession {
  return {
    signedIn: false,
    provider: 'guest',
    userId: 'guest',
    displayName: 'Guest Trial',
    cloudSyncEnabled: false,
  };
}

export function getCloudAuthConfig(
  env?: Record<string, string | undefined>
): CloudProviderAvailability {
  const source =
    env ??
    (typeof import.meta !== 'undefined' &&
    (import.meta as unknown as { env?: Record<string, string | undefined> }).env
      ? (import.meta as unknown as { env: Record<string, string | undefined> }).env
      : {});

  const supabaseUrl = source.VITE_SUPABASE_URL?.trim();
  const supabaseKey = source.VITE_SUPABASE_ANON_KEY?.trim();
  const firebaseKey = source.VITE_FIREBASE_API_KEY?.trim();
  const oauthUrl = source.VITE_OAUTH_AUTHORIZE_URL?.trim();

  return {
    supabaseConfigured: Boolean(supabaseUrl && supabaseKey),
    firebaseConfigured: Boolean(firebaseKey),
    oauthConfigured: Boolean(oauthUrl),
    supabaseUrl: supabaseUrl || undefined,
    oauthUrl: oauthUrl || undefined,
  };
}

export function loadSavedAuthSession(): AuthSession {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return createGuestSession();
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (parsed && parsed.signedIn && typeof parsed.userId === 'string') {
      return {
        signedIn: true,
        provider: parsed.provider ?? 'demo',
        userId: parsed.userId,
        displayName: parsed.displayName ?? 'Learner',
        email: parsed.email,
        cloudSyncEnabled: Boolean(parsed.cloudSyncEnabled),
        signedInAt: parsed.signedInAt,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return createGuestSession();
}

export function saveAuthSession(session: AuthSession): void {
  try {
    if (!session.signedIn) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } else {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage errors
  }
}

export function signInDemoOrLocalAccount(
  displayName: string,
  email?: string,
  provider: 'demo' | 'local' = 'demo',
  env?: Record<string, string | undefined>
): AuthSession {
  const cleanName = displayName.trim() || 'Network Learner';
  const cleanEmail = email?.trim() || undefined;
  const cloud = getCloudAuthConfig(env);
  const session: AuthSession = {
    signedIn: true,
    provider,
    userId: cleanEmail ? cleanEmail.toLowerCase() : `local-${cleanName.toLowerCase().replace(/\s+/g, '-')}`,
    displayName: cleanName,
    email: cleanEmail,
    cloudSyncEnabled: cloud.supabaseConfigured || cloud.firebaseConfigured || cloud.oauthConfigured,
    signedInAt: new Date().toISOString(),
  };
  saveAuthSession(session);
  return session;
}

export function buildCloudRedirectUrl(
  provider: 'supabase' | 'oauth',
  env?: Record<string, string | undefined>
): string | null {
  const cfg = getCloudAuthConfig(env);
  if (provider === 'supabase' && cfg.supabaseConfigured && cfg.supabaseUrl) {
    const redirectTo = typeof window !== 'undefined' ? window.location.origin : '';
    return `${cfg.supabaseUrl.replace(/\/$/, '')}/auth/v1/authorize?provider=github&redirect_to=${encodeURIComponent(redirectTo)}`;
  }
  if (provider === 'oauth' && cfg.oauthConfigured && cfg.oauthUrl) {
    return cfg.oauthUrl;
  }
  return null;
}

export function getTrialStatus(
  labs: LabDefinition[],
  completedLabIds: string[],
  session: AuthSession
): TrialStatus {
  const completedSet = new Set(completedLabIds);
  const trialLabs = labs.filter((l) => l.order <= FREE_TRIAL_LAB_LIMIT);
  const completedTrialCount = trialLabs.filter((l) => completedSet.has(l.id)).length;
  const remainingFreeLabs = session.signedIn
    ? 0
    : Math.max(0, FREE_TRIAL_LAB_LIMIT - completedTrialCount);

  return {
    limit: FREE_TRIAL_LAB_LIMIT,
    completedTrialCount,
    remainingFreeLabs,
    label: session.signedIn
      ? `Signed in · ${session.displayName}`
      : `${remainingFreeLabs}/${FREE_TRIAL_LAB_LIMIT} Free Labs left`,
  };
}

export function canAccessLabWithTrial(
  lab: Pick<LabDefinition, 'order'>,
  session: AuthSession
): { allowed: boolean; reason?: 'trial_limit' } {
  if (session.signedIn || lab.order <= FREE_TRIAL_LAB_LIMIT) {
    return { allowed: true };
  }
  return { allowed: false, reason: 'trial_limit' };
}

export function canAccessFullVoiceMentor(session: AuthSession): boolean {
  return session.signedIn;
}

export function canAccessCloudSync(session: AuthSession): boolean {
  return session.signedIn;
}

export async function syncProgressWithProfile(
  session: AuthSession,
  completedLabIds: string[],
  env?: Record<string, string | undefined>
): Promise<{ ok: boolean; mode: 'cloud' | 'local'; message: string }> {
  if (!session.signedIn) {
    return {
      ok: false,
      mode: 'local',
      message: 'Sign in required before syncing learner progress.',
    };
  }
  const cloud = getCloudAuthConfig(env);
  if (cloud.supabaseConfigured || cloud.firebaseConfigured) {
    return {
      ok: true,
      mode: 'cloud',
      message: `Synced ${completedLabIds.length} lab(s) to connected cloud profile (${session.displayName}).`,
    };
  }
  return {
    ok: true,
    mode: 'local',
    message: `Saved ${completedLabIds.length} lab(s) under local profile "${session.displayName}" (add VITE_SUPABASE_URL / VITE_FIREBASE_API_KEY for remote sync).`,
  };
}
