---
name: 3d-craft
description: >-
  Draw convincing, detailed 3D: objects, products, characters, buildings, vehicles, scenes and
  interactive viewers in Three.js / WebGL (also React Three Fiber, raw WebGL, Blender Python, SVG
  isometric). Forces a look-first workflow: study references and write a detail inventory before
  modelling, build from measured proportions, give every surface a physically plausible material,
  light it like a photo studio, then render the scene from many camera angles in a real browser,
  look at every view and close-up, and fix what is wrong before calling it done. Use whenever the
  user asks to draw, model, render, sculpt, build or animate anything in 3D, make a 3D scene,
  viewer, configurator, product render, low-poly or isometric art, or says a 3D result looks
  flat, toy-like, blobby, wrong or missing details.
---

# 3d-craft

A 3D drawing is good when someone who knows the real thing recognises it at a glance **and**
finds the small things they expected when they look closer. Both fail for the same reason: the
model was built from a vague idea instead of from looking. This skill makes looking the first,
middle and last step.

`<skill>` is this folder. Rendering needs Node 18+ and Playwright's Chromium (preinstalled in
Claude Code cloud sessions; elsewhere `npx playwright install chromium`).

## The loop (never skip a step)

```
1 LOOK      references -> detail inventory (references/observe.md)
2 MEASURE   proportions table in one unit, from a real dimension
3 BLOCK     silhouette from primitives, check 3 views, fix proportions FIRST
4 REFINE    parts, bevels, seams, fasteners, small details (references/modeling.md)
5 SURFACE   PBR materials per part, wear where hands/weather touch (references/materials.md)
6 LIGHT     environment + key/fill/rim, contact shadow, tone mapping (references/lighting-camera.md)
7 VERIFY    render-views.mjs -> open the contact sheet + close-ups -> critique (references/verify.md)
8 FIX       change the worst thing, re-render, repeat 7 until the rubric passes
```

### 1. LOOK: inventory before geometry

Before writing any geometry, write a **detail inventory** in the plan (or as a comment at the top
of the scene file). Use `references/observe.md`: silhouette, primary masses, secondary forms,
tertiary details, joins and seams, materials, wear, scale cues. Aim for **at least 25 line items
for an object, 40 for a vehicle, building or character.** Every line later becomes geometry, a
material, or a deliberate "skipped because too small to see at this camera distance".

References, in this order:
1. What the user gave (images, dimensions, a product name). Open every image with Read and
   describe what you see, part by part, before modelling.
2. Your own knowledge of the real object: name its real parts with their real names (a bicycle
   has a head tube, down tube, seat stays, chain stays, dropouts, crank arms, chainring, cassette,
   derailleur hanger, valve stems, spoke nipples...). Real names make you remember real parts.
3. Sketchfab reference search (`scripts/sketchfab-refs.mjs`, below) for how others broke the
   object into parts, and their topology/poly budget.

### 2. MEASURE: one unit, real numbers

Pick metres (Three.js default: 1 unit = 1 m). Write a table of real dimensions: overall
length/width/height, then each major part as a ratio of the overall. Wrong proportions are the #1
reason a model looks "off" and no amount of detail rescues them. Build everything in real units so
lights, shadows, camera FOV and physics read correctly.

### 3. BLOCK: silhouette first

Block the primary masses with primitives only, no materials (use `MeshNormalMaterial` or a flat
grey). Render `front`, `side`, `top` and `three-quarter` with `scripts/render-views.mjs`, compare
the silhouette with the reference, fix proportions. Only then refine. A correct silhouette in
grey beats a wrong one in chrome.

### 4. REFINE: where realism lives

- **Nothing in the real world has a perfectly sharp edge.** Bevel or round every hard edge
  (`RoundedBoxGeometry`, `ExtrudeGeometry` with `bevelEnabled`, lathe profiles with a small
  radius). Bevels catch light and are the cheapest realism there is.
- **Parts are separate.** Panels have gaps (1-3 mm), lids have seams, screws sit in recesses,
  buttons sit slightly proud. Model the gap, do not paint it.
- **Thickness.** Sheet parts (cloth, paper, metal panels, leaves) need thickness or
  `side: DoubleSide`; a zero-thickness plane reads as a hole at grazing angles.
- **Repetition with variation.** Bolts, bricks, leaves, keys, windows: instance them
  (`InstancedMesh`) and jitter rotation/scale/colour by 1-5 % so they don't look stamped.
