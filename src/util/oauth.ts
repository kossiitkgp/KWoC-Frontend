const OAUTH_STATE_KEY = "kwoc_oauth_state";
const OAUTH_STATE_TTL_MS = 10 * 60 * 1000;

interface StoredOAuthState {
  value: string;
  expiresAt: number;
}

/**
 * Generate a fresh random OAuth `state`, remember it in localStorage with a
 * short expiry, and return it so it can be sent to GitHub. A new state is
 * generated for every login attempt.
 */
export function createOAuthState(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  const value = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join(
    "",
  );
  const stored: StoredOAuthState = {
    value,
    expiresAt: Date.now() + OAUTH_STATE_TTL_MS,
  };
  localStorage.setItem(OAUTH_STATE_KEY, JSON.stringify(stored));
  return value;
}

/** Drop any stored OAuth `state` without checking it. */
export function clearOAuthState(): void {
  localStorage.removeItem(OAUTH_STATE_KEY);
}

/**
 * Check the `state` GitHub redirected back with against the one stored when
 * login started. The stored state is always cleared, so it can be used only
 * once, and an expired state never matches.
 */
export function verifyOAuthState(returned: string | null): boolean {
  const raw = localStorage.getItem(OAUTH_STATE_KEY);
  localStorage.removeItem(OAUTH_STATE_KEY);
  if (raw === null || returned === null) {
    return false;
  }
  try {
    const stored = JSON.parse(raw) as StoredOAuthState;
    return Date.now() <= stored.expiresAt && stored.value === returned;
  } catch {
    return false;
  }
}
