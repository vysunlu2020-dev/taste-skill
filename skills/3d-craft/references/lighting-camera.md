# Lighting, camera and composition

## Lighting recipes

**Product studio (default)**
- Environment: `scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture`,
  `environmentIntensity` 0.6-1.
- Key: `DirectionalLight` (or large `RectAreaLight`) 30-45 degrees above, 30-60 degrees to one
  side, intensity 2-3, `castShadow`, shadow map 2048, `shadow.bias -0.0002`,
  `shadow.normalBias 0.02`, shadow camera fitted tightly to the object.
- Fill: low intensity (0.3-0.6) opposite the key, no shadow, or let the environment do it.
- Rim: behind and above, 1-2, separates the silhouette from the background (essential for dark
  objects on dark grounds).
- Ground: a large plane with a `ShadowMaterial({opacity: 0.25})` or a soft contact shadow, plus
  a subtle gradient backdrop. Objects must touch their shadow.

**Outdoor daylight**: `HemisphereLight(sky #bcd7ff, ground #8a7a66, 0.6)` + sun `DirectionalLight`
warm #fff1dc intensity 3, low angle (morning/evening) to show form; `Sky` addon for the
background; fog `FogExp2` matching the horizon colour for depth.

**Interior**: warm practicals (`PointLight`/`SpotLight` with `decay 2`, real watt-ish intensity
in candela), window light as a big `RectAreaLight` (needs `RectAreaLightUniformsLib.init()`), low
ambient, physically correct units.

**Night / neon**: dark environment, emissive materials + `UnrealBloomPass` (strength 0.6-1,
radius 0.4, threshold 0.8), coloured rim lights, wet ground (roughness 0.1) to double the lights.

**Reveal detail**: grazing/raking light (low angle across the surface) shows bevels, seams,
engraving and texture. Front flat light hides them. Move the key until details pop.

## Shadows and occlusion

- Every object must ground: contact shadow or a tight shadow + `receiveShadow` on the floor.
- `PCFSoftShadowMap` with `shadow.radius` 3-6; or bake a blurred contact shadow (the starter
  includes one).
- Ambient occlusion: `N8AOPass`/`SAOPass` in postprocessing, or bake AO into vertex colours
  for crevices. AO is what makes small parts look attached instead of floating.

## Camera

- **Lens**: product hero 35-50 mm equivalent (`fov` ~ 25-35 vertical); architecture 24-28 mm
  with vertical lines kept vertical (camera level, shift via `setViewOffset`); characters
  50-85 mm (`fov` 15-25) to avoid distortion. Wide FOV (> 60) makes objects look toy-sized.
- **Height**: eye level for real-world scale, slightly below centre for heroic, top-down 3/4
  for tabletop/miniature feel.
- **Near/far**: near = 1 % of object size, far = 100x scene size; avoids z-fighting on small
  details.
- **Framing**: object fills 60-75 % of the frame; leave breathing room on the side it faces.

## Standard views (also used by render-views.mjs)

| view | azimuth | elevation | purpose |
|---|---|---|---|
| front | 0 | 0 | symmetry, face details |
| side | 90 | 0 | proportions, profile silhouette |
| back | 180 | 0 | the side everyone forgets |
| top | 0 | 89 | layout, footprint |
| three-quarter | 35 | 20 | hero, shows 3 faces |
| rear-quarter | 215 | 20 | second hero |
| low | 30 | -12 | underside, ground contact |

## Post-processing (only when it helps)

`EffectComposer` + `RenderPass` + (`N8AOPass` | `SAOPass`) + `UnrealBloomPass` (emissive only) +
`OutputPass`. Optional subtle `BokehPass` for macro shots. Keep it off for technical/clear views.

## Composition

- One hero object, a ground, a backdrop; props only if they tell scale or story.
- Background value contrasts with the object (light object -> mid-dark backdrop and vice versa).
- Colour: object saturated, environment desaturated; one accent colour.
- Animation: slow turntable (0.15-0.3 rad/s) or idle bob; stop when the user interacts.
