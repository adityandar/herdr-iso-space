# Theme UI spec

Status: design deliverable. No source file or existing doc was edited. Only this file was created.

Scope: the theme picker, the four theme identities, and the CSS bridge between packs and the current dashboard. Theme pack scene tokens live in `src/themes/<key>.js`; this document fixes only what the picker and stylesheet need.

---

## 1. Theme identities

| Key | Display label | Mood | One-sentence description |
| --- | --- | --- | --- |
| `night` | Night | Quiet, nocturnal | Ink navy, warm paper text, and one signal cyan accent for a late shift. |
| `blueprint` | Blueprint | Technical, precise | Drafting table blue with pale linework and a measured grid floor. |
| `ember` | Ember | Warm, industrial | Charcoal workshop surfaces warmed by copper light and smoked wood. |
| `paper` | Paper | Daylight, editorial | A light editorial studio on warm paper with ink text and a cool blue signal. |

`paper` is the only light theme. The other three are dark but materially distinct in field color, surface ramp, accent hue, floor pattern, and room palette. They are not hue rotations of one palette.

### 1.1 CSS custom properties

`:root` in `public/styles.css` keeps the Night values as the pre-load frame. Each pack supplies the same core set plus `--shadow-color`. Paper additionally supplies the five status colors because its background requires darker variants.

All four packs must declare every property below. The loader diffs the previous pack's key list against the new pack and removes the old keys, so key parity prevents a Night value leaking into Paper.

**Night**

```css
--ink-950: #05080f;
--ink-900: #070b14;
--ink-850: #0a111d;
--ink-800: #0d1524;
--line: rgba(236, 230, 218, 0.11);
--line-strong: rgba(236, 230, 218, 0.2);
--paper: #ece6da;
--paper-dim: #b8b1a4;
--paper-mute: #9a9489;
--cyan: #7dd3fc;
--cyan-ink: #05131c;
--glass: rgba(7, 11, 20, 0.74);
--glass-border: rgba(236, 230, 218, 0.13);
--shadow-color: rgba(0, 0, 0, 0.5);
```

**Blueprint**

```css
--ink-950: #061019;
--ink-900: #081827;
--ink-850: #0b2033;
--ink-800: #10293f;
--line: rgba(198, 227, 255, 0.14);
--line-strong: rgba(198, 227, 255, 0.26);
--paper: #e8f2ff;
--paper-dim: #b4cbe0;
--paper-mute: #8fa9c1;
--cyan: #9bd7ff;
--cyan-ink: #04121d;
--glass: rgba(7, 20, 33, 0.76);
--glass-border: rgba(198, 227, 255, 0.16);
--shadow-color: rgba(0, 0, 0, 0.5);
```

**Ember**

```css
--ink-950: #0b0908;
--ink-900: #100c0a;
--ink-850: #17120f;
--ink-800: #1f1814;
--line: rgba(244, 226, 206, 0.12);
--line-strong: rgba(244, 226, 206, 0.22);
--paper: #f2e6d8;
--paper-dim: #cbb8a4;
--paper-mute: #a48f7b;
--cyan: #7dd3fc;
--cyan-ink: #05131c;
--glass: rgba(13, 10, 8, 0.76);
--glass-border: rgba(244, 226, 206, 0.14);
--shadow-color: rgba(0, 0, 0, 0.52);
```

**Paper**

```css
--ink-950: #f2ede3;
--ink-900: #faf6ee;
--ink-850: #fffdf8;
--ink-800: #e9e1d3;
--line: rgba(43, 35, 26, 0.14);
--line-strong: rgba(43, 35, 26, 0.28);
--paper: #221d17;
--paper-dim: #4a4238;
--paper-mute: #6b6154;
--cyan: #0369a1;
--cyan-ink: #ffffff;
--glass: rgba(250, 246, 238, 0.82);
--glass-border: rgba(43, 35, 26, 0.16);
--shadow-color: rgba(58, 44, 28, 0.18);
--working: #0f5f59;
--blocked: #92400e;
--idle: #52606f;
--done: #166534;
--error: #9f1239;
```

