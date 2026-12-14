# Theme art direction: night, blueprint, ember, paper

Status: implementation spec. No code in this file. Read with `docs/theme-contract.md`,
`docs/scene-art-direction.md`, `DESIGN.md`, and `src/iso-engine.js`.

This document defines the four scene packs, the exact colors, the tier tints, the floor
patterns, the engine token substitution map, and the checks that decide when a theme is
done. `docs/theme-contract.md` is the field list. This file is the value list.

Rules that apply to every theme:

- No em dashes in code, copy, or docs.
- Hex values are 6 digit `#rrggbb`. `shade()` and `hexA()` parse 6 digit hex only.
- Status colors are data. They are never used for decoration.
- Signal accent (`selection`) is interaction only: selection ring, focus, copy action.
- Room accent is decorative and appears only on the 2px front lip, the 1px rug border,
  the sign tick, and one 3px prop detail.
- No gradients in the scene. The two vignette colors below are the only alpha ramps and
  they are baked once into the room cache.

---

## 1. Token semantics

The contract names are used as written. Where the engineer needs a value that does not
exist in the contract yet, the token is listed in the substitution map (section 8) and
marked **new**. The minimum additions are: `scene.alpha`, `scene.tiers`, a material
family per prop group, and the surface tokens that the wall, board, and connector code
currently hardcodes.

`scene.alpha` is a per theme object with five numbers, because the same hex has to be
drawn at different strengths on a light and a dark field:

| Key | Use | Night | Blueprint | Ember | Paper |
| --- | --- | --- | --- | --- | --- |
| `pattern` | floor seam or pattern ink | 0.26 | 0.18 | 0.20 | 0.14 |
| `seam` | 1px wall seam, baseboard, shelf shadow | 0.55 | 0.30 | 0.28 | 0.10 |
| `cap` | wall top cap highlight | 0.14 | 0.16 | 0.15 | 0.55 |
| `edge` | 1px paper edge on props | 0.14 | 0.18 | 0.16 | 0.20 |
| `shadow` | room cache vignette center | 0.58 | 0.55 | 0.60 | 0.20 |

Derived, do not tokenize: prop contact shadow = `shadow * 0.42`; cache mid stop =
`shadow * 0.45`; cache outer stop = 0. Today that is 0.24, 0.26, 0, so Night keeps its
exact values.

`scene.tiers` holds the nook and wing tint pairs that live in `SIZES` today:

```js
tiers: {
  nook: { floor: [hex, alpha], wall: [hex, alpha], accent: [hex, alpha] },
  wing: { floor: [hex, alpha], wall: [hex, alpha], accent: [hex, alpha] }
}
```

The `floor` tier has no tint and is not listed. `buildPlan` mixes with the same three
formulas it uses today: floor top and alt at alpha, floor side at `alpha * 0.6`, accent
at alpha, wall at alpha, rug at `accent alpha * 0.45`.

Material families. Each theme defines exactly these triples, in this order: top, side
(faces screen left), dark (faces screen right).

- `wood`: walnut. Desks, meeting table legs, door, easel frame.
- `oak`: light oak. Worktable, coffee cart, floor lamp shade.
- `metal`: cool steel. Racks, fridges, printers, monitors, chairs, stools, keyboards.
- `shelf`: case goods. Bookshelves, card catalog, printer body, rack frame.
- `plant`: two tones only, no triple.

---

## 2. Night Shift (`night`)

Mood: the current scene. Ink navy field, signal cyan interaction, warm wood, a small pool
of monitor light. Quiet, technical, made to sit beside a terminal at night. This pack is
the reference: every value below is a literal that exists in `src/iso-engine.js` today,
so the first frame is styled before any pack loads and switching back to `night` is a
no-op.

- `colorScheme`: `dark`
- `preview`: `{ bg: "#070a10", surface: "#16202b", accent: "#7dd3fc" }`
- `background`: `#070a10`
- `pattern`: `seam`
- `alpha`: `pattern 0.26, seam 0.55, cap 0.14, edge 0.14, shadow 0.58`

### 2.1 Surfaces

| Token | Value |
| --- | --- |
| podSide | `#0a121d` |
| podEdge | `#04080e` |
| floorSeam | `#05080f` |
| tagBg | `#080d14` |
| tagText | `#ece6da` |
| tagName | `#b8b1a4` |
| tagMute | `#7f93a8` |
| tagBorder | `#272e38` |
| cardBg | `#080d15` |
| cardEdge | `#1e252f` |
| cardName | `#e2eaf4` |
| cardMute | `#7f93a8` |
| signBg | `#0b111a` |
| signText | `#e2eaf4` |
| signEdge | `#0b111a` |
| paper | `#ece6da` |
| woodTop / woodSide / woodDark | `#2b231d` / `#1b1612` / `#16110d` |
| oakTop / oakSide / oakDark | `#5e4735` / `#3a2b22` / `#2e211a` |
| metalTop / metalSide / metalDark | `#3c4e60` / `#2a3947` / `#1a2531` |
| shelfTop / shelfSide / shelfDark | `#222c38` / `#151d27` / `#111821` |
| plant / plantDark | `#3d6856` / `#345a4b` |
| screen | `#071019` |
| corridorFill | `#223447` |
| corridorEdge | `#05080d` |
| selection | `#7dd3fc` |
| vignetteStrong | `#000000` |
| vignetteMid | `#000000` |
| whiteboard | `#b7c3ce` |
| whiteboardInk | `#162432` |
| wallCap | `#38414b` |
| wallBase | `#0b1119` |
| wallSeam | `#04080e` |
| wallLine | `#7ea4cd` |
| panel | `#182434` |
| panelAlt | `#1b2738` |
| panelStudio | `#1b2430` |
| wallArt | `#131f2e` |
| clockFace | `#0d141c` |
| matFill | `#0c1420` |
| rugHalo | `#ece6da` |
| edgeHighlight | `#ece6da` |
| label | `#c8d2dd` |
| lamp | `#d8c8a8` |
| lampPool | `#ece6da` |
| canvas | `#d6cdbd` |
| cardTask | `#b8b1a4` |

`signEdge` equals `signBg` on purpose: Night's plate has no inner hairline today, so the
token exists for the light and warm themes without changing the reference frame.

### 2.2 Rooms

| Archetype | floor top | floor alt | floor side | wall | rug | accent |
| --- | --- | --- | --- | --- | --- | --- |
| office | `#16202b` | `#131c26` | `#0b1119` | `#1b2634` | `#223246` | `#5c8fb0` |
| lab | `#121d24` | `#0f191f` | `#0a1117` | `#18252d` | `#1b2a33` | `#6b8fa3` |
| studio | `#1a1b22` | `#15161c` | `#0d0e13` | `#22232b` | `#2b2530` | `#9a7a63` |
| library | `#191711` | `#13120d` | `#0c0b08` | `#211d17` | `#2c2620` | `#a08b5f` |
| war-room | `#151b24` | `#11161e` | `#0b0f15` | `#1c2531` | `#2f2429` | `#8a5a52` |

Wall treatment: two back walls at 28 to 38px, 2px top cap, 3px baseboard, three 1px
horizontal seams at 25, 50, 75 percent height, 1.4px accent bed line at the floor. Office,
lab, studio and war room carry a wall panel; library carries two wall shelves; office and
library carry a clock; lab carries a cable tray. That is the current code and it stays.