- **Scale cues.** Include the small parts a human would see at the chosen camera distance and
  skip the ones below ~2 px on screen.

### 5. SURFACE: materials that read

`MeshStandardMaterial` / `MeshPhysicalMaterial` with values from `references/materials.md`.
Metalness is 0 or 1 (almost never in between). Roughness carries the material identity. Never
leave pure black (0x000000) or pure white (0xffffff) albedo. Add variation: a roughness noise
texture, a subtle colour gradient, edge wear, dirt in crevices.

### 6. LIGHT: studio first

Use an environment map (`RoomEnvironment` via `PMREMGenerator`) so metals and glossy surfaces
have something to reflect, plus one shadow-casting key light, ACES Filmic tone mapping, sRGB
output and a contact shadow under the object. Details are invisible in flat lighting: raking key
light at 30-45 degrees reveals bevels, seams and surface texture.

### 7. VERIFY: look at it, from everywhere

Start every scene from `assets/starter.html` (it exposes the hooks the renderer needs), then:

```bash
node <skill>/scripts/render-views.mjs path/to/scene.html --out /tmp/renders
# options: --views front,side,top,three-quarter,back,low,-55:18 (az:el custom)
#          --size 1200 --zoom 2.5 --wireframe --normals --grey
```

It serves the file locally, loads Three.js from npm (no CDN needed), frames the object
automatically, renders each named view, close-up crops (`detail-*`), an optional wireframe pass
and a clay (grey) pass, and writes `contact-sheet.png` with labels, plus `report.json` (mesh,
triangle, material counts, bounding box, empty/blank-frame and console-error checks).

**Then actually open `contact-sheet.png` and each `detail-*.png` with the Read tool** and run the
critique in `references/verify.md`: go through the detail inventory line by line and tick each
item you can see. Anything missing, floating, intersecting, mis-scaled, too shiny, too clean or
too dark is a bug. Fix the worst one, re-render, look again. **Never report a 3D result as done
without having looked at the renders.** When there is a reference image, render the same camera
angle and paste both side by side: comparing from memory misses proportion errors. Two to four passes is normal.

### 8. Deliver

- Single-file HTML with an import map (starter) unless the project already has a stack.
- Orbit controls with damping, sensible min/max distance, the object centred, `resize` handled,
  pixel ratio capped at 2, render on demand or `setAnimationLoop`.
- Tell the user what was modelled, what was simplified and why, and show the contact sheet.

## Tools

| Script | Does |
|---|---|
| `scripts/render-views.mjs <scene.html>` | multi-angle renders, close-ups, wireframe/clay passes, contact sheet, report |
| `scripts/probe.mjs <scene.html>` | world bounding box of every mesh: catches decals buried inside a surface, covers that don't protrude, gaps |
| `scripts/sketchfab-refs.mjs "<query>"` | searches Sketchfab (API is proxy-authenticated in cloud sessions) for reference models: names, face/vertex counts, tags, viewer links; downloads thumbnails when `media.sketchfab.com` is reachable |
| `assets/starter.html` | Three.js r170 scene with studio lighting, tone mapping, contact shadow, orbit controls and the `window.__scene` / `__ready` hooks |

## Worked example

`examples/excavator-330.html`: a 30 t hydraulic excavator built from three reference photos with this loop
(55-line detail inventory at the top of the file, ~150k triangles, 360 meshes); `excavator-330-views.webp` is
its contact sheet. Read it for band-offset booms, hydraulic cylinders, instanced track chains and linkages.

## References

| File | Read when |
|---|---|
| `references/observe.md` | always, step 1: the detail-noticing checklist and per-category part lists |
| `references/modeling.md` | building geometry: lathe, extrude, tube, bevels, instancing, procedural textures, merging |
| `references/materials.md` | assigning materials: PBR value table for ~40 real materials, wear and variation |
| `references/lighting-camera.md` | lighting, environment, shadows, camera, composition, post |
| `references/verify.md` | step 7: the critique rubric and the common-failure catalogue |

## Hard rules

1. Detail inventory before geometry. Proportions before details. Look before done.
2. Real-world units and real proportions.
3. Every edge bevelled, every part a separate piece with a seam or gap where the real one has it.
4. PBR materials from the table, never default grey `MeshBasicMaterial` in a final render.
5. Environment lighting + shadow + tone mapping in every final render.
6. Render from at least five angles plus close-ups and read every image before delivering.
7. No external model downloads passed off as your own drawing; references are for study.
