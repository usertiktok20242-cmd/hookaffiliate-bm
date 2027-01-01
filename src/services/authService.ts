import { AuthUser } from '../types';

const AUTH_STORAGE_KEY = 'hook_affiliate_bm_auth_user_v1';

type AuthListener = (user: AuthUser | null) => void;
const listeners = new Set<AuthListener>();

function buildUidFromEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  const safe = normalized.replace(/[^a-z0-9]/g, '_');
  return `google_${safe}`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AF';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function notifyListeners(user: AuthUser | null): void {
  listeners.forEach((cb) => cb(user));
}

export function getCurrentUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthUser;
    if (parsed && parsed.uid && parsed.email) {
      return parsed;
    }
  } catch {
    // Ignore invalid storage
  }
  return null;
}

export function subscribeAuthState(listener: AuthListener): () => void {
  listeners.add(listener);
  listener(getCurrentUser());
  return () => {
    listeners.delete(listener);
  };
}

export async function signInWithGoogle(profile: {
  displayName: string;
  email: string;
}): Promise<AuthUser> {
  const cleanEmail = profile.email.trim().toLowerCase();
  const cleanName = profile.displayName.trim() || cleanEmail.split('@')[0] || 'Affiliate MY';

  const user: AuthUser = {
    uid: buildUidFromEmail(cleanEmail),
    displayName: cleanName,
    email: cleanEmail,
    photoInitials: getInitials(cleanName),
    provider: 'google',
  };

  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
  notifyListeners(user);
  return user;
}

export async function signOutUser(): Promise<void> {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  notifyListeners(null);
}
