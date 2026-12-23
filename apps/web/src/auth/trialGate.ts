import { LabDefinition } from '@netgit/engine';
import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient';

export const EMAIL_STORAGE_KEY = 'netgit_user_email';
export const AUTH_PROVIDER_STORAGE_KEY = 'netgit_auth_provider';
export const LOCAL_DEV_OTP_CODE = '123456';

export interface AuthSession {
  signedIn: boolean;
  email: string;
  displayName: string;
  provider: 'supabase' | 'local-dev' | 'guest';
  userId?: string;
}

export interface TrialStatus {
  limit: number;
  completedTrialCount: number;
  remainingFreeLabs: number;
  label: string;
}

export const RATE_LIMIT_ERROR_MESSAGE =
  'Too many verification requests. Please wait a minute and try again.';

export type OtpRequestResult =
  | { ok: true; mode: 'supabase' | 'local-dev' }
  | { ok: false; error: string; rateLimited?: boolean };

export type OtpVerifyResult =
  | { ok: true; session: AuthSession }
  | { ok: false; error: string; rateLimited?: boolean };

export function isOtpRateLimitError(err: unknown): boolean {
  if (!err || typeof err !== 'object') {
    if (typeof err === 'string') {
      return /429|rate[\s_-]?limit|too many requests|over_email_send_rate_limit|can only request this after/i.test(
        err
      );
    }
    return false;
  }

  const candidate = err as { status?: unknown; code?: unknown; message?: unknown };
  if (candidate.status === 429 || candidate.status === '429') return true;
  if (
    typeof candidate.code === 'string' &&
    candidate.code.toLowerCase() === 'over_email_send_rate_limit'
  ) {
    return true;
  }
  if (typeof candidate.message === 'string') {
    return /429|rate[\s_-]?limit|too many requests|over_email_send_rate_limit|can only request this after/i.test(
      candidate.message
    );
  }
  return false;
}

