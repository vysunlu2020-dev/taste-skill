# Modeling recipes (Three.js r170)

Imports used below (the starter's import map resolves them):

```js
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { ParametricGeometry } from 'three/addons/geometries/ParametricGeometry.js';
```

## Choose the right generator

| Shape | Use |
|---|---|
| box with soft edges (devices, furniture, bricks) | `RoundedBoxGeometry(w,h,d, segments=4, radius)` |
| anything round about an axis (bottles, cups, wheels, lamps, vases, knobs, columns) | `LatheGeometry(profilePoints, 64)` |
| flat outline with depth (logos, panels, keys, gears, brackets, window frames) | `Shape` + `ExtrudeGeometry({depth, bevelEnabled:true, bevelSize, bevelThickness, bevelSegments:3, curveSegments:32})`; holes via `shape.holes.push(path)` |
| pipes, cables, handles, frames of bikes, branches | `TubeGeometry(CatmullRomCurve3(points), tubular, radius, 16)` |
| torus-like (tyres, rings, O-rings) | `TorusGeometry` or a lathe of a rounded profile (better: lets you shape the tyre bulge) |
| organic blobs (characters, food, rocks) | `IcosahedronGeometry(r, 5)` + vertex displacement with noise, or `SphereGeometry` scaled + displaced |
| surfaces from a formula | `ParametricGeometry` |
| terrain | `PlaneGeometry(w,d,256,256)` rotated, displace y with fractal noise, `computeVertexNormals()` |
| many identical parts | `InstancedMesh(geo, mat, count)` + `setMatrixAt` + per-instance colour |

## Profiles for LatheGeometry

Build the profile as a polyline, then round its corners so the result has bevels:

```js
function roundedProfile(pts, r = 0.004, seg = 4) {
  // pts: [[x,y],...] going up the outside then back down the inside (gives wall thickness)
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const p = new THREE.Vector2(...pts[i]);
    if (i === 0 || i === pts.length - 1) { out.push(p); continue; }
    const a = new THREE.Vector2(...pts[i - 1]), b = new THREE.Vector2(...pts[i + 1]);
    const da = a.clone().sub(p).normalize(), db = b.clone().sub(p).normalize();
    const p0 = p.clone().addScaledVector(da, r), p1 = p.clone().addScaledVector(db, r);
    for (let s = 0; s <= seg; s++) {              // quadratic bezier p0 -> p -> p1
      const t = s / seg, u = 1 - t;
      out.push(new THREE.Vector2(
        u*u*p0.x + 2*u*t*p.x + t*t*p1.x,
        u*u*p0.y + 2*u*t*p.y + t*t*p1.y));
    }
  }
  return out;
}
// a mug: outer wall up, lip, inner wall down -> real thickness and a rounded rim
const mug = new THREE.LatheGeometry(roundedProfile([
  [0,0],[0.040,0],[0.042,0.004],[0.042,0.095],[0.037,0.095],[0.037,0.006],[0,0.006]
]), 96);
```

## Bevels everywhere

- `RoundedBoxGeometry` radius: 1-3 % of the smallest side for machined parts, 5-15 % for
  moulded plastic, 20 %+ for cushions.
- `ExtrudeGeometry`: `bevelSize` 0.5-2 mm at product scale, `bevelSegments: 3`.
- Cylinders: build them as lathes with rounded corners instead of `CylinderGeometry`.
- After merging or displacing: `geo = mergeVertices(geo); geo.computeVertexNormals();` for
  smooth shading; keep hard parts as separate meshes so they stay crisp.

## Gaps, seams and recesses (no CSG needed)

- **Panel gap**: build two parts 1-3 mm apart; the dark gap appears from the environment
  occlusion and shadow. Optionally add a thin dark box (`roughness 1, color #111`) inside the gap.
- **Recessed screw**: a short lathe cup (counterbore) slightly sunk into the surface + a screw
  head lathe inside + a cross/hex slot from two thin boxes, darker material.
- **Holes in flat parts**: `Shape.holes` in `ExtrudeGeometry` (vents, speaker grilles,
  perforations).
- **Real boolean when needed**: `three-bvh-csg` (npm) `Evaluator().evaluate(a, b, SUBTRACTION)`.
  Add it to the import map; use sparingly (it's heavy).

## Repetition: instancing with variation

```js
const bolt = new THREE.InstancedMesh(boltGeo, steel, n);
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
for (let i = 0; i < n; i++) {
  q.setFromAxisAngle(axis, Math.random() * Math.PI * 2);        // random screw rotation
  s.setScalar(1 + (Math.random() - 0.5) * 0.04);                // +-2% size
  m.compose(positions[i], q, s);
  bolt.setMatrixAt(i, m);
  bolt.setColorAt(i, new THREE.Color().setHSL(0, 0, 0.55 + Math.random() * 0.08));
}
bolt.castShadow = bolt.receiveShadow = true;
```

Spokes, chain links, bricks, roof tiles, leaves, keyboard keys, fence posts, windows: all the same.

## Procedural textures (no image files)

Generate textures on a canvas; use them as `roughnessMap`, `bumpMap`, `map`:

```js
function noiseTexture(size = 512, scale = 8, contrast = 0.25, base = 0.5) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), img = g.createImageData(size, size);
  const rnd = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const smooth = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf*xf*(3-2*xf), v = yf*yf*(3-2*yf);
    const a = rnd(xi,yi), b = rnd(xi+1,yi), c2 = rnd(xi,yi+1), d = rnd(xi+1,yi+1);
    return a + (b-a)*u + (c2-a)*v + (a-b-c2+d)*u*v; };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let n = 0, amp = 0.5, f = scale / size;
    for (let o = 0; o < 5; o++) { n += amp * smooth(x * f, y * f); amp *= 0.5; f *= 2; }
    const v = Math.max(0, Math.min(255, (base + (n - 0.5) * contrast * 2) * 255));
    const i = (y * size + x) * 4; img.data[i] = img.data[i+1] = img.data[i+2] = v; img.data[i+3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
```

Patterns worth having: wood grain (stretch noise 1:20 along grain + sine rings), brushed metal
(noise stretched 1:200 along the brush direction, as roughnessMap), fabric weave (two sine
gratings), brick/tile (rectangles with mortar lines as bumpMap), concrete (noise + small dark
specks), scratches (random thin lines as roughnessMap, lower roughness). Set
`map.colorSpace = THREE.SRGBColorSpace` for colour maps only; data maps stay linear.

## Edge wear without textures

Use vertex colours or `onBeforeCompile` to lighten/expose metal on convex edges: compute
curvature per vertex (angle between vertex normal and neighbour normals) and lerp colour/
roughness. Simple version: for `RoundedBoxGeometry`, vertices whose normal is not axis-aligned
are on the bevel, give them the worn colour.

## Organic forms

```js
const g = new THREE.IcosahedronGeometry(1, 6);
const p = g.attributes.position, v = new THREE.Vector3();
for (let i = 0; i < p.count; i++) {
  v.fromBufferAttribute(p, i);
  const n = fbm3(v.x * 1.7, v.y * 1.7, v.z * 1.7);          // any 3D noise
  v.multiplyScalar(1 + 0.18 * n);                            // rock: add flatten: v.y *= 0.7
  p.setXYZ(i, v.x, v.y, v.z);
}
g.computeVertexNormals();
```

Rocks: displace, then squash along a random axis and clip a flat bottom so they sit in the
ground. Characters: build from capsules/spheres per body part, overlap at joints, use
`SkinnedMesh` only if animating.

## Text and labels

`TextGeometry` with `FontLoader` (`three/addons/...`; font JSON `three/examples/fonts/helvetiker_regular.typeface.json`), or draw text on a canvas
texture applied as a decal plane 0.1 mm above the surface (`polygonOffset: true,
polygonOffsetFactor: -1`). Labels instantly add realism to products.

## Organisation

- One `Group` per real part, named (`group.name = 'rear-derailleur'`), positioned at its
  real pivot so it can animate.
- Origin of the whole object at the centre of its ground contact.
- Share materials and geometries; merge static same-material parts with `mergeGeometries`
  when there are hundreds of them.
- Poly budget for the web: hero object 50k-500k triangles; whole scene < 1M; textures <= 2048.

## Other targets

- **React Three Fiber**: same geometry code inside `useMemo`; `@react-three/drei` gives
  `Environment`, `ContactShadows`, `RoundedBox`, `OrbitControls`, `Center`, `Bounds`.
- **Blender (bpy)**: same inventory and units; use modifiers (Bevel width 1-3 mm, Subdivision,
  Solidify for thickness, Array for repetition), Principled BSDF with the same PBR table.
- **SVG / isometric 2D**: 30-degree isometric axes, three tones per surface (top light, left
  mid, right dark), consistent light from top-left, same detail inventory.
