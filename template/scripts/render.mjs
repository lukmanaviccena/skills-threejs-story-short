import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {createReadStream, existsSync, linkSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const [mode, html, a, b, scale = '1'] = process.argv.slice(2);
const still = mode === 'still';
const audit = mode === 'continuity';
assert(still || audit || mode === 'shot', 'mode: still | shot | continuity');
assert(html && (audit || existsSync(html)) && a && b, 'still HTML DETIK JPG | shot HTML MP4 DURASI [timeScale]');
const out = resolve(audit ? html : still ? b : a);
if (audit) assert(out.endsWith('.json'), 'continuity HASIL.json SHOT1.html SHOT2.html [...]');
const fps = Number(process.env.FPS ?? 24);
const width = Number(process.env.WIDTH ?? (still ? 360 : 720));
const height = width * 16 / 9;
const seconds = audit ? 1 : Number(still ? a : b);
const frames = Math.round(seconds * fps);
const speed = audit ? 1 : Number(scale);
assert(Number.isInteger(fps) && fps >= 1 && fps <= 30, 'FPS harus bilangan bulat 1–30');
assert([360, 540, 720, 1080].includes(width), 'WIDTH: 360, 540, 720 atau 1080');
assert(Number.isFinite(seconds) && seconds >= 0 && (still || frames > 0), 'Waktu tidak valid');
assert(Number.isFinite(speed) && speed > 0, 'timeScale harus positif');
const chrome = process.env.REMOTION_BROWSER_PATH;
assert(chrome && existsSync(chrome), 'REMOTION_BROWSER_PATH tidak valid');
const began = performance.now();
const hash = createHash('sha256');
for await (const chunk of createReadStream(chrome)) hash.update(chunk);
const key = audit ? null : createHash('sha256').update(readFileSync(html)).update(readFileSync(new URL('../vendor/three.min.js', import.meta.url)))
  .update(readFileSync(new URL(import.meta.url))).update(JSON.stringify([width, fps, frames, speed, hash.digest('hex'), process.version])).digest('hex');
function verify(file) {
  const probe = spawnSync('ffprobe', ['-v','error','-threads','1','-count_frames','-select_streams','v:0','-show_entries',
    'stream=codec_name,pix_fmt,color_space,width,height,nb_read_frames,r_frame_rate:format_tags=comment','-of','json',file], {encoding:'utf8'});
  assert(probe.status === 0 && !probe.stderr, probe.stderr || 'FFprobe gagal');
  const {streams:[v], format} = JSON.parse(probe.stdout);
  assert(v.width === width && v.height === height && +v.nb_read_frames === frames && v.r_frame_rate === `${fps}/1` &&
    v.codec_name === 'h264' && v.pix_fmt === 'yuv420p' && v.color_space === 'bt709' && format.tags?.comment === key, 'Checkpoint berbeda atau rusak, arsipkan dahulu: ' + file);
}
if (existsSync(out)) {
  assert(!still && !audit, 'Output sudah ada: ' + out);
  verify(out);
  const decode = spawnSync('ffmpeg', ['-nostdin','-v','error','-xerror','-threads','1','-i',out,'-f','null','-'], {encoding:'utf8'});
  assert.equal(decode.status, 0, decode.stderr || 'Decode checkpoint gagal');
  console.log('Checkpoint valid: ' + out);
  process.exit(0);
}
const tmp = `${out}.${process.pid}.part`;
assert(!existsSync(tmp), `File sementara sudah ada: ${tmp}`);
const P = process.env.P || `${process.env.HOME}/workspace/production-video`;
const require = createRequire(import.meta.url);
const pkg = require.resolve('puppeteer-core', {paths: [`${P}/tools/hf`, P, process.cwd()]});
const {default: puppeteer} = await import(pathToFileURL(pkg).href);
const root = process.platform === 'linux' && process.getuid() === 0;
assert(!root || process.env.MUSE_THREE_TRUSTED_ROOT === '1', 'Gunakan Chrome non-root. Container terisolasi: baca SKILL.md sebelum opt-in.');
const browser = await puppeteer.launch({executablePath: chrome, headless: true, args: [
  ...(root ? ['--no-sandbox'] : []),
  '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars',
  '--mute-audio', '--disable-background-networking', '--no-first-run',
]});
let ff, failure;
try {
  const page = await browser.newPage();
  page.on('pageerror', err => { failure = err; });
  await page.setViewport({width, height, deviceScaleFactor: 1});
  await page.evaluateOnNewDocument(() => { window.__manual = 1; });
  await page.setOfflineMode(true);
  async function load(file) {
    await page.goto(pathToFileURL(file).href, {waitUntil: 'load', timeout: 120000});
    if (failure) throw failure;
  }
  if (audit) {
    const cuts = [];
    let prev;
    for (const file of process.argv.slice(4)) {
      assert(file.endsWith('.html') && existsSync(file), 'HTML tidak valid: ' + file);
      await load(file);
      const [start, end] = await page.evaluate(() => [window.__sample(0), window.__sample(window.__duration)]);
      for (const point of [...Object.values(start), ...Object.values(end)]) {
        assert(point.length === 3 && point.every(Number.isFinite), 'Koordinat tidak valid: ' + file);
      }
      if (prev) {
        const ids = Object.keys(start).filter(id => Object.hasOwn(prev.end, id));
        assert(ids.length, 'Daftarkan objek bersama di window.__actors: ' + file);
        const actors = ids.map(id => {
          const from = prev.end[id], to = start[id];
          return {id, from, to, distance: Math.hypot(...to.map((v,i) => v - from[i]))};
        });
        const missing = [...new Set([...Object.keys(start), ...Object.keys(prev.end)])].filter(id => !ids.includes(id));
        cuts.push({before:prev.file, after:file, actors, missing,
          review:missing.length > 0 || actors.some(x => x.distance > 0.01)});
      }
      prev = {file, end};
    }
    writeFileSync(out, JSON.stringify(cuts, null, 2), {flag:'wx'});
    assert(!cuts.some(c => c.review), 'Tinjau objek hilang atau selisih posisi > 0,01 unit: ' + out);
  } else {
    await load(html);
    const duration = await page.evaluate(() => window.__duration);
    assert(Number.isFinite(duration) && duration > 0, 'Periksa kit, SHOT_LEN dan vendor Three.js');
    assert((still ? seconds : (frames - 1) / fps * speed) <= duration, 'Waktu melewati SHOT_LEN, sesuaikan timeScale');
    const ready = performance.now();
    const profile = {startupMs:ready-began, evaluateMs:0, drawCaptureMs:0, pipeMs:0, encoderCloseMs:0, verifyMs:0};
    async function frame(t) {
      const start = performance.now();
      const [data, ms] = await page.evaluate(time => {
        const before = performance.now();
        return [window.__draw(time, .93), performance.now()-before];
      }, t);
      profile.evaluateMs += performance.now()-start;
      profile.drawCaptureMs += ms;
      if (failure) throw failure;
      assert(data.startsWith('data:image/jpeg;base64,'), 'Frame JPEG tidak tersedia');
      return Buffer.from(data.split(',')[1], 'base64');
    }
    if (still) {
      writeFileSync(tmp, await frame(seconds), {flag: 'wx'});
    } else {
      ff = spawn('ffmpeg', ['-nostdin','-n','-v','error','-threads','1','-f','image2pipe','-framerate',String(fps),
        '-c:v','mjpeg','-i','pipe:0','-filter_threads','1','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709',
        '-c:v','libx264','-threads','1','-crf','16','-preset','veryfast','-pix_fmt','yuv420p',
        '-x264-params','colorprim=bt709:transfer=bt709:colormatrix=bt709','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-metadata','comment='+key,'-f','mp4',tmp], {stdio:['pipe','inherit','inherit']});
      const closed = once(ff, 'close').then(([code]) => code).catch(err => { failure = err; return -1; });
      ff.stdin.on('error', err => { failure = err; });
      for (let i = 0; i < frames; i++) {
        const jpg = await frame(i / fps * speed);
        const pipe = performance.now();
        await new Promise((ok, fail) => ff.stdin.write(jpg, err => err ? fail(err) : ok()));
        profile.pipeMs += performance.now()-pipe;
        if (i % fps === 0) console.log(`${i}/${frames} frame`);
      }
      const closing = performance.now();
      ff.stdin.end();
      assert.equal(await closed, 0, 'FFmpeg gagal');
      const verifying = performance.now();
      profile.encoderCloseMs = verifying-closing;
      verify(tmp);
      profile.verifyMs = performance.now()-verifying;
    }
    linkSync(tmp, out);
    const elapsed = (performance.now() - began) / 1000;
    console.log(JSON.stringify({out, profile, frames: still ? 1 : frames, seconds: elapsed, renderFPS: (still ? 1 : frames) / elapsed}));
    console.log(`${width}×${height} ${still ? seconds+'s' : frames+' frame @ '+fps+' fps'}: ${out}`);
  }
} finally {
  if (ff && ff.exitCode === null) ff.kill();
  try { await browser.close(); } finally { rmSync(tmp, {force:true}); }
}