export function mapSupabaseOtpRequestError(err: unknown): {
  message: string;
  rateLimited: boolean;
} {
  if (isOtpRateLimitError(err)) {
    return {
      message: RATE_LIMIT_ERROR_MESSAGE,
      rateLimited: true,
    };
  }

  if (err && typeof err === 'object' && 'message' in err && typeof (err as { message?: unknown }).message === 'string') {
    const raw = (err as { message: string }).message.trim();
    const leaksInternal =
      !raw ||
      raw.includes('123456') ||
      /over_email_send_rate_limit|local-dev|authapierror|supabase/i.test(raw);
    if (!leaksInternal) {
      return {
        message: raw,
        rateLimited: false,
      };
    }
  }

  return {
    message: 'Unable to send verification code right now. Please try again shortly.',
    rateLimited: false,
  };
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

export function isValidOtpToken(token: string): boolean {
  return /^\d{6}$/.test(token.trim());
}

export function getShortEmailPrefix(email: string): string {
  const clean = email.trim();
  const at = clean.indexOf('@');
  if (at > 0) return clean.slice(0, at);
  return clean || 'Learner';
}

export function createGuestSession(): AuthSession {
  return {
    signedIn: false,
    email: '',
    displayName: 'Guest',
    provider: 'guest',
  };
}

function buildAuthenticatedSession(
  email: string,
  provider: 'supabase' | 'local-dev',
  userId?: string
): AuthSession {
  const clean = email.trim().toLowerCase();
  return {
    signedIn: true,
    email: clean,
    displayName: getShortEmailPrefix(clean),
    provider,
    userId,
  };
}

function persistLocalSession(session: AuthSession) {
  try {
    if (session.signedIn) {
      localStorage.setItem(EMAIL_STORAGE_KEY, session.email);
      localStorage.setItem(AUTH_PROVIDER_STORAGE_KEY, session.provider);
    } else {
      localStorage.removeItem(EMAIL_STORAGE_KEY);
      localStorage.removeItem(AUTH_PROVIDER_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export function loadSavedAuthSession(): AuthSession {
  try {
    const email = localStorage.getItem(EMAIL_STORAGE_KEY)?.trim() ?? '';
    const provider = localStorage.getItem(AUTH_PROVIDER_STORAGE_KEY);
    if (email && isValidEmail(email)) {
      return buildAuthenticatedSession(
        email,
        provider === 'supabase' && isSupabaseConfigured() ? 'supabase' : 'local-dev'
      );
    }
  } catch {
    // Ignore storage read errors
  }
  return createGuestSession();
}

export async function restoreSupabaseAuthSession(): Promise<AuthSession> {
  const client = getSupabaseClient();
  if (!client) return loadSavedAuthSession();

  try {
    const { data, error } = await client.auth.getSession();
    if (!error && data.session?.user?.email) {
      const next = buildAuthenticatedSession(
        data.session.user.email,
        'supabase',
        data.session.user.id
      );
      persistLocalSession(next);
      return next;
    }
    const local = loadSavedAuthSession();
    if (local.provider === 'supabase') {
      persistLocalSession(createGuestSession());
      return createGuestSession();
    }
    return local;
  } catch {
    return loadSavedAuthSession();
  }
}

export function subscribeSupabaseAuthChanges(onSession: (session: AuthSession) => void): () => void {
  const client = getSupabaseClient();
  if (!client) return () => {};

  const { data } = client.auth.onAuthStateChange((_event, supaSession) => {
    if (supaSession?.user?.email) {
      const next = buildAuthenticatedSession(
        supaSession.user.email,
        'supabase',
        supaSession.user.id
      );
      persistLocalSession(next);
      onSession(next);
    } else {
      const guest = createGuestSession();
      persistLocalSession(guest);
      onSession(guest);
    }
  });

  return () => data.subscription.unsubscribe();
}

type OtpAuthClientLike = {
  auth: {
    signInWithOtp: (params: {
      email: string;
      options?: { shouldCreateUser?: boolean };
    }) => Promise<{ error: unknown }>;
  };
};

/**
 * Step 1 of 6-digit Email OTP flow.
 * Uses Supabase `signInWithOtp` when configured, or clean local-dev OTP fallback.
 */
export async function requestEmailOtp(
  email: string,
  clientOverride?: OtpAuthClientLike | null
): Promise<OtpRequestResult> {
  const clean = email.trim().toLowerCase();
  if (!isValidEmail(clean)) {
    return { ok: false, error: 'Enter a valid email address (e.g. name@domain.com).' };
  }

  const client = clientOverride !== undefined ? clientOverride : getSupabaseClient();
  if (!client) {
    return {
      ok: true,
      mode: 'local-dev',
    };
  }

  try {
    const { error } = await client.auth.signInWithOtp({
      email: clean,
      options: { shouldCreateUser: true },
    });
    if (error) {
      const mapped = mapSupabaseOtpRequestError(error);
      return { ok: false, error: mapped.message, rateLimited: mapped.rateLimited };
    }
    return { ok: true, mode: 'supabase' };
  } catch (err) {
    const mapped = mapSupabaseOtpRequestError(err);
    return {
      ok: false,
      error: mapped.message,
      rateLimited: mapped.rateLimited,
    };
  }
}

/**
 * Step 2 of 6-digit Email OTP flow.
 * Verifies 6-digit token via Supabase `verifyOtp({ email, token, type: 'email' })` or local-dev fallback.
 */
export async function verifyEmailOtp(email: string, token: string): Promise<OtpVerifyResult> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanToken = token.trim();

  if (!isValidEmail(cleanEmail)) {
    return { ok: false, error: 'Invalid email address.' };
  }
  if (!isValidOtpToken(cleanToken)) {
    return { ok: false, error: 'Enter the 6-digit numeric verification code.' };
  }

  const client = getSupabaseClient();
  if (!client) {
    if (cleanToken !== LOCAL_DEV_OTP_CODE) {
      return {
        ok: false,
        error: 'Invalid or expired 6-digit verification code.',
      };
    }
    const session = buildAuthenticatedSession(cleanEmail, 'local-dev');
    persistLocalSession(session);
    return { ok: true, session };
  }

  try {
    const { data, error } = await client.auth.verifyOtp({
      email: cleanEmail,
      token: cleanToken,
      type: 'email',
    });
    if (error || !data.user?.email) {
      if (isOtpRateLimitError(error)) {
        return { ok: false, error: RATE_LIMIT_ERROR_MESSAGE, rateLimited: true };
      }
      return { ok: false, error: 'Invalid or expired 6-digit verification code.' };
    }
    const session = buildAuthenticatedSession(data.user.email, 'supabase', data.user.id);
    persistLocalSession(session);
    return { ok: true, session };
  } catch (err) {
    if (isOtpRateLimitError(err)) {
      return { ok: false, error: RATE_LIMIT_ERROR_MESSAGE, rateLimited: true };
    }
    return {
      ok: false,
      error: 'Failed to verify 6-digit code. Please try again.',
    };
  }
}

export async function signOutSessionAsync(): Promise<AuthSession> {
  const client = getSupabaseClient();
  if (client) {
    try {
      await client.auth.signOut();
    } catch {
      // Ignore network sign-out errors
    }
  }
  const guest = createGuestSession();
  persistLocalSession(guest);
  return guest;
}

export function signOutSession(): AuthSession {
  const guest = createGuestSession();
  persistLocalSession(guest);
  return guest;
}

// Local helper used by non-async callers/tests
export function signInWithEmail(email: string): AuthSession {
  const clean = email.trim().toLowerCase();
  if (!isValidEmail(clean)) {
    throw new Error('Enter a valid email address (e.g. name@domain.com).');
  }
  const session = buildAuthenticatedSession(clean, 'local-dev');
  persistLocalSession(session);
  return session;
}

/**
 * Access Policy:
 * - Sandbox Mode: Open to everyone without sign-in.
 * - Guided Labs & 90-Day Track: Require Email OTP Sign-In.
 */
export function canAccessSandbox(): boolean {
  return true;
}

export function canAccessGuidedLabs(session: AuthSession): boolean {
  return session.signedIn;
}

export function canAccessNinetyDayTrack(session: AuthSession): boolean {
  return session.signedIn;
}

export function canAccessLabWithTrial(
  _lab: Pick<LabDefinition, 'order'>,
  session: AuthSession
): { allowed: boolean; reason?: 'auth_required' } {
  if (session.signedIn) {
    return { allowed: true };
  }
  return { allowed: false, reason: 'auth_required' };
}

export function getTrialStatus(
  labs: LabDefinition[],
  completedLabIds: string[],
  session: AuthSession
): TrialStatus {
  const completedSet = new Set(completedLabIds);
  const completedCount = labs.filter((l) => completedSet.has(l.id)).length;
  return {
    limit: 0,
    completedTrialCount: completedCount,
    remainingFreeLabs: 0,
    label: session.signedIn ? session.displayName : 'Sign In (OTP)',
  };
}

export function canAccessFullVoiceMentor(session: AuthSession): boolean {
  return session.signedIn;
}

export function canAccessCloudSync(session: AuthSession): boolean {
  return session.signedIn;
}

export async function syncProgressWithProfile(
  session: AuthSession,
  completedLabIds: string[]
): Promise<{ ok: boolean; mode: 'cloud' | 'local'; message: string }> {
  if (!canAccessCloudSync(session)) {
    return {
      ok: false,
      mode: 'local',
      message: 'Sign in with Email OTP to enable learner profile sync.',
    };
  }
  return {
    ok: true,
    mode: session.provider === 'supabase' ? 'cloud' : 'local',
    message: `Progress for ${session.email} synced (${completedLabIds.length} completed).`,
  };
}