`--shadow-color` is additive to the theme contract's required list. It is the only extra required token. Do not add a hover token: primary hover is derived from `--cyan` and `--paper`.

### 1.2 Status colors

Working, blocked, idle, done, and error stay functional. Night, Blueprint, and Ember inherit the shared defaults from `styles.css`:

| Status | Token | Value |
| --- | --- | --- |
| Working | `--working` | `#5eead4` |
| Needs input | `--blocked` | `#fbbf24` |
| Idle | `--idle` | `#94a3b8` |
| Done | `--done` | `#4ade80` |
| Error | `--error` | `#fb7185` |

Paper overrides all five with darker values so status text passes AA on paper. The shared defaults measure at least 5.5:1 against every surface in Night, Blueprint, and Ember; the worst pair is error on Blueprint `--ink-800`. Measured contrast on Paper:

| Status | Value | On `#fffdf8` | On `#e9e1d3` |
| --- | --- | --- | --- |
| Working | `#0f5f59` | 7.10 | 5.72 |
| Blocked | `#92400e` | 6.64 | 5.41 |
| Idle | `#52606f` | 6.03 | 5.78 |
| Done | `#166534` | 6.67 | 5.44 |
| Error | `#9f1239` | 7.50 | 6.12 |

The pack's `scene.status` uses the same Paper values. The rail is a non-text cue, but matching values keep the HUD and canvas consistent.

The signal accent is interaction only: focus rings, primary actions, selected states, and link and button hover. No theme may use `--cyan` for decoration, status, room accents, or ambient light.

### 1.3 Scene surfaces and identity

The picker does not load scene tokens. The packs own them. Four surfaces are fixed here because the theme's readability depends on them and because they are the most visible canvas text.

| Theme | Tag and card background | Task text | Name | Mute | Border | Contrast text / name / mute |
| --- | --- | --- | --- | --- | --- | --- |
| Night | `#0a1018` | `#ece6da` | `#b8b1a4` | `#9a9489` | `rgba(236, 230, 218, 0.14)` | 15.2 / 8.9 / 6.3 |
| Blueprint | `#0b2033` | `#e8f2ff` | `#b4cbe0` | `#8fa9c1` | `rgba(198, 227, 255, 0.2)` | 14.6 / 9.9 / 6.8 |
| Ember | `#17120f` | `#f2e6d8` | `#cbb8a4` | `#a48f7b` | `rgba(244, 226, 206, 0.22)` | 15.1 / 9.7 / 6.0 |
| Paper | `#fffdf8` | `#221d17` | `#4a4238` | `#6b6154` | `rgba(43, 35, 26, 0.28)` | 15.7 / 9.2 / 5.7 |

`cardBg` equals `tagBg`. `cardName` equals `tagName`; `cardMute` equals `tagMute`. The wall sign uses the same foreground pair on `signBg`.

Scene direction per theme:

- **Night:** current ink navy, seam floor, warm wood, cool desk metal, warm paper tags.
- **Blueprint:** blue field, grid floor, pale blue surfaces, pale linework on pods, white card and tag text. Room accents stay in slate and white. Do not use the working teal as a room accent.
- **Ember:** warm charcoal field, plank floor, copper room accents, smoked wood, dim amber desk lamps. Copper is decorative only; blocked amber still owns the blocked state.
- **Paper:** light paper field, stone floor in warm gray, ink linework, muted ochre, sage, and clay room accents. Tags and cards are light paper with dark ink; never keep the dark Night tag on Paper.

The canvas is full viewport, so `scene.background` is the visible field and the CSS page color only shows before the engine starts. Use Night `#070a10` (current scene value), Blueprint `#061019`, Ember `#0b0908`, Paper `#f2ede3`. Paper must match its light page so there is no dark frame after apply.

---

## 2. Theme selector

### 2.1 Options considered

