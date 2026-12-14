# Scene art direction: rooms that read as places

Status: proposal for implementation. Visual brief only, no code changes in this file.

Read with `DESIGN.md`, `docs/feature-contract.md`, and `public/iso-engine.js`. The data
contract already defines `archetype`, `kind`, `parentAgentId`, `taskDetail`, `isSubagent`,
`isLead`, `depth`, `subagentCount`, `updatedMs`, and `alias`. This brief starts after those
fields reach the engine. If the engine still flattens state to `id`, `name`, `status`, and
`lastActiveMs`, add the fields to the engine record first. Do not invent a second payload.

## 0. Scene thesis

The office is a cutaway stage set, not a board game. Each room is read in three layers:

1. Floor plan: zones you can name without the label, such as desks, pantry, meeting nook.
2. Silhouette: one furniture shape that identifies the room at fit-all.
3. Signal: status color, pose, badge, and task bubble.

One room, one silhouette. If all signs are hidden at fit-all, the rooms must still be
separable: office has a desk pod and whiteboard, lab has a bench row and racks, studio has
a pinboard and worktable, library has tall shelves, war room has a round table. Color is
the last differentiator, not the first.

Ground every prop. A desk sits on legs, a monitor sits on a stand, a rack has feet and a
cable, a plant has a pot. No floating slabs and no unlabeled black holes.

Keep the existing language: ink navy, flat shading, functional status colors, signal cyan
only for interaction, no glass outside the top bar and inspector, no gradients or glow.
Warm materials are the counterweight to the cold navy: wood, paper, brass, clay, plant
green at low saturation.

### 0.1 The six moves that matter

1. Read `archetype` and `kind`; stop drawing the universal six-desk grid.
2. Add two back walls, a material floor, and a sign attached to the front lip.
3. Give every workspace a real pantry corner and one signature silhouette.
4. Fix the desk, chair, rack, and plant geometry before adding decoration.
5. Add the task bubble and the war-room table as the two new pieces of information.
6. Stay under 125,000 bytes by data-driving layouts and sharing one prop library.

## 1. Critique of the current scene

Reference: `public/features/office.webp`, 1200 x 750, simulator mode, four rooms
(`atlas-api`, `katalogin-backend`, `nightshift-ui`, `research-notes`). At the time of
capture all four rooms use the same six-desk plan, even though the frozen contract maps
`atlas-api` and `katalogin-backend` to lab, `nightshift-ui` to studio, and
`research-notes` to library.

### 1.1 What looks plain

- Every room is the same 3 x 2 grid of identical desks at `DESKS = [[3,3.2],[5.5,3.2],
  [8,3.2],[3,6.2],[5.5,6.2],[8,6.2]]`. The only difference is the 2px front edge color
  chosen by a hash of the room id. A label and a 2px stripe are doing all of the identity
  work.
- The floor is a full 11 by 9 checkerboard of `#111b2a` and `#0e1624`. At fit-all the
  checker reads as noise, not material, and it is identical in a lab, a studio, and a
  library.
- There are no walls. With no vertical surface there is nowhere to hang a whiteboard, a
  pinboard, a clock, or a shelf, so every room is a floating tray. The room boundary is
  one thin accent line and a shadow.
- The server rack is repeated in every room, including the studio and the library, where
  it is semantically wrong. It is also the darkest object on the floor, so it reads as a
  hole rather than equipment.
- The lounge is repeated in every room: one rug, two armchairs, a crate-like table, a mug,
  and a plant. It is a generic waiting area, not an office pantry, not a lab break area,
  not a library reading corner.
- Lighting is uniform. A room only changes when a monitor lights up or the blocked edge
  pulses. There is no local pool of light, no wall value change, no material contrast.

### 1.2 What is geometrically wrong

- The desk is a solid box: `box(g, cx, cy, 1.35, .7, 9.5, ...)`. There is no knee space
  and no leg gap. The top and the front face form one plinth, so the object reads as a
  crate or a bed, not a desk.
- The desk sides are `#17110e` and `#120d0b` against a floor near `#101a28`. The warm top
  slab appears to float because the sides are effectively black.
- The chair back is 11.2px wide and 9.2px tall, drawn 18.2px above the feet. It is wider
  than the 18px monitor is tall and almost half the agent's 26px height. The back has no
  visible spine or supports and is cached behind the desk, so it reads as a gray rectangle
  behind each monitor. The chair is not smaller than the work surface, which breaks the
  scale read.
- The monitor is centered on the desk at `deskTop = ly(...) - 10`, while the keyboard is
  also placed near the desk center. The monitor should sit on the back edge, keyboard on
  the front edge, so the work surface has a clear near-to-far order.
- The monitor stand is only 4px and the bezel bottom sits at `deskTop - 4`. With the desk
  face black, the stand disappears and the monitor looks detached from the desk.
- The server rack is `0.85 x 0.65 x 26` with a top of `#151e2a` and sides of `#0b131d` and
  `#09111a`. Its only detail is four LEDs and four 0.8px vents at 16% alpha. It is an
  unlabeled black box by construction.
- The plant is a 0.3 x 0.24 x 7 pot with five 4.4 x 1.7px leaf ellipses. At fit-all the
  leaves alias into a green smudge and the pot becomes a vertical tick. It does not read
  as a plant.
- The lounge rug is `#182335` on a floor near `#111b2a`, with a 1px accent at 58% alpha.
  The value difference is too small to survive fit-all. The rug is invisible at mobile
  scale.
- The room sign is a screen-space card at `room.oy + 134`, 26px below the pod's bottom
  corner. It floats in the void with no stem, no plate, and no relationship to the front
  edge. It reads as HUD, not as a sign on the room.
- The two armchairs use a 0.6 x 0.52 x 6 seat and a 0.6 x 0.14 x 13 back. There are no
  arms and no cushion, so at fit-all they read as partitions.
- The room hit area includes the label rectangle, but the visual sign is not attached to
  the room. A new sign must still register its rect for room selection.

### 1.3 Scale and proportion problems

Use one ruler across the whole scene: 1 tile is about 0.6m in plan and 1px of height is
about 6.7cm. Check every prop against it, then allow stylization.

- Agent standing height is 26px, about 1.75m. Desk top at 10px is about 0.67m. That part
  is correct. The desk body, however, is 9.5px of solid cabinet, which is wrong.
- A chair back should be about 0.45m and the monitor about 0.5m wide. The current chair
  back is bigger than the monitor. Shrink the back and widen the screen.
- A server rack is about 2m tall, so 26px is right, but its 0.85 x 0.65 tile footprint is
  too thin. It needs depth, feet, and an inset front so it does not read as a slab.
- A fridge is about 1.8m, so 24px. The current scene has no fridge at all. A coffee counter
  is about 0.9m, so 10.5 to 11px, which the current engine has no version of.
- Six desks at 2.5 x 3 tile pitch fill a 5 x 3 tile band of an 11 x 9 room. That is why the
  room has large empty bands and why every desk feels like an island. Group desks or
  change the plan per archetype.
- The room sign is 32px tall on a 560px wide pod. At 1440x900 fit-all it is readable, but
  it belongs to the void. Attach it to the front lip.

### 1.4 Contrast and legibility problems

- Floor `#111b2a` against background `#070a10` is a very small value step. At mobile fit
  (about 0.42 zoom) the 2px accent edge becomes 0.84px, so the room boundary nearly
  disappears.
- Desk sides `#17110e` and `#120d0b` against floor `#101a28` are near-equal in value. The
  desk has no silhouette at fit-all except the warm top.
- Chair `#223044` on floor `#101a28` is low contrast. At 0.42 zoom it becomes a dark blur.
- Rack `#151e2a` on floor `#101a28` is low contrast and lacks a light edge. The four LEDs
  become the only readable part, which is why it reads as a black box with dots.
- Rug `#182335` against floor `#111b2a` is about one value step. The accent border at 58%
  alpha is too faint.
