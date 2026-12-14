# Theme art direction: one page

Status: spec. Full version (substitution map, contrast tables, acceptance checks) is in
`docs/theme-art-direction-detail.md`. Contract: `docs/theme-contract.md`.

## Palettes per archetype (floor top, wall, rug, accent)

| Room | Night | Blueprint | Ember | Paper |
| --- | --- | --- | --- | --- |
| office | `#16202b` `#1b2634` `#223246` `#5c8fb0` | `#0b2136` `#0e2a44` `#10344f` `#7f8fa3` | `#1f1a16` `#2b221c` `#33271f` `#9c5f3e` | `#f1ebe0` `#f6f1e6` `#e2d9c6` `#3f6f8f` |
| lab | `#121d24` `#18252d` `#1b2a33` `#6b8fa3` | `#0a1e31` `#0c253c` `#0e2b45` `#6b7f9c` | `#1a1a19` `#262422` `#2a2a28` `#5f7d8c` | `#eeeae1` `#f3efe6` `#dfe0d8` `#4a6b78` |
| studio | `#1a1b22` `#22232b` `#2b2530` `#9a7a63` | `#0c2137` `#102c47` `#123550` `#8f7f9e` | `#211a15` `#2e241d` `#382a20` `#8a6f82` | `#f4ede2` `#f8f2e7` `#e8dccb` `#9a5f7a` |
| library | `#191711` `#211d17` `#2c2620` `#a08b5f` | `#0d2030` `#0d2940` `#0e2f47` `#9a8f6a` | `#1e1811` `#2a2119` `#33271b` `#7f8a5e` | `#f2e9dc` `#f5efe2` `#e4dcc6` `#6f6b45` |
| war-room | `#151b24` `#1c2531` `#2f2429` `#8a5a52` | `#0a1d33` `#0b2440` `#103049` `#a06a62` | `#1d1614` `#2a1f1c` `#33231f` `#8a5a52` | `#f0eadd` `#f4eee4` `#e6d9c9` `#6a5f80` |

Alt floor and pod-side floor stay one step from the top value in the full doc.

## Tier tints (`scene.tiers`, pairs of hex and alpha)

| Tier | Night | Blueprint | Ember | Paper |
| --- | --- | --- | --- | --- |
| nook floor | `#3a2c1f` .10 | `#2c4f5e` .10 | `#3a2a1c` .10 | `#d8bf95` .08 |
| nook wall | `#4a3a2a` .10 | `#30586a` .10 | `#4a3524` .10 | `#e3cba6` .08 |
| nook accent | `#c49b6d` .14 | `#e2d9b8` .12 | `#c98a52` .16 | `#b08a5c` .14 |
| wing floor | `#1f2f3c` .12 | `#0a2f4c` .12 | `#232a2c` .12 | `#dfe3df` .12 |
| wing wall | `#223240` .10 | `#0a3150` .10 | `#26302f` .10 | `#e6ebe8` .10 |
| wing accent | `#7ba6bd` .12 | `#5f88a8` .12 | `#6f8494` .12 | `#7f9aa8` .12 |

## Shared surface tokens

