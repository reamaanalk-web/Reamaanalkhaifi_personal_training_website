(() => {
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S = { me: null, lang: 'en', tok: 0 };
// Arabic is switched off for now. The translations are kept in strings.js; set this to true to bring the language switch back.
const ARABIC = false;
let api;

// ───────── storage, language ─────────
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const t = (k, v = {}) => String(STRINGS[S.lang][k] ?? STRINGS.en[k] ?? k).replace(/\{(\w+)\}/g, (_, x) => v[x] ?? '');
function applyLang() {
  document.documentElement.lang = S.lang;
  document.documentElement.dir = S.lang === 'ar' ? 'rtl' : 'ltr';
}

// ───────── dates ─────────
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const weekStart = d => addDays(d, -d.getDay());
const loc = () => S.lang === 'ar' ? 'ar-u-nu-latn' : 'en-GB';
const fmt = (d, o) => new Intl.DateTimeFormat(loc(), o).format(typeof d === 'string' ? parse(d) : d);
const dayOf = iso => { const d = new Date(iso); d.setHours(0, 0, 0, 0); return d; };
const dayDiff = (a, b) => Math.round((b - a) / 864e5);
function relDay(s) {
  const n = dayDiff(today(), parse(s));
  if (n === 0) return t('today'); if (n === 1) return t('tomorrow'); if (n === -1) return t('yesterday');
  return fmt(s, { weekday: 'short', day: 'numeric', month: 'short' });
}

// ───────── small UI helpers ─────────
const ICONS = {
  back: '<path d="M15 5l-7 7 7 7" stroke-width="3"/>', fwd: '<path d="M9 5l7 7-7 7" stroke-width="3"/>',
  home: '<path d="M3 10l9-7 9 7v10h-6v-6H9v6H3z"/>', hist: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 15-5 16 0"/>', ppl: '<circle cx="9" cy="8" r="3.5"/><circle cx="17" cy="9" r="2.5"/><path d="M2 20c1-5 13-5 14 0M15 15c3 0 6 1 7 5"/>',
  lib: '<path d="M4 4h4v16H4zM10 4h4v16h-4zM16 5l4 1-3 15-4-1z"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>',
  bellOff: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0M3 3l18 18"/>',
  cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  grip: '<path d="M5 8h14M5 12h14M5 16h14"/>',
  send: '<path d="M4 12l16-8-6 16-3-6.5z"/><path d="M11 13.5L20 4"/>',
  heart: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  // bottom bar: client card + clipboard (coach), flame + trophy (client)
  tClients: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="11" r="2.2"/><path d="M5.5 16.5c.6-1.8 2-2.7 3.5-2.7s2.9.9 3.5 2.7M14.5 10h4M14.5 13.5h3"/>',
  tWorkouts: '<rect x="5" y="4" width="14" height="17" rx="2.5"/><path d="M9 4V3h6v1M8.5 10h7M8.5 14h7M8.5 18h4"/>',
  tToday: '<path d="M12 21.5a6.5 6.5 0 0 1-6.5-6.5c0-3.1 2-5 3.4-7.2.4 1.6 1.2 2.6 2.2 3.1.3-3.2 1.6-5.9 3.6-8.4.3 3.2 1.8 5.2 3.4 7.2 1.3 1.6 2.4 3.3 2.4 5.3a6.5 6.5 0 0 1-6.5 6.5z"/><path d="M12 21.5c-1.6 0-2.8-1.2-2.8-2.8 0-1.6 1.2-2.7 2-4.2.7.9 1.6 1.5 1.6 1.5s2 1 2 2.7c0 1.6-1.2 2.8-2.8 2.8z"/>',
  tProgress: '<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a2.5 2.5 0 0 0 3 4M16 6h3a2.5 2.5 0 0 1-3 4M12 13v4M8.5 20h7M10 17h4"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M15 9V6.5A2.5 2.5 0 0 0 12.5 4h-6A2.5 2.5 0 0 0 4 6.5v6A2.5 2.5 0 0 0 6.5 15H9"/>'
};
const icon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${ICONS[k]}</svg>`;
window.__meIcon = icon('me');
const COLORS = ['#C8102E', '#5C4A4C', '#A50D26', '#7A5457', '#141414', '#9C5A60'];
const initials = n => (n || '?').trim().split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
const avatar = p => { let h = 0; for (const c of p.id || p.email || '') h = (h * 31 + c.charCodeAt(0)) >>> 0; return p.avatar_url ? `<div class="av"><img src="${esc(p.avatar_url)}" alt="" loading="lazy"></div>` : `<div class="av" style="background:${COLORS[h % COLORS.length]}">${esc(initials(p.full_name))}</div>`; };
// Square, small JPEG from a picked photo (keeps uploads fast and light)
// Photo editor: move (drag) and resize (pinch, mouse wheel or slider) the photo inside a circle.
// Resolves with a square JPEG of what is inside the circle, or null if cancelled.
function cropPhoto(file, size = 320) {
  return new Promise(resolve => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onerror = () => { URL.revokeObjectURL(url); toast(t('err_photo_read')); resolve(null); };
    img.onload = () => {
      const wrap = document.createElement('div');
      wrap.className = 'crop';
      wrap.innerHTML = `<div class="crop-card" role="dialog" aria-modal="true" aria-labelledby="crop-t">
        <h2 id="crop-t">${esc(t('crop_title'))}</h2><p>${esc(t('crop_hint'))}</p>
        <div class="crop-vp"><img alt="" draggable="false"><div class="crop-ring" aria-hidden="true"></div></div>
        <label class="crop-zoom"><span aria-hidden="true">−</span><input type="range" min="1" max="4" step="0.01" value="1" aria-label="${esc(t('crop_zoom'))}"><span aria-hidden="true">+</span></label>
        <div class="two"><button type="button" class="btn ghost" data-no>${esc(t('cancel'))}</button><button type="button" class="btn" data-ok>${esc(t('save'))}</button></div></div>`;
      document.body.appendChild(wrap);
      const vp = wrap.querySelector('.crop-vp'), pic = vp.querySelector('img'), range = wrap.querySelector('input');
      pic.src = url;
      const W = img.naturalWidth, H = img.naturalHeight;
      let V = vp.clientWidth, base = V / Math.min(W, H), z = 1, x = 0, y = 0;
      const sc = () => base * z;
      const clamp = () => { const w = W * sc(), h = H * sc(); x = Math.min(0, Math.max(V - w, x)); y = Math.min(0, Math.max(V - h, y)); };
      const draw = () => { clamp(); pic.style.transform = `translate(${x}px,${y}px) scale(${sc()})`; range.value = z; };
      const zoomTo = (nz, cx = V / 2, cy = V / 2) => {      // zoom around a point inside the circle
        nz = Math.min(4, Math.max(1, nz)); const k = nz / z;
        x = cx - (cx - x) * k; y = cy - (cy - y) * k; z = nz; draw();
      };
      x = (V - W * sc()) / 2; y = (V - H * sc()) / 2; draw();

      const pts = new Map(); let pinch = null;
      const rel = e => { const r = vp.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      vp.addEventListener('pointerdown', e => { vp.setPointerCapture(e.pointerId); pts.set(e.pointerId, rel(e)); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z }; } });
      vp.addEventListener('pointermove', e => {
        if (!pts.has(e.pointerId)) return;
        const prev = pts.get(e.pointerId), now = rel(e); pts.set(e.pointerId, now);
        if (pts.size === 1) { x += now[0] - prev[0]; y += now[1] - prev[1]; draw(); }
        else if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()]; const d = Math.hypot(a[0] - b[0], a[1] - b[1]); zoomTo(pinch.z * d / pinch.d, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
      });
      const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; };
      vp.addEventListener('pointerup', up); vp.addEventListener('pointercancel', up);
      vp.addEventListener('wheel', e => { e.preventDefault(); const [cx, cy] = rel(e); zoomTo(z * (e.deltaY < 0 ? 1.08 : 1 / 1.08), cx, cy); }, { passive: false });
      range.addEventListener('input', () => zoomTo(+range.value));

      const done = async ok => {
        let out = null;
        if (ok) {
          const c = document.createElement('canvas'); c.width = c.height = size;
          const s2 = sc(); c.getContext('2d').drawImage(img, -x / s2, -y / s2, V / s2, V / s2, 0, 0, size, size);
          out = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.86));
        }
        URL.revokeObjectURL(url); wrap.remove(); resolve(out);
      };
      wrap.querySelector('[data-ok]').onclick = () => done(true);
      wrap.querySelector('[data-no]').onclick = () => done(false);
    };
    img.src = url;
  });
}
async function squareJpeg(file, size = 320) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const side = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement('canvas'); c.width = c.height = size;
    c.getContext('2d').drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
    return await new Promise(res => c.toBlob(res, 'image/jpeg', 0.86));
  } finally { URL.revokeObjectURL(url); }
}
function ring(d, tot) {
  const c = 2 * Math.PI * 14, p = tot ? d / tot : 0;
  return `<svg class="rg" viewBox="0 0 34 34" aria-label="${d}/${tot}"><circle cx="17" cy="17" r="14" fill="none" stroke="var(--soft)" stroke-width="4"/>${p ? `<circle cx="17" cy="17" r="14" fill="none" stroke="${p >= 1 ? 'var(--ink)' : 'var(--red)'}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${c * Math.min(p, 1)} ${c}" transform="rotate(-90 17 17)"/>` : ''}<text x="17" y="21" text-anchor="middle" font-size="10" font-weight="700" fill="currentColor">${d}/${tot}</text></svg>`;
}
const kg = w => w == null || w === '' ? '' : `${+w} ${t('kg')}`;
const rpeTag = r => r != null && r !== '' ? ` @${+r}` : '';
const RPES = [5, 6, 7, 7.5, 8, 8.5, 9, 9.5, 10];
const setText = l => l.weight != null && l.weight !== '' ? `${kg(l.weight)} × ${l.reps ?? '–'}` : `${l.reps ?? '–'}`;
// ───────── movement ─────────
// One speed and one curve for everything that opens, closes or slides (the CSS uses the same: --mo and --ease).
// The tap itself always counts straight away; only the picture catches up. Nothing moves with "Reduce Motion" on.
const REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const MO = { duration: 240, easing: 'cubic-bezier(.2,.7,.2,1)' };
document.addEventListener('touchstart', () => {}, { passive: true });   // lets iPhones show the pressed look of buttons
// Changes a box's height smoothly around `change`. scrollAlong: the box sits above what the person is looking at, so the page follows it.
function grow(box, change, { scrollAlong, done } = {}) {
  const h0 = box.getBoundingClientRect().height, y0 = window.scrollY;
  box._mo?.cancel(); change();
  const h1 = box.getBoundingClientRect().height;
  if (REDUCE || Math.abs(h1 - h0) < 1) { if (scrollAlong) window.scrollTo(0, y0 + h1 - h0); done?.(); return; }
  const a = box._mo = box.animate([{ height: `${h0}px`, overflow: 'hidden' }, { height: `${h1}px`, overflow: 'hidden' }], MO);
  a.onfinish = () => { if (box._mo === a) { box._mo = null; done?.(); } };
  if (!scrollAlong) return;
  let moved = 0;
  const follow = () => {
    if (!box.isConnected) return;
    const by = Math.round(box.getBoundingClientRect().height - h0) - moved;
    if (by) { window.scrollBy(0, by); moved += by; }
    if (box._mo === a) requestAnimationFrame(follow);
  };
  requestAnimationFrame(follow);
}
// Opens or closes a box whose content is hidden when it's closed. set(open) applies the real state; while closing, the content stays until the end.
function slide(box, open, set) {
  box.classList.toggle('closing', !open);
  if (open || REDUCE) { grow(box, () => set(open)); if (REDUCE) box.classList.remove('closing'); return; }
  const h0 = box.getBoundingClientRect().height;
  box._mo?.cancel(); set(false);
  const h1 = box.getBoundingClientRect().height; set(true);
  const a = box._mo = box.animate([{ height: `${h0}px`, overflow: 'hidden' }, { height: `${h1}px`, overflow: 'hidden' }], { ...MO, fill: 'forwards' });
  a.onfinish = () => { if (box._mo !== a) return; box._mo = null; set(false); box.classList.remove('closing'); a.cancel(); };
}
// Shows or hides one part of a page (a note, the timer lengths): it unfolds in place and what's below makes room.
function reveal(el, open) {
  const flat = { height: '0px', marginTop: '0px', marginBottom: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0, overflow: 'hidden' };
  const size = () => { const c = getComputedStyle(el); return { height: `${el.getBoundingClientRect().height}px`, marginTop: c.marginTop, marginBottom: c.marginBottom, paddingTop: c.paddingTop, paddingBottom: c.paddingBottom, opacity: c.opacity, overflow: 'hidden' }; };
  const from = el.hidden ? flat : size();
  el._mo?.cancel(); el._mo = null; el._shut = !open;
  if (REDUCE) { el.hidden = !open; return; }
  el.hidden = false;
  const a = el._mo = el.animate([from, open ? size() : flat], { ...MO, fill: open ? 'none' : 'forwards' });
  a.onfinish = () => { if (el._mo !== a) return; el._mo = null; if (!open) { el.hidden = true; a.cancel(); } };
}
const isOpen = el => !el.hidden && !el._shut;
// Things that float over the page (the timer, the small message) slide in and out.
function slideIn(el, fresh, away, home = 'none') {
  const leaving = el._out; leaving?.cancel(); el._out = null;
  if (!REDUCE && (fresh || leaving)) el.animate([{ translate: away, transform: 'none', opacity: 0 }, { translate: home, transform: 'none', opacity: 1 }], MO);
}
function slideOut(el, away, home = 'none') {
  if (el.hidden || el._out) return;
  if (REDUCE) { el.hidden = true; return; }
  const a = el._out = el.animate([{ translate: home, transform: 'none', opacity: 1 }, { translate: away, transform: 'none', opacity: 0 }], { duration: 200, easing: 'ease-in', fill: 'forwards' });
  a.onfinish = () => { if (el._out !== a) return; el._out = null; el.hidden = true; a.cancel(); };
}
// After a list is redrawn in a new order, each item glides from where it was. key(el) says which item is which.
function glide(els, key, redraw) {
  const was = new Map(els().map(e => [key(e), e.getBoundingClientRect().top]));
  redraw();
  if (REDUCE) return;
  els().forEach(e => {
    const a = was.get(key(e)), d = a - e.getBoundingClientRect().top;
    if (a === undefined) e.animate([{ opacity: 0 }, { opacity: 1 }], MO);
    else if (d) e.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], MO);
  });
}
// "In these workouts", "More answers", "Edit details" and the other folding lines
document.addEventListener('click', e => {
  const sum = e.target.closest('summary'), d = sum?.parentElement; if (!d || d.tagName !== 'DETAILS' || REDUCE) return;
  e.preventDefault(); slide(d, !d.open || d.classList.contains('closing'), on => { d.open = on; });
});
function toast(msg) { const el = $('#toast'); el.textContent = msg; slideIn(el, el.hidden, '-50% -16px', '-50% 0'); el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => slideOut(el, '-50% -16px', '-50% 0'), 2800); }
function niceErr(e) {
  const m = String(e?.message || e || '');
  if (/not_invited|database error saving new user/i.test(m)) return t('err_not_invited');
  if (/rate limit|security purposes|seconds/i.test(m)) return t('err_rate');
  if (/expired|invalid/i.test(m) && /otp|token|code/i.test(m)) return t('err_code');
  if (/delete_client|could not find the function|needs_setup/i.test(m)) return t('err_needs_setup');
  if (/duplicate key/i.test(m)) return t('err_duplicate');
  if (/failed to fetch|network/i.test(m)) return t('err_offline');
  return m || t('error_title');
}
async function busy(btn, fn) { if (btn.disabled) return; btn.disabled = true; try { await fn(); } catch (e) { console.error(e); toast(niceErr(e)); } finally { btn.disabled = false; } }
// ───────── switching between saved accounts ─────────
function otherAccounts() { try { return (api.accounts?.() || []).filter(a => !a.current); } catch (e) { return []; } }
async function switchTo(acc) {
  try { await api.switchAccount(acc.id); }
  catch (e) { toast(t('switch_failed')); return route(); }
  api.forget?.(); forgetMe(); S.me = null;
  history.replaceState(null, '', '#/');
  await loadMe();
  toast(t('switched_to', { name: (acc.name || '').split(' ')[0] }));
}
// Double-tap the Profile tab from any screen to jump to the other saved account (like Instagram).
// Taps are matched by where the Profile tab sits, because the first tap starts a screen change and
// during that slide the second tap doesn't reach the button itself.
let lastProfileTap = 0, eatClickUntil = 0;
const onProfileTab = (x, y) => { const a = document.querySelector('.tb a[href="#/profile"]'); if (!a) return false; const r = a.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
document.addEventListener('pointerdown', e => {
  if (!e.isPrimary || !onProfileTab(e.clientX, e.clientY)) return;
  const now = Date.now();
  if (now - lastProfileTap < 450) {
    const others = otherAccounts();
    if (others.length) { lastProfileTap = 0; eatClickUntil = now + 700; e.preventDefault(); switchTo(others[0]); return; }
  }
  lastProfileTap = now;
}, true);
// the click that follows the second tap shouldn't also open Profile
document.addEventListener('click', e => { if (Date.now() < eatClickUntil && onProfileTab(e.clientX, e.clientY)) { e.preventDefault(); e.stopPropagation(); } }, true);
// Foldable boxes: tap the header to minimise or open; boxes with a data-fold key remember it
const isMin = k => store.get('min-' + k) === '1';
document.addEventListener('click', e => {
  const h = e.target.closest('.dbox.fold > .dh'); if (!h) return;
  const box = h.parentElement, min = !box.classList.contains('min') && !box.classList.contains('closing');
  slide(box, !min, on => box.classList.toggle('min', !on)); h.setAttribute('aria-expanded', String(!min));
  if (box.dataset.fold) store.set('min-' + box.dataset.fold, min ? '1' : '0');
});
// Tap someone's photo to see it big (not your own, which opens the photo picker). Tap anywhere or swipe to close.
document.addEventListener('click', e => {
  const img = e.target.closest('.av img'); if (!img || img.closest('.avpick')) return;
  e.preventDefault(); e.stopPropagation();
  const wrap = document.createElement('div'); wrap.className = 'photo-view'; wrap.setAttribute('role', 'dialog'); wrap.setAttribute('aria-label', t('photo'));
  wrap.innerHTML = `<img src="${esc(img.src)}" alt=""><button type="button" class="pv-x" aria-label="${esc(t('close'))}">✕</button>`;
  const r = img.getBoundingClientRect(), big = wrap.querySelector('img');
  const close = () => { document.removeEventListener('keydown', key); wrap.classList.add('out'); setTimeout(() => wrap.remove(), 200); };
  const key = ev => { if (ev.key === 'Escape') close(); };
  wrap.addEventListener('click', close); document.addEventListener('keydown', key);
  document.body.appendChild(wrap);
  // grow from where the small photo sits
  const b = big.getBoundingClientRect();
  if (b.width && !REDUCE) big.animate([{ transform: `translate(${r.left + r.width / 2 - (b.left + b.width / 2)}px, ${r.top + r.height / 2 - (b.top + b.height / 2)}px) scale(${r.width / b.width})`, borderRadius: '50%' }, { transform: 'none', borderRadius: '24px' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
}, true);
// Small "Are you sure?" pop-up. Resolves true when the person confirms.
function askConfirm({ title, text, ok, danger }) {
  return new Promise(resolve => {
    const wrap = document.createElement('div');
    wrap.className = 'cfm';
    wrap.innerHTML = `<div class="cfm-card" role="alertdialog" aria-modal="true" aria-labelledby="cfm-t" aria-describedby="cfm-d">
      <h2 id="cfm-t">${esc(title)}</h2><p id="cfm-d">${esc(text)}</p>
      <button type="button" class="btn${danger ? ' danger-solid' : ''}" data-ok>${esc(ok)}</button>
      <button type="button" class="btn ghost" data-no>${esc(t('cancel'))}</button></div>`;
    const done = v => { document.removeEventListener('keydown', key); wrap.classList.add('out'); setTimeout(() => wrap.remove(), 180); resolve(v); };
    const key = e => { if (e.key === 'Escape') done(false); };
    wrap.addEventListener('click', e => { if (e.target === wrap) done(false); });
    wrap.querySelector('[data-ok]').onclick = () => done(true);
    wrap.querySelector('[data-no]').onclick = () => done(false);
    document.addEventListener('keydown', key);
    document.body.appendChild(wrap);
    wrap.querySelector('[data-no]').focus();
  });
}
// Pick a new day for an assigned workout: the next three weeks as day chips, or any date.
// `around` (a completed workout) also shows the last three weeks, so it can go back to the day it was really done.
function pickDay({ title, text, current, around }) {
  return new Promise(resolve => {
    const t0 = today(), back = around ? 20 : 0, days = Array.from({ length: 21 + back }, (_, i) => addDays(t0, i - back));
    let pick = current;
    const wrap = document.createElement('div');
    wrap.className = 'cfm';
    wrap.innerHTML = `<div class="cfm-card pday" role="dialog" aria-modal="true" aria-labelledby="pd-t">
      <h2 id="pd-t">${esc(title)}</h2><p>${esc(text)}</p>
      <div class="pdays">${days.map(d => { const s = ymd(d); return `<button type="button" data-d="${s}" class="${s === current ? 'cur' : ''}"><span>${esc(fmt(d, { weekday: 'short' }))}</span><b>${d.getDate()}</b><small>${esc(fmt(d, { month: 'short' }))}</small></button>`; }).join('')}</div>
      <label class="lbl" for="pd-o">${t('other_date')}</label><input class="fld" id="pd-o" type="date" value="${esc(current)}">
      <button type="button" class="btn" data-ok disabled>${t('move_btn')}</button>
      <button type="button" class="btn ghost" data-no>${t('cancel')}</button></div>`;
    const ok = wrap.querySelector('[data-ok]'), other = wrap.querySelector('#pd-o');
    const sel = s => { pick = s; wrap.querySelectorAll('.pdays button').forEach(b => b.classList.toggle('on', b.dataset.d === s)); if (other.value !== s) other.value = s; ok.disabled = !s || s === current; };
    wrap.querySelector('.pdays').addEventListener('click', e => { const b = e.target.closest('button'); if (b) sel(b.dataset.d); });
    other.addEventListener('change', () => sel(other.value));
    const done = v => { document.removeEventListener('keydown', key); wrap.classList.add('out'); setTimeout(() => wrap.remove(), 180); resolve(v); };
    const key = e => { if (e.key === 'Escape') done(null); };
    wrap.addEventListener('click', e => { if (e.target === wrap) done(null); });
    ok.onclick = () => done(pick);
    wrap.querySelector('[data-no]').onclick = () => done(null);
    document.addEventListener('keydown', key);
    document.body.appendChild(wrap);
    const cur = wrap.querySelector('.pdays .cur'); if (cur) cur.scrollIntoView({ inline: 'center', block: 'nearest' });
    else if (around) wrap.querySelector(`[data-d="${ymd(t0)}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest' });
  });
}
function armed(btn, fn) {
  btn.addEventListener('click', () => {
    if (!btn.dataset.armed) {
      btn.dataset.armed = '1'; const old = btn.textContent; btn.textContent = t('tap_again');
      setTimeout(() => { delete btn.dataset.armed; btn.textContent = old; }, 3000); return;
    }
    busy(btn, fn);
  });
}
const go = h => { if (location.hash === h) route(); else location.hash = h; };
// Week strip: swipe sideways week by week (4 back, 8 ahead); opens on the week of the selected day, month shown above
const weekStrip = (sel, marks, link, cls = '') => {
  const ws0 = weekStart(today()), selWs = ymd(weekStart(parse(sel)));
  const pages = Array.from({ length: 13 }, (_, k) => addDays(ws0, (k - 4) * 7));
  const page = ws => `<div class="wk wkpage ${cls} ${ymd(ws) === selWs ? 'cur' : ''}" data-month="${esc(fmt(addDays(ws, 3), { month: 'long', year: 'numeric' }))}">${[0, 1, 2, 3, 4, 5, 6].map(i => {
    const d = addDays(ws, i), s = ymd(d), m = marks[s] || '';
    const tag = link ? 'a' : 'div';
    return `<${tag} ${link ? `href="${link(s)}"` : ''} class="${s === sel ? 'td' : ''} ${s === ymd(today()) ? 'now' : ''} ${m}">${esc(fmt(d, { weekday: 'short' }))}<b>${d.getDate()}</b></${tag}>`;
  }).join('')}</div>`;
  return `<div class="wkwrap"><div class="wkmonth">${esc(fmt(addDays(parse(selWs), 3), { month: 'long', year: 'numeric' }))}</div><div class="wkscroll">${pages.map(page).join('')}</div></div>`;
};
// put each week strip on its selected week, and keep the month label in step while swiping
function setupWeekStrips(root) {
  root.querySelectorAll('.wkscroll').forEach(w => {
    const cur = w.querySelector('.wkpage.cur'); if (cur) w.scrollLeft = cur.offsetLeft - w.offsetLeft;
    const label = w.parentElement.querySelector('.wkmonth');
    let tick = 0;
    w.addEventListener('scroll', () => { cancelAnimationFrame(tick); tick = requestAnimationFrame(() => { const i = Math.round(w.scrollLeft / w.clientWidth), p = w.children[i]; if (p && label) label.textContent = p.dataset.month; }); }, { passive: true });
  });
}
const ytId = u => { const m = String(u || '').match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/); return m ? m[1] : null; };
// Time estimate (warm-up and cool-down not included):
//   each working set takes SET_MIN to SET_MAX minutes, plus the exercise's own rest after every set
//   except the very last one of the workout. Rounded to the nearest 5 minutes and shown as a range.
const SET_MIN = 1.5, SET_MAX = 2;   // minutes per working set
// Cardio and timed work don't follow the per-set rule: a timed part ("20 min", "45 s each") counts its exact time,
// a distance ("250 m", "40 m") about a minute, and only rep-based strength sets use SET_MIN to SET_MAX.
const timedMin = reps => { const r = String(reps || '').toLowerCase(), m = r.match(/(\d+(?:\.\d+)?)\s*(min|s\b|sec)/); if (!m) return 0;
  const mins = m[1] * (m[2] === 'min' ? 1 : 1 / 60); return mins * (/each|side|per (leg|arm)/.test(r) ? 2 : 1); };