- Plant `#3d6856` and `#345a4b` are acceptable hues, but 4.4 x 1.7px leaves are below the
  readable size at fit-all.
- The room accent dot in the sign is 2.6px radius, about 2px at mobile. It reads as a
  speck, not a room marker.
- The current rack uses `#7dd3fc`, the interaction cyan, as decorative LED color. That is
  a design-language violation. An LED can be a functional `working` color or off. It must
  not be signal cyan when it is not interactive.
- Badges use `ctx.shadowColor` and `shadowBlur = 6`, and monitors get extra glow rectangles
  outside the bezel. That is glow soup at small sizes. Keep the status color, remove the
  blur.

### 1.5 What to remove

Remove these in the first implementation pass, not later:

1. The 11 x 9 checkerboard floor. Replace it with a flat floor, one material pattern, and
   at most two zone rugs or mats.
2. The six-desk `DESKS` grid from every room. Keep a desk layout only where the archetype
   needs it, with a seat count that matches the plan.
3. The 20-entry `STANDS` scatter. Idle agents go to named pantry, reading, or nook anchors.
   Remove the `+0.45/+0.3` fallback that can push agents off the pod.
4. The armchair lounge from every room. Keep seating only where it is part of the
   archetype: meeting nook, studio bench, library reading chair, war room coffee corner.
5. The freestanding black rack as currently drawn. Replace it with a rack that has a
   frame, inset front, feet, vents, one functional LED, and a label plate. Only labs,
   offices, and war rooms get one.
6. The monitor glow rectangle outside the bezel and the badge `shadowBlur`. Keep the lit
   screen inside the bezel and the 1px status edge.
7. The floating sign. Replace it with a plate attached to the front lip.
8. Duplicate counts in the sign when a team count badge is present.
9. Decorative signal cyan anywhere in the office. Selection, focus, and the copy action
   keep cyan; props do not.
10. The green plant speck. Replace it with a readable 18px plant with a pot, stems, and
    5px leaves, and use at most two per room.

## 2. Fixed frame, palette, and draw rules

### 2.1 Coordinate frame

Use the existing tile math and do not change `TW 56`, `TH 28`, `HW 28`, `HH 14`, `BASE 18`:

```js
lx(u, v) = (u - v) * 28 - 28
ly(u, v) = (u + v) * 14 - 140
```

The pod is an 11 by 9 tile rectangle in engine space:

| Point | Tile (u,v) | Screen (x,y) |
| --- | --- | --- |
| top | 0,0 | -28,-140 |
| right | 11,0 | 280,14 |
| bottom | 11,9 | 28,140 |
| left | 0,9 | -280,-14 |

The usable interior is `u 0.5..10.5`, `v 0.5..8.5`. The screen extent is x -280..280 and
y -140..140. The brief's shorthand `x -10..10, y 0..9` is the same floor measured as 20
half-tiles across (screen x -280..280) and 9 tile rows deep. The engine's `u` axis runs
0..11 because the diamond's right corner sits at u=11. All prop tables in this brief use
`(u,v)`, the coordinates typed into `lx` and `ly`. Use the half-tile ruler only for quick
visual measurement, never in code.

The pod cache must grow for walls. Current cache bounds are `X -302, Y -150, CW 604,
CH 348`. Use `X -302, Y -200, CW 604, CH 380` so a 40px wall cap and a 24px fridge fit.
Update `roomVisible` and `fitAllView` top extent from `-150` to about `-200`. The sign stays
out of the cache because it is screen-space.

### 2.2 Scale ruler

- 1 tile: about 0.6m in plan.
- 1px of height: about 6.7cm.
- Agent: 26px, about 1.75m.
- Desk top: 10px, about 0.67m.
- Counter: 10.5 to 11px, about 0.74m.
- Fridge: 24px, about 1.6m.
- Rack: 26px, about 1.75m.
- Wall: 30 to 38px, about 2.0 to 2.5m.
- Chair back: 7 to 8px, about 0.5m.
- Monitor screen: 11 to 12px high, about 0.75m including bezel. Stylized, not literal.

### 2.3 Palette

Base scene tokens. The engine can keep them as hex strings and use the existing `shade`
helper for three-tone props.

| Token | Value | Use |
| --- | --- | --- |
| ink-bg | `#070a10` | canvas background |
| ink-950 | `#05080f` | deepest shadow, plinth bottom |
| ink-900 | `#0b111a` | cards, sign fill, rack front |
| ink-800 | `#101a28` | floor base fallback, pod side |
| paper | `#ece6da` | text, 1px top edges |
| paper-dim | `#c8d2dd` | secondary sign text, screen content |
| mute | `#9fb0c2` | sign meta, name row |
| wood-d | `#3a2b22` | desk side, shelf side |
| wood | `#4a372b` | desk face, counter face |
| wood-l | `#5e4735` | desk top, shelf top |
| metal-d | `#1a2531` | rack side, chair frame |
| metal | `#2a3947` | rack front, monitor bezel |
| metal-l | `#3c4e60` | rack top, chair seat |
| plant-d | `#335846` | leaf shadow |
| plant | `#4c7a60` | leaf |

Functional status colors, exact and only for state: working `#5eead4`, blocked `#fbbf24`,
idle `#94a3b8`, done `#4ade80`, error `#fb7185`. Interaction cyan `#7dd3fc` is only for
selection, focus, and the copy action.

Archetype accents. Use one fixed accent per archetype, not a random hash hue. Saturation
stays at or below 35%.

| Archetype | Accent | Floor | Wall | Rug |
| --- | --- | --- | --- | --- |
| office | `#5c8fb0` slate | `#16202b` | `#1b2634` | `#223246` |
| lab | `#6b8fa3` steel | `#121d24` | `#18252d` | `#1b2a33` |
| studio | `#9a7a63` clay | `#1a1b22` | `#22232b` | `#2b2530` |
| library | `#a08b5f` brass | `#191711` | `#211d17` | `#2c2620` |
| war-room | `#8a5a52` oxblood | `#151b24` | `#1c2531` | `#2f2429` |

Accent use is limited to the 2px front lip, the 1px rug border, the sign's 3px left tick,
and a 3px detail on one prop. Never fill a large surface with an accent. Never use a status
color as room decoration.

### 2.4 Shading and edge rules

Every 3D prop uses exactly three flat tones, no gradient:

- Top face: material +8 to +12%.
- Face toward screen-left: material -10 to -14%.
- Face toward screen-right: material -24 to -30%.
- 1px top edge: `rgba(236,230,218,0.14)`.
- 1px base contact: `rgba(5,8,15,0.62)`.
- Contact shadow: flat ellipse `rgba(0,0,0,0.24)`, width 18 to 28px, height 4 to 8px,
  no blur.

Every prop must be at least one value step lighter or darker than the floor it sits on. If
it is not, add a 1px paper edge at 14%. No prop may be darker than `#141c28` except the
rack front and contact shadows.

No `shadowBlur`, no `ctx.filter`, no per-frame gradients. The only gradient in the scene
remains the existing one-time canvas vignette.

## 3. Room archetype system

### 3.0 Shared shell

- Two back walls: one along `u = 0.2`, one along `v = 0.2`, each 4px thick, 30 to 38px high
  depending on archetype. The walls form a V opening toward the viewer. No front walls, no
  ceiling.
- Wall construction: 3px baseboard `#0b1119`, body in the archetype wall color, 2px top cap
  at +8%, 1px vertical seam every 1.2 tiles at 8% ink, 1px contact line at the floor.
- Floor: flat archetype color, one material pattern only. No checker. Seams are 1px at 6 to
  8% ink and run in one direction only.
- Front lip: keep the existing 18px plinth. Draw the 2px accent on the two front edges, plus
  a 1px paper edge at 10% on the top lip so the boundary survives fit-all.
- Entry: a 1.2 x 0.6 tile mat at `(9.5, 8.1)`, 1px accent border, no height. All arriving
  agents walk from here.