| Option | Width at 320 | Preview before load | Keyboard and SR | States | Cost | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Native `<select>` | 88 to 100 px | Current theme only; options are text only | Native, excellent | Loading and errors need a separate line; control must be disabled, which loses focus | Smallest, about 1 KB | Acceptable fallback, not recommended |
| Compact segmented control | 4 by 44 px minimum, 176 px plus labels | Swatches for all four, but labels cannot fit | Roving tabindex code; four targets in a crowded bar | Per-segment busy state; accidental loads on arrow keys | Medium | Reject. Fails at 320 and becomes color-only |
| Button plus dialog | 72 to 88 px trigger | Swatch, label, and Current text for all four | Native dialog trap, Tab and Enter, simple focus restore | Room for loading, error, and close without shifting the bar | Medium, about 5.6 KB total | **Recommended** |

The segmented control is the fastest one-tap switch, but the theme is a rare setting and four labeled segments cannot meet 44 px targets at 320 without covering the status pills. A native select is small and accessible but cannot show previews or a clear loading row. The button plus dialog is the only option that shows all four previews, keeps a 44 px target, and fits the existing native dialog pattern used by Rename.

### 2.2 Placement

The trigger lives in the top bar, never in the inspector and never in the bottom camera controls. It stays reachable when the mobile inspector is open.

- **1440x900:** end of `.topbar-stats`, after the status pills and before the `Features` link. Keep `Features` last. Trigger height 32 px, pill radius, gap 14 px from the pills. The top bar is 54 px, so the trigger does not change its height.
- **390x844:** top bar row 2, right aligned. Grid areas become `"brand rooms conn" "pills pills theme"`. Pills occupy columns 1 and 2, the theme trigger occupies column 3. The visible trigger is 32 px tall and row 2 grows from 23 to 32 px, so the top bar moves from about 70 to about 79 px. A 6 px pseudo-element expansion gives a 44 px hit area without growing the row. The scene padding already clamps labels below the bar.
- **320x700:** same as 390. Measured budget: content width 300 px, pills about 185 px, gap 8 px, trigger 72 px for Night and 88 px for Blueprint. Total 281 px. The trigger never exceeds 96 px and the current name is never hidden. If a future pill grows, shorten the pill label, not the theme name. Do not move the trigger to the bottom row.

The dialog is a centered 380 px panel on desktop and a bottom sheet on mobile, matching the Rename dialog. It is not glass.

### 2.3 DOM structure

`public/index.html` holds the trigger and the dialog shell. `src/app.js` renders the four option buttons from the metadata list, so labels and preview colors are not duplicated.

```html
<button id="theme-btn" class="theme-trigger" type="button"
        aria-haspopup="dialog" aria-expanded="false" aria-controls="theme-dialog"
        aria-label="Theme: Night">
  <span class="theme-trigger-prefix" aria-hidden="true">Theme</span>
  <span id="theme-swatch" class="theme-swatch" aria-hidden="true"><i></i><i></i><i></i></span>
  <span id="theme-name">Night</span>
  <span class="theme-chevron" aria-hidden="true">&#9662;</span>
</button>

<dialog id="theme-dialog" class="theme-dialog" aria-labelledby="theme-title" aria-describedby="theme-note">
  <div class="theme-panel">
    <h2 id="theme-title" class="theme-title">Theme</h2>
    <p id="theme-note" class="theme-note">Themes change color only. Agent data and layout stay the same.</p>
    <div id="theme-options" class="theme-options" role="group" aria-labelledby="theme-title"></div>
    <p id="theme-status" class="theme-status" role="status" aria-live="polite"></p>
    <p id="theme-error" class="theme-error" role="alert" hidden></p>
    <button id="theme-close" class="btn btn-secondary theme-close" type="button">Close</button>
  </div>
</dialog>
```

Each option is generated as:

```html
<button class="theme-option" type="button" data-theme="night" aria-pressed="true">
  <span class="theme-swatch" aria-hidden="true"><i></i><i></i><i></i></span>
  <span class="theme-option-name">Night</span>
  <span class="theme-option-state">Current</span>
</button>
```

Use `aria-pressed`, not `role="radio"`. A radio group is expected to load on arrow key, which would fetch packs while the user browses. Four buttons plus explicit Enter or Space activation load only the chosen pack. `aria-pressed="true"` and the visible `Current` text carry the selected state without color.

