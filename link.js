// One tank on several devices. The tank is packed and locked here with a long secret, and only then sent to the online storage (sync/worker.js).
// A new device gets that secret through a short manage code, which works once and for ten minutes.
// One device plays at a time: the one opened last. The others stop until they are opened again.
import * as R from './tank-rules.js';

const HOME = 'https://sync.boredoms.id/', KEY = `${R.KEY}-link`, KEPT = `${R.KEY}-kept`, MODE = R.TEST ? 'playtest' : 'tank';
const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // no I, L, O or U, which are easy to mix up
const EVERY = 20000, SOON = 2500;

const read = k => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); return true; } catch { return false; } };
const random = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => LETTERS[b % 32]).join('');
const good = (s, n) => typeof s === 'string' && s.length === n && [...s].every(c => LETTERS.includes(c));
// Accepts a short code with or without the dash, and in small letters.
export const tidy = text => { const s = String(text).toUpperCase().replace(/[IL]/g, '1').replace(/O/g, '0').replace(/[\s-]/g, ''); return good(s, 6) ? s : ''; };

const sum = async text => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
const keys = new Map();
async function keyOf(code) {
  if (!keys.has(code)) keys.set(code, { id: [...await sum(`boredom ${MODE} id ${code}`)].map(b => b.toString(16).padStart(2, '0')).join(''), lock: await crypto.subtle.importKey('raw', await sum(`boredom ${MODE} lock ${code}`), 'AES-GCM', false, ['encrypt', 'decrypt']) });
  return keys.get(code);
}
const through = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
async function pack(text, lock) {
  const iv = crypto.getRandomValues(new Uint8Array(12)), shut = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, lock, await through(new TextEncoder().encode(text), new CompressionStream('gzip')))), all = new Uint8Array(12 + shut.length);
  all.set(iv); all.set(shut, 12); let s = ''; for (let i = 0; i < all.length; i += 8192) s += String.fromCharCode(...all.subarray(i, i + 8192)); return btoa(s);
}
async function unpack(body, lock) {
  const all = Uint8Array.from(atob(body), c => c.charCodeAt(0));
  return new TextDecoder().decode(await through(new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.subarray(0, 12) }, lock, all.subarray(12))), new DecompressionStream('gzip')));
}
async function call(code, method, { query = '', data, leaving, kind = 'tank' } = {}) {
  const { id } = await keyOf(code), body = data && JSON.stringify(data);
  const r = await fetch(`${HOME}${kind}/${id}${query}`, { method, body, cache: 'no-store', referrerPolicy: 'no-referrer', ...body && { headers: { 'Content-Type': 'application/json' } }, ...leaving && (body?.length ?? 0) < 60000 && { keepalive: true }, signal: AbortSignal.timeout(8000) });
  return { status: r.status, ...await r.json().catch(() => ({})) };
}

