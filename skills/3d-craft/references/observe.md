# Observe: noticing every detail

Most bad 3D is not a modelling failure, it is an observation failure. The model has the parts the
author remembered, not the parts the object has. This file is a protocol for seeing.

## The seven passes

Go through the reference (image, your memory of the object, or both) **seven times**, each time
looking for one thing only. Write what you find as numbered lines in the detail inventory.

1. **Silhouette.** Squint. What outline does it make from the front, side and top? Where are the
   widest and narrowest points? What is the overall bounding box ratio (L:W:H)?
2. **Primary masses (3-7).** The big volumes you would block with boxes, cylinders and spheres.
   How do they connect: butt, overlap, fillet, gap, hinge?
3. **Secondary forms (10-30).** Panels, handles, lids, wheels, limbs, windows, buttons, vents,
   lips, ribs, chamfers. Their position as a fraction of the primary mass ("the handle starts at
   35 % of the height").
4. **Tertiary details (10-50+).** Screws, seams, stitching, labels, grip texture, perforations,
   LEDs, valve stems, hinges, drain holes, mould parting lines, rivets, weld beads, threads.
5. **Joins.** Every place two parts meet: is there a gap, a seam line, a bead, a fillet, a
   gasket, a shadow line? Joins are where the eye checks if something is "real".
6. **Materials and finish.** For each part: what is it made of, how rough, does it reflect, is it
   painted/anodised/brushed/polished/textured, what colour exactly (name a hex and say why).
7. **Life.** Where is it worn, scratched, dusty, faded, dented, fingerprinted? Edges and
   touch-points wear first; crevices collect dirt; top surfaces fade and dust; the bottom scuffs.

Then add **scale cues**: which details a human expects at the planned camera distance.

## Inventory format

```
DETAIL INVENTORY: <object>   bbox L x W x H = 1.75 x 0.60 x 1.05 m
# silhouette
 1 double diamond frame, top tube nearly horizontal, wheels 700c (0.67 m dia)
# primary
 2 front wheel  3 rear wheel  4 frame  5 fork  6 handlebar+stem  7 saddle+post  8 drivetrain
# secondary
 9 tyres 28 mm with rounded profile   10 rims 20 mm deep, braking track
11 hubs with flanges                 12 32 spokes per wheel, 3-cross lacing
...
# tertiary
31 valve stem at one spoke gap       32 spoke nipples at rim
33 chain: 1/2" pitch rollers + plates (instanced)  34 cable housing loops w/ ferrules
...
# materials
50 frame: satin paint, roughness 0.45, clearcoat 0.6, #1f3a5f
51 rims: anodised aluminium, metal 1, rough 0.35, #2a2a2a
...
# life
60 tyre sidewall slightly lighter than tread  61 chain dark, oily (rough 0.3)
# skipped (below 2 px at hero distance): tyre tread sipes, spoke butting
```

## Per-category part checklists

Use these as "did I forget" lists, not as a substitute for looking.

**Product / device**: body shell split line, corner radius, screen + bezel + glass layer,
buttons (proud 0.3-1 mm), ports (recessed, with inner shape), speaker/vent perforations, feet,
camera bump + lens rings, logo (debossed/printed), status LED, hinges, screws on the bottom,
labels, cable strain relief.

**Furniture**: legs (taper, feet/glides), aprons, joinery (dowels, mortise, visible end grain),
cushions (crowned, piping, seams, slight sag), upholstery buttons, edge profiles, wood grain
direction per part, hardware (handles, hinges), floor contact.

**Vehicle**: wheel arches + gap to tyre, tyre sidewall bulge + rim lip, brake disc + calliper
behind spokes, panel gaps, door handles, mirrors, wiper blades, washer jets, lights (housing,
reflector, lens, bulbs), grille mesh depth, badges, window trim + rubber seals, exhaust, number
plate recess, underbody shadow, antenna, fuel flap.

**Building / architecture**: plinth/base course, wall thickness visible at openings, window reveals
+ sills + lintels + frames + mullions + glass, door frame + threshold + handle, roof overhang +
fascia + gutter + downpipe, chimney flashing, drip edges, brick/stone coursing and bond, mortar
recess, weathering streaks under sills, utility boxes, steps with nosing, railings.

**Character / creature**: gesture line, head:body ratio for the style (realistic 1:7.5, heroic
1:8, stylised 1:3-5), eye placement at half the head, eyelids + tear line, nose/mouth planes, ear
placement between brow and nose base, neck taper, clavicles, hands (4 fingers + thumb, knuckles,
nails), clothing folds at joints, seams, hems, buttons, shoe soles, hair clumps not strands.

**Nature**: trees taper and branch (each child thinner, Leonardo's rule: sum of child areas ~=
parent), leaves clustered not uniform, bark crevices, roots flare at ground; rocks have flat
fracture planes + rounded weathered edges + embedded in ground; terrain has erosion, not noise
alone; water has depth colour + edge foam + reflections.

**Food / organic objects**: no perfect symmetry, subsurface/translucency, moisture specular,
crumbs, cut surfaces differ from skin, stems, irregular browning.

**Mechanical**: gears mesh (matching module, tooth count), bearings, shafts with keys, bolts with
washers + thread end, weld beads, cast vs machined surfaces (rough vs smooth), cable runs with
clips, warning labels.

## Reading a reference image (protocol for Read-tool images)

1. State the camera: height, angle, lens (wide = strong perspective, tele = flat).
2. Trace the silhouette in words, top-left clockwise.
3. Grid it mentally into 3 x 3 and list everything in each cell.
4. List every material and every highlight shape (a highlight's shape tells you the surface:
   long streak = cylinder, round dot = sphere, sharp line = bevel, wide soft = rough flat).
5. List shadows: contact shadows show where things touch; their softness shows light size.
6. Note what you cannot see and must infer (the back, the bottom) and say how you will infer it.

## Common things everyone forgets

Wall/sheet thickness - gaps between parts - the underside - contact with the ground - things
that hold other things (brackets, hinges, screws) - cables and their ends - labels and text -
the inside visible through openings - asymmetry (real objects are not mirrored perfectly) -
the fact that round things have a seam, edge or parting line somewhere.