Props that change under this theme: none. Night is the baseline. The material families
above normalize five small props by one value step (section 8.1); if strict parity is
required, add `props.<name>` overrides and copy the old literal.

### 2.3 Identity

The desk is walnut, the lab bench is steel, the studio table is oak, the library shelf is
dark case goods, the war table is walnut. Accents stay in the 35 percent saturation band
and never fill a surface larger than the 2px lip.

---

## 3. Blueprint

Mood: a drafting table under a task lamp. Deep cyanotype blue field, white and pale blue
linework, everything measured. Monochrome by design: no warm materials, no green except
the plant. The floor reads as graph paper, the walls as a blueprint sheet with a title
block, the sign as a drawing label.

- `colorScheme`: `dark`
- `preview`: `{ bg: "#04101c", surface: "#0b2136", accent: "#9bd7ff" }`
- `background`: `#04101c`
- `pattern`: `grid`
- `alpha`: `pattern 0.18, seam 0.30, cap 0.16, edge 0.18, shadow 0.55`
- `--cyan`: `#9bd7ff`, `--cyan-ink`: `#04101c`

### 3.1 Surfaces

| Token | Value |
| --- | --- |
| podSide | `#061726` |
| podEdge | `#020a12` |
| floorSeam | `#7fb6dd` |
| tagBg | `#071b2c` |
| tagText | `#e8f2fa` |
| tagName | `#aac4d6` |
| tagMute | `#7e9aae` |
| tagBorder | `#1c3a52` |
| cardBg | `#071b2c` |
| cardEdge | `#1a374d` |
| cardName | `#ebf5fc` |
| cardMute | `#8ba7bb` |
| signBg | `#0a2338` |
| signText | `#ebf5fc` |
| signEdge | `#6f93ab` |
| paper | `#ebf5fc` |
| woodTop / woodSide / woodDark | `#33455a` / `#22303f` / `#1a2632` |
| oakTop / oakSide / oakDark | `#4a5f70` / `#35485a` / `#2a3948` |
| metalTop / metalSide / metalDark | `#4c637a` / `#354a5e` / `#243546` |
| shelfTop / shelfSide / shelfDark | `#2d4256` / `#1e2f40` / `#182635` |
| plant / plantDark | `#5b8a86` / `#426966` |
| screen | `#04121d` |
| corridorFill | `#123650` |
| corridorEdge | `#030e18` |
| selection | `#9bd7ff` |
| vignetteStrong | `#01060c` |
| vignetteMid | `#01060c` |
| whiteboard | `#dbeaf4` |
| whiteboardInk | `#0b2a44` |
| wallCap | `#4a6b85` |
| wallBase | `#05121c` |
| wallSeam | `#020c14` |
| wallLine | `#9bd7ff` |
| panel | `#0b2740` |
| panelAlt | `#0d2e49` |
| panelStudio | `#0e3049` |
| wallArt | `#092033` |
| clockFace | `#061a2b` |
| matFill | `#071c2e` |
| rugHalo | `#dbeaf4` |
| edgeHighlight | `#dceefb` |
| label | `#dbeaf4` |
| lamp | `#cfe0ea` |
| lampPool | `#dbeaf4` |
| canvas | `#e6f0f6` |
| cardTask | `#aac4d6` |

### 3.2 Rooms

| Archetype | floor top | floor alt | floor side | wall | rug | accent |
| --- | --- | --- | --- | --- | --- | --- |
| office | `#0b2136` | `#091c2e` | `#05121f` | `#0e2a44` | `#10344f` | `#7f8fa3` |
| lab | `#0a1e31` | `#081a2a` | `#04101c` | `#0c253c` | `#0e2b45` | `#6b7f9c` |
| studio | `#0c2137` | `#0a1c2f` | `#05121e` | `#102c47` | `#123550` | `#8f7f9e` |
| library | `#0d2030` | `#0a1a29` | `#05121c` | `#0d2940` | `#0e2f47` | `#9a8f6a` |
| war-room | `#0a1d33` | `#081a2b` | `#04111c` | `#0b2440` | `#103049` | `#a06a62` |

Wall treatment: 34 to 40px, one 1px sheet border inset 6px from the wall top and ends, two
1px title block rules at the bottom right of the right wall, 1px registration ticks at the
wall ends, 1px construction diagonal in panelAlt on the left wall. Accent line at the floor
stays 1.4px. The wall panel becomes the title block: 3 rows of 1px rules, no fake text. The
clock becomes a protractor arc (a 4.2px circle plus two 1px radius lines, unchanged
geometry, `wallLine` ink instead of paper).

Props that change: rack label reads `label` on `shelfSide` (already a plate); whiteboard is
blue sheet with white linework; sticky notes stay their four muted colors; the plant stays
the only warm-adjacent hue but drops to the pale cyan-green above; the clamp lamp glow uses
`lamp` instead of amber; the coffee machine LED is driven by `status.working`, never a
decorative teal.

Archetype identity in Blueprint leans on linework, not hue: office has the plain panel,
lab has the cable tray plus two conduit lines, studio has the pinned sheet grid, library
has the two wall shelves, war room has the redline board. Keep those motifs.

### 3.3 Grid

The grid is the identity. Minor lines every 1 tile at `pattern * 1.0`, 0.6px. Major lines
every 4 tiles from the top corner at `min(0.32, pattern * 1.7)`, 1px. A 2px cross at each
major intersection at 0.22. No fill change: the floor stays one blue. See section 7.

---

## 4. Ember

Mood: a warm workshop after hours. Charcoal walls, copper lip, oak benches, a single lamp
pool. More material grain than Night, less blue. Floor is plank, not tile. Still no
gradient, still flat shading.

- `colorScheme`: `dark`
- `preview`: `{ bg: "#0b0908", surface: "#1f1a16", accent: "#9c5f3e" }`
- `background`: `#0b0908`
- `pattern`: `planks`
- `alpha`: `pattern 0.20, seam 0.28, cap 0.15, edge 0.16, shadow 0.60`
- `--cyan`: `#7dd3fc` (unchanged, interaction only)

### 4.1 Surfaces