- Room sign: see section 4.15. It is screen-space, attached to the front corner at local
  `(4, 126)`, 158 x 34 at normal zoom and 138 x 24 at `z < 0.55`.
- Cache split: back layer and front layer. Back layer contains floor, seams, rugs, light
  pools, walls, wall props, shelves, plants, chairs, stools, and all contact shadows. Front
  layer contains desks, monitor chassis, tables, counters, fridges, coffee machines, racks,
  easels, and worktables. Seated agents on the far side draw before the front layer; seated
  agents on the near side draw after it; standing and walking agents draw after it. This is
  what makes a desk hide a seated agent's legs and a table hide a far-side subagent. The
  lit part of a working monitor, rack LEDs, status column LEDs, and seated arms are always
  dynamic overlays after the front layer, never baked into a cache.

### 3.1 Office

Read: a four-person desk pod with a small meeting nook. This is the default room for
ordinary ticket work.

Floor plan: desk pod left of center, meeting nook front-right, pantry front-left, IT corner
back-right, entry front center-right.

| Zone | Rectangle (u,v) | Contents |
| --- | --- | --- |
| desk pod | 2.6..6.8, 2.4..5.6 | 4 desks on one rug, 4 chairs |
| pantry | 0.5..2.6, 5.6..8.7 | counter, fridge, coffee machine, 2 stools |
| meeting nook | 7.0..9.2, 5.5..7.2 | low table, 2 stools, 2 laptops |
| IT corner | 8.0..10.5, 0.9..4.4 | rack, filing cabinet, printer |
| entry | 8.8..10.2, 7.6..8.6 | mat |

Signature props:

| Prop | Anchor (u,v) | Notes |
| --- | --- | --- |
| desk A-D | 3.4,2.9 / 5.8,2.9 / 3.4,4.9 / 5.8,4.9 | 1.3 x 0.65, top at 10px, legs |
| chair A-D | desk minus 0.62,0.62 | back 9 x 7, no oversized back |
| whiteboard | wall v=0.25, u 3.6..5.8 | 18px high, bottom at 12px |
| filing cabinet | 8.5,2.8 | 0.8 x 0.7 x 15, 3 drawers |
| printer | 9.5,3.8 | 0.9 x 0.8 x 13, paper tray |
| rack | 9.8,1.4 | 0.85 x 0.7 x 24, one functional LED |
| meeting table | 8.0,6.2 | 1.2 x 0.7 x 8.5, 2 laptops |
| coffee counter | 1.0,7.4 | 0.65 x 2.2 x 10.5, sink, machine |
| fridge | 1.0,6.0 | 0.7 x 0.65 x 24 |
| plant | 0.8,4.0 and 10.2,7.4 | 18px, 2 max |

Wall: 30px warm navy `#1b2634`, acoustic panel seams, a 10px clock on wall `u=0.25, v=2.8`.

Rug: 4.8 x 3.0 at `(4.6,3.9)`, `#223246`, 1px slate border, two 1px stripes at 6% paper.
Meeting mat: 2.2 x 1.5 at `(8.0,6.2)`, same base, no stripes.

Lighting: one flat 2.6 x 1.7 pool at 4% paper under the meeting nook. Monitors carry the
working light. No lamp pool needed.

Palette: slate accent, walnut desk, warm paper, one plant green. Do not use teal or amber
on props.

Agents: working at the 4 desks first, then the 2 meeting stools with laptops. Blocked stands
at `(u+0.85, v+0.15)` from their desk, or `(u+0.55, v+0.55)` from a meeting stool. Idle at
the pantry stools `(1.9,7.3)`, `(1.9,8.1)`, then the nook `(7.4,6.0)`, `(8.6,6.5)`, then
the plant corner `(10.0,7.7)`.

### 3.2 Lab

Read: a bench lab with equipment, racks, and a stand-up huddle. It should feel harder and
cooler than the office.

Floor plan: four benches in a row across the back, racks at the right, equipment at the
left, anti-static mat and aisle in the middle, huddle front-right, pantry front-left.

| Zone | Rectangle (u,v) | Contents |
| --- | --- | --- |
| bench row | 1.6..9.2, 2.45..3.15 | 4 benches, 4 stools |
| equipment | 0.5..1.8, 1.6..2.4 | equipment cart, scope |
| racks | 9.2..10.4, 0.8..2.4 | 2 racks, cable tray |
| mat | 1.5..8.1, 3.0..5.4 | 6.6 x 2.4 anti-static mat |
| huddle | 7.3..8.7, 5.6..7.1 | round table, 3 stools |
| pantry | 0.6..2.0, 6.2..7.9 | cart, kettle, mini fridge |
| entry | 8.8..10.2, 7.6..8.6 | mat |

Signature props:

| Prop | Anchor (u,v) | Notes |
| --- | --- | --- |
| bench A-D | 2.4,2.8 / 4.4,2.8 / 6.4,2.8 / 8.4,2.8 | 1.6 x 0.7, 4 metal legs, lower shelf |
| bench stool | bench minus 0.5,0.5 | backless, 11px |
| rack 1-2 | 9.8,1.1 / 9.8,2.0 | 0.85 x 0.7 x 24, one LED each |
| equipment cart | 1.3,2.0 | 0.9 x 0.7 x 22, scope face, 2 shelves |
| parts shelf | 0.7,4.4 | 0.45 x 1.8 x 18, bins |
| anti-static mat | 4.8,4.2 | 6.6 x 2.4, 1px steel border, corner marks |
| huddle table | 8.0,6.3 | round r=0.65, 3 stools, 2 laptops |
| status column | 10.4,3.8 | 3px post, 22px, working LED only |
| incident board | wall v=0.25, u 3.8..5.6 | 16px high, one paper strip |
| pantry cart | 1.3,7.5 | 1.2 x 0.6 x 10, kettle, cups |
| mini fridge | 1.0,6.6 | 0.65 x 0.65 x 16 |

Wall: 32px `#18252d`, 2px cable tray at 18px, two 1px conduits, 1px paper safety stripe at
6px. No amber warning strip; amber belongs to blocked state.

Rug: the anti-static mat is the rug. No second rug. Mat fill `#1b2a33`, 1px steel border,
four 4px corner L marks at 10% steel.

Lighting: a flat 6.8 x 1.8 pool at 3% paper over the bench aisle. The status column LED is
functional only: `working` teal when the room has a working agent, otherwise dark.

Palette: steel, metal, paper labels, one plant. No wood except stool seats.

Agents: working at the 4 bench stools first, then 2 huddle stools. Blocked stands in the
aisle at `(u+0.5, v+1.0)` from a bench, or `(u+0.5, v+0.6)` from huddle. Idle at the pantry
`(1.8,7.2)`, then huddle stools, then `(9.4,7.0)` near the status column.

### 3.3 Studio

Read: a small design studio with two drawing desks, a big worktable, and a pinboard. It
should feel warmer and more material than the lab.

Floor plan: drawing desks back-left, pinboard on the back wall, worktable right of center,
material shelf on the right wall, easel back-right, lounge bench front-center, coffee cart
front-left.

| Zone | Rectangle (u,v) | Contents |
| --- | --- | --- |
| drawing desks | 1.8..5.4, 2.45..5.25 | 3 desks, 3 chairs |
| pinboard wall | 2.8..5.2, v 0.25 | 2.4 x 0.9 cork board |
| worktable | 5.5..8.9, 3.8..6.2 | 2.4 x 1.3 table, 3 stools, rug |
| material shelf | 9.8..10.4, 2.1..4.3 | 0.45 x 2.2 x 20, rolls and boards |
| easel | 8.35..9.05, 2.25..2.95 | A-frame, 22px, canvas 10 x 12 |
| lounge bench | 5.55..7.25, 7.1..7.9 | 1.7 x 0.75 x 8 |
| coffee cart | 0.5..1.9, 7.3..7.9 | 1.4 x 0.6 x 10 |
| entry | 8.8..10.2, 7.6..8.6 | mat |

