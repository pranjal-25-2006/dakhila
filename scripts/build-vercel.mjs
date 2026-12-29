// Writes the site in Vercel's Build Output format: the pages as static files and the API as one function.
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

const out = '.vercel/output', fn = `${out}/functions/api.func`;
await rm(out, { recursive: true, force: true });
await mkdir(fn, { recursive: true });
await cp('dist', `${out}/static`, { recursive: true });
await build({
  entryPoints: ['server/vercel.ts'], outfile: `${fn}/index.mjs`, bundle: true, platform: 'node', format: 'esm', target: 'node24', legalComments: 'none', external: ['pg-native'],
  banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url), __filename = import.meta.filename, __dirname = import.meta.dirname;" },
});
// Singapore, beside the database.
await writeFile(`${fn}/.vc-config.json`, JSON.stringify({ runtime: 'nodejs24.x', handler: 'index.mjs', launcherType: 'Nodejs', shouldAddHelpers: false, maxDuration: 60, regions: ['sin1'] }, null, 2));
const headers = {
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; frame-ancestors 'none'; base-uri 'none'",
  'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'Strict-Transport-Security': 'max-age=31536000',
};
await writeFile(`${out}/config.json`, JSON.stringify({ version: 3, routes: [
  { src: '/api(/.*)?', dest: '/api' },
  { src: '/assets/(.*)', headers: { 'Cache-Control': 'public, max-age=31536000, immutable' }, continue: true },
  { src: '/(.*)', headers, continue: true },
  { handle: 'filesystem' },
  { src: '/(.*)', dest: '/index.html' },
] }, null, 2));
console.log(`Wrote ${out}`);
