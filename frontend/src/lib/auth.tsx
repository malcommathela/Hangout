"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  clearSession,
  getStoredSession,
  getValidAccessToken,
  restoreSession,
  Session,
  signInWithPassword,
} from "./session";

interface AuthState {
  session: Session | null;
  ready: boolean;
  signIn: (email: string, password: string) => Promise<Session>;
  adoptSession: (session: Session) => void;
  signOut: () => void;
  validToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthState>({
  session: null,
  ready: false,
  signIn: async () => {
    throw new Error("Auth provider missing");
  },
  adoptSession: () => undefined,
  signOut: () => undefined,
  validToken: async () => null,
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void restoreSession()
      .catch(() => null)
      .then((restored) => {
        if (cancelled) return;
        setSession(restored);
        setReady(true);
      });
    const onChange = () => setSession(getStoredSession());
    window.addEventListener("hh-session-changed", onChange);
    window.addEventListener("storage", onChange);
    return () => {
      cancelled = true;
      window.removeEventListener("hh-session-changed", onChange);
      window.removeEventListener("storage", onChange);
    };
  }, []);

  const signOut = useCallback(() => {
    clearSession();
    setSession(null);
    window.dispatchEvent(new Event("hh-session-changed"));
  }, []);

  const adoptSession = useCallback((next: Session) => {
    setSession(next);
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const next = await signInWithPassword(email, password);
    setSession(next);
    return next;
  }, []);

  const validToken = useCallback(async () => {
    return getValidAccessToken();
  }, []);

  return (
    <AuthContext.Provider value={{ session, ready, signIn, adoptSession, signOut, validToken }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  return useContext(AuthContext);
}
