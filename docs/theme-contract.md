# Theme contract

Status: frozen for implementation. Change this file before changing a field.

## Goals

Four distinct visual themes. Only the selected theme pack is fetched. Selecting
another theme loads that pack, then applies it. The base dashboard must not
contain all theme palettes.

## Themes and files

| Key | Working name | Mood |
| --- | --- | --- |
| `night` | Night Shift | Current ink navy, signal cyan, warm wood |
| `blueprint` | Blueprint | Drafting table, blue field, technical linework |
| `ember` | Ember | Charcoal and copper, warm workshop |
| `paper` | Paper | Light editorial studio, warm paper and ink |

Each pack is authored at `src/themes/<key>.js` and generated as
`public/themes/<key>.js` by `scripts/build-themes.mjs` with terser. It is a
classic script and registers itself. No ES module imports. No dependencies. No
fonts. Never edit `public/themes/` by hand.

```js
(function () {
  window.IsoSpace.registerTheme("blueprint", {
    key: "blueprint",
    label: "Blueprint",
    description: "Drafting grid, ink blue, white linework.",
    colorScheme: "dark",
    preview: { bg: "#081421", surface: "#12283d", accent: "#9bd7ff" },
    css: { /* CSS custom properties */ },
    scene: { /* engine tokens */ }
  });
})();
```

## Engine API

`window.IsoSpace` exposes:

```js
registerTheme(key, theme)   // validate the minimum shape, store in memory
getTheme(key)               // theme object or null
```

The engine object from `create` adds:

```js
engine.setTheme(themeSceneOrNull) // apply scene tokens, drop room caches, redraw
```

`create` options may include `theme` with the scene object. The default scene
tokens must equal Night Shift so the first frame is styled before a pack loads.

## Theme object

Required:

- `key`, `label`, `description`: strings.
- `colorScheme`: `"dark"` or `"light"`.
- `preview`: three color strings, `[bg, surface, accent]`, for the picker swatches.
- `css`: CSS custom property overrides. Use the existing token names from
  `public/styles.css`. Include at least:
  `--ink-950`, `--ink-900`, `--ink-850`, `--ink-800`, `--line`,
  `--line-strong`, `--paper`, `--paper-dim`, `--paper-mute`, `--cyan`,
  `--cyan-ink`, `--glass`, `--glass-border`, `--shadow-color`.
- `scene`: object described below.

## Scene tokens

```js
scene = {
  background: "#070a10",
  pattern: "seam" | "grid" | "planks" | "stone",
  alpha: { pattern, seam, cap, edge, shadow }, // optional, 0..1 each
  surfaces: {
    podSide: "#...", podEdge: "#...", floorSeam: "#...",
    tagBg: "#...", tagText: "#...", tagName: "#...", tagMute: "#...",
    tagBorder: "#...", cardBg: "#...", cardEdge: "#...",
    cardName: "#...", cardMute: "#...", signBg: "#...",
    signText: "#...", signEdge: "#...", paper: "#...",
    woodTop: "#...", woodSide: "#...", woodDark: "#...",
    metalTop: "#...", metalSide: "#...", metalDark: "#...",
    plant: "#...", plantDark: "#...", screen: "#...",
    corridorFill: "#...", corridorEdge: "#...",
    selection: "#...", vignetteStrong: "rgba(...)", vignetteMid: "rgba(...)",
    whiteboard: "#...", whiteboardInk: "#..."
  },
  rooms: {
    office: { floor: ["#top", "#alt", "#side"], wall: "#...", rug: "#...", accent: "#..." },
    lab: { ... },
    studio: { ... },
    library: { ... },
    "war-room": { ... }
  },
  // Optional. Replaces the fixed warm nook and cool wing tints so a theme
  // does not get a clashing tier color.
  tiers: {
    nook: { floor: ["#...", 0.12], accent: ["#...", 0.14], wall: ["#...", 0.10] },
    wing: { floor: ["#...", 0.12], accent: ["#...", 0.12], wall: ["#...", 0.10] }
  }
}
```

Rules:

- Status colors stay functional and recognisable. A theme may include
  `scene.status` overrides only when contrast against its background requires
  it; otherwise use the existing working, blocked, idle, done, error values.
- Signal accent is interaction only. A theme may change its hue through
  `--cyan`, but it must remain the only interactive accent.
- Room accent is decorative, one per archetype. Do not use status colors for
  decoration.
- Pattern is drawn on the room floor: `seam` thin lines, `grid` both axes,
  `planks` plank bands, `stone` irregular tile seams.
- The wall name sign uses `surfaces.sign*`; tags use `surfaces.tag*`; room
  cards use `surfaces.card*`. These must stay readable at AA on the theme
  background.

## Client loading

- `src/app.js` owns a small metadata list: `key`, `label`, `description`,
  `preview` may live in the pack, but the selector must render before a pack is
  loaded. Hardcode only keys and short labels in the app; do not hardcode scene
  tokens.
- On boot: read `localStorage["herdr.theme"]`, default `night`, inject
  `<script src="/themes/<key>.js?v=<version>">`, await load, apply CSS and
  `engine.setTheme(scene)`.
- The dashboard HTML must not contain static `<script>` tags for theme packs.
- On selection: if the pack is already in memory, apply immediately. Otherwise
  load it, then apply. Disable the selector while loading and show a small
  status/toast. On failure, keep the previous theme, show a plain error, and
  restore the selector.
- Persist the selected key. Only one theme script is requested per switch.
- When `paper` (light) is active, set `document.documentElement.style.colorScheme`
  and the `theme-color` meta to that theme's values.
- Apply CSS by setting custom properties on `document.documentElement`; remove
  inline overrides that are not present in the new theme so it falls back to
  the stylesheet.

## Selector

- One visible control, reachable by mouse, touch, and keyboard. A native
  `<select>` or a button plus dialog is acceptable. It must fit at 320px.
- Show the current theme name. Option labels come from the app metadata, not
  from loading all packs.
- Announce the change with a polite status message. Do not rely on color alone.
- The control is not inside the inspector; a user must be able to change theme
  without selecting an agent.

## Budget

- Dashboard core: at most 150,000 bytes raw and 47,000 bytes gzip. The core
  includes theme support and the default tokens. Theme packs are outside that
  count and are fetched one at a time.
- Each generated theme pack: at most 8,000 bytes raw and 4,000 bytes gzip. Only
the selected pack is part of the initial network cost.
- `scripts/check-assets.mjs` must enforce core and per-theme budgets, ensure no
  static theme script tags in the HTML, and scan theme files for em dashes.
- Document initial payload as core plus one selected theme.

## Mock and QA

- The mock must not need theme data; themes are client-only.
- QA must prove with a network log that loading `night` requests only
  `themes/night.js`, and switching to `blueprint` requests only
  `themes/blueprint.js`.
- Switching back to a loaded theme must not request it again.
- Four themes must be materially distinct at fit-all and close zoom, on 1440,
  390, and 320.
- Reduced motion, focus, keyboard, and AA contrast must hold in every theme.