| Token | Value |
| --- | --- |
| podSide | `#120e0b` |
| podEdge | `#070504` |
| floorSeam | `#080604` |
| tagBg | `#120d0a` |
| tagText | `#f2e8d8` |
| tagName | `#c4b5a2` |
| tagMute | `#97897b` |
| tagBorder | `#332a22` |
| cardBg | `#120d0a` |
| cardEdge | `#2f261f` |
| cardName | `#f4ecdd` |
| cardMute | `#a29486` |
| signBg | `#16110d` |
| signText | `#f4ecdd` |
| signEdge | `#2f261f` |
| paper | `#f4ecdd` |
| woodTop / woodSide / woodDark | `#38291d` / `#251b13` / `#1b140e` |
| oakTop / oakSide / oakDark | `#6b4a32` / `#4a3323` / `#3a2819` |
| metalTop / metalSide / metalDark | `#57463c` / `#3d312a` / `#281f1a` |
| shelfTop / shelfSide / shelfDark | `#33291f` / `#221b15` / `#1a140f` |
| plant / plantDark | `#4f7358` / `#3a5843` |
| screen | `#070d12` |
| corridorFill | `#3a2d22` |
| corridorEdge | `#0a0705` |
| selection | `#7dd3fc` |
| vignetteStrong | `#050302` |
| vignetteMid | `#050302` |
| whiteboard | `#cdbfa9` |
| whiteboardInk | `#241c14` |
| wallCap | `#4d443c` |
| wallBase | `#120d0a` |
| wallSeam | `#050302` |
| wallLine | `#c9a98a` |
| panel | `#241b15` |
| panelAlt | `#2a2018` |
| panelStudio | `#2a2119` |
| wallArt | `#1d1611` |
| clockFace | `#17110d` |
| matFill | `#1a140f` |
| rugHalo | `#f3dfc6` |
| edgeHighlight | `#f3dfc6` |
| label | `#e6d5bd` |
| lamp | `#e0b070` |
| lampPool | `#f3dfc6` |
| canvas | `#e9dcc4` |
| cardTask | `#c4b5a2` |

### 4.2 Rooms

| Archetype | floor top | floor alt | floor side | wall | rug | accent |
| --- | --- | --- | --- | --- | --- | --- |
| office | `#1f1a16` | `#1a1512` | `#0d0a08` | `#2b221c` | `#33271f` | `#9c5f3e` |
| lab | `#1a1a19` | `#161615` | `#0b0b0a` | `#262422` | `#2a2a28` | `#5f7d8c` |
| studio | `#211a15` | `#1c1611` | `#0e0b08` | `#2e241d` | `#382a20` | `#8a6f82` |
| library | `#1e1811` | `#19140e` | `#0c0906` | `#2a2119` | `#33271b` | `#7f8a5e` |
| war-room | `#1d1614` | `#181210` | `#0c0908` | `#2a1f1c` | `#33231f` | `#8a5a52` |

Wall treatment: 32 to 38px board and batten. Body is `rooms.wall`, 1px vertical battens
every 1.2 tiles at `wallSeam`, a 2px horizontal chair rail at 40 percent height at
`edgeHighlight` alpha `edge`, 2px top cap at `wallCap`, 3px baseboard at `wallBase`. The
wall panel becomes a pegboard: a 6 x 3 grid of 1.5px holes at `wallArt`, no frame.
Studio keeps the cork pinboard but in `panelStudio`; the library keeps its shelves; the lab
keeps the cable tray, now in `metalSide`.

