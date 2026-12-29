import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { start } from './start.ts';

const url = process.env.DATABASE_URL;
if (!url) { console.error('Set DATABASE_URL in .env. See .env.example.'); process.exit(1); }
const app = await start(url, false), port = Number(process.env.PORT ?? 8808);
app.use('/*', serveStatic({ root: './dist' }));
app.get('/*', serveStatic({ path: './dist/index.html' }));
serve({ fetch: app.fetch, port, hostname: process.env.HOST ?? '127.0.0.1' }, () => console.log(`Dakhila is at http://127.0.0.1:${port}`));
