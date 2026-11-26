#!/usr/bin/env node
// sketchfab-refs.mjs - find reference models on Sketchfab to study how an object breaks into parts.
//
//   node sketchfab-refs.mjs "road bicycle" [--count 8] [--out dir] [--staff] [--thumbs]
//
// Prints name, face/vertex counts, tags and viewer link per model, writes refs.json, and with
// --thumbs downloads 1024px thumbnails (open them with Read to study the details). Uses the
// public search API; in Claude Code cloud sessions api.sketchfab.com is proxy-authenticated.
// Thumbnails live on media.sketchfab.com, which must be reachable for --thumbs.
// References are for study only: never ship someone else's model as your drawing.

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 ? argv[i + 1] : d; };
const query = argv.find((a, i) => !a.startsWith('--') && (i === 0 || !['--count', '--out'].includes(argv[i - 1])));
if (!query) { console.error('usage: sketchfab-refs.mjs "<query>" [--count 8] [--out dir] [--staff] [--thumbs]'); process.exit(2); }
const count = Math.min(+opt('count', 8), 24);
const out = path.resolve(opt('out', 'sketchfab-refs'));

const url = new URL('https://api.sketchfab.com/v3/search');
url.search = new URLSearchParams({ type: 'models', q: query, count: String(count), sort_by: '-likeCount',
  ...(argv.includes('--staff') ? { staffpicked: 'true' } : {}) });

const res = await fetch(url, { headers: { accept: 'application/json' } });
if (!res.ok) { console.error(`Sketchfab search failed: HTTP ${res.status}`); process.exit(1); }
const data = await res.json();
await mkdir(out, { recursive: true });

const refs = (data.results || []).map(m => ({
  name: m.name, uid: m.uid, url: m.viewerUrl,
  faces: m.faceCount, vertices: m.vertexCount, likes: m.likeCount, staffPicked: !!m.staffpickedAt,
  tags: (m.tags || []).map(t => t.name).slice(0, 12),
  categories: (m.categories || []).map(c => c.name),
  thumb: (m.thumbnails?.images || []).filter(i => i.width <= 1100).sort((a, b) => b.width - a.width)[0]?.url,
}));

let thumbsOk = 0, thumbsFailed = 0;
if (argv.includes('--thumbs')) {
  for (const [i, r] of refs.entries()) {
    if (!r.thumb) continue;
    try {
      const t = await fetch(r.thumb);
      if (!t.ok) throw new Error('HTTP ' + t.status);
      r.file = path.join(out, `${String(i + 1).padStart(2, '0')}-${r.uid}.jpg`);
      await writeFile(r.file, Buffer.from(await t.arrayBuffer()));
      thumbsOk++;
    } catch { thumbsFailed++; }
  }
}
await writeFile(path.join(out, 'refs.json'), JSON.stringify({ query, refs }, null, 2));

for (const [i, r] of refs.entries()) {
  console.log(`${i + 1}. ${r.name}  (${r.faces?.toLocaleString() ?? '?'} faces${r.staffPicked ? ', staff pick' : ''})`);
  console.log(`   ${r.url}`);
  if (r.tags.length) console.log(`   tags: ${r.tags.join(', ')}`);
  if (r.file) console.log(`   thumb: ${r.file}`);
}
console.log(`\n${refs.length} refs -> ${path.join(out, 'refs.json')}`);
if (thumbsFailed) console.log(`${thumbsFailed} thumbnails could not be downloaded (is media.sketchfab.com reachable from this network?)`);
console.log('Use the face counts as a detail budget and the names/tags as a part checklist; open thumbs with Read.');
