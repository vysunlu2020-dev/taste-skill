# Materials (PBR values)

`MeshStandardMaterial` unless noted. `MeshPhysicalMaterial` (P) adds clearcoat, transmission,
sheen, iridescence, ior, thickness. Colours are sRGB hex (Three converts). Linear metal colours are
the measured base reflectance.

## Rules

1. **Metalness is binary**: 1 for bare metal, 0 for everything else (paint on metal is 0).
2. **Roughness carries identity.** Same colour, different roughness = different material.
3. **Albedo range**: darkest real dielectric ~#1c1c1c (charcoal), brightest ~#f0f0f0 (snow). No
   pure black/white.
4. **Variation**: add a `roughnessMap` (noise 0.9-1.1 x) to every large surface. Perfect
   uniformity reads as CG.
5. **Glass/liquid** need an environment to refract; use `transmission` (P) and a visible
   background.

## Table

| Material | color | metal | rough | extra |
|---|---|---|---|---|
| polished steel / chrome | #c4c7c7 / #e0e0e0 | 1 | 0.05-0.12 | |
| brushed stainless | #b8b9b7 | 1 | 0.3-0.4 | anisotropy 0.6 (P), stretched noise roughnessMap |
| aluminium raw | #d0d2d3 | 1 | 0.25-0.4 | |
| anodised aluminium (colour) | hue of anodise, darker | 1 | 0.3-0.45 | |
| cast iron | #4a4a48 | 1 | 0.6-0.8 | noise bump |
| rusty iron | #6b3a1f..#8a4b25 | 0 | 0.85-0.95 | mix with iron by noise mask |
| gold | #ffc356 | 1 | 0.1-0.3 | |
| copper | #f4a37a | 1 | 0.2-0.35 | patina #4f9a85 metal 0 rough 0.8 |
| brass | #e5c27a | 1 | 0.2-0.4 | |
| car paint | any | 0 | 0.35 | P clearcoat 1, clearcoatRoughness 0.03 |
| satin paint (frames, appliances) | any | 0 | 0.4-0.5 | P clearcoat 0.3-0.6 |
| matte paint / wall | any, desaturated | 0 | 0.85-0.95 | |
| glossy plastic (ABS) | any | 0 | 0.2-0.35 | |
| matte plastic | any | 0 | 0.55-0.75 | fine noise bump |
| soft-touch rubber coating | dark | 0 | 0.8-0.9 | |
| rubber tyre | #1e1e1e..#262626 | 0 | 0.85-0.95 | sidewall slightly lighter, text bump |
| silicone | any, slightly washed | 0 | 0.4-0.6 | P sheen 0.2 |
| clear glass | #ffffff | 0 | 0-0.05 | P transmission 1, ior 1.5, thickness 0.005-0.02 |
| frosted glass | #ffffff | 0 | 0.3-0.5 | P transmission 1, ior 1.5 |
| tinted glass | tint | 0 | 0.02 | P transmission 0.9, attenuationColor tint, attenuationDistance 0.1 |
| water | #ffffff | 0 | 0.02 | P transmission 1, ior 1.33, attenuationColor #9fd6d0 |
| screen (off) | #0a0c0e | 0 | 0.05 | P clearcoat 1 |
| screen (on) | content map | 0 | 0.1 | emissiveMap = content, emissiveIntensity 1-1.5 |
| LED / lamp | colour | 0 | 0.3 | emissive colour, intensity 2-10 + bloom |
| ceramic glazed | #f3f1ec | 0 | 0.1-0.2 | P clearcoat 1 |
| porcelain / unglazed | #ece8e0 | 0 | 0.5-0.7 | |
| marble | #e8e6e1 veins #9a9a9a | 0 | 0.15-0.3 | P clearcoat 0.5 |
| concrete | #8f8c87 | 0 | 0.85-0.95 | noise map + specks |
| brick | #8e4a35 var +-10% | 0 | 0.85 | mortar #b5ada2 recessed |
| stone / granite | #7d7a76 speckled | 0 | 0.6-0.9 | |
| asphalt | #3a3a3a | 0 | 0.9 | specks, lighter worn tracks |
| wood oak raw | #b08a5a | 0 | 0.6-0.75 | grain map |
| wood walnut oiled | #5b3a26 | 0 | 0.4-0.5 | grain map |
| wood varnished | as species | 0 | 0.35 | P clearcoat 0.8 |
| plywood edge | layered #c9a77a/#a8865a | 0 | 0.7 | stripes map |
| leather | #6b3e23 / #1f1a17 | 0 | 0.45-0.6 | grain bump, P sheen 0.3 |
| fabric cotton | any | 0 | 0.9-1 | P sheen 0.5, sheenColor lighter, weave bump |
| velvet | saturated | 0 | 0.95 | P sheen 1, sheenRoughness 0.4 |
| denim | #3b4f6b | 0 | 0.9 | twill weave bump |
| paper / cardboard | #f2efe8 / #b99368 | 0 | 0.85-0.95 | |
| skin | #e0ac8a .. #6b4430 | 0 | 0.45-0.55 | P sheen 0.15; transmission 0.05 + thickness for SSS hint |
| hair | dark/brown/blond | 0 | 0.35-0.5 | anisotropy (P) |
| leaf | #4f7a2e..#7ea24a | 0 | 0.5-0.6 | P transmission 0.1, thickness 0.001, DoubleSide |
| bark | #4a3b2e | 0 | 0.9-1 | deep bump |
| snow | #f2f4f7 | 0 | 0.6-0.8 | |
| soil | #4a3829 | 0 | 0.95 | |
| sand | #d8c49c | 0 | 0.9 | fine noise bump |
| ice | #e8f4ff | 0 | 0.05-0.15 | P transmission 0.8, ior 1.31 |

## Wear and life (what makes it read as real)

- **Edges**: paint chips to base metal; anodise lightens; wood edges darken from hands.
- **Touch points** (handles, buttons, grips): lower roughness (polished by hands), slightly
  darker on fabrics.
- **Crevices**: dirt/AO darkening; use `aoMap` or darken vertex colours in concave areas.
- **Top surfaces**: dust (lighter, rougher); sun-fade (desaturate 10-20 %).
- **Bottom**: scuffs, dirt splash on vehicles and buildings (darker band near ground).
- **Water**: streaks under window sills and along vertical surfaces from edges.
Keep it subtle unless the brief asks for "old", "used" or "weathered".

## Colour management

```js
renderer.outputColorSpace = THREE.SRGBColorSpace;      // default r152+
renderer.toneMapping = THREE.ACESFilmicToneMapping;    // or AgXToneMapping for neutral
colorTexture.colorSpace = THREE.SRGBColorSpace;        // only colour/emissive maps
```
