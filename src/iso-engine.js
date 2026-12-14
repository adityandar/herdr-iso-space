/* Herdr isometric office engine. Global API: window.IsoSpace = { create(canvas, options) }. */
"use strict";
(function() {
    "use strict";
    var TW = 56,
        TH = 28,
        HW = 28,
        HH = 14;
    var BASE = 18;
    var TAU = Math.PI * 2;
    var BG = "#070a10";
    var MONO_10 = "10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    var SANS_12 = "600 12px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
    var SANS_11 = "700 11px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
    var SANS_TASK = "600 11px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
    var SANS_NAME = "700 11px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
    var SANS_NAME_CLOSE = "700 11.5px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
    var SANS_TASK_CLOSE = "600 12px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
    var MONO_9 = "9px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    var MONO_11 = "600 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
    var STATUS_BASE = {
        working: "#5eead4",
        blocked: "#fbbf24",
        idle: "#94a3b8",
        done: "#4ade80",
        error: "#fb7185"
    };
    var GLYPH = {
        blocked: "!",
        done: "\u2713",
        error: "\xD7"
    };
    var BODY = ["#3f6d9e", "#566d92", "#2f7f7a", "#6f5b8a", "#4a7a92", "#3d7f99", "#7a5f8e", "#5b6aa8"];
    var SKIN = ["#e8c39e", "#d9a97f", "#b9835d", "#8d5f42", "#f0d4b4", "#a9714f"];
    var ROOM_ACCENT = ["#5c8fb0", "#6b82a8", "#4f8f88", "#8a7fae", "#8a7385", "#5f8f74"];
    var GLYPHS = ["{}", "</>", "\xB7", "01"];
    var STATUS_LABEL = {
        working: "Working",
        blocked: "Needs input",
        idle: "Idle",
        done: "Done",
        error: "Error"
    };
    var ARCH_LABEL = {
        office: "office",
        lab: "lab",
        studio: "studio",
        library: "library",
        "war-room": "war room"
    };
    // Every room is the same 10 x 9 tile pod. These layouts decide what fills
    // it: six desks, lab benches, drafting tables, shelves, or one war table.
    var LAYOUTS = {
        office: {
            archetype: "office",
            desks: [
                [3.4, 2.9, 0],
                [5.8, 2.9, 1],
                [3.4, 4.9, 1],
                [5.8, 4.9, 0]
            ],
            seats: [
                [2.78, 2.28, 0],
                [5.18, 2.28, 0],
                [2.78, 4.28, 0],
                [5.18, 4.28, 0],
                [7.35, 5.55, 0],
                [8.65, 5.55, 0]
            ],
            stands: [
                [1.7, 7.55],
                [2.35, 8.0],
                [1.15, 5.5],
                [7.35, 6.65],
                [8.65, 6.65],
                [9.45, 6.55],
                [6.75, 1.55],
                [9.3, 4.4],
                [1.35, 3.3],
                [9.45, 7.9]
            ],
            rack: [9.8, 1.4, .85, .7, 24],
            block: [5.8, 1.55],
            rug: [8.0, 6.2, 2.2, 1.5],
            deskRug: [4.6, 3.9, 4.8, 3.0],
            plants: [
                [.8, 4.0],
                [10.2, 7.4]
            ],
            floor: ["#16202b", "#131c26", "#0b1119"],
            wall: "#1b2634",
            rugColor: "#223246",
            accent: "#5c8fb0"
        },
        lab: {
            archetype: "lab",
            desks: [
                [2.4, 2.8, 0],
                [4.4, 2.8, 1],
                [6.4, 2.8, 1],
                [8.4, 2.8, 0]
            ],
            seats: [
                [1.9, 2.3, 0],
                [3.9, 2.3, 0],
                [5.9, 2.3, 0],
                [7.9, 2.3, 0],
                [7.55, 6.2, 0],
                [8.45, 6.2, 0]
            ],
            stands: [
                [1.8, 7.35],
                [1.25, 6.55],
                [9.4, 7.0],
                [7.55, 7.0],
                [8.45, 7.0],
                [5.0, 1.35],
                [9.2, 4.4],
                [1.3, 4.6],
                [9.45, 7.9],
                [2.2, 5.6]
            ],
            rack: [9.8, 1.1, .85, .7, 24],
            block: [5.4, 1.55],
            rug: [4.8, 4.2, 6.6, 2.4],
            deskRug: null,
            plants: [
                [.8, 4.4],
                [10.2, 7.4]
            ],
            floor: ["#121d24", "#0f191f", "#0a1117"],
            wall: "#18252d",
            rugColor: "#1b2a33",
            accent: "#6b8fa3"
        },
        studio: {
            archetype: "studio",
            desks: [
                [2.5, 2.8, 0],
                [4.7, 2.8, 1],
                [2.5, 4.9, 0]
            ],
            seats: [
                [1.88, 2.3, 0],
                [4.08, 2.3, 0],
                [1.88, 4.4, 0],
                [6.65, 4.55, 0],
                [7.75, 4.55, 0]
            ],
            stands: [
                [1.7, 7.35],
                [2.3, 7.85],
                [1.15, 5.9],
                [6.4, 7.15],
                [7.4, 7.75],
                [9.9, 7.0],
                [5.4, 1.5],
                [9.4, 4.8],
                [1.3, 3.3],
                [9.4, 7.9]
            ],
            rack: null,
            block: [5.1, 1.6],
            rug: [7.2, 5.0, 3.4, 2.4],
            deskRug: null,
            plants: [
                [.8, 5.8],
                [10.1, 7.6]
            ],
            floor: ["#1a1b22", "#15161c", "#0d0e13"],
            wall: "#22232b",
            rugColor: "#2b2530",
            accent: "#9a7a63"
        },
        library: {
            archetype: "library",
            desks: [
                [3.4, 3.3, 0],
                [4.8, 3.3, 0],
                [3.4, 6.1, 0],
                [6.4, 6.1, 1]
            ],
            stands: [
                [1.6, 7.4],
                [2.3, 7.85],
                [1.15, 6.5],
                [8.9, 6.7],
                [9.4, 7.5],
                [8.8, 1.6],
                [5.8, 1.5],
                [1.3, 3.4],
                [9.4, 8.0],
                [2.3, 5.2]
            ],
            rack: null,
            block: [5.4, 1.6],
            rug: [7.6, 7.4, 2.3, 1.5],
            deskRug: [4.9, 4.7, 5.8, 4.4],
            plants: [
                [.8, 5.0],
                [10.1, 4.3]
            ],
            floor: ["#191711", "#13120d", "#0c0b08"],
            wall: "#211d17",
            rugColor: "#2c2620",
            accent: "#a08b5f"
        },
        "war-room": {
            archetype: "war-room",
            desks: [],
            seats: [
                [3.0, 5.0, 0],
                [3.9, 3.7, 0],
                [5.2, 3.7, 0],
                [6.5, 3.7, 0],
                [7.4, 5.0, 0],
                [3.9, 6.3, 1],
                [5.2, 6.3, 1],
                [6.5, 6.3, 1]
            ],
            stands: [
                [1.3, 7.35],
                [2.2, 7.85],
                [1.15, 5.9],
                [8.55, 6.9],
                [9.2, 7.7],
                [8.8, 1.6],
                [5.3, 1.55],
                [1.3, 3.2],
                [9.5, 3.4],
                [7.4, 7.6]
            ],
            rack: [9.5, 1.5, .8, .6, 22],
            block: [5.2, 7.55],
            table: [5.2, 5.0, 3.4, 1.6],
            rug: [5.2, 5.0, 4.6, 2.6],
            deskRug: null,
            plants: [
                [.8, 4.4],
                [10.1, 7.9]
            ],
            floor: ["#151b24", "#11161e", "#0b0f15"],
            wall: "#1c2531",
            rugColor: "#2f2429",
            accent: "#8a5a52"
        }
    };
    // Rooms grow with the crew. A nook is a warm two-seat corner, the floor is
    // the original pod, and a wing adds an open edge for larger workspaces and
    // teams. Footprints stay on the same tile grid, so the props keep their size.
    var SIZE_BASE = {
        minX: .75,
        maxX: 10.25,
        minY: .75,
        maxY: 8.25,
        margin: .75
    };
    var SIZES = {
        nook: {
            key: "nook",
            label: "nook",
            w: 8.8,
            d: 7.6,
            seats: 4,
            wallH: 28,
            accent: ["#c49b6d", .14],
            floor: ["#3a2c1f", .10],
            wall: ["#4a3a2a", .10]
        },
        floor: {
            key: "floor",
            label: "floor",
            w: 11,
            d: 9,
            seats: 6,
            wallH: 32,
            accent: null,
            floor: null,
            wall: null
        },
        wing: {
            key: "wing",
            label: "wing",
            w: 14,
            d: 11,
            seats: 12,
            wallH: 38,
            accent: ["#7ba6bd", .12],
            floor: ["#1f2f3c", .12],
            wall: ["#223240", .10]
        }
    };
    // Extra seats and props that only exist on the open wing edge.
    var WING_EXTRA = {
        office: {
            desks: [
                [9.8, 2.6, 1],
                [9.8, 4.2, 1]
            ],
            seats: [
                [9.18, 1.98, 0],
                [9.18, 3.58, 0]
            ],
            stands: [
                [8.9, 7.5],
                [9.9, 7.9],
                [7.9, 8.0]
            ],
            plants: [
                [10.05, 6.9]
            ]
        },
        lab: {
            desks: [
                [9.8, 2.6, 1],
                [9.8, 4.2, 1]
            ],
            seats: [
                [9.18, 1.98, 0],
                [9.18, 3.58, 0]
            ],
            stands: [
                [8.9, 7.5],
                [9.9, 7.9],
                [7.9, 8.0]
            ],
            plants: [
                [10.05, 6.9]
            ]
        },
        studio: {
            desks: [
                [9.8, 2.2, 0],
                [9.8, 6.6, 0]
            ],
            seats: [
                [9.18, 1.58, 0],
                [9.18, 5.98, 0]
            ],
            stands: [
                [8.9, 7.5],
                [9.9, 7.9],
                [7.9, 8.0]
            ],
            plants: [
                [10.05, 6.9]
            ]
        },
        library: {
            desks: [
                [9.8, 2.2, 0],
                [9.8, 4.0, 0],
                [9.8, 6.8, 0]
            ],
            seats: [
                [9.18, 1.58, 0],
                [9.18, 3.38, 0],
                [9.18, 6.18, 0]
            ],
            stands: [
                [8.9, 7.5],
                [9.9, 7.9],
                [7.9, 8.0]
            ],
            plants: [
                [10.05, 6.9]
            ]
        },
        "war-room": {
            seats: [
                [2.6, 3.7, 0],
                [7.8, 3.7, 0],
                [2.6, 6.3, 1],
                [7.8, 6.3, 1]
            ],
            stands: [
                [8.9, 7.5],
                [9.9, 7.9],
                [7.9, 8.0]
            ],
            plants: [
                [10.05, 6.9]
            ]
        }
    };
    var ENTRANCE = [9.6, 8.2];
    // Night Shift scene tokens. Theme packs merge over these, so the first frame
    // is already styled before a pack loads. Rooms and tiers default to the
    // authored LAYOUTS and SIZES values, which are also Night Shift.
    var NIGHT_SCENE = {
        background: "#070a10",
        pattern: "seam",
        alpha: {
            pattern: .26,
            seam: .55,
            cap: .14,
            edge: .14,
            shadow: .58
        },
        surfaces: {
            podSide: "#0a121d",
            podEdge: "#04080e",
            floorSeam: "#05080f",
            tagBg: "#080d14",
            tagText: "#ece6da",
            tagName: "#b8b1a4",
            tagMute: "#7f93a8",
            tagBorder: "#272e38",
            cardBg: "#080d15",
            cardEdge: "#1e252f",
            cardName: "#e2eaf4",
            cardMute: "#7f93a8",
            signBg: "#0b111a",
            signText: "#e2eaf4",
            signEdge: "#0b111a",
            paper: "#ece6da",
            woodTop: "#2b231d",
            woodSide: "#1b1612",
            woodDark: "#16110d",
            oakTop: "#5e4735",
            oakSide: "#3a2b22",
            oakDark: "#2e211a",
            metalTop: "#3c4e60",
            metalSide: "#2a3947",
            metalDark: "#1a2531",
            shelfTop: "#222c38",
            shelfSide: "#151d27",
            shelfDark: "#111821",
            plant: "#3d6856",
            plantDark: "#345a4b",
            screen: "#071019",
            corridorFill: "#223447",
            corridorEdge: "#05080d",
            selection: "#7dd3fc",
            vignetteStrong: "#000000",
            vignetteMid: "#000000",
            whiteboard: "#b7c3ce",
            whiteboardInk: "#162432",
            wallCap: "#38414b",
            wallBase: "#0b1119",
            wallSeam: "#04080e",
            wallLine: "#7ea4cd",
            panel: "#182434",
            panelAlt: "#1b2738",
            panelStudio: "#1b2430",
            wallArt: "#131f2e",
            clockFace: "#0d141c",
            matFill: "#0c1420",
            rugHalo: "#ece6da",
            edgeHighlight: "#ece6da",
            label: "#c8d2dd",
            lamp: "#d8c8a8",
            lampPool: "#ece6da",
            canvas: "#d6cdbd",
            cardTask: "#b8b1a4"
        },
        rooms: null,
        tiers: null
    };
    var PATTERNS = {
        seam: 1,
        grid: 1,
        planks: 1,
        stone: 1
    };
    var THEMES = Object.create(null);

    function clamp(v, a, b) {
        return v < a ? a : v > b ? b : v
    }

    function lerp(a, b, t) {
        return a + (b - a) * t
    }

    function easeInOut(t) {
        return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
    }

    function hashStr(s) {
        var h = 2166136261;
        for (var i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 16777619)
        }
        return h >>> 0
    }

    function shade(hex, f) {
        var n = parseInt(hex.slice(1), 16);
        var r = n >> 16 & 255,
            g = n >> 8 & 255,
            b = n & 255;
        if (f < 0) {
            r = Math.round(r * (1 + f));
            g = Math.round(g * (1 + f));
            b = Math.round(b * (1 + f))
        } else {
            r = Math.round(r + (255 - r) * f);
            g = Math.round(g + (255 - g) * f);
            b = Math.round(b + (255 - b) * f)
        }
        return "rgb(" + r + "," + g + "," + b + ")"
    }

    function hexA(hex, a) {
        var n = parseInt(hex.slice(1), 16);
        return "rgba(" + (n >> 16 & 255) + "," + (n >> 8 & 255) + "," + (n & 255) + "," + a + ")"
    }

    function mixHex(a, b, t) {
        var na = parseInt(a.slice(1), 16);
        var nb = parseInt(b.slice(1), 16);
        var r = Math.round((na >> 16 & 255) + ((nb >> 16 & 255) - (na >> 16 & 255)) * t);
        var g = Math.round((na >> 8 & 255) + ((nb >> 8 & 255) - (na >> 8 & 255)) * t);
        var bl = Math.round((na & 255) + ((nb & 255) - (na & 255)) * t);
        function h(v) { return ("0" + v.toString(16)).slice(-2) }
        return "#" + h(r) + h(g) + h(bl)
    }

    function truncate(s, n) {
        if (s.length <= n) return s;
        return s.slice(0, n - 1) + "\u2026"
    }

    function fitText(g, text, maxW) {
        var value = String(text || "");
        if (g.measureText(value).width <= maxW) return value;
        while (value.length > 1 && g.measureText(value + "\u2026").width > maxW) {
            value = value.slice(0, -1)
        }
        return value + "\u2026"
    }

    function fitMiddle(g, text, maxW) {
        var value = String(text || "");
        if (g.measureText(value).width <= maxW) return value;
        var parts = value.split(" / ");
        if (parts.length === 2) {
            var left = parts[0];
            var right = parts[1];
            while (left.length > 3 && g.measureText(left + "\u2026 / " + right).width > maxW) {
                left = left.slice(0, -1)
            }
            var out = left + "\u2026 / " + right;
            if (g.measureText(out).width <= maxW) return out;
            while (right.length > 3 && g.measureText(left + "\u2026 / " + right + "\u2026").width > maxW) {
                right = right.slice(0, -1)
            }
            return left + "\u2026 / " + right + "\u2026"
        }
        var chars = Array.from(value);
        while (chars.length > 1 && g.measureText(chars.join("") + "\u2026").width > maxW) {
            chars.splice(Math.max(1, Math.floor(chars.length / 2)), 1)
        }
        return chars.join("") + "\u2026"
    }

    function nowMs() {
        return typeof performance !== "undefined" && performance.now ? performance.now() : Date.now()
    }

    function lx(tx, ty) {
        return (tx - ty) * HW - 28
    }

    function ly(tx, ty) {
        return (tx + ty) * HH - 140
    }

    function rr(g, x, y, w, h, r) {
        r = Math.min(r, w / 2, h / 2);
        g.beginPath();
        g.moveTo(x + r, y);
        g.arcTo(x + w, y, x + w, y + h, r);
        g.arcTo(x + w, y + h, x, y + h, r);
        g.arcTo(x, y + h, x, y, r);
        g.arcTo(x, y, x + w, y, r);
        g.closePath()
    }

    function inPoly(px, py, pts) {
        var inside = false;
        for (var i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
            var xi = pts[i],
                yi = pts[i + 1];
            var xj = pts[j],
                yj = pts[j + 1];
            if (yi > py !== yj > py && px < (xj - xi) * (py - yi) / (yj - yi) + xi) {
                inside = !inside
            }
        }
        return inside
    }

    function normStatus(s) {
        return s === "working" || s === "blocked" || s === "idle" || s === "done" || s === "error" ? s : "idle"
    }

    function copyInto(target, extra) {
        if (extra && typeof extra === "object") {
            for (var k in extra) {
                if (Object.prototype.hasOwnProperty.call(extra, k)) target[k] = extra[k]
            }
        }
        return target
    }

    function buildScene(patch) {
        patch = patch && typeof patch === "object" ? patch : {};
        return {
            background: typeof patch.background === "string" ? patch.background : NIGHT_SCENE.background,
            pattern: PATTERNS[patch.pattern] ? patch.pattern : "seam",
            surfaces: copyInto(copyInto({}, NIGHT_SCENE.surfaces), patch.surfaces),
            alpha: copyInto(copyInto({}, NIGHT_SCENE.alpha), patch.alpha),
            rooms: patch.rooms && typeof patch.rooms === "object" ? patch.rooms : null,
            tiers: patch.tiers && typeof patch.tiers === "object" ? patch.tiers : null,
            status: copyInto(copyInto({}, STATUS_BASE), patch.status)
        }
    }

    function registerTheme(key, theme) {
        if (typeof key !== "string" || !/^[a-z0-9-]{2,24}$/.test(key)) return false;
        if (!theme || typeof theme !== "object" || theme.key !== key) return false;
        if (typeof theme.label !== "string" || !theme.label) return false;
        if (typeof theme.description !== "string") return false;
        if (typeof theme.colorScheme !== "string") return false;
        if (theme.colorScheme !== "dark" && theme.colorScheme !== "light") return false;
        if (!Array.isArray(theme.preview) || theme.preview.length !== 3) return false;
        if (!theme.css || typeof theme.css !== "object") return false;
        if (!theme.scene || typeof theme.scene !== "object") return false;
        THEMES[key] = theme;
        return true
    }

    function getTheme(key) {
        return typeof key === "string" && THEMES[key] ? THEMES[key] : null
    }

    function noopEngine() {
        return {
            setState: function() {},
            setSelectedAgent: function() {},
            fitAll: function() {},
            focusAgent: function() {},
            focusWorkspace: function() {},
            setReducedMotion: function() {},
            setTheme: function() {},
            destroy: function() {}
        }
    }

    function create(canvas, options) {
        if (!canvas || typeof canvas.getContext !== "function") return noopEngine();
        var ctx = canvas.getContext("2d");
        if (!ctx) return noopEngine();
        ctx.imageSmoothingEnabled = false;
        options = options || {};
        var scene = buildScene(options.theme);
        var S = scene.surfaces;
        var A = scene.alpha;
        var STATUS = scene.status;
        var onSelect = typeof options.onSelect === "function" ? options.onSelect : null;
        var onHover = typeof options.onHover === "function" ? options.onHover : null;
        var reduced = !!options.reducedMotion;
        var W = 0,
            H = 0,
            DPR = 1;
        var view = {
            x: 0,
            y: 0,
            z: 1
        };
        var target = {
            x: 0,
            y: 0,
            z: 1
        };
        var userMoved = false;
        var hasFit = false;
        var fitPending = false;
        var selectedId = null;
        var rooms = [];
        var lastRoomCount = 0;
        var roomById = Object.create(null);
        var agentById = Object.create(null);
        var hoverKey = "";
        var destroyed = false;
        var lastFrame = 0;
        var lastTime = 0;
        var rafId = 0;
        var prevTabIndex = canvas.getAttribute("tabindex");
        var prevTouch = canvas.style.touchAction;
        var prevDisplay = canvas.style.display;
        var prevCursor = canvas.style.cursor;
        var prevBackground = canvas.style.background;
        var prevMask = canvas.style.maskImage;
        var prevWebkitMask = canvas.style.webkitMaskImage;
        var pointers = new Map;
        var panStart = null;
        var pinch = null;
        var downInfo = null;
        canvas.style.touchAction = "none";
        canvas.style.background = scene.background;
        var mask = "radial-gradient(ellipse 92% 92% at 50% 47%, #000 42%, rgba(0,0,0,0.55) 78%, rgba(0,0,0,0) 100%)";
        canvas.style.webkitMaskImage = mask;
        canvas.style.maskImage = mask;
        if (!canvas.style.display) canvas.style.display = "block";
        canvas.tabIndex = 0;
        var bounds = {
            x: 0,
            y: 0,
            w: 0,
            h: 0
        };

        function roomSpan(room) {
            var plan = room.plan || buildPlan(room.archetype, room.tier || "floor");
            return {
                w: (plan.w + plan.d) * HW,
                h: (plan.w + plan.d) * HH
            }
        }

        function layoutRooms() {
            var byId = Object.create(null);
            var teamsBySpace = Object.create(null);
            var i, room;
            for (i = 0; i < rooms.length; i++) {
                room = rooms[i];
                byId[room.id] = room;
                if (room.kind === "team") {
                    var list = teamsBySpace[room.spaceId];
                    if (!list) {
                        list = [];
                        teamsBySpace[room.spaceId] = list
                    }
                    list.push(room)
                }
            }
            var narrow = W < 600;
            var teamGap = narrow ? 104 : 90,
                stackGap = 64;
            var clusters = [];
            var seen = Object.create(null);
            for (i = 0; i < rooms.length; i++) {
                room = rooms[i];
                if (seen[room.id]) continue;
                var base = room.kind === "team" ? byId[room.spaceId] : room;
                if (base && base.kind === "team") base = null;
                if (base) {
                    if (seen[base.id]) {
                        seen[room.id] = true;
                        continue
                    }
                    var teams = teamsBySpace[base.spaceId] || [];
                    var visibleTeams = [];
                    for (var t = 0; t < teams.length; t++) {
                        if (teams[t] !== base) visibleTeams.push(teams[t])
                    }
                    var baseSpan = roomSpan(base);
                    var teamW = 0,
                        teamH = 0,
                        spans = [];
                    for (var v = 0; v < visibleTeams.length; v++) {
                        var span = roomSpan(visibleTeams[v]);
                        spans.push(span);
                        teamW = Math.max(teamW, span.w);
                        teamH += span.h;
                        if (v > 0) teamH += stackGap
                    }
                    clusters.push({
                        base,
                        teams: visibleTeams,
                        spans,
                        vertical: narrow,
                        baseW: baseSpan.w,
                        baseH: baseSpan.h,
                        teamW,
                        teamH,
                        gap: teamGap,
                        width: narrow ? Math.max(baseSpan.w, teamW) : baseSpan.w + (visibleTeams.length > 0 ? teamGap + teamW : 0),
                        height: narrow ? baseSpan.h + (visibleTeams.length > 0 ? teamGap + teamH : 0) : Math.max(baseSpan.h, teamH)
                    });
                    seen[base.id] = true;
                    for (var v2 = 0; v2 < visibleTeams.length; v2++) seen[visibleTeams[v2].id] = true
                } else {
                    var alone = roomSpan(room);
                    clusters.push({
                        base: room,
                        teams: [],
                        spans: [],
                        vertical: narrow,
                        baseW: alone.w,
                        baseH: alone.h,
                        teamW: 0,
                        teamH: 0,
                        width: alone.w,
                        height: alone.h
                    });
                    seen[room.id] = true
                }
            }

            var maxRowWidth = W >= 900 ? 1320 : 640;
            var gapX = 90,
                gapY = 120;
            var rows = [];
            var current = null;
            for (var c = 0; c < clusters.length; c++) {
                var cluster = clusters[c];
                var needed = (current ? current.width + gapX : 0) + cluster.width;
                if (current && needed > maxRowWidth) {
                    rows.push(current);
                    current = null
                }
                if (!current) current = { clusters: [], width: 0, height: 0 };
                current.width += (current.clusters.length > 0 ? gapX : 0) + cluster.width;
                if (cluster.height > current.height) current.height = cluster.height;
                current.clusters.push(cluster)
            }
            if (current) rows.push(current);

            var totalHeight = 0;
            for (var r = 0; r < rows.length; r++) {
                totalHeight += rows[r].height;
                if (r > 0) totalHeight += gapY
            }
            var y = -totalHeight / 2;
            for (var r2 = 0; r2 < rows.length; r2++) {
                var row = rows[r2];
                var x = -row.width / 2;
                var rowCenter = y + row.height / 2;
                for (var k = 0; k < row.clusters.length; k++) {
                    var item = row.clusters[k];
                    var baseRoom = item.base;
                    if (item.vertical) {
                        var top = rowCenter - item.height / 2;
                        baseRoom.ox = x + item.width / 2;
                        baseRoom.oy = top + item.baseH / 2;
                        var ty = top + item.baseH + (item.teams.length > 0 ? teamGap : 0);
                        for (var n = 0; n < item.teams.length; n++) {
                            var vteam = item.teams[n];
                            var vspan = item.spans[n];
                            vteam.ox = baseRoom.ox;
                            vteam.oy = ty + vspan.h / 2;
                            ty += vspan.h + stackGap
                        }
                    } else {
                        baseRoom.ox = x + item.baseW / 2;
                        baseRoom.oy = rowCenter;
                        if (item.teams.length > 0) {
                            var tx = x + item.baseW + item.gap;
                            var ty2 = rowCenter - item.teamH / 2;
                            for (var n2 = 0; n2 < item.teams.length; n2++) {
                                var team = item.teams[n2];
                                var tspan = item.spans[n2];
                                team.ox = tx + tspan.w / 2;
                                team.oy = ty2 + tspan.h / 2;
                                ty2 += tspan.h + stackGap
                            }
                        }
                    }
                    x += item.width + gapX
                }
                y += row.height + gapY
            }
            return W >= 900 ? 2 : 1
        }

        function dropCaches() {
            for (var i = 0; i < rooms.length; i++) {
                rooms[i].cache = null;
                rooms[i].deskCache = null
            }
        }

        function fitAllView(snap) {
            if (W <= 0 || H <= 0) {
                fitPending = true;
                return
            }
            if (!rooms.length) {
                target.x = 0;
                target.y = 0;
                target.z = 1;
                if (snap) {
                    view.x = 0;
                    view.y = 0;
                    view.z = 1
                }
                hasFit = true;
                fitPending = false;
                return
            }
            var minX = Infinity,
                maxX = -Infinity,
                minY = Infinity,
                maxY = -Infinity;
            for (var i = 0; i < rooms.length; i++) {
                var r = rooms[i];
                var b = r.plan ? r.plan.bounds : {
                    minX: -304,
                    maxX: 304,
                    minY: -196,
                    maxY: 186
                };
                if (r.ox + b.minX < minX) minX = r.ox + b.minX;
                if (r.ox + b.maxX > maxX) maxX = r.ox + b.maxX;
                if (r.oy + b.minY < minY) minY = r.oy + b.minY;
                if (r.oy + b.maxY > maxY) maxY = r.oy + b.maxY
            }
            var padX = W < 900 ? 16 : 48,
                padTop = W < 900 ? 84 : 64,
                padBottom = W < 900 ? 124 : 96;
            var z = Math.min(1.05, (W - padX * 2) / (maxX - minX), (H - padTop - padBottom) / (maxY - minY));
            z = clamp(z, .15, 2.2);
            target.x = (minX + maxX) / 2;
            target.y = (minY + maxY) / 2 + (padBottom - padTop) / (2 * z);
            target.z = z;
            hasFit = true;
            fitPending = false;
            userMoved = false;
            if (snap) {
                view.x = target.x;
                view.y = target.y;
                view.z = target.z
            }
        }

        function zoomAt(sx, sy, factor) {
            var nz = clamp(target.z * factor, .15, 2.2);
            if (Math.abs(nz - target.z) < 1e-4) return;
            var wx = (sx - W / 2) / target.z + target.x;
            var wy = (sy - H / 2) / target.z + target.y;
            target.z = nz;
            target.x = wx - (sx - W / 2) / nz;
            target.y = wy - (sy - H / 2) / nz;
            userMoved = true
        }

        function resize() {
            if (destroyed) return;
            var rect;
            try {
                rect = canvas.getBoundingClientRect()
            } catch (e) {
                rect = null
            }
            var cw = rect ? rect.width : 0;
            var ch = rect ? rect.height : 0;
            if (!cw || !ch) {
                W = 0;
                H = 0;
                return
            }
            W = Math.round(cw);
            H = Math.round(ch);
            DPR = Math.min(2, typeof window !== "undefined" && window.devicePixelRatio || 1);
            var bw = Math.round(W * DPR),
                bh = Math.round(H * DPR);
            if (canvas.width !== bw || canvas.height !== bh) {
                canvas.width = bw;
                canvas.height = bh
            }
            layoutRooms();
            dropCaches();
            if (rooms.length) {
                if (!hasFit || fitPending || !userMoved) fitAllView(true)
            }
        }

        function roomLayout(archetype) {
            var base = LAYOUTS[archetype] || LAYOUTS.office;
            var over = scene.rooms && scene.rooms[archetype];
            if (!over) return base;
            var merged = copyInto(copyInto({}, base), over);
            if (typeof over.rug === "string" && typeof over.rugColor !== "string") {
                merged.rugColor = over.rug
            }
            return merged
        }

        function tierForCount(count) {
            if (count <= 2) return "nook";
            if (count <= 6) return "floor";
            return "wing"
        }

        function tierForRoom(room) {
            var count = room.agents ? room.agents.length : 0;
            if (room.kind === "team") {
                count = Math.max(count, 1 + (room.subagentCount || 0))
            }
            return tierForCount(count)
        }

        function buildPlan(archetype, tierKey) {
            var base = roomLayout(archetype);
            var tier = SIZES[tierKey] || SIZES.floor;
            var tint = scene.tiers && scene.tiers[tierKey] || tier;
            var sx = (tier.w - SIZE_BASE.margin * 2) / (SIZE_BASE.maxX - SIZE_BASE.minX);
            var sy = (tier.d - SIZE_BASE.margin * 2) / (SIZE_BASE.maxY - SIZE_BASE.minY);

            function mx(v) {
                return SIZE_BASE.margin + (v - SIZE_BASE.minX) * sx
            }

            function my(v) {
                return SIZE_BASE.margin + (v - SIZE_BASE.minY) * sy
            }

            function pt(p) {
                return [mx(p[0]), my(p[1]), p.length > 2 ? p[2] : 0]
            }

            function zone(r) {
                return r ? [mx(r[0]), my(r[1]), r[2] * sx, r[3] * sy] : null
            }

            var extra = tierKey === "wing" ? WING_EXTRA[archetype] : null;
            var desks = base.desks.map(pt);
            var seats = base.seats ? base.seats.map(pt) : desks.map(function(d) {
                return [d[0] - .68, d[1] - .68, 0]
            });
            var stands = base.stands.map(pt);
            var plants = base.plants.map(pt);
            if (extra) {
                if (extra.desks) desks = desks.concat(extra.desks.map(pt));
                if (extra.seats) seats = seats.concat(extra.seats.map(pt));
                if (extra.stands) stands = stands.concat(extra.stands.map(pt));
                if (extra.plants) plants = plants.concat(extra.plants.map(pt))
            }
            if (archetype !== "war-room") seats = seats.slice(0, tier.seats);
            var floor = base.floor.slice();
            var wall = base.wall;
            var accent = base.accent;
            if (tint.floor) {
                floor[0] = mixHex(floor[0], tint.floor[0], tint.floor[1]);
                floor[1] = mixHex(floor[1], tint.floor[0], tint.floor[1]);
                floor[2] = mixHex(floor[2], tint.floor[0], tint.floor[1] * .6)
            }
            if (tint.accent) accent = mixHex(accent, tint.accent[0], tint.accent[1]);
            if (tint.wall) wall = mixHex(wall, tint.wall[0], tint.wall[1]);
            var rugColor = base.rugColor ?
                tint.accent ? mixHex(base.rugColor, tint.accent[0], tint.accent[1] * .45) : base.rugColor :
                null;
            var T = [lx(0, 0), ly(0, 0)];
            var R = [lx(tier.w, 0), ly(tier.w, 0)];
            var B = [lx(tier.w, tier.d), ly(tier.w, tier.d)];
            var L = [lx(0, tier.d), ly(0, tier.d)];
            var decor = [];
            if (tierKey === "nook") {
                decor.push({
                    kind: "lamp",
                    x: mx(8.6),
                    y: my(2.2)
                })
            } else if (tierKey === "wing") {
                decor.push({
                    kind: "lamp",
                    x: mx(1.0),
                    y: my(2.0)
                });
                decor.push({
                    kind: "armchair",
                    x: mx(9.8),
                    y: my(7.6),
                    dir: -1
                })
            }
            return {
                archetype: base.archetype,
                tier: tier.key,
                label: tier.label,
                w: tier.w,
                d: tier.d,
                wallH: tier.wallH,
                sx: sx,
                sy: sy,
                mx: mx,
                my: my,
                desks: desks,
                seats: seats,
                stands: stands,
                plants: plants,
                rack: base.rack ? [mx(base.rack[0]), my(base.rack[1]), base.rack[2], base.rack[3], base.rack[4]] : null,
                block: base.block ? pt(base.block) : null,
                table: base.table ? [mx(base.table[0]), my(base.table[1]), base.table[2] * sx, base.table[3] * sy] : null,
                rug: zone(base.rug),
                deskRug: zone(base.deskRug),
                floor: floor,
                wall: wall,
                accent: accent,
                rugColor: rugColor,
                leadSeat: 4,
                entrance: [tier.w - 1.4, tier.d - .8],
                mat: [tier.w - 1.45, tier.d - .85],
                decor: decor,
                T: T,
                R: R,
                B: B,
                L: L,
                left: L[0],
                right: R[0],
                top: T[1],
                bottom: B[1],
                halfW: Math.max(-L[0], R[0]) + 60,
                halfH: Math.max(-T[1], B[1]) + 90,
                bounds: {
                    minX: L[0] - 30,
                    maxX: R[0] + 30,
                    minY: T[1] - 58,
                    maxY: B[1] + 72
                },
                shadow: (tier.w + tier.d) * HW * .59,
                cache: {
                    x: L[0] - 32,
                    y: T[1] - 66,
                    w: R[0] - L[0] + 64,
                    h: B[1] - T[1] + 150
                }
            }
        }

        function ensurePlan(room) {
            var tier = tierForRoom(room);
            if (!room.plan || room.plan.tier !== tier || room.plan.archetype !== room.archetype) {
                room.plan = buildPlan(room.archetype, tier);
                room.tier = tier;
                room.accent = room.plan.accent;
                room.rugColor = room.plan.rugColor;
                room.cache = null;
                room.deskCache = null
            }
            return room.plan
        }

        function setTheme(next) {
            if (destroyed) return;
            scene = buildScene(next);
            S = scene.surfaces;
            A = scene.alpha;
            STATUS = scene.status;
            canvas.style.background = scene.background;
            for (var i = 0; i < rooms.length; i++) {
                rooms[i].plan = null;
                ensurePlan(rooms[i])
            }
        }

        function makeRoom(id, name, archetype, kind, spaceId, spaceName) {
            var h = hashStr(id);
            var plan = buildPlan(archetype, "nook");
            return {
                id,
                name: name || id,
                archetype: plan.archetype,
                kind: kind === "team" ? "team" : "workspace",
                spaceId: spaceId || id,
                spaceName: spaceName || name || id,
                parentAgentId: null,
                subagentCount: 0,
                leadName: "",
                tier: plan.tier,
                plan: plan,
                accent: plan.accent,
                rugColor: plan.rugColor,
                ox: 0,
                oy: 0,
                agents: [],
                leavers: [],
                render: [],
                cache: null,
                deskCache: null,
                label: null,
                labelRect: null,
                working: false,
                blocked: false
            }
        }

        function updateLabel(room) {
            var name = truncate(room.name || room.id, 28);
            var n = room.agents.length;
            var place = ARCH_LABEL[room.archetype] || "room";
            var size = room.plan ? room.plan.label : "floor";
            var count;
            var levels = 1;
            for (var i = 0; i < room.agents.length; i++) {
                levels = Math.max(levels, (room.agents[i].depth || 0) + 1)
            }
            if (room.kind === "team") {
                count = size + " \xB7 1 parent \xB7 " + room.subagentCount + (room.subagentCount === 1 ? " subagent" : " subagents");
                if (levels > 1) count += " \xB7 " + levels + " levels"
            } else {
                count = place + " \xB7 " + size + " \xB7 " + n + (n === 1 ? " agent" : " agents")
            }
            var best = null;
            var bestRank = 99;
            var rank = {
                blocked: 0,
                error: 1,
                working: 2
            };
            var others = 0;
            for (var j = 0; j < room.agents.length; j++) {
                var a = room.agents[j];
                var task = floorTask(a);
                var r = rank[a.status];
                if (task && r !== undefined && r < bestRank) {
                    best = a;
                    bestRank = r
                }
            }
            for (var k2 = 0; k2 < room.agents.length; k2++) {
                var a2 = room.agents[k2];
                if (a2 !== best && rank[a2.status] !== undefined && floorTask(a2)) others += 1
            }
            var taskText = best ? floorTask(best) : "";
            if (taskText.length > 24) taskText = truncate(taskText, 24);
            var suffix = others > 0 ? "+" + others : "";
            ctx.save();
            ctx.font = SANS_12;
            var nw = ctx.measureText(name).width;
            ctx.font = MONO_10;
            var cw = ctx.measureText(count).width;
            ctx.font = "600 12px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
            var tw = taskText ? ctx.measureText(taskText).width + 10 : 0;
            ctx.restore();
            var w = Math.round(clamp(Math.max(nw, cw, tw) + 34, 118, 232));
            room.label = {
                name,
                count,
                w,
                task: taskText,
                suffix,
                status: best ? best.status : "",
                team: room.kind === "team"
            }
        }

        function makeAgent(data, room, t) {
            var id = String(data.id);
            var h = hashStr(id + "|" + (data.name || ""));
            var rec = {
                id,
                name: typeof data.name === "string" ? data.name : id,
                originalName: typeof data.originalName === "string" ? data.originalName : id,
                role: typeof data.role === "string" ? data.role : "",
                currentTask: typeof data.currentTask === "string" ? data.currentTask : "",
                taskDetail: typeof data.taskDetail === "string" ? data.taskDetail : null,
                taskKind: typeof data.taskKind === "string" ? data.taskKind : null,
                isSubagent: data.isSubagent === true,
                isLead: data.isLead === true,
                parentId: typeof data.parentId === "string" ? data.parentId : null,
                room,
                roomId: room.id,
                status: normStatus(data.status),
                eff: "idle",
                desk: -1,
                stand: -1,
                seatFront: false,
                x: room.plan ? room.plan.entrance[0] : ENTRANCE[0],
                y: room.plan ? room.plan.entrance[1] : ENTRANCE[1],
                pose: "stand",
                targetPose: "stand",
                walk: null,
                body: BODY[h % BODY.length],
                bodyDark: "",
                skin: SKIN[(h >>> 4) % SKIN.length],
                hairColor: "",
                hair: (h >>> 8) % 5,
                phase: (h >>> 2) % 628 / 100,
                blinkPhase: (h >>> 13) % 500 / 100,
                statusAt: t,
                badgeUntil: 0,
                nextParticle: t + 500 + h % 600,
                particles: [],
                leaving: false,
                leaveAt: 0,
                alpha: 1
            };
            rec.bodyDark = shade(rec.body, -.28);
            rec.hairColor = shade(rec.body, -.7);
            if (rec.status === "done" || rec.status === "error") {
                rec.badgeUntil = t + 1e4
            }
            return rec
        }

        function updateAgentData(rec, data, t) {
            var st = normStatus(data.status);
            if (typeof data.name === "string") rec.name = data.name;
            if (typeof data.originalName === "string") rec.originalName = data.originalName;
            if (typeof data.role === "string") rec.role = data.role;
            if (typeof data.currentTask === "string") rec.currentTask = data.currentTask;
            if (typeof data.taskDetail === "string" || data.taskDetail === null) rec.taskDetail = data.taskDetail;
            if (typeof data.taskKind === "string" || data.taskKind === null) rec.taskKind = data.taskKind;
            rec.isSubagent = data.isSubagent === true;
            rec.isLead = data.isLead === true;
            rec.parentId = typeof data.parentId === "string" ? data.parentId : null;
            if (st !== rec.status) {
                rec.status = st;
                rec.statusAt = t;
                if (st === "done" || st === "error") {
                    var lm = typeof data.lastActiveMs === "number" && data.lastActiveMs > 0 ? data.lastActiveMs : t;
                    var since = lm <= t && t - lm < 6e4 ? lm : t;
                    rec.badgeUntil = since + 1e4
                } else {
                    rec.badgeUntil = 0
                }
            }
        }

        function markLeaver(room, rec, t) {
            if (rec.leaving) return;
            rec.leaving = true;
            rec.leaveAt = t;
            rec.alpha = 1;
            rec.particles.length = 0;
            room.leavers.push(rec);
            if (agentById[rec.id] === rec) delete agentById[rec.id];
            if (selectedId === rec.id) selectedId = null
        }

        function setState(list) {
            if (destroyed) return;
            if (!Array.isArray(list)) list = [];
            var t = nowMs();
            var seenRoom = Object.create(null);
            var seenAgent = Object.create(null);
            var desired = [];
            for (var i = 0; i < list.length; i++) {
                var w = list[i];
                if (!w || typeof w !== "object") continue;
                var wid = String(w.id || w.name || "room-" + i);
                if (seenRoom[wid]) continue;
                seenRoom[wid] = 1;
                var name = typeof w.name === "string" && w.name ? w.name : wid;
                var rawAgents = Array.isArray(w.agents) ? w.agents : [];
                var list2 = [];
                for (var j = 0; j < rawAgents.length; j++) {
                    var a = rawAgents[j];
                    if (!a || typeof a !== "object") continue;
                    var aid = String(a.id || "agent-" + j);
                    if (seenAgent[aid]) continue;
                    seenAgent[aid] = 1;
                    list2.push({
                        id: aid,
                        name: typeof a.name === "string" && a.name ? a.name : aid,
                        originalName: typeof a.originalName === "string" ? a.originalName : "",
                        role: typeof a.role === "string" ? a.role : "",
                        status: a.status,
                        lastActiveMs: a.lastActiveMs,
                        currentTask: typeof a.currentTask === "string" ? a.currentTask : "",
                        taskDetail: typeof a.taskDetail === "string" ? a.taskDetail : null,
                        taskKind: typeof a.taskKind === "string" ? a.taskKind : null,
                        parentId: typeof a.parentId === "string" ? a.parentId : null,
                        depth: typeof a.depth === "number" ? a.depth : 0,
                        isSubagent: a.isSubagent === true,
                        isLead: a.isLead === true,
                        subagentCount: typeof a.subagentCount === "number" ? a.subagentCount : 0,
                        sessionId: typeof a.sessionId === "string" ? a.sessionId : null,
                        updatedMs: typeof a.updatedMs === "number" ? a.updatedMs : 0
                    })
                }
                var teamLead = null;
                for (var la = 0; la < list2.length; la++) {
                    if (list2[la].isLead) {
                        teamLead = list2[la];
                        break
                    }
                }
                desired.push({
                    id: wid,
                    name,
                    archetype: typeof w.archetype === "string" ? w.archetype : "office",
                    kind: w.kind === "team" ? "team" : "workspace",
                    spaceId: typeof w.spaceId === "string" ? w.spaceId : wid,
                    spaceName: typeof w.spaceName === "string" ? w.spaceName : name,
                    parentAgentId: typeof w.parentAgentId === "string" ? w.parentAgentId : null,
                    subagentCount: typeof w.subagentCount === "number" ? w.subagentCount : teamLead ? teamLead.subagentCount : 0,
                    leadName: typeof w.leadName === "string" ? w.leadName : teamLead ? teamLead.name : "",
                    agents: list2
                })
            }
            var oldRooms = roomById;
            var nextRoomById = Object.create(null);
            var nextRooms = [];
            var sizeChanged = false;
            for (var k = 0; k < desired.length; k++) {
                var d = desired[k];
                var room = oldRooms[d.id];
                if (!room) {
                    room = makeRoom(d.id, d.name, d.archetype, d.kind, d.spaceId, d.spaceName)
                } else if (room.archetype !== d.archetype) {
                    room.archetype = roomLayout(d.archetype).archetype;
                    room.plan = null;
                    room.cache = null;
                    room.deskCache = null
                }
                room.name = d.name;
                room.kind = d.kind;
                if (room.spaceName !== d.spaceName) {
                    room.spaceName = d.spaceName;
                    room.cache = null
                }
                room.spaceId = d.spaceId;
                room.parentAgentId = d.parentAgentId;
                room.subagentCount = d.subagentCount;
                room.leadName = d.leadName;
                var oldAgents = room.agents;
                var nextAgents = [];
                for (var m = 0; m < d.agents.length; m++) {
                    var ad = d.agents[m];
                    var rec = agentById[ad.id];
                    if (rec && rec.leaving) rec = null;
                    if (rec && rec.roomId !== room.id) {
                        var oldRoom = oldRooms[rec.roomId];
                        if (oldRoom) markLeaver(oldRoom, rec, t);
                        rec = null
                    }
                    if (!rec) {
                        rec = makeAgent(ad, room, t);
                        agentById[rec.id] = rec
                    } else {
                        updateAgentData(rec, ad, t)
                    }
                    nextAgents.push(rec)
                }
                for (var n = 0; n < oldAgents.length; n++) {
                    var old = oldAgents[n];
                    if (old.leaving) continue;
                    if (nextAgents.indexOf(old) < 0) markLeaver(room, old, t)
                }
                room.agents = nextAgents;
                var prevTier = room.tier;
                ensurePlan(room);
                if (prevTier !== room.tier) sizeChanged = true;
                updateLabel(room);
                nextRooms.push(room);
                nextRoomById[room.id] = room
            }
            for (var key in agentById) {
                var ar = agentById[key];
                if (!nextRoomById[ar.roomId]) delete agentById[key]
            }
            roomById = nextRoomById;
            rooms = nextRooms;
            layoutRooms();
            for (var q = 0; q < rooms.length; q++) applyDestinations(rooms[q], t);
            if (selectedId && !agentById[selectedId]) selectedId = null;
            if (!hasFit) {
                if (W > 0) fitAllView(true);
                else fitPending = true
            } else if (!userMoved && (lastRoomCount !== rooms.length || sizeChanged)) {
                fitAllView(false)
            }
            lastRoomCount = rooms.length
        }

        function setSelectedAgent(id) {
            if (destroyed) return;
            if (id === null || id === void 0 || id === "") {
                selectedId = null;
                return
            }
            var rec = agentById[String(id)];
            selectedId = rec ? rec.id : null
        }

        function setReducedMotion(v) {
            if (destroyed) return;
            reduced = !!v;
            if (reduced) {
                view.x = target.x;
                view.y = target.y;
                view.z = target.z;
                for (var i = 0; i < rooms.length; i++) {
                    var arr = rooms[i].agents;
                    for (var j = 0; j < arr.length; j++) {
                        var a = arr[j];
                        a.particles.length = 0;
                        if (a.walk) {
                            a.x = a.walk.tx;
                            a.y = a.walk.ty;
                            a.pose = a.targetPose;
                            a.walk = null
                        }
                    }
                }
            }
        }

        function effOf(rec, t) {
            if ((rec.status === "done" || rec.status === "error") && t >= rec.badgeUntil) return "idle";
            return rec.status
        }

        function roomSeats(room) {
            return room.plan.seats
        }

        function standScreen(room, idx) {
            var layout = room.plan;
            var s = layout.stands[idx % layout.stands.length];
            return {
                x: lx(s[0], s[1]),
                y: ly(s[0], s[1])
            }
        }

        function seatScreen(room, desk) {
            var s = roomSeats(room)[desk];
            return {
                x: lx(s[0], s[1]),
                y: ly(s[0], s[1])
            }
        }

        function blockScreen(room, desk) {
            var layout = room.plan;
            if (room.kind === "team") {
                var s = roomSeats(room)[desk] || [layout.table[0], layout.table[1] + 1.6];
                return {
                    x: lx(s[0] + .3, s[1] + .55),
                    y: ly(s[0] + .3, s[1] + .55)
                }
            }
            var d = layout.desks[desk];
            if (!d) {
                var seat = roomSeats(room)[desk] || layout.desks[0];
                return {
                    x: lx(seat[0] + .3, seat[1] + .55),
                    y: ly(seat[0] + .3, seat[1] + .55)
                }
            }
            return {
                x: lx(d[0], d[1] + 1.55),
                y: ly(d[0], d[1] + 1.55)
            }
        }

        function nearTaken(taken, x, y, radius) {
            var r2 = radius * radius;
            for (var i = 0; i < taken.length; i++) {
                var dx = taken[i].x - x;
                var dy = taken[i].y - y;
                if (dx * dx + dy * dy < r2) return true
            }
            return false
        }

        function applyDestinations(room, t) {
            var arr = room.agents;
            var layout = room.plan;
            var seats = roomSeats(room);
            var stands = layout.stands;
            var i, a;
            var fixed = [];
            var usedSeat = [];
            var lead = null;
            var leadSeat = room.kind === "team" ? layout.leadSeat : -1;
            for (i = 0; i < arr.length; i++) {
                a = arr[i];
                a.eff = effOf(a, t);
                if (a.eff !== "working" && a.eff !== "blocked" && a.desk >= 0) a.desk = -1;
                if (a.isLead && room.kind === "team") lead = a;
            }
            if (lead && seats[leadSeat]) {
                usedSeat[leadSeat] = true;
                lead.desk = leadSeat
            }
            for (i = 0; i < arr.length; i++) {
                a = arr[i];
                if (a === lead) continue;
                if ((a.eff === "working" || a.eff === "blocked") && a.desk >= 0) {
                    if (usedSeat[a.desk] || a.desk >= seats.length) a.desk = -1;
                    else usedSeat[a.desk] = true
                }
            }
            for (i = 0; i < arr.length; i++) {
                a = arr[i];
                if (a === lead) continue;
                if ((a.eff === "working" || a.eff === "blocked") && a.desk < 0) {
                    for (var d = 0; d < seats.length; d++) {
                        if (!usedSeat[d]) {
                            usedSeat[d] = true;
                            a.desk = d;
                            break
                        }
                    }
                }
            }
            room.working = false;
            room.blocked = false;
            for (i = 0; i < arr.length; i++) {
                a = arr[i];
                if (a.eff === "working") room.working = true;
                if (a.eff === "blocked") room.blocked = true;
                if (a === lead) continue;
                if (a.eff === "working" && a.desk >= 0) {
                    fixed.push(seatScreen(room, a.desk))
                } else if (a.eff === "blocked" && a.desk >= 0) {
                    fixed.push(blockScreen(room, a.desk))
                }
            }
            if (lead) {
                var ls = seats[leadSeat] || [layout.table[0], layout.table[1]];
                if (lead.eff === "working" || lead.eff === "blocked") {
                    fixed.push(seatScreen(room, leadSeat))
                } else {
                    fixed.push({
                        x: lx(ls[0] + .3, ls[1] + 1.1),
                        y: ly(ls[0] + .3, ls[1] + 1.1)
                    })
                }
            }
            var taken = fixed.slice();
            for (i = 0; i < arr.length; i++) {
                a = arr[i];
                if (a === lead) continue;
                var needs = a.eff === "idle" || a.eff === "done" || a.eff === "error" || (a.eff === "working" || a.eff === "blocked") && a.desk < 0;
                if (!needs) {
                    a.stand = -1;
                    continue
                }
                if (a.stand >= 0) {
                    var sp = standScreen(room, a.stand);
                    if (!nearTaken(taken, sp.x, sp.y, 20)) {
                        taken.push(sp);
                        continue
                    }
                }
                a.stand = -1
            }
            for (i = 0; i < arr.length; i++) {
                a = arr[i];
                if (a === lead) continue;
                var need2 = a.eff === "idle" || a.eff === "done" || a.eff === "error" || (a.eff === "working" || a.eff === "blocked") && a.desk < 0;
                if (!need2 || a.stand >= 0) continue;
                var found = -1;
                for (var s = 0; s < stands.length; s++) {
                    var pt = standScreen(room, s);
                    if (!nearTaken(taken, pt.x, pt.y, 20)) {
                        found = s;
                        taken.push(pt);
                        break
                    }
                }
                if (found < 0) {
                    var k = i + stands.length;
                    var s2 = stands[k % stands.length];
                    var extra = {
                        x: lx(s2[0] + .45, s2[1] + .3),
                        y: ly(s2[0] + .45, s2[1] + .3)
                    };
                    taken.push(extra);
                    found = k
                }
                a.stand = found
            }
            for (i = 0; i < arr.length; i++) {
                a = arr[i];
                var tx, ty, pose;
                if (a === lead) {
                    var ls2 = seats[leadSeat] || [layout.table[0], layout.table[1]];
                    if (a.eff === "working" || a.eff === "blocked") {
                        tx = ls2[0];
                        ty = ls2[1];
                        pose = "seated"
                    } else {
                        tx = ls2[0] + .3;
                        ty = ls2[1] + 1.1;
                        pose = "stand"
                    }
                    a.seatFront = ls2[2] === 1;
                    setTarget(a, tx, ty, pose, t);
                    continue
                }
                if (a.eff === "working" && a.desk >= 0) {
                    var ds = seats[a.desk];
                    tx = ds[0];
                    ty = ds[1];
                    pose = "seated";
                    a.seatFront = ds[2] === 1
                } else if (a.eff === "blocked" && a.desk >= 0) {
                    var seat = seats[a.desk] || layout.desks[0];
                    var desk = layout.desks[a.desk];
                    var bs = room.kind === "team" || !desk ? [seat[0] + .3, seat[1] + .55] : [desk[0], desk[1] + 1.55];
                    tx = bs[0];
                    ty = bs[1];
                    pose = "stand";
                    a.seatFront = false
                } else {
                    var idx = a.stand >= 0 ? a.stand : 0;
                    if (idx < stands.length) {
                        tx = stands[idx][0];
                        ty = stands[idx][1]
                    } else {
                        var base = stands[idx % stands.length];
                        tx = base[0] + .45;
                        ty = base[1] + .3
                    }
                    pose = "stand";
                    a.seatFront = false
                }
                setTarget(a, tx, ty, pose, t)
            }
        }

        function setTarget(a, tx, ty, pose, t) {
            a.targetPose = pose;
            if (a.walk && Math.abs(a.walk.tx - tx) < .01 && Math.abs(a.walk.ty - ty) < .01) {
                a.walk.pose = pose;
                return
            }
            var dx = tx - a.x,
                dy = ty - a.y;
            if (Math.abs(dx) < .02 && Math.abs(dy) < .02) {
                a.x = tx;
                a.y = ty;
                a.walk = null;
                a.pose = pose;
                return
            }
            if (reduced) {
                a.x = tx;
                a.y = ty;
                a.walk = null;
                a.pose = pose;
                return
            }
            var dist = Math.sqrt(dx * dx + dy * dy);
            a.walk = {
                fx: a.x,
                fy: a.y,
                tx,
                ty,
                t0: t,
                dur: Math.min(1.15, .5 + dist * .11),
                pose
            };
            a.pose = "walk"
        }

        function updateAgents(t, dt) {
            for (var i = 0; i < rooms.length; i++) {
                var room = rooms[i];
                var dirty = false;
                for (var j = 0; j < room.agents.length; j++) {
                    var a = room.agents[j];
                    var e = effOf(a, t);
                    if (e !== a.eff) {
                        a.eff = e;
                        dirty = true
                    }
                    if (a.walk) {
                        var p = (t - a.walk.t0) / a.walk.dur;
                        if (p >= 1) {
                            a.x = a.walk.tx;
                            a.y = a.walk.ty;
                            a.pose = a.walk.pose;
                            a.walk = null
                        } else if (p > 0) {
                            var q = easeInOut(p);
                            a.x = lerp(a.walk.fx, a.walk.tx, q);
                            a.y = lerp(a.walk.fy, a.walk.ty, q);
                            a.pose = "walk"
                        }
                    }
                }
                if (dirty) applyDestinations(room, t);
                var lv = room.leavers;
                for (var k = lv.length - 1; k >= 0; k--) {
                    var p2 = (t - lv[k].leaveAt) / 420;
                    if (p2 >= 1) lv.splice(k, 1);
                    else lv[k].alpha = 1 - p2
                }
            }
            updateParticles(t, dt)
        }

        function particleTotal() {
            var n = 0;
            for (var i = 0; i < rooms.length; i++) {
                var arr = rooms[i].agents;
                for (var j = 0; j < arr.length; j++) n += arr[j].particles.length
            }
            return n
        }

        function updateParticles(t, dt) {
            if (reduced || typeof document !== "undefined" && document.hidden) return;
            if (dt > .2) dt = .2;
            var total = particleTotal();
            for (var i = 0; i < rooms.length; i++) {
                var room = rooms[i];
                var arr = room.agents;
                for (var j = 0; j < arr.length; j++) {
                    var a = arr[j];
                    var list = a.particles;
                    for (var k = list.length - 1; k >= 0; k--) {
                        var p = list[k];
                        p.life -= dt;
                        if (p.life <= 0) {
                            list.splice(k, 1);
                            total--;
                            continue
                        }
                        p.x += p.vx * dt;
                        p.y += p.vy * dt
                    }
                    if (a.eff === "working" && a.pose === "seated" && total < 24 && t >= a.nextParticle) {
                        var D = a.desk >= 0 ? roomSeats(room)[a.desk] : null;
                        var wx, wy;
                        if (D) {
                            wx = room.ox + lx(D[0], D[1]) + (Math.random() - .5) * 12;
                            wy = room.oy + ly(D[0], D[1]) - 24
                        } else {
                            wx = room.ox + lx(a.x, a.y);
                            wy = room.oy + ly(a.x, a.y) - 34
                        }
                        var glyph = GLYPHS[Math.random() * GLYPHS.length | 0];
                        list.push({
                            x: wx,
                            y: wy,
                            vx: (Math.random() - .5) * 10 / Math.max(.4, view.z),
                            vy: (-15 - Math.random() * 7) / Math.max(.4, view.z),
                            life: 1.3 + Math.random() * .9,
                            max: 2.2,
                            glyph
                        });
                        total++;
                        a.nextParticle = t + 620 + Math.random() * 650
                    }
                }
            }
        }

        function box(g, cx, cy, w, d, h, top, left, right, edge, base) {
            base = base || 0;
            var x1 = lx(cx - w / 2, cy - d / 2),
                y1 = ly(cx - w / 2, cy - d / 2);
            var x2 = lx(cx + w / 2, cy - d / 2),
                y2 = ly(cx + w / 2, cy - d / 2);
            var x3 = lx(cx + w / 2, cy + d / 2),
                y3 = ly(cx + w / 2, cy + d / 2);
            var x4 = lx(cx - w / 2, cy + d / 2),
                y4 = ly(cx - w / 2, cy + d / 2);
            g.fillStyle = left;
            g.beginPath();
            g.moveTo(x4, y4 - h - base);
            g.lineTo(x3, y3 - h - base);
            g.lineTo(x3, y3 - base);
            g.lineTo(x4, y4 - base);
            g.closePath();
            g.fill();
            g.fillStyle = right;
            g.beginPath();
            g.moveTo(x3, y3 - h - base);
            g.lineTo(x2, y2 - h - base);
            g.lineTo(x2, y2 - base);
            g.lineTo(x3, y3 - base);
            g.closePath();
            g.fill();
            g.fillStyle = top;
            g.beginPath();
            g.moveTo(x1, y1 - h - base);
            g.lineTo(x2, y2 - h - base);
            g.lineTo(x3, y3 - h - base);
            g.lineTo(x4, y4 - h - base);
            g.closePath();
            g.fill();
            if (edge) {
                g.strokeStyle = edge;
                g.lineWidth = 1;
                g.beginPath();
                g.moveTo(x1, y1 - h - base);
                g.lineTo(x2, y2 - h - base);
                g.lineTo(x3, y3 - h - base);
                g.lineTo(x4, y4 - h - base);
                g.closePath();
                g.stroke()
            }
        }

        function flatQuad(g, cx, cy, w, d, fill, stroke, lw) {
            var x1 = lx(cx - w / 2, cy - d / 2),
                y1 = ly(cx - w / 2, cy - d / 2);
            var x2 = lx(cx + w / 2, cy - d / 2),
                y2 = ly(cx + w / 2, cy - d / 2);
            var x3 = lx(cx + w / 2, cy + d / 2),
                y3 = ly(cx + w / 2, cy + d / 2);
            var x4 = lx(cx - w / 2, cy + d / 2),
                y4 = ly(cx - w / 2, cy + d / 2);
            g.beginPath();
            g.moveTo(x1, y1);
            g.lineTo(x2, y2);
            g.lineTo(x3, y3);
            g.lineTo(x4, y4);
            g.closePath();
            if (fill) {
                g.fillStyle = fill;
                g.fill()
            }
            if (stroke) {
                g.strokeStyle = stroke;
                g.lineWidth = lw || 1;
                g.stroke()
            }
        }

        function drawFloorPattern(g, room) {
            var plan = room.plan;
            var w = plan.w,
                d = plan.d,
                x, y;
            g.save();
            g.beginPath();
            g.moveTo(lx(0, 0), ly(0, 0));
            g.lineTo(lx(w, 0), ly(w, 0));
            g.lineTo(lx(w, d), ly(w, d));
            g.lineTo(lx(0, d), ly(0, d));
            g.closePath();
            g.clip();
            if (scene.pattern === "grid") {
                g.strokeStyle = hexA(S.floorSeam, A.pattern);
                g.lineWidth = .6;
                g.beginPath();
                for (x = 1; x < w; x++) {
                    g.moveTo(lx(x, 0), ly(x, 0));
                    g.lineTo(lx(x, d), ly(x, d))
                }
                for (y = 1; y < d; y++) {
                    g.moveTo(lx(0, y), ly(0, y));
                    g.lineTo(lx(w, y), ly(w, y))
                }
                g.stroke();
                g.lineWidth = 1;
                g.strokeStyle = hexA(S.floorSeam, Math.min(.32, A.pattern * 1.7));
                g.beginPath();
                for (x = 4; x < w; x += 4) {
                    g.moveTo(lx(x, 0), ly(x, 0));
                    g.lineTo(lx(x, d), ly(x, d))
                }
                for (y = 4; y < d; y += 4) {
                    g.moveTo(lx(0, y), ly(0, y));
                    g.lineTo(lx(w, y), ly(w, y))
                }
                g.stroke();
                g.fillStyle = hexA(S.floorSeam, .22);
                for (x = 4; x < w; x += 4) {
                    for (y = 4; y < d; y += 4) {
                        var gx = lx(x, y),
                            gy = ly(x, y);
                        g.fillRect(gx - 1, gy, 2, 1);
                        g.fillRect(gx, gy - 1, 1, 2)
                    }
                }
            } else if (scene.pattern === "planks") {
                var band = 0;
                for (y = 0; y < d; y += 1.5, band++) {
                    flatQuad(g, w / 2, y + .75, w, 1.5, plan.floor[band % 2], null, 0);
                    var edgeY = Math.min(d, y + 1.5);
                    g.strokeStyle = hexA(S.floorSeam, A.pattern);
                    g.lineWidth = .8;
                    g.beginPath();
                    g.moveTo(lx(0, edgeY), ly(0, edgeY));
                    g.lineTo(lx(w, edgeY), ly(w, edgeY));
                    g.stroke();
                    g.strokeStyle = hexA(S.edgeHighlight, A.pattern * .25);
                    g.lineWidth = 1;
                    g.beginPath();
                    g.moveTo(lx(0, y + .06), ly(0, y + .06));
                    g.lineTo(lx(w, y + .06), ly(w, y + .06));
                    g.stroke();
                    var off = (hashStr(room.id + ":" + band) % 3) * .5;
                    g.strokeStyle = hexA(S.floorSeam, A.pattern * .8);
                    g.lineWidth = .6;
                    g.beginPath();
                    for (x = off; x < w; x += 3) {
                        g.moveTo(lx(x, y), ly(x, y));
                        g.lineTo(lx(x, edgeY), ly(x, edgeY))
                    }
                    g.stroke()
                }
            } else if (scene.pattern === "stone") {
                var row = 0;
                for (y = 0; y < d; y += 2.2, row++) {
                    var nextY = Math.min(d, y + 2.2);
                    g.strokeStyle = hexA(S.floorSeam, A.pattern);
                    g.lineWidth = .6;
                    g.beginPath();
                    g.moveTo(lx(0, y), ly(0, y));
                    g.lineTo(lx(w, y), ly(w, y));
                    g.stroke();
                    if (row % 3 === 0) {
                        g.strokeStyle = hexA(S.edgeHighlight, .05);
                        g.lineWidth = 1;
                        g.beginPath();
                        g.moveTo(lx(0, y + .05), ly(0, y + .05));
                        g.lineTo(lx(w, y + .05), ly(w, y + .05));
                        g.stroke()
                    }
                    var step = 1.6 + (hashStr(room.id + ":" + row) % 3) * .45;
                    var startX = (hashStr(room.id + ":" + row + ":x") % 3) * .4;
                    g.strokeStyle = hexA(S.floorSeam, A.pattern);
                    g.lineWidth = .6;
                    g.beginPath();
                    for (x = startX; x < w; x += step) {
                        g.moveTo(lx(x, y), ly(x, y));
                        g.lineTo(lx(x, nextY), ly(x, nextY))
                    }
                    g.stroke()
                }
            } else {
                g.strokeStyle = hexA(S.floorSeam, A.pattern);
                g.lineWidth = .7;
                g.beginPath();
                for (x = 1; x < Math.round(w); x++) {
                    g.moveTo(lx(x, 0), ly(x, 0));
                    g.lineTo(lx(x, d), ly(x, d))
                }
                for (y = 1; y < Math.round(d); y++) {
                    g.moveTo(lx(0, y), ly(0, y));
                    g.lineTo(lx(w, y), ly(w, y))
                }
                g.stroke()
            }
            g.restore()
        }

        function drawPod(g, room) {
            var plan = room.plan;
            var T = plan.T,
                R = plan.R,
                B = plan.B,
                L = plan.L;
            var fa = plan.floor[0];
            g.fillStyle = plan.floor[2] || S.podSide;
            g.beginPath();
            g.moveTo(L[0], L[1]);
            g.lineTo(B[0], B[1]);
            g.lineTo(B[0], B[1] + BASE);
            g.lineTo(L[0], L[1] + BASE);
            g.closePath();
            g.fill();
            g.strokeStyle = hexA(S.podEdge, .8);
            g.lineWidth = 1;
            g.stroke();
            g.fillStyle = S.podSide;
            g.beginPath();
            g.moveTo(B[0], B[1]);
            g.lineTo(R[0], R[1]);
            g.lineTo(R[0], R[1] + BASE);
            g.lineTo(B[0], B[1] + BASE);
            g.closePath();
            g.fill();
            g.stroke();
            g.fillStyle = fa;
            g.beginPath();
            g.moveTo(T[0], T[1]);
            g.lineTo(R[0], R[1]);
            g.lineTo(B[0], B[1]);
            g.lineTo(L[0], L[1]);
            g.closePath();
            g.fill();
            drawFloorPattern(g, room);
            if (plan.deskRug) {
                flatQuad(g, plan.deskRug[0], plan.deskRug[1], plan.deskRug[2] + 1.0, plan.deskRug[3] + .9, hexA(S.rugHalo, .028), null, 0);
                drawRug(g, plan.deskRug, room.accent, room.rugColor)
            }
            if (plan.rug) {
                flatQuad(g, plan.rug[0], plan.rug[1], plan.rug[2] + .8, plan.rug[3] + .7, hexA(S.rugHalo, .035), null, 0);
                drawRug(g, plan.rug, room.accent, room.rugColor)
            }
            flatQuad(g, plan.mat[0], plan.mat[1], 1.1, .55, S.matFill, hexA(room.accent, .22), .8);
            drawWalls(g, room);
            g.strokeStyle = hexA(S.wallLine, .18);
            g.lineWidth = 1;
            g.beginPath();
            g.moveTo(T[0], T[1]);
            g.lineTo(R[0], R[1]);
            g.lineTo(B[0], B[1]);
            g.lineTo(L[0], L[1]);
            g.closePath();
            g.stroke();
            g.strokeStyle = hexA(S.podEdge, .9);
            g.lineWidth = 1.3;
            g.beginPath();
            g.moveTo(L[0], L[1] + BASE);
            g.lineTo(B[0], B[1] + BASE);
            g.lineTo(R[0], R[1] + BASE);
            g.stroke();
            g.strokeStyle = hexA(room.accent, .72);
            g.lineWidth = 2;
            g.lineJoin = "round";
            g.beginPath();
            g.moveTo(L[0], L[1]);
            g.lineTo(B[0], B[1]);
            g.lineTo(R[0], R[1]);
            g.stroke()
        }

        function drawRug(g, r, accent, fill) {
            var cx = r[0],
                cy = r[1],
                w = r[2],
                d = r[3];
            flatQuad(g, cx, cy, w, d, fill || hexA(accent, .07), hexA(accent, .34), .9);
            flatQuad(g, cx, cy, w - .16, d - .14, null, hexA(accent, .18), .6);
            flatQuad(g, cx, cy, w - .52, d - .44, null, hexA(accent, .13), .5);
            var x1 = lx(cx - w / 2 + .1, cy),
                y1 = ly(cx - w / 2 + .1, cy);
            var x2 = lx(cx + w / 2 - .1, cy),
                y2 = ly(cx + w / 2 - .1, cy);
            g.strokeStyle = hexA(accent, .16);
            g.lineWidth = .6;
            g.beginPath();
            g.moveTo(x1, y1);
            g.lineTo(x2, y2);
            g.stroke();
            g.strokeStyle = hexA(accent, .34);
            g.lineWidth = .9;
            var pts = [
                [cx - w / 2, cy - d / 2],
                [cx + w / 2, cy - d / 2],
                [cx + w / 2, cy + d / 2],
                [cx - w / 2, cy + d / 2]
            ];
            for (var i = 0; i < 4; i++) {
                var p = pts[i];
                var ax = lx(p[0], p[1]),
                    ay = ly(p[0], p[1]);
                g.beginPath();
                g.moveTo(ax, ay);
                g.lineTo(ax + (i === 1 || i === 2 ? -3 : 3), ay);
                g.moveTo(ax, ay);
                g.lineTo(ax, ay + (i >= 2 ? -2.4 : 2.4));
                g.stroke()
            }
        }

        function wallPanel(g, a, b, u0, u1, bottom, height, fill, stroke) {
            var x1 = lerp(a[0], b[0], u0),
                y1 = lerp(a[1], b[1], u0) - bottom;
            var x2 = lerp(a[0], b[0], u1),
                y2 = lerp(a[1], b[1], u1) - bottom;
            g.beginPath();
            g.moveTo(x1, y1);
            g.lineTo(x2, y2);
            g.lineTo(x2, y2 - height);
            g.lineTo(x1, y1 - height);
            g.closePath();
            g.fillStyle = fill;
            g.fill();
            if (stroke) {
                g.strokeStyle = stroke;
                g.lineWidth = .8;
                g.stroke()
            }
            return [x1, y1, x2, y2, height]
        }

        function drawConnectors() {
            for (var i = 0; i < rooms.length; i++) {
                var room = rooms[i];
                if (room.kind !== "team") continue;
                var base = roomById[room.spaceId];
                if (!base || base.kind === "team") continue;
                var horizontal = Math.abs(room.ox - base.ox) > 100;
                var bp = base.plan;
                var rp = room.plan;
                var x1 = base.ox + (horizontal ? bp.R[0] : bp.B[0]),
                    y1 = base.oy + (horizontal ? bp.R[1] : bp.B[1]);
                var x2 = room.ox + (horizontal ? rp.L[0] : rp.T[0]),
                    y2 = room.oy + (horizontal ? rp.L[1] : rp.T[1]);
                var dx = x2 - x1,
                    dy = y2 - y1;
                var len = Math.sqrt(dx * dx + dy * dy);
                if (len < 4) continue;
                var nx = -dy / len * 14,
                    ny = dx / len * 14;
                ctx.fillStyle = hexA(S.vignetteStrong, .32);
                ctx.beginPath();
                ctx.moveTo(x1 + nx, y1 + ny + 3);
                ctx.lineTo(x2 + nx, y2 + ny + 3);
                ctx.lineTo(x2 - nx, y2 - ny + 3);
                ctx.lineTo(x1 - nx, y1 - ny + 3);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = S.corridorFill;
                ctx.strokeStyle = hexA(room.accent, .55);
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(x1 + nx, y1 + ny);
                ctx.lineTo(x2 + nx, y2 + ny);
                ctx.lineTo(x2 - nx, y2 - ny);
                ctx.lineTo(x1 - nx, y1 - ny);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.strokeStyle = hexA(room.accent, .26);
                ctx.lineWidth = .7;
                var steps = Math.max(2, Math.floor(len / 14));
                for (var s = 1; s < steps; s++) {
                    var q = s / steps;
                    var mx = lerp(x1, x2, q),
                        my = lerp(y1, y2, q);
                    ctx.beginPath();
                    ctx.moveTo(mx + nx * .86, my + ny * .86);
                    ctx.lineTo(mx - nx * .86, my - ny * .86);
                    ctx.stroke();
                    if (s % 2 === 0) {
                        ctx.fillStyle = hexA(room.accent, .6);
                        ctx.fillRect(mx + nx - 1, my + ny - 1, 2, 2);
                        ctx.fillRect(mx - nx - 1, my - ny - 1, 2, 2)
                    }
                }
                ctx.strokeStyle = hexA(room.accent, .55);
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(x1 + nx, y1 + ny);
                ctx.lineTo(x2 + nx, y2 + ny);
                ctx.moveTo(x1 - nx, y1 - ny);
                ctx.lineTo(x2 - nx, y2 - ny);
                ctx.stroke();
                ctx.strokeStyle = S.corridorEdge;
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(x1 + nx * 1.1, y1 + ny * 1.1);
                ctx.lineTo(x1 - nx * 1.1, y1 - ny * 1.1);
                ctx.moveTo(x2 + nx * 1.1, y2 + ny * 1.1);
                ctx.lineTo(x2 - nx * 1.1, y2 - ny * 1.1);
                ctx.stroke();
                ctx.strokeStyle = hexA(room.accent, .7);
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(x1 + nx * 1.1, y1 + ny * 1.1);
                ctx.lineTo(x1 - nx * 1.1, y1 - ny * 1.1);
                ctx.moveTo(x2 + nx * 1.1, y2 + ny * 1.1);
                ctx.lineTo(x2 - nx * 1.1, y2 - ny * 1.1);
                ctx.stroke()
            }
        }

        function drawWalls(g, room) {
            var plan = room.plan;
            var T = plan.T,
                R = plan.R,
                L = plan.L;
            var H = plan.wallH + (room.kind === "team" ? 4 : 0);
            var wall = plan.wall || S.wallBase;
            g.fillStyle = shade(wall, -.10);
            g.beginPath();
            g.moveTo(T[0], T[1]);
            g.lineTo(L[0], L[1]);
            g.lineTo(L[0], L[1] - H);
            g.lineTo(T[0], T[1] - H);
            g.closePath();
            g.fill();
            g.fillStyle = shade(wall, .04);
            g.beginPath();
            g.moveTo(T[0], T[1]);
            g.lineTo(R[0], R[1]);
            g.lineTo(R[0], R[1] - H);
            g.lineTo(T[0], T[1] - H);
            g.closePath();
            g.fill();
            g.fillStyle = hexA(S.wallCap, A.cap);
            g.fillRect(T[0], T[1] - H, R[0] - T[0], 1);
            g.fillRect(L[0], L[1] - H, T[0] - L[0], 1);
            g.fillStyle = hexA(S.wallBase, A.seam);
            g.fillRect(T[0], T[1] - 2, L[0] - T[0], 2);
            g.fillRect(T[0], T[1] - 2, R[0] - T[0], 2);
            g.strokeStyle = hexA(S.wallLine, .18);
            g.lineWidth = 1;
            g.beginPath();
            g.moveTo(L[0], L[1] - H);
            g.lineTo(T[0], T[1] - H);
            g.lineTo(R[0], R[1] - H);
            g.stroke();
            g.strokeStyle = hexA(S.wallSeam, A.seam);
            g.lineWidth = .7;
            for (var i = 1; i < 3; i++) {
                var q = i / 3;
                g.beginPath();
                g.moveTo(lerp(T[0], L[0], q), lerp(T[1], L[1], q) - H * .25);
                g.lineTo(lerp(T[0], R[0], q), lerp(T[1], R[1], q) - H * .25);
                g.stroke()
            }
            g.strokeStyle = hexA(room.accent, .22);
            g.lineWidth = 1.4;
            g.beginPath();
            g.moveTo(T[0], T[1] - 1);
            g.lineTo(R[0], R[1] - 1);
            g.stroke();
            g.beginPath();
            g.moveTo(T[0], T[1] - 1);
            g.lineTo(L[0], L[1] - 1);
            g.stroke();
            if (room.archetype === "library") {
                drawShelf(g, plan.mx(.95), plan.my(2.5), 1.5 * plan.sy, 22);
                drawShelf(g, plan.mx(.95), plan.my(4.35), 1.5 * plan.sy, 22);
                if (plan.tier === "wing") {
                    drawShelf(g, plan.mx(.95), plan.my(6.2), 1.5 * plan.sy, 22)
                }
            }
            if (room.archetype === "studio") {
                wallPanel(g, T, L, .30, .52, 9, 12, S.panelAlt, hexA(room.accent, .35));
                drawMoodboard(g, T, L, .32, .50, 10, 10, room.accent)
            } else if (room.archetype !== "library") {
                wallPanel(g, T, L, .30, .48, 10, 11, S.panel, hexA(room.accent, .28));
                drawWallArt(g, T, L, .32, .46, 11, 8, room.accent)
            }
            drawWhiteboard(g, room, T, R);
            drawSpaceSign(g, room, T, R);
            if (plan.tier === "wing") {
                var wp = wallPanel(g, T, R, .80, .94, 12, 10, S.panelAlt, hexA(room.accent, .38));
                g.fillStyle = hexA(room.accent, .55);
                g.fillRect((wp[0] + wp[2]) / 2 - 3, (wp[1] + wp[3]) / 2 - 8, 2, 2);
                g.fillRect((wp[0] + wp[2]) / 2 + 2, (wp[1] + wp[3]) / 2 - 5, 2, 2)
            }
            if (room.archetype === "office" || room.archetype === "library") {
                var u = .62;
                var cxx = lerp(T[0], L[0], u),
                    cyy = lerp(T[1], L[1], u) - 18;
                g.fillStyle = S.clockFace;
                g.beginPath();
                g.arc(cxx, cyy, 4.2, 0, TAU);
                g.fill();
                g.strokeStyle = hexA(room.accent, .5);
                g.lineWidth = .8;
                g.stroke();
                g.strokeStyle = S.paper;
                g.lineWidth = .7;
                g.beginPath();
                g.moveTo(cxx, cyy);
                g.lineTo(cxx + 2, cyy - 1.4);
                g.moveTo(cxx, cyy);
                g.lineTo(cxx - .8, cyy + 2);
                g.stroke()
            }
            if (room.archetype === "lab") {
                g.strokeStyle = hexA(S.wallLine, .16);
                g.lineWidth = 1.2;
                var sy = lerp(T[1], R[1], .22) - 6;
                g.beginPath();
                g.moveTo(lerp(T[0], R[0], .12), lerp(T[1], R[1], .12) - 6);
                g.lineTo(lerp(T[0], R[0], .42), lerp(T[1], R[1], .42) - 6);
                g.stroke()
            }
        }

        function drawSpaceSign(g, room, T, R) {
            var p = wallPanel(g, T, R, .06, .44, 13, 12, S.signBg, S.signEdge);
            g.fillStyle = hexA(room.accent, .9);
            g.fillRect(p[0] + 2.5, p[1] - 23, 2.2, 2.2);
            var cx = (p[0] + p[2]) / 2,
                cy = (p[1] + p[3]) / 2 - 18.5;
            g.save();
            g.translate(cx, cy);
            g.rotate(Math.atan2(p[3] - p[1], p[2] - p[0]));
            g.font = "600 9px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
            g.textAlign = "center";
            g.textBaseline = "middle";
            g.fillStyle = S.signText;
            var name = String(room.spaceName || room.name || room.id);
            g.fillText(fitText(g, name, 138), 0, 0);
            g.textAlign = "left";
            g.textBaseline = "alphabetic";
            g.restore()
        }

        function drawWhiteboard(g, room, T, R) {
            var p = wallPanel(g, T, R, .48, .76, 8, 16, S.whiteboard, hexA(S.whiteboardInk, .6));
            g.strokeStyle = hexA(S.whiteboardInk, .55);
            g.lineWidth = 1;
            g.strokeRect(p[0] + 1, p[1] - 15.5, p[2] - p[0] - 2, 14.5);
            g.strokeStyle = hexA(S.whiteboardInk, .62);
            g.lineWidth = .7;
            for (var i = 0; i < 4; i++) {
                var y = p[1] - 4 - i * 2.8;
                g.beginPath();
                g.moveTo(p[0] + 4, y - 2);
                g.lineTo(p[0] + 4 + (p[2] - p[0] - 12) * (.45 + i * .12), y - 3 - i * .4);
                g.stroke()
            }
            g.strokeStyle = hexA(S.whiteboardInk, .4);
            g.strokeRect(p[0] + 5, p[1] - 12, 8, 6);
            g.strokeRect(p[0] + 16, p[1] - 10, 10, 4);
            var notes = [
                ["#d8c48a", .54, 0],
                ["#9fb8ae", .61, 1],
                ["#b7c9d8", .68, 0],
                ["#c9a98a", .72, 1]
            ];
            for (var n = 0; n < notes.length; n++) {
                var u = notes[n][1];
                var nx = lerp(p[0], p[2], (u - .48) / .28);
                var ny = lerp(p[1], p[3], (u - .48) / .28) - 11 - notes[n][2] * 3;
                g.fillStyle = notes[n][0];
                g.globalAlpha = .78;
                g.fillRect(nx, ny, 3, 3);
                g.globalAlpha = 1
            }
            g.strokeStyle = hexA(room.accent, .6);
            g.lineWidth = .8;
            g.beginPath();
            g.moveTo(p[0] + 6, p[1] - 7);
            g.lineTo(p[2] - 8, p[3] - 11);
            g.stroke();
            g.fillStyle = hexA(S.whiteboardInk, .55);
            g.font = "4px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
            g.fillText(room.kind === "team" ? "PLAN" : "OPS", p[0] + 5, p[1] - 1)
        }

        function drawWallArt(g, a, b, u0, u1, bottom, size, accent) {
            var p = wallPanel(g, a, b, u0, u1, bottom, size, S.wallArt, hexA(accent, .40));
            g.strokeStyle = hexA(accent, .55);
            g.lineWidth = .8;
            g.beginPath();
            g.moveTo(p[0] + 3, p[1] - 4);
            g.lineTo(p[0] + 7, p[1] - 7);
            g.lineTo(p[0] + 10, p[1] - 5);
            g.stroke()
        }

        function drawMoodboard(g, a, b, u0, u1, bottom, size, accent) {
            var p = wallPanel(g, a, b, u0, u1, bottom, size, S.panelStudio, hexA(accent, .35));
            g.fillStyle = hexA(accent, .55);
            g.fillRect((p[0] + p[2]) / 2 - 5, (p[1] + p[3]) / 2 - 5, 3, 3);
            g.fillStyle = hexA(accent, .4);
            g.fillRect((p[0] + p[2]) / 2 + 1, (p[1] + p[3]) / 2 - 3, 2, 3)
        }

        function drawShelf(g, cx, cy, d, h) {
            box(g, cx, cy, .48, d, h, S.shelfTop, S.shelfSide, S.shelfDark, hexA(S.wallLine, .14));
            for (var i = 1; i <= 3; i++) {
                var level = h * i / 4;
                var ax = lx(cx + .24, cy - d / 2),
                    ay = ly(cx + .24, cy - d / 2) - level;
                var bx = lx(cx + .24, cy + d / 2),
                    by = ly(cx + .24, cy + d / 2) - level;
                g.strokeStyle = hexA(S.wallSeam, A.seam);
                g.lineWidth = .9;
                g.beginPath();
                g.moveTo(ax, ay);
                g.lineTo(bx, by);
                g.stroke();
                for (var k = 0; k < 4; k++) {
                    var u = .16 + k * .2;
                    var bx2 = lerp(ax, bx, u);
                    var by2 = lerp(ay, by, u);
                    g.fillStyle = ["#6b7d8c", "#7d6b5e", "#5b7a71", "#8a7fae"][(i + k) % 4];
                    g.fillRect(bx2, by2 - 4, 2.2, 4)
                }
            }
        }

        function drawDesk(g, room, d, idx) {
            var cx = d[0],
                cy = d[1],
                dual = d[2] === 1;
            var dx = lx(cx, cy),
                dy = ly(cx, cy);
            var lab = room.archetype === "lab";
            var studio = room.archetype === "studio";
            var wood = lab ? [S.metalTop, S.metalSide, S.metalDark, hexA(S.wallLine, .32)] : [S.woodTop, S.woodSide, S.woodDark, hexA(S.edgeHighlight, A.edge)];
            g.fillStyle = hexA(S.podEdge, A.shadow * .42);
            g.beginPath();
            g.ellipse(dx, dy + 4, 26, 8, 0, 0, TAU);
            g.fill();
            var c = [
                [cx - .675, cy - .35],
                [cx + .675, cy - .35],
                [cx + .675, cy + .35],
                [cx - .675, cy + .35]
            ];
            g.strokeStyle = S.woodDark;
            g.lineWidth = 1.3;
            for (var i = 0; i < 4; i++) {
                var px = lx(c[i][0], c[i][1]),
                    py = ly(c[i][0], c[i][1]);
                g.beginPath();
                g.moveTo(px, py - 8);
                g.lineTo(px, py);
                g.stroke()
            }
            box(g, cx, cy, 1.35, .7, 2.4, wood[0], wood[1], wood[2], wood[3], 8);
            var fx = lx(cx + .675, cy + .30),
                fy = ly(cx + .675, cy + .30);
            var gx = lx(cx - .675, cy + .30),
                gy = ly(cx - .675, cy + .30);
            g.fillStyle = hexA(S.woodDark, .35);
            g.beginPath();
            g.moveTo(gx, gy - 8);
            g.lineTo(fx, fy - 8);
            g.lineTo(fx, fy - 5.4);
            g.lineTo(gx, gy - 5.4);
            g.closePath();
            g.fill();
            var top = dy - 10.4;
            if (dual) {
                monitor(g, dx - 9.2, top, 11, 7.5, 4);
                monitor(g, dx + 9.2, top, 11, 7.5, 4)
            } else {
                monitor(g, dx, top, 18, 10, 4)
            }
            var kx1 = lx(cx - .34, cy - .03),
                ky1 = ly(cx - .34, cy - .03);
            var kx2 = lx(cx + .14, cy - .03),
                ky2 = ly(cx + .14, cy - .03);
            var kx3 = lx(cx + .14, cy + .21),
                ky3 = ly(cx + .14, cy + .21);
            var kx4 = lx(cx - .34, cy + .21),
                ky4 = ly(cx - .34, cy + .21);
            g.fillStyle = S.metalSide;
            g.beginPath();
            g.moveTo(kx1, ky1 - 10.4);
            g.lineTo(kx2, ky2 - 10.4);
            g.lineTo(kx3, ky3 - 10.4);
            g.lineTo(kx4, ky4 - 10.4);
            g.closePath();
            g.fill();
            g.strokeStyle = hexA(S.edgeHighlight, .12);
            g.lineWidth = .7;
            g.stroke();
            g.strokeStyle = hexA(S.edgeHighlight, .08);
            for (var kr = 1; kr <= 2; kr++) {
                var kt = kr / 3;
                g.beginPath();
                g.moveTo(lerp(kx1, kx2, .1), lerp(ky1, ky2, .1) + (ky4 - ky1) * kt - 10.4);
                g.lineTo(lerp(kx1, kx2, .9), lerp(ky1, ky2, .9) + (ky4 - ky1) * kt - 10.4);
                g.stroke()
            }
            if (idx % 3 === 0) {
                mug(g, cx - .52, cy - .18, top)
            }
            if (studio) {
                flatQuad(g, cx - .42, cy - .02, .26, .18, "rgba(214,220,224,0.16)", "rgba(214,220,224,0.10)", .5)
            }
            if (idx % 2 === 0) {
                g.strokeStyle = "rgba(8,12,18,0.8)";
                g.lineWidth = 1.2;
                g.beginPath();
                g.moveTo(dx + 15, top + 1);
                g.lineTo(dx + 15, top - 8);
                g.lineTo(dx + 20, top - 9);
                g.stroke();
                g.fillStyle = hexA(S.lamp, .28);
                g.beginPath();
                g.arc(dx + 20, top - 8, 2.2, 0, TAU);
                g.fill()
            }
        }

        function monitor(g, x, deskTop, w, h, stand) {
            g.strokeStyle = S.metalDark;
            g.lineWidth = 2;
            g.beginPath();
            g.moveTo(x, deskTop - 1);
            g.lineTo(x, deskTop - stand);
            g.stroke();
            var y = deskTop - stand - h;
            g.fillStyle = S.metalDark;
            rr(g, x - w / 2, y, w, h, 1.6);
            g.fill();
            g.strokeStyle = hexA(S.wallLine, .3);
            g.lineWidth = .9;
            g.stroke();
            g.fillStyle = S.screen;
            g.fillRect(x - w / 2 + 1.2, y + 1.2, w - 2.4, h - 2.4);
            g.fillStyle = hexA(S.edgeHighlight, .1);
            g.fillRect(x - w / 2 + 2.2, y + 2.2, w - 4.4, 1)
        }

        function mug(g, cx, cy, topY) {
            var x = lx(cx, cy),
                y = ly(cx, cy);
            g.fillStyle = "#d7cbb8";
            g.beginPath();
            g.ellipse(x, topY - .5, 2.4, 1.1, 0, 0, TAU);
            g.fill();
            g.fillStyle = "#b9ab96";
            g.fillRect(x - 2.4, topY - 3, 4.8, 2.6);
            g.strokeStyle = "#8f826f";
            g.lineWidth = .8;
            g.beginPath();
            g.arc(x + 2.6, topY - 1.8, 1.2, -Math.PI / 2, Math.PI / 2);
            g.stroke()
        }

        function drawChair(g, cx, cy) {
            var x = lx(cx, cy);
            var sy = ly(cx, cy);
            g.fillStyle = hexA(S.podEdge, A.shadow * .42);
            g.beginPath();
            g.ellipse(x, sy + 2, 7, 2.6, 0, 0, TAU);
            g.fill();
            g.strokeStyle = S.metalDark;
            g.lineWidth = 1.1;
            g.beginPath();
            g.moveTo(x - 3, sy - 3);
            g.lineTo(x - 4, sy + 1);
            g.moveTo(x + 3, sy - 3);
            g.lineTo(x + 4, sy + 1);
            g.moveTo(x, sy - 3);
            g.lineTo(x, sy + 1);
            g.stroke();
            g.fillStyle = S.metalSide;
            g.beginPath();
            g.ellipse(x, sy - 4, 4.2, 1.8, 0, 0, TAU);
            g.fill();
            g.strokeStyle = S.metalDark;
            g.lineWidth = .7;
            g.stroke();
            g.fillStyle = S.metalTop;
            rr(g, x - 4.5, sy - 14.5, 9, 7, 2);
            g.fill();
            g.strokeStyle = hexA(S.edgeHighlight, A.edge);
            g.lineWidth = .6;
            g.stroke()
        }

        function drawPantry(g, room) {
            var plan = room.plan;
            var ax = plan.mx(1.45),
                ay = plan.my(6.9);
            flatQuad(g, ax, ay + .05, 2.25, 1.65, hexA(room.accent, .05), hexA(room.accent, .22), .8);
            var tx = lx(ax, ay),
                ty = ly(ax, ay);
            g.fillStyle = hexA(S.podEdge, A.shadow * .42);
            g.beginPath();
            g.ellipse(tx, ty + 4, 25, 8, 0, 0, TAU);
            g.fill();
            box(g, ax + .05, ay, 1.55, .62, 11, S.metalTop, S.metalSide, S.metalDark, hexA(S.wallLine, .18));
            box(g, ax - .53, ay - .12, .34, .3, 6.5, S.metalSide, S.metalDark, S.metalDark, hexA(S.edgeHighlight, .2), 11);
            g.fillStyle = room.working ? hexA(STATUS.working, .75) : S.metalTop;
            g.fillRect(lx(ax - .59, ay - .28) - 1, ly(ax - .59, ay - .28) - 13, 2, 1.4);
            mug(g, ax - .2, ay - .15, ty - 12.5);
            mug(g, ax + .21, ay - .08, ty - 12.5);
            box(g, ax - .63, ay - 1.55, .62, .55, 20, S.metalTop, S.metalSide, S.metalDark, hexA(S.edgeHighlight, .22));
            var hx = lx(ax - .32, ay - 1.67),
                hy = ly(ax - .32, ay - 1.67) - 13;
            g.strokeStyle = hexA(S.wallLine, .5);
            g.lineWidth = 1;
            g.beginPath();
            g.moveTo(hx, hy);
            g.lineTo(hx, hy + 5);
            g.stroke();
            drawStool(g, ax + .9, ay - .35);
            drawStool(g, ax + .37, ay + .72)
        }

        function drawStool(g, cx, cy) {
            var x = lx(cx, cy),
                y = ly(cx, cy);
            g.fillStyle = hexA(S.podEdge, A.shadow * .38);
            g.beginPath();
            g.ellipse(x, y + 2, 7, 2.6, 0, 0, TAU);
            g.fill();
            g.strokeStyle = S.metalDark;
            g.lineWidth = 1.2;
            g.beginPath();
            g.moveTo(x - 3, y - 4);
            g.lineTo(x - 4, y);
            g.moveTo(x + 3, y - 4);
            g.lineTo(x + 4, y);
            g.stroke();
            box(g, cx, cy, .42, .36, 2.2, S.metalTop, S.metalSide, S.metalDark, hexA(S.edgeHighlight, .2), 5)
        }

        function drawPlant(g, cx, cy, scale) {
            var x = lx(cx, cy),
                y = ly(cx, cy);
            g.fillStyle = hexA(S.podEdge, A.shadow * .42);
            g.beginPath();
            g.ellipse(x, y + 2, 7 * scale, 2.6 * scale, 0, 0, TAU);
            g.fill();
            box(g, cx, cy, .34 * scale, .28 * scale, 7 * scale, S.woodSide, S.woodDark, S.woodDark, hexA(S.edgeHighlight, A.edge));
            var top = y - 8 * scale;
            for (var i = 0; i < 6; i++) {
                var ang = -Math.PI * .92 + i * .34;
                g.save();
                g.translate(x + Math.cos(ang) * 2.4 * scale, top + Math.sin(ang) * 2.6 * scale);
                g.rotate(ang);
                g.fillStyle = i % 2 ? S.plant : S.plantDark;
                g.beginPath();
                g.ellipse(0, 0, 4.6 * scale, 1.8 * scale, 0, 0, TAU);
                g.fill();
                g.strokeStyle = "rgba(5,10,9,0.5)";
                g.lineWidth = .6;
                g.stroke();
                g.restore()
            }
        }

        function drawRoundTable(g, cx, cy, r) {
            var x = lx(cx, cy),
                y = ly(cx, cy);
            g.fillStyle = hexA(S.podEdge, A.shadow * .45);
            g.beginPath();
            g.ellipse(x, y + 4, r * 30, r * 10, 0, 0, TAU);
            g.fill();
            box(g, cx, cy, .32, .32, 8, S.metalDark, S.metalDark, S.metalDark, hexA(S.wallLine, .2));
            g.fillStyle = S.metalDark;
            g.beginPath();
            g.ellipse(x, y - 8, r * 28, r * 10, 0, 0, TAU);
            g.fill();
            g.fillStyle = S.metalTop;
            g.beginPath();
            g.ellipse(x, y - 10, r * 28, r * 10, 0, 0, TAU);
            g.fill();
            g.strokeStyle = hexA(S.edgeHighlight, .18);
            g.lineWidth = 1;
            g.stroke();
            mug(g, cx - .25, cy - .1, y - 11);
            flatQuad(g, cx + .2, cy, .32, .22, "rgba(214,220,224,0.16)", "rgba(214,220,224,0.10)", .5)
        }

        function drawMeetingTable(g, room) {
            var t = room.plan.table;
            if (!t) return;
            var cx = t[0],
                cy = t[1],
                w = t[2],
                d = t[3];
            var x = lx(cx, cy),
                y = ly(cx, cy);
            g.fillStyle = hexA(S.podEdge, A.shadow * .48);
            g.beginPath();
            g.ellipse(x, y + 7, 52, 15, 0, 0, TAU);
            g.fill();
            var legs = [
                [cx - w / 2 + .25, cy - d / 2 + .18],
                [cx + w / 2 - .25, cy - d / 2 + .18],
                [cx + w / 2 - .25, cy + d / 2 - .18],
                [cx - w / 2 + .25, cy + d / 2 - .18]
            ];
            g.strokeStyle = S.woodDark;
            g.lineWidth = 1.6;
            for (var i = 0; i < legs.length; i++) {
                var px = lx(legs[i][0], legs[i][1]),
                    py = ly(legs[i][0], legs[i][1]);
                g.beginPath();
                g.moveTo(px, py - 8);
                g.lineTo(px, py);
                g.stroke()
            }
            box(g, cx, cy, w, d, 2.4, S.woodTop, S.woodSide, S.woodDark, hexA(S.edgeHighlight, A.edge), 8);
            g.strokeStyle = hexA(room.accent, .32);
            g.lineWidth = 1;
            g.beginPath();
            g.moveTo(lx(cx - w / 2 + .16, cy + d / 2 - .08), ly(cx - w / 2 + .16, cy + d / 2 - .08) - 10.5);
            g.lineTo(lx(cx + w / 2 - .16, cy + d / 2 - .08), ly(cx + w / 2 - .16, cy + d / 2 - .08) - 10.5);
            g.stroke();
            for (var k = 0; k < 4; k++) {
                var lx0 = cx - w / 2 + .55 + k * (w - 1.1) / 3;
                monitor(g, lx(lx0, cy - .18), ly(lx0, cy - .18) - 10.5, 9, 5.5, 2.4)
            }
            mug(g, cx - .25, cy + .3, y - 10.5);
            mug(g, cx + .9, cy + .28, y - 10.5);
            flatQuad(g, cx + .45, cy - .2, .32, .22, "rgba(214,220,224,0.16)", "rgba(214,220,224,0.10)", .5)
        }

        function drawEasel(g, room, cx, cy) {
            var x = lx(cx, cy),
                y = ly(cx, cy);
            g.strokeStyle = S.woodDark;
            g.lineWidth = 1.6;
            g.beginPath();
            g.moveTo(x - 7, y);
            g.lineTo(x, y - 22);
            g.lineTo(x + 7, y);
            g.moveTo(x, y - 22);
            g.lineTo(x, y - 2);
            g.stroke();
            g.fillStyle = S.canvas;
            g.fillRect(x - 7, y - 21, 14, 10);
            g.strokeStyle = hexA(room.accent, .7);
            g.lineWidth = .7;
            g.beginPath();
            g.moveTo(x - 5, y - 18);
            g.lineTo(x + 1, y - 15);
            g.lineTo(x + 5, y - 19);
            g.stroke()
        }

        function drawLounge(g, room) {
            drawPantry(g, room)
        }

        function drawArmchair(g, cx, cy, dir) {
            var x = lx(cx, cy),
                y = ly(cx, cy);
            g.fillStyle = hexA(S.podEdge, A.shadow * .38);
            g.beginPath();
            g.ellipse(x, y + 2, 10, 4, 0, 0, TAU);
            g.fill();
            box(g, cx, cy, .6, .52, 6, S.metalSide, S.metalDark, S.metalDark, hexA(S.edgeHighlight, .16));
            box(g, cx, cy - .24, .6, .14, 13, S.metalTop, S.metalSide, S.metalDark, hexA(S.edgeHighlight, .14));
            g.fillStyle = hexA(S.edgeHighlight, .08);
            g.fillRect(x - 6 + dir, y - 8, 12, 2)
        }

        function drawRack(g, room) {
            var rack = room.plan.rack;
            if (!rack) return;
            var cx = rack[0],
                cy = rack[1],
                w = rack[2],
                d = rack[3],
                h = rack[4];
            var x = lx(cx, cy),
                y = ly(cx, cy);
            g.fillStyle = hexA(S.podEdge, A.shadow * .48);
            g.beginPath();
            g.ellipse(x, y + 3, 16, 5.5, 0, 0, TAU);
            g.fill();
            box(g, cx, cy, w, d, h, S.shelfTop, S.shelfSide, S.shelfDark, hexA(S.edgeHighlight, A.edge));
            var x4 = lx(cx - w / 2, cy + d / 2);
            var y4 = ly(cx - w / 2, cy + d / 2);
            var x3 = lx(cx + w / 2, cy + d / 2);
            var y3 = ly(cx + w / 2, cy + d / 2);
            g.fillStyle = S.shelfDark;
            g.fillRect(x4 - 1, y4 - 1.5, 2, 2.5);
            g.fillRect(x3 - 1, y3 - 1.5, 2, 2.5);
            g.fillStyle = S.metalSide;
            g.beginPath();
            g.moveTo(lerp(x4, x3, .08), lerp(y4, y3, .08) - h * .92);
            g.lineTo(lerp(x4, x3, .92), lerp(y4, y3, .92) - h * .92);
            g.lineTo(lerp(x4, x3, .92), lerp(y4, y3, .92) - h * .70);
            g.lineTo(lerp(x4, x3, .08), lerp(y4, y3, .08) - h * .70);
            g.closePath();
            g.fill();
            g.fillStyle = S.label;
            g.beginPath();
            g.moveTo(lerp(x4, x3, .36), lerp(y4, y3, .36) - h * .88);
            g.lineTo(lerp(x4, x3, .64), lerp(y4, y3, .64) - h * .88);
            g.lineTo(lerp(x4, x3, .64), lerp(y4, y3, .64) - h * .84);
            g.lineTo(lerp(x4, x3, .36), lerp(y4, y3, .36) - h * .84);
            g.closePath();
            g.fill();
            g.strokeStyle = hexA(S.wallLine, .16);
            g.lineWidth = .8;
            for (var i = 1; i < 5; i++) {
                var q = i / 5;
                g.beginPath();
                g.moveTo(lerp(x4, x3, .08), lerp(y4, y3, .08) - h * q);
                g.lineTo(lerp(x4, x3, .92), lerp(y4, y3, .92) - h * q);
                g.stroke()
            }
            g.fillStyle = hexA(S.shelfDark, .8);
            for (var k = 0; k < 5; k++) {
                var u = .12 + k * .18;
                var px = lerp(x4, x3, u),
                    py = lerp(y4, y3, u) - h * .62;
                g.fillRect(px, py, 2.2, 1.4)
            }
        }

        function drawCabinet(g, cx, cy, w, d, h) {
            box(g, cx, cy, w, d, h, S.shelfTop, S.shelfSide, S.shelfDark, hexA(S.edgeHighlight, A.edge));
            for (var i = 1; i <= 3; i++) {
                var y = ly(cx, cy) - h * i / 3.2;
                g.strokeStyle = hexA(S.wallSeam, A.seam);
                g.lineWidth = .8;
                g.beginPath();
                g.moveTo(lx(cx - w / 2 + .06, cy + d / 2), y);
                g.lineTo(lx(cx + w / 2 - .06, cy + d / 2), y);
                g.stroke()
            }
        }

        function drawPrinter(g, cx, cy) {
            box(g, cx, cy, .9, .8, 13, S.shelfTop, S.shelfSide, S.shelfDark, hexA(S.edgeHighlight, .12), 0);
            var x = lx(cx, cy),
                y = ly(cx, cy);
            g.fillStyle = S.shelfDark;
            g.fillRect(x - 8, y - 15, 16, 3);
            g.fillStyle = hexA(S.edgeHighlight, .1);
            g.fillRect(x - 6, y - 10, 12, 1.2)
        }

        function drawWorktable(g, cx, cy, w, d, room) {
            var x = lx(cx, cy),
                y = ly(cx, cy);
            g.fillStyle = hexA(S.podEdge, A.shadow * .45);
            g.beginPath();
            g.ellipse(x, y + 5, 38, 12, 0, 0, TAU);
            g.fill();
            var legs = [
                [cx - w / 2 + .16, cy - d / 2 + .12],
                [cx + w / 2 - .16, cy - d / 2 + .12],
                [cx + w / 2 - .16, cy + d / 2 - .12],
                [cx - w / 2 + .16, cy + d / 2 - .12]
            ];
            g.strokeStyle = S.woodDark;
            g.lineWidth = 1.4;
            for (var i = 0; i < legs.length; i++) {
                var px = lx(legs[i][0], legs[i][1]),
                    py = ly(legs[i][0], legs[i][1]);
                g.beginPath();
                g.moveTo(px, py - 8);
                g.lineTo(px, py);
                g.stroke()
            }
            box(g, cx, cy, w, d, 2.2, S.oakTop, S.oakSide, S.oakDark, hexA(S.edgeHighlight, A.edge), 8);
            flatQuad(g, cx - .25, cy - .05, 1.0, .7, S.metalSide, hexA(S.edgeHighlight, .12), .7);
            mug(g, cx + .55, cy + .2, y - 10.4);
            flatQuad(g, cx + .75, cy - .18, .5, .35, hexA(S.edgeHighlight, .16), hexA(S.edgeHighlight, .10), .5)
        }

        function drawCoffeeCart(g, cx, cy) {
            box(g, cx, cy, 1.4, .6, 10, S.oakSide, S.oakDark, S.woodDark, hexA(S.edgeHighlight, A.edge));
            box(g, cx - .35, cy - .05, .3, .26, 4, S.metalDark, S.metalDark, S.metalDark, hexA(S.edgeHighlight, .12), 10);
            mug(g, cx + .28, cy + .05, ly(cx + .28, cy + .05) - 10.5);
            mug(g, cx + .62, cy + .05, ly(cx + .62, cy + .05) - 10.5)
        }

        function drawBench(g, cx, cy, room) {
            var x = lx(cx, cy),
                y = ly(cx, cy);
            g.fillStyle = hexA(S.podEdge, A.shadow * .42);
            g.beginPath();
            g.ellipse(x, y + 3, 18, 6, 0, 0, TAU);
            g.fill();
            box(g, cx, cy, 1.7, .75, 8, hexA(room.rugColor || room.accent, .55), S.woodSide, S.woodDark, hexA(S.edgeHighlight, .12));
            g.fillStyle = hexA(S.edgeHighlight, .1);
            g.fillRect(x - 15, y - 10, 12, 2);
            g.fillRect(x + 3, y - 10, 12, 2)
        }

        function drawFloorLamp(g, cx, cy) {
            var x = lx(cx, cy),
                y = ly(cx, cy);
            g.fillStyle = hexA(S.lampPool, .035);
            g.beginPath();
            g.ellipse(x, y + 2, 22, 9, 0, 0, TAU);
            g.fill();
            g.strokeStyle = S.metalDark;
            g.lineWidth = 1.4;
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x, y - 26);
            g.stroke();
            g.fillStyle = S.oakSide;
            g.beginPath();
            g.moveTo(x - 7, y - 26);
            g.lineTo(x + 7, y - 26);
            g.lineTo(x + 4, y - 32);
            g.lineTo(x - 4, y - 32);
            g.closePath();
            g.fill();
            g.fillStyle = hexA(S.lampPool, .1);
            g.beginPath();
            g.ellipse(x, y - 25, 5, 1.4, 0, 0, TAU);
            g.fill()
        }

        function drawDoor(g, room) {
            var plan = room.plan;
            var a = [plan.w - 1.45, plan.d - .15],
                b = [plan.w - .55, plan.d - 1.05];
            var x1 = lx(a[0], a[1]),
                y1 = ly(a[0], a[1]);
            var x2 = lx(b[0], b[1]),
                y2 = ly(b[0], b[1]);
            var H = 28;
            g.fillStyle = S.woodSide;
            g.beginPath();
            g.moveTo(x1, y1);
            g.lineTo(x2, y2);
            g.lineTo(x2, y2 - H);
            g.lineTo(x1, y1 - H);
            g.closePath();
            g.fill();
            g.strokeStyle = hexA(S.edgeHighlight, .18);
            g.lineWidth = 1;
            g.stroke();
            g.strokeStyle = hexA(room.accent, .55);
            g.lineWidth = 1.4;
            g.beginPath();
            g.moveTo(x1, y1);
            g.lineTo(x2, y2);
            g.lineTo(x2, y2 - H);
            g.stroke();
            g.fillStyle = S.label;
            g.beginPath();
            g.arc(lerp(x1, x2, .62), lerp(y1, y2, .62) - 12, 1.4, 0, TAU);
            g.fill();
            flatQuad(g, plan.mat[0] - .2, plan.mat[1] + .35, 1.4, .55, hexA(room.accent, .10), hexA(room.accent, .25), .8)
        }

        function drawPantrySign(g, room) {
            var plan = room.plan;
            var x = lx(plan.mx(1.55), plan.my(6.58)),
                y = ly(plan.mx(1.55), plan.my(6.58));
            g.fillStyle = S.signBg;
            rr(g, x - 13, y - 23, 26, 8, 1.5);
            g.fill();
            g.strokeStyle = hexA(S.paper, .16);
            g.lineWidth = .6;
            g.stroke();
            g.fillStyle = S.tagMute;
            g.font = "5px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
            g.textAlign = "center";
            g.textBaseline = "middle";
            g.fillText("PANTRY", x, y - 19);
            g.textAlign = "left";
            g.textBaseline = "alphabetic"
        }

        function buildCache(room) {
            var plan = room.plan;
            var SS = Math.min(2, Math.max(1, DPR || 1));
            var cache = plan.cache;
            var X = Math.round(cache.x),
                Y = Math.round(cache.y),
                CW = Math.round(cache.w),
                CH = Math.round(cache.h);
            var cv = document.createElement("canvas");
            cv.width = Math.ceil(CW * SS);
            cv.height = Math.ceil(CH * SS);
            var g = cv.getContext("2d");
            if (!g) return null;
            g.scale(SS, SS);
            g.translate(-X, -Y);
            g.save();
            g.translate(0, 62);
            g.scale(1, .5);
            var grad = g.createRadialGradient(0, 0, 12, 0, 0, plan.shadow);
            grad.addColorStop(0, hexA(S.vignetteStrong, A.shadow));
            grad.addColorStop(.6, hexA(S.vignetteMid, A.shadow * .45));
            grad.addColorStop(1, "rgba(0,0,0,0)");
            g.fillStyle = grad;
            g.beginPath();
            g.arc(0, 0, plan.shadow, 0, TAU);
            g.fill();
            g.restore();
            drawPod(g, room);
            drawDoor(g, room);
            drawPantry(g, room);
            drawPantrySign(g, room);
            drawRack(g, room);
            var round = clamp(Math.sqrt(plan.sx * plan.sy), .8, 1.2);
            var shelfD = plan.sy;
            if (room.archetype === "office") {
                drawShelf(g, plan.mx(.95), plan.my(2.2), 1.5 * shelfD, 18);
                drawRoundTable(g, plan.mx(8.0), plan.my(6.2), 1.05 * round);
                drawCabinet(g, plan.mx(8.5), plan.my(2.8), .8, .7, 15);
                drawPrinter(g, plan.mx(9.5), plan.my(3.8));
                drawFloorLamp(g, plan.mx(8.9), plan.my(7.4))
            } else if (room.archetype === "studio") {
                drawEasel(g, room, plan.mx(8.7), plan.my(2.6));
                drawWorktable(g, plan.mx(7.2), plan.my(5.0), 2.4 * plan.sx, 1.3 * plan.sy, room);
                drawShelf(g, plan.mx(10.1), plan.my(3.2), 2.2 * shelfD, 20);
                drawBench(g, plan.mx(6.4), plan.my(7.5), room);
                drawCoffeeCart(g, plan.mx(1.2), plan.my(7.7))
            } else if (room.archetype === "library") {
                drawArmchair(g, plan.mx(1.65), plan.my(6.6), -1);
                drawFloorLamp(g, plan.mx(2.45), plan.my(6.25));
                drawShelf(g, plan.mx(8.8), plan.my(2.8), 1.9 * shelfD, 20);
                drawCoffeeCart(g, plan.mx(1.2), plan.my(7.85));
                drawCabinet(g, plan.mx(9.2), plan.my(4.9), .8, .7, 14)
            } else if (room.archetype === "lab") {
                drawShelf(g, plan.mx(.72), plan.my(3.0), 1.8 * shelfD, 18);
                drawRoundTable(g, plan.mx(8.0), plan.my(6.3), .95 * round);
                drawCabinet(g, plan.mx(1.3), plan.my(2.0), .9, .7, 22);
                drawStool(g, plan.mx(8.65), plan.my(7.4));
                drawFloorLamp(g, plan.mx(9.0), plan.my(5.1))
            } else if (room.archetype === "war-room") {
                drawFloorLamp(g, plan.mx(8.9), plan.my(7.4));
                drawCoffeeCart(g, plan.mx(1.2), plan.my(7.7))
            }
            for (var p = 0; p < plan.plants.length; p++) {
                drawPlant(g, plan.plants[p][0], plan.plants[p][1], .95)
            }
            for (var d = 0; d < plan.decor.length; d++) {
                var item = plan.decor[d];
                if (item.kind === "lamp") drawFloorLamp(g, item.x, item.y);
                else if (item.kind === "armchair") drawArmchair(g, item.x, item.y, item.dir || 1)
            }
            var seats = roomSeats(room);
            for (var i = 0; i < seats.length; i++) {
                drawChair(g, seats[i][0], seats[i][1])
            }
            return {
                img: cv,
                x: X,
                y: Y,
                w: CW,
                h: CH
            }
        }

        function buildDeskCache(room) {
            var SS = Math.min(2, Math.max(1, DPR || 1));
            var plan = room.plan;
            var xs = [],
                ys = [];
            for (var d = 0; d < plan.desks.length; d++) {
                xs.push(lx(plan.desks[d][0], plan.desks[d][1]));
                ys.push(ly(plan.desks[d][0], plan.desks[d][1]))
            }
            if (plan.table) {
                var t = plan.table;
                var corners = [
                    [t[0] - t[2] / 2, t[1] - t[3] / 2],
                    [t[0] + t[2] / 2, t[1] - t[3] / 2],
                    [t[0] + t[2] / 2, t[1] + t[3] / 2],
                    [t[0] - t[2] / 2, t[1] + t[3] / 2]
                ];
                for (var c = 0; c < corners.length; c++) {
                    xs.push(lx(corners[c][0], corners[c][1]));
                    ys.push(ly(corners[c][0], corners[c][1]))
                }
            }
            var X = xs.length ? Math.round(Math.min.apply(null, xs) - 84) : -188;
            var Y = ys.length ? Math.round(Math.min.apply(null, ys) - 78) : -118;
            var CW = xs.length ? Math.round(Math.max.apply(null, xs) + 84 - X) : 376;
            var CH = ys.length ? Math.round(Math.max.apply(null, ys) + 68 - Y) : 230;
            var cv = document.createElement("canvas");
            cv.width = Math.ceil(CW * SS);
            cv.height = Math.ceil(CH * SS);
            var g = cv.getContext("2d");
            if (!g) return null;
            g.scale(SS, SS);
            g.translate(-X, -Y);
            if (plan.table) {
                drawMeetingTable(g, room)
            } else {
                for (var i = 0; i < plan.desks.length; i++) drawDesk(g, room, plan.desks[i], i)
            }
            return {
                img: cv,
                x: X,
                y: Y,
                w: CW,
                h: CH
            }
        }

        function roomVisible(r) {
            var sx = (r.ox - view.x) * view.z + W / 2;
            var sy = (r.oy - view.y) * view.z + H / 2;
            var plan = r.plan;
            var hw = (plan ? plan.halfW : 310) * view.z,
                hh = (plan ? plan.halfH : 205) * view.z;
            return sx + hw > -60 && sx - hw < W + 60 && sy + hh > -60 && sy - hh < H + 60
        }

        function drawScreens(g, room, t) {
            var layout = room.plan;
            for (var i = 0; i < room.agents.length; i++) {
                var a = room.agents[i];
                if (a.eff !== "working" || a.desk < 0 || a.pose !== "seated") continue;
                var s = roomSeats(room)[a.desk];
                if (!s) continue;
                var dx = lx(s[0], s[1]);
                var top = ly(s[0], s[1]) - 10;
                if (room.kind === "team") {
                    screenGlow(g, room.ox + dx, room.oy + top, 11, 6.5, 3, t)
                } else {
                    var desk = layout.desks[a.desk];
                    var dual = desk && desk[2] === 1;
                    if (dual) {
                        screenGlow(g, room.ox + dx - 8.5, room.oy + top, 10, 7, 4, t);
                        screenGlow(g, room.ox + dx + 8.5, room.oy + top, 10, 7, 4, t)
                    } else {
                        screenGlow(g, room.ox + dx, room.oy + top, 16, 9, 4, t)
                    }
                }
            }
        }

        function screenGlow(g, x, deskTop, w, h, stand, t) {
            var y = deskTop - stand - h;
            var pulse = reduced ? 1 : .9 + Math.sin(t * .003) * .1;
            g.fillStyle = hexA(STATUS.working, (.5 * pulse).toFixed(3));
            g.fillRect(x - w / 2 + 1.2, y + 1.2, w - 2.4, h - 2.4);
            g.fillStyle = "rgba(4,12,16,0.5)";
            g.fillRect(x - w / 2 + 2.4, y + 2.6, (w - 4.8) * .68, 1);
            g.fillRect(x - w / 2 + 2.4, y + 4.8, (w - 4.8) * .46, 1)
        }

        function drawRackLeds(g, room, t) {
            var rack = room.plan.rack;
            if (!rack) return;
            var x4 = lx(rack[0] - rack[2] / 2, rack[1] + rack[3] / 2);
            var y4 = ly(rack[0] - rack[2] / 2, rack[1] + rack[3] / 2);
            var x3 = lx(rack[0] + rack[2] / 2, rack[1] + rack[3] / 2);
            var y3 = ly(rack[0] + rack[2] / 2, rack[1] + rack[3] / 2);
            for (var i = 0; i < 4; i++) {
                var u = .28 + i * .13;
                var v = .26 + i % 2 * .14;
                var lx0 = lerp(x4, x3, u);
                var ly0 = lerp(y4, y3, u) - rack[4] * v;
                var on = room.working && (reduced || (t * .0017 + i * .31) % 1 < .56);
                var col = STATUS.working;
                g.fillStyle = on ? col : S.metalSide;
                g.fillRect(room.ox + lx0 - .9, room.oy + ly0 - .9, 1.8, 1.8)
            }
        }

        function drawEdgePulse(g, room, t) {
            if (!room.blocked) return;
            var plan = room.plan;
            var a = reduced ? .62 : .4 + .3 * Math.sin(t * .005);
            g.strokeStyle = hexA(STATUS.blocked, a.toFixed(3));
            g.lineWidth = 2.6 / view.z;
            g.lineJoin = "round";
            g.beginPath();
            g.moveTo(room.ox + plan.L[0], room.oy + plan.L[1]);
            g.lineTo(room.ox + plan.B[0], room.oy + plan.B[1]);
            g.lineTo(room.ox + plan.R[0], room.oy + plan.R[1]);
            g.stroke()
        }

        function agentFeet(rec) {
            return {
                x: rec.room.ox + lx(rec.x, rec.y),
                y: rec.room.oy + ly(rec.x, rec.y)
            }
        }

        function drawAgentRing(g, rec, t) {
            var f = agentFeet(rec);
            var z = view.z;
            if (rec.eff === "blocked") {
                var ring = reduced ? .7 : .5 + .35 * Math.sin(t * .005 + rec.phase);
                g.strokeStyle = hexA(STATUS.blocked, ring);
                g.lineWidth = 1.6 / z;
                g.beginPath();
                g.ellipse(f.x, f.y + 1, 11.5, 5.4, 0, 0, TAU);
                g.stroke()
            }
            if (rec.id === selectedId && !rec.leaving) {
                g.strokeStyle = hexA(S.selection, .95);
                g.lineWidth = 1.8 / z;
                g.beginPath();
                g.ellipse(f.x, f.y + 1, 13, 6.2, 0, 0, TAU);
                g.stroke();
                g.strokeStyle = hexA(S.selection, .3);
                g.lineWidth = .9 / z;
                g.beginPath();
                g.ellipse(f.x, f.y + 1, 9.5, 4.5, 0, 0, TAU);
                g.stroke()
            }
        }

        function drawAgent(g, rec, t, isSelected, skipRing) {
            var f = agentFeet(rec);
            var outline = isSelected ? S.selection : S.podEdge;
            var alpha = rec.alpha;
            if (alpha <= 0) return;
            g.globalAlpha = alpha;
            g.fillStyle = hexA(S.podEdge, A.shadow * .55);
            g.beginPath();
            g.ellipse(f.x, f.y + 1, 7.5, 2.9, 0, 0, TAU);
            g.fill();
            if (!skipRing) drawAgentRing(g, rec, t);
            if (rec.pose === "seated") drawSeated(g, rec, t, f.x, f.y, outline);
            else drawStanding(g, rec, t, f.x, f.y, outline);
            g.globalAlpha = 1
        }

        function drawLeg(g, x1, y1, x2, y2, color, outline, zoom) {
            g.strokeStyle = outline;
            g.lineWidth = 4.6;
            g.lineCap = "round";
            g.beginPath();
            g.moveTo(x1, y1);
            g.lineTo(x2, y2);
            g.stroke();
            g.strokeStyle = color;
            g.lineWidth = 3.1;
            g.beginPath();
            g.moveTo(x1, y1);
            g.lineTo(x2, y2);
            g.stroke()
        }

        function drawArm(g, x1, y1, x2, y2, color, outline, zoom, hand) {
            g.strokeStyle = outline;
            g.lineWidth = 4;
            g.lineCap = "round";
            g.beginPath();
            g.moveTo(x1, y1);
            g.lineTo(x2, y2);
            g.stroke();
            g.strokeStyle = color;
            g.lineWidth = 2.6;
            g.beginPath();
            g.moveTo(x1, y1);
            g.lineTo(x2, y2);
            g.stroke();
            if (hand) {
                g.fillStyle = hand;
                g.beginPath();
                g.arc(x2, y2, 1.5, 0, TAU);
                g.fill()
            }
        }

        function drawHead(g, rec, t, x, y, outline, zoom) {
            var hair = rec.hair;
            g.fillStyle = rec.skin;
            g.strokeStyle = outline;
            g.lineWidth = 1.05 / zoom;
            g.beginPath();
            g.arc(x, y, 4.6, 0, TAU);
            g.fill();
            g.stroke();
            g.fillStyle = rec.hairColor;
            if (hair === 0) {
                g.beginPath();
                g.arc(x, y, 4.8, Math.PI * 1.02, Math.PI * 1.98);
                g.closePath();
                g.fill()
            } else if (hair === 1) {
                g.beginPath();
                g.arc(x, y, 4.8, Math.PI * 1.03, Math.PI * 1.92);
                g.lineTo(x + 4.4, y - 2.2);
                g.lineTo(x + 1.5, y - 3.4);
                g.closePath();
                g.fill()
            } else if (hair === 2) {
                g.beginPath();
                g.arc(x, y, 4.8, Math.PI * 1, Math.PI * 2);
                g.closePath();
                g.fill();
                g.beginPath();
                g.arc(x - 4.4, y - 3.4, 2.1, 0, TAU);
                g.fill()
            } else if (hair === 3) {
                g.beginPath();
                g.arc(x - 3, y - 2.6, 2, 0, TAU);
                g.arc(x, y - 4, 2.2, 0, TAU);
                g.arc(x + 3, y - 2.6, 2, 0, TAU);
                g.fill()
            } else {
                g.beginPath();
                g.arc(x, y, 4.8, Math.PI * 1.05, Math.PI * 1.95);
                g.lineTo(x + 3.6, y - 2);
                g.closePath();
                g.fill()
            }
            var blink = !reduced && (t * .001 + rec.blinkPhase) % 4.7 < .13;
            g.fillStyle = "#141a22";
            if (blink) {
                g.fillRect(x - 2.6, y - .7, 1.8, .8);
                g.fillRect(x + .8, y - .7, 1.8, .8)
            } else {
                g.fillRect(x - 2.4, y - 1.3, 1.1, 1.3);
                g.fillRect(x + 1.3, y - 1.3, 1.1, 1.3)
            }
        }

        function drawStanding(g, rec, t, x, y, outline) {
            var z = view.z;
            var walking = rec.pose === "walk";
            var working = rec.eff === "working";
            var blocked = rec.eff === "blocked";
            var ph = rec.phase;
            var bob = 0;
            var swing = 0;
            if (walking && !reduced) {
                bob = Math.abs(Math.sin(t * .011 + ph)) * .9;
                swing = Math.sin(t * .011 + ph) * 2.6
            } else if (!reduced) {
                bob = Math.sin(t * .0018 + ph) * .28
            }
            var by = y - bob;
            var pants = "#1b2433";
            drawLeg(g, x - 3, by - 8.2, x - 3.6 + swing, y, pants, outline, z);
            drawLeg(g, x + 3, by - 8.2, x + 3.6 - swing, y, pants, outline, z);
            g.fillStyle = rec.body;
            g.strokeStyle = outline;
            g.lineWidth = 1.05 / z;
            rr(g, x - 6, by - 21.6, 12, 14.6, 4.4);
            g.fill();
            g.stroke();
            g.fillStyle = rec.bodyDark;
            g.fillRect(x - 4.6, by - 20.4, 9.2, 1.4);
            g.fillStyle = "rgba(255,255,255,0.07)";
            g.fillRect(x - 5.2, by - 18.8, 1.2, 7.8);
            var cup = rec.eff === "idle" && !walking && !reduced && (t * .001 + ph * 1.7) % 9 < 1.5;
            var s = reduced ? 0 : Math.sin(t * .012 + ph);
            var lhx = x - 6.6,
                lhy = by - 12;
            var rhx = x + 6.6,
                rhy = by - 12;
            if (walking) {
                lhx = x - 6.2 + swing * .9;
                lhy = by - 12.4;
                rhx = x + 6.2 - swing * .9;
                rhy = by - 11.6
            } else if (blocked) {
                lhx = x - 6.8;
                lhy = by - 11.6;
                rhx = x + 7;
                rhy = by - 29
            } else if (cup) {
                lhx = x - 6.4;
                lhy = by - 12.2;
                rhx = x + 5;
                rhy = by - 15.2
            } else if (working) {
                lhx = x - 4.5 + s * 1.3;
                lhy = by - 12.4;
                rhx = x + 4.5 - s * 1.3;
                rhy = by - 12.4
            }
            drawArm(g, x - 5.2, by - 18.8, lhx, lhy, rec.body, outline, z, rec.skin);
            drawArm(g, x + 5.2, by - 18.8, rhx, rhy, rec.body, outline, z, rec.skin);
            if (blocked) {
                g.fillStyle = rec.skin;
                g.strokeStyle = outline;
                g.lineWidth = 1.05 / z;
                g.beginPath();
                g.arc(x + 7, by - 29.6, 2.1, 0, TAU);
                g.fill();
                g.stroke()
            }
            drawHead(g, rec, t, x, by - 26, outline, z);
            if (cup) {
                g.fillStyle = "#d7cbb8";
                rr(g, rhx - 1.7, rhy - 2.4, 3.4, 3.2, .8);
                g.fill();
                g.strokeStyle = "#6d6254";
                g.lineWidth = .6;
                g.stroke()
            }
        }

        function drawSeated(g, rec, t, x, y, outline) {
            var z = view.z;
            var working = rec.eff === "working";
            g.save();
            g.translate(x, y);
            g.scale(1.14, 1.14);
            g.translate(-x, -y);
            var ph = rec.phase;
            var bob = reduced ? 0 : working ? Math.sin(t * .004 + ph) * .45 : Math.sin(t * .002 + ph) * .2;
            var by = y - bob;
            g.fillStyle = "#1b2433";
            g.beginPath();
            g.ellipse(x - 3.4, y - 2.2, 2.4, 1.5, 0, 0, TAU);
            g.ellipse(x + 3.4, y - 2.2, 2.4, 1.5, 0, 0, TAU);
            g.fill();
            g.fillStyle = rec.body;
            g.strokeStyle = outline;
            g.lineWidth = 1.05 / z;
            rr(g, x - 5.8, by - 15.8, 11.6, 12.2, 4.2);
            g.fill();
            g.stroke();
            g.fillStyle = rec.bodyDark;
            g.fillRect(x - 4.4, by - 14.7, 8.8, 1.2);
            g.fillStyle = "rgba(255,255,255,0.06)";
            g.fillRect(x - 5, by - 13.4, 1.1, 6.6);
            drawHead(g, rec, t, x, by - 19.8, outline, z);
            g.restore()
        }

        function drawSeatedArms(g, rec, t, x, y, outline) {
            var z = view.z;
            var ph = rec.phase;
            var bob = reduced ? 0 : rec.eff === "working" ? Math.sin(t * .004 + ph) * .45 : Math.sin(t * .002 + ph) * .2;
            var by = y - bob;
            var s = reduced ? 0 : Math.sin(t * .012 + ph) * 1.3;
            g.save();
            g.translate(x, y);
            g.scale(1.14, 1.14);
            g.translate(-x, -y);
            drawArm(g, x - 4.8, by - 13.6, x - 4.5, by - 9.8 + s, rec.body, outline, z, rec.skin);
            drawArm(g, x + 4.8, by - 13.6, x + 4.5, by - 9.8 - s, rec.body, outline, z, rec.skin);
            g.restore()
        }

        function drawParticles(t) {
            if (reduced) return;
            ctx.font = "8px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            for (var i = 0; i < rooms.length; i++) {
                var arr = rooms[i].agents;
                for (var j = 0; j < arr.length; j++) {
                    var list = arr[j].particles;
                    for (var k = 0; k < list.length; k++) {
                        var p = list[k];
                        var a = Math.min(1, (p.max - p.life) / .25, p.life / .5) * .68;
                        if (a <= 0) continue;
                        var sx = (p.x - view.x) * view.z + W / 2;
                        var sy = (p.y - view.y) * view.z + H / 2;
                        if (sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue;
                        ctx.fillStyle = hexA(STATUS.working, a.toFixed(3));
                        ctx.fillText(p.glyph, sx, sy)
                    }
                }
            }
            ctx.textAlign = "left";
            ctx.textBaseline = "alphabetic"
        }

        function floorTask(rec) {
            var text = String(rec.currentTask || "").replace(/[\u0000-\u001f\u007f\u200b-\u200d\ufeff]/g, " ").replace(/\s+/g, " ").trim();
            text = text.replace(/^Finished:\s*/i, "").replace(/^Failed:\s*/i, "");
            var name = String(rec.name || "").trim().toLowerCase();
            var lower = text.toLowerCase();
            if (!text || lower === name || lower === "no active task" || lower === "no task reported" || lower === "no task reported." || lower === "task finished" || lower === "task failed") return "";
            return text
        }

        function tagLimit(rec, hovered, selected, overview) {
            if (selected) return 280;
            if (hovered) return 320;
            if (overview) return 176;
            return view.z >= 1.25 ? 200 : 176
        }

        function textLimit(rec, kind, hovered, selected, close) {
            if (selected) return kind === "name" ? 26 : 44;
            if (hovered) return kind === "name" ? 30 : 60;
            if (kind === "name") return close ? 22 : 18;
            return close ? 34 : 26
        }

        function overlaps(a, b) {
            return a.x < b.x + b.w + 3 && a.x + a.w + 3 > b.x && a.y < b.y + b.h + 3 && a.y + a.h + 3 > b.y
        }

        function tagPriority(rec) {
            if (rec.id === selectedId) return 0;
            if (hoverKey === "a:" + rec.id) return 1;
            if (rec.eff === "blocked") return 2;
            if (rec.eff === "error") return 3;
            if (rec.eff === "working") return 4;
            if (rec.eff === "done") return 5;
            return 6
        }

        function drawTaskTag(rec, claimed, overview, t) {
            var z = view.z;
            var hovered = hoverKey === "a:" + rec.id;
            var selected = rec.id === selectedId;
            var f = agentFeet(rec);
            var sx = (f.x - view.x) * z + W / 2;
            var sy = (f.y - view.y) * z + H / 2;
            if (sx < -50 || sx > W + 50 || sy < -20 || sy > H + 90) {
                rec.tagRect = null;
                return
            }
            var task = floorTask(rec);
            var close = z >= 1.25;
            var limit = tagLimit(rec, hovered, selected, overview);
            var indent = rec.isSubagent ? Math.min(16, 8 * (rec.depth || 1)) : 0;
            var glyph = rec.eff === "blocked" ? "!" : rec.eff === "done" ? "\u2713" : rec.eff === "error" ? "\u00d7" : "";
            ctx.font = close ? SANS_NAME_CLOSE : SANS_NAME;
            var name = fitText(ctx, truncate(String(rec.name || rec.id), textLimit(rec, "name", hovered, selected, close)), limit - 28);
            var nw = ctx.measureText(name).width + (glyph ? 10 : 0);
            ctx.font = close ? SANS_TASK_CLOSE : SANS_TASK;
            var body = task ? fitText(ctx, truncate(task, textLimit(rec, "task", hovered, selected, close)), limit - 20 - indent) : "";
            var tw = body ? ctx.measureText(body).width : 0;
            var w = Math.ceil(clamp(Math.max(nw, tw) + indent + 19, 76, limit));
            var h = body ? (W < 720 ? 30 : 34) : (W < 720 ? 19 : 21);
            var lift = (rec.pose === "seated" ? 34 : 42) * clamp(z, .9, 1.6);
            var x = clamp(sx - w / 2 + indent, 8, Math.max(8, W - w - 8));
            var y = clamp(sy - lift - 4 - h, 8, Math.max(8, H - h - 8));
            var rect = {
                x,
                y,
                w,
                h
            };
            var exempt = selected || hovered;
            if (!exempt) {
                for (var i = 0; i < claimed.length; i++) {
                    if (overlaps(rect, claimed[i])) {
                        rec.tagRect = null;
                        return
                    }
                }
            }
            claimed.push(rect);
            rec.tagRect = rect;
            var col = STATUS[rec.eff] || STATUS.idle;
            var dim = rec.eff === "idle";
            ctx.save();
            ctx.globalAlpha = rec.alpha;
            ctx.fillStyle = hovered || selected ? hexA(S.tagBg, .97) : hexA(S.tagBg, .92);
            ctx.strokeStyle = hovered || selected ? S.selection : rec.eff === "blocked" ? hexA(col, reduced ? .45 : .35 + .18 * Math.sin(t * .004)) : S.tagBorder;
            ctx.lineWidth = 1;
            rr(ctx, rect.x + .5, rect.y + .5, w - 1, h - 1, 5);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = hexA(col, .92);
            rr(ctx, rect.x + 1.5, rect.y + 1.5, 2.6, h - 3, 1.3);
            ctx.fill();
            var tx = rect.x + 9;
            var ty = rect.y + (h === 34 ? 13 : 14);
            ctx.textAlign = "left";
            ctx.textBaseline = "alphabetic";
            ctx.font = close ? SANS_NAME_CLOSE : SANS_NAME;
            ctx.fillStyle = S.tagName;
            ctx.fillText(name, tx, ty);
            if (rec.isLead) {
                ctx.fillStyle = hexA(roomOf(rec).accent, .85);
                ctx.fillRect(tx, ty + 3, 12, 1.5)
            }
            if (glyph) {
                ctx.font = MONO_11;
                ctx.fillStyle = col;
                ctx.textAlign = "right";
                ctx.fillText(glyph, rect.x + w - 8, ty)
            }
            if (body) {
                ctx.font = close ? SANS_TASK_CLOSE : SANS_TASK;
                ctx.fillStyle = dim ? S.tagName : S.tagText;
                ctx.textAlign = "left";
                ctx.fillText(body, tx, ty + 14)
            }
            if (rec.isSubagent && indent > 2) {
                ctx.strokeStyle = hexA(STATUS[rec.eff] || STATUS.idle, .28);
                ctx.lineWidth = .8;
                ctx.beginPath();
                ctx.moveTo(sx, sy - 20);
                ctx.lineTo(rect.x + 2, rect.y + h / 2);
                ctx.stroke()
            }
            ctx.restore()
        }

        function drawTaskBubbles(t) {
            var claimed = [];
            for (var i = 0; i < rooms.length; i++) {
                if (rooms[i].labelRect) claimed.push(rooms[i].labelRect)
            }
            var overview = view.z < .85;
            var list = [];
            for (var r = 0; r < rooms.length; r++) {
                var room = rooms[r];
                if (!roomVisible(room)) continue;
                for (var a = 0; a < room.agents.length; a++) {
                    var rec = room.agents[a];
                    rec.tagRect = null;
                    if (rec.leaving) continue;
                    var selected = rec.id === selectedId;
                    var hovered = hoverKey === "a:" + rec.id;
                    if (overview && !selected && !hovered) continue;
                    list.push(rec)
                }
            }
            list.sort(function(x, y) {
                return tagPriority(x) - tagPriority(y) || y.y - x.y || (x.id < y.id ? -1 : 1)
            });
            for (var j = 0; j < list.length; j++) drawTaskTag(list[j], claimed, overview, t)
        }

        function roomOf(rec) {
            return rec.room
        }

        function drawLabels() {
            ctx.textBaseline = "alphabetic";
            var z = view.z;
            var placedLabels = [];
            var topLimit = W < 900 ? 78 : 54;
            for (var i = 0; i < rooms.length; i++) {
                var room = rooms[i];
                if (!roomVisible(room) || !room.label) {
                    room.labelRect = null;
                    continue
                }
                var compact = W < 480;
                var showTask = room.label.task && (z < .85 || room.agents.length > 3) && z < 1.25 && !compact;
                var compactTask = compact && Boolean(room.label.task);
                var lw = Math.min(room.label.w, compact ? 178 : 232),
                    lh = compact ? 30 : showTask ? 47 : 34;
                var bx = (room.ox - view.x) * z + W / 2 - lw / 2;
                var by = (room.oy + (room.plan ? room.plan.bottom - 14 : 126) - view.y) * z + H / 2;
                bx = clamp(bx, 8, Math.max(8, W - lw - 8));
                var bottomLimit = H - lh - (W < 900 ? 92 : 20);
                by = clamp(by, topLimit, Math.max(topLimit, bottomLimit));
                if (!compact) {
                    var labelBox = {
                        x: bx,
                        y: by,
                        w: lw,
                        h: lh
                    };
                    var bump = 0;
                    while (bump < 3) {
                        var collision = false;
                        for (var pl = 0; pl < placedLabels.length; pl++) {
                            if (overlaps(labelBox, placedLabels[pl])) {
                                collision = true;
                                break
                            }
                        }
                        if (!collision) break;
                        labelBox.y -= lh + 4;
                        bump += 1
                    }
                    by = Math.max(topLimit, labelBox.y)
                }
                if (by > H + 20 || by + lh < -20) {
                    room.labelRect = null;
                    continue
                }
                placedLabels.push({
                    x: bx,
                    y: by,
                    w: lw,
                    h: lh
                });
                var cx = clamp((room.ox - view.x) * z + W / 2, bx + 10, bx + lw - 10);
                ctx.strokeStyle = hexA(room.accent, .35);
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(cx, by - 5);
                ctx.lineTo(cx, by);
                ctx.stroke();
                ctx.fillStyle = hexA(S.cardBg, .94);
                rr(ctx, bx, by, lw, lh, 5);
                ctx.fill();
                ctx.strokeStyle = room.label.team ? hexA(room.accent, .55) : S.cardEdge;
                ctx.lineWidth = 1;
                rr(ctx, bx + .5, by + .5, lw - 1, lh - 1, 5);
                ctx.stroke();
                ctx.fillStyle = hexA(room.accent, .95);
                rr(ctx, bx + 1, by + 1, 3, lh - 2, 1.5);
                ctx.fill();
                ctx.fillStyle = S.cardName;
                ctx.font = compact ? SANS_11 : SANS_12;
                ctx.textAlign = "left";
                var labelName = compact && room.label.team ?
                    fitMiddle(ctx, room.label.name, lw - 22) :
                    fitText(ctx, room.label.name, lw - 22);
                ctx.fillText(labelName, bx + 12, by + (compact ? 13 : 16));
                if (compactTask) {
                    var taskColor = STATUS[room.label.status] || STATUS.idle;
                    ctx.fillStyle = taskColor;
                    ctx.beginPath();
                    ctx.arc(bx + 13.5, by + 23.5, 2.1, 0, TAU);
                    ctx.fill();
                    ctx.fillStyle = S.cardTask;
                    ctx.font = SANS_TASK;
                    ctx.textAlign = "left";
                    var taskWidth = lw - 27 - (room.label.suffix ? 13 : 0);
                    ctx.fillText(fitText(ctx, room.label.task, taskWidth), bx + 19, by + 26);
                    if (room.label.suffix) {
                        ctx.fillStyle = S.cardMute;
                        ctx.font = MONO_9;
                        ctx.textAlign = "right";
                        ctx.fillText(room.label.suffix, bx + lw - 8, by + 26);
                        ctx.textAlign = "left"
                    }
                } else {
                    ctx.fillStyle = S.cardMute;
                    ctx.font = compact ? MONO_9 : MONO_10;
                    ctx.textAlign = "left";
                    ctx.fillText(fitText(ctx, room.label.count, lw - 22), bx + 12, by + (compact ? 24 : 28));
                }
                if (showTask) {
                    var col = STATUS[room.label.status] || STATUS.idle;
                    ctx.fillStyle = col;
                    ctx.beginPath();
                    ctx.arc(bx + 13.5, by + 38.5, 2.2, 0, TAU);
                    ctx.fill();
                    ctx.fillStyle = S.cardTask;
                    ctx.font = SANS_TASK;
                    ctx.fillText(room.label.task, bx + 19, by + 42);
                    if (room.label.suffix) {
                        ctx.fillStyle = S.cardMute;
                        ctx.font = MONO_10;
                        ctx.textAlign = "right";
                        ctx.fillText(room.label.suffix, bx + lw - 9, by + 42);
                        ctx.textAlign = "left"
                    }
                }
                room.labelRect = {
                    x: bx,
                    y: by,
                    w: lw,
                    h: lh
                }
            }
        }

        function draw(t) {
            if (W <= 0 || H <= 0) return;
            ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
            ctx.clearRect(0, 0, W, H);
            var z = view.z;
            ctx.save();
            ctx.translate(W / 2, H / 2);
            ctx.scale(z, z);
            ctx.translate(-view.x, -view.y);
            drawConnectors();
            for (var i = 0; i < rooms.length; i++) {
                var room = rooms[i];
                if (!roomVisible(room)) continue;
                if (!room.cache) room.cache = buildCache(room);
                if (!room.deskCache) room.deskCache = buildDeskCache(room);
                if (room.cache) {
                    var c = room.cache;
                    ctx.drawImage(c.img, room.ox + c.x, room.oy + c.y, c.w, c.h)
                }
                drawRackLeds(ctx, room, t);
                drawEdgePulse(ctx, room, t);
                var render = room.render;
                render.length = 0;
                var agents = room.agents;
                for (var j = 0; j < agents.length; j++) render.push(agents[j]);
                for (var k = 0; k < room.leavers.length; k++) render.push(room.leavers[k]);
                render.sort(function(a, b) {
                    return a.y - b.y || (a.id < b.id ? -1 : 1)
                });
                for (var m = 0; m < render.length; m++) {
                    var preDesk = render[m].pose === "walk" || (render[m].pose === "seated" && !render[m].seatFront);
                    if (preDesk) {
                        drawAgent(ctx, render[m], t, render[m].id === selectedId && !render[m].leaving, true)
                    }
                }
                if (room.deskCache) {
                    var dc = room.deskCache;
                    ctx.drawImage(dc.img, room.ox + dc.x, room.oy + dc.y, dc.w, dc.h)
                }
                drawScreens(ctx, room, t);
                for (var n = 0; n < render.length; n++) {
                    var post = render[n].pose !== "seated" && render[n].pose !== "walk" || (render[n].pose === "seated" && render[n].seatFront);
                    if (post) {
                        drawAgent(ctx, render[n], t, render[n].id === selectedId && !render[n].leaving, false)
                    }
                }
                for (var p = 0; p < render.length; p++) {
                    var pr = render[p];
                    if (pr.pose === "seated") {
                        var sf = agentFeet(pr);
                        ctx.globalAlpha = pr.alpha;
                        drawSeatedArms(ctx, pr, t, sf.x, sf.y, pr.id === selectedId ? S.selection : S.podEdge);
                        ctx.globalAlpha = 1
                    }
                    if ((pr.pose === "seated" || pr.pose === "walk") && pr.id === selectedId && !pr.leaving) {
                        drawAgentRing(ctx, pr, t)
                    }
                }
            }
            ctx.restore();
            drawParticles(t);
            drawTaskBubbles(t);
            drawLabels()
        }

        function pointFromEvent(e) {
            var r;
            try {
                r = canvas.getBoundingClientRect()
            } catch (err) {
                r = bounds
            }
            return {
                x: e.clientX - r.left,
                y: e.clientY - r.top
            }
        }

        function agentHitAt(x, y) {
            var best = null;
            var bestY = -Infinity;
            var z = view.z;
            for (var i = rooms.length; i-- > 0;) {
                var room = rooms[i];
                var arr = room.agents;
                for (var j = arr.length; j-- > 0;) {
                    var a = arr[j];
                    if (a.leaving) continue;
                    var tag = a.tagRect;
                    if (tag && x >= tag.x - 2 && x <= tag.x + tag.w + 2 && y >= tag.y - 2 && y <= tag.y + tag.h + 2) {
                        if (best === null || tag.y > bestY) {
                            bestY = tag.y;
                            best = {
                                type: "agent",
                                agentId: a.id,
                                workspaceId: room.id
                            }
                        }
                        continue
                    }
                    var f = agentFeet(a);
                    var sx = (f.x - view.x) * z + W / 2;
                    var sy = (f.y - view.y) * z + H / 2;
                    var hw = Math.max(10, 11 * z);
                    var top = sy - Math.max(26, 34 * z);
                    if (x >= sx - hw && x <= sx + hw && y >= top && y <= sy + 3) {
                        if (sy > bestY) {
                            bestY = sy;
                            best = {
                                type: "agent",
                                agentId: a.id,
                                workspaceId: room.id
                            }
                        }
                    }
                }
            }
            return best
        }

        function roomHitAt(x, y) {
            var roomBest = null;
            var roomBestY = -Infinity;
            for (var i = 0; i < rooms.length; i++) {
                var room = rooms[i];
                if (!roomVisible(room)) continue;
                var rect = room.labelRect;
                if (rect && x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h) {
                    if (room.oy > roomBestY) {
                        roomBestY = room.oy;
                        roomBest = room
                    }
                    continue
                }
                var wx = (x - W / 2) / view.z + view.x;
                var wy = (y - H / 2) / view.z + view.y;
                var rxp = wx - room.ox;
                var ryp = wy - room.oy;
                var plan = room.plan;
                var T = plan.T,
                    R = plan.R,
                    B = plan.B,
                    L = plan.L;
                var hit = inPoly(rxp, ryp, [T[0], T[1], R[0], R[1], B[0], B[1], L[0], L[1]]) ||
                    inPoly(rxp, ryp, [L[0], L[1], B[0], B[1], B[0], B[1] + BASE, L[0], L[1] + BASE]) ||
                    inPoly(rxp, ryp, [B[0], B[1], R[0], R[1], R[0], R[1] + BASE, B[0], B[1] + BASE]);
                if (hit && room.oy > roomBestY) {
                    roomBestY = room.oy;
                    roomBest = room
                }
            }
            if (!roomBest) return null;
            return {
                type: "room",
                workspaceId: roomBest.id
            }
        }

        function hitTest(x, y) {
            var a = agentHitAt(x, y);
            if (a) return a;
            return roomHitAt(x, y)
        }

        function emitSelect(hit) {
            if (onSelect) onSelect(hit)
        }

        function selectAt(x, y) {
            var hit = hitTest(x, y);
            if (hit && hit.type === "agent") selectedId = hit.agentId;
            else selectedId = null;
            emitSelect(hit)
        }

        function updateHover(x, y) {
            if (destroyed) return;
            var hit = hitTest(x, y);
            var key = hit ? hit.type === "agent" ? "a:" + hit.agentId : "r:" + hit.workspaceId : "";
            if (key !== hoverKey) {
                hoverKey = key;
                if (onHover) onHover(hit)
            }
            canvas.style.cursor = hit ? "pointer" : "grab"
        }

        function clearHover() {
            if (hoverKey !== "") {
                hoverKey = "";
                if (onHover) onHover(null)
            }
            canvas.style.cursor = "grab"
        }

        function onPointerDown(e) {
            if (destroyed) return;
            if (e.pointerType === "mouse" && e.button !== 0) return;
            var p = pointFromEvent(e);
            pointers.set(e.pointerId, {
                x: p.x,
                y: p.y
            });
            try {
                canvas.setPointerCapture(e.pointerId)
            } catch (err) {}
            try {
                canvas.focus({
                    preventScroll: true
                })
            } catch (err2) {
                try {
                    canvas.focus()
                } catch (err3) {}
            }
            if (pointers.size === 1) {
                downInfo = {
                    x: p.x,
                    y: p.y
                };
                panStart = {
                    x: target.x,
                    y: target.y,
                    z: target.z,
                    px: p.x,
                    py: p.y
                };
                pinch = null
            } else if (pointers.size === 2) {
                downInfo = null;
                panStart = null;
                startPinch()
            }
            canvas.style.cursor = "grabbing";
            if (e.pointerType !== "mouse") {
                try {
                    e.preventDefault()
                } catch (err4) {}
            }
        }

        function startPinch() {
            var arr = [];
            pointers.forEach(function(v) {
                arr.push(v)
            });
            if (arr.length < 2) {
                pinch = null;
                return
            }
            var mx = (arr[0].x + arr[1].x) / 2;
            var my = (arr[0].y + arr[1].y) / 2;
            var dx = arr[1].x - arr[0].x;
            var dy = arr[1].y - arr[0].y;
            pinch = {
                d: Math.max(1, Math.sqrt(dx * dx + dy * dy)),
                z: target.z,
                wx: (mx - W / 2) / target.z + target.x,
                wy: (my - H / 2) / target.z + target.y
            }
        }

        function onPointerMove(e) {
            if (destroyed) return;
            var p = pointFromEvent(e);
            if (!pointers.has(e.pointerId)) {
                if (pointers.size === 0) updateHover(p.x, p.y);
                return
            }
            pointers.set(e.pointerId, {
                x: p.x,
                y: p.y
            });
            if (pointers.size >= 2) {
                if (!pinch) startPinch();
                if (pinch) {
                    var arr = [];
                    pointers.forEach(function(v) {
                        arr.push(v)
                    });
                    if (arr.length >= 2) {
                        var mx = (arr[0].x + arr[1].x) / 2;
                        var my = (arr[0].y + arr[1].y) / 2;
                        var dx = arr[1].x - arr[0].x;
                        var dy = arr[1].y - arr[0].y;
                        var dist = Math.max(1, Math.sqrt(dx * dx + dy * dy));
                        var nz = clamp(pinch.z * (dist / pinch.d), .15, 2.2);
                        target.z = nz;
                        target.x = pinch.wx - (mx - W / 2) / nz;
                        target.y = pinch.wy - (my - H / 2) / nz;
                        userMoved = true
                    }
                }
                downInfo = null;
                if (e.pointerType !== "mouse") {
                    try {
                        e.preventDefault()
                    } catch (err) {}
                }
            } else if (panStart) {
                var dxm = p.x - panStart.px;
                var dym = p.y - panStart.py;
                if (downInfo && Math.abs(p.x - downInfo.x) < 6 && Math.abs(p.y - downInfo.y) < 6) {}
                if (Math.abs(dxm) > .5 || Math.abs(dym) > .5) {
                    target.x = panStart.x - dxm / panStart.z;
                    target.y = panStart.y - dym / panStart.z;
                    userMoved = true;
                    canvas.style.cursor = "grabbing"
                }
                if (e.pointerType !== "mouse") {
                    try {
                        e.preventDefault()
                    } catch (err2) {}
                }
            }
        }

        function onPointerUp(e) {
            if (destroyed) return;
            var p = pointFromEvent(e);
            var click = downInfo && pointers.has(e.pointerId) && Math.abs(p.x - downInfo.x) < 6 && Math.abs(p.y - downInfo.y) < 6 && pointers.size === 1;
            pointers.delete(e.pointerId);
            try {
                canvas.releasePointerCapture(e.pointerId)
            } catch (err) {}
            if (pointers.size === 0) {
                downInfo = null;
                panStart = null;
                pinch = null;
                if (click) selectAt(p.x, p.y);
                updateHover(p.x, p.y)
            } else if (pointers.size === 1) {
                var only = null;
                pointers.forEach(function(v) {
                    only = v
                });
                if (only) {
                    panStart = {
                        x: target.x,
                        y: target.y,
                        z: target.z,
                        px: only.x,
                        py: only.y
                    }
                }
                downInfo = null;
                pinch = null
            }
        }

        function onPointerCancel(e) {
            pointers.delete(e.pointerId);
            panStart = null;
            pinch = null;
            downInfo = null;
            try {
                canvas.releasePointerCapture(e.pointerId)
            } catch (err) {}
            canvas.style.cursor = "grab"
        }

        function onWheel(e) {
            if (destroyed) return;
            try {
                e.preventDefault()
            } catch (err) {}
            var p = pointFromEvent(e);
            var delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? H : 1);
            var factor = Math.exp(-delta * .0016);
            factor = clamp(factor, .72, 1.38);
            zoomAt(p.x, p.y, factor)
        }

        function visibleAgentHits() {
            var out = [];
            for (var i = 0; i < rooms.length; i++) {
                var room = rooms[i];
                if (!roomVisible(room)) continue;
                for (var j = 0; j < room.agents.length; j++) {
                    var a = room.agents[j];
                    out.push({
                        type: "agent",
                        agentId: a.id,
                        workspaceId: room.id
                    })
                }
            }
            return out
        }

        function onKeyDown(e) {
            if (destroyed) return;
            if (typeof document !== "undefined" && document.activeElement !== canvas) return;
            if (e.metaKey || e.ctrlKey || e.altKey) return;
            var k = e.key;
            var handled = true;
            var step = 84 / target.z;
            if (k === "ArrowLeft") {
                target.x -= step;
                userMoved = true
            } else if (k === "ArrowRight") {
                target.x += step;
                userMoved = true
            } else if (k === "ArrowUp") {
                target.y -= step;
                userMoved = true
            } else if (k === "ArrowDown") {
                target.y += step;
                userMoved = true
            } else if (k === "+" || k === "=") {
                zoomAt(W / 2, H / 2, 1.2)
            } else if (k === "-" || k === "_") {
                zoomAt(W / 2, H / 2, 1 / 1.2)
            } else if (k === "0") {
                fitAllView(false)
            } else if (k === "[" || k === "]") {
                var list = visibleAgentHits();
                if (!list.length) {
                    selectedId = null;
                    emitSelect(null)
                } else {
                    var idx = -1;
                    for (var i = 0; i < list.length; i++) {
                        if (list[i].agentId === selectedId) {
                            idx = i;
                            break
                        }
                    }
                    if (idx < 0) idx = k === "]" ? 0 : list.length - 1;
                    else idx = (idx + (k === "]" ? 1 : -1) + list.length) % list.length;
                    selectedId = list[idx].agentId;
                    emitSelect(list[idx])
                }
            } else handled = false;
            if (handled) e.preventDefault()
        }

        function onVisibility() {
            lastFrame = 0
        }

        function onLeave() {
            if (pointers.size === 0) clearHover()
        }

        function frame(ts) {
            if (destroyed) return;
            rafId = requestAnimationFrame(frame);
            var t = typeof ts === "number" ? ts : nowMs();
            var hidden = typeof document !== "undefined" && document.hidden;
            if (hidden) {
                if (lastFrame && t - lastFrame < 66) return
            }
            var dt = lastTime ? (t - lastTime) / 1e3 : 0;
            lastTime = t;
            lastFrame = t;
            if (reduced) {
                view.x = target.x;
                view.y = target.y;
                view.z = target.z
            } else {
                view.x += (target.x - view.x) * .14;
                view.y += (target.y - view.y) * .14;
                view.z += (target.z - view.z) * .14;
                if (Math.abs(target.x - view.x) < .01) view.x = target.x;
                if (Math.abs(target.y - view.y) < .01) view.y = target.y;
                if (Math.abs(target.z - view.z) < 4e-4) view.z = target.z
            }
            updateAgents(t, dt);
            draw(t)
        }
        var ro = null;
        if (typeof ResizeObserver !== "undefined") {
            try {
                ro = new ResizeObserver(function() {
                    resize()
                });
                ro.observe(canvas)
            } catch (e) {
                ro = null
            }
        }
        window.addEventListener("resize", resize);
        if (typeof document !== "undefined") document.addEventListener("visibilitychange", onVisibility);
        canvas.addEventListener("pointerdown", onPointerDown);
        canvas.addEventListener("pointermove", onPointerMove);
        canvas.addEventListener("pointerup", onPointerUp);
        canvas.addEventListener("pointercancel", onPointerCancel);
        canvas.addEventListener("pointerleave", onLeave);
        canvas.addEventListener("wheel", onWheel, {
            passive: false
        });
        canvas.addEventListener("keydown", onKeyDown);
        resize();
        rafId = requestAnimationFrame(frame);
        return {
            setState,
            setSelectedAgent,
            fitAll: function() {
                if (!destroyed) fitAllView(false)
            },
            focusAgent: function(id, offsetY) {
                if (destroyed) return;
                var rec = agentById[String(id)];
                if (!rec) return;
                target.x = rec.room.ox + lx(rec.x, rec.y);
                target.y = rec.room.oy + ly(rec.x, rec.y) - 14;
                target.z = 1.45;
                if (typeof offsetY === "number" && offsetY !== 0) target.y -= offsetY / target.z;
                userMoved = true
            },
            focusWorkspace: function(id) {
                if (destroyed) return;
                var room = roomById[String(id)];
                if (!room) return;
                target.x = room.ox;
                target.y = room.oy + 8;
                target.z = 1.1;
                userMoved = true
            },
            setReducedMotion,
            setTheme,
            destroy: function() {
                if (destroyed) return;
                destroyed = true;
                if (rafId) cancelAnimationFrame(rafId);
                rafId = 0;
                if (ro) {
                    try {
                        ro.disconnect()
                    } catch (e) {}
                }
                window.removeEventListener("resize", resize);
                if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onVisibility);
                canvas.removeEventListener("pointerdown", onPointerDown);
                canvas.removeEventListener("pointermove", onPointerMove);
                canvas.removeEventListener("pointerup", onPointerUp);
                canvas.removeEventListener("pointercancel", onPointerCancel);
                canvas.removeEventListener("pointerleave", onLeave);
                canvas.removeEventListener("wheel", onWheel);
                canvas.removeEventListener("keydown", onKeyDown);
                canvas.style.touchAction = prevTouch;
                canvas.style.display = prevDisplay;
                canvas.style.cursor = prevCursor;
                canvas.style.background = prevBackground;
                canvas.style.maskImage = prevMask;
                canvas.style.webkitMaskImage = prevWebkitMask;
                if (prevTabIndex === null) canvas.removeAttribute("tabindex");
                else canvas.setAttribute("tabindex", prevTabIndex);
                for (var i = 0; i < rooms.length; i++) {
                    rooms[i].cache = null;
                    rooms[i].deskCache = null;
                    rooms[i].agents = [];
                    rooms[i].leavers = [];
                    rooms[i].render = []
                }
                rooms = [];
                roomById = Object.create(null);
                agentById = Object.create(null);
                pointers.clear()
            }
        }
    }
    window.IsoSpace = {
        create,
        registerTheme,
        getTheme
    }
})();