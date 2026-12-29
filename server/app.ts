import { Hono, type Context } from 'hono';
import { getCookie, setCookie } from 'hono/cookie';
import * as act from './actions.ts';
import type { ClaudeWriter } from './claude.ts';
import type { Store, Tx } from './store.ts';

export function createApp(store: Store, options: { secure?: boolean; claude?: ClaudeWriter } = {}) {
  const app = new Hono<{ Variables: { ws: string } }>();
  app.onError((e, c) => {
    if (e instanceof act.Problem) return c.json({ error: e.message }, e.status);
    console.error(e);
    return c.json({ error: 'Something went wrong here. Try again.' }, 500);
  });
  app.use('/api/*', async (c, next) => {
    // Browsers say where a request came from. Changes must come from this site.
    const from = c.req.header('sec-fetch-site');
    if (c.req.method !== 'GET' && from && from !== 'same-origin') return c.json({ error: 'Open the demo from its own page.' }, 403);
    if (Number(c.req.header('content-length') ?? 0) > 20_000) return c.json({ error: 'That is too long.' }, 413);
    c.header('Cache-Control', 'no-store');
    await next();
  });
  app.get('/api/health', (c) => c.json({ ok: true }));
  app.post('/api/enter', async (c) => {
    const old = getCookie(c, 'dakhila');
    const fresh = (await body(c)).fresh === true;
    const ws = !fresh && old && (await store.exists(old)) ? old : await store.create();
    setCookie(c, 'dakhila', ws, { httpOnly: true, sameSite: 'Lax', secure: options.secure, path: '/', maxAge: 86_400 });
    return c.json({ ok: true });
  });
  app.use('/api/*', async (c, next) => {
    const ws = getCookie(c, 'dakhila');
    if (!ws || !(await store.exists(ws))) return c.json({ error: 'Open the demo first.' }, 401);
    c.set('ws', ws);
    await next();
  });
  app.get('/api/state', async (c) => c.json({ ...(await store.state(c.get('ws'))), writer: options.claude ? 'claude' : 'rules' }));
  type C = Context<{ Variables: { ws: string } }>;
  const change = (path: string, work: (tx: Tx, input: Record<string, unknown>, id: string) => Promise<unknown>) =>
    app.post(path, async (c: C) => { const input = await body(c); return c.json((await store.write(c.get('ws'), (tx) => work(tx, input, c.req.param('id') ?? ''))) ?? { ok: true }); });
  change('/api/follow-ups', (tx) => act.writeFollowUps(tx));
  change('/api/messages/:id/approve', (tx, i, id) => act.approve(tx, id, i.body));
  change('/api/messages/:id/skip', (tx, _, id) => act.skip(tx, id));
  change('/api/students/:id/message', (tx, i, id) => act.counsellorSays(tx, id, i.body));
  change('/api/students/:id', (tx, i, id) => act.updateStudent(tx, id, i));
  change('/api/ads', (tx, i) => act.createAd(tx, i.reason, i.lang));
  change('/api/ads/:id/status', (tx, i, id) => act.moveAd(tx, id, i.status));
  change('/api/ads/:id', (tx, i, id) => act.editAd(tx, id, i));
  change('/api/day', (tx) => act.playDay(tx));
  change('/api/chat', (tx, i) => act.chat(tx, i, options.claude));
  app.all('/api/*', (c) => c.json({ error: 'There is nothing here.' }, 404));
  return app;
}
async function body(c: Context): Promise<Record<string, unknown>> {
  try { const x = await c.req.json(); return x && typeof x === "object" && !Array.isArray(x) ? (x as Record<string, unknown>) : {}; } catch { return {}; }
}
