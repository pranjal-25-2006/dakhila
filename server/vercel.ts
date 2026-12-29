import { getRequestListener } from '@hono/node-server';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { start } from './start.ts';

let ready: Promise<ReturnType<typeof getRequestListener>> | undefined;
export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const fail = (status: number, error: string) => { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error })); };
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) return fail(503, 'No database is connected yet. Add Neon to this project in Vercel under Storage, then redeploy.');
  try {
    // Started once per copy of the function. A failed start is tried again on the next request.
    ready ??= start(url, true).then((app) => getRequestListener(app.fetch)).catch((e) => { ready = undefined; throw e; });
    await (await ready)(req, res);
  } catch (e) { console.error(e); fail(500, 'The demo could not start. Try again in a moment.'); }
}
