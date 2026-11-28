#!/usr/bin/env node
// probe.mjs - print the world bounding box of each named mesh (and the first meshes of each group)
// in a scene, to check that parts sit where you meant: decals on (not inside) a surface, covers that
// actually protrude, parts that touch. Run render-views.mjs once first (it caches three locally).
//
//   node probe.mjs scene.html [limit=40]
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const req = createRequire(import.meta.url); const { chromium } = req('playwright');
const file = process.argv[2], limit = +(process.argv[3] || 40); const three = path.join(process.env.HOME, '.cache/3d-craft/three-0.170.0/node_modules/three');
const srv = http.createServer((q, r) => { r.end(fs.readFileSync(file)); }).listen(0);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
await p.route(/three@[^/]+\/(.*)$/, async r => { const m = r.request().url().match(/three@[^/]+\/(.*)$/); r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(path.join(three, m[1])) }); });
await p.goto('http://127.0.0.1:' + srv.address().port + '/'); await p.waitForFunction(() => window.__ready);
console.log(await p.evaluate((LIMIT) => { const T = window.__three, out = [];
  T.subject.traverse(o => { if (o.isMesh) { const bb = new T.THREE.Box3().setFromObject(o);
    out.push(((o.parent && o.parent.name ? o.parent.name + '/' : '') + (o.name || o.geometry.type)).padEnd(34) + ['x','y','z'].map(k => k + '[' + bb.min[k].toFixed(3) + ',' + bb.max[k].toFixed(3) + ']').join(' ')); } });
  return out.slice(0, LIMIT).join('\n'); }, limit));
await b.close(); srv.close();
