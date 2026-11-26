# Verify: the critique

Run `scripts/render-views.mjs`, then **open `contact-sheet.png` and every `detail-*.png` with
the Read tool**. Answer each question below in writing (a short line each). A "no" is a bug: fix
it, re-render, re-read. Stop only when every answer is "yes" or the user accepted the gap.

## Rubric

**A. Recognition (look at the contact sheet at a glance)**
1. Would someone who owns this object name it from the silhouette alone (clay pass)?
2. Are the proportions right against the measurement table (side and front views)?
3. Is it the right way up, facing the camera in the hero view, sitting on the ground?

**B. Inventory (go line by line through the detail inventory)**
4. Is every inventory item visible in at least one view (or deliberately skipped)?
5. Do the close-ups show the tertiary details (screws, seams, labels, textures)?
6. Do the back, top and low views look finished (no missing faces, no open holes)?

**C. Construction**
7. No floating parts: every part touches what holds it (check `low` and close-ups).
8. No intersections poking through (handles through bodies, wheels through arches).
9. No z-fighting (flickering/striped overlap) on decals, panels, labels.
10. Edges catch highlights (bevels present); no razor-sharp CG edges.
11. Gaps and seams exist where the real object has them.
12. Thin parts have thickness; no see-through backfaces.
13. Symmetric where real, with some asymmetry/variation where real.

**D. Surface and light**
14. Each material is identifiable (metal reads as metal, rubber as rubber).
15. Nothing pure black or blown-out white; highlights have shape.
16. Object is grounded by a shadow; contact points are darker.
17. Dark objects separate from the background (rim light / value contrast).
18. Surfaces have variation (roughness/colour noise, wear) appropriate to the brief.

**E. Technical** (from `report.json`)
19. No console errors; no blank or single-colour frames.
20. Triangle count within budget; reasonable mesh/material count (shared materials).
21. Interactive viewer: controls work, resize works, no runaway CPU when idle.

## Common failures and fixes

| Symptom | Cause | Fix |
|---|---|---|
| looks like a toy / plastic | wide FOV, uniform roughness, no bevels, saturated colours | fov 25-35, roughness map, bevels, desaturate |
| looks flat | lighting from camera, no environment | raking key, RoomEnvironment, rim light |
| floating | no contact shadow, gap to ground | snap to y=0, contact shadow, AO |
| blobby / soft everywhere | `computeVertexNormals` on merged hard parts | keep hard parts separate or split normals at > 30 deg |
| black metal | no environment map | `scene.environment` from PMREM |
| faceted cylinders | too few radial segments | 48-96 for hero parts |
| shimmering shadow acne | bias | `shadow.bias -0.0002`, `normalBias 0.02` |
| washed out colours | no tone mapping / wrong colour space | ACES + sRGB output, colour maps sRGB |
| detail invisible | too small for camera, flat light | bigger/closer shot, raking light, darker crevices |
| repeated parts look stamped | identical instances | jitter rotation/scale/colour 1-5 % |
| plane disappears from behind | single-sided | thickness or `DoubleSide` |
| decal flickers | z-fighting | lift 0.1 mm + `polygonOffset` |

## Report back

After the final pass, tell the user: views checked, what passed, anything intentionally
simplified, triangle count, and show/attach the contact sheet.
