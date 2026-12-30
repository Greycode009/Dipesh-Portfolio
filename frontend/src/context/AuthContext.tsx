import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { auth } from '@/api/cms';
import { ApiError, getToken, onSessionExpired, setToken } from '@/api/client';

interface AuthContextValue {
  email: string | null;
  isAuthenticated: boolean;
  /** Null while the stored token is being checked on first load. */
  isLoading: boolean;
  /** The API could not be asked about the stored token. It may still be good. */
  isUnreachable: boolean;
  /** The last session ended because the API rejected it, not by signing out. */
  hasExpired: boolean;
  retry: () => void;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUnreachable, setIsUnreachable] = useState(false);
  const [hasExpired, setHasExpired] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(
    () =>
      onSessionExpired(() => {
        setEmail(null);
        setHasExpired(true);
      }),
    [],
  );

  // A stored token may have expired while the tab was closed, so confirm it
  // with the server rather than trusting its presence.
  useEffect(() => {
    if (!getToken()) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setIsUnreachable(false);
    auth
      .me()
      .then((result) => {
        if (!cancelled) setEmail(result.admin.email);
      })
      .catch((cause) => {
        // Only a rejection ends the session (the client clears the token). A
        // sleeping or unreachable API says nothing about whether it is valid.
        const rejected = cause instanceof ApiError && cause.status === 401;
        if (!cancelled && !rejected) setIsUnreachable(true);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  const retry = useCallback(() => setAttempt((count) => count + 1), []);

  const signIn = useCallback(async (address: string, password: string) => {
    const session = await auth.login(address, password);
    setToken(session.token);
    setEmail(session.admin.email);
    setHasExpired(false);
    setIsUnreachable(false);
  }, []);

  const signOut = useCallback(() => {
    auth.logout();
    setEmail(null);
    setHasExpired(false);
    setIsUnreachable(false);
  }, []);

  const value = useMemo(
    () => ({
      email,
      isAuthenticated: email !== null,
      isLoading,
      isUnreachable,
      hasExpired,
      retry,
      signIn,
      signOut,
    }),
    [email, isLoading, isUnreachable, hasExpired, retry, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
