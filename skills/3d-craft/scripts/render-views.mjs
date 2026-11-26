#!/usr/bin/env node
// render-views.mjs - render a Three.js scene from many angles so every detail can be inspected.
//
//   node render-views.mjs scene.html [--out dir] [--views front,side,...] [--size 1000]
//        (custom view: azimuth:elevation, e.g. --views side,-55:18; azimuth 0 looks from +z, 90 from +x)
//        [--focus partA,partB] [--zoom 2.5] [--details 6] [--wireframe] [--no-grey] [--normals]
//        [--three-version 0.170.0] [--wait 1500]
//
// The scene must set window.__three = { THREE, scene, camera, renderer, subject, controls? }
// and window.__ready = true (assets/starter.html does). Requests for three from any CDN are
// served from a local npm copy, so no CDN access is needed.
//
// Output: <view>.png, detail-<part>.png, clay-*.png, wire-*.png, contact-sheet.png, report.json

import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import path from 'node:path';
import os from 'node:os';

const VIEWS = {
  'front':         [0, 0],
  'side':          [90, 0],
  'back':          [180, 0],
  'side-left':     [-90, 0],
  'top':           [0, 89],
  'three-quarter': [35, 20],
  'rear-quarter':  [215, 20],
  'low':           [30, -12],
};

// ---------- args ----------
const argv = process.argv.slice(2);
if (!argv.length || argv.includes('-h') || argv.includes('--help')) {
  console.log(await readFile(new URL(import.meta.url), 'utf8').then(s => s.split('\n').slice(1, 12).join('\n')));
  process.exit(argv.length ? 0 : 2);
}
const opt = (name, def) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : def; };
const flag = name => argv.includes('--' + name);
const BOOL = new Set(['--wireframe', '--no-grey', '--normals']);
const positional = argv.filter((a, i) => !a.startsWith('--') && (i === 0 || !argv[i - 1].startsWith('--') || BOOL.has(argv[i - 1])));
if (!positional.length) { console.error('usage: render-views.mjs scene.html [options]'); process.exit(2); }
const scenePath = path.resolve(positional[0]);
const outDir = path.resolve(opt('out', path.join(path.dirname(scenePath), 'renders')));
const views = opt('views', 'front,side,back,top,three-quarter,rear-quarter,low').split(',').map(s => s.trim()).filter(Boolean);
const size = +opt('size', 1000);
const zoom = +opt('zoom', 2.5);
const maxDetails = +opt('details', 6);
const focus = opt('focus', '');
const threeVersion = opt('three-version', '0.170.0');
const waitMs = +opt('wait', 1500);
const doGrey = !flag('no-grey');
const doWire = flag('wireframe');
const doNormals = flag('normals');

if (!existsSync(scenePath)) { console.error('scene not found: ' + scenePath); process.exit(2); }
await mkdir(outDir, { recursive: true });

// ---------- locate playwright + a local three ----------
function req(from) { try { return createRequire(from); } catch { return null; } }
const requirers = [req(path.join(process.cwd(), 'x.js')), req(import.meta.url), req(path.join(os.homedir(), 'x.js'))].filter(Boolean);
function resolveFrom(id) {
  for (const r of requirers) { try { return r.resolve(id); } catch {} }
  try { return createRequire(path.join(execSync('npm root -g').toString().trim(), 'x.js')).resolve(id); } catch {}
  return null;
}
const pwPath = resolveFrom('playwright') || resolveFrom('playwright-core');
if (!pwPath) { console.error('playwright not found: npm i -D playwright && npx playwright install chromium'); process.exit(2); }
const pw = await import(pwPath); const chromium = pw.chromium || pw.default?.chromium;

