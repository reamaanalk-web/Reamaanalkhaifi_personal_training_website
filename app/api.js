// Data layer. Two versions with the same functions:
//  - supaApi: the real one, talks to your Supabase database
//  - demoApi: sample data kept on this device, used until Supabase is set up (or with ?demo in the address)
(() => {
  const ymdL = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const sortEx = w => ({ ...w, exercises: [...(w.exercises || [])].sort((a, b) => a.position - b.position) });

  window.makeApi = cfg => {
    let forceDemo = false;
    try { forceDemo = new URLSearchParams(location.search).has('demo'); } catch (e) {}
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey || forceDemo) return demoApi();
    return window.supabase ? withMemory(supaApi(cfg)) : null; // null = the database library didn't load (offline)
  };

  // ─────────────── Speed: remember recent answers ───────────────
  // Screens you just loaded open instantly when you go back to them. Anything you change
  // (saving a set, assigning a workout, inviting someone...) clears this memory at once,
  // and it also clears after a minute or when the app comes back from the background,
  // so other people's changes still show up.
  function withMemory(base) {
    const READS = ['consultations', 'deletionRequests', 'myDeletionRequest', 'measurements', 'lengthUnit', 'libFavs', 'plan', 'me', 'myAssignments', 'assignment', 'logsFor', 'myLogs', 'clients', 'client', 'invites', 'assignmentsRange', 'logsForClient', 'workouts'];
    const KEEP = ['session', 'sendCode', 'verifyCode', 'onSignOut', 'accounts', 'saveAccount'];   // not data: pass straight through
    const TTL = 60 * 1000;
    let mem = new Map();
    const forget = () => { mem = new Map(); };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') forget(); });
    const api = { ...base, forget };
    for (const name of Object.keys(base)) {
      if (typeof base[name] !== 'function' || KEEP.includes(name)) continue;
      if (READS.includes(name)) {
        api[name] = (...args) => {
          const key = name + JSON.stringify(args), hit = mem.get(key);
          if (hit && Date.now() - hit.t < TTL) return hit.p;
          const p = base[name](...args);
          mem.set(key, { t: Date.now(), p });
          p.catch(() => mem.delete(key));
          return p;
        };
      } else {
        api[name] = async (...args) => { try { const r = await base[name](...args); try { window.appTrack && window.appTrack(name); } catch (e) {} return r; } finally { forget(); } };
      }
    }
    return api;
  }

  // ─────────────── Real database (Supabase) ───────────────
  function supaApi(cfg) {
    // Each account saved on this device gets its own sign-in slot (its own Supabase client with its own
    // storage), so every account stays signed in and renews itself. Switching only changes which slot is used.
    // Slot "default" is the normal sign-in everyone already has.
    const ACC = 'bbr_accounts', ACTIVE = 'bbr_active_slot';
    const accRead = () => { try { return JSON.parse(localStorage.getItem(ACC) || '{}') || {}; } catch (e) { return {}; } };
    const accWrite = a => { try { localStorage.setItem(ACC, JSON.stringify(a)); } catch (e) {} };
    const clients = {};
    let signOutFn = null;
    const client = slot => {
      if (clients[slot]) return clients[slot];
      const opts = { persistSession: true, autoRefreshToken: true, detectSessionInUrl: slot === 'default' };
      if (slot !== 'default') opts.storageKey = 'bbr-auth-' + slot;
      const c = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: opts });
      c.auth.onAuthStateChange(ev => { if (ev === 'SIGNED_OUT' && c === sb && signOutFn) signOutFn(); });
      return (clients[slot] = c);
    };
    let slot = (() => { try { return localStorage.getItem(ACTIVE) || 'default'; } catch (e) { return 'default'; } })();
    let sb = client(slot);
    const use = sl => { slot = sl; sb = client(sl); try { localStorage.setItem(ACTIVE, sl); } catch (e) {} };
    const dropSlot = sl => { delete clients[sl]; if (sl !== 'default') { try { localStorage.removeItem('bbr-auth-' + sl); } catch (e) {} } };
    let uid = null;
    const chk = ({ data, error }) => { if (error) throw error; return data; };
    // client_name (the short name clients see) needs a one-time setup; until then, ask without them
    let extra = true;
    const AS_ = x => `*,workout:workouts(id,name,${x ? 'client_name,' : ''}notes,exercises:workout_exercises(id,position,name,sets,reps,rest_sec,video_url,note,target_rpe))`;
    const tryX = async f => { let r = await f(extra); if (r.error && extra && /client_name/i.test(r.error.message || '')) { extra = false; r = await f(false); } return r; };
    const norm = a => a && ({ ...a, workout: a.workout ? sortEx(a.workout) : { name: '—', exercises: [] } });
    const normLog = l => ({ ...l, scheduled_on: l.assignment?.scheduled_on });

    return {
      demo: false,
      async session() { const { data } = await sb.auth.getSession(); uid = data.session?.user?.id || null; return data.session; },
      onSignOut(fn) { signOutFn = fn; },
      async sendCode(email) {
        const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: location.origin + location.pathname } });
        if (error) throw error;
      },
      async verifyCode(email, token) {
        token = String(token || '').replace(/\D/g, '');   // ignore spaces or dashes pasted with the code
        // A first-ever login can be sent as a sign-up confirmation rather than a login code; try each kind.
        let lastErr;
        for (const type of ['email', 'signup', 'magiclink']) {
          const { data, error } = await sb.auth.verifyOtp({ email, token, type });
          if (!error && data?.user) { uid = data.user.id; return; }
          lastErr = error;
          if (!/expired|invalid|otp|token/i.test(String(error?.message || ''))) break;   // a different problem: stop and report it
        }
        throw lastErr;
      },
      async signOut() {
        const id = uid, sl = slot;
        try { await sb.auth.signOut(); } finally {
          const a = accRead(); delete a[id]; accWrite(a); uid = null;
          if (sl !== 'default') { dropSlot(sl); use('default'); }
        }
      },
      accounts() { const a = accRead(); return Object.keys(a).map(id => ({ id, name: a[id].name, email: a[id].email, role: a[id].role, current: id === uid })); },
      async saveAccount(me) {
        const { data } = await sb.auth.getSession(); if (!data.session || !me || data.session.user.id !== me.id) return;
        const a = accRead(), old = a[me.id];
        if (old && old.slot && old.slot !== slot) {                       // same person signed in again in a new slot: retire the old one
          try { await client(old.slot).auth.signOut({ scope: 'local' }); } catch (e) {}
          dropSlot(old.slot);
        }
        a[me.id] = { name: me.full_name || me.email, email: me.email, role: me.role, slot };
        accWrite(a);
      },
      async switchAccount(id) {
        const a = accRead(), to = a[id]; if (!to || !to.slot) throw new Error('switch_failed');
        const c = client(to.slot);
        const { data } = await c.auth.getSession();
        if (!data.session) { delete a[id]; accWrite(a); dropSlot(to.slot); throw new Error('switch_failed'); }
        use(to.slot); uid = data.session.user.id;
      },
      // A fresh, empty slot for the next login. Every saved account stays signed in.
      async addAccount() { use('s' + Date.now().toString(36)); uid = null; },
      async me() { return chk(await sb.from('profiles').select('*').eq('id', uid).maybeSingle()); },
      async updateMe(name, goal) { chk(await sb.rpc('update_my_profile', { p_name: name, p_goal: goal })); },
      async setAvatar(blob) {
        if (!blob) { chk(await sb.rpc('set_my_avatar', { p_url: null })); return; }
        // Folder = the signed-in person's own id (what the storage rules check). A new file name each time,
        // so no overwrite is needed (overwriting would need extra read permission).
        const me = (await sb.auth.getSession()).data.session?.user?.id || uid;
        const path = `${me}/avatar-${Date.now()}.jpg`;
        const { error } = await sb.storage.from('avatars').upload(path, blob, { contentType: 'image/jpeg', upsert: false, cacheControl: '31536000' });
        if (error) throw error;
        const url = sb.storage.from('avatars').getPublicUrl(path).data.publicUrl;
        chk(await sb.rpc('set_my_avatar', { p_url: url }));
      },

      // client
      async myAssignments(from, to) { return chk(await tryX(x => sb.from('assignments').select(AS_(x)).eq('client_id', uid).gte('scheduled_on', from).lte('scheduled_on', to).order('scheduled_on'))).map(norm); },
      async assignment(id) { return norm(chk(await tryX(x => sb.from('assignments').select(AS_(x)).eq('id', id).maybeSingle()))); },
      async logsFor(id) { return chk(await sb.from('set_logs').select('*').eq('assignment_id', id)); },
      async myLogs() { return chk(await sb.from('set_logs').select('*,assignment:assignments(scheduled_on)').eq('client_id', uid).order('updated_at', { ascending: false }).limit(5000)).map(normLog); },
      async saveSet(row) { chk(await sb.from('set_logs').upsert({ ...row, client_id: uid, updated_at: new Date().toISOString() }, { onConflict: 'assignment_id,workout_exercise_id,set_no' })); },
      async removeSet(k) { chk(await sb.from('set_logs').delete().eq('assignment_id', k.assignment_id).eq('workout_exercise_id', k.workout_exercise_id).eq('set_no', k.set_no)); },   // only a set the client added
      // A client's own note on each exercise. null = the setup hasn't been run yet, so the apps hide the note box.
      async exNotesFor(id) { const r = await sb.from('exercise_notes').select('*').eq('assignment_id', id); return r.error ? null : r.data; },
      async saveExNote(row) {
        if (!row.note) { chk(await sb.from('exercise_notes').delete().eq('assignment_id', row.assignment_id).eq('workout_exercise_id', row.workout_exercise_id)); return; }
        chk(await sb.from('exercise_notes').upsert({ ...row, client_id: uid, updated_at: new Date().toISOString() }, { onConflict: 'assignment_id,workout_exercise_id' }));
      },
      // false: the workout and comment are saved, but the database can't store ratings yet (the rating step in supabase/schema.sql)
      async complete(id, note, rating) {
        const r = await sb.rpc('complete_assignment', { p_id: id, p_note: note, p_rating: rating ?? null });
        if (r.error?.code === 'PGRST202') { chk(await sb.rpc('complete_assignment', { p_id: id, p_note: note })); return rating == null; }
        chk(r); return true;
      },

      // coach
      async clients() { return chk(await sb.from('profiles').select('*').eq('role', 'client').order('full_name')); },
      async client(id) { return chk(await sb.from('profiles').select('*').eq('id', id).maybeSingle()); },
      async updateClient(id, f) { chk(await sb.from('profiles').update(f).eq('id', id)); },
      async deleteClient(id) { chk(await sb.rpc('delete_client', { p_id: id })); },
      async invites() { return chk(await sb.from('invites').select('*').eq('role', 'client').order('created_at', { ascending: false })); },
      async invite(f) { chk(await sb.from('invites').insert({ ...f, email: f.email.toLowerCase().trim(), role: 'client' })); },
      async removeInvite(email) { chk(await sb.from('invites').delete().eq('email', email)); },
      async assignmentsRange(from, to, clientId) {
        return chk(await tryX(x => { let q = sb.from('assignments').select(AS_(x)).gte('scheduled_on', from).lte('scheduled_on', to).order('scheduled_on'); if (clientId) q = q.eq('client_id', clientId); return q; })).map(norm);
      },
      async exNotesForClient(id) { const r = await sb.from('exercise_notes').select('*').eq('client_id', id).order('updated_at', { ascending: false }).limit(1000); return r.error ? [] : r.data; },
      async logsForClient(id) { return chk(await sb.from('set_logs').select('*,assignment:assignments(scheduled_on)').eq('client_id', id).limit(5000)).map(normLog); },
      async workouts() {
        const q = () => sb.from('workouts').select('*,exercises:workout_exercises(*)').eq('archived', false);
        let r = await q().order('position', { ascending: true, nullsFirst: true }).order('created_at', { ascending: false });
        if (r.error && /position/i.test(r.error.message || '')) r = await q().order('created_at', { ascending: false });   // before the reorder setup is run
        return chk(r).map(sortEx);
      },
      async reorderWorkouts(ids) { chk(await sb.rpc('reorder_workouts', { p_ids: ids })); },
      async saveWorkout(w) {
        let id = w.id; extra = true;   // check again on every save, in case the setup was just run
        const fields = x => ({ name: w.name, notes: w.notes || null, ...(x ? { client_name: w.client_name || null } : {}) });
        if (id) chk(await tryX(x => sb.from('workouts').update(fields(x)).eq('id', id)));
        else id = chk(await tryX(x => sb.from('workouts').insert(fields(x)).select('id').single())).id;
        const old = chk(await sb.from('workout_exercises').select('id').eq('workout_id', id)).map(r => r.id);
        const keep = w.exercises.filter(e => e.id).map(e => e.id);
        const gone = old.filter(x => !keep.includes(x));
        if (gone.length) chk(await sb.from('workout_exercises').delete().in('id', gone));
        const rows = w.exercises.map((e, i) => ({ workout_id: id, position: i, name: e.name, sets: e.sets, reps: e.reps, rest_sec: e.rest_sec, video_url: e.video_url || null, note: e.note || null, target_rpe: e.target_rpe || null, ...(e.id ? { id: e.id } : {}) }));
        const upd = rows.filter(r => r.id), ins = rows.filter(r => !r.id);
        if (upd.length) chk(await sb.from('workout_exercises').upsert(upd));
        if (ins.length) chk(await sb.from('workout_exercises').insert(ins));
        if (!extra && w.client_name) throw new Error('needs_setup: client_name');   // everything else saved; the short name needs the setup
        return id;
      },
      async archiveWorkout(id) { chk(await sb.from('workouts').update({ archived: true }).eq('id', id)); },
      async assign(workoutId, clientIds, dates) {
        const rows = clientIds.flatMap(c => dates.map(d => ({ workout_id: workoutId, client_id: c, scheduled_on: d })));
        chk(await sb.from('assignments').insert(rows));
      },
      // the coach's own hearts on library workouts: { libraryId: true/false }; empty until the setup is run
      async libFavs() { const r = await sb.from('library_favorites').select('lib_id,fav'); if (r.error) return {}; return Object.fromEntries(r.data.map(x => [x.lib_id, x.fav])); },
      async setLibFav(libId, fav) { chk(await sb.from('library_favorites').upsert({ lib_id: libId, fav, updated_at: new Date().toISOString() })); },
      async consultations() { const r = await sb.from('consultations').select('*').order('created_at', { ascending: false }).limit(200); return r.error ? [] : r.data; },
      // Account deletion requests: a client asks from Profile; the coach sees them in the bell (empty until the setup is run)
      async deletionRequests() { const r = await sb.from('account_requests').select('id,client_id,created_at,client:profiles(id,full_name,email,avatar_url)').order('created_at', { ascending: false }); return r.error ? [] : r.data; },
      async myDeletionRequest() { const r = await sb.from('account_requests').select('id,created_at').eq('client_id', uid).maybeSingle(); return r.error ? null : r.data; },
      async requestDeletion() { const r = await sb.from('account_requests').insert({ client_id: uid }); if (r.error && !/duplicate/i.test(r.error.message || '')) throw (/account_requests|relation|schema/i.test(r.error.message || '') ? new Error('needs_setup') : r.error); },
      async clearDeletionRequest(id) { chk(await sb.from('account_requests').delete().eq('id', id)); },
      // Body measurements (stored in cm). null = the setup hasn't been run yet.
      async measurements(clientId) { const r = await sb.from('body_measurements').select('*').eq('client_id', clientId).order('taken_on', { ascending: false }).order('created_at', { ascending: false }); return r.error ? null : r.data; },
      async saveMeasurement(row) {
        const { id, ...f } = row; f.updated_at = new Date().toISOString();
        const r = id ? await sb.from('body_measurements').update(f).eq('id', id) : await sb.from('body_measurements').insert({ ...f, entered_by: uid });
        if (r.error) throw (/body_measurements|relation|schema/i.test(r.error.message || '') ? new Error('needs_setup') : r.error);
      },
      async deleteMeasurement(id) { chk(await sb.from('body_measurements').delete().eq('id', id)); },
      async lengthUnit() { const r = await sb.from('app_settings').select('value').eq('key', 'length_unit').maybeSingle(); return (!r.error && r.data && r.data.value) || 'cm'; },
      async setLengthUnit(u) { chk(await sb.from('app_settings').upsert({ key: 'length_unit', value: u, updated_at: new Date().toISOString() })); },
      // Private progress photos: folder = the client's id; shown through short-lived links
      async uploadProgressPhoto(clientId, blob) {
        const path = `${clientId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
        const { error } = await sb.storage.from('progress').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
        if (error) throw error; return path;
      },
      async progressPhotoUrls(paths) {
        const list = paths.filter(Boolean); if (!list.length) return {};
        const { data, error } = await sb.storage.from('progress').createSignedUrls(list, 3600);
        return error ? {} : Object.fromEntries((data || []).filter(x => x.signedUrl).map(x => [x.path, x.signedUrl]));
      },
      // newest consultation for this client, matched by email or by the last 8 digits of the phone number
      async consultationFor(email, phone, name) {
        const ors = [], digits = String(phone || '').replace(/\D/g, '');
        if (email) ors.push(`email.ilike.${String(email).replace(/[,()*]/g, '')}`);
        if (digits.length >= 7) ors.push(`phone_digits.like.*${digits.slice(-8)}`);
        if (ors.length) {
          const r = await sb.from('consultations').select('*').or(ors.join(',')).order('created_at', { ascending: false }).limit(1);
          if (r.error) return null;   // before the setup is run
          if (r.data[0]) return r.data[0];
        }
        // no email or phone match: fall back to the first two words of the name
        const words = String(name || '').replace(/[^\p{L}\p{N}' ’-]/gu, ' ').split(/\s+/).filter(w => w.length > 1 && w !== '-').slice(0, 2);
        if (!words.length) return null;
        const r2 = await sb.from('consultations').select('*').ilike('name', `${words.join('%').replace(/['’`]/g, '_')}%`).order('created_at', { ascending: false }).limit(1);
        return r2.error ? null : (r2.data[0] || null);
      },
      async plan(clientId, year) { const r = chk(await sb.from('client_plans').select('data').eq('client_id', clientId).eq('year', year).maybeSingle()); return r ? r.data : null; },
      async savePlan(clientId, year, data) { chk(await sb.from('client_plans').upsert({ client_id: clientId, year, data, updated_at: new Date().toISOString() })); },
      async moveAssignment(id, day) { chk(await sb.from('assignments').update({ scheduled_on: day }).eq('id', id)); },
      async deleteAssignment(id) { chk(await sb.from('assignments').delete().eq('id', id)); }
    };
  }

  // ─────────────── Demo (sample data on this device) ───────────────
  function demoApi() {
    const KEY = 'rt-demo-db-v3', UKEY = 'rt-demo-uid';
    let D = null, uid = null;
    try { D = JSON.parse(localStorage.getItem(KEY) || 'null'); uid = localStorage.getItem(UKEY); } catch (e) {}
    if (!D) D = seed();
    D.exNotes = D.exNotes || [];
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); if (uid) localStorage.setItem(UKEY, uid); else localStorage.removeItem(UKEY); } catch (e) {} };
    const clone = v => v === undefined ? v : JSON.parse(JSON.stringify(v));
    const wait = v => new Promise(r => setTimeout(() => r(clone(v)), 80));
    const id = () => (crypto.randomUUID ? crypto.randomUUID() : 'x' + Math.random().toString(36).slice(2));
    const wo = wid => { const w = D.workouts.find(w => w.id === wid); return w ? sortEx({ ...w, exercises: D.exercises.filter(e => e.workout_id === wid) }) : { name: '—', exercises: [] }; };
    const asg = a => ({ ...a, workout: wo(a.workout_id) });
    const withDate = l => ({ ...l, scheduled_on: D.assignments.find(a => a.id === l.assignment_id)?.scheduled_on });
    const byDate = (a, b) => a.scheduled_on < b.scheduled_on ? -1 : a.scheduled_on > b.scheduled_on ? 1 : 0;
    const fail = m => { const e = new Error(m); throw e; };

    return {
      demo: true,
      async session() { return uid && D.profiles.some(p => p.id === uid) ? { demo: true } : null; },
      onSignOut() {},
      async demoLogin(role) { uid = role === 'coach' ? 'coach' : 'sara'; save(); },
      async resetDemo() { D = seed(); D.exNotes = D.exNotes || []; save(); },
      async signOut() { const ids = JSON.parse(localStorage.getItem('bbr_demo_acc') || '[]').filter(x => x !== uid); localStorage.setItem('bbr_demo_acc', JSON.stringify(ids)); uid = null; save(); },
      accounts() { const ids = JSON.parse(localStorage.getItem('bbr_demo_acc') || '[]'); return ids.map(id => { const p = D.profiles.find(x => x.id === id); return p && { id, name: p.full_name, email: p.email, role: p.role, current: id === uid }; }).filter(Boolean); },
      async saveAccount(me) { const ids = JSON.parse(localStorage.getItem('bbr_demo_acc') || '[]'); if (me && !ids.includes(me.id)) { ids.push(me.id); localStorage.setItem('bbr_demo_acc', JSON.stringify(ids)); } },
      async switchAccount(id) { uid = id; save(); return wait(); },
      async addAccount() { uid = null; save(); },
      async me() { return wait(D.profiles.find(p => p.id === uid) || null); },
      async updateMe(name, goal) { const p = D.profiles.find(p => p.id === uid); p.full_name = name.trim().slice(0, 80); p.goal = (goal || '').trim() || null; save(); return wait(); },
      async setAvatar(blob) { const p = D.profiles.find(p => p.id === uid); p.avatar_url = blob ? await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); }) : null; save(); return wait(); },
      async myAssignments(from, to) { return wait(D.assignments.filter(a => a.client_id === uid && a.scheduled_on >= from && a.scheduled_on <= to).sort(byDate).map(asg)); },
      async assignment(aid) { const a = D.assignments.find(a => a.id === aid && (a.client_id === uid || uid === 'coach')); return wait(a ? asg(a) : null); },
      async logsFor(aid) { return wait(D.logs.filter(l => l.assignment_id === aid)); },
      async myLogs() { return wait(D.logs.filter(l => l.client_id === uid).map(withDate)); },
      async saveSet(row) {
        const i = D.logs.findIndex(l => l.assignment_id === row.assignment_id && l.workout_exercise_id === row.workout_exercise_id && l.set_no === row.set_no);
        const r = { ...row, client_id: uid, updated_at: new Date().toISOString() };
        if (i >= 0) D.logs[i] = { ...D.logs[i], ...r }; else D.logs.push({ id: id(), ...r });
        save(); return wait();
      },
      async removeSet(k) { D.logs = D.logs.filter(l => !(l.assignment_id === k.assignment_id && l.workout_exercise_id === k.workout_exercise_id && l.set_no === k.set_no)); save(); return wait(); },
      async exNotesFor(aid) { return wait(D.exNotes.filter(n => n.assignment_id === aid)); },
      async exNotesForClient(cid) { return wait(D.exNotes.filter(n => n.client_id === cid)); },
      async saveExNote(row) {
        D.exNotes = D.exNotes.filter(n => !(n.assignment_id === row.assignment_id && n.workout_exercise_id === row.workout_exercise_id));
        if (row.note) D.exNotes.push({ ...row, client_id: uid, updated_at: new Date().toISOString() });
        save(); return wait();
      },
      async complete(aid, note, rating) { const a = D.assignments.find(a => a.id === aid && a.client_id === uid); if (!a) fail('not_found'); a.completed_at = a.completed_at || new Date().toISOString(); a.client_note = (note || '').trim() || null; a.rating = rating ?? null; save(); return wait(); },
      async clients() { return wait(D.profiles.filter(p => p.role === 'client').sort((a, b) => a.full_name.localeCompare(b.full_name))); },
      async client(cid) { return wait(D.profiles.find(p => p.id === cid) || null); },
      async updateClient(cid, f) { Object.assign(D.profiles.find(p => p.id === cid), f); save(); return wait(); },
      async deleteClient(cid) { const p = D.profiles.find(x => x.id === cid); const ids = D.assignments.filter(a => a.client_id === cid).map(a => a.id); D.logs = D.logs.filter(l => !ids.includes(l.assignment_id)); D.assignments = D.assignments.filter(a => a.client_id !== cid); if (p) D.invites = D.invites.filter(i => i.email !== p.email); D.profiles = D.profiles.filter(x => x.id !== cid); save(); return wait(); },
      async invites() { return wait(D.invites); },
      async invite(f) {
        const email = f.email.toLowerCase().trim();
        if (D.invites.some(i => i.email === email) || D.profiles.some(p => p.email === email)) fail('duplicate key');
        D.invites.unshift({ ...f, email, role: 'client', created_at: new Date().toISOString() }); save(); return wait();
      },
      async removeInvite(email) { D.invites = D.invites.filter(i => i.email !== email); save(); return wait(); },
      async assignmentsRange(from, to, cid) { return wait(D.assignments.filter(a => a.scheduled_on >= from && a.scheduled_on <= to && (!cid || a.client_id === cid)).sort(byDate).map(asg)); },
      async logsForClient(cid) { return wait(D.logs.filter(l => l.client_id === cid).map(withDate)); },
      async workouts() { return wait(D.workouts.filter(w => !w.archived).map(w => wo(w.id))); },
      async saveWorkout(w) {
        let wid = w.id;
        const f = { name: w.name, notes: w.notes || null, client_name: w.client_name || null };
        if (wid) Object.assign(D.workouts.find(x => x.id === wid), f);
        else { wid = id(); D.workouts.unshift({ id: wid, ...f, archived: false }); }
        const keep = w.exercises.filter(e => e.id).map(e => e.id);
        D.exercises.filter(e => e.workout_id === wid && !keep.includes(e.id)).forEach(e => D.logs.forEach(l => { if (l.workout_exercise_id === e.id) l.workout_exercise_id = null; }));
        D.exercises = D.exercises.filter(e => e.workout_id !== wid || keep.includes(e.id));
        w.exercises.forEach((e, i) => {
          const row = { workout_id: wid, position: i, name: e.name, sets: e.sets, reps: e.reps, rest_sec: e.rest_sec, video_url: e.video_url || null, note: e.note || null, target_rpe: e.target_rpe || null };
          const ex = e.id && D.exercises.find(x => x.id === e.id);
          if (ex) Object.assign(ex, row); else D.exercises.push({ id: id(), ...row });
        });
        save(); return wait(wid);
      },
      async archiveWorkout(wid) { D.workouts.find(w => w.id === wid).archived = true; save(); return wait(); },
      async reorderWorkouts(ids) { const moved = ids.map(x => D.workouts.find(w => w.id === x)).filter(Boolean); D.workouts = [...moved, ...D.workouts.filter(w => !ids.includes(w.id))]; save(); return wait(); },
      async assign(wid, cids, dates) { cids.forEach(c => dates.forEach(d => D.assignments.push({ id: id(), workout_id: wid, client_id: c, scheduled_on: d, completed_at: null, client_note: null }))); save(); return wait(); },
      async libFavs() { return wait({ ...(D.libfavs || {}) }); },
      async setLibFav(libId, fav) { D.libfavs = { ...(D.libfavs || {}), [libId]: fav }; save(); return wait(); },
      async consultations() { return wait([...(D.consults || [])].sort((a, b) => b.created_at.localeCompare(a.created_at))); },
      async deletionRequests() { return wait((D.delreq || []).map(r => ({ ...r, client: D.profiles.find(p => p.id === r.client_id) || null })).filter(r => r.client)); },
      async myDeletionRequest() { return wait((D.delreq || []).find(r => r.client_id === uid) || null); },
      async requestDeletion() { D.delreq = D.delreq || []; if (!D.delreq.some(r => r.client_id === uid)) D.delreq.unshift({ id: id(), client_id: uid, created_at: new Date().toISOString() }); save(); return wait(); },
      async clearDeletionRequest(rid) { D.delreq = (D.delreq || []).filter(r => r.id !== rid); save(); return wait(); },
      async measurements(cid) { return wait((D.measure || []).filter(m => m.client_id === cid).sort((a, b) => b.taken_on.localeCompare(a.taken_on) || b.created_at.localeCompare(a.created_at))); },
      async saveMeasurement(row) { D.measure = D.measure || []; const now = new Date().toISOString();
        if (row.id) Object.assign(D.measure.find(m => m.id === row.id), row, { updated_at: now });
        else D.measure.push({ ...row, id: id(), entered_by: uid, created_at: now, updated_at: now }); save(); return wait(); },
      async deleteMeasurement(mid) { D.measure = (D.measure || []).filter(m => m.id !== mid); save(); return wait(); },
      async lengthUnit() { return wait((D.settings || {}).length_unit || 'cm'); },
      async setLengthUnit(u) { D.settings = { ...(D.settings || {}), length_unit: u }; save(); return wait(); },
      async uploadProgressPhoto(cid, blob) { return await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(blob); }); },
      async progressPhotoUrls(paths) { return Object.fromEntries(paths.filter(Boolean).map(p => [p, p])); },
      async consultationFor(email, phone, name) { const d = String(phone || '').replace(/\D/g, '').slice(-8), w = String(name || '').toLowerCase().split(/\s+/).slice(0, 2).join(' '); return wait((D.consults || []).find(x => (email && x.email === email) || (d && String(x.phone_digits || '').endsWith(d))) || (D.consults || []).find(x => w && String(x.name || '').toLowerCase().startsWith(w)) || null); },
      async plan(cid, year) { return wait(((D.plans || {})[cid + ':' + year]) || null); },
      async savePlan(cid, year, data) { D.plans = D.plans || {}; D.plans[cid + ':' + year] = JSON.parse(JSON.stringify(data)); save(); return wait(); },
      async moveAssignment(aid, day) { const a = D.assignments.find(x => x.id === aid); if (a) a.scheduled_on = day; save(); return wait(); },
      async deleteAssignment(aid) { D.assignments = D.assignments.filter(a => a.id !== aid); D.logs = D.logs.filter(l => l.assignment_id !== aid); D.exNotes = D.exNotes.filter(n => n.assignment_id !== aid); save(); return wait(); }
    };
  }

  function seed() {
    const T = new Date(); T.setHours(0, 0, 0, 0);
    const day = n => { const x = new Date(T); x.setDate(x.getDate() + n); return x; };
    const P = (id, full_name, phone, goal) => ({ id, email: id + '@example.com', full_name, phone, goal, role: 'client', active: true });
    const profiles = [
      { id: 'coach', email: 'coach@example.com', full_name: "Rea'maan", phone: null, goal: null, role: 'coach', active: true },
      P('sara', 'Sara A.', '+966 555 0101', 'Build strength'), P('noura', 'Noura K.', '+966 555 0102', 'Lose fat, tone up'),
      P('maha', 'Maha S.', null, 'Get back into training'), P('hessa', 'Hessa M.', '+966 555 0104', 'Strong back, better posture'),
      P('dana', 'Dana R.', null, 'Run a 10 km'), P('lulwa', 'Lulwa T.', null, 'Build strength')
    ];
    // name, sets, reps, rest, start kg (null = bodyweight), kg added every 2 weeks
    const W = {
      w1: ['Lower body strength', 'Warm up 5 min on the bike first.', [['Goblet squat', 4, '10', 90, 12, 1, 'Chest up, sit between your heels. Add 2 kg if the last set feels easy.'], ['Romanian deadlift', 4, '8', 90, 20, 2.5, 'Soft knees, push your hips back.'], ['Walking lunge', 3, '12 each', 60, 6, 1, ''], ['Hip thrust', 3, '10', 90, 30, 5, 'Pause 1 second at the top.'], ['Plank', 3, '40 s', 45, null, 0, '']]],
      w2: ['Upper body push', '', [['Dumbbell bench press', 4, '10', 90, 8, 1, ''], ['Seated shoulder press', 3, '10', 90, 6, 1, 'Don\'t arch your lower back.'], ['Push-up', 3, 'max', 60, null, 0, 'Knees down is fine.'], ['Triceps rope pushdown', 3, '12', 60, 10, 2.5, '']]],
      w3: ['Full body + core', '', [['Kettlebell deadlift', 4, '10', 90, 16, 2, ''], ['Dumbbell row', 3, '10 each', 60, 10, 1, ''], ['Step-up', 3, '10 each', 60, 6, 1, ''], ['Dead bug', 3, '10 each', 45, null, 0, 'Lower back stays on the floor.']]]
    };
    const workouts = [], exercises = [];
    Object.entries(W).forEach(([wid, [name, notes, ex]]) => {
      workouts.push({ id: wid, name, notes: notes || null, archived: false });
      ex.forEach(([n, sets, reps, rest, kg, inc, note], i) => exercises.push({ id: wid + 'e' + i, workout_id: wid, position: i, name: n, sets, reps, rest_sec: rest, video_url: null, note: note || null, target_rpe: i < 2 ? 8 : null, _kg: kg, _inc: inc }));
    });
    // three workouts a week, the latest one always today, so the demo has something to start
    const plan = [[-4, 'w3'], [-2, 'w2'], [0, 'w1']];
    const who = { sara: [7, a => true, 2], noura: [2, a => true, 0], maha: [2, o => o !== -2, 0], hessa: [2, o => o < -6, -1], dana: [2, o => o !== -4, 1], lulwa: [2, a => true, 1] };
    const assignments = [], logs = [];
    let n = 0;
    Object.entries(who).forEach(([cid, [weeks, didIt, bonus]]) => {
      for (let wk = -weeks + 1; wk <= 1; wk++) plan.forEach(([d0, wid]) => {
        const off = wk * 7 + d0;
        const done = off < 0 && didIt(off);
        const a = { id: 'a' + (++n), workout_id: wid, client_id: cid, scheduled_on: ymdL(day(off)), completed_at: done ? new Date(day(off).getTime() + 18 * 3600e3).toISOString() : null, client_note: null };
        assignments.push(a);
        if (!done) return;
        const level = Math.floor((wk + weeks) / 2) + bonus;
        exercises.filter(e => e.workout_id === wid).forEach(e => {
          for (let s = 1; s <= e.sets; s++) {
            const kg = e._kg == null ? null : Math.max(2, e._kg + e._inc * level + (s > 2 && e._inc ? e._inc : 0) * (wk === 0 ? 1 : 0));
            const reps = parseInt(e.reps) || (e.reps === 'max' ? 12 : 10);
            logs.push({ id: 'l' + (++n), assignment_id: a.id, client_id: cid, workout_exercise_id: e.id, exercise_name: e.name, set_no: s, weight: kg, reps, rpe: Math.min(10, 6.5 + s * 0.5 + (n % 3 === 0 ? 0.5 : 0)), done: true, updated_at: a.completed_at });
          }
        });
      });
    });
    const lastSara = assignments.filter(a => a.client_id === 'sara' && a.completed_at).pop();
    if (lastSara) lastSara.rating = 8;
    if (lastSara) lastSara.client_note = 'Knee felt a bit tight on the lunges, took them lighter.';
    exercises.forEach(e => { delete e._kg; delete e._inc; });
    return { profiles, workouts, exercises, assignments, logs, invites: [{ email: 'reem@example.com', full_name: 'Reem H.', phone: null, role: 'client', created_at: new Date().toISOString() }] };
  }
})();