const isDistance = reps => /\d\s*(m|km)\b/i.test(String(reps || '')) && !/min/i.test(String(reps || ''));
const estMin = ex => {
  let lo = 0, hi = 0, strength = false;
  ex.forEach(e => {
    const n = +e.sets || 0, d = timedMin(e.reps);
    if (d) { lo += n * d; hi += n * d; }
    else if (isDistance(e.reps)) { lo += n * 1; hi += n * 1.5; }
    else { strength = true; lo += n * SET_MIN; hi += n * SET_MAX; }
  });
  const rest = ex.reduce((n, e) => n + (+e.sets || 0) * (+e.rest_sec || 0), 0) - (+ex[ex.length - 1]?.rest_sec || 0);
  const r5 = m => Math.max(5, Math.round(m / 5) * 5), restMin = Math.max(0, rest) / 60;
  const L = r5(lo + restMin); let H = r5(hi + restMin);
  if (H <= L) { if (!strength) return `${L}`; H = L + 5; }   // all timed (e.g. steady cardio): one exact number
  return `${L}–${H}`;
};
const byDay = list => { const m = new Map(); list.forEach(a => { if (!m.has(a.scheduled_on)) m.set(a.scheduled_on, []); m.get(a.scheduled_on).push(a); }); return [...m.entries()]; };
const wMin = w => estMin(w.exercises || []);
// Clients see the short name when the coach gave one; the coach always sees the full name.
const wName = w => (S.me?.role === 'client' && w.client_name) || w.name;
const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : null;
const waLink = (phone, text) => { const d = String(phone || '').replace(/\D/g, ''); return d ? `https://wa.me/${d}?text=${encodeURIComponent(text || '')}` : null; };

// ───────── sound (shared) ─────────
let AUDIO = null;
function getAudio() { try { AUDIO = AUDIO || new (window.AudioContext || window.webkitAudioContext)(); if (AUDIO.state === 'suspended') AUDIO.resume(); } catch (e) { AUDIO = null; } return AUDIO; }
const soundAllowed = () => store.get('timer-sound') !== 'off';
// prize jingle: quick rising chime, then a bright held chord with sparkles on top
function prize() {
  if (!soundAllowed()) return;
  const ac = getAudio(); if (!ac) return;
  try {
    const out = ac.createGain(); out.gain.value = .55; out.connect(ac.destination);
    const note = (freq, at, dur, vol, type = 'triangle') => {
      [[1, 1, type], [2, .22, 'sine'], [3, .08, 'sine']].forEach(([m, amp, ty]) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = ty; o.frequency.value = freq * m;
        g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(vol * amp, at + .012);
        g.gain.exponentialRampToValueAtTime(.0001, at + dur);
        o.connect(g); g.connect(out); o.start(at); o.stop(at + dur + .05);
      });
    };
    const t0 = ac.currentTime + .05, C5 = 523.25, E5 = 659.25, G5 = 783.99, C6 = 1046.5, E6 = 1318.5, G6 = 1568;
    [C5, E5, G5, C6].forEach((f, k) => note(f, t0 + k * .085, .35, .5));          // ta-da-da-DING
    [C5, E5, G5, C6, E6].forEach(f => note(f, t0 + .38, 1.6, .28));                 // held chord
    note(G6, t0 + .38, 1.2, .18, 'sine');
    for (let k = 0; k < 14; k++) {                                                   // sparkles
      const f = [C6, E6, G6, 2093][k % 4] * (k % 3 ? 1 : 2), at = t0 + .45 + k * .07 + Math.random() * .04;
      note(f, at, .25, .07 + Math.random() * .05, 'sine');
    }
  } catch (e) {}
}
// confetti in brand colours on a full-screen canvas
function confetti(cv, ms = 5000) {
  const c = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
  const W = cv.width = innerWidth * dpr, H = cv.height = innerHeight * dpr;
  const cols = ['#C8102E', '#A50D26', '#FBF4F3', '#141414', '#E6CFCC', '#FF5A6E'];
  // half bursts up from the middle, half drifts down from the top
  const P = Array.from({ length: 220 }, (_, k) => k % 2 ? ({
    x: W / 2 + (Math.random() - .5) * W * .3, y: H * .42, vx: (Math.random() - .5) * 22 * dpr, vy: (-Math.random() * 22 - 8) * dpr,
    w: (6 + Math.random() * 8) * dpr, h: (4 + Math.random() * 6) * dpr, r: Math.random() * 6, vr: (Math.random() - .5) * .4,
    col: cols[k % cols.length], round: Math.random() < .3
  }) : ({
    x: Math.random() * W, y: -Math.random() * H * .8, vx: (Math.random() - .5) * 3 * dpr, vy: (1 + Math.random() * 2) * dpr,
    w: (6 + Math.random() * 8) * dpr, h: (4 + Math.random() * 6) * dpr, r: Math.random() * 6, vr: (Math.random() - .5) * .3,
    col: cols[k % cols.length], round: Math.random() < .3
  }));
  const start = performance.now();
  (function frame(now) {
    const el = now - start; c.clearRect(0, 0, W, H);
    c.globalAlpha = el > ms - 800 ? Math.max(0, (ms - el) / 800) : 1;
    P.forEach(p => {
      p.vy += .16 * dpr; p.vx *= .98; p.vy *= .975; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.col;
      if (p.round) { c.beginPath(); c.arc(0, 0, p.h / 1.4, 0, 7); c.fill(); } else c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)) + dpr);
      c.restore();
    });
    if (el < ms && cv.isConnected) requestAnimationFrame(frame); else c.clearRect(0, 0, W, H);
  })(start);
}
function celebrate({ name, sets, total, volume, bests, onDone }) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ov = document.createElement('div');
  ov.className = 'celebrate'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', t('celebrate_title'));
  ov.innerHTML = `<canvas aria-hidden="true"></canvas><div class="cbox">
    <svg class="cbadge" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" class="cb1"/><circle cx="60" cy="60" r="54" class="cb2"/><path d="M36 62l16 16 32-34" class="cb3"/></svg>
    <h2>${esc(t('celebrate_title'))}</h2><p>${esc(t('celebrate_sub', { name }))}</p>
    <div class="cstats"><div><b>${sets}/${total}</b>${t('sets')}</div>${volume ? `<div><b>${volume.toLocaleString(loc())}</b>${t('kg_lifted')}</div>` : ''}<div><b>${bests}</b>${t('new_bests')}</div></div>
    <button type="button" class="btn">${t('done')}</button></div>`;
  document.body.appendChild(ov);
  requestAnimationFrame(() => ov.classList.add('in'));
  if (!calm) confetti($('canvas', ov));
  prize();
  try { navigator.vibrate?.([60, 60, 60, 60, 120]); } catch (e) {}
  const close = () => { ov.classList.remove('in'); setTimeout(() => ov.remove(), 250); onDone?.(); };
  $('button', ov).onclick = close; $('button', ov).focus();
}

// ───────── timer (rest after each set, or timed holds like planks) ─────────
const holdSecs = reps => { const s = String(reps || ''); let m = s.match(/(\d+)\s*(?:s|sec|secs|seconds|ث)\b/i); if (m) return +m[1]; m = s.match(/(\d+)\s*min/i); return m ? +m[1] * 60 : 0; };
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const TIMES = Array.from({ length: 10 }, (_, k) => (k + 1) * 30);   // every 30 s up to 5:00: start a timer by hand, without ticking a set (or type any time)
const ownTime = () => +store.get('timer-custom') || 240;   // the last time someone typed, offered again
const Timer = (() => {
  let el = null, end = 0, total = 1, iv = null, mode = 'rest', ctx = null, hideT = null, last = 0;
  const C = 2 * Math.PI * 52;
  function ensure() {
    if (el) return;
    el = document.createElement('div'); el.className = 'timer'; el.hidden = true; el.setAttribute('role', 'timer');
    document.body.appendChild(el);
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.t === 'skip') return stop();
      if (b.dataset.t === 'snd') { store.set('timer-sound', soundOn() ? 'off' : 'on'); paintSnd(); beep(.12, 880, .45); return; }
      end = Math.max(Date.now(), end) + +b.dataset.t * 1000;
      total = Math.max(total, Math.ceil((end - Date.now()) / 1000)); clearTimeout(hideT);
      if (!iv) iv = setInterval(tick, 250);
      tick();
    });
  }
  function audio() { ctx = getAudio(); }
  const soundOn = () => store.get('timer-sound') !== 'off';
  // a clean beep, like a race start: d seconds at f Hz
  function beep(d, f, vol = .5) {
    if (!soundOn()) return;
    try {
      audio(); if (!ctx) return;
      const at = ctx.currentTime;
      [[1, 1], [3, .25]].forEach(([mult, amp]) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = f * mult;
        g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol * amp, at + .004);
        g.gain.setValueAtTime(vol * amp, at + d - .012); g.gain.linearRampToValueAtTime(0, at + d);
        o.connect(g); g.connect(ctx.destination); o.start(at); o.stop(at + d + .02);
      });
    } catch (e) {}
  }
  function buzz(p) { try { navigator.vibrate?.(p); } catch (e) {} }
  function ring() { beep(.75, 1320, .6); buzz([300, 150, 300]); }
  function start(sec, label, next, m) {
    if (!sec) return;
    track(m === 'timer' ? 'free-timer' : m + '-timer');
    ensure(); audio(); clearInterval(iv); clearTimeout(hideT);
    mode = m; total = sec; end = Date.now() + sec * 1000;
    el.innerHTML = `<div class="tsheet t-${m}"><button type="button" data-t="skip" class="tclose" aria-label="${t('close')}">✕</button><div class="tdial"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="tbg"/><circle cx="60" cy="60" r="52" class="tfg" stroke-dasharray="${C}" transform="rotate(-90 60 60)"/></svg><span class="tnum"></span></div>
      <div class="tinfo"><b class="tl">${esc(label)}</b><small>${esc(next || '')}</small>
      <div class="tbtns"><button type="button" data-t="snd" class="tsnd"></button><button type="button" data-t="-15">−15</button><button type="button" data-t="15">+15</button><button type="button" data-t="skip" class="tskip">${t(m === 'rest' ? 'skip' : 'stop')}</button></div></div></div>`;
    slideIn(el, el.hidden, '-50% 60%', '-50% 0'); el.hidden = false; el.classList.remove('over'); last = sec; paintSnd();
    buzz(80);
    iv = setInterval(tick, 250); tick();
  }
  function paintSnd() { const b = $('.tsnd', el); if (!b) return; b.innerHTML = icon(soundOn() ? 'bell' : 'bellOff'); b.setAttribute('aria-label', t(soundOn() ? 'sound_off' : 'sound_on')); b.classList.toggle('off', !soundOn()); }
  function tick() {
    const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    $('.tnum', el).textContent = mmss(left);
    $('.tfg', el).style.strokeDashoffset = C * (1 - left / total);
    if (left > 0 && left <= 3 && left < last) beep(.12, 880, .45);
    last = left;
    if (left > 0) return;
    clearInterval(iv); iv = null; ring();
    el.classList.add('over');
    $('.tl', el).textContent = t(mode + '_over');
    hideT = setTimeout(stop, 4000);
  }
  function stop() { clearInterval(iv); iv = null; clearTimeout(hideT); if (el) slideOut(el, '-50% 60%', '-50% 0'); }
  return { rest: (s, next) => start(s, t('rest'), next, 'rest'), hold: (s, label) => start(s, label, t('hold_go'), 'hold'), free: s => start(s, t('timer'), '', 'timer'), stop };
})();

// keep the phone screen on during a workout so the timer bell can ring
const Wake = {
  lock: null,
  async on() { try { if ('wakeLock' in navigator && !this.lock) { this.lock = await navigator.wakeLock.request('screen'); this.lock.addEventListener?.('release', () => { this.lock = null; }); } } catch (e) {} },
  off() { try { this.lock?.release(); } catch (e) {} this.lock = null; }
};
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.route === 'do') Wake.on(); });

// ───────── routing ─────────
const routes = { body: vBody, consults: vConsults, card: vCard, plan: vPlan, today: vToday, do: vDo, progress: vProgress, profile: vProfile, clients: vClients, client: vClient, invite: vInvite, workouts: vWorkouts, lib: vLib, edit: vEdit, assign: vAssign };
const TAB_OF = { today: 'today', do: 'today', progress: 'progress', profile: 'profile', clients: 'clients', client: 'clients', card: 'clients', consults: 'clients', plan: 'clients', invite: 'clients', workouts: 'workouts', lib: 'workouts', edit: 'workouts', assign: 'workouts' };
const CLIENT_ONLY = ['today', 'do', 'progress'], COACH_ONLY = ['clients', 'client', 'card', 'consults', 'plan', 'invite', 'workouts', 'lib', 'edit', 'assign'];
const TABS = { client: [['today', 'tToday'], ['progress', 'tProgress'], ['profile', 'me']], coach: [['clients', 'tClients'], ['workouts', 'tWorkouts'], ['profile', 'me']] };