| Token | Night | Blueprint | Ember | Paper |
| --- | --- | --- | --- | --- |
| background | `#070a10` | `#061019` | `#0b0908` | `#f2ede3` |
| podSide / podEdge | `#0a121d` `#04080e` | `#061726` `#020a12` | `#120e0b` `#070504` | `#cfc2ad` `#a8997f` |
| tagBg / tagText | `#080d14` `#ece6da` | `#071b2c` `#e8f2fa` | `#120d0a` `#f2e8d8` | `#fdfaf4` `#241f1a` |
| tagName / tagMute | `#b8b1a4` `#7f93a8` | `#aac4d6` `#7e9aae` | `#c4b5a2` `#97897b` | `#5a5148` `#6f665b` |
| tagBorder | `#272e38` | `#1c3a52` | `#332a22` | `#d5cabb` |
| cardBg / cardName | `#080d15` `#e2eaf4` | `#071b2c` `#ebf5fc` | `#120d0a` `#f4ecdd` | `#fbf8f2` `#1d1a16` |
| cardMute / cardEdge | `#7f93a8` `#1e252f` | `#8ba7bb` `#1a374d` | `#a29486` `#2f261f` | `#6b6257` `#d8cebe` |
| signBg / signText | `#0b111a` `#e2eaf4` | `#0a2338` `#ebf5fc` | `#16110d` `#f4ecdd` | `#f7f2e8` `#241f1a` |
| corridorFill / Edge | `#223447` `#05080d` | `#123650` `#030e18` | `#3a2d22` `#0a0705` | `#ded4c0` `#a99a83` |
| selection | `#7dd3fc` | `#9bd7ff` | `#7dd3fc` | `#0369a1` |
| vignetteStrong / Mid | `#000000` | `#01060c` | `#050302` | `#6b5c47` |
| alpha shadow | .58 | .55 | .60 | .20 |
| whiteboard / Ink | `#b7c3ce` `#162432` | `#dbeaf4` `#0b2a44` | `#cdbfa9` `#241c14` | `#fffdf7` `#3a332b` |
| wood T/S/D | `#2b231d`/`#1b1612`/`#16110d` | `#33455a`/`#22303f`/`#1a2632` | `#38291d`/`#251b13`/`#1b140e` | `#6b5039`/`#4a3728`/`#3a2b20` |
| oak T/S/D | `#5e4735`/`#3a2b22`/`#2e211a` | `#4a5f70`/`#35485a`/`#2a3948` | `#6b4a32`/`#4a3323`/`#3a2819` | `#8a6a4a`/`#6b5038`/`#503b28` |
| metal T/S/D | `#3c4e60`/`#2a3947`/`#1a2531` | `#4c637a`/`#354a5e`/`#243546` | `#57463c`/`#3d312a`/`#281f1a` | `#7a746a`/`#5f5a52`/`#4a463f` |
| plant / dark | `#3d6856` `#345a4b` | `#5b8a86` `#426966` | `#4f7358` `#3a5843` | `#5c7d5e` `#456349` |

## Pattern and mood

| Theme | Pattern | Alpha | Read |
| --- | --- | --- | --- |
| night | `seam` | .26 | current look, 0.7px lines both axes at 1 tile, ink `#05080f` |
| blueprint | `grid` | .18 | minor 1 tile at .6px, major 4 tiles at 1px and 1.7x alpha, 2px crosses, ink `#7fb6dd` |
| ember | `planks` | .20 | 1.5 tile bands, 0.8px seams, staggered joints, warm charcoal and copper |
| paper | `stone` | .14 | 2.2 tile rows, irregular 0.6px seams, warm cream and ink |

Patterns are baked in the room cache, clipped to the pod diamond, one `beginPath` per
group, no shadow, no per-frame work. Wall treatment: night plain panel plus clock, lab
cable tray, studio pinned sheets, library wall shelves, war room redline board. Blueprint
adds a title block and registration ticks, Ember adds board and batten plus a pegboard,
Paper turns panels into paper cards and the board into a white sheet.

## Paper: light feasibility and values

Feasible on the current 2D engine. Six required changes: background from `scene.background`
(including `canvas.style.background`), page token matches so the CSS mask does not fade to
black, cache vignette moves to `#6b5c47` at 0.20 and 0.09, prop edge highlight becomes
`#fffdf8` at 0.20, dark wall and board literals move to surface tokens, and the five status
values are overridden. Furniture stays mid-dark so silhouette and the 1px light edge still
work.

Paper light values: background `#f2ede3`, podSide `#cfc2ad`, podEdge `#a8997f`, wall
`#f6f1e6` to `#f8f2e7`, floor `#f1ebe0` to `#f4ede2`, tagBg `#fdfaf4`, tagText `#241f1a`,
cardBg `#fbf8f2`, cardName `#1d1a16`, signBg `#f7f2e8`, signText `#241f1a`, corridor
`#ded4c0`, selection `#0369a1`, vignette `#6b5c47` at .20/.09.

| Paper status | Value | On tagBg | On background |
| --- | --- | --- | --- |
| working | `#0f766e` | 5.25:1 | 4.28:1 |
| blocked | `#96610a` | 5.03:1 | 4.10:1 |
| idle | `#5b6672` | 5.62:1 | 4.58:1 |
| done | `#15803d` | 4.81:1 | 3.92:1 |
| error | `#b42318` | 6.31:1 | 5.14:1 |

Status is never color alone; pose and badge still carry it. Red is reserved for error in
Paper, so no Paper accent is red or orange.

## Unchanged

Geometry, seats, anchors, walkways, wall sign placement, tag hierarchy, room card contents,
draw order, caches, motion, status semantics, archetype silhouettes, agent palette.
