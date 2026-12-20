// Coach-side data for one client: profile, consultation answers (from the website form) and auto-fill.
// Same queries as app/api.js so the web app and the phone app always agree.
import { chk, supabase } from './supabase';
import type { Profile } from './auth';

export type ClientProfile = Profile & { created_at?: string | null };
export type Consultation = Record<string, any> & { created_at: string };

export async function loadClient(id: string): Promise<ClientProfile | null> {
  return chk(await supabase.from('profiles').select('*').eq('id', id).maybeSingle()) as ClientProfile | null;
}

export async function updateClient(id: string, fields: Partial<Profile>) {
  chk(await supabase.from('profiles').update(fields).eq('id', id));
}

// Newest consultation for this client: by email or the last 8 digits of the phone, else the first two words of the name
export async function consultationFor(email?: string | null, phone?: string | null, name?: string | null): Promise<Consultation | null> {
  const ors: string[] = [], digits = String(phone || '').replace(/\D/g, '');
  if (email) ors.push(`email.ilike.${String(email).replace(/[,()*]/g, '')}`);
  if (digits.length >= 7) ors.push(`phone_digits.like.*${digits.slice(-8)}`);
  if (ors.length) {
    const r = await supabase.from('consultations').select('*').or(ors.join(',')).order('created_at', { ascending: false }).limit(1);
    if (r.error) return null;
    if (r.data?.[0]) return r.data[0] as Consultation;
  }
  const words = String(name || '').replace(/[^\p{L}\p{N}' ’-]/gu, ' ').split(/\s+/).filter(w => w.length > 1 && w !== '-').slice(0, 2);
  if (!words.length) return null;
  const r2 = await supabase.from('consultations').select('*').ilike('name', `${words.join('%').replace(/['’`]/g, '_')}%`).order('created_at', { ascending: false }).limit(1);
  return r2.error ? null : ((r2.data?.[0] as Consultation) || null);
}

export const waLink = (phone?: string | null, text = '') => {
  const d = String(phone || '').replace(/\D/g, '');
  return d ? `https://wa.me/${d}?text=${encodeURIComponent(text)}` : null;
};