Signature props:

| Prop | Anchor (u,v) | Notes |
| --- | --- | --- |
| drawing desk A-C | 2.5,2.8 / 4.7,2.8 / 2.5,4.9 | 1.4 x 0.7, clamp lamp, drawing board wedge |
| desk chair | desk minus 0.62,0.62 | normal chair |
| worktable | 7.2,5.0 | 2.4 x 1.3 x 10, cutting mat, 3 stools |
| work stool | 6.5,4.4 / 7.9,4.5 / 7.2,6.0 | backless, 11px |
| pinboard | wall v=0.25, u 2.8..5.2 | cork, 6 paper swatches, no text |
| material shelf | 10.2,3.2 | 0.45 x 2.2 x 20, rolled paper tubes |
| easel | 8.7,2.6 | two legs, canvas, no perspective trick |
| lounge bench | 6.4,7.5 | 1.7 x 0.75 x 8, two cushions |
| coffee cart | 1.2,7.6 | 1.4 x 0.6 x 10, kettle, cups |
| mini fridge | 1.0,6.5 | 0.65 x 0.6 x 16 |
| plant | 10.1,7.6 and 0.8,5.8 | 18px, 2 max |

Wall: 34px charcoal `#22232b`, cork pinboard, two 12 x 16 paper posters at 14..30px with
1px frames. No fake typography, no color swatch rainbow.

Rug: 3.4 x 2.4 at `(7.2,5.0)`, `#2b2530`, 1px clay border. No second rug under the desks;
use flat clamp-lamp pools instead.

Lighting: flat 3.2 x 2.0 pool at 4% paper under the worktable, plus 1.2 x 0.8 pools at 4%
under the two clamp lamps. No gradient.

Palette: clay, charcoal, cork, paper, plant. No neon.

Agents: working at the 3 drawing desks first, then 2 worktable stools. Blocked at
`(u+0.85, v+0.15)` from a desk, or `(u+0.6, v+0.75)` from the worktable. Idle at the coffee
cart `(1.8,7.2)`, lounge bench `(6.4,7.1)`, worktable stool `(7.5,6.4)`, then `(9.9,7.0)`.

### 3.4 Library

Read: a quiet reading room with tall shelves, one long table, and a reading chair. It should
feel denser and taller than the other rooms.

Floor plan: long reading table center-left, three tall shelves across the back, one shelf
on the left wall, card catalog and return cart right, reading chair front-left, bench on
the right wall, tea cart front-left.

| Zone | Rectangle (u,v) | Contents |
| --- | --- | --- |
| reading table | 3.0..5.8, 3.85..4.95 | 2.8 x 1.1 table, 4 chairs, 4 laptops |
| back shelves | 1.7..8.7, 0.45..0.95 | 3 tall shelves |
| left shelf | 0.4..0.9, 1.8..3.8 | 1 tall shelf along the left wall |
| catalog | 8.6..9.8, 2.0..2.8 | card catalog, 12 drawers |
| return cart | 8.7..9.7, 4.7..5.3 | 1.0 x 0.6 x 12, 3 books |
| reading chair | 1.2..2.1, 6.1..7.1 | chair, side table, floor lamp, mat |
| bench | 9.8..10.6, 5.5..7.3 | upholstered bench |
| tea cart | 0.5..1.9, 7.7..8.3 | 1.4 x 0.55 x 10 |
| entry | 8.8..10.2, 7.6..8.6 | mat |

Signature props:

| Prop | Anchor (u,v) | Notes |
| --- | --- | --- |
| long table | 4.4,4.4 | 2.8 x 1.1 x 10.5, 4 seats |
| table chair | 3.6,3.45 / 5.2,3.45 / 3.6,5.35 / 5.2,5.35 | 4 chairs |
| bookshelf A-C | 2.6,0.7 / 5.2,0.7 / 7.8,0.7 | 1.8 x 0.45 x 34, 4 shelves |
| bookshelf D | 0.65,2.8 | 0.45 x 2.0 x 34, along left wall |
| card catalog | 9.2,2.4 | 1.1 x 0.7 x 14, 3 x 4 drawer face |
| return cart | 9.2,5.0 | 1.0 x 0.6 x 12, 3 book bars |
| reading chair | 1.6,6.6 | 0.85 x 0.85 x 15, arms |
| side table | 2.4,7.0 | 0.5 x 0.5 x 8, small lamp |
| floor lamp | 2.8,6.2 | 1px pole, 26px, 8 x 4 shade |
| bench | 10.2,6.4 | 0.7 x 1.8 x 8, along right wall |
| tea cart | 1.2,8.0 | 1.4 x 0.55 x 10, kettle, cups |
| plant | 9.9,7.9 and 0.7,5.6 | 18px, 2 max |

Wall: 38px warm plaster `#211d17`, 2px picture rail at 26px, two framed paper rectangles
10 x 13 at 14..27px. No readable text.

Rug: 3.4 x 2.2 at `(4.4,4.4)`, `#2c2620`, 1px brass border. Reading mat 1.6 x 1.2 at
`(1.6,6.6)`, same family.

Lighting: flat 3.2 x 2.0 pool at 5% paper over the table, and 1.4 x 1.0 at 5% under the
reading lamp. This is the warmest room.

Palette: brass, walnut, paper, low plant green.

Agents: working at the 4 table seats first, then the reading chair with a laptop. Blocked
stands at the table ends `(2.8,3.8)`, `(6.0,3.8)`, `(2.8,5.0)`, `(6.0,5.0)`, one per agent.
Idle at the reading chair `(1.6,6.6)`, bench `(9.6,6.4)`, tea cart `(1.6,7.7)`, then floor
lamp `(2.9,6.9)`.

### 3.5 War room (team rooms)

Read: a round table where a lead and its subagents work as a group. This is the only
archetype for `kind: "team"`. It must never look like a workspace office.

Floor plan: round table on a rug at center, 8 seats around it, whiteboard on the back wall,
credenza on the left wall, coffee bar front-left, side table right, floor lamp and plant
front-right.

| Zone | Rectangle (u,v) | Contents |
| --- | --- | --- |
| table | 4.35..6.65, 3.15..5.45 | round table r=1.15, 8 seats |
| whiteboard | 2.8..6.2, v 0.25 | 3.4 x 1.0 board, 8 sticky notes |
| credenza | 0.4..1.1, 2.25..4.55 | 0.65 x 2.3 x 13, coffee pot, cups |
| coffee bar | 0.5..2.3, 5.6..8.7 | counter, fridge, machine |
| side table | 8.6..9.2, 2.7..3.3 | 0.6 x 0.6 x 8, power strip |
| lounge corner | 8.8..10.5, 5.8..8.5 | floor lamp, plant, overflow stand spots |
| entry | 8.8..10.2, 7.6..8.6 | mat |

Round table seats, table center `(5.5,4.3)`, radius 1.55:

| Seat | u,v | Role |
| --- | --- | --- |
| 0 | 4.40,3.20 | lead, tall chair, at the head |
| 1 | 5.50,2.75 | subagent stool |
| 2 | 6.60,3.20 | subagent stool |
| 3 | 7.05,4.30 | subagent stool |
| 4 | 6.60,5.40 | subagent stool |
| 5 | 5.50,5.85 | subagent stool |
| 6 | 4.40,5.40 | subagent stool |
| 7 | 3.95,4.30 | subagent stool |

Fill seats clockwise from 1 to 7. Extra subagents, up to the contract cap of 10, stand at
`(8.8,2.4)`, `(9.4,3.4)`, `(2.8,6.8)` with laptops on the side table or counter. The count
badge always shows the full visible subagent count, not the seated count.

Signature props:

