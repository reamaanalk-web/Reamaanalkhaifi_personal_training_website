// Who is signed in, and their profile (role decides coach or client screens).
// Same sign-in as the web app: an email with a 6-digit code, invite-only.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session } from '@supabase/supabase-js';
import { supabase, chk } from './supabase';

export type Profile = { id: string; email: string; full_name: string | null; role: 'coach' | 'client'; phone: string | null; goal: string | null; active: boolean; avatar_url: string | null };

// Accounts saved on this phone (like Instagram): each keeps its own sign-in, so switching needs no new code.
// The stored sign-in for an account is refreshed every time it's the active one, and saved again when you switch away.
export type SavedAccount = { id: string; name: string; email: string; role: 'coach' | 'client'; avatar?: string | null; current: boolean };
type Stored = { name: string; email: string; role: 'coach' | 'client'; avatar?: string | null; access_token: string; refresh_token: string };
const ACC_KEY = 'bbr_accounts';
const readAcc = async (): Promise<Record<string, Stored>> => { try { return JSON.parse((await AsyncStorage.getItem(ACC_KEY)) || '{}') || {}; } catch { return {}; } };
const writeAcc = (a: Record<string, Stored>) => AsyncStorage.setItem(ACC_KEY, JSON.stringify(a)).catch(() => {});

type AuthState = {
  ready: boolean;
  session: Session | null;
  me: Profile | null;
  sendCode: (email: string) => Promise<void>;
  verifyCode: (email: string, code: string) => Promise<void>;
  signOut: () => Promise<void>;
  reloadMe: () => Promise<void>;
  accounts: SavedAccount[];
  switchAccount: (id: string) => Promise<SavedAccount>;
  addAccount: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [me, setMe] = useState<Profile | null>(null);
  const [stored, setStored] = useState<Record<string, Stored>>({});
  const meRef = useRef<Profile | null>(null);

  // keep this account's saved sign-in up to date (new tokens after every refresh)
  const remember = useCallback(async (s: Session | null, p: Profile | null) => {
    if (!s || !p || s.user.id !== p.id) return;
    const a = await readAcc();
    a[p.id] = { name: p.full_name || p.email, email: p.email, role: p.role, avatar: p.avatar_url, access_token: s.access_token, refresh_token: s.refresh_token };
    await writeAcc(a); setStored({ ...a });
  }, []);

  const loadMe = useCallback(async (s: Session | null) => {
    if (!s) { setMe(null); meRef.current = null; return; }
    let p: Profile | null = null;
    try { p = chk(await supabase.from('profiles').select('*').eq('id', s.user.id).maybeSingle()) as Profile | null; } catch {}
    setMe(p); meRef.current = p; await remember(s, p);
  }, [remember]);

  useEffect(() => {
    readAcc().then(setStored);
    supabase.auth.getSession().then(async ({ data }) => { setSession(data.session); await loadMe(data.session); setReady(true); });
    const { data: sub } = supabase.auth.onAuthStateChange((ev, s) => {
      setSession(s);
      if (ev === 'TOKEN_REFRESHED' && meRef.current && s?.user.id === meRef.current.id) remember(s, meRef.current);
      else loadMe(s);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadMe, remember]);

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

  // Sign out removes this account from the phone; if another is saved, you land in it.
  const signOut = async () => {
    const a = await readAcc(); const cur = meRef.current?.id;
    if (cur) delete a[cur];
    await writeAcc(a); setStored({ ...a });
    await supabase.auth.signOut({ scope: 'local' }).catch(() => {});
    setMe(null); meRef.current = null;
    const next = Object.keys(a)[0];
    if (next) { try { await switchAccount(next); } catch {} }
  };
  const reloadMe = async () => loadMe(session);

  const switchAccount = async (id: string): Promise<SavedAccount> => {
    const a = await readAcc(), to = a[id];
    if (!to) throw new Error('switch_failed');
    const { data } = await supabase.auth.getSession();          // save where we are before leaving
    if (data.session && meRef.current && a[meRef.current.id]) {
      a[meRef.current.id] = { ...a[meRef.current.id], access_token: data.session.access_token, refresh_token: data.session.refresh_token };
      await writeAcc(a);
    }
    const { data: d2, error } = await supabase.auth.setSession({ access_token: to.access_token, refresh_token: to.refresh_token });
    if (error || !d2.session) { delete a[id]; await writeAcc(a); setStored({ ...a }); throw new Error('switch_failed'); }
    setSession(d2.session); await loadMe(d2.session);
    return { id, name: to.name, email: to.email, role: to.role, current: true };
  };

  // Keep every saved account signed in, and open a clean sign-in for one more
  const addAccount = async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session && meRef.current) await remember(data.session, meRef.current);
    // Clear the sign-in on this phone only. signOut() (even 'local') cancels the sign-in on the server,
    // which would break the saved account, so we use the client's own phone-only removal.
    await (supabase.auth as unknown as { _removeSession: () => Promise<void> })._removeSession();
    setSession(null); setMe(null); meRef.current = null;
  };

  const accounts: SavedAccount[] = Object.entries(stored).map(([id, x]) => ({ id, name: x.name, email: x.email, role: x.role, avatar: id === me?.id ? me?.avatar_url : x.avatar, current: id === me?.id }));

  return <AuthContext.Provider value={{ ready, session, me, sendCode, verifyCode, signOut, reloadMe, accounts, switchAccount, addAccount }}>{children}</AuthContext.Provider>;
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