The trigger's accessible name is `Theme: Night`, updated on every apply. The visible `Theme` prefix is hidden under 720 px to protect the 320 px row. Implementation note: at 380 px and below the swatch, chevron, and status pill dots are hidden to keep the status row and trigger from clipping. The text label and `Current` state remain, so the theme is never color-only. At 390 px all swatches and chevrons are visible.

### 2.4 Focus and keyboard

1. Tab reaches the trigger. Enter or Space opens the dialog with the active theme option focused.
2. Tab moves through the four options and the `Close` button. The native modal dialog traps focus.
3. Enter or Space on an option starts the switch. Focus stays on that option while busy.
4. Escape closes the dialog without a change and returns focus to the trigger.
5. `Close` and a backdrop click close without a change when not busy. Ignore both while loading.
6. On success the dialog closes and focus returns to the trigger. Do not leave focus on a removed or hidden element.
7. On failure the dialog stays open, the error is announced, and focus stays on the attempted option.

Do not use `disabled` on the options during loading, because disabling the focused button moves focus to the document. Use `aria-disabled="true"` plus a guard in the click handler, and set `aria-busy="true"` on the group and the active option. This keeps focus and the screen-reader position stable.

### 2.5 States

| State | Trigger | Dialog | Announcement |
| --- | --- | --- | --- |
| Idle | Current swatch and name | Active row `aria-pressed="true"` and `Current` | None |
| Loading | `aria-busy="true"`, activation guarded | Group `aria-busy="true"`, all options `aria-disabled="true"`, chosen row shows `Loading` in the state slot | `#theme-status` polite: `Loading Blueprint.` |
| Success | Swatch and name update | Close | `#toast` polite: `Theme set to Blueprint.` |
| Failure | Unchanged, `aria-busy` removed | Previous row restored to `aria-pressed="true"`, `#theme-error` shown, options enabled | `#theme-error` alert: `Blueprint did not load. Night is still active.` |
| Storage blocked | Theme still applies | Close | Toast: `Theme set to Blueprint. It will reset when you reload.` |
| Boot failure | Night | Closed | Toast: `The saved theme did not load. Night is active.` |

Only one live region speaks on success. Clear `#theme-status` before closing and let `#toast` carry the result. On failure, `role="alert"` speaks once; do not also write the same sentence to the status line.

### 2.6 Persistence feedback

Persist `localStorage["herdr.theme"]` only after the pack applies and the engine redraws. The trigger's updated name is immediate feedback; the toast confirms the persisted choice. A failed write must not roll back the visual theme. Catch quota and private-mode errors and use the storage-blocked copy above.

On boot, read the key, validate it against the metadata list, and default to `night`. An unknown stored value is replaced with `night` on the next successful apply. Only the key is stored. Never store pack CSS, scene tokens, or the whole theme object in localStorage.

### 2.7 Screen reader

- Trigger: `Theme: Night`, `button`, `has popup dialog`, collapsed or expanded.
- Dialog: `Theme` heading, note, group labelled by the heading.
- Options: `Night`, `Blueprint`, `Ember`, `Paper`, each `pressed` or `not pressed`. The active one also has visible `Current`.
- Loading: polite `Loading Blueprint.` Do not announce every DOM change in the option rows.
- Success: polite `Theme set to Blueprint.` once.
- Failure: alert `Blueprint did not load. Night is still active.` once.
- Focus return to the trigger is silent.

---

## 3. Swatches and pre-load preview

Before any pack loads, the selector renders from a tiny metadata list in `src/app.js`:

```js
{ key: "night",     label: "Night",     preview: ["#05080f", "#0d1524", "#7dd3fc"] },
{ key: "blueprint", label: "Blueprint", preview: ["#061019", "#10293f", "#9bd7ff"] },
{ key: "ember",     label: "Ember",     preview: ["#0b0908", "#1f1814", "#7dd3fc"] },
{ key: "paper",     label: "Paper",     preview: ["#f2ede3", "#fffdf8", "#0369a1"] }
```

The app hardcodes only key, label, and these three preview colors. It does not hardcode scene tokens, descriptions, or CSS values. Descriptions live in packs and docs, not in the selector.

Swatch anatomy:

