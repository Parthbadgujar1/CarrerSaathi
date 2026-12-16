import { create } from 'zustand';
import toast from 'react-hot-toast';
import { configureAuthHandlers, refreshSession, setAccessToken } from '../lib/http';
import { disconnectSocket } from '../lib/socket';
import { authService } from '../services/auth.service';
import { queryClient } from '../app/queryClient';

export const HOME_BY_ROLE = { student: '/app', mentor: '/mentor', admin: '/admin', organization: '/organizations' };

export const useAuth = create((set, get) => ({
  user: null,
  status: 'loading', // 'loading' | 'authenticated' | 'guest' | 'unreachable'

  /** Restores the session from the httpOnly refresh cookie on page load. */
  async bootstrap() {
    set({ status: 'loading' });
    // Only a definite "no session" answer means guest. A network blip, timeout or 5xx (common on campus Wi-Fi or
    // while the server restarts) is retried, and then shown as an offline screen with a Retry button instead of
    // silently signing the student out of the page they were on.
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        await refreshSession(); // onTokenRefreshed sets the user
        return;
      } catch (err) {
        const status = err?.response?.status;
        const transient = !err?.code?.startsWith?.('NO_') && (!err?.response || status >= 500 || err?.code === 'ECONNABORTED');
        if (!transient) {
          set({ user: null, status: 'guest' });
          return;
        }
        if (attempt < 2) await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
      }
    }
    set({ user: null, status: 'unreachable' });
  },

  setSession(user, token) {
    setAccessToken(token);
    set({ user, status: 'authenticated' });
  },

  setUser(user) {
    set({ user });
  },

  async login(payload) {
    const res = await authService.login(payload);
    get().setSession(res.data.user, res.data.accessToken);
    return res;
  },

  async logout({ silent = false } = {}) {
    try {
      await authService.logout();
    } catch {
      /* even if the network fails, clear local state */
    }
    get().clear();
    if (!silent) toast.success('You have been signed out.');
  },

  clear() {
    // Wipe locally stored Ask-Saathi conversations: shared college/library computers must not keep them.
    try {
      Object.keys(sessionStorage)
        .filter((k) => k.startsWith('cs-ai-history-'))
        .forEach((k) => sessionStorage.removeItem(k));
      Object.keys(localStorage)
        .filter((k) => k.startsWith('cs-ai-history-'))
        .forEach((k) => localStorage.removeItem(k));
    } catch {
      /* storage unavailable */
    }
    setAccessToken(null);
    disconnectSocket();
    queryClient.clear();
    set({ user: null, status: 'guest' });
  },
}));

configureAuthHandlers({
  refreshed: (user) => useAuth.setState({ user, status: 'authenticated' }),
  expired: (message) => {
    const wasSignedIn = useAuth.getState().status === 'authenticated';
    useAuth.getState().clear();
    if (wasSignedIn) toast.error(message || 'Your session has ended. Please sign in again.', { id: 'session-expired' });
  },
});
