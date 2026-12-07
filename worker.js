// Narayani Home Foods – serves the app and stores its data in a Cloudflare D1 database.
// Secret needed: APP_PASSWORD   Bindings needed: DB (D1) and ASSETS (static files)
const CHUNK = 400000;
let ready = false;

const json = (o, status = 200) =>
  new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

async function setup(env) {
  if (ready) return;
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS chunks (i INTEGER PRIMARY KEY, d TEXT NOT NULL)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY, v TEXT NOT NULL)'),
  ]);
  ready = true;
}

function same(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

async function api(req, env) {
  if (!env.APP_PASSWORD) return json({ error: 'APP_PASSWORD secret is not set' }, 500);
  if (!same(req.headers.get('x-nhf-key') || '', env.APP_PASSWORD)) return json({ error: 'unauthorized' }, 401);
  await setup(env);
  const row = await env.DB.prepare("SELECT v FROM meta WHERE k='ts'").first();
  const ts = row ? Number(row.v) : 0;

  if (req.method === 'GET') {
    if (!ts) return json({ ts: 0, data: null });
    const { results } = await env.DB.prepare('SELECT d FROM chunks ORDER BY i').all();
    return json({ ts, data: results.map((r) => r.d).join('') });
  }

  if (req.method === 'PUT') {
    let body;
    try { body = await req.json(); } catch { return json({ error: 'bad json' }, 400); }
    if (typeof body.data !== 'string' || body.data.length < 2) return json({ error: 'no data' }, 400);
    if (Number(body.base || 0) !== ts) return json({ error: 'conflict', ts }, 409);
    const now = Math.max(Date.now(), ts + 1);
    const stmts = [env.DB.prepare('DELETE FROM chunks')];
    for (let i = 0, n = 0; i < body.data.length; i += CHUNK, n++)
      stmts.push(env.DB.prepare('INSERT INTO chunks (i, d) VALUES (?, ?)').bind(n, body.data.slice(i, i + CHUNK)));
    stmts.push(env.DB.prepare("INSERT INTO meta (k, v) VALUES ('ts', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(String(now)));
    await env.DB.batch(stmts);
    return json({ ts: now });
  }
  return json({ error: 'method not allowed' }, 405);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/api/db') {
      try { return await api(req, env); } catch (e) { return json({ error: String(e && e.message || e) }, 500); }
    }
    return env.ASSETS.fetch(req);
  },
};