- 22 by 22 px on desktop, 20 by 20 px on mobile. Radius 6. Three equal flat bands, no gradient, no glow.
- Top band `bg`, middle `surface`, bottom `accent`. The paper swatch reads as light paper, light panel, blue signal; its 1 px border makes the two light bands distinct.
- Border 1 px `--line-strong`; `box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ink-950) 18%, transparent)` only if the border is not enough at 1440.
- The current trigger swatch uses the same markup and updates on apply.
- After a pack loads, keep the metadata preview. Do not swap to `theme.preview`, so the picker does not shift colors after the first load. The pack preview must match metadata for QA.

No per-option description in the picker. It would require either hardcoding prose in the app or loading all packs, both of which the contract forbids for the initial render.

---

## 4. Copy

English, sentence case, no em dash, no exclamation marks, no generic experience language.

| Context | Copy |
| --- | --- |
| Trigger visible name | `Night`, `Blueprint`, `Ember`, `Paper` |
| Trigger visible prefix, desktop only | `Theme` |
| Trigger accessible name | `Theme: Night` |
| Dialog title | `Theme` |
| Dialog note | `Themes change color only. Agent data and layout stay the same.` |
| Option labels | `Night`, `Blueprint`, `Ember`, `Paper` |
| Active option state | `Current` |
| Busy option state | `Loading` |
| Loading status | `Loading Blueprint.` |
| Success toast | `Theme set to Blueprint.` |
| Failure error | `Blueprint did not load. Night is still active.` |
| Storage failure toast | `Theme set to Blueprint. It will reset when you reload.` |
| Boot failure toast | `The saved theme did not load. Night is active.` |
| Close button | `Close` |

The failure sentence names the previous theme, not a generic error. The boot sentence names Night because Night is both the default and the guaranteed pre-load look.

---

## 5. CSS approach

### 5.1 Applying and removing pack variables

Apply on `document.documentElement` only. Keep a `currentThemeCssKeys` array from the applied pack.

1. Load and validate the pack. It must include the 13 contract tokens plus `--shadow-color`; Paper must also include the five status tokens.
2. Remove every key in `currentThemeCssKeys` with `style.removeProperty(key)`.
3. Set every key from the new pack with `style.setProperty(key, value)` in the same synchronous task.
4. Set `documentElement.dataset.theme = key`, `style.colorScheme = colorScheme`, and the `theme-color` and `color-scheme` meta values.
5. Call `engine.setTheme(pack.scene)` and let the engine redraw.
6. Replace `currentThemeCssKeys` with the new key list.

Never use `style.cssText = ""`. It would wipe unrelated inline properties and is harder to audit. Never remove properties by guessing prefixes. The tracked key list stays exact.

A full key set per pack is required because a missing key falls back to the Night value in `:root`. A missing `--paper` in Paper would produce dark text on a light field. If a pack is missing a required key, reject it, keep the current theme, and show the failure copy.

### 5.2 `color-scheme` and `theme-color`

- Set `document.documentElement.style.colorScheme` to the pack's `colorScheme` on every apply. This drives form controls, scrollbars, and the canvas backdrop.
- Update `<meta name="color-scheme">` to the same value so the first paint and browser UI agree.
- Update `<meta name="theme-color">` to the pack's `preview.bg` (the first entry in the app metadata triple). Night becomes `#05080f`, Blueprint `#061019`, Ember `#0b0908`, Paper `#f2ede3`.
- On boot the HTML keeps the Night values. The pack corrects them before the first themed paint.
- Accept one Night frame on a Paper reload. Do not add a blocking inline theme script or a second copy of the palette in the HTML. The contract requires the default first frame to equal Night.

### 5.3 Component rules

**Glass.** Only `#topbar` and `#inspector` keep blur. Packs change `--glass` and `--glass-border`, never blur radius. Paper uses a light tint at 0.82 alpha so text contrast survives over the light scene. Night keeps 0.74 over the brightest tile.

**Focus rings.** `:where(button, [tabindex]):focus-visible` keeps `2px solid var(--cyan)` with `2px` offset. On `.btn-primary`, whose fill is `--cyan`, switch the ring to `var(--cyan-ink)`. That is dark on the three dark themes and cream on Paper, and it clears 3:1 everywhere: 11.3, 12.2, 9.8, and 6.3. This is the only exception. Under `forced-colors: active`, use `outline-color: Highlight` and `border-color: CanvasText` for the trigger, options, and dialog.

