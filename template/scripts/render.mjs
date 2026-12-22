// still: node render.mjs still <shot.html> <second> <out.jpg>
// shot:  node render.mjs shot  <shot.html> <out.mp4> <lenSeconds> [timeScale]
// Frame = window.__draw(t,q) dari shot html (deterministik), viewport 540x960 dpr 2 -> canvas 1080x1920.
// timeScale < 1 memperlambat shot tanpa duplikasi frame (0.646: 5 dtk jadi 7.74 dtk).
// Butuh: REMOTION_BROWSER_PATH (Chrome resmi) + puppeteer-core dari tools produksi + ffmpeg.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { writeFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const P = process.env.P || '';
const paths = [
  process.cwd(),
  ...(P ? [`${P}/tools/hf/node_modules`, `${P}/tools/hf`, `${P}/templates/remotion`, `${P}/node_modules`] : []),
  `${process.env.APPDATA || ''}/npm/node_modules`,
  '/usr/lib/node_modules',
].filter(p => p && existsSync(p));
let pptr;
try { pptr = require.resolve('puppeteer-core', { paths }); }
catch { throw new Error(`puppeteer-core tidak ditemukan; dicek: ${paths.join(', ')}`); }
const { default: puppeteer } = await import(pathToFileURL(pptr).href);

const chrome = process.env.REMOTION_BROWSER_PATH || process.env.CHROME;
assert.ok(chrome && existsSync(chrome), 'REMOTION_BROWSER_PATH tidak valid');
const [mode, html, a, b, sc] = process.argv.slice(2);
assert.ok(mode === 'still' || mode === 'shot', 'mode: still | shot');
assert.ok(html && existsSync(html), `shot html tidak ada: ${html}`);

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: [
    '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    '--allow-file-access-from-files', '--hide-scrollbars', '--mute-audio',
    '--disable-background-networking', '--no-first-run',
  ],
});
const page = await browser.newPage();
await page.setViewport({ width: 540, height: 960, deviceScaleFactor: 2 });
const errs = [];
page.on('pageerror', e => errs.push(e.message));
await page.goto(pathToFileURL(html).href, { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => typeof window.__draw === 'function', { timeout: 120000 });
await page.evaluate(() => { window.__manual = 1; });

const frame = async t => {
  const d = await page.evaluate(te => window.__draw(te, 0.92), t);
  assert.ok(d && d.startsWith('data:image/jpeg'), `__draw(${t}) bukan JPEG`);
  return Buffer.from(d.split(',')[1], 'base64');
};
const done = async () => {
  await browser.close();
  assert.deepEqual(errs, [], `error di halaman: ${errs.join(' | ')}`);
};

if (mode === 'still') {
  const t = Number(a), out = b;
  assert.ok(Number.isFinite(t) && out, 'pakai: still <shot.html> <detik> <out.jpg>');
  const jpg = await frame(t);
  assert.ok(jpg[0] === 0xff && jpg[1] === 0xd8, 'JPEG rusak');
  writeFileSync(out, jpg);
  await done();
  console.log(`still ${t}s -> ${out} (${jpg.length} B)`);
  process.exit(0);
}

const out = a, len = Number(b), S = Number(sc || 1);
assert.ok(Number.isFinite(len) && len > 0 && out, 'pakai: shot <shot.html> <out.mp4> <lenSeconds> [timeScale]');
const N = Math.round(len * 30);
const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg',
  '-i', 'pipe:0', '-vf', 'scale=1080:1920:flags=lanczos',
  '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', '-pix_fmt', 'yuv420p',
  '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
const closed = once(ff, 'close');
for (let i = 0; i < N; i++) {
  const jpg = await frame(i / 30 * S);
  if (!ff.stdin.write(jpg)) await once(ff.stdin, 'drain');
  if (i % 30 === 0) process.stdout.write(`\r${i}/${N} frame`);
}
ff.stdin.end();
const [code] = await closed;
assert.equal(code, 0, 'ffmpeg gagal');
await done();
assert.ok(existsSync(out), 'output mp4 tidak ada');
console.log(`\nshot ${len}s (${N} frame, timeScale ${S}) -> ${out}`);