async function threeRoot() {
  const local = resolveFrom('three/package.json');
  if (local) return path.dirname(local);
  const cache = path.join(os.homedir(), '.cache', '3d-craft', 'three-' + threeVersion);
  if (!existsSync(path.join(cache, 'node_modules/three/package.json'))) {
    console.error(`installing three@${threeVersion} into ${cache} ...`);
    await mkdir(cache, { recursive: true });
    execSync(`npm install --silent --no-audit --no-fund --prefix "${cache}" three@${threeVersion}`, { stdio: 'inherit' });
  }
  return path.join(cache, 'node_modules/three');
}
const THREE_DIR = await threeRoot();

// ---------- static server for the scene folder ----------
const root = path.dirname(scenePath);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json', '.hdr': 'application/octet-stream', '.css': 'text/css', '.svg': 'image/svg+xml', '.ktx2': 'image/ktx2', '.wasm': 'application/wasm' };
const server = createServer(async (rq, rs) => {
  try {
    const p = path.join(root, decodeURIComponent(new URL(rq.url, 'http://x').pathname));
    if (!p.startsWith(root)) { rs.writeHead(403).end(); return; }
    const s = await stat(p).catch(() => null);
    const f = s?.isDirectory() ? path.join(p, 'index.html') : p;
    rs.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' });
    rs.end(await readFile(f));
  } catch { rs.writeHead(404).end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

// ---------- browser ----------
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
const consoleErrors = [];
page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()); });
page.on('pageerror', e => consoleErrors.push(String(e)));

// serve any CDN request for three (jsdelivr, unpkg, esm.sh-style paths) from the local copy
await page.route(/\/three@[^/]+\/(.*)$|\/npm\/three\/(.*)$|unpkg\.com\/three\/(.*)$/, async route => {
  const m = route.request().url().match(/three(?:@[^/]+)?\/(.*?)(?:\?.*)?$/);
  const file = path.join(THREE_DIR, m[1]);
  if (!file.startsWith(THREE_DIR) || !existsSync(file)) return route.fulfill({ status: 404, body: 'not in local three: ' + m[1] });
  route.fulfill({ status: 200, contentType: 'text/javascript', body: await readFile(file) });
});

const rel = path.relative(root, scenePath).split(path.sep).join('/');
await page.goto(base + rel, { waitUntil: 'load' });
try {
  await page.waitForFunction(() => window.__ready === true && window.__three, null, { timeout: 30000 });
} catch {
  console.error('scene never set window.__ready / window.__three. Console errors:\n' + consoleErrors.join('\n'));
  await browser.close(); server.close(); process.exit(1);
}
await page.waitForTimeout(waitMs);

