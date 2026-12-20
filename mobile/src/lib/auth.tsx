// Who is signed in, and their profile (role decides coach or client screens).
// Same sign-in as the web app: an email with a 6-digit code, invite-only.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, chk } from './supabase';

export type Profile = { id: string; email: string; full_name: string | null; role: 'coach' | 'client'; phone: string | null; goal: string | null; active: boolean; avatar_url: string | null };

type AuthState = {
  ready: boolean;
  session: Session | null;
  me: Profile | null;
  sendCode: (email: string) => Promise<void>;
  verifyCode: (email: string, code: string) => Promise<void>;
  signOut: () => Promise<void>;
  reloadMe: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [me, setMe] = useState<Profile | null>(null);

  const loadMe = useCallback(async (s: Session | null) => {
    if (!s) { setMe(null); return; }
    try { setMe(chk(await supabase.from('profiles').select('*').eq('id', s.user.id).maybeSingle()) as Profile | null); }
    catch { setMe(null); }
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => { setSession(data.session); await loadMe(data.session); setReady(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((_ev, s) => { setSession(s); loadMe(s); });
    return () => sub.subscription.unsubscribe();
  }, [loadMe]);

  const sendCode = async (email: string) => {
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim().toLowerCase(), options: { shouldCreateUser: true } });
    if (error) throw error;
  };

  // Same as the web app: a first-ever login can arrive as a sign-up code, so try each kind
  const verifyCode = async (email: string, code: string) => {
    const token = code.replace(/\D/g, '');
    let lastErr: unknown;
    for (const type of ['email', 'signup', 'magiclink'] as const) {
      const { data, error } = await supabase.auth.verifyOtp({ email: email.trim().toLowerCase(), token, type });
      if (!error && data?.user) return;
      lastErr = error;
      if (!/expired|invalid|otp|token/i.test(String((error as Error | null)?.message || ''))) break;
    }
    throw lastErr;
  };

  const signOut = async () => { await supabase.auth.signOut(); setMe(null); };
  const reloadMe = async () => loadMe(session);

  return <AuthContext.Provider value={{ ready, session, me, sendCode, verifyCode, signOut, reloadMe }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

// Friendly messages, same wording as the web app
export function niceError(e: unknown, t: (k: string) => string): string {
  const m = String((e as Error)?.message || e || '');
  if (/not_invited|database error saving new user/i.test(m)) return t('err_not_invited');
  if (/rate limit|security purposes|seconds/i.test(m)) return t('err_rate');
  if (/expired|invalid/i.test(m) && /otp|token|code/i.test(m)) return t('err_code');
  if (/failed to fetch|network/i.test(m)) return t('err_offline');
  return m || t('error_title');
}
