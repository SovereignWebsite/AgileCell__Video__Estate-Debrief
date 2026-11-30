// Preview scene components in Chromium: node tools/film/preview.mjs <estate.json> <out-dir> <id[@t,...]> ...
// Serves tools/film with the given estate.json as /estate.json, renders each component at each t in 16:9 and 9:16,
// writes PNGs. For checking scenes before a build; not part of the site.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)(process.env.PW || 'playwright');
import { createServer } from 'node:http';
import { readFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, extname, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), [data, out, ...specs] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const types = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html', '.svg': 'image/svg+xml' };
const srv = createServer((q, r) => {
  const u = decodeURI(q.url.split('?')[0]);
  // the kit reads ../../estate.json from lab/ed-kit/, i.e. /estate.json at this root's parent: serve it at both
  if (u.endsWith('/estate.json')) { r.writeHead(200, { 'content-type': 'application/json' }); return r.end(readFileSync(data)); }
  if (u === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html><canvas id=c></canvas>'); }
  const f = join(here, u.replace(/^\/x\//, '/')); if (!existsSync(f)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f));
}).listen(0);
const port = srv.address().port, b = await chromium.launch(), p = await b.newPage();
p.on('console', (m) => m.type() === 'error' && console.error('console:', m.text()));
p.on('pageerror', (e) => console.error('pageerror:', e.message));
await p.goto(`http://localhost:${port}/`);
for (const spec of specs) {
  const [id, ts = '0,3,8'] = spec.split('@');
  for (const [W, H] of [[1280, 720], [720, 1280]]) for (const t of ts.split(',').map(Number)) {
    await p.evaluate(async ({ id, W, H, t }) => {
      const m = await import(`/x/lab/${id}/scene.js`), cv = document.getElementById('c'); cv.width = W; cv.height = H;
      const s = await m.create({ canvas: cv, THREE: {}, reduced: false }); s.render(t, W, H);
    }, { id, W, H, t });
    const el = await p.$('#c'); await el.screenshot({ path: join(out, `${id}-${W}x${H}-t${t}.png`) });
  }
}
await b.close(); srv.close(); console.log('previews in', resolve(out));