| Prop | Anchor (u,v) | Notes |
| --- | --- | --- |
| round table | 5.5,4.3 | r=1.15, top 10.5px, pedestal and base |
| lead chair | 4.40,3.20 | 9 x 7 back, 3px accent tab |
| 7 stools | seat table above | backless, 11px |
| whiteboard | wall v=0.25, u 2.8..6.2 | 22px high, 8 sticky notes |
| sticky notes | board grid 6 x 2 | 4 x 4px, 4 muted colors |
| credenza | 0.7,3.4 | 0.65 x 2.3 x 13, 2 doors, coffee pot |
| coffee counter | 1.0,7.4 | 0.65 x 2.2 x 10.5, sink, machine |
| fridge | 1.0,6.0 | 0.7 x 0.65 x 24 |
| floor lamp | 9.6,6.4 | 26px, 8 x 4 shade, flat pool |
| side table | 8.9,3.0 | 0.6 x 0.6 x 8, power strip |
| plant | 10.2,7.8 and 0.7,5.0 | 18px, 2 max |

Wall: 36px `#1c2531`, whiteboard with a 1.5px metal frame, no count board (the sign counts).
A 2px oxblood accent line at 8px along the wall is allowed, once.

Rug: 3.8 x 2.8 at `(5.5,4.3)`, `#2f2429`, 1px oxblood border. Seats sit on the rug.

Lighting: flat 1.8 x 1.1 pool at 5% paper under the floor lamp, plus a 2.4 x 1.6 pool at 4%
around the table. No lamp bloom.

Palette: oxblood, walnut, paper, steel, one plant.

Agents: lead seated at seat 0, subagents at seats 1 to 7. Working and blocked stay at the
table. Blocked stands 0.55 tiles radially outward from their seat, so the chair is still
visible. Idle subagents stay at their seat and lean back; do not send the whole team to the
pantry. Done and error subagents walk to the coffee bar during their 10s badge, then leave.
Overflow subagents stand at the sideboard spots. The lead is never drawn in a workspace
room at the same time.

Empty seats: always draw all 8 seats, including empty ones, so the room reads as a room for
a group. Empty stools use the same mesh at full opacity; do not ghost them.

### 3.6 Capacity and overflow

| Archetype | Primary seats | Overflow seats | Total |
| --- | --- | --- | --- |
| office | 4 desks | 2 meeting stools | 6 |
| lab | 4 benches | 2 huddle stools | 6 |
| studio | 3 desks | 2 worktable stools | 5 |
| library | 4 table chairs | 1 reading chair | 5 |
| war room | 8 table seats | 3 sideboard stands | 11 |

If a workspace room has more working agents than seats, the extra agents stand at the
pantry counter with a 7 x 4px laptop on the counter, max 2. Do not invent a new chair in
the aisle. If a team room overflows, use the three sideboard spots, never extra chairs
around the table.

## 4. Prop geometry guide

All dimensions are tile footprint (u x v) and height in px. Materials refer to the palette.
The `box` helper stays the base, but add a `slab` helper for a top at a given elevation and
`post` for legs.

### 4.1 Desk with legs

- Footprint 1.3 x 0.62. Top slab 2.5px thick, top surface 10px above floor, 0.06 tile
  overhang on all sides.
- Four legs 2 x 2px, inset 0.08 tile, from 0.8px to 8px. Rear legs first, then slab, then
  front legs; the legs stay visible below the slab.
- One modesty panel 0.9 x 0.05 x 4 at the back, optional. One 0.2 tile cable notch.
- Colors: top `wood-l`, left `wood-d`, right `#2c211a`, 1px paper edge 14%, legs `metal-d`.
- Contact shadow 26 x 6 at 24%. No solid 9.5px cabinet. Knee space must be visible at
  `z >= 0.9`; at fit-all the leg gap can read as a 1px dark line.
- Lab bench variant: 1.6 x 0.7, top 11px, four square metal legs, lower shelf at 4px.
- Studio drafting variant: 1.4 x 0.7, top 10.5px, a 0.18 tile raised back board at 2px, a
  5 x 3 clamp lamp at the back-left corner.

### 4.2 Monitor and laptop

- Monitor: screen 20 x 11px, bezel 1.5px, stand base 6 x 2px at the desktop, neck 2 x 3.5.
  Place at desk center `v - 0.18`, so the keyboard has the front edge.
- Colors: bezel `metal`, screen `#071019`, 1px paper edge 14%. The bezel and dark screen
  are cached; the lit fill is a dynamic overlay. Working: inner screen fill
  `rgba(94,234,212,0.55)` with two 1px ink bars. Idle: screen `#0a121c` with one 1px paper
  line at 8%. Blocked: amber inner screen at 0.35. No glow outside the bezel.
- Keyboard: 0.48 x 0.2 tile flat quad at `v + 0.14`, fill `#243342`, top edge 12% paper.
- Laptop: base 9 x 4px, screen 8 x 5px tilted 12 degrees in 2D, open. Used on the library
  table, worktables, and sideboards. Screen content same rules as monitor but 1 bar max.
- Dual monitor only on the lab bench, two 11 x 8 screens with a 2px gap. No triple.

### 4.3 Chair and stool

- Chair footprint 0.52 x 0.44. Seat top at 6px, ellipse 11 x 5. Backrest 9 x 7px from 8 to
  15px, offset 3px toward the back, 2.5px thick. Two 1px supports from seat to back.
- 5-star base: 4 spokes 1px, radius 5px, casters 1.5px. Colors: seat/back `#2a3a52`, frame
  `#0b111a`, 1px paper edge 14%.
- Chair center is the seat anchor. The agent is drawn at the same anchor; the back peeks
  behind the shoulders. Never let the back exceed 9px wide or 15px high.
- Stool: 0.38 x 0.38, seat ellipse 8 x 4 at 9px, three 1px legs, no back. Used at counters
  and the war table. Lead chair only gets a back and a 3px accent tab.

### 4.4 Coffee counter

- Footprint 0.65 x 2.2 (axis along v) or 2.2 x 0.65 (axis along u). Height 10.5px.
- Top slab 2px with a 0.05 tile overhang. Cabinet front 6px, toe kick 2.5px, two door seams
  at 8% ink, two 1 x 2 handles. Backsplash 16px high, 0.08 tile deep.
- Colors: top `wood-l`, face `wood`, left `wood-d`, right `#2c211a`, 1px paper edge 14%.
- On top: coffee machine, sink 1.2 x 0.8 with 1px rim, two cups 2 x 2, one kettle. No
  steam. Contact shadow 18 x 6.

### 4.5 Fridge

- Footprint 0.7 x 0.65. Height 24px tall, 16px mini.
- Top face `metal-l`, left `metal`, right `metal-d`, 1px paper edge 14%. Door seam at 55%,
  handle 1 x 4 vertical, rubber gasket 1px `#0b111a`. Two magnets 2 x 2, no text.
- Feet 2px, contact shadow 12 x 4. Do not use black. A fridge should read as a box with a
  door, not a monolith.

### 4.6 Coffee machine

- Footprint 0.4 x 0.32, height 8.5, sits on the counter top.
- Body `metal`, front `metal-d`, top `metal-l`; group head 3 x 2, spout 1.5px, cup 3 x 2.
  One 1px indicator in `paper-dim`. Do not tint it with a status color. No red, no amber,
  no steam.
- Draw order: machine after the counter top, cup after the machine.

### 4.7 Plant

- Pot footprint 0.3 x 0.26, height 5px. Rim 1px at +8%, pot `#6b4b3a`, left `#553a2c`.
- Five leaves 5 x 2.2px on 1px stems, total height 18px, fan angles from -150 to -30
  degrees. Fill `plant` and `plant-d`, 1px `#16231c` outline. No leaf gradient.
- Contact shadow 14 x 4. Max two plants per room. At `z < 0.7`, draw 3 leaves only.

### 4.8 Whiteboard and pinboard

- Wall-mounted 2D parallelogram, not a box. Whiteboard 2.2 x 0.7 tile plane, 18px high,
  bottom 12px above floor. Frame 1.5px `metal`, surface `#b9c3cf` at 85%, 1px inner line.
