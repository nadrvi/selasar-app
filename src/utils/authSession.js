export const SESSION_LAST_ACTIVE_KEY = "selasarSessionLastActive";
export const SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export function touchAuthSession() {
  localStorage.setItem(SESSION_LAST_ACTIVE_KEY, String(Date.now()));
}

export function getSessionLastActive() {
  const value = Number(localStorage.getItem(SESSION_LAST_ACTIVE_KEY));
  return Number.isFinite(value) && value > 0 ? value : null;
}

export function isAuthSessionExpired() {
  const lastActive = getSessionLastActive();
  if (!lastActive) return false;
  return Date.now() - lastActive > SESSION_MAX_AGE_MS;
}

export function hasStoredSession() {
  const token = localStorage.getItem("authToken");
  return Boolean(
    token &&
    token !== "undefined" &&
    token !== "null" &&
    localStorage.getItem("isLoggedIn") === "true",
  );
}

export function clearAuthSession() {
  localStorage.removeItem("authToken");
  localStorage.removeItem("isLoggedIn");
  localStorage.removeItem("selasarUser");
  localStorage.removeItem(SESSION_LAST_ACTIVE_KEY);
}

export function installSessionActivityTracker() {
  if (typeof window === "undefined") return () => {};
  const touch = () => {
    if (!hasStoredSession()) return;
    if (isAuthSessionExpired()) {
      clearAuthSession();
      window.dispatchEvent(new CustomEvent("selasar-session-expired"));
      return;
    }
    touchAuthSession();
  };
  const events = ["pointerdown", "keydown", "scroll", "touchstart"];
  events.forEach((eventName) => {
    window.addEventListener(eventName, touch, { passive: true });
  });

  return () => {
    events.forEach((eventName) => {
      window.removeEventListener(eventName, touch);
    });
  };
}