**Status pills and badges.** Replace the hardcoded per-status tints and edges with:

```css
--tint: color-mix(in srgb, var(--tone) 8%, transparent);
--edge: color-mix(in srgb, var(--tone) 26%, transparent);
```

`--tone` already resolves to the pack's status token. This removes six hardcoded RGBA values and makes Paper use dark status tints automatically. Pills keep the label text, so the dot is not the only cue. The inspector badge keeps its label and dot.

**Task tags and room cards.** These are canvas surfaces, not CSS. Use the table in 1.3. On Paper the tag is light paper with dark ink. The status rail uses the Paper status override; the task text always uses `tagText`, so a done or error task is never color-coded into low contrast. Keep the blocked pulse, but disable it under reduced motion.

**Inspector.** It reads `--glass`, `--glass-border`, and the text ramp. Replace the fixed `rgba(236, 230, 218, 0.05)` fills in `.now` and `.team-agent` with `color-mix(in srgb, var(--paper) 5%, transparent)`. On dark themes this stays a light wash; on Paper it becomes a faint ink wash. Use the same derivation for `.pill` fills, the connection chip, and the loading track.

**Rename dialog.** Opaque `--ink-850`, never glass. Input uses `--ink-900`, `--line-strong`, and `--cyan` caret. Error uses `--error`. The primary Save button uses `--cyan` and `--cyan-ink`. The backdrop stays a fixed dark scrim because a dark scrim works on both light and dark scenes and needs no extra token. On Paper the panel is near white with ink text, and the scrim is the only dark element.

**Light theme.** Paper must flip every surface, not just the page:

- Body and canvas background light; text dark.
- Scrollbar colors derive from `--paper-mute` at 30 percent.
- Input backgrounds light, not dark.
- Status text uses the Paper overrides.
- Glass is light, not a dark tint.
- Shadows use `--shadow-color: rgba(58, 44, 28, 0.18)`.
- Scene tags, cards, signs, and status rails switch to the Paper values.
- No white-alpha overlays remain. Derive from `--paper`, not from `rgba(236, 230, 218, ...)`.

### 5.4 Hardcoded values to replace

| Location | Current | Replace with |
| --- | --- | --- |
| `.btn-primary:hover` | `#a5e2ff` | `color-mix(in srgb, var(--cyan) 84%, var(--paper))` |
| `.copy-command` | `#08202d` | `var(--cyan-ink)` |
| `.pill[data-status]` and `.status-badge[data-status]` | fixed RGBA tints and edges | `color-mix` from `--tone` |
| `#conn` background | `rgba(236, 230, 218, 0.035)` | `color-mix(in srgb, var(--paper) 4%, transparent)` |
| `.now` and `.team-agent` fills | `rgba(236, 230, 218, 0.05)` and `0.03` | `color-mix` from `--paper` |
| `.loading-bar` track | `rgba(236, 230, 218, 0.1)` | `color-mix(in srgb, var(--paper) 10%, transparent)` |
| `.rename-dialog::backdrop` | `rgba(3, 6, 12, 0.62)` | keep; a dark scrim is correct in every theme |
| `#topbar`, `#inspector`, `.state-panel`, `.rename-dialog`, `#toast` shadows | `rgba(0, 0, 0, ...)` | `var(--shadow-color)` at the existing blur and spread |
| `.inspector-body` scrollbar | `rgba(236, 230, 218, 0.2)` | `color-mix(in srgb, var(--paper-mute) 30%, transparent)` |
| `#hint` text shadow | `rgba(0, 0, 0, 0.9)` | `color-mix(in srgb, var(--ink-950) 90%, transparent)` |
| `.team-agent:hover`, `.text-btn:hover`, `#sr-agents ... :hover` borders | `rgba(125, 211, 252, ...)` | `color-mix(in srgb, var(--cyan) 50%, transparent)` |
| `.kind-tag` amber tint | fixed RGBA | `color-mix` from `--blocked` |
| `.copy-command` color and `#progress-bar` | fixed cyan and dark ink | `--cyan-ink` and `--cyan` |