- Content: 3 to 5 static 2px strokes at 20% ink, two 4 x 4 sticky notes, no words. Team
  whiteboard: 8 sticky notes in a 6 x 2 grid, muted `#c9a85f`, `#7d9a86`, `#b07a63`,
  `#b9c3cf`; one folded corner per note, 1px.
- Studio pinboard: cork `#6e5a44` with 6 paper rectangles and 2 color chips. No readable
  text.
- Draw the board before any wall-mounted note. Do not let sticky notes cross the frame.

### 4.9 Server rack

- Footprint 0.85 x 0.7, height 26px. Frame 1.5px `metal-l`, top `metal-l`, left `metal`,
  right `metal-d`, front inset `#0f1722`.
- Front: 5 horizontal unit gaps 1px at 18% ink, 2 vertical rails, one 3px LED, one 10 x 3
  label plate (no text at fit-all), two 1px handles. Four feet 2px. One 2px cable curve from
  the back to the floor.
- LED is functional: `working` teal when the room has a working agent, otherwise off
  `#26313f`. Never signal cyan.
- Contact shadow 18 x 5. At `z < 0.55`, skip vents and label, keep frame and LED.

### 4.10 Bookshelf

- Footprint 1.8 x 0.45 along the back wall, or 0.45 x 1.8 along a side wall. Height 34px.
- Back panel `#1a1410`, sides `wood-d`, top `wood`, 1px paper edge 12%. Four shelves 2px,
  one 1.5px center divider. Books are 1.5 to 3px vertical bars in muted wood, paper, moss,
  and steel; never status colors. Deterministic by room id plus shelf index.
- A 2px cornice at the top. Feet 2px. At `z < 0.7`, draw books as 2px blocks, no spines.

### 4.11 Round meeting table

- Radius r=1.15 tile, top at 10.5px. Screen ellipse axes: rx = 39.6 * r, ry = 19.8 * r.
  For r=1.15, rx 45.5, ry 22.8.
- 2px rim at +8%, pedestal 5 x 9px, base ellipse 18 x 8, contact shadow 28 x 9.
- Top `wood-l`, rim `wood`, pedestal `metal-d`, 1px paper edge 14%. On top: a 4 x 3 paper
  name tent at the lead seat, one cup per occupied seat, max 4.
- Seats at radius 1.55, as listed in 3.5. The lead chair is the only chair with a back.

### 4.12 Stools

- 0.38 x 0.38, seat ellipse 8 x 4 at 9px, three legs 1px, foot ring 1px at 3px.
- Seat `wood` or `#2a3a52` for the war room, legs `metal-d`, 1px paper edge 14%.
- Backless, so side-seat agents remain readable. Draw before agents (back cache).

### 4.13 Rug

- Flat quad, no height, no shadow. 1px border inset 3px at accent, plus two 1px stripes at
  6% paper optional.
- Sizes and colors per archetype in section 3. Rugs sit above the floor and below every
  prop. No fringe, no tassels, no texture dots. A rug is a zone, not a carpet sample.

### 4.14 Wall panels

- Wall segment: 4px thick, 30 to 38px high, face in archetype wall color, 2px top cap at
  +8%, 3px baseboard `#0b1119`, 1px seam every 1.2 tiles at 8% ink.
- Wall-mounted item: 2D quad on the wall plane, no depth, bottom 12 to 14px above floor.
  Whiteboard, pinboard, posters, clock, cable tray. Never draw a window with sky, glass, or
  gradients.
- Draw walls before floor props. A wall that intersects a shelf should end behind it, not
  through it.

### 4.15 Room sign

- Screen-space plate, not world-space. Anchor at local `(4, 126)`, so it covers the front
  lip and extends 20px beyond it. 158 x 34 at `z >= 0.55`; 138 x 24 at `z < 0.55`.
- Fill `rgba(8,13,21,0.94)`, 1px `rgba(236,230,218,0.14)`, 3px accent left tick, 1px top
  inner highlight at 6%. No shadow, no glass, no blur.
- Name: 12px sans 600 `#ece6da`, max 18 chars. Meta: 9px mono `#9fb0c2`, `office / 2
  agents`. Team: name `<lead> team`, meta `team`, count badge 22 x 18 at the right with
  `subagentCount` in 11px mono.
- Draw a 2px stem from the plate bottom to the lip at `(4, 140)`. The plate is readable at
  fit-all because it is screen-space, but it is visually attached.
- Register `labelRect` for room hit testing and bubble collision. At 320px wide, max width
  138 and name 14 chars.

## 5. Task bubbles and agent identity

### 5.1 Bubble anatomy

```text
        +----------------------------+
        | ! | task line 1            |  2px status edge
        |   | task line 2            |  1px paper border
        |   | LEAD Name        L2    |  name row only at z >= 1.1
        +-------------+--------------+
                      v  diamond pointer
                     head
```

- Card fill `rgba(8,13,20,0.96)`, 1px `rgba(236,230,218,0.12)`, radius 4px. No shadow.
- Status edge: 2px on the left, full height. Working `#5eead4` at 55% alpha. Blocked
  `#fbbf24` at 100%. Done `#4ade80`, error `#fb7185`, idle/selected only when the selected
  agent is idle: `#94a3b8`. Selection adds a 1px `#7dd3fc` outer border, never a fill.
- Pointer: 6 x 6px diamond, fill same as card, 1px paper border on the two lower edges.
  Tip points to the head center, 5px above head top.
- Name row: inside the card, under the task lines, separated by a 1px hairline. This is
  "under the bubble" in the stack without putting text over the head. Name is 9px mono
  `#9fb0c2`, max 18 chars.

### 5.2 Zoom tiers and truncation

| Zoom | Task lines | Chars per line | Font | Card height | Name row |
| --- | --- | --- | --- | --- | --- |
| `z < 0.55` | 1 | 18 | 10px sans | 18px | no |
| `0.55 <= z < 1.1` | 2 | 34 | 10px sans | 30px | no |
| `z >= 1.1` | 2 | 34 | 10px sans | 42px | yes, 12px |

Team-room subagents use a compact variant at `z >= 0.55`: 1 line, 24 chars, 124px max
width, name row only at `z >= 1.1`. The lead and any blocked subagent keep the full 2-line
variant. This is the one deliberate exception that keeps a 7-seat table readable; it still
respects the 34-character maximum in the contract.

- Text is `taskDetail` when present, otherwise `currentTask`. Do not put `taskKind` in the
  bubble; the status edge and glyph carry permission, question, and auth.
- Truncate on a word boundary if one falls within the last 8 characters; otherwise hard
  cut with an ellipsis. Never exceed 2 lines. If line 2 is empty, collapse to 1 line.
- Max card width 200px, clamp to viewport width minus 12. At 320px, use 170px and 28 chars
  per line, still under the 34 max. The text is machine data; do not shrink below 10px.

### 5.3 Anchor and collision

1. Find the head top in screen space: standing `feet.y - 31 * z`, seated `feet.y - 28 * z`,
   plus the idle bob offset. Head x is `feet.x`.
2. Card bottom is `headTop - 8 - 5` (pointer). Card is laid out upward from there.
3. Clamp card x to 6..W-6. Keep the pointer at the head x, clamped to card center plus or
   minus half width minus 8px.
4. Keep card top at or below `W < 900 ? 92 : 62` to clear the HUD. If it would go above,
   collapse the name row, then collapse to 1 line, then lift no further.
5. Never cover a room sign. If the card rect intersects a visible `labelRect`, lift by
   `sign.h + 6`, max 16px. If still intersecting, use the 1-line compact tier.
6. Never cover a desk monitor. If the card intersects a monitor rect in the same room, lift
   4px, max 12px.
7. Avoid other bubbles. Sort by screen y, place far agents first. If a new card intersects
   a placed card, lift by 18px. If the top safe line is hit, alternate 12px left and right.
   Priority: blocked, selected, lead, working. A working card may overlap another working
   card only as a last resort; blocked and selected never overlap.