// ---------- in-page helpers ----------
await page.evaluate(() => {
  const T = window.__three, { THREE } = T;
  T.renderer.setAnimationLoop(null);                       // we drive rendering
  if (T.controls) T.controls.enabled = false;
  T.renderer.setPixelRatio(1);
  T.renderer.setSize(innerWidth, innerHeight);
  T.camera.aspect = innerWidth / innerHeight; T.camera.updateProjectionMatrix();

  const tmp = new THREE.Box3();
  const boxOf = obj => tmp.setFromObject(obj, true).clone();

  window.__frame = (az, el, target = T.subject, factor = 1) => {
    const b = boxOf(target), c = b.getCenter(new THREE.Vector3());
    const r = Math.max(b.getSize(new THREE.Vector3()).length() / 2, 1e-4);
    const fov = THREE.MathUtils.degToRad(T.camera.fov);
    const d = (r / Math.sin(Math.min(fov, fov * T.camera.aspect) / 2)) * 1.08 / factor;
    const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
    T.camera.position.set(c.x + d * Math.sin(a) * Math.cos(e), c.y + d * Math.sin(e), c.z + d * Math.cos(a) * Math.cos(e));
    T.camera.up.set(0, 1, 0);
    if (el > 85) T.camera.up.set(0, 0, -1);
    T.camera.near = Math.max(d / 1000, 1e-4); T.camera.far = d * 100; T.camera.updateProjectionMatrix();
    T.camera.lookAt(c);
    if (T.controls) T.controls.target.copy(c);
    T.render ? T.render() : T.renderer.render(T.scene, T.camera);
    // blank-frame check: luminance spread over a downsampled copy, read in the same task as the draw
    const s = document.createElement('canvas'); s.width = s.height = 64;
    const g = s.getContext('2d'); g.drawImage(T.renderer.domElement, 0, 0, 64, 64);
    const px = g.getImageData(0, 0, 64, 64).data; let sum = 0, sq = 0;
    for (let i = 0; i < px.length; i += 4) { const l = 0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]; sum += l; sq += l * l; }
    const n = px.length / 4, mean = sum / n;
    return { std: Math.sqrt(Math.max(sq / n - mean * mean, 0)), mean };
  };

  const saved = new Map();
  window.__mode = mode => {
    T.scene.traverse(o => { if (o.isMesh && saved.has(o)) { o.material = saved.get(o); } });
    saved.clear();
    const swap = mk => T.subject.traverse(o => { if (o.isMesh) { saved.set(o, o.material); o.material = mk(); } });
    const clay = new THREE.MeshStandardMaterial({ color: 0x9c9c9c, roughness: 0.65 });
    if (mode === 'grey') swap(() => clay);
    if (mode === 'normals') swap(() => new THREE.MeshNormalMaterial());
    if (mode === 'wire') swap(() => new THREE.MeshBasicMaterial({ color: 0x222222, wireframe: true }));
  };

  window.__parts = (wanted, max) => {
    const byName = []; T.subject.traverse(o => { if (o !== T.subject && o.name) byName.push(o); });
    let list;
    if (wanted.length) list = wanted.map(n => T.subject.getObjectByName(n)).filter(Boolean);
    else {
      list = T.subject.children.filter(c => c.name);
      if (list.length < 2) list = byName;
      if (!list.length) list = T.subject.children;
    }
    window.__partList = list.slice(0, max);
    return window.__partList.map((o, i) => o.name || 'part' + i);
  };

  window.__stats = () => {
    let meshes = 0, tris = 0, instanced = 0; const mats = new Set(), geos = new Set();
    T.scene.traverse(o => {
      if (!o.isMesh) return;
      meshes++; geos.add(o.geometry.uuid);
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => mats.add(m.type + ':' + m.uuid));
      const g = o.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3;
      const k = o.isInstancedMesh ? o.count : 1; if (o.isInstancedMesh) instanced++;
      tris += t * k;
    });
    const b = boxOf(T.subject), sz = b.getSize(new THREE.Vector3());
    const named = []; T.subject.traverse(o => { if (o.name && o !== T.subject) named.push(o.name); });
    return { meshes, instancedMeshes: instanced, triangles: Math.round(tris), materials: mats.size, geometries: geos.size,
      bbox: { x: +sz.x.toFixed(4), y: +sz.y.toFixed(4), z: +sz.z.toFixed(4), minY: +b.min.y.toFixed(4) },
      namedParts: named.length, toneMapping: T.renderer.toneMapping, shadows: T.renderer.shadowMap.enabled,
      environment: !!T.scene.environment };
  };
});

const canvas = page.locator('canvas').first();
const shots = [];
const warnings = [];
async function shoot(file, label, az, el, mode = 'normal', partIdx = -1, factor = 1) {
  await page.evaluate(m => window.__mode(m), mode);
  const q = await page.evaluate(([az, el, idx, f]) =>
    window.__frame(az, el, idx >= 0 ? window.__partList[idx] : undefined, f), [az, el, partIdx, factor]);
  await canvas.screenshot({ path: path.join(outDir, file) });
  if (q.std < 2) warnings.push(`${file}: frame is nearly a single colour (std ${q.std.toFixed(2)}) - object missing, off-camera or unlit?`);
  shots.push({ file, label });
}