The `/features` page is not themed. It keeps the Night tokens and must not load the picker or theme code.

---

## 6. Accessibility

**Contrast targets.** Body and UI text at 4.5:1 or better. Large or bold 18.7 px text at 3:1. Focus indicators and meaningful non-text boundaries at 3:1. Status text at 4.5:1 on its tint. Task text, names, and mute text on canvas tags at 4.5:1, per the table in 1.3. Do not lower opacity on text to simulate dim state; change the token.

Measured key pairs:

| Theme | `--paper` on `--ink-950` | `--paper-dim` on `--ink-850` | `--paper-mute` on `--ink-800` | `--cyan` on `--ink-950` |
| --- | --- | --- | --- | --- |
| Night | 16.1 | 8.9 | 6.1 | 12.0 |
| Blueprint | 17.0 | 9.9 | 6.1 | 12.4 |
| Ember | 16.2 | 9.7 | 5.7 | 11.2 |
| Paper | 14.3 | 9.7 | 4.7 | 5.7 |

**Focus.** Every control uses the visible ring. The trigger's visible box is 32 px tall, with a 44 px square minimum hit area on touch through a pseudo-element. Never remove the outline without a replacement. Restore focus to the trigger after close and after success. On failure keep focus on the attempted option; do not jump to the error.

**Reduced motion.** The global reduced-motion rule already collapses transitions. Add no spinner that rotates. The loading row uses text, and the status line carries the sentence. Swatches and dialog do not animate. The blocked pulse in the canvas remains under the engine's reduced-motion flag.

**Non-color cues.** The active theme has `Current` text and `aria-pressed`, not only an accent border. Status has a label plus a dot, and the canvas has a rail plus a task string. Focus is a ring. Loading is text. Error is text with `role="alert"`. The chevron is decorative and hidden from assistive technology.

**No hover-only access.** Swatches, names, and `Current` are visible at rest. Hover only adds a border or background change. There is no tooltip-only description, no long press, and no double click.

**Zoom and reflow.** At 200 percent zoom and 320 px width, the dialog scrolls internally, the options stack in one column, and `Close` remains reachable. The trigger stays in the top bar and does not overlap the pills.

---

## 7. Loading and performance

**Metadata list.** Four objects with key, label, and three colors, about 350 bytes raw. The selector renders from this list before any pack is requested. Option rows are generated on first open, not duplicated in HTML.

**Initial payload.** Core HTML, CSS, engine, and client plus exactly one theme pack. Night is fetched on boot like any selected pack, per the contract, even though the pre-load tokens already match it. Each pack is capped at 8,000 bytes raw and 4,000 bytes gzip by `check-assets.mjs`.

**No all-theme bundle.** No static theme script tag, no ES module import of all four, no inline copy of the palettes, no `<link rel="prefetch">` for unselected packs, and no preload of scene tokens. Only the selected key is requested.

**Boot sequence.**

1. HTML paints the Night tokens and the engine's Night defaults.
2. `src/app.js` renders the trigger from metadata with the valid stored key or Night.
3. Read `localStorage["herdr.theme"]` and validate it.
4. Inject one script: `/themes/<key>.js?v=<version>`.
5. On load, read the registered theme, apply CSS and scene, update meta, and redraw.
6. On failure, keep Night, close the selector state, and show the boot failure toast only if the stored key was not Night.

**Memory cache.** Keep a `Map` of loaded theme objects keyed by theme key for the page session. Keep the parsed metadata list and the current key. If a key is in the map, apply it synchronously with no request. Remove the injected script element after load or error; the registry and map own the object. Do not re-inject a loaded pack when the user switches back.

**What not to cache or preload.** Do not store CSS, scene objects, or HTML in localStorage. Do not keep a second copy of previews in the DOM. Do not request the other three packs at boot, on idle, on hover, or when the dialog opens. Browser HTTP cache may help after reload, but the app must not depend on it. The version query is the only cache-busting mechanism.

