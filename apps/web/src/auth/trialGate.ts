import { LabDefinition } from '@netgit/engine';

export const FREE_TRIAL_LAB_LIMIT = 4;
export const EMAIL_STORAGE_KEY = 'netgit_user_email';

export interface AuthSession {
  signedIn: boolean;
  email: string;
  displayName: string;
}

export interface TrialStatus {
  limit: number;
  completedTrialCount: number;
  remainingFreeLabs: number;
  label: string;
}

/**
 * Architectural Integration Hook:
 * Currently stores simple email identity locally under `localStorage['netgit_user_email']`
 * with zero password friction. Future backend verification, magic-link OTP tokens,
 * and cross-device learner telemetry sync can plug directly into `signInWithEmail`
 * and `syncProgressWithProfile` below.
 */

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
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
  };
}

export function loadSavedAuthSession(): AuthSession {
  try {
    const email = localStorage.getItem(EMAIL_STORAGE_KEY)?.trim() ?? '';
    if (email && isValidEmail(email)) {
      return {
        signedIn: true,
        email,
        displayName: getShortEmailPrefix(email),
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return createGuestSession();
}

export function signInWithEmail(email: string): AuthSession {
  const clean = email.trim().toLowerCase();
  if (!isValidEmail(clean)) {
    throw new Error('Enter a valid email address (e.g. name@domain.com).');
  }
  try {
    localStorage.setItem(EMAIL_STORAGE_KEY, clean);
  } catch {
    // Ignore storage write errors
  }
  return {
    signedIn: true,
    email: clean,
    displayName: getShortEmailPrefix(clean),
  };
}

export function signOutSession(): AuthSession {
  try {
    localStorage.removeItem(EMAIL_STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
  return createGuestSession();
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
      ? session.displayName
      : `Trial: ${remainingFreeLabs}/${FREE_TRIAL_LAB_LIMIT} Free Labs`,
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
  completedLabIds: string[]
): Promise<{ ok: boolean; mode: 'local' | 'cloud'; message: string }> {
  if (!session.signedIn) {
    return {
      ok: false,
      mode: 'local',
      message: 'Sign in with email before syncing progress.',
    };
  }
  return {
    ok: true,
    mode: 'local',
    message: `Saved ${completedLabIds.length} completed lab(s) for ${session.email}.`,
  };
}