8. Avoid heads last. If the final card still covers another agent's head circle (radius
   `6 * max(1,z)`), nudge x by 6px away from that head.

Do not draw a bubble for idle agents unless selected. Do not draw a bubble for done/error
after the 10s badge expires and the agent has settled to idle. The bubble is screen-space
and does not scale with zoom; only the anchor offset scales.

### 5.4 Status badges

- Blocked badge: 18 x 18px diamond, ink fill, 1.5px amber edge, upright `!` glyph in amber.
  Attach it to the bubble's top-right corner with a 3px overlap. If no bubble, float it 6px
  above the head.
- Done/error badge: same diamond, green or red edge and glyph `check` or `x`. Done/error do
  not normally have a bubble, so the badge floats above the head. If selected, the badge
  attaches to the bubble.
- Pop-in: 220ms scale from 0.62 to 1. No floating bob, no shadow. In reduced motion, draw
  at full size with no pop.
- Never use the badge shape for decoration. A room sign count is a rectangle, not a badge.

### 5.5 Lead and subagent identity

- Lead name row: a 5 x 5px filled paper diamond at the left of the name, plus the name.
  On the floor, the lead chair gets a 3 x 3px accent tab on the back. No crown, no ring.
- Subagent name row: a 5 x 5px outlined diamond at 60% mute, plus depth pips at the right,
  one 2 x 2px square per depth above 1, max 3. Depth 1 is a single outline, no pips.
- Root workspace agent: no diamond, name starts at the normal 6px padding.
- The task bubble shape and size do not change for lead or subagent. Identity is the name
  row and the floor tab, not a second color system.
- Alias wins over original name. If both are missing, use the agent id in mono.

### 5.6 Agent body palette

Keep deterministic colors, but desaturate the current `BODY` array by about 15% and avoid
colors within 10% of the status hues. Body `#2f7f7a` is too close to working teal; replace
it with a muted slate. Pants stay `#1b2433`, skin and hair stay. Add a 1px ink outline
around the body and head; the current 1.05 / view.z line is correct, do not thicken it at
low zoom. No per-status body tint. Status is posture, monitor, badge, and bubble edge.

## 6. Team room composition

### 6.1 Seating and arrival

- On team room creation, the lead appears at seat 0 with a 250ms opacity ramp. Do not walk
  the lead across rooms; a teleport with a fade reads better than a long path.
- A new subagent walks from the entry mat `(9.5,8.1)` through aisle `(8.2,7.4)` to its
  seat. Walk duration stays `min(1.15, 0.5 + distance * 0.11)`. Stagger simultaneous
  arrivals by 120ms.
- Seats fill in order 1 to 7 clockwise. If a subagent leaves and a new one arrives, reuse
  the lowest free seat. Empty seats stay drawn.
- If the room first appears with several subagents, do not spawn them all at the entry on
  one frame; stagger or place them at their seats with a 200ms fade.
- Reduced motion: place everyone at their destination immediately.

### 6.2 Leaving

- Done/error hold is 10s. During the hold the subagent stays at the table with the badge.
  After the hold, walk to the entry via the aisle, then fade the last 240ms. Stagger
  multiple leavers by 90ms.
- Do not delete a leaver at the seat. A vanishing agent breaks the team read.
- If the whole room is removed by the server, fade the pod and its agents over 300ms if the
  budget allows; otherwise accept the frame pop and keep the sign removal exact.

### 6.3 Count badge and sign

- Sign name: `<lead display name> team`, truncated to 16 chars when the count badge is
  present. Meta: `team`. Count badge: 22 x 18px rectangle at the right, 1px paper border,
  `subagentCount` in 11px mono, `#ece6da`.
- Count is the total visible subagents, including overflow standers, not the seated count.
- If `subagentCount` is 0 while the team exists, show 0. Do not hide the badge.
- Do not duplicate the count in the meta line. `team` is the marker, the badge is the count.

### 6.4 Whiteboard sticky notes

- Board 3.4 x 1.0 tiles, 22px high, bottom 13px. Content grid 6 x 2 with 0.45 x 0.32 tile
  cells, 4 x 4px notes, 1px gap.
- One note per visible subagent, max 9, plus one for the lead if the lead is the only agent.
  Colors from `#c9a85f`, `#7d9a86`, `#b07a63`, `#b9c3cf`. No status colors.
- Position and color are deterministic from the session id hash. Newest note gets no
  animation. Remove the note when the subagent leaves, fade 200ms.
- Notes must stay inside the frame. No note may cover the board border or another note.

### 6.5 Read at a glance

At fit-all, the war room should read as: round table, many seats, one person at the head,
whiteboard behind, coffee bar at the left. At close zoom it should read as: name tents,
individual laptops, sticky notes, and the lead's tab on the chair. No extra furniture
should compete with the table.

## 7. Animation and performance

### 7.1 What may move

| Motion | Period | Reduced motion |
| --- | --- | --- |
| walk to seat, pantry, or exit | 0.5 to 1.15s | snap |
| standing bob | 1.8s sine, 0.28px | off |
| typing arms | 1.2s sine, 1.3px | off |
| blink | 4.7s, 130ms | off |
| blocked room edge pulse | 2s, alpha 0.4 to 0.65 | static 0.62 |
| badge pop | 220ms once | full size, no pop |
| code particles | 1.4 to 2.2s life | off |
| camera ease | 140ms to target | snap |

Everything else is static: floor, walls, rugs, props, signs, sticky notes, task text, screen
lit fill. Working monitors do not pulse. The blocked edge is the only room-level pulse.

### 7.2 Particles

- Max 18 particles in the whole scene, 24 if more than 12 agents are working.
- One particle per working agent every 1100 to 1700ms, life 1.4 to 2.2s, 8px mono glyph,
  color `rgba(94,234,212,0.68)`.
- Only emit at `z >= 0.7`. At `z < 0.7`, skip emission and cull existing.
- No coffee steam, no dust motes, no ambient particles. If a prop needs atmosphere, use a
  static flat light pool.
- Reduced motion or `document.hidden`: zero particles, clear existing.

### 7.3 Caches and draw order

- Two static caches per room:
  - back: floor, seams, rugs, light pools, walls, wall props, shelves, plants, chairs,
    stools, contact shadows.
  - front: desks, monitors, keyboards, tables, counters, fridges, coffee machines, racks,
    easels, worktables.
- Draw order per room: back cache, far-side seated agents, front cache, dynamic screens and
  LEDs, far-side seated arms, near-side seated agents, near-side seated arms, standing and
  walking agents, selected rings, particles, badges, signs, bubbles. The arm overlays go
  after their agent and after the front layer, so hands land on the keyboard instead of
  behind the desk.
- Classify a seated agent as far if its feet screen y is above the table or desk center,
  otherwise near. Office desks are always far. Long tables and the war table split.
- Cache bounds `X -302, Y -200, CW 604, CH 380`. Supersample `S = 2` at `W >= 700`, `S =
  1.5` at `W < 700`. Cache only visible rooms plus one; evict beyond 8 rooms.
- Invalidate a room cache only when archetype, layout variant, or room id changes. Agent
  count does not change the furniture plan. The war-room back cache is the exception: it
  also rebuilds when `subagentCount` changes because the whiteboard sticky notes are baked
  into that layer. Do not rebuild on every state update.
- Bubble metrics cache keyed by agent id, task text, zoom tier, and viewport width. Measure
  text once per state change, not every frame.
- Sign metrics cache on room state and viewport width.

### 7.4 Frame budget

- Target 60fps at 1440x900 on 2D canvas: 6 rooms, 40 agents, 20 bubbles.
- Per frame: 2 image blits per visible room, about 40 avatar draws, about 20 bubbles, one
  sign per room. No `shadowBlur`, no `filter`, no per-frame gradient, no per-frame text
  measurement.
- Reuse the existing `render` array; do not allocate per frame. Sort is stable by `y`, then
  id, and only within a room.