async function route() {
  if (!S.me) return;
  const [path, qs] = location.hash.replace(/^#\/?/, '').split('?');
  const [name, arg] = path.split('/');
  const q = new URLSearchParams(qs || '');
  const coach = S.me.role === 'coach', home = coach ? 'clients' : 'today';
  let r = routes[name] ? name : home;
  if ((coach && CLIENT_ONLY.includes(r)) || (!coach && COACH_ONLY.includes(r))) r = home;
  if (r !== name) history.replaceState(null, '', `#/${r}`);
  Timer.stop(); Wake.off();
  S.route = r;
  const tok = ++S.tok;
  const slow = setTimeout(() => { const m = $('.main'); if (m && tok === S.tok) m.insertAdjacentHTML('afterbegin', `<div class="loading" role="status">${t('loading')}</div>`); }, 250);
  try {
    const v = await routes[r](arg ? decodeURIComponent(arg) : undefined, q);
    if (tok !== S.tok || !v) return;
    render(v, TAB_OF[r] || (coach ? 'clients' : 'progress'));
    trackScreen(r);
  } catch (e) {
    console.error(e);
    if (tok === S.tok) render({ body: `<div class="empty"><h2>${t('error_title')}</h2><p>${esc(niceErr(e))}</p><button class="btn" type="button" id="retry">${t('retry')}</button></div>`, after: el => { $('#retry', el).onclick = route; } }, TAB_OF[r] || (coach ? 'clients' : 'progress'));
  } finally { clearTimeout(slow); }
}
// Smooth screen changes: opening a detail screen slides in from the side, going back slides
// the other way, switching tabs cross-fades. Updates within the same screen don't animate.
const DETAIL = ['do', 'body', 'client', 'card', 'consults', 'plan', 'invite', 'lib', 'edit', 'assign'];
let lastScreen = null;
function render(v, tab) {
  const tabs = v.tabs === false ? '' : `<nav class="tb">${TABS[S.me.role].map(([r, ic]) => `<a href="#/${r}" class="${r === tab ? 'on' : ''}">${r === 'profile' && S.me.avatar_url ? `<img class="tbav" src="${esc(S.me.avatar_url)}" alt="" onerror="this.replaceWith(document.createRange().createContextualFragment(window.__meIcon))">` : icon(ic)}<span>${t('tab_' + r)}</span></a>`).join('')}</nav>`;
  const app = $('#app'), now = S.route, same = now === lastScreen || v.keepScroll;
  const tabIx = r => (TABS[S.me.role] || []).findIndex(([x]) => x === r);
  const dir = same ? 'none' : DETAIL.includes(now) && !DETAIL.includes(lastScreen) ? 'fwd' : DETAIL.includes(lastScreen) && !DETAIL.includes(now) ? 'back'
    : tabIx(now) >= 0 && tabIx(lastScreen) >= 0 ? (tabIx(now) > tabIx(lastScreen) ? 'tabfwd' : 'tabback') : 'fade';   // bottom tabs slide toward the side you tapped
  S.prevRoute = lastScreen; lastScreen = now;
  const paint = () => {
    app.className = v.tabs === false ? 'notabs' : '';
    app.innerHTML = `<main class="main"><div class="brandbar"><span class="brand-wm" aria-label="BBR">BBR</span>${S.me.role === 'coach' ? `<a class="bell" href="#/consults" aria-label="${esc(t('notifications'))}">${icon('bell')}<b class="bell-n" hidden></b></a>` : ''}</div>${api.demo ? `<div class="demo">${t('demo_banner')}</div>` : ''}${v.body}</main>${tabs}`;
    if (!v.keepScroll) window.scrollTo(0, 0);
    setupWeekStrips(app);
    if (S.me.role === 'coach') updateBell(app);
    v.after?.(app);
  };
  if (dir === 'none' || REDUCE) {
    paint();
    // filters on the same screen (exercise chips, library categories): the part that changed eases in
    if (!REDUCE && now === S.prevRoute) app.querySelectorAll('[data-soft]').forEach(e => e.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' }));
    return;
  }
  document.documentElement.dataset.nav = dir;
  if (document.startViewTransition) { const vt = document.startViewTransition(paint); vt.ready?.catch(() => {}); vt.finished?.catch(() => {}); vt.updateCallbackDone?.catch(() => {}); return; }
  paint();
  const m = $('.main', app); if (m) { m.classList.add('enter-' + dir); setTimeout(() => m.classList.remove('enter-' + dir), 400); }
}

// ───────── login ─────────
function vLogin(msg) {
  S.me = null;
  const app = $('#app'); app.className = 'notabs';
  const langBtn = !ARABIC ? '' : `<button type="button" class="lang" id="lang">${S.lang === 'ar' ? 'English' : 'العربية'}</button>`;
  const logo = `<img class="logo" src="icons/icon.svg?v=bbr2" alt="" aria-hidden="true">`;
  const body = api.demo
    ? `<p class="sub">${t('demo_login')}</p>
       <button class="btn" type="button" data-demo="client">${t('try_client')}</button>
       <button class="btn ghost" type="button" data-demo="coach">${t('try_coach')}</button>`
    : `<form id="f1"><label class="lbl" for="email">${t('email')}</label>
        <input class="fld" id="email" type="email" autocomplete="email" inputmode="email" required placeholder="name@example.com">
        <button class="btn" type="submit">${t('send_code')}</button></form>
       <form id="f2" hidden><p class="sub" id="sent"></p><label class="lbl" for="code">${t('code')}</label>
        <input class="fld code" id="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]*" maxlength="10" required>
        <button class="btn" type="submit">${t('log_in')}</button>
        <button class="link" type="button" id="other">${t('other_email')}</button></form>`;
  const saved = (api.accounts?.() || []);
  const savedHtml = saved.length ? `<div class="lbl">${t('saved_accounts')}</div>${saved.map(a => `<button type="button" class="btn ghost" data-cont="${esc(a.id)}">${esc(t('continue_as', { name: a.name }))}</button>`).join('')}<div class="or">${t('or_new_login')}</div>` : '';
  trackScreen('login');
  app.innerHTML = `<main class="main login">${langBtn}${logo}<h1 class="vh">${t('app_name')}</h1><p class="sub">${api.demo ? '' : t('login_sub')}</p>${msg ? `<p class="err">${esc(msg)}</p>` : ''}${savedHtml}${body}</main>`;
  if (ARABIC) $('#lang').onclick = () => { S.lang = S.lang === 'ar' ? 'en' : 'ar'; store.set('lang', S.lang); applyLang(); vLogin(msg); };
  $$('[data-demo]').forEach(b => b.onclick = () => busy(b, async () => { await api.demoLogin(b.dataset.demo); await loadMe(); }));
  $$('[data-cont]').forEach(b => b.onclick = () => busy(b, () => switchTo(saved.find(a => a.id === b.dataset.cont))));
  if (api.demo) return;
  let email = '';
  $('#f1').onsubmit = e => { e.preventDefault(); const b = $('#f1 button'); busy(b, async () => {
    email = $('#email').value.trim().toLowerCase();
    await api.sendCode(email); track('login-code-sent');
    $('#f1').hidden = true; $('#f2').hidden = false; stepIn($('#f2')); $('#sent').textContent = t('code_sent', { email }); $('#code').focus();
  }); };
  $('#f2').onsubmit = e => { e.preventDefault(); const b = $('#f2 button[type=submit]'); busy(b, async () => { await api.verifyCode(email, $('#code').value.trim()); track('login'); await loadMe(); }); };
  $('#other').onclick = () => { $('#f2').hidden = true; $('#f1').hidden = false; stepIn($('#f1')); };
}
async function loadMe() {
  const me = await api.me();
  if (!me || !me.active) { forgetMe(); await api.signOut(); return vLogin(t(me ? 'err_removed' : 'err_not_invited')); }
  const changed = !S.me || S.me.role !== me.role || S.me.id !== me.id;
  S.me = me; rememberMe(me);
  try { await api.saveAccount?.(me); } catch (e) {}
  if (changed) route();
}
// Speed: remember who is logged in on this phone, so the app can open straight to their screen
// and check the profile in the background instead of waiting for it.
const ME_KEY = 'bbr_me';
function rememberMe(me) { try { if (!api.demo) store.set(ME_KEY, JSON.stringify(me)); } catch (e) {} }
function forgetMe() { try { localStorage.removeItem(ME_KEY); } catch (e) {} }
function savedMe(uid) { try { const m = JSON.parse(store.get(ME_KEY) || 'null'); return m && m.id === uid && m.active ? m : null; } catch (e) { return null; } }

// ───────── CLIENT: today ─────────
async function vToday(_, q) {
  const t0 = today(), ws = weekStart(t0), sel = q.get('d') || ymd(t0);
  const list = await api.myAssignments(ymd(addDays(ws, -28)), ymd(addDays(t0, 63)));
  const marks = {};
  list.forEach(a => { marks[a.scheduled_on] = a.completed_at ? 'dn' : (marks[a.scheduled_on] || 'has'); });
  const items = list.filter(a => a.scheduled_on === sel);
  const h = new Date().getHours(), first = (S.me.full_name || '').split(' ')[0];
  const greet = t(h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening', { name: first });
  const card = (a, i) => {
    const ex = a.workout.exercises, past = a.scheduled_on < ymd(t0);
    return `<div class="csec">${i ? '' : `<small>${esc(relDay(a.scheduled_on))} · ${t('from_coach')}</small>`}
      <h3>${esc(wName(a.workout))}</h3>
      <p>${t('n_exercises', { n: ex.length })} · ${t('about_min', { n: wMin(a.workout) })}</p>
      ${a.workout.notes ? `<p class="cnote">${esc(a.workout.notes)}</p>` : ''}
      ${a.completed_at ? `<a class="btn ghost" href="#/do/${a.id}">${t('done_view')}</a>`
        : `${past ? `<p class="miss">${t('missed_can_do')}</p>` : ''}<a class="btn" href="#/do/${a.id}">${t('start')}</a>`}</div>`;
  };
  // every workout of the day, each in its own box with its exercises
  const nEx = items.reduce((n, a) => n + a.workout.exercises.length, 0);
  const exList = items.length ? `<details class="exd" ${store.get('show-ex') === '1' ? 'open' : ''}><summary><span>${t(items.length > 1 ? 'in_these_workouts' : 'in_this_workout')}</span><small>${t('n_exercises', { n: nEx })}</small></summary>${items.map(a => `<div class="dbox exbox">${items.length > 1 ? `<div class="dh">${esc(wName(a.workout))}</div>` : ''}${a.workout.exercises.map((e, i) => `<div class="drow ex"><div class="n">${i + 1}</div><span>${esc(e.name)}</span><em>${esc(e.sets)} × ${esc(e.reps)}</em></div>`).join('')}</div>`).join('')}</details>` : '';
  const next = byDay(list.filter(a => a.scheduled_on > sel && !a.completed_at)).slice(0, 3);
  const body = `<p class="hi">${esc(fmt(t0, { weekday: 'long', day: 'numeric', month: 'short' }))}</p>
    <h1 class="h">${esc(greet)}</h1>
    ${weekStrip(sel, marks, s => `#/today?d=${s}`)}
    <div data-soft>${items.length ? `<div class="card">${items.map(card).join('')}</div>` : `<div class="rest"><b>${t('rest_day')}</b><p>${t('rest_day_sub')}</p></div>`}
    ${exList}
    ${next.length ? `<div class="lbl">${t('coming_up')}</div>${next.map(([d, as]) => `<div class="dbox"><div class="dh">${esc(relDay(d))}</div>${as.map(a => `<div class="drow"><span>${esc(wName(a.workout))}</span></div>`).join('')}</div>`).join('')}` : ''}</div>`;
  return { body, after: el => { const d = $('.exd', el); if (d) d.addEventListener('toggle', () => store.set('show-ex', d.open ? '1' : '0')); } };
}

// ───────── CLIENT: do a workout ─────────
// "Previous": for each set number, what was ticked the last time this exercise was done on another day.
// A set skipped that day falls back to the workout before it. A completed workout only looks at days before its own.
const exKey = s => String(s || '').trim().replace(/\s+/g, ' ').toLowerCase();
function prevSets(all, e, a) {
  const out = {}, day = l => l.scheduled_on || '';
  all.filter(l => l.done && l.assignment_id !== a.id && exKey(l.exercise_name) === exKey(e.name) && (a.completed_at ? day(l) < a.scheduled_on : day(l) !== a.scheduled_on))
    .sort((x, y) => day(y).localeCompare(day(x)) || (y.workout_exercise_id === e.id) - (x.workout_exercise_id === e.id) || String(y.updated_at).localeCompare(String(x.updated_at)))
    .forEach(l => { out[l.set_no] ||= l; });
  return out;
}
async function vDo(id, q) {
  const [a, logs, all, notes] = await Promise.all([api.assignment(id), api.logsFor(id), api.myLogs(), api.exNotesFor(id)]);
  if (!a) throw new Error(t('not_found'));
  const ex = a.workout.exercises;
  const L = {}; logs.forEach(l => { L[`${l.workout_exercise_id}:${l.set_no}`] = l; });
  const last = {}; ex.forEach(e => { last[e.id] = prevSets(all, e, a); });   // the "Previous" column
  // the client's own note on each exercise: saved shortly after typing stops, and always before finishing
  const N = {}, sent = {}, noteTimer = {}, noteBusy = {};
  (notes || []).forEach(n => { if (n.workout_exercise_id) N[n.workout_exercise_id] = sent[n.workout_exercise_id] = n.note; });
  const noteState = (exId, k) => { const s = $(`.mynote[data-ex="${exId}"] small`); if (s) { s.textContent = k ? t(k) : ''; s.classList.toggle('bad', k === 'note_not_saved'); } };
  const saveNote = e => {
    clearTimeout(noteTimer[e.id]);
    // one save at a time per exercise, so an older text can never land after a newer one
    return (noteBusy[e.id] = (noteBusy[e.id] || Promise.resolve()).catch(() => {}).then(async () => {
      const text = (N[e.id] || '').trim();
      if (text === (sent[e.id] || '')) return;
      noteState(e.id, 'saving');
      try { await api.saveExNote({ assignment_id: id, workout_exercise_id: e.id, exercise_name: e.name, note: text }); sent[e.id] = text; noteState(e.id, 'saved'); }
      catch (err) { noteState(e.id, 'note_not_saved'); throw err; }
    }));
  };
  const unsaved = e => (N[e.id] || '').trim() !== (sent[e.id] || '');
  // sets the client added after the coach's: they count like any other set, and are kept once ticked
  const saving = {}, extra = {}; logs.forEach(l => { const e = ex.find(x => x.id === l.workout_exercise_id); if (e && l.set_no > e.sets) extra[e.id] = Math.max(extra[e.id] || 0, l.set_no - e.sets); });
  const nSets = e => e.sets + (extra[e.id] || 0);
  const total = () => ex.reduce((s, e) => s + nSets(e), 0);
  const doneCount = () => ex.reduce((s, e) => s + setsDone(e), 0);

  // which exercises the person opened or closed by hand in this workout (true = closed)
  let kept = {}; try { const s = JSON.parse(store.get('ex-kept')); if (s?.a === id) kept = s.m; } catch (e) {}
  // the thin line at the top fills as sets are ticked
  const setsDone = x => Array.from({ length: nSets(x) }, (_, s) => L[`${x.id}:${s + 1}`]?.done).filter(Boolean).length;
  const shortName = n => n.replace(/^[A-Z][A-Z &/]+\s*[-–:]\s*/, '');   // "PULL - Face Pull" → "Face Pull"
  const full = x => nSets(x) > 0 && setsDone(x) >= nSets(x);
  const linePart = () => total() ? doneCount() / total() * 100 : 0;
  const paintLine = m => { const b = $('.dline', m); if (b) { b.firstElementChild.style.width = `${linePart()}%`; b.setAttribute('aria-valuenow', Math.round(linePart())); } };

  // Actual reps starts empty. Ticking a set without typing them means "as set", so the coach's number goes in;
  // a range ("8-12"), "12+" or an added set has no single number and stays empty
  const repsAsSet = (e, n) => n > e.sets ? '' : (/^\s*(\d+)[^\d+]*$/.exec(e.reps) || [])[1] || '';
  // one line of the table. from: what the set above says, the starting point for a set the client just added
  function setRow(e, n, from) {
      const mine = n > e.sets, l = L[`${e.id}:${n}`], p = last[e.id][n];
      const w = l?.weight ?? p?.weight ?? from?.weight ?? '', r = l?.reps ?? '', rp = l?.rpe ?? '';
      const lastTxt = p ? `${p.weight != null ? `${+p.weight} × ` : ''}${p.reps ?? '–'}` : '–';
      return `<tr class="${l?.done ? 'dn' : ''}" data-n="${n}"><td><b>${n}</b></td><td class="last">${esc(lastTxt)}${p?.rpe != null ? ` <small class="more">RPE ${+p.rpe}</small>` : ''}</td>
        <td><input class="kg" inputmode="decimal" placeholder="–" value="${esc(w)}" aria-label="${t('set')} ${n} ${t('kg')}"></td>
        <td class="goal">${mine ? '–' : esc(e.reps || '–')}</td>
        <td><input class="rp" inputmode="numeric" placeholder="–" value="${esc(r)}" aria-label="${t('set')} ${n} ${t('actual_reps')}"></td>
        <td><select class="rpe" aria-label="${t('set')} ${n} RPE"><option value="">–</option>${RPES.map(v => `<option value="${v}" ${+rp === v ? 'selected' : ''}>${v}</option>`).join('')}</select></td>
        <td><button type="button" class="ck ${l?.done ? 'on' : ''}" aria-pressed="${!!l?.done}" aria-label="${t('mark_done', { n })}"><svg viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="21" r="20"/><path d="M14.3 21.8l4.5 4.5 9.1-9.8"/></svg></button></td></tr>`;
  }
  function exercise(e, k) {
    const yt = ytId(e.video_url), url = safeUrl(e.video_url);
    const rows = Array.from({ length: nSets(e) }, (_, j) => setRow(e, j + 1)).join('');
    // "Previous" shows weight × reps; its day and RPE appear when it's tapped. "PULL - Face Pull" shows PULL small and Face Pull as the name
    const prevDay = Object.values(last[e.id]).map(p => p.scheduled_on).filter(Boolean).sort().pop(), name = shortName(e.name), kind = e.name.slice(0, e.name.length - name.length).replace(/[\s\-–:]+$/, '');
    const min = kept[e.id] ?? full(e);
    return `<section class="wex wcardx ${min ? 'min' : ''}" data-k="${k}">
      <button type="button" class="wsum ${full(e) ? '' : 'part'}" aria-expanded="false"><i aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg><u>${k + 1}</u></i><span><b>${esc(name)}</b><small>${esc(sumText(e))}</small></span><em aria-hidden="true">${icon('fwd')}</em></button>
      <div class="wbody"><div class="whead"><h2><button type="button" class="wclose" aria-expanded="true">${esc(name)}</button></h2><button type="button" class="wico tbtn" aria-expanded="false" aria-controls="tm${k}" aria-label="${t('timer')}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.5M9.5 2.5h5"/></svg></button>${notes ? `<button type="button" class="wico nbtn ${N[e.id] ? 'has' : ''}" aria-controls="nt${k}" aria-expanded="false" aria-label="${t('my_note')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4.5L16.5 4 20 7.5 8.5 19z"/></svg></button>` : ''}<button type="button" class="wclose warr" tabindex="-1" aria-hidden="true">${icon('fwd')}</button></div>
      <p class="wmeta">${kind ? `<b>${esc(kind)}</b> · ` : ''}${t('rest_s', { rest: e.rest_sec })}${e.target_rpe ? ` · <b class="aim">${t('aim_rpe', { n: +e.target_rpe })}</b>` : ''}</p>
      ${url ? `<a class="vid" href="${esc(url)}" target="_blank" rel="noopener" ${yt ? `style="background-image:url('https://i.ytimg.com/vi/${yt}/hqdefault.jpg')"` : ''}><span class="play"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg></span><span class="vt">${t('watch_how')}</span></a>` : ''}
      ${e.note ? `<p class="cnote2"><b>${t('coach_note')}:</b> ${esc(e.note)}</p>` : ''}
      <table class="sets"><thead><tr><th>${t('set')}</th><th>${t('last_time')}${prevDay ? `<small class="more">${esc(fmt(prevDay, { day: 'numeric', month: 'short' }))}</small>` : ''}</th><th>${t('kg')}</th><th>${t('set_reps')}</th><th>${t('actual_reps')}</th><th><button type="button" class="rpeq" aria-expanded="false" aria-label="${t('rpe_what')}">RPE</button></th><th></th></tr></thead><tbody>${rows}</tbody></table>
      <div class="xsets"><button type="button" class="link addset" ${nSets(e) >= 20 ? 'hidden' : ''}>${t('add_set')}</button><button type="button" class="link rmset" ${extra[e.id] ? '' : 'hidden'}>${t('remove_set')}</button></div>
      <p class="rpetxt" hidden>${t('rpe_help')}</p>
      ${holdSecs(e.reps) ? `<button type="button" class="chip hold">▶\uFE0E ${t('hold_timer', { t: mmss(holdSecs(e.reps)) })}</button>` : ''}
      <div id="tm${k}" class="tbox" hidden><div class="tstart" role="group" aria-label="${t('timer')}">${TIMES.map(s => `<button type="button" class="chip" data-time="${s}">${mmss(s)}</button>`).join('')}<button type="button" class="chip tcustom" aria-expanded="false" aria-controls="town${k}">${t('timer_custom')}</button></div>
        <form class="town" id="town${k}" hidden><label><input name="m" inputmode="numeric" maxlength="2" value="${Math.floor(ownTime() / 60)}" aria-label="${t('timer_min')}">${t('timer_min')}</label><label><input name="s" inputmode="numeric" maxlength="2" value="${ownTime() % 60}" aria-label="${t('timer_sec')}">${t('timer_sec')}</label><button class="btn">${t('timer_start')}</button></form></div>
      ${notes ? `<div class="mynote" id="nt${k}" data-ex="${e.id}" hidden><label for="xn${k}">${t('my_note')}</label><small role="status" class="${unsaved(e) ? 'bad' : ''}">${unsaved(e) ? t('note_not_saved') : ''}</small>
        <textarea class="fld" id="xn${k}" rows="1" maxlength="500" placeholder="${t('my_note_ph')}">${esc(N[e.id] || '')}</textarea></div>` : ''}</div>
    </section>`;
  }
  // a closed exercise in one line: "42.5 × 12, 42.5 × 11", or "1 of 3 sets" while it isn't finished
  const sumText = e => !full(e) ? t('sets_of', { d: setsDone(e), n: nSets(e) }) : Array.from({ length: nSets(e) }, (_, j) => L[`${e.id}:${j + 1}`]).filter(l => l?.done).map(l => `${l.weight != null ? `${+l.weight} × ` : ''}${l.reps ?? '–'}`).join(', ');
  // every exercise below the last on one page, then Finish; the name and the line stay at the top
  function view() {
    return `<div class="dohead"><div class="top"><a href="#/today">${icon('back')} ${esc(wName(a.workout))}</a></div><div class="dline" role="progressbar" aria-label="${t('sets')}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(linePart())}"><i style="width:${linePart()}%"></i></div></div>
      ${ex.map(exercise).join('')}
      <section class="wex wcardx finish" data-k="${ex.length}">
      ${a.completed_at ? `<p class="ok">${t('completed_on', { d: relDay(ymd(dayOf(a.completed_at))) })}</p>` : ''}
      <button type="button" class="btn" id="fin">${t(a.completed_at ? 'edit_rating' : 'finish_workout')}</button></section>`;
  }
  // the screen after Finish: rate the workout out of 10 and leave a comment, both optional
  function rateView() {
    return `<div class="rtop"><button type="button" class="link" id="rback">${icon('back')} ${esc(wName(a.workout))}</button></div>
      <div class="rate"><h1 class="h">${t('rate_title')}</h1>
      <p class="rnum" aria-hidden="true"><b>${a.rating ?? '–'}</b>/10</p>
      <div class="rscale" role="radiogroup" aria-label="${t('rate_title')}">${Array.from({ length: 10 }, (_, k) => `<label><input type="radio" name="rate" value="${k + 1}" ${a.rating === k + 1 ? 'checked' : ''}><span>${k + 1}</span></label>`).join('')}</div>
      <p class="rends"><span>${t('rate_low')}</span><span>${t('rate_high')}</span></p>
      <label class="lbl" for="note">${t('comment')}</label>
      <textarea class="fld" id="note" rows="4" maxlength="1000" placeholder="${t('note_ph')}">${esc(a.client_note || '')}</textarea>
      <button type="button" class="btn" id="rsave">${t('save')}</button>
      ${a.rating || a.client_note ? '' : `<button type="button" class="link rskip" id="rskip">${t('rate_skip')}</button>`}</div>`;
  }
  function showRate(m, done) {
    m.innerHTML = rateView(); window.scrollTo(0, 0); stepIn($('.rate', m));
    const picked = () => +$('input[name=rate]:checked', m)?.value || null;
    const paintScale = () => { const v = picked() || 0; $$('.rscale label', m).forEach((x, k) => x.classList.toggle('on', k < v)); $('.rnum b', m).textContent = v || '–'; };
    $$('.rscale input', m).forEach(x => x.onchange = paintScale); paintScale();
    $('#rback', m).onclick = () => route();
    $('#rsave', m).onclick = ev => busy(ev.currentTarget, async () => { const kept = await api.complete(id, $('#note', m).value, picked()); done(); if (kept === false) toast(t('rating_not_saved')); });
    if ($('#rskip', m)) $('#rskip', m).onclick = done;
  }
  const headH = m => $('.dohead', m).getBoundingClientRect().height;
  // one set stands out: the next one to do, in the exercise being worked on (the rest of the page stays quiet)
  let act = 0;
  function mark(m, k = act) {
    const open = j => ex[j] && !full(ex[j]);
    act = open(k) ? k : [...ex.keys()].find(j => j > k && open(j)) ?? ex.findIndex(x => !full(x));
    $$('.act,.now', m).forEach(x => x.classList.remove('act', 'now'));
    const box = act < 0 ? null : $(`.wex[data-k="${act}"]`, m); if (!box) return;
    box.classList.add('act'); $$('tr[data-n]', box).find(tr => !L[`${ex[act].id}:${tr.dataset.n}`]?.done)?.classList.add('now');
  }
  // opened or closed by hand: it stays that way, also after leaving the page
  function byHand(box, e) {
    const on = !box.classList.contains('min'); fold(box, on);
    kept[e.id] = on; store.set('ex-kept', JSON.stringify({ a: id, m: kept }));
    $(on ? '.wsum' : 'h2 .wclose', box).focus({ preventScroll: true });
  }
  // finished exercises shrink to one line, without moving what the person is looking at
  function fold(box, on, keep) {
    if (!box || box.classList.contains('finish') || box.classList.contains('min') === on) return;
    const k = +box.dataset.k, above = keep && box.compareDocumentPosition(keep) & Node.DOCUMENT_POSITION_FOLLOWING;
    if (on) { $('.wsum small', box).textContent = sumText(ex[k]); $('.wsum', box).classList.toggle('part', !full(ex[k])); }
    // the full card and the one-line card fade into each other while the height changes
    box.classList.add('mv');
    grow(box, () => box.classList.toggle('min', on), { scrollAlong: above, done: () => box.classList.remove('mv') });
  }
  function bind(m) {
    ex.forEach((e, k) => bindExercise(m, $(`.wex[data-k="${k}"]`, m), e, k));
    bindFinish(m);
  }
  function bindExercise(m, box, e, k) {
    let shrink = 0;
    $$('.wsum,.wclose', box).forEach(b => b.onclick = () => byHand(box, e));
    // touching the card again (to add an RPE, say) keeps it open until the next exercise is started
    ['pointerdown', 'focusin', 'input'].forEach(ev => box.addEventListener(ev, () => clearTimeout(shrink)));
    const toggle = (btn, el) => { const on = !isOpen(el); reveal(el, on); btn.setAttribute('aria-expanded', on); return on; };
    const tb = $('.tbtn', box), nb = $('.nbtn', box), rq = $('.rpeq', box);
    rq.onclick = () => toggle(rq, $('.rpetxt', box));
    $$('.last,th:nth-child(2)', box).forEach(x => x.onclick = () => grow(box, () => $('.sets', box).classList.toggle('full')));
    box.addEventListener('focusin', ev => { if (ev.target.closest('.sets tbody')) mark(m, k); });
    tb.onclick = () => toggle(tb, $('.tbox', box));
    if (nb) nb.onclick = () => { const n = $('.mynote', box); if (toggle(nb, n)) $('textarea', n).focus({ preventScroll: true }); };
    $$('[data-time]', box).forEach(b => b.onclick = () => Timer.free(+b.dataset.time));
    const own = $('.town', box), ownBtn = $('.tcustom', box);
    ownBtn.onclick = () => ownBtn.classList.toggle('on', toggle(ownBtn, own));
    $$('input', own).forEach(x => x.onfocus = () => x.select());
    own.onsubmit = ev => {
      ev.preventDefault();
      const sec = (parseInt(own.elements.m.value) || 0) * 60 + (parseInt(own.elements.s.value) || 0);
      if (sec < 1) return own.elements.m.focus();
      store.set('timer-custom', String(sec)); document.activeElement?.blur(); Timer.free(sec);
    };
    const xn = $('.mynote textarea', box);
    if (xn) {
      const push = () => saveNote(e).catch(() => {});
      xn.oninput = () => { N[e.id] = xn.value; nb.classList.toggle('has', !!xn.value.trim()); noteState(e.id, ''); clearTimeout(noteTimer[e.id]); noteTimer[e.id] = setTimeout(push, 800); };
      xn.onchange = push;
    }
    $('.hold', box)?.addEventListener('click', () => Timer.hold(holdSecs(e.reps), e.name));
    const bindRow = tr => {
      const n = +tr.dataset.n, key = `${e.id}:${n}`, btn = $('.ck', tr);
      const read = () => {
        const w = $('.kg', tr).value.replace(',', '.').trim(), r = $('.rp', tr).value.trim();
        const rp = $('.rpe', tr).value;
        return { weight: w === '' || isNaN(+w) ? null : +w, reps: r === '' || isNaN(parseInt(r)) ? null : parseInt(r), rpe: rp === '' ? null : +rp };
      };
      const persist = async done => {
        const row = { assignment_id: id, workout_exercise_id: e.id, exercise_name: e.name, set_no: n, ...read(), done };
        const prev = L[key]; L[key] = row;
        tr.classList.toggle('dn', done); btn.classList.toggle('on', done); btn.setAttribute('aria-pressed', done);
        paintLine(m);
        try { await (saving[key] = api.saveSet(row)); } catch (err) {
          L[key] = prev; tr.classList.toggle('dn', !!prev?.done); btn.classList.toggle('on', !!prev?.done); paintLine(m); mark(m, k); toast(niceErr(err));
        }
      };
      btn.onclick = () => {
        const d = !L[key]?.done, rp = $('.rp', tr);
        if (d && !rp.value.trim()) rp.value = repsAsSet(e, n);
        persist(d);
        if (!d) return mark(m, k);
        mark(m, k);
        ex.forEach((x, j) => { if (j !== k && full(x) && !(x.id in kept)) fold($(`.wex[data-k="${j}"]`, m), true, box); });
        const allDone = full(e);
        clearTimeout(shrink);
        if (allDone && !(e.id in kept)) shrink = setTimeout(() => {
          if (!box.isConnected || !full(e) || box.classList.contains('min')) return;
          fold(box, true);
          const gone = headH(m) + 10 - box.getBoundingClientRect().top; if (gone > 0) window.scrollBy({ top: -gone, behavior: REDUCE ? 'auto' : 'smooth' });
        }, 1500);
        const nextUp = !allDone ? t('next_set', { n: Array.from({ length: nSets(e) }, (_, s) => s + 1).find(s => !L[`${e.id}:${s}`]?.done), of: nSets(e) })
          : k + 1 < ex.length ? t('next_ex', { name: ex[k + 1].name }) : t('last_set_done');
        if (allDone && k + 1 >= ex.length) return toast(t('last_set_done'));
        Timer.rest(e.rest_sec, nextUp);
      };
      $$('input,select', tr).forEach(inp => inp.onchange = () => { if (L[key]?.done) persist(true); });
    };
    $$('tr[data-n]', box).forEach(bindRow);
    // "Add set" goes under the last set; "Remove set" takes away the last one the client added, never the coach's
    const add = $('.addset', box), rm = $('.rmset', box), body = $('.sets tbody', box);
    const resized = () => { add.hidden = nSets(e) >= 20; rm.hidden = !extra[e.id]; paintLine(m); mark(m, k); };
    add.onclick = () => {
      if (nSets(e) >= 20) return;
      const up = body.lastElementChild;
      extra[e.id] = (extra[e.id] || 0) + 1;
      grow(box, () => { body.insertAdjacentHTML('beforeend', setRow(e, nSets(e), up && { weight: $('.kg', up).value })); bindRow(body.lastElementChild); resized(); });
    };
    let asked = 0;
    const calm = () => { asked = 0; rm.textContent = t('remove_set'); };
    rm.onclick = async () => {
      const n = nSets(e), key = `${e.id}:${n}`, was = L[key];
      if (n <= e.sets) return;
      if (was?.done && asked !== n) { asked = n; rm.textContent = t('tap_again'); setTimeout(() => { if (asked === n) calm(); }, 3000); return; }   // a ticked set asks first
      calm(); rm.disabled = add.disabled = true;
      try {
        await saving[key]?.catch(() => {});
        if (was) await api.removeSet({ assignment_id: id, workout_exercise_id: e.id, set_no: n });
        delete L[key]; extra[e.id]--;
        grow(box, () => { body.lastElementChild.remove(); resized(); });
      } catch (err) { toast(niceErr(err)); } finally { rm.disabled = add.disabled = false; }
    };
  }
  function bindFinish(m) {
    $('#fin', m)?.addEventListener('click', ev => busy(ev.currentTarget, async () => {
      if (notes) await Promise.all(ex.map(saveNote));
      if (a.completed_at) return showRate(m, () => { toast(t('saved')); go('#/today'); });
      // the workout counts as finished from here, even if the rating is never filled in
      await api.complete(id, a.client_note || '', a.rating ?? null);
      Timer.stop();
      const doneSets = Object.values(L).filter(l => l.done);
      const volume = Math.round(doneSets.reduce((s, l) => s + (l.weight || 0) * (l.reps || 0), 0));
      const bests = ex.filter(e => {
        const now = Math.max(-1, ...doneSets.filter(l => l.workout_exercise_id === e.id && l.weight != null).map(l => +l.weight));
        const before = all.filter(l => l.exercise_name === e.name && l.assignment_id !== id && l.done && l.weight != null).map(l => +l.weight);
        return now > 0 && before.length && now > Math.max(...before);
      }).length;
      showRate(m, () => celebrate({ name: (S.me.full_name || '').split(' ')[0], sets: doneCount(), total: total(), volume, bests, onDone: () => go('#/today') }));
    }));
  }
  return { tabs: false, body: view(), after: el => { const m = $('.main', el); bind(m); mark(m, 0); Wake.on(); } };
}

// ───────── CLIENT: progress ─────────
async function vProgress(_, q) {
  const [logs, asg] = await Promise.all([api.myLogs(), api.myAssignments('2000-01-01', ymd(today()))]);
  const done = asg.filter(a => a.completed_at).sort((x, y) => y.scheduled_on.localeCompare(x.scheduled_on));
  const { series, bestIn, bests } = analyse(logs);
  const names = Object.keys(series).filter(n => series[n].length).sort((a, b) => series[b].length - series[a].length);
  const pick = names.includes(q.get('x')) ? q.get('x') : names[0];
  // week streak
  const weeks = new Set(done.map(a => ymd(weekStart(parse(a.scheduled_on)))));
  let w = weekStart(today()), streak = 0;
  if (!weeks.has(ymd(w))) w = addDays(w, -7);
  while (weeks.has(ymd(w))) { streak++; w = addDays(w, -7); }
  const bmList = await api.measurements(S.me.id).catch(() => null), bmLast = bmList && bmList[0] ? bmList[0].taken_on : null;
  const bmLink = `<a class="row bmlink" href="#/body">${icon('me')}<span>${t('body_measurements')}<small>${bmLast ? esc(t('bm_last', { d: fmt(bmLast, { day: 'numeric', month: 'short' }) })) : t('add_measurements')}</small></span>${icon('fwd')}</a>`;
  if (!done.length) return { body: `<h1 class="h">${t('your_progress')}</h1>${bmLink}<div class="empty"><p>${t('no_progress')}</p><a class="btn" href="#/today">${t('tab_today')}</a></div>` };
  const s = pick ? series[pick] : [];
  const gain = s.length > 1 ? s[s.length - 1].w - s[0].w : 0;
  const body = `<p class="hi">${t('since', { d: fmt(done[done.length - 1].scheduled_on, { day: 'numeric', month: 'short' }) })}</p>
    <h1 class="h">${t('your_progress')}</h1>
    ${bmLink}
    <div class="st"><div><b>${done.length}</b>${t('workouts')}</div><div><b>${streak}</b>${t('week_streak')}</div><div><b>${bests}</b>${t('new_bests')}</div></div>
    ${names.length ? `<div class="chips scroll">${names.map(n => `<a class="chip ${n === pick ? 'on' : ''}" href="#/progress?x=${encodeURIComponent(n)}">${esc(n)}</a>`).join('')}</div>
    <div class="chart" data-soft><b>${esc(pick)}</b>${gain ? `<span class="gain">${gain > 0 ? '+' : ''}${+gain.toFixed(1)} ${t('kg')}</span>` : ''}<div id="ch" class="chbox"></div></div>` : ''}
    <div class="lbl">${t('recent_workouts')}</div>
    ${byDay(done.slice(0, 12)).map(([d, as]) => `<div class="dbox"><div class="dh">${esc(relDay(d))}</div>${as.map(a => `<a class="drow" href="#/do/${a.id}"><span>${esc(wName(a.workout))}</span>${a.rating ? `<em>${a.rating}/10</em>` : ''}${bestIn.has(a.id) ? `<em class="best">${t('new_best')}</em>` : ''}</a>`).join('')}</div>`).join('')}`;
  return { body, keepScroll: !!q.get('x'), after: el => { const box = $('#ch', el); if (box && s.length) { const ro = new ResizeObserver(() => drawChart(box, s)); ro.observe(box); } } };
}
// per exercise: heaviest weight per session, in date order; count new personal bests
function analyse(logs) {
  const per = {};
  logs.filter(l => l.done && l.weight != null).forEach(l => {
    const k = l.exercise_name, d = l.scheduled_on || l.updated_at.slice(0, 10);
    per[k] = per[k] || {}; const cur = per[k][l.assignment_id];
    if (!cur || l.weight > cur.w || (l.weight === cur.w && (l.reps || 0) > cur.r)) per[k][l.assignment_id] = { a: l.assignment_id, d, w: +l.weight, r: l.reps || 0 };
  });
  const series = {}, bestIn = new Set(), bestSet = {}; let bests = 0;
  Object.entries(per).forEach(([k, m]) => {
    const arr = Object.values(m).sort((x, y) => x.d.localeCompare(y.d));
    let top = -1;
    arr.forEach((p, idx) => { if (idx > 0 && p.w > top) { bests++; bestIn.add(p.a); bestSet[`${p.a}:${k}`] = true; } top = Math.max(top, p.w); });
    series[k] = arr;
  });
  return { series, bestIn, bests, bestSet };
}
function drawChart(box, s) {
  const W = box.clientWidth, H = 150, L = 40, R = 14, T = 16, B = 26;
  if (!W) return;
  const ws = s.map(p => p.w); let lo = Math.min(...ws), hi = Math.max(...ws);
  if (hi === lo) { lo = Math.max(0, lo - 2); hi = hi + 2; }
  const step = Math.max(1, Math.ceil((hi - lo) / 3)); lo = Math.floor(lo / step) * step; hi = lo + step * 3;
  const x = k => s.length === 1 ? (L + W - R) / 2 : L + k * (W - L - R) / (s.length - 1);
  const y = v => H - B - (v - lo) / (hi - lo) * (H - B - T);
  const path = s.map((p, k) => k ? `H${x(k)}V${y(p.w)}` : `M${x(0)} ${y(p.w)}`).join('');
  const ticks = [0, 1, 2, 3].map(k => lo + k * step);
  const end = s[s.length - 1];
  box.innerHTML = `<svg width="${W}" height="${H}" role="img" aria-label="${esc(t('chart_label'))}">
    ${ticks.map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end" class="ax">${v}</text>`).join('')}
    <path d="${path}V${H - B}H${x(0)}Z" fill="var(--red)" opacity=".12"/>
    <path d="${path}" fill="none" stroke="var(--red)" stroke-width="2.5" stroke-linejoin="round"/>
    <circle cx="${x(s.length - 1)}" cy="${y(end.w)}" r="4.5" fill="var(--red)"/>
    <text x="${L}" y="${H - 6}" class="ax">${esc(fmt(s[0].d, { day: 'numeric', month: 'short' }))}</text>
    <text x="${W - R}" y="${H - 6}" text-anchor="end" class="ax">${esc(fmt(end.d, { day: 'numeric', month: 'short' }))}</text></svg>`;
}

// ───────── profile (both) ─────────
async function vProfile() {
  const me = S.me, coach = me.role === 'coach';
  const delReq = coach ? null : await api.myDeletionRequest().catch(() => null);
  const accs = api.accounts?.() || [];
  const multi = store.get('bbr_multi') === '1';
  const accBlock = coach || multi || accs.length > 1 ? `<div class="lbl">${t('accounts')}</div>
    ${accs.map(a => `<div class="row acc"><span>${esc(a.name)}<small>${t(a.role === 'coach' ? 'role_coach' : 'role_client')} · ${esc(a.email)}</small></span>${a.current ? `<em class="tag ok">${t('acc_current')}</em>` : `<button type="button" class="chip on" data-sw="${esc(a.id)}">${t('acc_switch')}</button>`}</div>`).join('')}
    <button type="button" class="btn ghost" id="addacc">+ ${t('add_account')}</button>
    ${accs.length > 1 ? `<p class="hi">${t('switch_tip')}</p>` : ''}` : '';
  const body = `<h1 class="h">${t('tab_profile')}</h1>
    <div class="prof"><label class="avpick" aria-label="${t('change_photo')}">${avatar(me)}<span class="avcam" aria-hidden="true">${icon('cam')}</span><input type="file" id="avf" accept="image/*" hidden></label><div>${esc(me.full_name)}${me.avatar_url ? `<button type="button" class="link" id="avrm">${t('remove_photo')}</button>` : ''}</div></div>
    <form id="pf"><label class="lbl" for="pn">${t('your_name')}</label><input class="fld" id="pn" value="${esc(me.full_name)}" maxlength="80" required>
    ${coach ? '' : `<label class="lbl" for="pg">${t('your_goal')}</label><input class="fld" id="pg" value="${esc(me.goal || '')}" maxlength="200" placeholder="${t('goal_ph')}">`}
    <button class="btn" type="submit">${t('save')}</button></form>
    ${ARABIC ? `<div class="lbl">${t('language')}</div>
    <div class="seg"><button type="button" data-l="en" class="${S.lang === 'en' ? 'on' : ''}">English</button><button type="button" data-l="ar" class="${S.lang === 'ar' ? 'on' : ''}">العربية</button></div>` : ''}
    ${accBlock}
    <details class="help"><summary>${t('install_title')}</summary><p>${t('install_ios')}</p><p>${t('install_android')}</p></details>
    <a class="link privlink" href="../privacy.html" target="_blank" rel="noopener">${t('privacy_policy')}</a>
    ${api.demo ? `<button type="button" class="btn ghost" id="reset">${t('reset_demo')}</button>` : ''}
    <button type="button" class="btn ghost" id="out">${t('sign_out')}</button>
    ${coach ? '' : delReq ? `<p class="hi reqdel">${esc(t('req_pending', { d: relDay(ymd(new Date(delReq.created_at))) }))}</p>` : `<button type="button" class="link reqdel" id="reqdel">${t('req_delete')}</button>`}`;
  return { body, after: el => {
    $('#pf', el).onsubmit = e => { e.preventDefault(); busy($('#pf button', el), async () => {
      await api.updateMe($('#pn', el).value, coach ? null : $('#pg', el).value);
      S.me = await api.me(); toast(t('saved')); route();
    }); };
    $$('[data-l]', el).forEach(b => b.onclick = () => { S.lang = b.dataset.l; store.set('lang', S.lang); applyLang(); route(); });
    $('#avf', el).onchange = async e => {
      const f = e.target.files && e.target.files[0]; if (!f) return;
      const box = $('.avpick', el); box.classList.add('busy');
      e.target.value = '';
      const blob = await cropPhoto(f); if (!blob) { box.classList.remove('busy'); return; }
      try { await api.setAvatar(blob); S.me = await api.me(); rememberMe(S.me); toast(t('photo_saved')); route(); }
      catch (err) { console.error(err); toast(/bucket|not found|avatar/i.test(String(err && err.message)) ? t('err_photo_setup') : niceErr(err)); box.classList.remove('busy'); }
    };
    $('#avrm', el)?.addEventListener('click', () => busy($('#avrm', el), async () => { await api.setAvatar(null); S.me = await api.me(); rememberMe(S.me); toast(t('photo_removed')); route(); }));
    $$('[data-sw]', el).forEach(b => b.onclick = () => busy(b, () => switchTo(accs.find(a => a.id === b.dataset.sw))));
    $('#addacc', el)?.addEventListener('click', () => busy($('#addacc', el), async () => { await api.addAccount(); store.set('bbr_multi', '1'); forgetMe(); history.replaceState(null, '', '#/'); vLogin(); }));
    // Clients can't delete their own account: the coach creates and deletes accounts. This sends the coach a request (shows in her bell).
    const rq = $('#reqdel', el);
    if (rq) rq.onclick = async () => {
      if (!await askConfirm({ title: t('req_delete_title'), text: t('req_delete_text'), ok: t('req_delete_btn'), danger: true })) return;
      busy(rq, async () => { await api.requestDeletion(); toast(t('req_sent')); route(); });
    };
    $('#out', el).onclick = async () => {
      if (!await askConfirm({ title: t('out_title'), text: t('out_text'), ok: t('sign_out'), danger: true })) return;
      busy($('#out', el), async () => { forgetMe(); await api.signOut(); location.hash = ''; vLogin(); });
    };
    $('#reset', el)?.addEventListener('click', () => busy($('#reset', el), async () => { await api.resetDemo(); toast(t('saved')); route(); }));
  } };
}

// ───────── COACH: clients ─────────
function clientStatus(c, asg) {
  const t0 = ymd(today()), ws = ymd(weekStart(today())), we = ymd(addDays(weekStart(today()), 6));
  const mine = asg.filter(a => a.client_id === c.id);
  const wk = mine.filter(a => a.scheduled_on >= ws && a.scheduled_on <= we);
  const wkDone = wk.filter(a => a.completed_at).length;
  const lastDone = mine.filter(a => a.completed_at).sort((x, y) => y.completed_at.localeCompare(x.completed_at))[0];
  const missed = wk.filter(a => !a.completed_at && a.scheduled_on < t0).pop();
  let txt, warn = false;
  if (wk.length && wkDone === wk.length) txt = t('finished_week');
  else if (missed) { txt = t('missed_day', { d: fmt(missed.scheduled_on, { weekday: 'long' }) }); warn = true; }
  else if (lastDone) {
    const n = dayDiff(dayOf(lastDone.completed_at), today());
    if (n >= 5) { txt = t('no_workouts_days', { n }); warn = true; }
    else txt = `${n === 0 ? t('today') : n === 1 ? t('yesterday') : t('days_ago', { n })} · ${lastDone.workout.name}`;
  } else { txt = mine.length ? t('no_workouts_yet') : t('nothing_assigned'); warn = true; }
  if (!mine.some(a => a.scheduled_on >= t0) && !warn) { txt += ` · ${t('nothing_upcoming')}`; }
  return { wk: wk.length, wkDone, txt, warn, due: wk.filter(a => a.scheduled_on <= t0).length, dueDone: wk.filter(a => a.scheduled_on <= t0 && a.completed_at).length };
}
async function vClients() {
  const ws = weekStart(today());
  const [clients, invites, asg] = await Promise.all([api.clients(), api.invites(), api.assignmentsRange(ymd(addDays(today(), -90)), ymd(addDays(ws, 6)))]);
  const active = clients.filter(c => c.active), gone = clients.filter(c => !c.active);
  const emails = new Set(clients.map(c => c.email));
  const pending = invites.filter(i => !emails.has(i.email));
  const rows = active.map(c => ({ c, s: clientStatus(c, asg) })).sort((a, b) => (b.s.warn - a.s.warn) || a.c.full_name.localeCompare(b.c.full_name));
  const due = rows.reduce((n, r) => n + r.s.due, 0), dd = rows.reduce((n, r) => n + r.s.dueDone, 0);
  const body = `<p class="hi">${t('this_week')}</p><h1 class="h">${t('your_clients')}</h1>
    <div class="st"><div><b>${active.length}</b>${t('active')}</div><div><b>${due ? Math.round(dd / due * 100) + '%' : '–'}</b>${t('workouts_done')}</div><div><b>${rows.filter(r => r.s.warn).length}</b>${t('need_nudge')}</div></div>
    <a class="btn" href="#/invite">+ ${t('invite_client')}</a>
    ${rows.length ? rows.map(({ c, s }) => `<a class="cl" href="#/client/${c.id}">${avatar(c)}<div>${esc(c.full_name)}<small class="${s.warn ? 'w' : ''}">${esc(s.txt)}</small></div>${ring(s.wkDone, s.wk)}</a>`).join('')
      : `<div class="empty"><p>${t('no_clients')}</p></div>`}
    ${pending.length ? `<div class="lbl">${t('waiting_login')}</div>${pending.map(i => `<div class="cl pend"><div class="av ghost">${esc(initials(i.full_name))}</div><div>${esc(i.full_name)}<small>${esc(i.email)}</small></div><button type="button" class="x" data-rm="${esc(i.email)}" aria-label="${t('remove')}">✕</button></div>`).join('')}` : ''}
    ${gone.length ? `<details class="help"><summary>${t('removed_clients', { n: gone.length })}</summary>${gone.map(c => `<a class="cl" href="#/client/${c.id}">${avatar(c)}<div>${esc(c.full_name)}<small>${esc(c.email)}</small></div></a>`).join('')}</details>` : ''}`;
  return { body, after: el => $$('[data-rm]', el).forEach(b => armed(b, async () => { await api.removeInvite(b.dataset.rm); route(); })) };
}

// ───────── COACH: one client ─────────
async function vClient(id) {
  const t0 = today();
  const [c, asg, logs, exNotes] = await Promise.all([api.client(id), api.assignmentsRange(ymd(addDays(t0, -60)), ymd(addDays(t0, 60)), id), api.logsForClient(id), api.exNotesForClient(id)]);
  if (!c) throw new Error(t('not_found'));
  const { bestSet } = analyse(logs);
  // colour by date: done, missed (date passed, not done), today, upcoming
  const stOf = a => a.completed_at ? 'done' : a.scheduled_on < ymd(t0) ? 'missed' : a.scheduled_on === ymd(t0) ? 'today' : 'up';
  const RANK = { missed: 3, today: 2, up: 1, done: 0 };
  const marks = {}; asg.forEach(a => { const st = stOf(a), cur = marks[a.scheduled_on]; if (!cur || RANK[st] > RANK[cur]) marks[a.scheduled_on] = st; });
  const upcoming = asg.filter(a => a.scheduled_on > ymd(t0) && !a.completed_at);
  const recent = asg.filter(a => a.scheduled_on <= ymd(t0) || a.completed_at).sort((x, y) => y.scheduled_on.localeCompare(x.scheduled_on)).slice(0, 10);
  const block = a => {
    const al = logs.filter(l => l.assignment_id === a.id), an = exNotes.filter(n => n.assignment_id === a.id), who = esc((c.full_name || '').split(' ')[0]);
    const lines = a.workout.exercises.map(e => {
      const ls = al.filter(l => (l.workout_exercise_id === e.id || (!l.workout_exercise_id && l.exercise_name === e.name)) && l.done);
      const top = ls.filter(l => l.weight != null).sort((x, y) => y.weight - x.weight || (y.reps || 0) - (x.reps || 0))[0] || ls[0];
      const more = ls.filter(l => l.set_no > e.sets).length;   // sets the client added
      const en = an.find(n => n.workout_exercise_id === e.id || (!n.workout_exercise_id && n.exercise_name === e.name));
      return `<div class="lg"><span>${esc(e.name)}</span><b>${top ? esc(setText(top) + rpeTag(top.rpe)) : '—'}${top && bestSet[`${a.id}:${e.name}`] ? `<span class="pb">${t('best')}</span>` : ''}</b><em>${ls.length - more}/${e.sets}${more ? `<small>${t('n_extra', { n: more })}</small>` : ''}</em>${ls.length ? `<small>${t('set_reps')} ${esc(e.reps || '–')} · ${t('actual_reps')} ${esc([...ls].sort((x, y) => x.set_no - y.set_no).map(l => l.reps ?? '–').join(', '))}</small>` : ''}${en ? `<p><b>${who}:</b> ${esc(en.note)}</p>` : ''}</div>`;
    }).join('');
    const status = a.completed_at ? `<span class="tag st-done">${t('done')}</span>` : a.scheduled_on < ymd(t0) ? `<span class="tag st-missed">${t('missed')}</span>` : al.length ? `<span class="tag st-today">${t('in_progress')}</span>` : `<span class="tag st-today">${t('today')}</span>`;
    const inner = `<div class="blkh"><b>${esc(a.workout.name)}</b>${status}</div>${al.length || an.length || a.completed_at ? lines : ''}
      ${a.rating || a.client_note ? `<div class="note">${a.rating ? `<b class="rtag">${t('workout_rating')}: ${a.rating}/10</b>` : ''}${a.client_note ? `<b>${esc((c.full_name || '').split(' ')[0])}:</b> ${esc(a.client_note)}` : ''}</div>` : ''}`;
    return `<div class="wlist rlist di"><div class="wcard bcard st-${stOf(a)}" data-id="${a.id}"><div class="wacts"><button type="button" class="wact mv" data-mv="${a.id}" tabindex="-1" aria-label="${esc(t('reschedule'))}: ${esc(a.workout.name)}">${icon('cal')}<span>${t('reschedule')}</span></button>${stOf(a) === 'missed' ? `<button type="button" class="wact del" data-del="${a.id}" tabindex="-1" aria-label="${esc(t('remove'))}: ${esc(a.workout.name)}">${icon('trash')}<span>${t('remove')}</span></button>` : ''}</div><div class="wrow blk st-${stOf(a)}">${inner}</div></div></div>`;
  };
  const wa = waLink(c.phone, t('wa_hello', { name: (c.full_name || '').split(' ')[0] }));
  const body = `<div class="top"><a href="#/clients">${icon('back')} ${t('tab_clients')}</a><span></span></div>
    <div class="prof">${avatar(c)}<a class="pname" href="#/card/${c.id}">${esc(c.full_name)} <span class="chev" aria-hidden="true">${icon('fwd')}</span><small>${c.goal ? esc(t('goal_x', { g: c.goal })) : esc(c.email)}</small></a></div>
    ${c.active ? '' : `<p class="err">${t('client_removed')}</p>`}
    ${weekStrip(ymd(t0), marks, null, 'cc')}
    <div class="clegend">${['today', 'up', 'done', 'missed'].map(k => `<span class="st-${k}"><i></i>${t(k === 'up' ? 'upcoming' : k)}</span>`).join('')}</div>
    <div class="two">${wa ? `<a class="btn" href="${esc(wa)}" target="_blank" rel="noopener">${t('whatsapp')}</a>` : ''}<a class="btn ${wa ? 'ghost' : ''}" href="#/assign?client=${c.id}">${t('assign_workout')}</a></div>
    <a class="btn ghost planbtn" href="#/plan/${c.id}">${icon('cal')} ${t('year_plan')}</a>
    <div class="lbl">${t('recent_workouts')}</div>
    ${recent.length ? byDay(recent).map(([d, as]) => `<div class="dbox fold"><div class="dh">${esc(relDay(d))}</div>${as.map(block).join('')}</div>`).join('') : `<p class="hi">${t('no_workouts_yet')}</p>`}
    ${!upcoming.length && recent.some(a => stOf(a) === 'missed') ? `<p class="hi wtip">${t('swipe_remove_tip')}</p>` : ''}
    ${upcoming.length ? `<div class="lbl">${t('coming_up')}</div>${byDay(upcoming).map(([d, as]) => `<div class="dbox fold"><div class="dh">${esc(relDay(d))}</div><div class="wlist ulist">${as.map(a => `<div class="wcard st-${stOf(a)}" data-id="${a.id}"><div class="wacts"><button type="button" class="wact mv" data-mv="${a.id}" tabindex="-1" aria-label="${esc(t('reschedule'))}: ${esc(a.workout.name)}">${icon('cal')}<span>${t('reschedule')}</span></button><button type="button" class="wact del" data-del="${a.id}" tabindex="-1" aria-label="${esc(t('remove'))}: ${esc(a.workout.name)}">${icon('trash')}<span>${t('remove')}</span></button></div><div class="wrow"><span>${esc(a.workout.name)}</span></div></div>`).join('')}</div></div>`).join('')}<p class="hi wtip">${t('swipe_remove_tip')}</p>` : `<p class="miss">${t('nothing_upcoming_long')}</p>`}
    <details class="help"><summary>${t('edit_details')}</summary>
      <form id="cf"><label class="lbl" for="cn">${t('name')}</label><input class="fld" id="cn" value="${esc(c.full_name)}" maxlength="80" required>
      <label class="lbl" for="cp">${t('phone')}</label><input class="fld" id="cp" type="tel" value="${esc(c.phone || '')}" placeholder="+966 5…">
      <label class="lbl" for="cg">${t('goal')}</label><input class="fld" id="cg" value="${esc(c.goal || '')}" maxlength="200">
      <button class="btn" type="submit">${t('save')}</button></form>
      <button type="button" class="btn ghost" id="act">${c.active ? t('remove_client') : t('restore_client')}</button>
      <p class="hi">${t('remove_explain')}</p>
      <button type="button" class="btn danger-btn" id="delc">${t('delete_client')}</button>
      <p class="hi">${t('delete_explain')}</p></details>`;
  return { body, after: el => {
    $$('[data-del]', el).forEach(b => { b.onclick = async () => {
      const a = asg.find(x => x.id === b.dataset.del); if (!a) return;
      if (stOf(a) === 'missed') {   // ask first, and say so when the client's own entries go with it
        const n = (c.full_name || '').split(' ')[0], logged = a.client_note || a.rating || logs.some(l => l.assignment_id === a.id) || exNotes.some(x => x.assignment_id === a.id);
        const text = t('rm_text', { w: a.workout.name, d: fmt(a.scheduled_on, { weekday: 'long', day: 'numeric', month: 'short' }), n }) + (logged ? ' ' + t('rm_logged', { n }) : '');
        if (!await askConfirm({ title: t('rm_title'), text, ok: t('remove'), danger: true })) return;
      }
      busy(b, async () => { await api.deleteAssignment(a.id); toast(t('removed')); route(); });
    }; });
    $$('.ulist, .rlist', el).forEach(bindSwipe);
    $$('[data-mv]', el).forEach(b => { b.onclick = async () => {
      const a = asg.find(x => x.id === b.dataset.mv); if (!a) return;
      const d = await pickDay({ title: t('move_title'), text: t('move_text', { w: a.workout.name, d: fmt(a.scheduled_on, { weekday: 'long', day: 'numeric', month: 'short' }) }), current: a.scheduled_on, around: !!a.completed_at });
      if (!d) return;
      busy(b, async () => { await api.moveAssignment(a.id, d); toast(t('moved_to', { d: fmt(d, { weekday: 'long', day: 'numeric', month: 'short' }) })); route(); });
    }; });
    $('#cf', el).onsubmit = e => { e.preventDefault(); busy($('#cf button', el), async () => {
      await api.updateClient(id, { full_name: $('#cn', el).value.trim(), phone: $('#cp', el).value.trim() || null, goal: $('#cg', el).value.trim() || null });
      toast(t('saved')); route();
    }); };
    armed($('#act', el), async () => { await api.updateClient(id, { active: !c.active }); toast(t('saved')); route(); });
    armed($('#delc', el), async () => { await api.deleteClient(id); toast(t('client_deleted')); go('#/clients'); });
  } };
}

// ───────── COACH: invite ─────────
async function vInvite(_, q) {
  const link = location.origin + location.pathname;
  const body = `<div class="top"><a href="#/clients">${icon('back')} ${t('tab_clients')}</a><span></span></div>
    <h1 class="h">${t('invite_client')}</h1><p class="hi" style="margin-bottom:12px">${t('invite_sub')}</p>
    <form id="inv"><label class="lbl" for="in">${t('name')}</label><input class="fld" id="in" required maxlength="80" autocomplete="off" value="${esc(q?.get('name') || '')}">
      <label class="lbl" for="ie">${t('email')}</label><input class="fld" id="ie" type="email" required inputmode="email" autocomplete="off" value="${esc(q?.get('email') || '')}">
      <label class="lbl" for="ip">${t('phone_optional')}</label><input class="fld" id="ip" type="tel" placeholder="+968 9…" autocomplete="off" value="${esc(q?.get('phone') || '')}">
      <button class="btn" type="submit">${t('save_invite')}</button></form>
    <div id="done" hidden></div>`;
  return { body, after: el => {
    $('#inv', el).onsubmit = e => { e.preventDefault(); busy($('#inv button', el), async () => {
      const f = { full_name: $('#in', el).value.trim(), email: $('#ie', el).value.trim().toLowerCase(), phone: $('#ip', el).value.trim() || null };
      await api.invite(f);
      const msg = t('invite_msg', { name: f.full_name.split(' ')[0], link, email: f.email });
      const wa = waLink(f.phone, msg);
      $('#inv', el).hidden = true;
      const d = $('#done', el); d.hidden = false; stepIn(d);
      d.innerHTML = `<div class="rest"><b>${t('invite_saved')}</b><p>${t('invite_next')}</p></div>
        <textarea class="fld" rows="5" readonly id="msg">${esc(msg)}</textarea>
        <div class="two">${wa ? `<a class="btn" href="${esc(wa)}" target="_blank" rel="noopener">${t('send_whatsapp')}</a>` : ''}<button type="button" class="btn ${wa ? 'ghost' : ''}" id="copy">${t('copy_msg')}</button></div>
        <a class="link" href="#/clients">${t('done')}</a>`;
      $('#copy', d).onclick = async () => { try { await navigator.clipboard.writeText(msg); toast(t('copied')); } catch (er) { $('#msg', d).select(); toast(t('copy_manual')); } };
    }); };
  } };
}

// ───────── equipment: worked out from the exercise names, each with its own icon ─────────
const GEAR_ICONS = {
  barbell: '<path d="M2 12h20M5 8v8M8 6v12M16 6v12M19 8v8"/>',
  dumbbells: '<path d="M6.5 12h11M4 9v6M7 7.5v9M17 7.5v9M20 9v6"/>',
  kettlebell: '<path d="M9 7a3 3 0 0 1 6 0"/><path d="M8 9.5h8l1.5 2.5a6 6 0 1 1-11 0z"/>',
  cable: '<circle cx="12" cy="4.5" r="2"/><path d="M12 6.5v9M9 15.5h6M5 3v18M5 3h14"/>',
  machine: '<rect x="4" y="3" width="6" height="18" rx="1.5"/><path d="M4 8h6M4 12h6M4 16h6M10 10h6v8"/>',
  bench: '<path d="M3 11h18M6 11v7M18 11v7M9 11l2-4h6"/>',
  box: '<path d="M4 9l8-4 8 4v8l-8 4-8-4z"/><path d="M4 9l8 4 8-4M12 13v8"/>',
  band: '<path d="M7 5c-3 0-4 3-4 7s1 7 4 7h10c3 0 4-3 4-7s-1-7-4-7z"/><path d="M7 8.5c-1.5 0-2 1.5-2 3.5s.5 3.5 2 3.5h10c1.5 0 2-1.5 2-3.5s-.5-3.5-2-3.5z"/>',
  stabilityball: '<circle cx="12" cy="12" r="8"/><path d="M5 9c4 2 10 2 14 0M5 15c4-2 10-2 14 0"/>',
  medball: '<circle cx="12" cy="12" r="8"/><path d="M12 4v16M4 12h16"/>',
  mat: '<rect x="3" y="14" width="18" height="6" rx="1"/><circle cx="18" cy="9" r="3.5"/><path d="M14.5 9H5"/>',
  foamroller: '<rect x="3" y="9" width="18" height="6" rx="3"/><path d="M7 9v6M11 9v6M15 9v6"/>',
  treadmill: '<path d="M3 18h15l3-4M16 4l2 10M5 18v2M18 18v2"/>',
  bike: '<circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-8h5l3 8M10 8l3 8M14 5h3"/>',
  rower: '<path d="M3 17h18M6 17l4-6h5M15 11l3-4M12 14h4"/><circle cx="6" cy="17" r="1.5"/>',
  stairs: '<path d="M4 20h4v-4h4v-4h4V8h4"/>',
  jumprope: '<path d="M5 4v5M19 4v5M5 9c0 9 14 9 14 0"/>',
  ladder: '<path d="M7 3v18M17 3v18M7 7h10M7 11h10M7 15h10M7 19h10"/>',
  cones: '<path d="M9 20l3-14 3 14M7 20h10M10 14h4"/>',
  pullupbar: '<path d="M3 5h18M6 5v-2M18 5v-2M9 5v4M15 5v4"/><circle cx="12" cy="13" r="2.5"/>',
  abwheel: '<circle cx="12" cy="13" r="5"/><circle cx="12" cy="13" r="1.5"/><path d="M4 13h3M17 13h3"/>',
  strap: '<path d="M4 6c4 0 4 12 8 12s4-12 8-12"/><path d="M4 4v4M20 4v4"/>',
  bodyweight: '<circle cx="12" cy="5" r="2"/><path d="M12 7v7M8 10h8M12 14l-3 6M12 14l3 6"/>'
};
// order = how they're listed; each test looks at the lower-case exercise name
const GEAR = [
  ['barbell', n => /barbell|back squat|front squat|^deadlift|weighted pull-up/.test(n) || (/bench press/.test(n) && !/dumbbell|machine/.test(n))],
  ['dumbbells', n => /dumbbell|goblet|hammer curl|lateral raise|rear delt|biceps curl|scaption|floor press|single-arm row|farmer carry|bulgarian split squat|overhead triceps extension|chest-supported/.test(n)],
  ['kettlebell', n => /kettlebell|suitcase carry|half-kneeling press/.test(n)],
  ['cable', n => /cable|pushdown|face pull|pallof|woodchop|\bchop\b|straight-arm pulldown/.test(n)],
  ['machine', n => /machine|leg press|leg extension|leg curl|lat pulldown|assisted pull-up|back extension/.test(n) && !/rowing machine/.test(n)],
  ['bench', n => /bench|incline (dumbbell|press|push-up)|hip thrust|bulgarian|chest-supported/.test(n)],
  ['box', n => /box jump|depth jump|step-up/.test(n)],
  ['band', n => /band|clamshell|donkey kick|fire hydrant|frog pump/.test(n)],
  ['stabilityball', n => /ball wall squat|ball dumbbell|ball cobra|stability ball/.test(n)],
  ['medball', n => /medicine ball/.test(n)],
  ['foamroller', n => /foam roll/.test(n)],
  ['treadmill', n => (/treadmill|\brun\b|\bjog\b|power walk/.test(n)) && !/cone/.test(n)],
  ['bike', n => /\bbike\b|\bride\b/.test(n)],
  ['rower', n => /rowing|easy row|hard row|cool-down row/.test(n)],
  ['stairs', n => /stair|steady climb|warm-up climb/.test(n)],
  ['jumprope', n => /jump rope/.test(n)],
  ['ladder', n => /ladder|in-in-out-out|ickey|two feet in each square|lateral in-out/.test(n)],
  ['cones', n => /cone|shuttle|t-drill|box drill|zig-zag/.test(n)],
  ['pullupbar', n => /pull-up|hanging/.test(n) && !/assisted|weighted/.test(n)],
  ['abwheel', n => /ab wheel/.test(n)],
  ['strap', n => /strap/.test(n)],
  ['mat', n => /plank|dead bug|bird dog|bridge|crunch|hundred|roll-up|rolling like|leg circle|single-leg stretch|double-leg stretch|scissors|criss-cross|spine stretch|\bsaw\b|swan|swimming|teaser|side-lying|cobra|child|cat-cow|pose|pelvic|knee-to-chest|figure-four|twist|frog stretch|lying|supine|heel tap|mermaid|rest position|happy baby|relaxation|downward dog|pigeon|forward fold|butterfly|90\/90|thread the needle|quadruped|open book|clamshell|donkey|fire hydrant|frog pump|mountain climber|push-up|v-up/.test(n)]
];
const gearOf = exercises => { const found = new Set(); (exercises || []).forEach(e => { const n = String(e.name || '').toLowerCase(); GEAR.forEach(([k, test]) => { if (test(n)) found.add(k); }); }); return GEAR.map(([k]) => k).filter(k => found.has(k)); };
const gearIcon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${GEAR_ICONS[k]}</svg>`;
// full chips ("You'll need") and a compact icon row for cards
const gearChips = ex => { const g = gearOf(ex); return `<div class="gear"><div class="lbl">${t('you_need')}</div><div class="gchips">${(g.length ? g : ['bodyweight']).map(k => `<span class="gchip">${gearIcon(k)}<span>${t('gear_' + k)}</span></span>`).join('')}</div></div>`; };
const gearRow = ex => { const g = gearOf(ex), list = g.length ? g : ['bodyweight']; return `<span class="grow">${list.slice(0, 6).map(k => `<span class="gmini">${gearIcon(k)}<span>${t('gear_' + k)}</span></span>`).join('')}${list.length > 6 ? `<em>+${list.length - 6}</em>` : ''}</span>`; };

// ───────── COACH: consultation requests from the website ─────────
// Is this request from someone already in the app? Same email, same phone (last 8 digits) or same first two name words.
const nameKey = n => String(n || '').toLowerCase().replace(/[’`]/g, "'").split(/\s+/).filter(w => w.length > 1 && w !== '-').slice(0, 2).join(' ');
function consultMatch(r, clients, invites) {
  const d = String(r.phone_digits || r.whatsapp || '').replace(/\D/g, '').slice(-8), em = String(r.email || '').toLowerCase(), nk = nameKey(r.name);
  const hit = p => (em && String(p.email || '').toLowerCase() === em) || (d.length >= 7 && String(p.phone || '').replace(/\D/g, '').endsWith(d)) || (nk && nameKey(p.full_name) === nk);
  return clients.find(hit) ? { kind: 'client', who: clients.find(hit) } : invites.find(hit) ? { kind: 'invited', who: invites.find(hit) } : null;
}
// Requests you've seen (their card was on screen) stop counting as new; remembered on this phone
const seenConsults = () => { try { return new Set(JSON.parse(store.get('seen-consults') || '[]')); } catch (e) { return new Set(); } };
const markSeen = id => { const s = seenConsults(); if (s.has(id)) return; s.add(id); store.set('seen-consults', JSON.stringify([...s].slice(-500))); };
const consultKey = r => r.id || r.created_at;
// Dismissed requests are only hidden from the list and the bell (answers still show on a client's card); remembered on this phone
const dismissedConsults = () => { try { return new Set(JSON.parse(store.get('dismissed-consults') || '[]')); } catch (e) { return new Set(); } };
const setDismissed = (id, on) => { const s = dismissedConsults(); on ? s.add(id) : s.delete(id); store.set('dismissed-consults', JSON.stringify([...s].slice(-500))); };
// Bell in the top corner (coach): a red badge with the number of requests from people not in the app yet
async function updateBell(root) {
  const b = $('.bell-n', root); if (!b) return;
  try {
    const [list, clients, invites, dels] = await Promise.all([api.consultations(), api.clients(), api.invites(), api.deletionRequests()]);
    const seen = seenConsults(), gone = dismissedConsults(), n = dels.length + list.filter(r => !consultMatch(r, clients, invites) && !seen.has(consultKey(r)) && !gone.has(consultKey(r))).length;
    b.textContent = n > 9 ? '9+' : String(n); b.hidden = !n;
    b.parentElement.setAttribute('aria-label', n ? `${t('notifications')}: ${t('new_notes', { n })}` : t('notifications'));
  } catch (e) { /* no badge if it can't load */ }
}
async function vConsults(_, q) {
  const [all, clients, invites, dels] = await Promise.all([api.consultations(), api.clients(), api.invites(), api.deletionRequests()]);
  const seen = seenConsults(), gone = dismissedConsults(), showGone = q && q.get('dismissed') === '1';
  const delCard = r => `<div class="dbox kvbox delreq" data-del="${esc(r.id)}"><div class="drh">${avatar(r.client)}<div><b>${esc(r.client.full_name || r.client.email)}</b><small>${esc(t('del_req_on', { d: relDay(ymd(new Date(r.created_at))) }))}</small></div></div>
    <div class="cracts"><button type="button" class="btn danger-btn" data-delnow="${esc(r.client_id)}">${t('delete_account')}</button><button type="button" class="btn ghost" data-keep="${esc(r.id)}">${t('keep_account')}</button></div></div>`;
  const delBlock = !showGone && dels.length ? `<div class="lbl">${t('del_requests')}</div>${dels.map(delCard).join('')}` : '';
  const consultHead = showGone ? '' : `<div class="lbl">${t('consult_requests')}</div><p class="hi" style="margin:0 0 12px">${t('consult_requests_sub')}</p>`;
  const list = all.filter(r => showGone ? gone.has(consultKey(r)) : !gone.has(consultKey(r)));
  const WHY = { new: 'why_new', strong: 'why_strong', shape: 'why_shape', back: 'why_back' };
  const row = (label, v) => v ? `<div class="kv"><span>${label}</span><b>${v}</b></div>` : '';
  const card = r => {
    const m = consultMatch(r, clients, invites), wa = waLink(r.whatsapp, t('wa_hello', { name: (r.name || '').split(' ')[0] }));
    const when = r.preferred_date ? fmt(r.preferred_date, { weekday: 'short', day: 'numeric', month: 'short' }) + (r.preferred_time ? ' · ' + r.preferred_time : '') : (r.preferred_time || '');
    const inv = `#/invite?name=${encodeURIComponent(r.name || '')}&email=${encodeURIComponent(r.email || '')}&phone=${encodeURIComponent(r.whatsapp || '')}`;
    const k = esc(consultKey(r));
    return `<div class="wlist rlist creqwrap"><div class="wcard bcard" data-id="${k}"><div class="wacts">${showGone ? `<button type="button" class="wact mv" data-restore="${k}" tabindex="-1">${icon('copy')}<span>${t('restore')}</span></button>` : `<button type="button" class="wact del" data-dismiss="${k}" tabindex="-1">${icon('trash')}<span>${t('dismiss')}</span></button>`}</div><div class="wrow dbox kvbox creqcard" data-ck="${k}">
      <div class="dh crh"><span>${esc(r.name || '—')}<small>${esc(t('sent_on', { d: relDay(ymd(new Date(r.created_at))) }))}</small></span>${m ? `<span class="tag st-done">${t(m.kind === 'client' ? 'already_client' : 'already_invited')}</span>` : seen.has(consultKey(r)) ? '' : `<span class="tag st-today">${t('new_tag')}</span>`}</div>
      ${row(t('cf_preferred_time'), esc(when))}${row(t('cf_goal'), esc(r.goal || ''))}${row(t('cf_interested_in'), esc(r.interested_in || ''))}${row(t('cf_age'), esc(r.age || ''))}${row(t('cf_area'), esc(r.area || ''))}${row(t('phone'), esc(r.whatsapp || ''))}
      <details class="crmore"><summary>${t('more_answers')}</summary>${row(t('cf_experience'), esc(r.experience || ''))}${row(t('cf_why'), esc(r.why ? (WHY[r.why] ? t(WHY[r.why]) : r.why) : ''))}${row(t('email'), esc(r.email || ''))}${row(t('cf_language'), esc(r.language || ''))}${row(t('cf_message'), esc(r.message || ''))}</details>
      <div class="cracts">${m && m.kind === 'client' ? `<a class="btn ghost" href="#/card/${m.who.id}">${t('open_card')}</a>` : m ? '' : `<a class="btn" href="${inv}">${t('invite_as_client')}</a>`}${wa ? `<a class="btn ghost" href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a>` : ''}</div>
    </div></div></div>`;
  };
  const body = `<div class="top"><a href="#/clients">${icon('back')} ${t('tab_clients')}</a><span></span></div>
    <h1 class="h">${t('notifications')}</h1>
    ${showGone ? `<p class="hi" style="margin:-6px 0 12px">${t('dismissed_list')}</p>` : ''}
    ${delBlock}${consultHead}
    ${list.length ? list.map(card).join('') : `<div class="empty"><p>${t(showGone ? 'no_dismissed' : 'no_consults')}</p></div>`}
    ${list.length && !showGone ? `<p class="hi wtip">${t('swipe_dismiss_tip')}</p>` : ''}
    ${showGone ? `<a class="link" href="#/consults">${icon('back')} ${t('back_to_requests')}</a>` : gone.size && all.some(r => gone.has(consultKey(r))) ? `<a class="link" href="#/consults?dismissed=1">${t('show_dismissed', { n: all.filter(r => gone.has(consultKey(r))).length })}</a>` : ''}`;
  return { body, after: el => {
    $$('.creqwrap', el).forEach(bindSwipe);
    $$('[data-delnow]', el).forEach(b => armed(b, async () => { await api.deleteClient(b.dataset.delnow); toast(t('client_deleted')); route(); }));
    $$('[data-keep]', el).forEach(b => { b.onclick = () => busy(b, async () => { await api.clearDeletionRequest(b.dataset.keep); toast(t('kept')); route(); }); });
    const drop = (b, on) => { setDismissed(b.dataset.dismiss || b.dataset.restore, on); const w = b.closest('.creqwrap'); toast(t(on ? 'dismissed' : 'restored')); w.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-30px)' }], { duration: 220, easing: 'ease-in' }).onfinish = () => { w.remove(); if (!el.querySelector('.creqwrap')) route(); }; };
    $$('[data-dismiss]', el).forEach(b => { b.onclick = () => drop(b, true); });
    $$('[data-restore]', el).forEach(b => { b.onclick = () => drop(b, false); });
    // a card counts as seen once it has been at least half on screen
    if (!('IntersectionObserver' in window)) { list.forEach(r => markSeen(consultKey(r))); return; }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { markSeen(e.target.dataset.ck); io.unobserve(e.target); } }), { threshold: 0.5 });
    $$('.creqcard', el).forEach(c => io.observe(c));
  } };
}

// ───────── COACH: client card (details, consultation answers, assessments) ─────────
async function vCard(id) {
  let c = await api.client(id);
  if (!c) throw new Error(t('not_found'));
  const cons = await api.consultationFor(c.email, c.phone, c.full_name);
  // fill the client's empty details from the consultation (never overwrite what's already there)
  if (cons) {
    const fill = {};
    if (!c.phone && cons.whatsapp) fill.phone = cons.whatsapp;
    if (!c.goal && cons.goal) fill.goal = cons.goal;
    if (Object.keys(fill).length) { try { await api.updateClient(c.id, fill); c = { ...c, ...fill }; } catch (e) { console.error(e); } }
  }
  const [bm, bmNext] = await Promise.all([api.measurements(c.id).catch(() => null), nextReassess(c.id)]);
  const bmLast = bm && bm[0] ? bm[0].taken_on : null;
  const since = c.created_at ? fmt(c.created_at.slice(0, 10), { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  // every field always shows; missing data gets a muted placeholder
  const row = (label, value) => `<div class="kv"><span>${label}</span>${value ? `<b>${value}</b>` : `<b class="ph">${t('not_added')}</b>`}</div>`;
  const wa = waLink(c.phone, '');
  const consultFields = ['age', 'area', 'goal', 'experience', 'why', 'interested_in', 'language', 'preferred_time', 'message'];
  const WHY = { new: 'why_new', strong: 'why_strong', shape: 'why_shape', back: 'why_back' };
  const consVal = f => {
    if (!cons) return '';
    if (f === 'why') return cons.why ? esc(WHY[cons.why] ? t(WHY[cons.why]) : cons.why) : '';
    if (f === 'preferred_time') return cons.preferred_date ? esc(fmt(cons.preferred_date, { weekday: 'short', day: 'numeric', month: 'short' }) + (cons.preferred_time ? ' · ' + cons.preferred_time : '')) : esc(cons.preferred_time || '');
    return cons[f] != null && cons[f] !== '' ? esc(String(cons[f])) : '';
  };
  const body = `<div class="top"><a href="#/client/${c.id}">${icon('back')} ${esc((c.full_name || '').split(' ')[0])}</a><span></span></div>
    <div class="cardhead">${avatar(c)}<div><h1 class="h">${esc(c.full_name)}</h1><small>${c.active ? t('active_client') : t('paused_client')}</small></div></div>
    <div class="dbox kvbox fold ${isMin('card-details') ? 'min' : ''}" data-fold="card-details"><div class="dh">${t('client_details')}</div>
      ${row(t('name'), esc(c.full_name || ''))}
      ${row(t('email'), esc(c.email || ''))}
      ${row(t('phone'), c.phone ? (wa ? `<a href="${esc(wa)}" target="_blank" rel="noopener">${esc(c.phone)}</a>` : esc(c.phone)) : '')}
      ${row(t('goal'), esc(c.goal || ''))}
      ${row(t('client_since'), esc(since))}
    </div>
    <div class="dbox kvbox fold ${isMin('card-consult') ? 'min' : ''}" data-fold="card-consult"><div class="dh">${t('consultation')}</div>${consultFields.map(f => row(t('cf_' + f), consVal(f))).join('')}<p class="hi boxnote">${cons ? esc(t('consult_from', { d: fmt(new Date(cons.created_at), { day: 'numeric', month: 'long', year: 'numeric' }) })) : t('consult_soon')}</p></div>
    <div class="dbox kvbox fold ${isMin('card-assess') ? 'min' : ''}" data-fold="card-assess"><div class="dh">${t('assessments')}</div>
      <a class="kv kvlink" href="#/body/${c.id}"><span>${t('body_measurements')}</span><b>${bmLast ? esc(fmt(bmLast, { day: 'numeric', month: 'short', year: 'numeric' })) : `<span class="ph">${t('not_added')}</span>`} ${icon('fwd')}</b></a>
      ${row(t('last_assessment'), bmLast ? esc(fmt(bmLast, { day: 'numeric', month: 'long', year: 'numeric' })) : '')}
      ${row(t('next_assessment'), bmNext ? esc(fmt(bmNext, { day: 'numeric', month: 'long', year: 'numeric' })) : '')}</div>`;
  return { body };
}

// ───────── ASSESSMENTS: body measurements (coach: #/body/<client id>; client: #/body) ─────────
// Stored in cm; shown in the coach's chosen unit (cm or inches). A line on the body marks where each one is taken.
const BM_KEYS = ['arm', 'chest', 'waist', 'abdomen', 'hips', 'thigh', 'calves'];
const toUnit = (cm, u) => cm == null || cm === '' ? null : Math.round((u === 'in' ? +cm / 2.54 : +cm) * 10) / 10;
const fromUnit = (v, u) => v == null || v === '' || isNaN(+v) ? null : Math.round((u === 'in' ? +v * 2.54 : +v) * 10) / 10;
const fmtNum = n => (Math.round(n * 10) / 10).toString();
// Photo kept at a sensible size (long side 1280 px) so uploads stay quick
async function photoJpeg(file, max = 1280) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return await new Promise(res => c.toBlob(res, 'image/jpeg', 0.85));
  } finally { URL.revokeObjectURL(url); }
}
// The body figure with a red line where each measurement is taken, its latest value and the change since the entry before
function bodyFigure(latest, prev, unit) {
  const B = window.BODY, W = 352, H = 450, s = 440 / B.viewBox[3], fw = B.viewBox[2] * s, ox = (W - fw) / 2, oy = 4;
  const tx = u => (u - B.viewBox[0]) * s + ox, ty = v => (v - B.viewBox[1]) * s + oy;
  const skin = { hair: 'var(--bm-hair)', head: 'var(--bm-skin)', hands: 'var(--bm-skin)', feet: 'var(--bm-skin)', ankles: 'var(--bm-skin)', knees: 'var(--bm-skin)', neck: 'var(--bm-skin)' };
  const fig = B.parts.map(p => `<path d="${p.d}" fill="${skin[p.s] || 'var(--bm-muscle)'}" stroke="var(--bg)" stroke-width="2"/>`).join('');
  // labels: level with their line, pushed down so labels on one side never overlap
  const labY = {}; for (const sd of ['L', 'R']) { let last = -999; BM_KEYS.filter(k => B.lines[k].side === sd).sort((a, b) => B.lines[a].y - B.lines[b].y).forEach(k => { const y = Math.max(ty(B.lines[k].y) - 22, last + 64); labY[k] = y; last = y; }); }
  const parts = BM_KEYS.map(k => {
    const L = B.lines[k], X1 = tx(L.x1) - 2, X2 = tx(L.x2) + 2, Y = ty(L.y), LY = labY[k] + 22, left = L.side === 'L';
    const v = latest ? toUnit(latest[k + '_cm'], unit) : null, p = prev ? toUnit(prev[k + '_cm'], unit) : null;
    const d = v != null && p != null ? Math.round((v - p) * 10) / 10 : null;
    const chg = d == null ? '' : d === 0 ? '±0' : (d > 0 ? '↑ +' : '↓ −') + fmtNum(Math.abs(d));
    const tx0 = left ? 8 : 280, lead = left ? `M${X1} ${Y} L${X1 - 8} ${LY} H74` : `M${X2} ${Y} L${X2 + 8} ${LY} H276`;
    return `<g class="bm-pt" data-bm="${k}" role="button" tabindex="0" aria-label="${esc(t('bm_' + k))}${v != null ? ': ' + fmtNum(v) + ' ' + unit : ''}">
      <path d="${lead}" class="bm-lead"/><path d="M${X1} ${Y} H${X2}" class="bm-line"/><rect x="${left ? 0 : 272}" y="${labY[k] - 4}" width="80" height="58" fill="transparent"/>
      <text x="${tx0}" y="${labY[k] + 12}" class="bm-n">${esc(t('bm_' + k))}</text>
      <text x="${tx0}" y="${labY[k] + 32}" class="bm-v">${v != null ? fmtNum(v) + ' ' + unit : '—'}</text>
      ${chg ? `<text x="${tx0}" y="${labY[k] + 48}" class="bm-c ${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${chg}</text>` : ''}</g>`;
  }).join('');
  return `<div class="bm-fig"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t('body_measurements'))}"><g transform="translate(${ox} ${oy}) scale(${s}) translate(${-B.viewBox[0]} ${-B.viewBox[1]})">${fig}</g>${parts}</svg></div>`;
}
// Add or edit one entry (a sheet over the screen). Resolves true when saved or deleted.
function bmSheet({ client, entry, unit, focus }) {
  return new Promise(resolve => {
    const e = entry || {}, coach = S.me.role === 'coach', mine = !e.id || coach || e.entered_by === S.me.id;
    const photos = { front: e.photo_front || null, side: e.photo_side || null, back: e.photo_back || null }, fresh = {};
    const wrap = document.createElement('div'); wrap.className = 'cfm';
    wrap.innerHTML = `<div class="cfm-card bm-sheet" role="dialog" aria-modal="true" aria-labelledby="bm-t">
      <h2 id="bm-t">${t(e.id ? 'edit_measurements' : 'add_measurements')}</h2>
      <label class="lbl" for="bm-d">${t('bm_date')}</label><input class="fld" type="date" id="bm-d" value="${esc(e.taken_on || ymd(today()))}" max="${ymd(today())}">
      <div class="bm-grid">${BM_KEYS.map(k => `<label class="bm-f"><span>${t('bm_' + k)}</span><span class="bm-in"><input class="fld" inputmode="decimal" data-k="${k}" value="${toUnit(e[k + '_cm'], unit) ?? ''}" placeholder="—"><em>${unit}</em></span></label>`).join('')}</div>
      <div class="lbl">${t('bm_photos')}</div>
      <div class="bm-ph">${['front', 'side', 'back'].map(v => `<label class="bm-slot" data-v="${v}"><input type="file" accept="image/*" hidden><span class="bm-img"></span><small>${t('photo_' + v)}</small></label>`).join('')}</div>
      <p class="hi">${t('bm_photos_private')}</p>
      <p class="err" id="bm-err" hidden></p>
      <button type="button" class="btn" data-ok>${t('save')}</button>
      <button type="button" class="btn ghost" data-no>${t('cancel')}</button>
      ${e.id && mine ? `<button type="button" class="link danger" id="bm-del">${t('bm_delete')}</button>` : ''}</div>`;
    const done = v => { wrap.classList.add('out'); setTimeout(() => wrap.remove(), 180); resolve(v); };
    wrap.addEventListener('click', ev => { if (ev.target === wrap) done(false); });
    wrap.querySelector('[data-no]').onclick = () => done(false);
    const paint = async () => {
      const urls = await api.progressPhotoUrls(Object.values(photos).filter(p => p && !fresh[p]));
      $$('.bm-slot', wrap).forEach(sl => { const v = sl.dataset.v, p = photos[v], src = p ? (fresh[p] || urls[p]) : null;
        $('.bm-img', sl).innerHTML = src ? `<img src="${esc(src)}" alt="">` : `<b>＋</b>`; sl.classList.toggle('has', !!src); });
    };
    $$('.bm-slot input', wrap).forEach(inp => inp.onchange = async () => {
      const f = inp.files && inp.files[0]; if (!f) return; const v = inp.closest('.bm-slot').dataset.v;
      const blob = await photoJpeg(f); const key = 'new:' + v; fresh[key] = URL.createObjectURL(blob); fresh[key + ':blob'] = blob; photos[v] = key; paint();
    });
    wrap.querySelector('[data-ok]').onclick = () => busy(wrap.querySelector('[data-ok]'), async () => {
      const row = { client_id: client.id, taken_on: $('#bm-d', wrap).value || ymd(today()) };
      let any = false;
      $$('[data-k]', wrap).forEach(i => { const cm = fromUnit(i.value.replace(',', '.'), unit); row[i.dataset.k + '_cm'] = cm; if (cm != null) any = true; });
      if (!any) { const er = $('#bm-err', wrap); er.textContent = t('bm_need_one'); er.hidden = false; return; }
      for (const v of ['front', 'side', 'back']) { const p = photos[v]; row['photo_' + v] = p && p.startsWith('new:') ? await api.uploadProgressPhoto(client.id, fresh[p + ':blob']) : p; }
      if (e.id) row.id = e.id;
      await api.saveMeasurement(row); toast(t('bm_saved')); done(true);
    });
    const del = $('#bm-del', wrap); if (del) armed(del, async () => { await api.deleteMeasurement(e.id); toast(t('bm_deleted')); done(true); });
    document.body.appendChild(wrap); paint();
    const f = focus && wrap.querySelector(`[data-k="${focus}"]`); if (f) setTimeout(() => f.focus(), 250);
  });
}
// Next re-assessment: the first Re-assess day ticked in the client's year plan, from today on
async function nextReassess(clientId) {
  const y = today().getFullYear(), now = ymd(today());
  const plans = await Promise.all([api.plan(clientId, y).catch(() => null), api.plan(clientId, y + 1).catch(() => null)]);
  const days = plans.flatMap(p => p ? Object.values(p.months || {}).flatMap(m => (m.cells || []).filter(c => c.startsWith('reassess@')).map(c => c.slice(9))) : []);
  return days.filter(d => d >= now).sort()[0] || null;
}
async function vBody(id) {
  const coach = S.me.role === 'coach', cid = coach ? id : S.me.id;
  const [c, list, unit] = await Promise.all([coach ? api.client(cid) : Promise.resolve(S.me), api.measurements(cid), api.lengthUnit()]);
  if (!c) throw new Error(t('not_found'));
  if (list === null) throw new Error('needs_setup');
  const latest = list[0] || null, prev = list[1] || null, first = (c.full_name || '').split(' ')[0];
  const who = m => m.entered_by && m.entered_by === m.client_id ? first : t('by_coach');
  const day = d => fmt(d, { day: 'numeric', month: 'short', year: 'numeric' });
  const canEdit = m => coach || m.entered_by === S.me.id;
  const pl = latest ? [latest.photo_front, latest.photo_side, latest.photo_back].filter(Boolean) : [];
  const urls = pl.length ? await api.progressPhotoUrls(pl) : {};
  const body = `<div class="top"><a href="${coach ? `#/card/${c.id}` : '#/progress'}">${icon('back')} ${esc(coach ? first : t('tab_progress'))}</a><span></span></div>
    <h1 class="h">${t('body_measurements')}</h1>
    <div class="bm-top"><p class="hi">${latest ? esc(t('bm_latest', { d: day(latest.taken_on), who: who(latest) })) : t('bm_none')}</p>
      ${coach ? `<div class="seg bm-unit" role="group" aria-label="${esc(t('bm_units'))}"><button type="button" data-u="cm" class="${unit === 'cm' ? 'on' : ''}">cm</button><button type="button" data-u="in" class="${unit === 'in' ? 'on' : ''}">in</button></div>` : ''}</div>
    <div class="bm-card">${bodyFigure(latest, prev, unit)}</div>
    <button type="button" class="btn" id="bm-add">+ ${t('add_measurements')}</button>
    ${pl.length ? `<div class="lbl">${esc(t('photos_on', { d: day(latest.taken_on) }))}</div><div class="bm-ph view">${['front', 'side', 'back'].map(v => latest['photo_' + v] && urls[latest['photo_' + v]] ? `<a class="bm-slot has" href="${esc(urls[latest['photo_' + v]])}" target="_blank" rel="noopener"><span class="bm-img"><img src="${esc(urls[latest['photo_' + v]])}" alt="${esc(t('photo_' + v))}"></span><small>${t('photo_' + v)}</small></a>` : '').join('')}</div>` : ''}
    ${list.length ? `<div class="lbl">${t('bm_history')}</div><div class="dbox bm-hist">${list.map(m => `<button type="button" class="drow" data-m="${m.id}" ${canEdit(m) ? '' : 'disabled'}><span>${esc(day(m.taken_on))}<small>${BM_KEYS.filter(k => m[k + '_cm'] != null).slice(0, 3).map(k => `${t('bm_' + k)} ${fmtNum(toUnit(m[k + '_cm'], unit))}`).join(' · ')}</small></span><em class="tag">${esc(who(m))}</em></button>`).join('')}</div>` : ''}`;
  return { body, after: el => {
    const open = (entry, focus) => bmSheet({ client: c, entry, unit, focus }).then(ok => { if (ok) route(); });
    $('#bm-add', el).onclick = () => open(null);
    $$('.bm-pt', el).forEach(g => { const go = () => open(null, g.dataset.bm); g.addEventListener('click', go); g.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } }); });
    $$('[data-m]', el).forEach(b => b.onclick = () => open(list.find(m => m.id === b.dataset.m)));
    $$('.bm-unit [data-u]', el).forEach(b => b.onclick = () => busy(b, async () => { await api.setLengthUnit(b.dataset.u); route(); }));
  } };
}

// ───────── COACH: a client's year plan (annual phases + monthly/weekly plan) ─────────
// Mirrors the NASM annual & monthly/weekly programming template. Every tap saves.
const PHASES = [1, 2, 3, 4, 5];
const LEVEL_OF = { 1: 'stab', 2: 'str', 3: 'str', 4: 'str', 5: 'pow' };
async function vPlan(id, q) {
  const yr = +q.get('y') || today().getFullYear();
  const [c, saved] = await Promise.all([api.client(id), api.plan(id, yr)]);
  if (!c) throw new Error(t('not_found'));
  const P = { goal: '', annual: [], months: {}, ...(saved || {}) };
  const m = Math.min(12, Math.max(1, +q.get('m') || (yr === today().getFullYear() ? today().getMonth() + 1 : 1)));
  const has = (arr, k) => (arr || []).includes(k);
  const month = P.months[m] || { note: '', cells: [] };
  const mName = i => fmt(new Date(yr, i - 1, 1), { month: 'short' });
  // annual grid: phases down, months across
  const annual = `<div class="pgrid-wrap"><table class="pgrid ann"><thead><tr><th class="ph"></th>${Array.from({ length: 12 }, (_, i) => `<th class="${i + 1 === m ? 'cur' : ''}">${esc(mName(i + 1))}</th>`).join('')}</tr></thead><tbody>
    ${PHASES.map(ph => `<tr class="lv-${LEVEL_OF[ph]}"><th class="ph"><b>${ph}</b><span>${t('phase_' + ph)}</span></th>${Array.from({ length: 12 }, (_, i) => { const k = `${ph}-${i + 1}`; return `<td><button type="button" class="pc ${has(P.annual, k) ? 'on' : ''}" data-a="${k}" aria-label="${esc(t('phase_' + ph) + ', ' + mName(i + 1))}" aria-pressed="${has(P.annual, k)}"></button></td>`; }).join('')}</tr>`).join('')}
    </tbody></table></div>`;
  // the weeks of the chosen month (weeks start the same day as the rest of the app)
  const first = new Date(yr, m - 1, 1), last = new Date(yr, m, 0);
  const weeks = []; for (let w = weekStart(first); w <= last; w = addDays(w, 7)) weeks.push(w);
  const ROWS = [...PHASES.map(ph => ['p' + ph, `${ph}`]), ['cardio', t('cardio')], ['reassess', t('reassess_short')]];
  const weekGrid = (w, wi) => `<div class="pweek"><div class="lbl">${t('week_n', { n: wi + 1 })} <small>${esc(fmt(w, { day: 'numeric', month: 'short' }))}</small></div>
    <div class="pgrid-wrap"><table class="pgrid wkg"><thead><tr><th class="ph"></th>${[0, 1, 2, 3, 4, 5, 6].map(i => { const d = addDays(w, i), out = d.getMonth() !== m - 1; return `<th class="${out ? 'out' : ''} ${ymd(d) === ymd(today()) ? 'cur' : ''}">${esc(fmt(d, { weekday: 'narrow' }))}<small>${d.getDate()}</small></th>`; }).join('')}</tr></thead><tbody>
    ${ROWS.map(([r, label]) => `<tr class="r-${r}"><th class="ph">${r.startsWith('p') ? `<b>${label}</b>` : `<span>${esc(label)}</span>`}</th>${[0, 1, 2, 3, 4, 5, 6].map(i => { const d = addDays(w, i), k = `${r}@${ymd(d)}`, out = d.getMonth() !== m - 1; return `<td class="${out ? 'out' : ''}"><button type="button" class="pc ${has(month.cells, k) ? 'on' : ''}" data-w="${k}" aria-label="${esc((r.startsWith('p') ? t('phase_' + r.slice(1)) : label) + ', ' + fmt(d, { weekday: 'long', day: 'numeric', month: 'short' }))}" aria-pressed="${has(month.cells, k)}"></button></td>`; }).join('')}</tr>`).join('')}
    </tbody></table></div></div>`;
  const body = `<div class="top"><a href="#/client/${c.id}">${icon('back')} ${esc(c.full_name)}</a><span class="psave" id="psave"></span></div>
    <h1 class="h">${t('year_plan')}</h1>
    <div class="pyear"><a class="icbtn" href="#/plan/${c.id}?y=${yr - 1}&m=${m}" aria-label="${yr - 1}">${icon('back')}</a><b>${yr}</b><a class="icbtn" href="#/plan/${c.id}?y=${yr + 1}&m=${m}" aria-label="${yr + 1}">${icon('fwd')}</a></div>
    <label class="lbl" for="pgoal">${t('goal')}</label><input class="fld" id="pgoal" value="${esc(P.goal || c.goal || '')}" maxlength="200" placeholder="${t('plan_goal_ph')}">
    <div class="lbl">${t('annual_plan')}</div>
    ${annual}
    <div class="plegend">${PHASES.map(ph => `<span><b>${ph}</b> ${t('phase_' + ph)}</span>`).join('')}</div>
    <div class="lbl">${t('monthly_plan')}</div>
    <div class="chips scroll pmonths">${Array.from({ length: 12 }, (_, i) => `<a class="chip ${i + 1 === m ? 'on' : ''}" href="#/plan/${c.id}?y=${yr}&m=${i + 1}">${esc(mName(i + 1))}${P.months[i + 1]?.cells?.length ? ' •' : ''}</a>`).join('')}</div>
    <div data-soft>
    <label class="lbl" for="pnote">${t('month_note', { m: fmt(first, { month: 'long' }) })}</label><input class="fld" id="pnote" value="${esc(month.note || '')}" maxlength="200" placeholder="${t('month_note_ph')}">
    ${weeks.map(weekGrid).join('')}
    </div>`;
  return { body, keepScroll: q.has('m') || q.has('y'), after: el => {
    const on = $('.pmonths .chip.on', el); if (on) on.scrollIntoView({ inline: 'center', block: 'nearest' });
    let timer = 0;
    const status = txt => { const s = $('#psave', el); if (s) s.textContent = txt; };
    const save = () => { clearTimeout(timer); status(t('saving')); timer = setTimeout(async () => {
      try { await api.savePlan(id, yr, P); status(t('saved')); } catch (e) { console.error(e); status(''); toast(niceErr(e)); }
    }, 500); };
    const flip = (arr, k, b) => { const i = arr.indexOf(k); if (i >= 0) arr.splice(i, 1); else arr.push(k); b.classList.toggle('on', i < 0); b.setAttribute('aria-pressed', String(i < 0)); };
    $('.main', el).addEventListener('click', e => {   // on this screen only (the app container outlives every screen)
      const b = e.target.closest('.pc'); if (!b) return;
      if (b.dataset.a) { P.annual = P.annual || []; flip(P.annual, b.dataset.a, b); }
      else { const mo = P.months[m] = P.months[m] || { note: '', cells: [] }; flip(mo.cells, b.dataset.w, b); }
      save();
    });
    $('#pgoal', el).addEventListener('input', e => { P.goal = e.target.value; save(); });
    $('#pnote', el).addEventListener('input', e => { const mo = P.months[m] = P.months[m] || { note: '', cells: [] }; mo.note = e.target.value; save(); });
  } };
}

// ───────── COACH: workouts ─────────
const libName = L => L.name[S.lang] || L.name.en;
const isFav = (L, favs) => (L.id in (favs || {})) ? !!favs[L.id] : !!L.fav;   // the coach's heart wins over the starter pick
const heartBtn = (L, on) => `<button type="button" class="heart ${on ? 'on' : ''}" data-fav="${L.id}" aria-pressed="${on}" aria-label="${esc(t(on ? 'unfav' : 'fav'))}: ${esc(libName(L))}">${icon('heart')}</button>`;
// tap a heart: flip it at once, save, and undo if saving fails
function bindHearts(el, favs, after) {
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-fav]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const id = b.dataset.fav, on = !b.classList.contains('on');
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
    try { await api.setLibFav(id, on); favs[id] = on; toast(t(on ? 'faved' : 'unfaved')); after && after(id, on); }
    catch (err) { console.error(err); b.classList.toggle('on', !on); b.setAttribute('aria-pressed', String(!on)); toast(/library_favorites|relation|schema/i.test(String(err && err.message)) ? t('err_needs_setup') : niceErr(err)); }
  });
}
const libWorkout = L => ({ id: null, name: libName(L), notes: L.notes[S.lang] || L.notes.en, exercises: L.ex.map(([name, sets, reps, rest_sec, note, target_rpe]) => ({ name, sets, reps, rest_sec, video_url: '', note, target_rpe: target_rpe || null })) });
async function vWorkouts(_, q) {
  const seg = tab => `<div class="seg wseg ${tab}"><span class="pill" aria-hidden="true"></span><a href="#/workouts" class="${tab === 'mine' ? 'on' : ''}">${t('my_workouts')}</a><a href="#/workouts?tab=lib" class="${tab === 'lib' ? 'on' : ''}">${t('library')}</a></div>`;
  if (q.get('tab') === 'lib') {
    const cat = window.LIBRARY_CATS.includes(q.get('c')) ? q.get('c') : 'all';
    const favs = await api.libFavs();
    const items = window.LIBRARY.filter(L => cat === 'all' || L.cat === cat || (cat === 'favorites' && isFav(L, favs)));
    const body = `<h1 class="h">${t('tab_workouts')}</h1>${seg('lib')}<div class="segbody">
      <p class="hi" style="margin:0 0 10px">${t('library_sub')}</p>
      <div class="chips scroll">${['all', ...window.LIBRARY_CATS].map(c => `<a class="chip ${c === cat ? 'on' : ''}" href="#/workouts?tab=lib${c === 'all' ? '' : '&c=' + c}">${t('cat_' + c)}</a>`).join('')}</div>
      <div data-soft>${items.map(L => `<a class="lcard" href="#/lib/${L.id}">${heartBtn(L, isFav(L, favs))}<span class="lcat">${t('cat_' + L.cat)} · ${t('lvl_' + L.level)}</span><b>${esc(libName(L))}</b><small>${esc(L.desc[S.lang] || L.desc.en)}</small>${gearRow(libWorkout(L).exercises)}<small class="lmeta">${t('n_exercises', { n: L.ex.length })} · ${t('about_min', { n: estMin(libWorkout(L).exercises) })} · ${t('eq_' + L.equip)}</small></a>`).join('')}</div></div>`;
    return { body, keepScroll: !!q.get('c'), after: el => { segSlide(el, 'lib'); const box = $('.segbody', el); if (box) bindHearts(box, favs, (id, on) => { if (cat === 'favorites' && !on) { const card = box.querySelector(`[data-fav="${id}"]`)?.closest('.lcard'); if (card) card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200 }).onfinish = () => card.remove(); } }); } };
  }
  const ws = await api.workouts();
  const body = `<h1 class="h">${t('tab_workouts')}</h1>${seg('mine')}<div class="segbody">
    <a class="btn wnew" href="#/edit/new">+ ${t('new_workout')}</a>
    ${ws.length ? `<div class="wlist">${ws.map(w => `<div class="wcard" data-id="${w.id}"><div class="wacts"><a class="wact as" href="#/assign/${w.id}" tabindex="-1" aria-label="${esc(t('assign'))}: ${esc(w.name)}">${icon('send')}<span>${t('assign')}</span></a><a class="wact" href="#/edit/new?copy=${w.id}" tabindex="-1" aria-label="${esc(t('duplicate'))}: ${esc(w.name)}">${icon('copy')}<span>${t('duplicate')}</span></a></div><div class="wrow">${ws.length > 1 ? `<button class="grip" type="button" aria-label="${esc(t('reorder'))}: ${esc(w.name)}" title="${esc(t('reorder'))}">${icon('grip')}</button>` : ''}<a href="#/edit/${w.id}" draggable="false"><b>${esc(w.name)}</b><small>${t('n_exercises', { n: w.exercises.length })} · ${t('about_min', { n: wMin(w) })} · ${esc(w.exercises.slice(0, 3).map(e => e.name).join(', '))}${w.exercises.length > 3 ? '…' : ''}</small>${gearRow(w.exercises)}</a></div></div>`).join('')}</div>`
      : `<div class="empty"><p>${t('no_workouts')}</p></div>`}${ws.length ? `<p class="hi wtip">${t('swipe_tip')}</p>` : ''}</div>`;
  return { body, after: el => { segSlide(el, 'mine'); const list = $('.wlist', el); if (list) { bindReorder(list); bindSwipe(list); } } };
}

// My workouts ⇄ Library: the white highlight glides across and the content slides in from that side.
let lastSeg = null;
function segSlide(el, tab) {
  const prev = lastSeg; lastSeg = tab;
  if (REDUCE || S.prevRoute !== 'workouts' || !prev || prev === tab) return;
  const pill = $('.wseg .pill', el), body = $('.segbody', el), side = (tab === 'lib' ? 1 : -1) * (document.documentElement.dir === 'rtl' ? -1 : 1);
  const ease = 'cubic-bezier(.2,.8,.2,1)';
  if (pill) { const to = getComputedStyle(pill).transform; const from = tab === 'lib' ? 'translateX(0px)' : `translateX(${pill.offsetWidth + 4}px)`; pill.animate([{ transform: from }, { transform: to === 'none' ? 'translateX(0px)' : to }], { duration: 320, easing: ease }); }
  if (body) body.animate([{ opacity: 0, transform: `translateX(${side * 36}px)` }, { opacity: 1, transform: 'none' }], { duration: 300, easing: ease });
}

// Slide a workout sideways to show Assign and Duplicate underneath. Follows the finger, a quick
// flick opens or closes it, and tapping anywhere else (or scrolling) slides it shut.
let swipeQuiet = 0, swiping = false;
function bindSwipe(list) {
  const Wof = card => ($('.wacts', card) || {}).offsetWidth || 168, rtl = () => document.documentElement.dir === 'rtl';
  const setOpen = (card, open) => {
    card.classList.toggle('open', open);
    $('.wrow', card).style.transform = open ? `translateX(${Wof(card) * (rtl() ? 1 : -1)}px)` : '';
    card.querySelectorAll('.wact').forEach(a => { a.tabIndex = open ? 0 : -1; });
  };
  const closeAll = except => list.querySelectorAll('.wcard.open').forEach(c => { if (c !== except) setOpen(c, false); });
  list.closeSwipes = closeAll;
  if (!bindSwipe.once) {   // page-wide listeners, added once and always aimed at the list on screen
    bindSwipe.once = true;
    document.addEventListener('pointerdown', e => { if (e.target.closest('.wcard.open')) return; $$('.wlist').forEach(l => { if (l.querySelector('.wcard.open')) { swipeQuiet = Date.now(); l.closeSwipes && l.closeSwipes(); } }); }, true);
    addEventListener('scroll', () => { if (!swiping) $$('.wlist').forEach(l => l.closeSwipes && l.closeSwipes()); }, { passive: true });
  }
  // a tap that only closed an open workout shouldn't also open something
  list.addEventListener('click', e => { if (Date.now() - swipeQuiet < 400 && e.target.closest('.wrow')) { e.preventDefault(); e.stopPropagation(); } }, true);
  list.addEventListener('pointerdown', e => {
    const row = e.target.closest('.wrow'); if (!row || e.target.closest('.grip') || e.button > 0) return;
    const card = row.parentElement, sign = rtl() ? 1 : -1, x0 = e.clientX, y0 = e.clientY, W = Wof(card);
    const base = card.classList.contains('open') ? W : 0;
    if (base) swipeQuiet = Date.now();   // tapping an open row just closes it
    let mode = '', off = base, pts = [];
    const move = ev => {
      const dx = (ev.clientX - x0) * sign, dy = ev.clientY - y0;
      if (!mode) {
        if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy) * 1.2) { mode = 'x'; swiping = true; closeAll(card); row.classList.add('moving'); try { row.setPointerCapture(ev.pointerId); } catch (_) {} }
        else if (Math.abs(dy) > 8) { mode = 'y'; return end(); }
        else return;
      }
      let o = base + dx;
      if (o > W) o = W + (o - W) * 0.3; else if (o < 0) o = o * 0.25;   // soft resistance past the ends
      off = o; pts.push([ev.timeStamp, o]); if (pts.length > 6) pts.shift();
      row.style.transform = `translateX(${o * sign}px)`;
    };
    const end = () => {
      row.removeEventListener('pointermove', move); row.removeEventListener('pointerup', end); row.removeEventListener('pointercancel', end);
      if (mode !== 'x') { if (base && !mode) setOpen(card, false); return; }
      swiping = false; swipeQuiet = Date.now(); row.classList.remove('moving');
      const [t0, o0] = pts[0] || [0, off], [t1, o1] = pts[pts.length - 1] || [1, off], v = t1 > t0 ? (o1 - o0) / (t1 - t0) : 0;
      setOpen(card, v > 0.35 ? true : v < -0.35 ? false : off > W * 0.4);
    };
    row.addEventListener('pointermove', move); row.addEventListener('pointerup', end); row.addEventListener('pointercancel', end);
  });
}

// Drag the ≡ handle to change the order of workouts (arrow keys work too). Saved as soon as you let go.
function bindReorder(list) {
  const ids = () => [...list.querySelectorAll('.wcard')].map(c => c.dataset.id);
  let saved = ids().join();
  const persist = async () => {
    const now = ids(); if (now.join() === saved) return;
    try { await api.reorderWorkouts(now); saved = now.join(); }
    catch (e) { console.error(e); toast(niceErr(e)); route(); }
  };
  list.addEventListener('keydown', e => {
    const g = e.target.closest('.grip'); if (!g || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    e.preventDefault();
    const card = g.closest('.wcard'), sib = e.key === 'ArrowUp' ? card.previousElementSibling : card.nextElementSibling;
    if (!sib) return;
    e.key === 'ArrowUp' ? list.insertBefore(card, sib) : list.insertBefore(sib, card);
    g.focus(); persist();
  });
  list.addEventListener('pointerdown', e => {
    const g = e.target.closest('.grip'); if (!g || e.button > 0) return;
    e.preventDefault(); list.closeSwipes && list.closeSwipes();
    const card = g.closest('.wcard'), cards = [...list.querySelectorAll('.wcard')], from = cards.indexOf(card);
    const tops = cards.map(c => c.getBoundingClientRect().top + scrollY), hs = cards.map(c => c.offsetHeight), h = hs[from]; const step = h + (parseFloat(getComputedStyle(card).marginBottom) || 0);   // card height plus the gap below it
    const y0 = e.clientY, s0 = scrollY, maxDy = tops[cards.length - 1] + hs[cards.length - 1] - h - tops[from], minDy = tops[0] - tops[from];
    let y = y0, to = from, raf = 0, done = false;
    try { g.setPointerCapture(e.pointerId); } catch (_) {}
    card.classList.add('dragging'); list.classList.add('sorting');
    try { navigator.vibrate && navigator.vibrate(8); } catch (_) {}
    const update = () => {
      const dy = Math.max(minDy, Math.min(maxDy, y - y0 + scrollY - s0)), mid = tops[from] + dy + h / 2;
      to = from;
      cards.forEach((c, i) => { const ci = tops[i] + hs[i] / 2; if (i < from && mid < ci) to = Math.min(to, i); if (i > from && mid > ci) to = Math.max(to, i); });
      card.style.transform = `translateY(${dy}px)`;
      cards.forEach((c, i) => { if (c !== card) c.style.transform = from < to && i > from && i <= to ? `translateY(${-step}px)` : to < from && i >= to && i < from ? `translateY(${step}px)` : ''; });
    };
    const tick = () => {   // scroll the page when the card is held near the top or the bottom
      if (done) return;
      const bottom = innerHeight - 110;
      if (y < 90) scrollBy(0, -Math.ceil((90 - y) / 6)); else if (y > bottom) scrollBy(0, Math.ceil((y - bottom) / 6));
      update(); raf = requestAnimationFrame(tick);
    };
    const move = ev => { y = ev.clientY; update(); };
    const end = () => {
      done = true; cancelAnimationFrame(raf);
      g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', end); g.removeEventListener('pointercancel', end);
      list.classList.remove('sorting'); card.classList.remove('dragging');
      cards.forEach(c => { c.style.transform = ''; });
      if (to !== from) list.insertBefore(card, to > from ? cards[to].nextSibling : cards[to]);
      persist();
    };
    g.addEventListener('pointermove', move); g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
    raf = requestAnimationFrame(tick);
  });
}

// ───────── COACH: one library workout ─────────
async function vLib(id) {
  const L = window.LIBRARY.find(x => x.id === id);
  if (!L) throw new Error(t('not_found'));
  const w = libWorkout(L), favs = await api.libFavs();
  const body = `<div class="top"><a href="#/workouts?tab=lib">${icon('back')} ${t('library')}</a>${heartBtn(L, isFav(L, favs))}</div>
    <span class="lcat">${t('cat_' + L.cat)} · ${t('lvl_' + L.level)} · ${t('eq_' + L.equip)}</span>
    <h1 class="h" style="margin-top:4px">${esc(w.name)}</h1>
    <p class="sub">${esc(L.desc[S.lang] || L.desc.en)}</p>
    <div class="st"><div><b>${w.exercises.length}</b>${t('exercises')}</div><div><b>${w.exercises.reduce((s, e) => s + e.sets, 0)}</b>${t('sets')}</div><div><b>${wMin(w)}</b>${t('minutes')}</div></div>
    <div class="note"><b>${t('notes_label')}</b> ${esc(w.notes)}${gearChips(w.exercises)}</div>
    ${w.exercises.map((e, k) => `<div class="ex lex"><div class="n">${k + 1}</div><span>${esc(e.name)}${e.note ? `<small><b>${t('coach_note')}:</b> ${esc(e.note)}</small>` : ''}</span><em>${esc(e.sets)} × ${esc(e.reps)}${e.rest_sec ? `<br>${t('rest_s', { rest: e.rest_sec })}` : ''}${e.target_rpe ? `<br>${t('target_rpe')} ${+e.target_rpe}` : ''}</em></div>`).join('')}
    <div class="savebar"><a class="btn ghost" href="#/edit/new?lib=${L.id}">${t('use_edit')}</a><button type="button" class="btn" id="la">${t('add_assign')}</button></div>`;
  return { body, after: el => { bindHearts($('.top', el), favs); $('#la', el).onclick = () => busy($('#la', el), async () => { const wid = await api.saveWorkout(w); toast(t('added')); go(`#/assign/${wid}`); }); } };
}

// ───────── COACH: build / edit a workout ─────────
const COMMON = ['Back Squat', 'Goblet Squat', 'Front Squat', 'Bulgarian Split Squat', 'Walking Lunge', 'Reverse Lunge', 'Step-Up', 'Leg Press', 'Leg Extension', 'Leg Curl', 'Romanian Deadlift', 'Deadlift', 'Kettlebell Deadlift', 'Hip Thrust', 'Glute Bridge', 'Cable Kickback', 'Calf Raise', 'Bench Press', 'Dumbbell Bench Press', 'Incline Dumbbell Press', 'Push-Up', 'Seated Shoulder Press', 'Lateral Raise', 'Triceps Rope Pushdown', 'Overhead Triceps Extension', 'Lat Pulldown', 'Seated Cable Row', 'Dumbbell Row', 'Pull-Up', 'Assisted Pull-Up', 'Face Pull', 'Biceps Curl', 'Hammer Curl', 'Plank', 'Side Plank', 'Dead Bug', 'Bird Dog', 'Russian Twist', 'Mountain Climber', 'Farmer Carry', 'Kettlebell Swing', 'Burpee', 'Jump Rope', 'Rowing Machine', 'Treadmill Incline Walk'];
async function vEdit(id, q) {
  let w = { id: null, name: '', notes: '', exercises: [{ name: '', sets: 3, reps: '10', rest_sec: 60, video_url: '', note: '' }] };
  const fromLib = id === 'new' && window.LIBRARY.find(x => x.id === q.get('lib'));
  if (fromLib) w = libWorkout(fromLib);
  if (id && id !== 'new') { const f = (await api.workouts()).find(x => x.id === id); if (!f) throw new Error(t('not_found')); w = f; }
  let copyOf = null;
  if (id === 'new' && q.get('copy')) {
    const f = (await api.workouts()).find(x => x.id === q.get('copy')); if (!f) throw new Error(t('not_found'));
    copyOf = f.name;
    const m = f.name.match(/^(.*?\bweek\s*)(\d+)(.*)$/i);
    w = { id: null, name: (m ? m[1] + (+m[2] + 1) + m[3] : f.name + ' ' + t('copy_suffix')).slice(0, 120), notes: f.notes || '', client_name: f.client_name || '',
      exercises: f.exercises.map(e => ({ name: e.name, sets: e.sets, reps: e.reps, rest_sec: e.rest_sec, target_rpe: e.target_rpe, video_url: e.video_url || '', note: e.note || '' })) };
  }
  const rests = [0, 30, 45, 60, 90, 120, 180];
  const exCard = (e, k, n) => `<div class="exc" data-k="${k}" data-id="${esc(e.id || '')}">
      <div class="exh"><b>${k + 1}</b><input class="fld en" list="exnames" value="${esc(e.name)}" placeholder="${t('exercise_name')}" aria-label="${t('exercise_name')}" maxlength="120">
        <button type="button" class="x" data-mv="-1" ${k ? '' : 'disabled'} aria-label="${t('move_up')}">↑</button><button type="button" class="x" data-mv="1" ${k < n - 1 ? '' : 'disabled'} aria-label="${t('move_down')}">↓</button><button type="button" class="x" data-rmx aria-label="${t('remove')}">✕</button></div>
      <div class="exg"><label>${t('sets')}<input class="fld es" type="number" min="1" max="20" inputmode="numeric" value="${esc(e.sets)}"></label>
        <label>${t('set_reps')}<input class="fld er" value="${esc(e.reps)}" maxlength="20" placeholder="10"></label>
        <label>${t('target_rpe')}<select class="fld eq"><option value="">–</option>${RPES.map(v => `<option value="${v}" ${+e.target_rpe === v ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label>${t('rest')}<select class="fld et">${rests.map(r => `<option value="${r}" ${+e.rest_sec === r ? 'selected' : ''}>${r ? r + ' s' : '–'}</option>`).join('')}${rests.includes(+e.rest_sec) ? '' : `<option value="${+e.rest_sec}" selected>${+e.rest_sec} s</option>`}</select></label></div>
      <input class="fld ev" type="url" value="${esc(e.video_url || '')}" placeholder="${t('video_ph')}" aria-label="${t('video_ph')}">
      <label class="enote">${t('coach_note')}<input class="fld eo" value="${esc(e.note || '')}" placeholder="${t('note_ex_ph')}" maxlength="300"></label></div>`;
  const collect = el => ({
    ...w, name: $('#wn', el).value.trim(), notes: $('#wo', el).value.trim(), client_name: $('#wc', el).value.trim(),
    exercises: $$('.exc', el).map(c => ({ id: c.dataset.id || undefined, name: $('.en', c).value.trim(), sets: Math.min(20, Math.max(1, parseInt($('.es', c).value) || 3)), reps: $('.er', c).value.trim() || '10', rest_sec: +$('.et', c).value, target_rpe: $('.eq', c).value ? +$('.eq', c).value : null, video_url: $('.ev', c).value.trim(), note: $('.eo', c).value.trim() }))
  });
  const list = () => w.exercises.map((e, k) => exCard(e, k, w.exercises.length)).join('');
  const body = `<div class="top"><a href="#/workouts">${icon('back')} ${t('tab_workouts')}</a>${w.id ? `<a class="icbtn" href="#/edit/new?copy=${w.id}" aria-label="${esc(t('duplicate'))}" title="${esc(t('duplicate'))}">${icon('copy')}</a>` : '<span></span>'}</div>
    <h1 class="h">${w.id ? t('edit_workout') : copyOf ? t('copy_workout') : t('new_workout')}</h1>
    ${copyOf ? `<p class="note">${esc(t('copy_hint', { name: copyOf }))}</p>` : ''}
    <label class="lbl" for="wn">${t('workout_name')}</label><input class="fld" id="wn" value="${esc(w.name)}" maxlength="120" placeholder="${t('workout_name_ph')}">
    <label class="lbl" for="wc">${t('client_name')}</label><input class="fld" id="wc" value="${esc(w.client_name || '')}" maxlength="120" placeholder="${t('client_name_ph')}">
    <small class="fhint">${t('client_name_hint')}</small>
    <label class="lbl" for="wo">${t('workout_notes')}</label><input class="fld" id="wo" value="${esc(w.notes || '')}" maxlength="300" placeholder="${t('workout_notes_ph')}">
    <div id="gearbox" class="note gnote">${gearChips(w.exercises)}</div>
    <div class="lbl">${t('exercises')}</div><div id="exl">${list()}</div>
    <button type="button" class="link add" id="addx">+ ${t('add_exercise')}</button>
    <datalist id="exnames">${[...new Set([...COMMON, ...window.LIBRARY.flatMap(L => L.ex.map(x => x[0]))])].sort().map(n => `<option value="${esc(n)}">`).join('')}</datalist>
    <div class="savebar"><button type="button" class="btn ghost" id="sv">${t('save')}</button><button type="button" class="btn" id="sva">${t('save_assign')}</button></div>
    ${w.id ? `<button type="button" class="link danger" id="arc">${t('delete_workout')}</button>` : ''}`;
  return { body, after: el => {
    const gear = () => { const g = $('#gearbox', el); if (g) g.innerHTML = gearChips(collect(el).exercises.filter(e => e.name)); };
    let order = w.exercises.map((_, k) => k), seq = order.length;   // which card is which, so they can glide when the order changes
    const redraw = () => glide(() => $$('.exc', el), c => order0[+c.dataset.k], () => { $('#exl', el).innerHTML = list(); order0 = [...order]; gear(); });
    let order0 = [...order];
    $('#exl', el).addEventListener('input', e => { if (e.target.classList.contains('en')) gear(); });
    $('#exl', el).addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      w = collect(el); const k = +b.closest('.exc').dataset.k;
      if (b.dataset.mv) { const j = k + +b.dataset.mv; [w.exercises[k], w.exercises[j]] = [w.exercises[j], w.exercises[k]]; [order[k], order[j]] = [order[j], order[k]]; }
      if (b.hasAttribute('data-rmx')) { w.exercises.splice(k, 1); order.splice(k, 1); }
      redraw();
    });
    $('#addx', el).onclick = () => { w = collect(el); const prev = w.exercises[w.exercises.length - 1]; w.exercises.push({ name: '', sets: prev?.sets || 3, reps: prev?.reps || '10', rest_sec: prev?.rest_sec ?? 60, video_url: '', note: '' }); order.push(seq++); redraw(); $$('.en', el).pop().focus(); };
    const doSave = async then => {
      const d = collect(el); d.exercises = d.exercises.filter(e => e.name);
      if (!d.name) { $('#wn', el).focus(); return toast(t('need_name')); }
      if (!d.exercises.length) return toast(t('need_exercise'));
      const wid = await api.saveWorkout(d);
      toast(t('saved'));
      go(then ? `#/assign/${wid}` : '#/workouts');
    };
    $('#sv', el).onclick = () => busy($('#sv', el), () => doSave(false));
    $('#sva', el).onclick = () => busy($('#sva', el), () => doSave(true));
    if (w.id) armed($('#arc', el), async () => { await api.archiveWorkout(w.id); toast(t('removed')); go('#/workouts'); });
  } };
}