for (const v of views) {
  const [az, el] = VIEWS[v] || (v.match(/^-?\d+(\.\d+)?:-?\d+(\.\d+)?$/) ? v.split(':').map(Number) : [null]);
  if (az == null) { warnings.push(`unknown view "${v}" (named views: ${Object.keys(VIEWS).join(', ')}; custom: azimuth:elevation in degrees)`); continue; }
  await shoot(`view_${v.replace(':', '_')}.png`.replace(/^view_(?=[a-z])/, ''), v, az, el);
}
if (doGrey) {
  await shoot('clay-three-quarter.png', 'clay 3/4', ...VIEWS['three-quarter'], 'grey');
  await shoot('clay-side.png', 'clay side', ...VIEWS['side'], 'grey');
}
if (doWire) {
  await shoot('wire-three-quarter.png', 'wireframe 3/4', ...VIEWS['three-quarter'], 'wire');
}
if (doNormals) await shoot('normals-three-quarter.png', 'normals 3/4', ...VIEWS['three-quarter'], 'normals');

const parts = await page.evaluate(([f, m]) => window.__parts(f ? f.split(',') : [], m), [focus, maxDetails]);
for (let i = 0; i < parts.length; i++) {
  const name = parts[i].replace(/[^\w.-]+/g, '_');
  await shoot(`detail-${name}.png`, 'detail ' + parts[i], 35, 25, 'normal', i, Math.max(zoom / 2.5, 0.6));
}
await page.evaluate(() => window.__mode('normal'));

const stats = await page.evaluate(() => window.__stats());
if (Math.abs(stats.bbox.minY) > 0.01 * Math.max(stats.bbox.y, 1e-3) && stats.bbox.minY !== 0)
  warnings.push(`subject's lowest point is y=${stats.bbox.minY}; is it sitting on the ground?`);
if (!stats.environment) warnings.push('scene.environment is not set: metals and gloss will look black/flat');
if (stats.toneMapping === 0) warnings.push('no tone mapping (renderer.toneMapping = NoToneMapping)');
if (stats.namedParts < 3) warnings.push('fewer than 3 named parts: name groups per real part so details can be framed');

// ---------- contact sheet ----------
const cols = shots.length <= 4 ? 2 : shots.length <= 9 ? 3 : 4;
const cell = 420;
const html = `<!doctype html><html><body style="margin:0;background:#111;font:14px system-ui;color:#eee">
<div style="display:grid;grid-template-columns:repeat(${cols},${cell}px);gap:6px;padding:6px">
${await Promise.all(shots.map(async s => `<figure style="margin:0;position:relative">
<img src="data:image/png;base64,${(await readFile(path.join(outDir, s.file))).toString('base64')}" style="width:${cell}px;height:${cell}px;display:block;object-fit:contain;background:#222">
<figcaption style="position:absolute;left:6px;top:6px;background:#000b;padding:2px 6px;border-radius:3px">${s.label}</figcaption></figure>`)).then(a => a.join(''))}
</div></body></html>`;
const sheet = await browser.newPage({ viewport: { width: cols * (cell + 6) + 6, height: 100 } });
await sheet.setContent(html);
await sheet.screenshot({ path: path.join(outDir, 'contact-sheet.png'), fullPage: true });

if (!shots.length) { console.error('no images rendered:\n  ' + warnings.join('\n  ')); await browser.close(); server.close(); process.exit(1); }
const report = { scene: scenePath, outDir, views: shots.map(s => s.file), parts, stats, consoleErrors, warnings };
await writeFile(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2));
await browser.close(); server.close();

console.log(`rendered ${shots.length} images -> ${outDir}`);
console.log(`contact sheet: ${path.join(outDir, 'contact-sheet.png')}`);
console.log(`stats: ${stats.meshes} meshes, ${stats.triangles} tris, ${stats.materials} materials, bbox ${stats.bbox.x} x ${stats.bbox.y} x ${stats.bbox.z}`);
if (consoleErrors.length) console.log('CONSOLE ERRORS:\n  ' + consoleErrors.join('\n  '));
if (warnings.length) console.log('WARNINGS:\n  ' + warnings.join('\n  '));
console.log('Next: open contact-sheet.png and each detail-*.png with Read and run references/verify.md.');
