// Keeps linked tanks online, so one tank can be played on several devices. Runs as a Cloudflare Worker with a D1 database.
// What arrives here is already locked with the player's code (see link.js). This side only knows a hash of that code.
// A short code for a new device works once and for ten minutes. It only opens a small locked note that holds the long secret of the tank.
const PAIR = 10 * 60e3, YEAR = 366 * 864e5, MOST_BYTES = 400_000, MOST_TANKS = 20_000;
const OURS = o => o === 'https://tools.boredoms.id' || o === 'https://boredom-pdf.vercel.app' || /^https:\/\/boredom-[a-z0-9-]+-boredoms888\.vercel\.app$/.test(o);
const say = (status, data, origin) => new Response(data ? JSON.stringify(data) : null, { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin', ...OURS(origin) && { 'Access-Control-Allow-Origin': origin, 'Access-Control-Allow-Methods': 'GET, PUT, POST, DELETE', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' } } });

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') ?? '', url = new URL(request.url), id = url.pathname.match(/^\/tank\/([0-9a-f]{64})$/)?.[1], out = (status, data) => say(status, data, origin);
    if (!OURS(origin)) return out(403, { error: 'origin' });
    if (request.method === 'OPTIONS') return out(204);
    const pair = url.pathname.match(/^\/pair\/([0-9a-f]{64})$/)?.[1];
    if (!id && !pair) return out(404, { error: 'path' });
    const who = request.headers.get('CF-Connecting-IP') ?? '';
    if (env.CALLS && !(await env.CALLS.limit({ key: who })).success) return out(429, { error: 'slow down' });
    try {
      if (pair) {
        // Few tries a minute per visitor, so nobody finds a tank by trying codes.
        if (env.TRIES && !(await env.TRIES.limit({ key: who })).success) return out(429, { error: 'slow down' });
        const old = Date.now() - PAIR;
        if (request.method === 'POST') { const row = await env.DB.prepare('DELETE FROM pairs WHERE id = ? RETURNING body, at').bind(pair).first(); return row && row.at > old ? out(200, { body: row.body }) : out(404, { error: 'none' }); }
        if (request.method !== 'PUT') return out(405, { error: 'method' });
        const text = await request.text(); let body; try { ({ body } = JSON.parse(text)); } catch { return out(400, { error: 'json' }); }
        if (typeof body !== 'string' || !/^[A-Za-z0-9+/=]{40,400}$/.test(body)) return out(400, { error: 'fields' });
        const done = await env.DB.prepare('INSERT INTO pairs (id, body, at) VALUES (?1, ?2, ?3) ON CONFLICT (id) DO UPDATE SET body = ?2, at = ?3 WHERE at <= ?4').bind(pair, body, Date.now(), old).run();
        return done.meta.changes ? out(200, { until: Date.now() + PAIR }) : out(409, { error: 'taken' });
      }
      if (request.method === 'GET') {
        const row = await env.DB.prepare('SELECT v, device, body FROM tanks WHERE id = ?').bind(id).first();
        if (!row) return out(404, { error: 'none' });
        if (row.body === null) return out(410, { error: 'gone' });
        return out(200, { v: row.v, by: row.device, ...String(row.v) !== url.searchParams.get('v') && { body: row.body } });
      }
      if (request.method === 'PUT') {
        if (+request.headers.get('Content-Length') > MOST_BYTES) return out(413, { error: 'size' });
        const text = await request.text(); if (text.length > MOST_BYTES) return out(413, { error: 'size' });
        let sent; try { sent = JSON.parse(text); } catch { return out(400, { error: 'json' }); }
        const { v, by, body } = sent ?? {};
        if (!Number.isInteger(v) || v < 0 || !/^[0-9a-z]{8,32}$/.test(by) || typeof body !== 'string' || !/^[A-Za-z0-9+/=]{40,}$/.test(body)) return out(400, { error: 'fields' });
        if (v === 0 && env.STARTS && !(await env.STARTS.limit({ key: who })).success) return out(429, { error: 'slow down' });
        // Only the device that knows the newest version may write, so one device never covers the work of another.
        const done = v === 0
          ? await env.DB.prepare('INSERT INTO tanks (id, v, device, body, at) SELECT ?1, 1, ?2, ?3, ?4 WHERE (SELECT count(*) FROM tanks) < ?5 ON CONFLICT (id) DO NOTHING').bind(id, by, body, Date.now(), MOST_TANKS).run()
          : await env.DB.prepare('UPDATE tanks SET v = v + 1, device = ?2, body = ?3, at = ?4 WHERE id = ?1 AND v = ?5 AND body IS NOT NULL').bind(id, by, body, Date.now(), v).run();
        if (done.meta.changes) return out(200, { v: v + 1 });
        const row = await env.DB.prepare('SELECT v, device, body IS NULL AS gone FROM tanks WHERE id = ?').bind(id).first();
        return !row ? out(v ? 404 : 507, { error: v ? 'none' : 'full' }) : row.gone ? out(410, { error: 'gone' }) : out(409, { v: row.v, by: row.device });
      }
      // A removed tank leaves an empty row, so the other devices learn that the link has ended.
      if (request.method === 'DELETE') { await env.DB.prepare('UPDATE tanks SET body = NULL, at = ? WHERE id = ?').bind(Date.now(), id).run(); return out(200, { done: true }); }
      return out(405, { error: 'method' });
    } catch { return out(503, { error: 'busy' }); }
  },
  // Once a day: old codes, and tanks that nobody opened for a year, go.
  async scheduled(_, env) { await env.DB.prepare('DELETE FROM pairs WHERE at < ?').bind(Date.now() - PAIR).run(); await env.DB.prepare('DELETE FROM tanks WHERE at < ?').bind(Date.now() - YEAR).run(); },
};