**Budget estimate.** Current dashboard is 130,124 bytes raw and 38,613 bytes gzip, leaving 7,876 raw and 3,387 gzip. Trigger and dialog shell about 0.8 KB raw, CSS about 1.7 KB raw, client logic about 3.2 KB raw, total about 5.7 KB raw and 1.7 KB gzip. That leaves about 2.2 KB raw and 1.6 KB gzip for fixes. Keep option rows generated and reuse `.btn`, `.rename-dialog`, and `.sr-only`.

---

## 8. Implementation checklist

| # | Item | File |
| --- | --- | --- |
| 1 | Keep the Night token block in `:root` as the default first frame, including `--shadow-color` | `public/styles.css` |
| 2 | Add the theme trigger after the pills and before `Features` | `public/index.html` |
| 3 | Add the theme dialog shell after the Rename dialog, with heading, note, empty options group, status, error, and Close | `public/index.html` |
| 4 | Make the `theme-color` and `color-scheme` meta tags updatable; set Night values initially | `public/index.html` |
| 5 | Add the metadata list of four keys, labels, and preview triples | `src/app.js` |
| 6 | Render four `aria-pressed` option buttons with a three-band swatch and `Current` text on open | `src/app.js` |
| 7 | Implement open, close, Escape, backdrop, focus trap, and focus return to the trigger | `src/app.js` |
| 8 | Implement one-script-at-a-time loading, in-memory theme cache, and no reload when switching back | `src/app.js` |
| 9 | Apply pack CSS on the root, track and remove the previous keys, set `data-theme`, and reject incomplete packs | `src/app.js` |
| 10 | Update `color-scheme` on the root and both meta tags; set Paper to light | `src/app.js` |
| 11 | Call `engine.setTheme(pack.scene)` after the CSS apply and redraw | `src/app.js` |
| 12 | Persist the key, catch storage errors, and use the storage-failure copy | `src/app.js` |
| 13 | Implement busy, success, failure, and boot-failure announcements without double speaking | `src/app.js` |
| 14 | Add trigger styles: 32 px visible on all breakpoints, 44 px hit area, swatch, current name, chevron, focus ring | `public/styles.css` |
| 15 | Add dialog styles: 380 px panel, bottom sheet under 720 px, 56 px rows, 44 px Close, scroll at 320 | `public/styles.css` |
| 16 | Add swatch styles with three flat bands, border, and no gradient | `public/styles.css` |
| 17 | Replace the hardcoded colors in 5.4 with tokens and `color-mix` | `public/styles.css` |
| 18 | Make `.btn-primary` use a `--cyan-ink` focus ring; add the forced-colors fallback | `public/styles.css` |
| 19 | Change the mobile grid to `"brand rooms conn" "pills pills theme"` and keep row 2 at 32 px with a 44 px trigger hit area | `public/styles.css` |
| 20 | Disable swatch and dialog transitions under reduced motion; keep loading as text | `public/styles.css` |

Theme packs and `/features` are outside this checklist. Packs carry the token sets in 1.1 and the scene values in 1.2 and 1.3 under `src/themes/`. `/features` stays Night-only and loads no theme code.

---

## 9. QA checks

- 1440x900, 390x844, and 320x700: trigger visible, no horizontal overflow, pills and trigger do not overlap, dialog fits and scrolls at 320.
- Network log: boot requests one pack; switching requests only the new pack; switching back requests nothing.
- Paper: page, canvas, tags, cards, inspector, rename dialog, and status text all light; no dark panel remains.
- Paper to Night: Paper's status overrides are gone and Night status colors return.
- Loading: options show `Loading`, stay focusable, and ignore a second activation.
- Failure: block the pack request and confirm the previous theme, its swatch, and its name remain, with one alert.
- Storage failure: deny localStorage writes and confirm the theme still applies with the reset-on-reload toast.
- Focus: open, Tab, activate, Escape, success, and failure all return or keep focus as specified.
- Screen reader: trigger name, pressed state, `Current`, one loading sentence, one success sentence, one failure sentence.
- Reduced motion: no dialog transition, no swatch transition, no spinner.
- Contrast: spot-check the tokens and tag table in every theme, including status text on its tint.
- Budget: `npm run check:assets` stays under 150,000 raw and 47,000 gzip.