- Hidden tab: 15fps as today. Reduced motion: allow a clean-frame early return after draw,
  but still redraw on state, selection, hover, zoom, or resize.
- If frame time exceeds 16ms on the test machine, cut particles first, then the sticky-note
  fade, then the badge pop. Do not cut bubbles or room signs.

## 8. Byte and complexity budget

Current dashboard total at the time of this brief:

```text
index.html       6,387
styles.css      18,819
iso-engine.js   44,740
app.js          29,769
total           99,715
limit          138,000
headroom        25,285
```

Proposed allocation, leaving about 1.8KB of reserve:

| Work | Bytes |
| --- | --- |
| read new fields, palette, helpers | 2,200 |
| shells, walls, floors, rugs, signs | 3,800 |
| prop library (shared functions) | 7,600 |
| archetype layout data | 2,600 |
| bubbles, name row, badges, identity | 3,400 |
| team seats, count, sticky notes, motion | 2,200 |
| cache split, LOD, cleanup | 1,600 |
| total | 23,400 |

### 8.1 Implementation order

1. Read `archetype`, `kind`, `parentAgentId`, `taskDetail`, `isSubagent`, `isLead`,
   `depth`, `subagentCount`, and `alias` into room and agent records. Remove the old
   `DESKS` and `STANDS` as the source of truth.
2. Add palette and helpers: `slab`, `post`, `panel`, `contact`. Add the two caches.
3. Build the shared shell: floor pattern, walls, front lip, rug, sign. This alone removes
   most of the "identical rooms" problem.
4. Build the shared prop library. Data-drive layouts with short prop codes. Reuse one desk,
   one chair, one counter, one rack, one shelf, one table, one stool, one plant.
5. Add the five layouts and their seat, idle, blocked, and overflow anchors.
6. Add task bubbles, name rows, lead and subagent marks, badge attachment.
7. Add war-room seating, arrival and leave paths, count badge, sticky notes.
8. Add LOD, particle limits, and cache eviction. Then do the QA pass.

### 8.2 If the budget gets tight

Cut in this order:

1. Sticky-note folded corners and fade. Keep the notes, drop the animation.
2. Cable curves, rack label text, book spine color variation.
3. Second plant, wall clock, extra posters.
4. Coffee machine indicator and laptop screen bars.
5. Badge pop and floating idle bob.
6. Room fade on removal.

Never cut: room shells and walls, the room sign, the pantry corner, one signature prop per
archetype, the desk with legs, the chair correction, the rack frame, bubbles, the lead seat,
or the team count. Those are the identity and the contract.

### 8.3 Complexity guardrails

- No frontend dependencies, no web fonts, no new assets, no CSS for the scene.
- No new global. No DOM access outside the canvas. Offscreen cache canvases are allowed.
- One prop dispatcher, not one function per room. One layout object per archetype, not
  bespoke drawing code.
- Keep `iso-engine.js` minified and unindented. Check the total after every phase with
  `wc -c public/index.html public/styles.css public/iso-engine.js public/app.js`.
- The feature page stays JavaScript-free and is not part of this scene change. Only its
  screenshot and alt text are updated after the scene is final.

## 9. QA checklist

### 9.1 At 1440x900, fit-all

- [ ] Four or more rooms are visible, every sign is fully inside the viewport, and no sign
      overlaps another pod or another sign.
- [ ] Cover all signs: office, lab, studio, library, and war room are still identifiable
      from silhouette alone.
- [ ] Every workspace room has a back wall, a floor material, a rug or mat, a pantry cue,
      and one signature prop.
- [ ] Every room has a readable entry mat and a front lip accent that survives fit-all.
- [ ] No unlabeled black box. The rack has a frame, an inset front, vents, feet, a cable,
      and one functional LED. The desk has visible legs and a knee gap.
- [ ] Chairs are smaller than monitors and read as chairs, not partitions.
- [ ] Plants read as plants at fit-all; no green smudge.
- [ ] Room accents are only on the lip, rug border, sign tick, and one 3px detail.
- [ ] Working agents are seated, blocked agents stand with a raised hand and amber edge,
      idle agents are at the pantry or nook, and done/error badges are visible.
- [ ] Task bubbles are at most 2 lines, never cover a head or a sign, and show the diamond
      pointer.
- [ ] Selection is a cyan ring or border only. No cyan prop.

### 9.2 At 390x844

- [ ] Fit-all shows every room, labels are legible at 11px name and 9px meta, and no label
      is clipped.
- [ ] No horizontal overflow. The bottom camera controls do not cover the lowest sign.
- [ ] Bubbles clamp inside the canvas and use the compact tier below 0.55 zoom.
- [ ] Tap targets stay at least 44px. The canvas still pans and pinches.
- [ ] The pantry and entry remain readable at the smaller room scale.

### 9.3 At 320x700

- [ ] One room per row, pod fits with 16px side padding, no clipped front lip.
- [ ] Signs max 138px wide, names truncate with an ellipsis, and no two signs collide.
- [ ] Task bubbles max 170px wide, pointer stays attached, text does not clip.
- [ ] No horizontal scroll. The inspector sheet does not hide the active room
      permanently.
- [ ] Status still reads by pose and badge, not by color alone.

### 9.4 At close zoom, 1.25 to 1.8

- [ ] Desk legs, monitor neck and base, chair spokes, rack vents, shelf spines, coffee
      machine group, rug border, and wall seams are visible and aligned.
- [ ] No z-fighting between rug, floor, and contact shadows.
- [ ] Far-side seated agents are behind the table; near-side seated agents are in front.
- [ ] The lead chair and tab are visible, and subagent depth pips match the data.
- [ ] Name rows appear only at `z >= 1.1`, and text does not balloon.
- [ ] Sticky notes stay inside the whiteboard frame.

### 9.5 Bubble and identity checks

- [ ] `z < 0.55`: 1 line, 18 chars, no name.
- [ ] `0.55 <= z < 1.1`: 2 lines, 34 chars max, no name.
- [ ] `z >= 1.1`: name row under the task lines, diamond pointer above the head.
- [ ] Blocked bubble and badge never overlap the head.
- [ ] Team subagent bubbles use the 1-line compact variant and do not bury the table.
- [ ] Lead diamond, subagent outline, and depth pips are distinguishable at close zoom.

### 9.6 Team room checks

- [ ] The lead is at the head, all visible subagents are around the table or at the
      sideboard, and empty seats are still drawn.
- [ ] The count badge equals `subagentCount` and is not duplicated in the meta line.
- [ ] Sticky notes match the number of visible subagents, max 9.
- [ ] Arrivals walk from the entry; leavers walk out after the 10s hold. Reduced motion
      snaps.
- [ ] A subagent never appears in both the team room and a workspace room.
- [ ] The room sign reads `<lead> team`, not a generic workspace name.

### 9.7 Performance and accessibility

- [ ] 60fps at 1440x900 with 8 moving agents and 18 particles.
- [ ] Hidden tab drops to 15fps. Reduced motion has no particles, bob, blink, or pop.
- [ ] No `shadowBlur`, `ctx.filter`, or per-frame gradient in the final engine.
- [ ] Cache builds happen only on first visibility or layout change, not on every state.
- [ ] Sign, bubble, name, and meta text meet WCAG AA against their actual fill.
- [ ] Status is never color-only; pose, glyph, and position also carry it.
- [ ] Focus visible on the canvas and HUD. Escape still closes the inspector.
- [ ] Dashboard total stays at or below 138,000 bytes. Features page stays
      JavaScript-free.

### 9.8 Screenshot handoff

- [ ] Regenerate `public/features/office.webp` only after the scene is final.
- [ ] Capture simulator mode at 1440x900 fit-all, with at least three archetypes and one
      team room visible.
- [ ] Keep the 1200 x 750 crop and update width, height, alt text, and caption if the room
      or agent count changed.
- [ ] The screenshot must not show a team room if the mock does not produce one, and must
      not fake states the simulator cannot reach.