// onPark: another device took over. onEnd: the online copy was removed. onChange: the status line changed.
export function makeLink({ onPark, onEnd, onChange }) {
  let parked = false, asking = false, live = false, fresh = false, edits = 0, sentAt = 0, soon = 0, line = Promise.resolve(), ok = true;
  const get = () => { try { const s = JSON.parse(read(KEY)); return s && good(s.code, 16) && Number.isInteger(s.v) ? s : null; } catch { return null; } };
  const set = more => write(KEY, more === null ? null : JSON.stringify({ ...get(), ...more }));
  const status = good => { ok = good; if (good) sentAt = Date.now(); onChange(); };
  const next = act => line = line.then(act, act);
  const end = () => { set(null); onEnd(); };

  async function send(leaving) {
    const s = get(); if (!s || parked || asking) return false;
    const at = edits; fresh = false;
    try {
      const body = await pack(R.text(), (await keyOf(s.code)).lock);
      for (let go = 0, v = s.v; go < 2; go++) {
        const r = await call(s.code, 'PUT', { data: { v, by: s.me, body }, leaving });
        if (r.status === 200) { set({ v: r.v, ...at === edits && { dirty: false } }); status(true); return true; }
        if (r.status === 410) { end(); return false; }
        if (r.status === 404) { v = 0; continue; } // it ran out after a year
        if (r.status === 409 && (r.by === s.me)) { v = r.v; continue; } // the answer to an earlier save got lost, or another tab of this browser saved
        if (r.status === 409) { parked = true; onPark(); return false; }
        break;
      }
    } catch { /* no connection: it goes with the next try */ }
    fresh = true; status(false); return false;
  }
  async function look() {
    const s = get(); if (!s || parked || asking) return;
    try { const r = await call(s.code, 'GET', { query: `?v=${s.v}` }); if (r.status === 410) return end(); if (r.status === 404) return send(); if (r.status !== 200) return status(false); if (r.v !== get()?.v && r.by !== s.me) { parked = true; onPark(); } else status(true); } catch { status(false); }
  }
  setInterval(() => { if (live && !document.hidden && get() && !parked && !asking) next(fresh || !ok ? () => send() : look); }, EVERY);
  addEventListener('online', () => { if (live && get()) next(() => send()); });
  // Every save of the tank passes here. quiet: only time went by. Those, and saves that no tap or key led to, are no loss if another device goes on.
  let touched = 0; for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => { touched = Date.now(); }, { passive: true, capture: true });
  R.onSave.call = quiet => { if (!live || parked || !get()) return; fresh = true; if (quiet || Date.now() - touched > 5000) return; edits++; if (!get().dirty) set({ dirty: true }); clearTimeout(soon); soon = setTimeout(() => next(() => send()), SOON); };

  const link = {
    get on() { return !!get(); }, get code() { return get()?.code ?? ''; }, get good() { return ok; }, get sentAt() { return sentAt; }, get kept() { return read(KEPT); },
    live(on) { live = on; },
    // Brings the newest tank to this device. Answers 'same', 'new', 'off' or 'gone', or the other tank if both were played apart.
    enter: () => next(async () => {
      const s = get(); if (!s) return 'same'; parked = false;
      try {
        const r = await call(s.code, 'GET', { query: `?v=${s.v}` });
        if (r.status === 410) { end(); return 'gone'; }
        if (r.status === 404) { set({ v: 0 }); fresh = true; return 'same'; }
        if (r.status !== 200) { status(false); return 'off'; }
        status(true); fresh = true; if (r.v === s.v) return 'same';
        if (r.by === s.me) { set({ v: r.v }); return 'same'; }
        const text = await unpack(r.body, (await keyOf(s.code)).lock);
        if (s.dirty) { asking = true; return { text, v: r.v, code: s.code }; }
        if (!R.take(text)) { status(false); return 'off'; }
        set({ v: r.v, dirty: false }); return 'new';
      } catch { status(false); return 'off'; }
    }),
    save: leaving => { clearTimeout(soon); return next(() => fresh || get()?.dirty ? send(leaving) : true); },
    async start() { set({ code: random(16), v: 0, me: random(12).toLowerCase(), dirty: false }); const done = await next(() => send()); if (!done) set(null); return done; },
    // Makes a short code for a new device. Answers the code and when it ends, or null.
    async invite() {
      const { code } = link; if (!code) return null;
      try { for (let go = 0; go < 3; go++) { const short = random(6), r = await call(short, 'PUT', { kind: 'pair', data: { body: await pack(code, (await keyOf(short)).lock) } }); if (r.status === 200) return { code: `${short.slice(0, 3)}-${short.slice(3)}`, until: r.until }; if (r.status !== 409) return null; } } catch { /* no connection */ }
      return null;
    },
    // Uses a short code up, and brings the tank behind it without changing anything here.
    async find(short) {
      let code; try { const r = await call(short, 'POST', { kind: 'pair' }); if (r.status !== 200) return r.status === 404 ? 'none' : r.status === 429 ? 'many' : 'off'; code = await unpack(r.body, (await keyOf(short)).lock); } catch { return 'off'; }
      if (!good(code, 16)) return 'none'; if (code === link.code) return 'same';
      try { const r = await call(code, 'GET'); if (r.status !== 200) return r.status === 404 || r.status === 410 ? 'none' : 'off'; return { code, v: r.v, text: await unpack(r.body, (await keyOf(code)).lock) }; } catch { return 'off'; }
    },
    // Settles which of two tanks goes on. The other one is kept on this device.
    async pick(other, mine) {
      const was = R.text(); if (!mine && !R.take(other.text)) return false;
      if (R.glance(mine ? other.text : was)?.played) write(KEPT, mine ? other.text : was);
      asking = false; parked = false; live = true; set({ code: other.code, v: other.v, me: get()?.me ?? random(12).toLowerCase(), dirty: false }); fresh = true; await next(() => send()); return true;
    },
    swap() { const kept = read(KEPT), was = R.text(); if (!kept || !R.take(kept)) return false; write(KEPT, was); R.save(); return true; },
    stop() { clearTimeout(soon); parked = asking = false; set(null); },
    async remove() { const { code } = link; try { if ((await next(() => call(code, 'DELETE'))).status !== 200) return false; } catch { return false; } link.stop(); return true; },
  };
  return link;
}