Props that change: chairs and stools take the warm iron `metal` family, the rack takes
`shelf` with a `label` plate, the coffee machine LED is functional, the clamp lamp uses
`lamp`, the plant keeps a real green so the warm field does not go monochrome, the desk
monitor stays cold (`screen` #070d12) so the working teal reads as lit glass in a warm room.
That cold screen is deliberate: it is the one cool accent in the room and it carries state.

### 4.3 Planks

Plank bands run along the v axis, 1.5 tiles deep, alternating `floor top` and `floor alt`.
The seam between bands is 0.8px at `pattern`. A 1px highlight on the near edge of every
band at `edgeHighlight` alpha `pattern * 0.25`. Butt joints are staggered: in each band, a
0.6px vertical seam every 3 tiles, offset by `hashStr(room.id + band) % 3` half tiles. See
section 7.

---

## 5. Paper

Mood: a light editorial studio. Warm cream paper, ink, muted ink-wash accents, dark walnut
furniture, one red reserved for error. It should feel like a printed spread about the
office, not a washed-out dark theme. Type and status stay dark and crisp.

- `colorScheme`: `light`
- `preview`: `{ bg: "#e3dccd", surface: "#f1ebe0", accent: "#3f6f8f" }`
- `background`: `#e3dccd`
- `pattern`: `stone`
- `alpha`: `pattern 0.14, seam 0.10, cap 0.55, edge 0.20, shadow 0.20`
- `--cyan`: `#0369a1`, `--cyan-ink`: `#ffffff`
- `theme-color`: `#e3dccd`; `color-scheme: light`

### 5.1 Feasibility

Yes, Paper is feasible on the current 2D canvas engine. Nothing in the renderer is
darkness-dependent: fills are flat, text is `fillText`, caches are transparent offscreen
canvases, and the only blending is `globalAlpha`. The engine has no light-mode assumption
in the tile math, the camera, the hit testing, or the agent sprites. The agent body palette
and the near-black outline `#05080d` still read on cream and should not change.

Six things must change before Paper ships:

1. `BG` and `canvas.style.background` must come from `scene.background`. Today `BG` is a
   module constant and `create` writes it once. `setTheme` must also restore the previous
   inline background on `destroy`.
2. The CSS radial mask fades the canvas to transparency at the edges. That reveals the
   page, so `--ink-950` and `body` must be the theme background. Without that, Paper fades
   to black at the viewport edges.
3. The room cache vignette is black at 0.58 and 0.25 (see `buildCache`). On cream it reads
   as soot. It must move to `vignetteStrong`, `vignetteMid`, and `alpha.shadow`, which are
   `#6b5c47` at 0.20 and 0.09 for Paper. This is the single most visible light theme fix.
4. The 1px "paper edge" on props (`rgba(236,230,218,0.14)`) is a highlight. It must become
   `edgeHighlight` at `alpha.edge`, which stays a light value on the darker furniture.
   Do not point it at the `paper` token: on Paper `paper` is ink.
5. Wall top cap, baseboard, wall seams, wall panel fills, clock face, whiteboard fill,
   rack label, pantry plate, floor mat, and connector fill are all hardcoded dark. They
   must move to the surface tokens listed in section 8. None of them can be derived from
   `shade()` alone on a light wall.
6. Status and selection need the light palette in 5.3. `#5eead4` on cream is about 1.3:1
   and fails everything. The contract already allows `scene.status` overrides when
   contrast requires them. Paper is the case that requires them.

What does not need to change: canvas DPR handling, supersample `S`, cache bounds, draw
order, hit testing, bubbles, signs, the agent palette, or the pattern cache strategy.

### 5.2 Surfaces

| Token | Value |
| --- | --- |
| podSide | `#cfc2ad` |
| podEdge | `#a8997f` |
| floorSeam | `#6b5f4c` |
| tagBg | `#fdfaf4` |
| tagText | `#241f1a` |
| tagName | `#5a5148` |
| tagMute | `#6f665b` |
| tagBorder | `#d5cabb` |
| cardBg | `#fbf8f2` |
| cardEdge | `#d8cebe` |
| cardName | `#1d1a16` |
| cardMute | `#6b6257` |
| signBg | `#f7f2e8` |
| signText | `#241f1a` |
| signEdge | `#c9bfae` |
| paper | `#241f1a` |
| woodTop / woodSide / woodDark | `#6b5039` / `#4a3728` / `#3a2b20` |
| oakTop / oakSide / oakDark | `#8a6a4a` / `#6b5038` / `#503b28` |
| metalTop / metalSide / metalDark | `#7a746a` / `#5f5a52` / `#4a463f` |
| shelfTop / shelfSide / shelfDark | `#7d6a52` / `#5e4e3c` / `#4a3d2f` |
| plant / plantDark | `#5c7d5e` / `#456349` |
| screen | `#101418` |
| corridorFill | `#ded4c0` |
| corridorEdge | `#a99a83` |
| selection | `#0369a1` |
| vignetteStrong | `#6b5c47` |
| vignetteMid | `#6b5c47` |
| whiteboard | `#fffdf7` |
| whiteboardInk | `#3a332b` |
| wallCap | `#ffffff` |
| wallBase | `#c9bca7` |
| wallSeam | `#6b5f4c` |
| wallLine | `#8a7c68` |
| panel | `#eee4d2` |
| panelAlt | `#e8ddc9` |
| panelStudio | `#f0e2c8` |
| wallArt | `#e2d7c2` |
| clockFace | `#efe7d8` |
| matFill | `#e6dcc8` |
| rugHalo | `#8a7c68` |
| edgeHighlight | `#fffdf8` |
| label | `#3a332b` |
| lamp | `#c9a05a` |
| lampPool | `#8a7c68` |
| canvas | `#fffdf8` |
| cardTask | `#5a5148` |

The furniture stays mid-dark on purpose. Walnut `#6b5039` on cream `#f1ebe0` is a strong
silhouette, and it lets the existing 1px light edge keep working. Do not lighten furniture
to pastel: it will erase the archetype read at fit-all and force a second edge system.

### 5.3 Rooms

| Archetype | floor top | floor alt | floor side | wall | rug | accent |
| --- | --- | --- | --- | --- | --- | --- |
| office | `#f1ebe0` | `#ebe4d6` | `#d6cab6` | `#f6f1e6` | `#e2d9c6` | `#3f6f8f` |
| lab | `#eeeae1` | `#e8e3d9` | `#d3ccc0` | `#f3efe6` | `#dfe0d8` | `#4a6b78` |
| studio | `#f4ede2` | `#eee6d9` | `#d9ceba` | `#f8f2e7` | `#e8dccb` | `#9a5f7a` |
| library | `#f2e9dc` | `#ece3d3` | `#d7cab6` | `#f5efe2` | `#e4dcc6` | `#6f6b45` |
| war-room | `#f0eadd` | `#eae3d5` | `#d5c9b6` | `#f4eee4` | `#e6d9c9` | `#6a5f80` |

Wall treatment: 28 to 34px, one 1px hairline at the wall top in `wallBase`, 2px top cap in
white at `alpha.cap`, 3px baseboard in `wallBase`, 1px vertical seams at `alpha.seam`
(very faint, 0.10, this is paper, not board). Panels become paper cards: `panel` fill,
1px `cardEdge` border, no inner content except the accent tick. The whiteboard becomes a
white sheet with a 1px `cardEdge` frame and `whiteboardInk` linework. The clock face is
`clockFace` with `paper` hands. The pinboard is warm `panelStudio`; do not use real cork
texture.

Room separation at fit-all comes from the accent lip, the `podEdge` plinth line, and the
pod side, not from a dark background: floor to background is 1.14 to 1.17, pod side to
background is 1.28, pod edge to background is 2.04. Verify at 320px that the lip still
reads (section 10).

### 5.4 Light status palette

`scene.status` for Paper only. These replace the five values everywhere the status color
is drawn: tag rail, glyph, status dot, room edge pulse, agent ring, rack LED, screen lit
fill, particles.

| Status | Value | On tagBg | On cardBg | On background |
| --- | --- | --- | --- | --- |
| working | `#0f766e` | 5.25:1 | 5.16:1 | 4.28:1 |
| blocked | `#96610a` | 5.03:1 | 4.94:1 | 4.10:1 |
| idle | `#5b6672` | 5.62:1 | 5.52:1 | 4.58:1 |
| done | `#15803d` | 4.81:1 | 4.73:1 | 3.92:1 |
| error | `#b42318` | 6.31:1 | 6.20:1 | 5.14:1 |

Selection `#0369a1` is 4.64:1 on the background, which clears the 3:1 graphic target with
margin and stays in the cyan-blue family so the interaction language does not change.

Do not use the dark status values anywhere in Paper, including the lit monitor fill, the
LEDs, and the particle glyphs. The working screen fill becomes `rgba(15,118,110,0.5)` and
the particle becomes `rgba(15,118,110,0.68)`.

---

## 6. Tier tints

`SIZES.nook` and `SIZES.wing` currently carry fixed warm and cool mix pairs. Each theme
supplies its own, same shape, same alphas are allowed to differ. `floor` has no tint.

| Theme | Tier | floor | wall | accent |
| --- | --- | --- | --- | --- |
| night | nook | `#3a2c1f` 0.10 | `#4a3a2a` 0.10 | `#c49b6d` 0.14 |
| night | wing | `#1f2f3c` 0.12 | `#223240` 0.10 | `#7ba6bd` 0.12 |
| blueprint | nook | `#2c4f5e` 0.10 | `#30586a` 0.10 | `#e2d9b8` 0.12 |
| blueprint | wing | `#0a2f4c` 0.12 | `#0a3150` 0.10 | `#5f88a8` 0.12 |
| ember | nook | `#3a2a1c` 0.10 | `#4a3524` 0.10 | `#c98a52` 0.16 |
| ember | wing | `#232a2c` 0.12 | `#26302f` 0.10 | `#6f8494` 0.12 |
| paper | nook | `#d8bf95` 0.08 | `#e3cba6` 0.08 | `#b08a5c` 0.14 |
| paper | wing | `#dfe3df` 0.12 | `#e6ebe8` 0.10 | `#7f9aa8` 0.12 |

Read: nook is the small warm corner in every theme, including Blueprint, where it becomes
a vellum patch rather than a warm brown. Wing is the larger cool extension: in Blueprint
it deepens the field, in Ember it turns to smoke, in Paper it turns to cool daylight.
`wallH` stays 28, 32, 38 and the footprints stay 8.8 x 7.6, 11 x 9, 14 x 11. The tints
never change geometry.

---

## 7. Pattern rules

One pattern per room floor, drawn inside the back cache, clipped to the pod diamond, after
the floor fill and before the rugs. Never per frame.

Cache discipline for all four:

- One `beginPath()` per direction group, one `stroke()` per group. Do not set `fillStyle`
  or `strokeStyle` inside a loop.
- Set `g.globalAlpha` once per group, reset to 1 at the end.
- Line widths in CSS pixels at cache scale `S`: 0.6px for minor, 0.8px for plank seams,
  1px for majors. At `S = 2` these are 1.2 and 2 device pixels, which is why the cache is
  supersampled. Never draw patterns in screen space.
- Hard cap: 90 seam segments, 40 grid lines, 24 plank bands, 26 stone rows per room. The
  worst room is 14 x 11 tiles, which is 24 seams per axis, so the seam budget holds.
- Clip once: `T, R, B, L` from `plan`, `lineTo` the diamond, `clip()`. Never test seams
  against the boundary per line.
- Pattern opacity is `scene.alpha.pattern`; the ink is `surfaces.floorSeam`. Both come
  from the pack, so a theme switch is one cache drop, no relayout.
- Patterns are never drawn on the rug, the mat, the wall, or a prop.
- No pattern may add a fill that changes the floor's value by more than one step. If it
  does, lower the alpha rather than the geometry.

### seam (night)

Reproduces the shipped floor. Vertical 0.7px lines at every integer u from 1 to w-1, then
horizontal 0.7px lines at every integer v from 1 to d-1, full length, ink `floorSeam` at
0.26. Two `beginPath` groups. This is the legacy name: it draws both axes because that is
what Night shipped, and changing it would change the reference frame. Grid differs by
majors, ticks, and ink, not by axis count.

### grid (blueprint)

Minor 0.6px lines every 1 tile on both axes at `pattern` (0.18). Major 1px lines every 4
tiles from the top corner at `min(0.32, pattern * 1.7)`. Two 2px crosses at each major
intersection at 0.22. Draw the minor group, then the major group, then all crosses in one
path. Ink `#7fb6dd`. The grid must stay visible at overview zoom (0.42 on a 390 wide
screen): majors are what survive, which is why they are 1px and 1.7x the alpha.

### planks (ember)

Bands run along v, 1.5 tiles deep, alternating `floor[0]` and `floor[1]`. One `fillRect` in
tile space per band via `flatQuad`, no stroke on the band body. Seam between bands: 0.8px
at `pattern` in `floorSeam`. Near-edge highlight: 1px at `edgeHighlight` alpha
`pattern * 0.25` (0.05). Butt joints: for each band, one 0.6px seam every 3 tiles, offset
by `hashStr(room.id + ":" + band) % 3` half tiles, at `pattern * 0.8`. Cap 24 bands, 3
joints each.

### stone (paper)

Large irregular flags, no fill change. Rows are 2.2 tiles deep. Each row is split at
offsets that walk by `1.6 + (hashStr(room.id + ":" + row) % 3) * 0.45` tiles, so the
joints never line up between rows. Seam: 0.6px at `pattern` (0.14) in `#6b5f4c`. Every
third row gets a 1px top highlight at `edgeHighlight` alpha 0.05. Cap 26 rows. Stone is
quieter than the others on purpose: Paper should read as a matte studio floor, and the
loud pattern there is the furniture, not the ground.

---

## 8. Token substitution map

This is the engineer's checklist. Left column is the function and the literal in
`src/iso-engine.js` today. Right column is the token that replaces it. **new** means the
token must be added to `docs/theme-contract.md` before the code lands.

### 8.1 Module constants and plan

| Function / literal | Replace with |
| --- | --- |
| `BG = "#070a10"` (line 11) | `scene.background` |
| `canvas.style.background = BG`, `prevBackground` restore | `scene.background`, restore on `destroy` |
| `STATUS` (21-27) | `scene.status` merged over the five defaults |
| `ROOM_ACCENT` (35) | delete, use `rooms.<arch>.accent` |
| `LAYOUTS[*].floor` | `scene.rooms.<arch>.floor` |
| `LAYOUTS[*].wall` | `scene.rooms.<arch>.wall` |
| `LAYOUTS[*].rugColor` | `scene.rooms.<arch>.rug` |
| `LAYOUTS[*].accent` | `scene.rooms.<arch>.accent` |
| `SIZES.nook.floor / wall / accent` (266-268) | `scene.tiers.nook.floor / wall / accent` |
| `SIZES.wing.floor / wall / accent` (288-290) | `scene.tiers.wing.floor / wall / accent` |
| `buildPlan` floor mixes (905-909) | `scene.tiers.<tier>.floor` |
| `buildPlan` accent mix (910) | `scene.tiers.<tier>.accent` |
| `buildPlan` wall mix (911) | `scene.tiers.<tier>.wall` |
| `buildPlan` rug mix (912-914) | `scene.tiers.<tier>.accent`, 0.45 factor |
| `drawDesk` per archetype wood triples (2218) | `scene.rooms.<arch>.desk` if present, else `surfaces.wood*` (**new** `rooms.*.desk`) |

### 8.2 Pod, rugs, mat

| Literal | Replace with |
| --- | --- |
| `plan.floor[2] \|\| "#0a121d"` (1776) | `rooms.*.floor[2]` for the left plinth, `surfaces.podSide` fallback |
| `rgba(4,8,14,0.8)` (1784) | `surfaces.podEdge` at 0.8 |
| `"#0a121d"` right plinth (1787) | `surfaces.podSide` |
| `rgba(5,8,15,0.26)` (1804) | `surfaces.floorSeam` at `alpha.pattern` |
| seam loops (1806-1817) | pattern dispatcher, section 7 |
| `rgba(236,230,218,0.028)` (1819) | `surfaces.rugHalo` at 0.028 (**new**) |
| `rgba(236,230,218,0.035)` (1823) | `surfaces.rugHalo` at 0.035 |
| `"#0c1420"` entry mat (1826) | `surfaces.matFill` |
| `rgba(126,164,205,0.18)` pod outline (1828) | `surfaces.wallLine` |
| `rgba(3,6,11,0.9)` plinth bottom (1837) | `surfaces.podEdge` at 0.9 |
| `hexA(room.accent, .72)` lip (1844) | unchanged, accent is per room |

`drawRug` has no literals outside accent alphas. Keep as is.

### 8.3 Connectors

| Literal | Replace with |
| --- | --- |
| `rgba(0,0,0,0.32)` (1933) | `surfaces.vignetteStrong` at 0.32 |
| `"#223447"` (1941) | `surfaces.corridorFill` |
| `"#05080d"` posts (1977) | `surfaces.corridorEdge` |
| accent strokes 0.26 / 0.55 / 0.6 / 0.7 | unchanged |

### 8.4 Walls, panel, sign, board

| Literal | Replace with |
| --- | --- |
| `plan.wall \|\| "#1b2634"` (2002) | `rooms.*.wall` |
| `rgba(236,230,218,0.14)` top cap (2019) | `surfaces.wallCap` at `alpha.cap` |
| `rgba(5,8,15,0.55)` baseboard (2022-2024) | `surfaces.wallBase` at `alpha.seam` |
| `rgba(126,164,205,0.18)` wall outline (2025) | `surfaces.wallLine` |
| `rgba(4,8,14,0.55)` wall seams (2032) | `surfaces.wallSeam` at `alpha.seam` |
| `"#1b2738"` studio panel (2059) | `surfaces.panelAlt` |
| `"#182434"` panel (2062) | `surfaces.panel` |
| `"#16222e"` wing panel (2068) | `surfaces.panelAlt` |
| `"#0d141c"` clock face (2077) | `surfaces.clockFace` |
| `rgba(236,230,218,0.65)` clock hands (2084) | `surfaces.edgeHighlight` |
| `rgba(236,230,218,0.16)` cable tray (2094) | `surfaces.wallLine` |
| `"#0b111a"` sign fill (2105) | `surfaces.signBg` |
| `"#e2eaf4"` sign name (2116) | `surfaces.signText` |
| `"#b7c3ce"` whiteboard (2125) | `surfaces.whiteboard` |
| board frame and linework (2126-2164) | `surfaces.whiteboardInk`, same alphas |
| `rgba(94,234,212,0.65)` board scribble (2156) | `rooms.*.accent` (status leak, remove) |
| `"#131f2e"` framed art (2168) | `surfaces.wallArt` |
| `"#1b2430"` moodboard (2179) | `surfaces.panelStudio` |
| `rgba(94,234,212,0.5)` moodboard chip (2182) | `rooms.*.accent` (status leak, remove) |

### 8.5 Props

| Literal | Replace with |
| --- | --- |
| shelf box `#222c38 / #151d27 / #111821` (2187) | `shelfTop / shelfSide / shelfDark` |
| shelf drag `rgba(4,8,14,0.65)` (2194) | `wallSeam` at `alpha.seam` |
| book spine array (2204) | unchanged, book colors are material |
| desk shadow `rgba(0,0,0,0.24)` (2219) | `vignetteStrong` at `shadow * 0.42` |
| desk legs `"#17110e"` (2229) | `woodDark` |
| desk modesty `rgba(8,12,18,0.35)` (2244) | `woodDark` at 0.35 |
| keyboard `"#243342"` (2267) | `metalSide` |
| keyboard rules `rgba(165,195,220,..)` (2275-2284) | `edgeHighlight`, same alphas |
| clamp lamp `rgba(251,191,36,0.28)` (2300) | `surfaces.lamp` at 0.28 (amber is blocked) |
| monitor stand `"#141d28"` (2308) | `metalDark` |
| monitor bezel `"#0a1017"` (2315) | `metalDark` |
| bezel edge `rgba(118,150,178,0.30)` (2318) | `wallLine` |
| screen `"#071019"` (2321) | `surfaces.screen` |
| screen top line `rgba(130,170,200,0.10)` (2323) | `edgeHighlight` |
| chair frame `"#0d141d"` (2350) | `metalDark` |
| chair seat `"#2a3947"` (2360) | `metalSide` |
| chair back `"#3c4e60"` (2367) | `metalTop` |
| chair edge `rgba(236,230,218,0.14)` (2370) | `edgeHighlight` at `alpha.edge` |
| pantry counter box (2386) | `metalTop / metalSide / metalDark` |
| pantry machine (2387) | `metalSide / metalDark` |
| pantry LED `rgba(94,234,212,0.75)` (2388) | `status.working` when `room.working`, else `metalTop` |
| stool legs `"#151d26"` (2412) | `metalDark` |
| stool box (2420) | `metalTop / metalSide / metalDark` |
| plant leaves `#3d6856 / #345a4b` (2437) | `plant / plantDark` |
| round table base (2455) | `metalDark` |
| round table top `#1a2431 / #2c3b4f` (2456-2462) | `metalDark / metalTop` (one step shift, see 8.8) |
| meeting table legs `"#17110e"` (2490) | `woodDark` |
| meeting table box (2500) | `woodTop / woodSide / woodDark` |
| worktable box `#5e4735 / #3a2b22 / #2e211a` (2658) | `oakTop / oakSide / oakDark` (exact today) |
| worktable mat `"#2a3947"` (2659) | `metalSide` |
| coffee cart box (2665) | `oakSide / oakDark / woodDark` |
| armchair box (2550-2552) | `metalSide / metalDark`, back `metalTop` |
| rack box `#232f3d / #151f2a / #101821` (2570) | `shelfTop / shelfSide / shelfDark` |
| rack front `"#2a3947"` (2578) | `metalSide` |
| rack label `"#c8d2dd"` (2586) | `surfaces.label` (**new**) |
| rack vents `rgba(130,165,200,0.16)` (2594) | `wallLine` |
| rack gaps `rgba(8,14,22,0.8)` (2603) | `shelfDark` |
| cabinet box (2613) | `shelfTop / shelfSide / shelfDark` |
| printer box (2626) | `shelfTop / shelfSide / shelfDark` |
| printer tray `"#0b1118"` (2629) | `shelfDark` |
| easel frame `"#1a130f"` (2519) | `woodDark` |
| easel canvas `"#d6cdbd"` (2528) | `surfaces.canvas` (**new**) |
| easel stroke `hexA("#8a7fae", .7)` (2530) | `rooms.*.accent` (hardcoded hue, fix) |
| floor lamp pool `rgba(236,230,218,0.035)` (2687) | `surfaces.lampPool` at 0.035 (**new**) |
| floor lamp pole `"#1a2531"` (2691) | `metalDark` |
| floor lamp shade `"#3a2b22"` (2697) | `oakSide` |
| floor lamp bulb `rgba(236,230,218,0.10)` (2705) | `lampPool` |
| door `"#2a211b"` (2720) | `woodSide` |
| door knob `"#c8b28e"` (2738) | `surfaces.label` |
| pantry plate `"#141d27"` (2749) | `surfaces.signBg` |
| pantry plate text `rgba(236,230,218,0.62)` (2755) | `surfaces.tagMute` |
| mug ceramic `#d7cbb8 / #b9ab96 / #8f826f` | unchanged, crockery is theme-neutral |
| agent body, skin, hair arrays | unchanged |

### 8.6 Cache and live overlays

| Literal | Replace with |
| --- | --- |
| cache gradient `rgba(0,0,0,0.58)` (2783) | `vignetteStrong` at `alpha.shadow` |
| cache gradient `rgba(0,0,0,0.25)` (2784) | `vignetteMid` at `alpha.shadow * 0.45` |
| cache gradient stop 1 `rgba(0,0,0,0)` | unchanged, transparent |
| `screenGlow` `rgba(94,234,212,..)` (2930) | `status.working` at 0.5 pulse |
| rack LED `"#5eead4"` (2950) | `status.working` |
| rack LED off `"#26313f"` (2951) | `shelfDark` |
| blocked edge `rgba(251,191,36,..)` (2960) | `status.blocked` |
| blocked ring `rgba(251,191,36,..)` (2982) | `status.blocked` |
| selection ring `rgba(125,211,252,..)` (2989-2997) | `surfaces.selection` at 0.95 / 0.30 |
| agent outline `"#05080d"` (3004, 3592) | keep constant, it reads on light and dark |
| particle `rgba(94,234,212,..)` (3247) | `status.working` at 0.68 |

### 8.7 Tags, cards, signs

| Literal | Replace with |
| --- | --- |
| tag fill `rgba(8,13,20,0.97 / 0.92)` (3341) | `tagBg` at 0.97 / 0.92 |
| tag border `hexA(col,.22)` (3342) | `tagBorder`; keep `hexA(blocked, pulse)` for blocked only |
| tag rail `hexA(col,.92)` (3347) | `status` at 0.92, unchanged behavior |
| tag name `"#b8b1a4"` (3355) | `tagName` |
| tag glyph (3363) | `status` |
| tag task `"#ece6da"` (3369) | `tagText` |
| tag muted task `"#b8b1a4"` (3369 idle branch) | `tagName` |
| subagent connector `hexA(status,.28)` (3374) | unchanged |
| card fill `rgba(8,13,21,0.94)` (3474) | `cardBg` at 0.94 |
| card border `rgba(148,163,184,0.16)` (3477) | `cardEdge`; team keeps `hexA(accent,.55)` |
| card tick `hexA(accent,.95)` (3481) | unchanged |
| card name `"#e2eaf4"` (3484) | `cardName` |
| card meta `"#7f93a8" / "#a9b6c4"` (3503, 3510, 3525) | `cardMute` |
| card task `"#b8b1a4"` (3497, 3521) | `cardTask` (**new**) |
| card status dot (3492) | `status` |
| sign stem `hexA(accent,.35)` (3468) | unchanged |

### 8.8 Night parity notes

Five props get normalized by one value step when they move to a family, because today
each has its own literal: the round table top (slate `#2c3b4f` becomes `metalTop`
`#3c4e60`), the cabinet (`#2f3c49` becomes `shelfTop` `#222c38`), the printer (`#26313d`
becomes `shelfTop`), the armchair (`#33405a` becomes `metalSide` `#2a3947`), and the
coffee cart top (`#3a2b22` becomes `oakSide`, unchanged). If strict parity is required,
add a `props` map to the pack with the original triple. Do not hardcode the old literal in
the engine.

---

## 9. Identity and status protection

### 9.1 What carries archetype identity

In priority order, and this order does not change per theme:

1. Silhouette: desk pod, bench row, worktable plus easel, tall shelf wall, round table.
2. Floor plan zones: pantry, entry mat, meeting nook, reading corner, coffee bar.
3. Wall motif: panel, cable tray, pinned sheet grid, wall shelves, redline board.
4. Material: walnut desk, steel bench, oak table, case-goods shelf, walnut war table.
5. Accent hue, last.

A theme may change 4 and 5. It may not change 1, 2, or 3. If a theme's accent is too close
to a neighbour's, fix it in the accent, not in the layout.

### 9.2 Accent family per theme

Keep the same archetype order in every theme so muscle memory survives:

| Archetype | Night | Blueprint | Ember | Paper |
| --- | --- | --- | --- | --- |
| office | slate `#5c8fb0` | graphite `#7f8fa3` | copper `#9c5f3e` | ink blue `#3f6f8f` |
| lab | steel `#6b8fa3` | indigo `#6b7f9c` | petrol `#5f7d8c` | petrol `#4a6b78` |
| studio | clay `#9a7a63` | violet `#8f7f9e` | mauve `#8a6f82` | rose `#9a5f7a` |
| library | brass `#a08b5f` | ochre `#9a8f6a` | olive `#7f8a5e` | olive `#6f6b45` |
| war-room | oxblood `#8a5a52` | red pencil `#a06a62` | oxblood `#8a5a52` | violet `#6a5f80` |

All ten percent below the status colors in saturation, all at or below 0.35 HSL
saturation, all used only on the four permitted places.

### 9.3 Rules against status collision

- Status hue and accent hue may be close only when the accent is at least 0.15 HSL
  lightness darker than the status and the accent is never a fill larger than 3px.
- Known near pairs, kept on purpose and mitigated by placement: library brass vs blocked
  amber in Night (accent 0.50 L, status 0.56 L, accent only on the lip and tick), war-room
  oxblood vs error rose in Ember (accent 0.43 L, status 0.71 L).
- Paper reserves red for error. No Paper accent is red, terracotta, or orange. That is why
  the studio accent moved to rose `#9a5f7a` and the war room to violet `#6a5f80`.
- Blueprint reserves its brightest value for `selection`. The `#9bd7ff` signal is at least
  1.35x the luminance of any archetype accent, so a focused room never reads as a themed
  room.
- A decorative prop may not use a status hue. Three leaks exist today and must be removed
  in the same pass: the pantry machine LED at `rgba(94,234,212,0.75)`, the moodboard chip at
  `rgba(94,234,212,0.5)`, and the whiteboard scribble at `rgba(94,234,212,0.65)`. The rack
  LED stays because it is driven by `room.working`. The clamp lamp amber at
  `rgba(251,191,36,0.28)` is a fourth leak: move it to `surfaces.lamp`.
- Status is never color alone. Pose, badge glyph, and position still carry it in every
  theme. Paper's darker status values do not change that rule.

---

## 10. Contrast checks

Targets: 4.5:1 for text (tag task, tag name, card name, card mute, sign name, status glyph),
3:1 for graphics (status dot, status edge, selection ring), 3:1 preferred for the accent
lip against the background. Borders are hairlines, not text: 1.2:1 is the visibility floor.
Measured with WCAG 2.1 relative luminance.

### 10.1 Text on its own opaque surface

| Pair | Night | Blueprint | Ember | Paper |
| --- | --- | --- | --- | --- |
| tag task text on tagBg | 15.68 | 15.40 | 15.91 | 15.68 |
| tag name on tagBg | 9.15 | 9.63 | 9.63 | 7.45 |
| tag mute on tagBg | 6.16 | 5.92 | 5.68 | 5.41 |
| card name on cardBg | 16.05 | 15.80 | 16.45 | 16.35 |
| card mute on cardBg | 6.16 | 6.94 | 6.54 | 5.64 |
| sign name on signBg | 15.60 | 14.50 | 15.97 | 14.64 |

All pass 4.5:1. The tightest value is Paper `tagMute` at 5.41:1. Do not lighten it.

### 10.2 Status

| Status | Night glyph | Blueprint glyph | Ember glyph | Paper glyph |
| --- | --- | --- | --- | --- |
| working | 13.17 | 11.81 | 13.05 | 5.25 |
| blocked | 11.67 | 10.46 | 11.57 | 5.03 |
| idle | 7.60 | 6.81 | 7.53 | 5.62 |
| done | 11.18 | 10.02 | 11.08 | 4.81 |
| error | 7.24 | 6.49 | 7.17 | 6.31 |

Status dot on cardBg is within 0.2 of the glyph numbers above and clears 3:1 everywhere.
Status edge on the scene background: Night 7.36 to 13.39, Blueprint 7.12 to 12.95, Ember
7.38 to 13.43, Paper 3.92 to 5.14. Done is the tightest at 3.92:1 in Paper, which still
clears the 3:1 graphic target.

### 10.3 Boundaries and accents

| Check | Night | Blueprint | Ember | Paper |
| --- | --- | --- | --- | --- |
| selection on background | 11.88 | 12.37 | 11.92 | 4.64 |
| floor top vs background | 1.20 | 1.17 | 1.15 | 1.14 to 1.17 |
| wall vs background | 1.30 | 1.31 | 1.28 | 1.18 to 1.22 |
| pod side vs background | 1.05 | 1.06 | 1.03 | 1.28 |
| pod edge vs background | not separate today | not separate today | not separate today | 2.04 |
| accent lip vs background, lowest room | 3.46 | 4.32 | 3.47 | 3.58 |
| accent lip vs own floor, lowest room | 3.02 | 3.83 | 3.11 | 4.13 |
| wall cap vs wall | 1.48 | 2.60 | 1.64 | 1.13 |
| tag border vs tagBg | 1.42 | 1.48 | 1.37 | 1.55 |
| card border vs cardBg | 1.26 | 1.41 | 1.30 | 1.47 |
| sign inner edge vs signBg | 1.00 (by design) | 4.91 | 1.27 | 1.39 |

Notes:

- Night's pod side at 1.05 against the background is the known weak point from
  `scene-art-direction.md`. It is not a regression, and the lip at 3.46 carries the
  boundary. Paper is stronger here because the plinth is mid-tone, not near-black.
- The war-room lip in Night (3.46) and Ember (3.47) against the background is the lowest
  accent. It clears 3:1. Do not darken the oxblood further.
- Paper's wall cap at 1.13 is a highlight on a very light wall, by construction. The wall
  still separates from the background at 1.18 to 1.22 and from the floor at 1.04 to 1.05,
  and the pod edge at 2.04 is what makes the cutaway read. Check this at 320px; if the
  wall disappears, raise `wallCap` to pure white and keep `alpha.cap` at 0.55. Do not
  darken the wall.
- Paper's sign inner edge at 1.39 is a 1px hairline over a paper plate. It is decoration,
  not information. The sign name is 14.64:1.

### 10.4 Worst-case combinations to verify in the browser

For each theme, sample these four and confirm no text sits on the wrong surface:

1. A tag over the brightest floor (Paper library, Night studio).
2. A room card over the accent lip of the strongest room.
3. The wall sign over the wall panel of the studio and war room.
4. A blocked tag with its pulsing border over any floor.

---

## 11. What must not change

Geometry and behavior, across all four themes:

- Tile frame: `TW 56`, `TH 28`, `HW 28`, `HH 14`, `BASE 18`, `lx` and `ly` unchanged.
- Pod footprint 11 x 9 at `floor`, 8.8 x 7.6 at `nook`, 14 x 11 at `wing`. `SIZE_BASE`,
  `sx`, `sy`, `mx`, `my` unchanged.
- Seat, stand, plant, rug, mat, block, rack and table anchors. No theme touches a plan.
- Wall height per tier: 28, 32, 38. Team rooms still add 4.
- Wall sign placement: screen-space plate under the pod's front corner, same anchor, same
  size steps, same collision with bubbles. Themes change its colors only.
- Connector geometry: 14px half width, posts, hatch, 90px desktop gap, 64px stack gap,
  104px narrow gap. Only `corridorFill` and `corridorEdge` change.
- Task hierarchy inside a tag: status rail, name, task. Same order, same truncation, same
  zoom tiers at 0.85 and 1.25.
- Room card contents: name, kind and size and counts, top active task, status dot. Never
  invent a task.
- Draw order, cache split, cache bounds, supersample, eviction.
- Motion: walk, bob, typing, blink, blocked pulse, badge pop, particles. Reduced motion
  rules unchanged.
- Status semantics and the five state names.
- Archetype layout identity from section 9.1.
- Agent body, skin, and hair palette, and the near-black outline.
- The `/features` page stays JavaScript-free. It is not part of this change.

---

## 12. Acceptance checks

Run each per theme. A theme is done only when all three viewports and both zoom tiers
pass.

### 12.1 Fit all at 1440 x 900

- [ ] Background, floor, wall, rug, accent, tag, card and sign all match the pack. No dark
      literal survives: scan for `#0` hex values in a Paper screenshot.
- [ ] Four or more rooms visible, every sign inside the viewport, no sign over a pod.
- [ ] Every room is identifiable from silhouette alone: desk pod, bench row, worktable and
      easel, shelf wall, round table.
- [ ] Floor pattern is visible but quiet at about 0.75 zoom: major grid in Blueprint,
      plank bands in Ember, stone rows in Paper, tile seams in Night. No moire.
- [ ] Front lip accent reads on every room at 2px, and the plinth edge separates the pod
      from the background in Paper.
- [ ] Walls read as a surface, not a stripe. In Paper the wall is lighter than the floor
      and still distinct.
- [ ] Tag and card text pass the section 10 values; no status color is used as decoration.
- [ ] Signal accent appears only on the selection ring or a focus outline.

### 12.2 Fit all at 390 x 844

- [ ] No horizontal overflow. The bottom camera controls do not cover the lowest sign.
- [ ] Room cards at 11px name and 9px meta stay legible in all four themes, including
      Paper cardMute at 5.64:1.
- [ ] Floor pattern does not turn into noise: at this zoom Blueprint majors, Ember band
      seams, and Paper stone rows must still read as material, not as texture.
- [ ] Pod side and lip still separate rooms in Paper at about 0.5 zoom.
- [ ] Tap targets stay at least 44px, pan and pinch unchanged.

### 12.3 Fit all at 320 x 700

- [ ] One room per row, pod fits with 16px side padding, no clipped lip.
- [ ] Signs max 138px wide, names truncate, no two signs collide.
- [ ] Paper: the wall cap and wall still separate from the background at this scale. If
      not, apply the wallCap fix from 10.3 and recheck.
- [ ] Blueprint grid: only majors are visible, and they do not create a grey wash over the
      floor.
- [ ] Ember planks: at least two bands visible per room, seams not aliased into a solid
      line.
- [ ] Status still reads by pose and badge, not by color alone.

### 12.4 Close zoom 1.25 to 1.8

- [ ] Desk legs, monitor neck, chair spokes, rack vents, shelf spines, rug border and wall
      seams visible and aligned in all four themes.
- [ ] Pattern lines are crisp at 2x cache supersample, no half-pixel fuzz, no z-fighting
      with the rug or a contact shadow.
- [ ] Paper: furniture reads mid-dark on cream, the 1px light edge is visible, the screen
      stays dark and the working fill is the Paper working value.
- [ ] Blueprint: the wall title block and registration ticks read as drawing furniture, not
      as random lines.
- [ ] Ember: butt joints are staggered, not aligned per band, and the plank highlight is
      subtle.
- [ ] Paper: whiteboard frame and linework are dark on white, sticky notes stay inside the
      frame.
- [ ] The room cache vignette is warm and light in Paper, black in the other three, and
      never paints outside the pod.

### 12.5 Cross-theme checks

- [ ] Root cache vignette and floor pattern rebuild on `setTheme`, and only once per room.
- [ ] Switching night to blueprint to night produces no visible frame with mixed tokens
      (colors and floor pattern change in the same frame).
- [ ] `document.documentElement.style.colorScheme` and `theme-color` follow Paper.
- [ ] Only one theme pack is fetched per switch; switching back does not refetch.
- [ ] Forced colors and reduced motion still pass in Paper: no white-on-white focus ring.
- [ ] Every theme pack is under 8,000 bytes and the dashboard core plus one pack is within
      the 138,000 raw and 42,000 gzip budget.

---

## 13. Contract deltas to land first

Add to `docs/theme-contract.md` before the engine pass:

1. `scene.alpha` with `pattern`, `seam`, `cap`, `edge`, `shadow`.
2. `scene.tiers.nook` and `scene.tiers.wing`, each `{ floor, wall, accent }` pairs.
3. `scene.surfaces` additions: `selection`, `vignetteStrong`, `vignetteMid`, `whiteboard`,
   `whiteboardInk` (already requested), plus `oakTop/Side/Dark`, `shelfTop/Side/Dark`,
   `wallCap`, `wallBase`, `wallSeam`, `wallLine`, `panel`, `panelAlt`, `panelStudio`,
   `wallArt`, `clockFace`, `matFill`, `rugHalo`, `edgeHighlight`, `label`, `lamp`,
   `lampPool`, `canvas`, `cardTask`.
4. `scene.rooms.<arch>.desk` optional triple, so the lab bench and studio desk keep their
   material identity per theme.
5. `scene.status` for Paper only, with the five values in 5.4.
6. `scene.pattern` keeps its four names. `seam` is documented as the legacy both-axis
   pattern so Night stays the reference.
