// Render any built version of the film to an MP4, frame by frame, from the real player:
//   node tools/render-mp4.mjs v0.10 [--w 1920 --h 1080] [--fps 30] [--from 0 --to <end>] [--out file.mp4] [--audio]
// It serves site/ locally, opens /video/<version>/ in Chromium, sizes the player's canvas, steps the player to each
// frame's time (go(t) waits for the scenes around t) and pipes a screenshot of the canvas to ffmpeg (H.264, yuv420p).
// With --audio, the scenes' voice clips (scene.audio in scenes.json) are laid at each scene's start.
// The MP4 never goes into git (no file over 2 MB): put it in a GitHub Release (RELEASES.md) or the vault.
// By cl-1.productions.estate-debrief. Needs Playwright's Chromium and ffmpeg.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname, dirname, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || 'playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), site = join(root, 'site');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const version = args[0]; if (!/^v\d+\.\d+$/.test(version || '')) { console.error('usage: node tools/render-mp4.mjs v0.10 [--w 1920 --h 1080] [--fps 30] [--out file.mp4] [--audio]'); process.exit(2); }
const W = +opt('--w', 1920), H = +opt('--h', 1080), fps = +opt('--fps', 30), withAudio = args.includes('--audio');
const out = resolve(opt('--out', join(root, 'renders', `estate-debrief-${version}-${W}x${H}.mp4`))); mkdirSync(dirname(out), { recursive: true });
const types = { '.js': 'text/javascript', '.json': 'application/json', '.html': 'text/html', '.svg': 'image/svg+xml', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg' };
const srv = createServer((q, r) => { let f = join(site, decodeURI(q.url.split('?')[0])); if (existsSync(f) && statSync(f).isDirectory()) f = join(f, 'index.html'); if (!existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' }); r.end(readFileSync(f)); }).listen(0);
const port = srv.address().port;
const P = JSON.parse(readFileSync(join(site, 'video', version, 'scenes.json'), 'utf8'));
const starts = []; let total = 0; for (const s of P.scenes) { starts.push(total); total += s.seconds; }
const from = +opt('--from', 0), to = Math.min(total, +opt('--to', total)), n = Math.round((to - from) * fps);

const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: W, height: H } });
p.on('pageerror', (e) => console.error('pageerror:', e.message));
await p.goto(`http://localhost:${port}/video/${version}/`);
await p.waitForFunction(() => document.querySelector('[data-player]')?.dataset.ready === '1', null, { timeout: 60000 });
await p.evaluate(({ W, H }) => { const a = document.querySelector('[data-player]').__player; a.size(W, H); const cv = document.querySelector('.stage canvas'); Object.assign(cv.style, { position: 'fixed', left: '0', top: '0', width: W + 'px', height: H + 'px', maxWidth: 'none', maxHeight: 'none', zIndex: '99999', margin: '0' }); }, { W, H });
const canvas = await p.$('.stage canvas');

// audio: one input per scene clip, delayed to the scene's start, mixed
const clips = withAudio ? P.scenes.map((s, i) => (s.audio ? { file: join(site, 'video', version, s.audio), at: starts[i] - from } : null)).filter((x) => x && existsSync(x.file) && x.at >= 0) : [];
const ff = ['-y', '-f', 'image2pipe', '-framerate', String(fps), '-i', '-'];
clips.forEach((c) => ff.push('-i', c.file));
if (clips.length) ff.push('-filter_complex', clips.map((c, i) => `[${i + 1}:a]adelay=${Math.round(c.at * 1000)}|${Math.round(c.at * 1000)}[a${i}]`).join(';') + ';' + clips.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${clips.length}:normalize=0[aout]`, '-map', '0:v', '-map', '[aout]', '-c:a', 'aac', '-b:a', '160k');
ff.push('-vf', `scale=${W}:${H}`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'medium', '-movflags', '+faststart', '-t', String(to - from), out);
const enc = spawn('ffmpeg', ff, { stdio: ['pipe', 'ignore', 'inherit'] });
const t0 = Date.now();
for (let k = 0; k < n; k++) {
  const t = from + k / fps;
  await p.evaluate(async (t) => { const a = document.querySelector('[data-player]').__player; await a.go(t); }, t);
  const buf = await p.screenshot({ type: 'jpeg', quality: 92, clip: { x: 0, y: 0, width: W, height: H } });
  if (!enc.stdin.write(buf)) await new Promise((r) => enc.stdin.once('drain', r));
  if (k % (fps * 10) === 0) console.log(`${(t).toFixed(0)} s of ${to.toFixed(0)} (${Math.round((Date.now() - t0) / 1000)} s elapsed)`);
}
enc.stdin.end(); await new Promise((r) => enc.on('close', r));
await b.close(); srv.close();
console.log(`wrote ${out} (${(statSync(out).size / 1e6).toFixed(1)} MB, ${n} frames, ${W}x${H} at ${fps} fps${clips.length ? `, ${clips.length} voice clips` : ', no audio'})`);