// ───────── COACH: assign ─────────
async function vAssign(wid, q) {
  const [ws, clients] = await Promise.all([api.workouts(), api.clients()]);
  const active = clients.filter(c => c.active);
  if (!ws.length) return { body: `<h1 class="h">${t('assign_workout')}</h1><div class="empty"><p>${t('no_workouts')}</p><a class="btn" href="#/edit/new">+ ${t('new_workout')}</a></div>` };
  let sel = ws.find(w => w.id === wid)?.id || ws[0].id;
  const picked = new Set(q.get('client') ? [q.get('client')] : []);
  let date = ymd(today()), repeat = 1;
  const days = Array.from({ length: 7 }, (_, k) => ymd(addDays(today(), k)));
  const back = q.get('client') ? `#/client/${q.get('client')}` : '#/workouts';
  const body = `<div class="top"><a href="${back}">${icon('back')} ${t('back')}</a><span></span></div>
    <h1 class="h">${t('assign_workout')}</h1>
    <label class="lbl" for="aw">${t('workout')}</label>
    <select class="fld" id="aw">${ws.map(w => `<option value="${w.id}" ${w.id === sel ? 'selected' : ''}>${esc(w.name)} (${w.exercises.length})</option>`).join('')}</select>
    <div class="lbl">${t('send_to')}</div><div class="chips" id="who"></div>
    <div class="lbl">${t('on')}</div><div class="chips" id="day"></div>
    <input class="fld" type="date" id="other" value="${date}" aria-label="${t('other_date')}" style="margin-top:8px">
    <div class="lbl">${t('repeat')}</div><div class="chips" id="rep"></div>
    <p class="hi" id="sum"></p>
    <button type="button" class="btn" id="send"></button>`;
  return { body, after: el => {
    // the chips are made once; after that only their state changes, so the colour can fade
    const paintChips = () => {
      const on = (b, v) => { b.classList.toggle('on', v); if (b.dataset.c) b.setAttribute('aria-pressed', v); };
      $$('#who [data-c]', el).forEach(b => on(b, picked.has(b.dataset.c)));
      $$('#day [data-d]', el).forEach(b => on(b, b.dataset.d === date));
      $$('#rep [data-r]', el).forEach(b => on(b, +b.dataset.r === repeat));
    };
    const makeChips = () => {
      $('#who', el).innerHTML = active.length ? active.map(c => `<button type="button" class="chip ${picked.has(c.id) ? 'on' : ''}" data-c="${c.id}" aria-pressed="${picked.has(c.id)}">${esc(c.full_name)}</button>`).join('') + (active.length > 1 ? `<button type="button" class="chip" data-all>${t('everyone')}</button>` : '') : `<p class="hi">${t('no_clients')}</p>`;
      $('#day', el).innerHTML = days.map(d => `<button type="button" class="chip ${d === date ? 'on' : ''}" data-d="${d}">${esc(relDay(d))}</button>`).join('');
      $('#rep', el).innerHTML = [1, 4, 8].map(n => `<button type="button" class="chip ${n === repeat ? 'on' : ''}" data-r="${n}">${n === 1 ? t('just_once') : t('weekly_x', { n })}</button>`).join('');
    };
    const draw = () => {
      paintChips();
      $('#other', el).value = date;
      const k = picked.size;
      $('#send', el).textContent = k ? t('send_n', { n: k }) : t('pick_client');
      $('#send', el).disabled = !k;
      $('#sum', el).textContent = k ? t('summary', { n: k * repeat, d: relDay(date) }) : '';
    };
    makeChips(); draw();
    $('#aw', el).onchange = e => { sel = e.target.value; };
    $('#who', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-all')) { const all = picked.size === active.length; picked.clear(); if (!all) active.forEach(c => picked.add(c.id)); } else picked.has(b.dataset.c) ? picked.delete(b.dataset.c) : picked.add(b.dataset.c); draw(); };
    $('#day', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; date = b.dataset.d; draw(); };
    $('#rep', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; repeat = +b.dataset.r; draw(); };
    $('#other', el).onchange = e => { if (e.target.value) { date = e.target.value; draw(); } };
    $('#send', el).onclick = () => busy($('#send', el), async () => {
      const dates = Array.from({ length: repeat }, (_, k) => ymd(addDays(parse(date), k * 7)));
      await api.assign(sel, [...picked], dates);
      toast(t('sent'));
      go(q.get('client') ? `#/client/${q.get('client')}` : '#/clients');
    });
  } };
}

// ───────── start ─────────
// ───────── anonymous usage statistics (Umami) ─────────
// Screens by name and a few actions; never IDs, emails, codes or anything typed. Off in demo mode.
const EVENT = { deleteClient: 'client-deleted', saveSet: 'set-logged', complete: 'workout-finished', invite: 'client-invited', assign: 'workout-assigned', saveWorkout: 'workout-saved',
  archiveWorkout: 'workout-archived', setLibFav: 'library-favorite', deleteAssignment: 'assignment-removed', moveAssignment: 'assignment-moved', updateClient: 'client-updated', updateMe: 'profile-updated', removeInvite: 'invite-removed', signOut: 'logged-out' };
const trackQ = [];
function track(name, data) {
  if (api && api.demo) return;
  const send = () => { try { if (typeof name === 'function') umami.track(name); else umami.track(name, data); } catch (e) {} };
  if (window.umami) send(); else trackQ.push(send);
}
(function waitUmami(n) { if (window.umami) { trackQ.splice(0).forEach(f => f()); } else if (n < 40) setTimeout(() => waitUmami(n + 1), 250); })(0);
function trackScreen(name) {
  const role = S.me ? S.me.role : 'guest';
  track(p => ({ ...p, url: '/app/' + name, title: 'App: ' + name, referrer: '' }));
  if (name !== 'login') track('app-screen', { screen: name, role });
}
window.appTrack = name => { if (EVENT[name]) track(EVENT[name], { role: S.me ? S.me.role : 'guest' }); };

function stepIn(el) { if (!el || REDUCE) return; el.classList.remove('step-in'); void el.offsetWidth; el.classList.add('step-in'); }
// Keep the app at a fixed size: no pinch or double-tap zoom (iPhone ignores the page setting for this)
['gesturestart', 'gesturechange'].forEach(ev => document.addEventListener(ev, e => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => { if (e.touches && e.touches.length > 1) e.preventDefault(); }, { passive: false });

async function boot() {
  // Ask the phone to keep this app's saved data (logins) even when storage runs low
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persisted().then(p => p || navigator.storage.persist()).catch(() => {}); } catch (e) {}
  S.lang = !ARABIC ? 'en' : store.get('lang') || ((navigator.language || '').startsWith('ar') ? 'ar' : 'en');
  applyLang();
  api = window.makeApi(window.APP_CONFIG || {});
  if (!api) {
    $('#app').innerHTML = `<main class="main"><div class="empty"><h2>${t('error_title')}</h2><p>${t('err_offline')}</p><button class="btn" type="button" onclick="location.reload()">${t('retry')}</button></div></main>`;
    return;
  }
  api.onSignOut(() => { forgetMe(); if (S.me) { S.me = null; vLogin(); } });
  window.addEventListener('hashchange', route);
  try {
    const session = await api.session();
    if (!session) { forgetMe(); return vLogin(); }
    const saved = savedMe(session.user?.id);
    if (saved) { S.me = saved; route(); loadMe().catch(e => console.error(e)); return; }   // instant open, then double-check
    await loadMe();
  } catch (e) { console.error(e); vLogin(niceErr(e)); }
}
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
boot();
})();
