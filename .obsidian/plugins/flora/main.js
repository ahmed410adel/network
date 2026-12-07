"use strict";
/* Flora: a new look for Obsidian and living neural graphs. Built from src/ by build.js */
const obsidian = require("obsidian");
/* Язык интерфейса Flora: английский по умолчанию, русский — если Obsidian на русском.
   Глобальные помощники видны во всех файлах сборки (core.js идёт первым). */
function floraDetectLang() {
  try {
    const pick = (v) => (String(v || "").toLowerCase().startsWith("ru") ? "ru" : "en");
    if (typeof window !== "undefined" && window.FLORA_LANG_OVERRIDE) return pick(window.FLORA_LANG_OVERRIDE);
    // getLanguage() есть в Obsidian 1.8.7+; раньше язык лежал только в localStorage
    if (typeof obsidian !== "undefined" && typeof obsidian.getLanguage === "function") return pick(obsidian.getLanguage());
    return pick(window.localStorage.getItem("language")); // null/"" — английский Obsidian
  } catch {
    return "en";
  }
}
let FLORA_LANG = floraDetectLang();
// документ активного окна Obsidian (поддержка всплывающих окон); вне Obsidian — обычный документ
function floraDoc() { return typeof activeDocument !== "undefined" ? activeDocument : window.document; }
function L(ru, en) { return FLORA_LANG === "ru" ? ru : en; }
// plural(n, ["нейрон", "нейрона", "нейронов"], ["neuron", "neurons"])
function plural(n, ru, en) {
  if (FLORA_LANG !== "ru" && en) return Math.abs(n) === 1 ? en[0] : en[en.length - 1];
  const m10 = Math.abs(n) % 10, m100 = Math.abs(n) % 100;
  return ru[m10 === 1 && m100 !== 11 ? 0 : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? 1 : 2];
}
// когда появилась заметка: created/date в свойствах, дата в начале имени, дата создания или изменения файла
function floraBorn(f, cache) {
  const st = (f && f.stat) || {};
  let t = Math.min(st.ctime || Infinity, st.mtime || Infinity);
  const day = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || "")); return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : NaN; };
  const fm = cache && cache.frontmatter;
  for (const k of ["created", "date", "created_at", "Created"]) { const d = fm ? day(fm[k]) : NaN; if (d > 0 && d < t) t = d; }
  const dn = day(f && f.basename);
  if (dn > 0 && dn < t) t = dn;
  return t < Infinity ? t : 0;
}
function floraNum(n) { return Number(n).toLocaleString(FLORA_LANG === "ru" ? "ru-RU" : "en-US"); }
// значение, зависящее от языка: строится при первом обращении и заново после смены языка
function floraLazy(build) {
  let v, lang = null;
  return function () { if (lang !== FLORA_LANG) { v = build(); lang = FLORA_LANG; } return v; };
}

/* Загрузочный экран Flora: цветок из пяти стеклянных лепестков распускается,
   пока ткань собирается. floraLoader(host) → { set(text, progress), done() }. */
let floraLoaderSeq = 0;
function floraLoader(host) {
  const doc = host.ownerDocument || floraDoc();
  const NS = "http://www.w3.org/2000/svg";
  const svgEl = (tag, attrs, parent) => {
    const e = doc.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const div = (cls, parent) => { const e = doc.createElement("div"); e.className = cls; parent.appendChild(e); return e; };
  const root = div("ng-loader", host);
  root.setAttribute("role", "status");
  const stage = div("ng-loader-stage", root);
  const id = "flora-ld" + ++floraLoaderSeq;
  const svg = svgEl("svg", { viewBox: "0 0 256 256", class: "ng-loader-flower", "aria-hidden": "true" }, stage);
  const defs = svgEl("defs", {}, svg);
  const colors = [["#0a63ff", "#7fd6ff"], ["#ff8a00", "#ffdf8a"], ["#8a2cff", "#ebbcff"], ["#ff2d55", "#ffb0a3"], ["#12a650", "#a6f5bb"]];
  colors.forEach((c, i) => {
    const g = svgEl("linearGradient", { id: id + "p" + i, x1: "0", y1: "1", x2: "0", y2: "0" }, defs);
    svgEl("stop", { offset: "0.1", "stop-color": c[0] }, g);
    svgEl("stop", { offset: "1", "stop-color": c[1] }, g);
  });
  const halo = svgEl("radialGradient", { id: id + "h", cx: "0.5", cy: "0.5", r: "0.5" }, defs);
  svgEl("stop", { offset: "0", "stop-color": "#fff", "stop-opacity": "0.9" }, halo);
  svgEl("stop", { offset: "0.35", "stop-color": "#fff", "stop-opacity": "0.35" }, halo);
  svgEl("stop", { offset: "1", "stop-color": "#fff", "stop-opacity": "0" }, halo);
  const petals = svgEl("g", { class: "ng-loader-petals" }, svg);
  for (let i = 0; i < 5; i++) {
    const wrap = svgEl("g", { transform: "rotate(" + i * 72 + " 128 128)" }, petals);
    const p = svgEl("g", { class: "ng-loader-petal" }, wrap);
    p.style.setProperty("--i", String(i));
    svgEl("path", { d: "M128 134 C 94 118, 78 66, 108 34 Q 128 14, 148 34 C 178 66, 162 118, 128 134 Z", fill: "url(#" + id + "p" + i + ")" }, p);
    svgEl("path", { d: "M128 116 C 125 92, 125 64, 128 38", fill: "none", stroke: "#fff", "stroke-opacity": "0.55", "stroke-width": "2.4", "stroke-linecap": "round" }, p);
  }
  svgEl("circle", { cx: "128", cy: "128", r: "40", fill: "url(#" + id + "h)", class: "ng-loader-halo" }, svg);
  svgEl("circle", { cx: "128", cy: "128", r: "11", fill: "#fff", class: "ng-loader-core" }, svg);
  div("ng-loader-ripple", stage);
  const name = div("ng-loader-name", root);
  name.textContent = "Flora";
  const text = div("ng-loader-text", root);
  const bar = div("ng-loader-bar", root);
  const fill = div("ng-loader-fill", bar);
  let gone = false;
  return {
    set(t, progress) {
      if (gone) return;
      if (t != null && text.textContent !== t) text.textContent = t;
      if (progress == null) root.classList.remove("has-progress");
      else { root.classList.add("has-progress"); fill.style.setProperty("--p", String(Math.max(0, Math.min(1, progress)))); }
    },
    done() {
      if (gone) return;
      gone = true;
      root.classList.add("is-done");
      const win = doc.defaultView || window;
      win.setTimeout(() => root.remove(), 700);
    },
    remove() { gone = true; root.remove(); },
  };
}

/* Нейрограф — ядро: сборка графа + живой рендер (Canvas 2D).
   Без зависимостей. Используется и в плагине Obsidian, и в тестовой странице. */
const NG = (function () {
  "use strict";

  // Палитра флуоресцентных белков (приглушённая), как в микроскопии Brainbow
  const PALETTE = ["#8fe3a1", "#f2c56b", "#ff8a70", "#7ab8ff", "#e59be0", "#9fe6dc", "#d9b38c", "#c6e07a"];
  const ROOT_COLOR = "#d8d2c4";
  const UNRESOLVED_COLOR = "#59584f";
  const BG = "#050605";

  /* ------------------------------------------------------------------ */
  /* Сборка графа                                                        */
  /* ------------------------------------------------------------------ */
  function dirname(p) { const i = p.lastIndexOf("/"); return i < 0 ? "" : p.slice(0, i); }
  function basename(p) { const i = p.lastIndexOf("/"); return i < 0 ? p : p.slice(i + 1); }
  function stripExt(p) { return p.replace(/\.(md|canvas)$/i, ""); }
  function cardLabel(text) {
    const line = (text || "").split("\n").map((s) => s.trim()).find((s) => s && !/^-{3,}$/.test(s)) || "";
    const clean = line.replace(/!?\[\[([^\]|]+)(\|[^\]]+)?\]\]/g, "$1").replace(/[#*_`>~[\]]/g, "").trim();
    return clean.length > 34 ? clean.slice(0, 33) + "…" : clean || "…";
  }

  /**
   * opts: {
   *   files: string[]                    — все пути хранилища
   *   links: {src: {dst: count}}         — ссылки из заметок (dst "?имя" = несуществующая)
   *   canvases: {path: object}           — распарсенные .canvas
   *   resolve(link, fromPath) → path|null
   *   cards, unresolved, orphans: boolean
   * }
   */
  function buildGraph(o) {
    const nodes = new Map();
    const edges = new Map();
    const fileSet = new Set(o.files);
    const addNode = (id, kind, extra) => {
      if (nodes.has(id)) return nodes.get(id);
      let label, group;
      if (kind === "unresolved") { label = id.slice(1); group = "?"; }
      else { label = stripExt(basename(id)); group = dirname(id); }
      const n = Object.assign({ id, kind, label, group, path: kind === "unresolved" || kind === "card" ? null : id }, extra || {});
      nodes.set(id, n);
      return n;
    };
    const kindOf = (p) => (p.endsWith(".md") ? "note" : p.endsWith(".canvas") ? "canvas" : "attachment");
    const ekey = (a, b) => (a < b ? a + "\u0000" + b : b + "\u0000" + a);
    const addEdge = (a, b, w) => {
      if (!a || !b || a === b) return;
      const k = ekey(a, b);
      const e = edges.get(k);
      if (e) e.w += w || 1; else edges.set(k, { a, b, w: w || 1 });
    };
    const ensure = (p) => {
      if (!p) return null;
      if (p.startsWith("?")) { if (!o.unresolved) return null; addNode(p, "unresolved"); return p; }
      if (!fileSet.has(p)) return null;
      addNode(p, kindOf(p));
      return p;
    };

    for (const p of o.files) if (p.endsWith(".md") || p.endsWith(".canvas")) addNode(p, kindOf(p));

    for (const src in o.links) {
      if (!ensure(src)) continue;
      for (const dst in o.links[src]) addEdge(src, ensure(dst), o.links[src][dst]);
    }

    for (const cpath in o.canvases || {}) {
      const c = o.canvases[cpath];
      if (!c || !Array.isArray(c.nodes) || !fileSet.has(cpath)) continue;
      const idMap = {};
      for (const cn of c.nodes) {
        if (cn.type === "file" && cn.file) {
          const p = ensure(cn.file);
          if (p) { idMap[cn.id] = p; addEdge(cpath, p, 1); }
        } else if ((cn.type === "text" || cn.type === "link") && o.cards) {
          const id = cpath + "#" + cn.id;
          addNode(id, "card", { label: cn.type === "link" ? (cn.url || "").replace(/^https?:\/\//, "").slice(0, 34) : cardLabel(cn.text), group: dirname(cpath), parent: cpath });
          idMap[cn.id] = id;
          if (cn.text) for (const m of cn.text.matchAll(/\[\[([^\]|#]+)/g)) addEdge(id, ensure(o.resolve(m[1], cpath)), 1);
        }
      }
      // связи внутри холста
      const parent = {};
      const find = (x) => (parent[x] === undefined || parent[x] === x ? (parent[x] = x) : (parent[x] = find(parent[x])));
      const deg = {};
      for (const ce of c.edges || []) {
        const a = idMap[ce.fromNode], b = idMap[ce.toNode];
        if (!a || !b) continue;
        addEdge(a, b, 1);
        parent[find(a)] = find(b);
        deg[a] = (deg[a] || 0) + 1; deg[b] = (deg[b] || 0) + 1;
      }
      if (o.cards) {
        // каждую «островную» группу карточек цепляем к холсту одной связью
        const best = {};
        for (const k in idMap) {
          const id = idMap[k];
          if (!nodes.get(id) || nodes.get(id).kind !== "card") continue;
          const r = find(id);
          if (!best[r] || (deg[id] || 0) > (deg[best[r]] || 0)) best[r] = id;
        }
        const hasFile = {};
        for (const k in idMap) { const id = idMap[k]; if (nodes.get(id).kind !== "card") hasFile[find(id)] = true; }
        for (const r in best) if (!hasFile[r]) addEdge(cpath, best[r], 1);
      }
    }

    // степени
    const degOf = () => { const d = {}; for (const e of edges.values()) { d[e.a] = (d[e.a] || 0) + 1; d[e.b] = (d[e.b] || 0) + 1; } return d; };
    let deg = degOf();

    // Дендритное дерево: у «хабов» листья (картинки, карточки) собираются
    // на общих отростках по папкам — получается крона нейрона, а не ёжик.
    const arborize = (hubId, leafIds, level) => {
      const leaves = leafIds.slice().sort((p, q) => (nodes.get(p).group || "").localeCompare(nodes.get(q).group || "") || p.localeCompare(q));
      const CH = level === 0 ? 8 : 5;
      if (leaves.length <= CH + 3) return;
      const made = [];
      for (let i = 0; i < leaves.length; i += CH) {
        const chunk = leaves.slice(i, i + CH);
        if (chunk.length < 3 && made.length) { // хвост — к последней ветке
          const last = made[made.length - 1];
          for (const l of chunk) { const old = edges.get(ekey(hubId, l)); edges.delete(ekey(hubId, l)); addEdge(last, l, old ? old.w : 1); }
          continue;
        }
        const bid = hubId + "::" + level + ":" + i;
        addNode(bid, "branch", { label: "", group: nodes.get(chunk[0]).group, path: null });
        let w = 0;
        for (const l of chunk) { const old = edges.get(ekey(hubId, l)); edges.delete(ekey(hubId, l)); addEdge(bid, l, old ? old.w : 1); w += old ? old.w : 1; }
        addEdge(hubId, bid, w);
        made.push(bid);
      }
      if (made.length > 7) arborize(hubId, made, level + 1);
    };
    // листья каждой заметки собираем за один проход по связям, а не перебором всех связей для каждой заметки
    const leavesOf = new Map();
    for (const e of edges.values()) {
      if (deg[e.b] === 1) { const l = leavesOf.get(e.a); if (l) l.push(e.b); else leavesOf.set(e.a, [e.b]); }
      if (deg[e.a] === 1) { const l = leavesOf.get(e.b); if (l) l.push(e.a); else leavesOf.set(e.b, [e.a]); }
    }
    for (const n of [...nodes.values()]) {
      if (n.kind === "branch" || n.kind === "attachment") continue;
      const leaves = leavesOf.get(n.id);
      if (leaves && leaves.length > 11) arborize(n.id, leaves, 0);
    }
    deg = degOf();
    let list = [...nodes.values()];
    if (!o.orphans) list = list.filter((n) => deg[n.id]);
    // убираем пустые холсты без связей — они просто шум
    list = list.filter((n) => !(n.kind === "canvas" && !deg[n.id] && !o.orphans));
    const keep = new Set(list.map((n) => n.id));
    for (const n of list) n.deg = deg[n.id] || 0;

    // Когда клетка «родилась» — для таймлайна. Файлы берут своё время, карточки — время холста,
    // пустые ссылки и точки ветвления — время самого раннего соседа.
    if (o.times) {
      const byIdL = new Map(list.map((n) => [n.id, n]));
      const nb = new Map();
      for (const e of edges.values()) {
        if (!keep.has(e.a) || !keep.has(e.b)) continue;
        (nb.get(e.a) || nb.set(e.a, []).get(e.a)).push(e.b);
        (nb.get(e.b) || nb.set(e.b, []).get(e.b)).push(e.a);
      }
      for (const n of list) {
        const t = n.kind === "card" ? o.times[n.parent] : n.path ? o.times[n.path] : undefined;
        if (t != null) n.born = t;
      }
      const earliest = (n, skip) => {
        let t = Infinity;
        for (const id of nb.get(n.id) || []) { if (id === skip) continue; const m = byIdL.get(id); if (m && m.born != null && m.born < t) t = m.born; }
        return t;
      };
      for (const n of list) if (n.kind === "unresolved") { const t = earliest(n); if (t < Infinity) n.born = t; }
      // ветки — вместе с первым своим листом (сначала ветки нижнего уровня)
      const branches = list.filter((n) => n.kind === "branch");
      const lvl = (n) => +(n.id.slice(n.id.lastIndexOf("::") + 2).split(":")[0]) || 0;
      branches.sort((p, q) => lvl(p) - lvl(q));
      for (const n of branches) {
        const hub = n.id.slice(0, n.id.lastIndexOf("::"));
        const t = earliest(n, hub);
        const h = byIdL.get(hub);
        if (t < Infinity) n.born = h && h.born != null ? Math.max(t, h.born) : t;
      }
      let t0 = Infinity;
      for (const n of list) if (n.born != null && n.born < t0) t0 = n.born;
      for (const n of list) if (n.born == null) n.born = t0 < Infinity ? t0 : 0;
    }

    // цвета по папкам: самые большие группы получают первые цвета палитры
    const gcount = {};
    for (const n of list) if (n.group && n.group !== "?" && n.kind !== "branch") gcount[n.group] = (gcount[n.group] || 0) + 1;
    const groups = Object.keys(gcount).sort((a, b) => gcount[b] - gcount[a] || a.localeCompare(b));
    const gcolor = {};
    groups.forEach((g, i) => (gcolor[g] = PALETTE[i % PALETTE.length]));
    for (const n of list) n.color = n.kind === "unresolved" ? UNRESOLVED_COLOR : n.group ? gcolor[n.group] : ROOT_COLOR;

    return {
      nodes: list,
      edges: [...edges.values()].filter((e) => keep.has(e.a) && keep.has(e.b)),
      groups: groups.map((g) => ({ name: g, color: gcolor[g], count: gcount[g] })),
    };
  }

  /* ------------------------------------------------------------------ */
  /* Утилиты                                                             */
  /* ------------------------------------------------------------------ */
  function hexRgb(h) { const v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; }
  function rgbHex(c) { return "#" + ((1 << 24) | ((c[0] | 0) << 16) | ((c[1] | 0) << 8) | (c[2] | 0)).toString(16).slice(1); }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function rgba(c, a) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + a + ")"; }
  function rand(seed) { // детерминированный генератор, чтобы нейроны не «перерождались» при обновлении
    let s = 2166136261;
    for (let i = 0; i < seed.length; i++) s = Math.imul(s ^ seed.charCodeAt(i), 16777619);
    return function () { s = Math.imul(s ^ (s >>> 15), 2246822507); s = Math.imul(s ^ (s >>> 13), 3266489909); s ^= s >>> 16; return (s >>> 0) / 4294967296; };
  }

  /* ------------------------------------------------------------------ */
  /* Рендер                                                              */
  /* ------------------------------------------------------------------ */

  // сколько кадров рисовать: в покое — экономно, при взаимодействии — плавно
  const WARM_STEPS = 420; // шагов физики, чтобы новая ткань разложилась до показа

  function frameGate(self, now, busy, maxFps, doc) {
    let fps = busy ? 60 : (maxFps || 30);
    if (doc && typeof doc.hasFocus === "function" && !doc.hasFocus()) fps = Math.min(fps, 12);
    if (now - (self._lastFrame || 0) < 1000 / fps - 2) return false;
    self._lastFrame = now;
    return true;
  }

  class NeuralRenderer {
    constructor(canvas, opts) {
      this.c = canvas;
      this.ctx = canvas.getContext("2d");
      this.opts = Object.assign({ onOpen: null, onHover: null, labels: true, activity: 1, hud: true }, opts || {});
      this.nodes = []; this.edges = []; this.signals = [];
      this.byId = new Map();
      this.cam = { x: 0, y: 0, z: 1 };
      this.time = 0; this.alpha = 1; this.fade = 0;
      this.hover = null; this.hoverMix = 0; this.drag = null;
      this.sprites = new Map();
      this.fireLog = []; this.hz = 0;
      this.dpr = 1; this.w = 1; this.h = 1;
      this.frameMs = 8; this.lod = 2;
      this.rings = [];
      this._grain = this._makeGrain();
      // основной режим — WebGL2 (свечение, сглаживание); 2D-холст становится слоем подписей
      this.scene = null; this.glc = null;
      if (!this.opts.forceCanvas && canvas.parentElement) {
        const glc = (canvas.ownerDocument || floraDoc()).createElement("canvas");
        glc.className = "ng-gl";
        canvas.parentElement.insertBefore(glc, canvas);
        try {
          this.scene = new GLScene(glc);
          this.glc = glc;
          glc.addEventListener("webglcontextlost", (e) => { e.preventDefault(); this.scene = null; glc.remove(); this.glc = null; });
        } catch (err) {
          console.warn(L("Нейрограф: WebGL2 недоступен, включаю простой режим", "Neurograph: WebGL2 is not available, using the simple mode"), err);
          glc.remove();
        }
      }
      canvas.classList.add("ng-2d");
      this._bind();
      this.resize();
      this._last = performance.now();
      this._loop = this._loop.bind(this);
      this.raf = window.requestAnimationFrame(this._loop);
    }

    /* ---------- данные ---------- */
    setData(g) {
      const old = this.byId;
      this.byId = new Map();
      const groupsSeen = {};
      let gi = 0;
      for (const n of g.nodes) {
        const o = old.get(n.id);
        const R = rand(n.id);
        const node = Object.assign(n, {
          rgb: hexRgb(n.color),
          r: this._radius(n),
          x: o ? o.x : n.x || 0, y: o ? o.y : n.y || 0, vx: o ? o.vx : 0, vy: o ? o.vy : 0,
          phase: R() * Math.PI * 2,
          v: 0, flash: o ? o.flash : 0, refr: 0,
          rate: n.kind === "branch" ? 0 : 0.012 + 0.012 * Math.sqrt(n.deg),
          q: n.kind === "branch" ? 0.3 : (n.kind === "card" || n.kind === "attachment" || n.kind === "unresolved") ? (n.deg <= 1 ? 0.28 : 0.55) : 1 + 0.18 * Math.sqrt(n.deg),
          adj: [],
          seeded: !!o,
        });
        node.r0 = node.r;
        node.tv = o && o.tv != null ? o.tv : 1; // видимость в таймлайне: 0 — ещё не родилась
        node.shown = o ? o.shown : true;
        node.dend = this._dendrites(node, R);
        if (!(n.group in groupsSeen)) groupsSeen[n.group] = gi++;
        node.gi = groupsSeen[n.group];
        this.byId.set(n.id, node);
      }
      this.nodes = g.nodes;
      this.groups = g.groups || [];
      this.edges = [];
      for (const e of g.edges) {
        const a = this.byId.get(e.a), b = this.byId.get(e.b);
        if (!a || !b) continue;
        const R = rand(e.a + "|" + e.b);
        const edge = { a, b, w: e.w, phase: R() * 6.283, bend: (R() - 0.5) * 0.5, cx: 0, cy: 0, len: 1, idx: this.edges.length, tv: 1, on: true };
        // длина «отростка» чуть разная — кроны получаются неровными, живыми
        edge.lv = a.deg <= 1 || b.deg <= 1 ? 0.5 + R() * 1.3 : 0.85 + R() * 0.4;
        // толстый конец — у более крупного тела
        const big = a.kind === "branch" ? b : b.kind === "branch" ? a : a.r >= b.r ? a : b;
        edge.big = big;
        edge.taper = e.w >= 2 || a.kind === "branch" || b.kind === "branch" || Math.max(a.r, b.r) >= 7;
        edge.fromA = big === a;
        edge.w0 = Math.min(Math.max(big.r * 0.5, 0.9), 0.9 + 0.5 * Math.sqrt(e.w));
        edge.w1 = Math.max(0.45, edge.w0 * (b.kind === "branch" || a.kind === "branch" ? 0.55 : 0.3));
        // пружина: длина покоя, жёсткость и доля сдвига для каждого конца не меняются между кадрами
        edge.rest = (16 + 3.2 * (a.r + b.r) + (a.kind === "card" || b.kind === "card" ? 4 : 0)) * edge.lv;
        edge.k = a.kind === "branch" || b.kind === "branch" ? 0.75 : 0.9 / Math.min(a.deg || 1, b.deg || 1);
        edge.bias = (a.deg || 1) / ((a.deg || 1) + (b.deg || 1));
        this.edges.push(edge);
        a.adj.push(edge); b.adj.push(edge);
      }
      // засев позиций: группы по кругу, листья — рядом с соседом
      const ng = Math.max(1, gi);
      const ring = 110 * Math.sqrt(ng);
      const fresh = this.opts.external ? [] : this.nodes.filter((n) => !n.seeded);
      for (const n of fresh) {
        const R = rand("seed" + n.id);
        const ga = (n.gi / ng) * Math.PI * 2;
        const rr = 60 + R() * 220;
        const a = R() * Math.PI * 2;
        n.x = Math.cos(ga) * ring + Math.cos(a) * rr;
        n.y = Math.sin(ga) * ring + Math.sin(a) * rr;
      }
      const sorted = fresh.slice().sort((p, q) => p.deg - q.deg);
      for (const n of sorted) {
        if (n.deg > 2 || !n.adj.length) continue;
        const e = n.adj[0], o = e.a === n ? e.b : e.a;
        const R = rand("leaf" + n.id), a = R() * Math.PI * 2, d = 30 + R() * 60;
        n.x = o.x + Math.cos(a) * d; n.y = o.y + Math.sin(a) * d;
      }
      // новые клетки в уже разложенном графе появляются рядом со своими соседями
      if (fresh.length && fresh.length < this.nodes.length) {
        for (const n of fresh) {
          let sx = 0, sy = 0, k = 0;
          for (const e of n.adj) { const o = e.a === n ? e.b : e.a; if (o.seeded) { sx += o.x; sy += o.y; k++; } }
          if (!k) continue;
          const R = rand("near" + n.id), a = R() * Math.PI * 2, d = 24 + R() * 40;
          n.x = sx / k + Math.cos(a) * d; n.y = sy / k + Math.sin(a) * d;
        }
      }
      // старые импульсы переносим на новые связи
      const oldEdges = new Map();
      for (const e of this._prevEdges || []) oldEdges.set(e.a.id + "\u0000" + e.b.id, e);
      let same = !fresh.length && old.size === this.byId.size && oldEdges.size === this.edges.length;
      const edgeOf = new Map();
      for (const e of this.edges) {
        const k = e.a.id + "\u0000" + e.b.id;
        edgeOf.set(k, e);
        const pe = oldEdges.get(k);
        if (pe) { e.len = pe.len; e.cx = pe.cx; e.cy = pe.cy; e.tv = pe.tv; e.on = pe.on; } else same = false;
      }
      this.signals = this.signals.filter((s) => { const e = edgeOf.get(s.e.a.id + "\u0000" + s.e.b.id); if (!e) return false; s.e = e; s.src = this.byId.get(s.src.id) || s.src; return true; });
      this.rings = this.rings.filter((r) => { const n = this.byId.get(r.n.id); if (!n) return false; r.n = n; return true; });
      this._prevEdges = this.edges;
      // Граф не изменился (Obsidian просто пересчитал ссылки) — не трогаем физику,
      // иначе вся ткань вздрагивает после каждой правки заметки.
      if (!same) this.alpha = fresh.length === this.nodes.length ? 1 : Math.max(this.alpha, fresh.length ? 0.4 : 0.3);
      this._edgeBuckets();
      if (this.tl) this._tlIndex();
      if (!this.opts.external && fresh.length === this.nodes.length) {
        // Раскладка «с нуля» считается по кусочкам между кадрами, а не одним блоком:
        // Obsidian не замирает, а вид в это время может показать загрузочный экран.
        this.fade = 0;
        this._warm = this.nodes.length ? WARM_STEPS : 0;
        this._warmStep(this.opts.warmBudget || 14);
      } else if (this._warm) {
        this._warm = 0; this._warmDone();
      }
    }

    // сколько из раскладки уже готово: от 0 до 1
    get progress() { return this._warm ? 1 - this._warm / WARM_STEPS : 1; }
    get ready() { return !this._warm; }
    _warmStep(budget) {
      const t0 = performance.now();
      while (this._warm > 0) {
        this._physics();
        this._warm--;
        if ((this._warm & 3) === 0 && performance.now() - t0 > budget) break;
      }
      if (this.opts.onProgress) this.opts.onProgress(this.progress);
      if (!this._warm) this._warmDone();
    }
    _warmDone() {
      this._needFit = true;
      this.fit(true);
      if (this.opts.onReady) this.opts.onReady();
    }

    _radius(n) {
      const d = n.deg;
      switch (n.kind) {
        case "canvas": return Math.min(26, 4.5 + 1.15 * Math.sqrt(d));
        case "note": return Math.min(22, 3.2 + 1.35 * Math.sqrt(d));
        case "attachment": return 1.5 + 0.35 * Math.sqrt(d);
        case "card": return 1.7 + 0.45 * Math.sqrt(d);
        case "branch": return 1.1;
        case "tag": return 3 + 0.9 * Math.sqrt(d);
        default: return 1.6;
      }
    }

    _dendrites(n, R) {
      let count;
      if (n.kind === "note" || n.kind === "canvas") count = 4 + Math.min(7, Math.floor(Math.sqrt(n.deg) * 1.5));
      else if (n.kind === "card" || n.kind === "tag") count = R() < 0.5 ? 2 : 3;
      else if (n.kind === "attachment") count = R() < 0.6 ? 1 : 2;
      else count = 0;
      const out = [];
      const base = R() * Math.PI * 2;
      for (let i = 0; i < count; i++) {
        const ang = base + (i / count) * Math.PI * 2 + (R() - 0.5) * 1.1;
        const len = n.r * (2.2 + R() * 3.4) + (n.kind === "attachment" ? 3 : 0);
        out.push({
          ang, len, curl: (R() - 0.5) * 1.2, ph: R() * 6.283,
          fork: R() < 0.65 ? { at: 0.4 + R() * 0.35, da: (R() < 0.5 ? -1 : 1) * (0.35 + R() * 0.55), len: len * (0.3 + R() * 0.35) } : null,
          fork2: R() < 0.35 ? { at: 0.7 + R() * 0.2, da: (R() < 0.5 ? -1 : 1) * (0.3 + R() * 0.4), len: len * (0.2 + R() * 0.2) } : null,
        });
      }
      return out;
    }

    _edgeBuckets() {
      // связи группируем по цвету и толщине: толстые «стволы» к веткам, тонкие — к листьям
      const b = new Map();
      for (const e of this.edges) {
        const src = e.a.kind === "branch" && e.b.kind !== "branch" ? e.b : e.a;
        const wc = e.w <= 1 ? 0 : e.w <= 4 ? 1 : e.w <= 12 ? 2 : 3;
        const key = src.color + "|" + wc;
        if (!b.has(key)) b.set(key, { rgb: hexRgb(src.color), W: [0.7, 1.1, 1.8, 2.8][wc], list: [] });
        b.get(key).list.push(e);
      }
      this.buckets = b;
    }

    // сужающийся отросток вдоль кривой Безье: от толстого тела к тонкому концу
    _taper(ctx, e, px) {
      const A = e.fromA ? e.a : e.b, B = e.fromA ? e.b : e.a;
      const cx = e.cx, cy = e.cy;
      const N = e.len * this.cam.z > 60 ? 10 : 5;
      const minW = 0.45 * px;
      const L = [], Rr = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N, iu = 1 - u;
        const x = iu * iu * A.x + 2 * iu * u * cx + u * u * B.x;
        const y = iu * iu * A.y + 2 * iu * u * cy + u * u * B.y;
        let tx = 2 * iu * (cx - A.x) + 2 * u * (B.x - cx), ty = 2 * iu * (cy - A.y) + 2 * u * (B.y - cy);
        const tl = Math.sqrt(tx * tx + ty * ty) || 1;
        tx /= tl; ty /= tl;
        // быстро сужается у тела, потом почти ровный
        const k = Math.pow(u, 0.6);
        const hw = Math.max(minW, e.w0 + (e.w1 - e.w0) * k) / 2;
        L.push(x - ty * hw, y + tx * hw); Rr.push(x + ty * hw, y - tx * hw);
      }
      ctx.moveTo(L[0], L[1]);
      for (let i = 2; i < L.length; i += 2) ctx.lineTo(L[i], L[i + 1]);
      for (let i = Rr.length - 2; i >= 0; i -= 2) ctx.lineTo(Rr[i], Rr[i + 1]);
      ctx.closePath();
    }

    /* ---------- физика (как d3-force, с Barnes–Hut) ---------- */
    // Квадродерево живёт в типизированных массивах и переиспользуется между кадрами:
    // ни одного нового объекта за кадр, поэтому физика в несколько раз быстрее и не дёргает сборщик мусора.
    _pool(N) {
      let P = this._pp;
      if (!P || P.cap < N) {
        const cap = Math.max(64, Math.ceil(N * 1.5));
        P = this._pp = { cap, X: new Float64Array(cap), Y: new Float64Array(cap), Q: new Float64Array(cap), next: new Int32Array(cap), stack: new Int32Array(64 * 4 + 16), ccap: 0 };
      }
      if (P.ccap < N * 3 + 16) this._cells(P, N * 3 + 16);
      return P;
    }
    _cells(P, cap) {
      const grow = (A, T) => { const B = new T(cap); if (A) B.set(A.subarray(0, Math.min(A.length, cap))); return B; };
      P.OX = grow(P.OX, Float64Array); P.OY = grow(P.OY, Float64Array); P.S = grow(P.S, Float64Array);
      P.M = grow(P.M, Float64Array); P.CX = grow(P.CX, Float64Array); P.CY = grow(P.CY, Float64Array);
      P.kid = grow(P.kid, Int32Array); P.head = grow(P.head, Int32Array);
      P.ccap = cap;
    }
    _physics(half) {
      const nodes = this.nodes, N = nodes.length, alpha = this.alpha;
      if (!N) return;
      const P = this._pool(N);
      const X = P.X, Y = P.Y, Q = P.Q, next = P.next;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (let i = 0; i < N; i++) {
        const n = nodes[i], x = n.x, y = n.y;
        X[i] = x; Y[i] = y; Q[i] = n.q;
        if (x < minX) minX = x; if (y < minY) minY = y; if (x > maxX) maxX = x; if (y > maxY) maxY = y;
      }
      // квадродерево
      let count = 1;
      P.OX[0] = minX; P.OY[0] = minY; P.S[0] = Math.max(maxX - minX, maxY - minY) + 1; P.kid[0] = -1; P.head[0] = -1;
      for (let i = 0; i < N; i++) {
        let c = 0, depth = 0;
        for (;;) {
          if (P.kid[c] < 0) {
            const h0 = P.head[c];
            if (h0 < 0) { P.head[c] = i; next[i] = -1; break; }
            if (depth > 18) { next[i] = h0; P.head[c] = i; break; } // совпавшие точки — в одну ячейку
            if (count + 4 > P.ccap) this._cells(P, P.ccap * 2);
            const h = P.S[c] / 2, k = count;
            count += 4;
            for (let j = 0; j < 4; j++) {
              P.OX[k + j] = P.OX[c] + (j & 1 ? h : 0); P.OY[k + j] = P.OY[c] + (j & 2 ? h : 0);
              P.S[k + j] = h; P.kid[k + j] = -1; P.head[k + j] = -1;
            }
            P.kid[c] = k; P.head[c] = -1;
            const oi = k + (X[h0] >= P.OX[c] + h ? 1 : 0) + (Y[h0] >= P.OY[c] + h ? 2 : 0);
            P.head[oi] = h0; next[h0] = -1;
          }
          const h = P.S[c] / 2;
          c = P.kid[c] + (X[i] >= P.OX[c] + h ? 1 : 0) + (Y[i] >= P.OY[c] + h ? 2 : 0);
          depth++;
        }
      }
      const S = P.S, M = P.M, CX = P.CX, CY = P.CY, kid = P.kid, head = P.head;
      // массы снизу вверх: дети всегда записаны после родителя
      for (let c = count - 1; c >= 0; c--) {
        const k = kid[c];
        let m = 0, cx = 0, cy = 0;
        if (k >= 0) {
          for (let j = k; j < k + 4; j++) { const mj = M[j]; m += mj; cx += CX[j] * mj; cy += CY[j] * mj; }
        } else {
          for (let j = head[c]; j >= 0; j = next[j]) { m += Q[j]; cx += X[j] * Q[j]; cy += Y[j] * Q[j]; }
        }
        M[c] = m; CX[c] = m ? cx / m : 0; CY[c] = m ? cy / m : 0;
      }
      // Отталкивание действует до 900 px и плавно сходит на нет к 1100 px.
      // Раньше оно обрывалось на 900 px скачком: когда центр массы дальней группы
      // пересекал границу, клетка получала толчок, и нейроны мелко тряслись.
      const STR = -32, theta2 = 0.81, cut0 = 900 * 900, cut1 = 1100 * 1100, cutK = 1 / (cut1 - cut0);
      if (P.stack.length < count) P.stack = new Int32Array(count + 16);
      const stack = P.stack;
      for (let i = 0; i < N; i++) {
        const n = nodes[i], xi = X[i], yi = Y[i], k0 = STR * Q[i] * alpha;
        let fx = 0, fy = 0, sp = 0;
        stack[sp++] = 0;
        while (sp) {
          const c = stack[--sp];
          const mc = M[c];
          if (!mc) continue;
          let dx = CX[c] - xi, dy = CY[c] - yi, d2 = dx * dx + dy * dy;
          const k = kid[c];
          if (k >= 0) {
            if (S[c] * S[c] > theta2 * d2) { stack[sp++] = k; stack[sp++] = k + 1; stack[sp++] = k + 2; stack[sp++] = k + 3; continue; }
            if (d2 >= cut1) continue;
            if (d2 < 1) { dx = Math.cos(n.phase) * 0.5; dy = Math.sin(n.phase) * 0.5; d2 = 1; }
            const fall = d2 > cut0 ? (cut1 - d2) * cutK : 1;
            if (d2 < 25) d2 = Math.sqrt(25 * d2);
            const f = (k0 * mc * fall) / d2;
            fx += dx * f; fy += dy * f;
          } else {
            if (d2 >= cut1 && head[c] !== i) continue;
            for (let j = head[c]; j >= 0; j = next[j]) {
              if (j === i) continue;
              dx = X[j] - xi; dy = Y[j] - yi; d2 = dx * dx + dy * dy;
              if (d2 >= cut1) continue;
              // совпавшие точки расталкиваем в постоянную сторону, без случайного дрожания
              if (d2 < 1) { dx = Math.cos(n.phase) * 0.5; dy = Math.sin(n.phase) * 0.5; d2 = 1; }
              const fall = d2 > cut0 ? (cut1 - d2) * cutK : 1;
              if (d2 < 25) d2 = Math.sqrt(25 * d2);
              const f = (k0 * Q[j] * fall) / d2;
              fx += dx * f; fy += dy * f;
            }
          }
        }
        n.vx += fx; n.vy += fy;
      }
      // пружины
      for (const e of this.edges) {
        const a = e.a, b = e.b;
        let dx = b.x + b.vx - a.x - a.vx, dy = b.y + b.vy - a.y - a.vy;
        let l = Math.sqrt(dx * dx + dy * dy) || 1;
        l = ((l - e.rest) / l) * alpha * e.k;
        dx *= l; dy *= l;
        const bias = e.bias;
        b.vx -= dx * bias; b.vy -= dy * bias;
        a.vx += dx * (1 - bias); a.vy += dy * (1 - bias);
      }
      // гравитация к центру + «дыхание»
      const t = this.time;
      for (const n of nodes) {
        const g = n.deg ? 0.02 : 0.045;
        n.vx -= n.x * g * alpha; n.vy -= n.y * g * alpha;
        n.vx += Math.sin(t * 0.37 + n.phase) * 0.012;
        n.vy += Math.cos(t * 0.31 + n.phase * 1.3) * 0.012;
      }
      // half — когда физика считается через кадр: вторую половину шага сделает _glide(),
      // и клетки плывут ровно, а не прыгают раз в два кадра
      const step = half ? 0.5 : 1;
      for (const n of nodes) {
        if (this.drag && this.drag.node === n) { n.vx = n.vy = 0; continue; }
        n.vx *= 0.6; n.vy *= 0.6;
        const sp = n.vx * n.vx + n.vy * n.vy;
        if (sp > 400) { const k = 20 / Math.sqrt(sp); n.vx *= k; n.vy *= k; }
        n.x += n.vx * step; n.y += n.vy * step;
      }
      this.alpha += (0.035 - this.alpha) * 0.007;
    }
    _glide() {
      for (const n of this.nodes) {
        if (this.drag && this.drag.node === n) continue;
        n.x += n.vx * 0.5; n.y += n.vy * 0.5;
      }
    }

    /* ---------- таймлайн: хранилище прорастает заметка за заметкой ---------- */
    // Шкала идёт по порядку рождения заметок, а не по календарю: ткань растёт ровно,
    // без долгих пустых пауз, а дата под шкалой показывает, когда это было.
    timeline(on) {
      if (!on) {
        this.tl = null;
        for (const n of this.nodes) { n.tv = 1; n.shown = true; }
        for (const e of this.edges) { e.tv = 1; e.on = true; }
        return;
      }
      this.tl = { p: 0, playing: true, speed: 1, last: -1 };
      for (const n of this.nodes) { n.tv = 0; n.shown = false; }
      for (const e of this.edges) { e.tv = 0; e.on = false; }
      this._tlIndex();
      this.signals = []; this.rings = [];
    }
    _tlIndex() {
      const tl = this.tl;
      const B = this.nodes.filter((n) => n.kind !== "branch").map((n) => n.born || 0).sort((a, b) => a - b);
      tl.B = B;
      // вся история за 15–60 секунд на скорости ×1
      tl.dur = Math.max(15, Math.min(60, B.length * 0.05));
    }
    // момент времени, до которого клетки уже родились, при положении шкалы p (0…1)
    tlTime(p) {
      const B = this.tl ? this.tl.B : null;
      if (!B || !B.length) return 0;
      const k = Math.round(p * B.length);
      return k > 0 ? B[Math.min(B.length, k) - 1] : B[0] - 1;
    }
    // положение шкалы для даты (обратное к tlTime): доля клеток, родившихся не позже t
    tlPos(t) {
      const B = this.tl ? this.tl.B : null;
      if (!B || !B.length) return 0;
      let lo = 0, hi = B.length;
      while (lo < hi) { const m = (lo + hi) >> 1; if (B[m] <= t) lo = m + 1; else hi = m; }
      return lo / B.length;
    }
    tlSeek(p) { if (this.tl) { this.tl.p = Math.max(0, Math.min(1, p)); this.tl.seeking = true; } }
    _timeline(dt) {
      const tl = this.tl;
      if (!tl) return;
      if (tl.playing) {
        tl.p = Math.min(1, tl.p + (dt * tl.speed) / tl.dur);
        if (tl.p >= 1) tl.playing = false;
      }
      const T = this.tlTime(tl.p);
      tl.t = T;
      // при перемотке клетки появляются тихо, при проигрывании — вспыхивают
      let bursts = tl.playing && !tl.seeking ? 4 : 0;
      tl.seeking = false;
      for (const n of this.nodes) {
        const on = n.born <= T;
        if (on && !n.shown) {
          n.shown = true;
          if (bursts > 0 && n.kind !== "branch") { bursts--; n.tv = Math.max(n.tv, 0.05); (tl.newborn = tl.newborn || []).push(n); }
        } else if (!on && n.shown) n.shown = false;
        n.tv = on ? Math.min(1, n.tv + dt * 1.7) : Math.max(0, n.tv - dt * 5);
      }
      for (const e of this.edges) {
        e.on = e.a.shown && e.b.shown;
        // связь растёт от старшей клетки к младшей
        if (e.on && e.tv === 0) e.fromOld = (e.a.born || 0) <= (e.b.born || 0);
        e.tv = e.on ? Math.min(1, e.tv + dt * (e.a.tv > 0.6 && e.b.tv > 0.6 ? 1.6 : 0)) : Math.max(0, e.tv - dt * 5);
      }
      if (tl.newborn) { for (const n of tl.newborn) this.fire(n, null, true); tl.newborn = null; }
      if (this.opts.onTimeline) this.opts.onTimeline(tl);
    }

    /* ---------- нервная активность ---------- */
    fire(n, from, strong) {
      if (n.refr > 0 && !strong) return;
      n.flash = 1; n.v = 0;
      n.refr = 1.4 + Math.random() * 1.2;
      this.fireLog.push(this.time);
      if (n.r >= 3 && this.rings.length < 60) this.rings.push({ n, t: 0 });
      if (this.signals.length > 420) return;
      const out = n.adj.filter((e) => e !== from && e.on);
      if (!out.length) return;
      const want = n.kind === "branch" ? out.length * 0.75 : strong ? Math.min(out.length, 6 + Math.sqrt(out.length) * 1.5) : Math.min(out.length, 1 + Math.sqrt(out.length) * 0.9);
      const p = want / out.length;
      for (const e of out) {
        if (Math.random() > p) continue;
        const forward = e.a === n;
        this.signals.push({ e, fwd: forward, t: 0, sp: 110 + Math.random() * 90, src: n });
      }
    }

    _activity(dt) {
      const act = this.opts.activity;
      for (const n of this.nodes) {
        n.flash *= Math.exp(-dt * 2.6);
        n.v *= Math.exp(-dt * 1.1);
        if (n.refr > 0) n.refr -= dt;
        if (act > 0 && n.shown && Math.random() < n.rate * act * dt) this.fire(n, null);
      }
      for (let i = this.signals.length - 1; i >= 0; i--) {
        const s = this.signals[i];
        s.t += (s.sp * dt) / s.e.len;
        if (s.t >= 1) {
          this.signals.splice(i, 1);
          const tgt = s.fwd ? s.e.b : s.e.a;
          if (!s.e.on) continue;
          tgt.v += 0.62 + 0.08 * Math.min(4, s.e.w) + (tgt.deg <= 2 ? 0.4 : 0);
          tgt.flash = Math.max(tgt.flash, 0.35);
          if (tgt.v >= 1) this.fire(tgt, s.e);
        }
      }
      for (const r of this.rings) r.t += dt;
      this.rings = this.rings.filter((r) => r.t < 1.3);
      while (this.fireLog.length && this.fireLog[0] < this.time - 2) this.fireLog.shift();
      this.hz += (this.fireLog.length / 2 - this.hz) * Math.min(1, dt * 2);
    }

    /* ---------- камера ---------- */
    fit(instant) {
      if (!this.nodes.length) return;
      if (this.w < 60 || this.h < 60) { this._needFit = true; return; }
      this._needFit = false;
      const xs = this.nodes.map((n) => n.x).sort((a, b) => a - b);
      const ys = this.nodes.map((n) => n.y).sort((a, b) => a - b);
      const q = (arr, p) => arr[Math.min(arr.length - 1, Math.max(0, Math.floor(arr.length * p)))];
      const x0 = q(xs, 0.04), x1 = q(xs, 0.96), y0 = q(ys, 0.04), y1 = q(ys, 0.96);
      const availW = this.w * (1 - Math.abs(this.opts.fitShift || 0) * 2);
      const z = Math.min(availW / (x1 - x0 + 160), this.h / (y1 - y0 + 160), 2.5);
      const target = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: Math.max(0.05, Math.min(this.opts.maxFitZoom || 2.5, z)) };
      // сдвиг кадра: граф правее, слева место под текст (используется в шапке дня)
      if (this.opts.fitShift) target.x -= (this.w * this.opts.fitShift) / target.z;
      if (instant) this.cam = target; else this.camTarget = target;
    }
    toWorld(sx, sy) { return { x: (sx - this.w / 2) / this.cam.z + this.cam.x, y: (sy - this.h / 2) / this.cam.z + this.cam.y }; }

    /* ---------- ввод ---------- */
    _bind() {
      const c = this.c;
      this._h = {
        down: (ev) => {
          c.setPointerCapture && c.setPointerCapture(ev.pointerId);
          const p = this._pt(ev), n = this._hit(p.x, p.y);
          this.drag = { node: n, sx: p.x, sy: p.y, cx: this.cam.x, cy: this.cam.y, moved: false };
          this.camTarget = null;
          if (n) this.alpha = Math.max(this.alpha, 0.25);
        },
        move: (ev) => {
          const p = this._pt(ev);
          if (this.drag) {
            const dx = p.x - this.drag.sx, dy = p.y - this.drag.sy;
            if (Math.abs(dx) + Math.abs(dy) > 3) this.drag.moved = true;
            if (this.drag.node) {
              const w = this.toWorld(p.x, p.y);
              this.drag.node.x = w.x; this.drag.node.y = w.y;
              this.alpha = Math.max(this.alpha, 0.2);
            } else {
              this.cam.x = this.drag.cx - dx / this.cam.z;
              this.cam.y = this.drag.cy - dy / this.cam.z;
            }
            return;
          }
          const n = this._hit(p.x, p.y);
          if (n !== this.hover) {
            this.hover = n;
            c.classList.toggle("is-pointing", !!n);
            if (n) this.fire(n, null, true);
            this.opts.onHover && this.opts.onHover(n, ev);
          }
        },
        up: (ev) => {
          const d = this.drag;
          this.drag = null;
          if (d && !d.moved && d.node) {
            if (d.node.path && this.opts.onOpen) this.opts.onOpen(d.node, ev);
            else this.fire(d.node, null, true);
          }
        },
        leave: () => { if (!this.drag) { this.hover = null; this.opts.onHover && this.opts.onHover(null); } },
        wheel: (ev) => {
          ev.preventDefault();
          this.camTarget = null;
          const p = this._pt(ev);
          const before = this.toWorld(p.x, p.y);
          const k = Math.exp(-ev.deltaY * (ev.ctrlKey ? 0.01 : 0.0015));
          this.cam.z = Math.min(8, Math.max(0.03, this.cam.z * k));
          const after = this.toWorld(p.x, p.y);
          this.cam.x += before.x - after.x; this.cam.y += before.y - after.y;
        },
        dbl: () => this.fit(false),
      };
      if (this.opts.external) {
        c.classList.add("ng-passive"); // ввод остаётся у обычного графа Obsidian
      } else {
        c.addEventListener("pointerdown", this._h.down);
        c.addEventListener("pointermove", this._h.move);
        c.addEventListener("pointerup", this._h.up);
        c.addEventListener("pointerleave", this._h.leave);
        if (!this.opts.noWheel) c.addEventListener("wheel", this._h.wheel, { passive: false });
        c.addEventListener("dblclick", this._h.dbl);
        c.classList.add("ng-interactive");
      }
      if (typeof ResizeObserver !== "undefined") { this._ro = new ResizeObserver(() => this.resize()); this._ro.observe(c.parentElement || c); }
    }
    _pt(ev) { const r = this.c.getBoundingClientRect(); return { x: ev.clientX - r.left, y: ev.clientY - r.top }; }
    _hit(sx, sy) {
      const w = this.toWorld(sx, sy);
      let best = null, bd = Infinity;
      const minR = 7 / this.cam.z;
      for (const n of this.nodes) {
        if (n.kind === "branch" || n.tv < 0.5) continue;
        const dx = n.x - w.x, dy = n.y - w.y, d = Math.sqrt(dx * dx + dy * dy);
        const lim = Math.max(n.r * 1.4, minR);
        if (d < lim && d - lim < bd) { bd = d - lim; best = n; }
      }
      return best;
    }
    resize() {
      const p = this.c.parentElement || this.c;
      const w = Math.max(1, p.clientWidth), h = Math.max(1, p.clientHeight);
      this.dpr = Math.min(2, window.devicePixelRatio || 1);
      this.w = w; this.h = h;
      this.c.width = Math.round(w * this.dpr); this.c.height = Math.round(h * this.dpr);
      this.c.style.width = w + "px"; this.c.style.height = h + "px";
      if (this.scene) this.scene.resize(w, h, Math.min(this.opts.renderScale || 1.5, window.devicePixelRatio || 1));
      this._vig = null;
      if (this._needFit) this.fit(true);
    }
    destroy() {
      this._destroyed = true;
      window.cancelAnimationFrame(this.raf);
      const c = this.c, h = this._h;
      c.removeEventListener("pointerdown", h.down); c.removeEventListener("pointermove", h.move);
      c.removeEventListener("pointerup", h.up); c.removeEventListener("pointerleave", h.leave);
      c.removeEventListener("wheel", h.wheel); c.removeEventListener("dblclick", h.dbl);
      this._ro && this._ro.disconnect();
      if (this.scene) { this.scene.dispose(); this.scene = null; }
      if (this.glc) { this.glc.remove(); this.glc = null; }
    }

    /* ---------- спрайты ---------- */
    _sprite(color, kind) {
      const key = color + kind;
      let s = this.sprites.get(key);
      if (s) return s;
      const S = 64;
      s = floraDoc().createElement("canvas"); s.width = s.height = S;
      const g = s.getContext("2d");
      const c = typeof color === "string" ? hexRgb(color) : color;
      const gr = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
      if (kind === "halo") {
        gr.addColorStop(0, rgba(c, 1)); gr.addColorStop(0.25, rgba(c, 0.45)); gr.addColorStop(0.6, rgba(c, 0.1)); gr.addColorStop(1, rgba(c, 0));
      } else { // мягкое облако ткани
        gr.addColorStop(0, rgba(c, 0.6)); gr.addColorStop(0.5, rgba(c, 0.18)); gr.addColorStop(1, rgba(c, 0));
      }
      g.fillStyle = gr; g.fillRect(0, 0, S, S);
      this.sprites.set(key, s);
      return s;
    }
    _makeGrain() {
      const S = 160, c = floraDoc().createElement("canvas");
      c.width = c.height = S;
      const g = c.getContext("2d"), d = g.createImageData(S, S);
      for (let i = 0; i < d.data.length; i += 4) {
        const v = Math.random() * 255;
        d.data[i] = v; d.data[i + 1] = v; d.data[i + 2] = v; d.data[i + 3] = 255;
      }
      g.putImageData(d, 0, 0);
      return c;
    }

    /* ---------- кадр ---------- */
    _loop(now) {
      if (this._destroyed) return;
      this.raf = window.requestAnimationFrame(this._loop);
      if (!this.c.isConnected || this.c.offsetParent === null) { this._last = now; return; }
      if (this.opts.pauseOffscreen) { // встроенная полоса: не рисуем, когда уехала за экран
        const rc = this.c.getBoundingClientRect(), vh = (this.c.ownerDocument.defaultView || window).innerHeight;
        if (rc.bottom < 0 || rc.top > vh) { this._last = now; return; }
      }
      if (this.opts.external) {
        this.opts.sync(this);
        if (this._destroyed) return;
      }
      if (this._warm) { this._warmStep(12); this._last = now; return; }
      const cam = this.cam;
      const moved = cam.x !== this._pcx || cam.y !== this._pcy || cam.z !== this._pcz;
      this._pcx = cam.x; this._pcy = cam.y; this._pcz = cam.z;
      const busy = moved || !!this.drag || !!this.hover || !!this.camTarget || !!(this.tl && this.tl.playing);
      if (!frameGate(this, now, busy, this.opts.maxFps, this.c.ownerDocument)) return;
      const dt = Math.min(0.05, (now - this._last) / 1000);
      this._last = now;
      this.time += dt;
      const t0 = performance.now();
      const n = this.nodes.length;
      if (!this.opts.external) {
        // большой граф: силы считаем через кадр, а движение делим пополам между кадрами
        if (n < 1600) this._physics();
        else if ((this._tick = (this._tick || 0) + 1) % 2 === 0) this._physics(true);
        else this._glide();
      }
      this._timeline(dt);
      this._activity(dt);
      if (this.camTarget) {
        const k = 1 - Math.exp(-dt * 6);
        this.cam.x += (this.camTarget.x - this.cam.x) * k;
        this.cam.y += (this.camTarget.y - this.cam.y) * k;
        this.cam.z += (this.camTarget.z - this.cam.z) * k;
        // долетели: и масштаб, и положение (сдвиг без смены масштаба тоже должен доехать)
        if (Math.abs(this.camTarget.z - this.cam.z) < 0.001 && Math.hypot(this.camTarget.x - this.cam.x, this.camTarget.y - this.cam.y) * this.cam.z < 0.5) this.camTarget = null;
      }
      if (!this.hold) this.fade = Math.min(1, this.fade + dt * 1.6);
      this.hoverMix += ((this.hover ? 1 : 0) - this.hoverMix) * Math.min(1, dt * 8);
      if (this.scene) this._drawGL(); else this._draw();
      this.frameMs = this.frameMs * 0.95 + (performance.now() - t0) * 0.05;
      this.lod = this.frameMs > 22 ? 0 : this.frameMs > 14 ? 1 : 2;
    }

    // изгиб и покачивание связей (общая часть для обоих режимов)
    _curves() {
      const t = this.time;
      for (const e of this.edges) {
        const a = e.a, b = e.b;
        const dx = b.x - a.x, dy = b.y - a.y;
        const len = Math.sqrt(dx * dx + dy * dy) || 1;
        e.len = len;
        const sway = e.bend + Math.sin(t * 0.55 + e.phase) * 0.07;
        e.cx = (a.x + b.x) / 2 - dy * sway * 0.5;
        e.cy = (a.y + b.y) / 2 + dx * sway * 0.5;
      }
    }

    _drawGL() {
      this._curves();
      const hv = this.hover;
      this._related = hv ? new Set(hv.adj.map((e) => (e.a === hv ? e.b : e.a)).concat([hv])) : null;
      const allN = this.nodes, allE = this.edges;
      if (this.tl) { this.nodes = allN.filter((n) => n.tv > 0); this.edges = allE.filter((e) => e.tv > 0); }
      try {
        this.scene.render(this);
        const ctx = this.ctx;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, this.c.width, this.c.height);
        ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = 1;
        if (this.opts.labels) this._labels(ctx, this._related);
        this._overlay(ctx, true);
      } finally { this.nodes = allN; this.edges = allE; }
    }

    _draw() {
      const ctx = this.ctx, dpr = this.dpr, cam = this.cam, z = cam.z, t = this.time;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.fillStyle = BG;
      ctx.fillRect(0, 0, this.c.width, this.c.height);

      ctx.setTransform(dpr * z, 0, 0, dpr * z, dpr * (this.w / 2 - cam.x * z), dpr * (this.h / 2 - cam.y * z));
      const hv = this.hover, hm = this.hoverMix;
      const related = hv ? new Set(hv.adj.map((e) => (e.a === hv ? e.b : e.a)).concat([hv])) : null;
      const dimOf = (nd) => (related && !related.has(nd) ? 1 - 0.75 * hm : 1);
      const fade = this.fade;
      const px = 1 / z; // 1 экранный пиксель в мировых единицах
      // видимая область
      const vw = this.w / z / 2 + 60, vh = this.h / z / 2 + 60;
      const vis = (x, y, m) => Math.abs(x - cam.x) < vw + m && Math.abs(y - cam.y) < vh + m;

      ctx.globalCompositeOperation = "lighter";

      // 1. «ткань» — мягкое свечение, которое сливается в плотных скоплениях
      if (this.lod > 0) {
        for (const n of this.nodes) {
          if (n.kind === "branch") continue;
          const R = n.kind === "attachment" || n.kind === "card" ? 22 : 38 + 7 * Math.sqrt(n.deg);
          if (!vis(n.x, n.y, R)) continue;
          ctx.globalAlpha = (0.075 + 0.1 * n.flash) * fade * dimOf(n);
          ctx.drawImage(this._sprite(n.color, "tissue"), n.x - R, n.y - R, R * 2, R * 2);
        }
      }

      // 2. аксоны/связи — изогнутые, медленно колышутся
      ctx.globalAlpha = 1;
      for (const e of this.edges) {
        const a = e.a, b = e.b;
        const dx = b.x - a.x, dy = b.y - a.y;
        const len = Math.sqrt(dx * dx + dy * dy) || 1;
        e.len = len;
        const sway = e.bend + Math.sin(t * 0.55 + e.phase) * 0.07;
        e.cx = (a.x + b.x) / 2 - (dy / len) * len * sway * 0.5;
        e.cy = (a.y + b.y) / 2 + (dx / len) * len * sway * 0.5;
      }
      ctx.lineCap = "round";
      const dimE = related ? 1 - 0.8 * hm : 1;
      const skipE = (e) => (hv && (e.a === hv || e.b === hv)) || !vis((e.a.x + e.b.x) / 2, (e.a.y + e.b.y) / 2, e.len / 2);
      for (const bucket of this.buckets.values()) {
        const c = bucket.rgb, list = bucket.list, W = bucket.W;
        // толстые отростки — сужающиеся «дендриты» (заливка)
        ctx.beginPath();
        let anyT = false;
        for (const e of list) {
          if (!e.taper || skipE(e)) continue;
          this._taper(ctx, e, px);
          anyT = true;
        }
        if (anyT) { ctx.fillStyle = rgba(c, 0.4 * fade * dimE); ctx.fill(); }
        // тонкие связи — линии + мягкий ореол
        for (let pass = 0; pass < (this.lod > 1 ? 2 : 1); pass++) {
          ctx.beginPath();
          let any = false;
          for (const e of list) {
            if (e.taper || skipE(e)) continue;
            ctx.moveTo(e.a.x, e.a.y);
            ctx.quadraticCurveTo(e.cx, e.cy, e.b.x, e.b.y);
            any = true;
          }
          if (!any) continue;
          if (pass === 0) { ctx.lineWidth = Math.max(W, 0.8 * px); ctx.strokeStyle = rgba(c, 0.55 * fade * dimE); }
          else { ctx.lineWidth = Math.max(W * 4, 3 * px); ctx.strokeStyle = rgba(c, 0.06 * fade * dimE); }
          ctx.stroke();
        }
      }
      if (hv) {
        for (const e of hv.adj) {
          ctx.beginPath();
          ctx.moveTo(e.a.x, e.a.y);
          ctx.quadraticCurveTo(e.cx, e.cy, e.b.x, e.b.y);
          ctx.lineWidth = Math.max(1.4, 1.2 * px);
          ctx.strokeStyle = rgba(mix(hv.rgb, [255, 248, 230], 0.3), 0.75 * hm);
          ctx.stroke();
        }
      }

      // 3. дендриты
      ctx.globalAlpha = 1;
      if (this.lod > 0) {
        const byColor = new Map();
        for (const n of this.nodes) {
          if (!n.dend.length || n.r * z < 1.2) continue;
          if (!vis(n.x, n.y, n.r * 8)) continue;
          if (!byColor.has(n.color)) byColor.set(n.color, []);
          byColor.get(n.color).push(n);
        }
        for (const [color, list] of byColor) {
          const c = hexRgb(color);
          ctx.beginPath();
          for (const n of list) {
            for (const d of n.dend) {
              const a = d.ang + Math.sin(t * 0.8 + d.ph) * 0.09;
              const L = d.len * (1 + 0.06 * Math.sin(t * 1.1 + d.ph));
              const sx = n.x + Math.cos(a) * n.r * 0.9, sy = n.y + Math.sin(a) * n.r * 0.9;
              const ex = n.x + Math.cos(a + d.curl * 0.35) * (n.r + L), ey = n.y + Math.sin(a + d.curl * 0.35) * (n.r + L);
              const mx = n.x + Math.cos(a + d.curl) * (n.r + L * 0.55), my = n.y + Math.sin(a + d.curl) * (n.r + L * 0.55);
              ctx.moveTo(sx, sy); ctx.quadraticCurveTo(mx, my, ex, ey);
              for (const f of [d.fork, d.fork2]) {
                if (!f) continue;
                const u = f.at, iu = 1 - u;
                const fx = iu * iu * sx + 2 * iu * u * mx + u * u * ex, fy = iu * iu * sy + 2 * iu * u * my + u * u * ey;
                const fa = a + d.curl * 0.5 + f.da + Math.sin(t * 0.9 + d.ph + 1) * 0.12;
                ctx.moveTo(fx, fy);
                ctx.quadraticCurveTo(fx + Math.cos(fa - f.da * 0.4) * f.len * 0.5, fy + Math.sin(fa - f.da * 0.4) * f.len * 0.5, fx + Math.cos(fa) * f.len, fy + Math.sin(fa) * f.len);
              }
            }
          }
          ctx.lineWidth = Math.max(0.55, 0.7 * px);
          ctx.strokeStyle = rgba(c, 0.5 * fade * (related ? 1 - 0.7 * hm : 1));
          ctx.stroke();
        }
      }

      // 4. сигналы (потенциалы действия)
      const white = [255, 246, 226];
      for (const s of this.signals) {
        const e = s.e;
        if (!vis(e.cx, e.cy, e.len)) continue;
        const A = s.fwd ? e.a : e.b, B = s.fwd ? e.b : e.a;
        const spr = this._sprite(A.sigHex || (A.sigHex = rgbHex(mix(A.rgb, white, 0.55))), "halo");
        for (let k = 0; k < 7; k++) {
          const u = s.t - k * 0.022 * (120 / Math.max(40, e.len)) * 1.6;
          if (u < 0) break;
          const iu = 1 - u;
          const x = iu * iu * A.x + 2 * iu * u * e.cx + u * u * B.x;
          const y = iu * iu * A.y + 2 * iu * u * e.cy + u * u * B.y;
          const size = Math.max(2.2 * px, 2.6) * (1 - k * 0.11) * 2.2;
          ctx.globalAlpha = (k === 0 ? 0.95 : 0.5 * (1 - k / 7)) * fade * dimOf(B);
          ctx.drawImage(spr, x - size, y - size, size * 2, size * 2);
        }
      }

      // 5. тела нейронов
      for (const n of this.nodes) {
        if (!vis(n.x, n.y, n.r * 6)) continue;
        const dim = dimOf(n) * fade;
        const fl = n.flash;
        if (n.kind === "branch") { // точка ветвления — маленькое утолщение
          ctx.globalCompositeOperation = "lighter";
          ctx.globalAlpha = (0.35 + 0.6 * fl) * dim;
          const hr = 4 + 6 * fl;
          ctx.drawImage(this._sprite(n.color, "halo"), n.x - hr, n.y - hr, hr * 2, hr * 2);
          continue;
        }
        const hr = n.r * (3.2 + 2.5 * fl);
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = (0.38 + 0.6 * fl) * dim;
        ctx.drawImage(this._sprite(n.color, "halo"), n.x - hr, n.y - hr, hr * 2, hr * 2);

        ctx.globalCompositeOperation = "source-over";
        const sr = n.r * z;
        const body = mix(n.rgb, [255, 250, 238], 0.15 + 0.7 * fl);
        ctx.fillStyle = rgba(body, (0.92) * dim);
        ctx.beginPath();
        if (sr > 4 && this.lod > 0) {
          const P = 14;
          for (let i = 0; i <= P; i++) {
            const a = (i / P) * Math.PI * 2;
            const rr = n.r * (1 + 0.07 * Math.sin(a * 3 + t * 1.3 + n.phase) + 0.05 * Math.sin(a * 5 - t * 0.9 + n.phase * 2));
            const x = n.x + Math.cos(a) * rr, y = n.y + Math.sin(a) * rr;
            i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
          }
        } else ctx.arc(n.x, n.y, Math.max(n.r, 0.9 * px), 0, Math.PI * 2);
        ctx.fill();
        if (sr > 3.5) { // ядро
          ctx.fillStyle = rgba(mix(n.rgb, [5, 6, 5], 0.45 - 0.3 * fl), 0.7 * dim);
          ctx.beginPath();
          ctx.arc(n.x + Math.sin(t * 0.5 + n.phase) * n.r * 0.06, n.y + Math.cos(t * 0.4 + n.phase) * n.r * 0.06, n.r * 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 6. экранный слой: подписи, HUD, виньетка, зерно
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      if (this.opts.labels) this._labels(ctx, related);
      this._overlay(ctx);
    }

    _labels(ctx, related) {
      const z = this.cam.z, rects = [];
      const cand = [];
      for (const n of this.nodes) {
        const sr = n.r * z;
        let a = 0;
        if (n.kind === "branch") continue;
        if (related && related.has(n)) a = n === this.hover ? 1 : 0.85 * this.hoverMix;
        else if (n.kind === "note" || n.kind === "canvas") a = Math.min(1, Math.max(0, (sr - 3.2) / 3)) * 0.75;
        else if (z > 2.2 && n.kind !== "branch") a = Math.min(0.55, (z - 2.2) * 0.4);
        if (related && !related.has(n)) a *= 1 - 0.8 * this.hoverMix;
        if (a < 0.04) continue;
        const sx = (n.x - this.cam.x) * z + this.w / 2, sy = (n.y - this.cam.y) * z + this.h / 2;
        if (sx < -100 || sx > this.w + 100 || sy < -30 || sy > this.h + 30) continue;
        cand.push({ n, a, sx, sy, pr: (n === this.hover ? 1e6 : 0) + (related && related.has(n) ? 1e5 : 0) + n.r });
      }
      cand.sort((p, q) => q.pr - p.pr);
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const FONT = '"Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif';
      let shown = 0;
      for (const c of cand) {
        if (shown > 70) break;
        const big = c.n === this.hover;
        ctx.font = (big ? "600 13px " : "500 12px ") + FONT;
        const text = c.n.label;
        // ширина подписи не меняется — меряем один раз на клетку
        let tw = big ? c.n._tw13 : c.n._tw12;
        if (tw === undefined) { tw = ctx.measureText(text).width; if (big) c.n._tw13 = tw; else c.n._tw12 = tw; }
        const ph = big ? 22 : 19;
        const y = c.sy + c.n.r * z + 6 + ph / 2;
        const r = { x: c.sx - tw / 2 - 8, y: y - ph / 2, w: tw + 16, h: ph };
        if (!big && rects.some((q) => r.x < q.x + q.w && r.x + r.w > q.x && r.y < q.y + q.h && r.y + r.h > q.y)) continue;
        rects.push(r);
        ctx.globalAlpha = c.a * this.fade * c.n.tv;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(r.x, r.y, r.w, r.h, ph / 2); else ctx.rect(r.x, r.y, r.w, r.h);
        ctx.fillStyle = big ? "rgba(255, 255, 255, 0.92)" : "rgba(18, 18, 22, 0.66)";
        ctx.fill();
        if (!big) { ctx.strokeStyle = "rgba(255, 255, 255, 0.08)"; ctx.lineWidth = 1; ctx.stroke(); }
        ctx.fillStyle = big ? "#000000" : "rgba(255, 255, 255, 0.88)";
        ctx.fillText(text, c.sx, y + 0.5);
        shown++;
      }
      ctx.globalAlpha = 1;
    }

    _overlay(ctx, glMode) {
      const w = this.w, h = this.h;
      if (glMode) return this._hud(ctx);
      // виньетка как у окуляра
      if (!this._vig) {
        const v = floraDoc().createElement("canvas");
        v.width = Math.ceil(w); v.height = Math.ceil(h);
        const g = v.getContext("2d");
        const R = Math.hypot(w, h) / 2;
        const gr = g.createRadialGradient(w / 2, h / 2, R * 0.35, w / 2, h / 2, R);
        gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0,0.78)");
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        this._vig = v;
      }
      ctx.drawImage(this._vig, 0, 0, w, h);
      this._hud(ctx);
    }

    _hud(ctx) {
      if (!this.opts.hud) return;
      // одна капсула: живая точка + «1 018 нейронов  1 214 связей  70 Гц»
      const parts = [
        [floraNum(this.nodes.length), plural(this.nodes.length, ["нейрон", "нейрона", "нейронов"], ["neuron", "neurons"])],
        [floraNum(this.edges.length), plural(this.edges.length, ["связь", "связи", "связей"], ["link", "links"])],
        [floraNum(Math.round(this.hz)), L("Гц", "Hz")],
      ];
      const FONT = '"Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif';
      const boldF = "600 12.5px " + FONT, regF = "400 12.5px " + FONT;
      let w = 30;
      for (const [n, l] of parts) { ctx.font = boldF; w += ctx.measureText(n).width + 4; ctx.font = regF; w += ctx.measureText(l).width + 16; }
      w -= 4;
      const x = 14, y = 12, h = 30;
      ctx.save();
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, y, w, h, h / 2); else ctx.rect(x, y, w, h);
      ctx.fillStyle = "rgba(22, 22, 26, 0.72)";
      ctx.fill();
      ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
      ctx.lineWidth = 1;
      ctx.stroke();
      // живая точка: пульсирует в такт активности
      const pulse = 0.5 + 0.5 * Math.sin(this.time * (2 + Math.min(8, this.hz / 10)));
      ctx.beginPath(); ctx.arc(x + 15, y + h / 2, 3.5 + pulse * 1.2, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(48, 209, 88, " + (0.55 + 0.45 * pulse) + ")";
      ctx.shadowColor = "rgba(48, 209, 88, 0.8)"; ctx.shadowBlur = 8 * pulse;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.textBaseline = "middle"; ctx.textAlign = "left";
      let cx = x + 28;
      for (const [n, l] of parts) {
        ctx.font = boldF; ctx.fillStyle = "rgba(255, 255, 255, 0.95)"; ctx.fillText(n, cx, y + h / 2 + 0.5); cx += ctx.measureText(n).width + 4;
        ctx.font = regF; ctx.fillStyle = "rgba(235, 235, 245, 0.6)"; ctx.fillText(l, cx, y + h / 2 + 0.5); cx += ctx.measureText(l).width + 16;
      }
      ctx.restore();
    }
  }

  /* ------------------------------------------------------------------ */
  /* WebGL2-сцена: сглаженные живые отростки, тела клеток, свечение      */
  /* ------------------------------------------------------------------ */
  function toLin(c) { return [Math.pow(c[0] / 255, 2.2), Math.pow(c[1] / 255, 2.2), Math.pow(c[2] / 255, 2.2)]; }

  const VIEW_HEAD = `#version 300 es
  uniform vec3 u_cam; uniform vec2 u_view;
  vec4 toClip(vec2 w){ vec2 s=(w-u_cam.xy)*u_cam.z; return vec4(s.x/(u_view.x*0.5), -s.y/(u_view.y*0.5), 0.0, 1.0); }
  `;
  const SHADERS = {
    lineV: VIEW_HEAD + `
    layout(location=0) in vec2 a_pos; layout(location=1) in vec3 a_w; layout(location=2) in vec4 a_c;
    out float v_side; out float v_hw; out float v_ext; out vec3 v_col; out float v_int;
    void main(){ gl_Position=toClip(a_pos); v_side=a_w.x; v_hw=a_w.y; v_ext=a_w.z; v_col=a_c.rgb; v_int=a_c.a; }`,
    lineF: `#version 300 es
    precision highp float;
    in float v_side; in float v_hw; in float v_ext; in vec3 v_col; in float v_int;
    out vec4 o;
    void main(){
      float d = abs(v_side) * v_ext;
      float core = 1.0 - smoothstep(v_hw - 0.55, v_hw + 0.55, d);
      float inner = 1.0 - smoothstep(0.0, v_hw + 0.5, d);          // ярче по оси отростка
      float g = max(d - v_hw, 0.0) / max(v_ext - v_hw, 0.001);
      float halo = exp(-g * g * 6.0) * 0.2;
      o = vec4(v_col * v_int * (core * (0.75 + 0.45 * inner) + halo), 0.0);
    }`,
    pointV: VIEW_HEAD + `
    layout(location=0) in vec2 a_q; layout(location=1) in vec3 a_p; layout(location=2) in vec4 a_c; layout(location=3) in float a_k;
    out vec2 v_uv; out vec3 v_c; out float v_i; out float v_k;
    void main(){ gl_Position=toClip(a_p.xy + a_q * a_p.z); v_uv=a_q; v_c=a_c.rgb; v_i=a_c.a; v_k=a_k; }`,
    pointF: `#version 300 es
    precision highp float;
    in vec2 v_uv; in vec3 v_c; in float v_i; in float v_k; out vec4 o;
    void main(){
      float d = length(v_uv);
      if (d > 1.0) discard;
      float a;
      if (v_k < 0.5) a = exp(-d * d * 6.0);                                   // мягкая точка
      else if (v_k < 1.5) a = exp(-pow((d - 0.8) / 0.09, 2.0));               // кольцо (волна кальция)
      else if (v_k < 2.5) a = (1.0 - smoothstep(0.55, 1.0, d)) * (0.6 + 0.4 * smoothstep(0.3, 0.8, d)); // боке
      else a = exp(-d * d * 2.4) * (1.0 - smoothstep(0.72, 1.0, d));         // туманность: широкое мягкое облако
      o = vec4(v_c * v_i * a, 0.0);
    }`,
    somaV: VIEW_HEAD + `
    layout(location=0) in vec2 a_q; layout(location=1) in vec4 a_p; layout(location=2) in vec4 a_c; layout(location=3) in vec2 a_m;
    out vec2 v_uv; out float v_r; out float v_q; out vec3 v_col; out float v_fl; out float v_ph; out float v_dim;
    void main(){ gl_Position=toClip(a_p.xy + a_q * a_p.z * a_p.w); v_uv=a_q; v_r=a_p.z; v_q=a_p.w; v_col=a_c.rgb; v_fl=a_c.a; v_ph=a_m.x; v_dim=a_m.y; }`,
    somaF: `#version 300 es
    precision highp float;
    in vec2 v_uv; in float v_r; in float v_q; in vec3 v_col; in float v_fl; in float v_ph; in float v_dim;
    uniform float u_time; uniform float u_px;
    out vec4 o;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
      return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y); }
    void main(){
      float qd = length(v_uv);
      if (qd > 1.0) discard;
      float win = 1.0 - smoothstep(0.55, 1.0, qd);   // плавное затухание к краю заготовки
      vec2 p = v_uv * v_r * v_q;
      float d = length(p);
      float a = atan(p.y, p.x);
      float t = u_time;
      // живая мембрана: несколько медленных волн по контуру
      float wob = 1.0 + 0.075*sin(3.0*a + t*1.1 + v_ph) + 0.045*sin(5.0*a - t*0.8 + v_ph*2.0)
                + 0.03*sin(2.0*a + t*0.55 + v_ph*3.0) + 0.02*sin(8.0*a - t*1.7 + v_ph);
      float R = v_r * wob;
      float aa = u_px * 1.1;
      float body = 1.0 - smoothstep(R - aa, R + aa, d);
      float x = clamp(d / R, 0.0, 1.0);
      float rim = smoothstep(0.5, 1.0, x);
      float gran = noise(p / v_r * 4.5 + v_ph * 7.0 + t * 0.12) * 0.6 + noise(p / v_r * 11.0 - v_ph * 3.0 - t * 0.07) * 0.4;
      vec2 nc = vec2(sin(t*0.45+v_ph), cos(t*0.37+v_ph)) * v_r * 0.07 + vec2(0.1, -0.06) * v_r;
      float nr = v_r * 0.36;
      float dn = length(p - nc);
      float nuc = 1.0 - smoothstep(nr - aa, nr + aa, dn);
      float nucEdge = smoothstep(nr * 0.6, nr, dn) * nuc;
      float nucleolus = 1.0 - smoothstep(nr*0.3 - aa, nr*0.3 + aa, length(p - nc - vec2(0.32, -0.22) * nr));
      float bright = 0.5 + 0.8 * rim + 0.3 * (gran - 0.5);
      bright *= 1.0 - nuc * 0.62;
      bright += nucEdge * 0.25 + nucleolus * 0.55;
      vec3 col = v_col * bright * body;
      col += vec3(1.0, 0.96, 0.86) * v_fl * 2.6 * body * (0.55 + 0.45 * (1.0 - nuc));
      float outside = max(d - R, 0.0);
      float halo = exp(-outside / (v_r * 0.55 + 2.5 * u_px)) * (0.1 + 1.9 * v_fl);
      col += v_col * halo * (1.0 - body) * win;
      o = vec4(col * v_dim, body * 0.94 * v_dim);
    }`,
    fsV: `#version 300 es
    out vec2 v_uv;
    void main(){ vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)); v_uv = p; gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }`,
    downF: `#version 300 es
    precision highp float;
    in vec2 v_uv; uniform sampler2D u_src; uniform vec2 u_texel; uniform float u_thresh; out vec4 o;
    vec3 s(vec2 off){ return texture(u_src, v_uv + u_texel * off).rgb; }
    void main(){
      vec3 r = s(vec2(0,0)) * 0.125
        + (s(vec2(-2,-2)) + s(vec2(2,-2)) + s(vec2(-2,2)) + s(vec2(2,2))) * 0.03125
        + (s(vec2(0,-2)) + s(vec2(-2,0)) + s(vec2(2,0)) + s(vec2(0,2))) * 0.0625
        + (s(vec2(-1,-1)) + s(vec2(1,-1)) + s(vec2(-1,1)) + s(vec2(1,1))) * 0.125;
      if (u_thresh > 0.0) { float l = max(r.r, max(r.g, r.b)); r *= max(l - u_thresh, 0.0) / max(l, 1e-4); }
      o = vec4(r, 1.0);
    }`,
    upF: `#version 300 es
    precision highp float;
    in vec2 v_uv; uniform sampler2D u_src; uniform vec2 u_texel; out vec4 o;
    vec3 s(vec2 off){ return texture(u_src, v_uv + u_texel * off).rgb; }
    void main(){
      vec3 r = s(vec2(0,0)) * 4.0
        + (s(vec2(-1,0)) + s(vec2(1,0)) + s(vec2(0,-1)) + s(vec2(0,1))) * 2.0
        + (s(vec2(-1,-1)) + s(vec2(1,-1)) + s(vec2(-1,1)) + s(vec2(1,1)));
      o = vec4(r / 16.0, 1.0);
    }`,
    compF: `#version 300 es
    precision highp float;
    in vec2 v_uv; uniform sampler2D u_scene; uniform sampler2D u_bloom; uniform vec2 u_res; uniform float u_time; uniform float u_bloomK; uniform float u_exp; uniform float u_ca;
    out vec4 o;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 c = v_uv - 0.5;
      float r2 = dot(c, c);
      vec2 off = c * r2 * u_ca;                       // лёгкая хроматическая аберрация объектива
      vec3 col;
      col.r = texture(u_scene, v_uv - off).r;
      col.g = texture(u_scene, v_uv).g;
      col.b = texture(u_scene, v_uv + off).b;
      col += texture(u_bloom, v_uv).rgb * u_bloomK;
      col += vec3(0.0035, 0.0048, 0.004) * (1.0 - smoothstep(0.0, 0.45, r2));   // подсветка поля зрения
      col *= 1.0 - smoothstep(0.12, 0.7, r2) * 0.8;                               // виньетка окуляра
      col = aces(col * u_exp);
      col = pow(col, vec3(1.0 / 2.2));
      // неподвижный дизеринг: убирает ступеньки на плавных тёмных градиентах, не мерцает
      vec2 fp = gl_FragCoord.xy;
      col += (hash(fp) + hash(fp + vec2(17.31, 41.7)) - 1.0) / 255.0;
      o = vec4(col, 1.0);
    }`,
  };

  // таблицы степеней: те же числа, что Math.pow, только посчитанные один раз
  const powRow = (M, p) => { const a = new Float64Array(M + 1); for (let i = 0; i <= M; i++) a[i] = Math.pow(1 - i / M, p); return a; };
  const POW085_10 = powRow(10, 0.85), POW085_5 = powRow(5, 0.85), POW08_5 = powRow(5, 0.8);
  const POW06 = new Map();
  function powTable(N, fwd) {
    const key = fwd ? N : -N;
    let a = POW06.get(key);
    if (!a) { a = new Float64Array(N + 1); for (let i = 0; i <= N; i++) { const u = i / N; a[i] = Math.pow(fwd ? u : 1 - u, 0.6); } POW06.set(key, a); }
    return a;
  }

  class PointBatch {
    constructor(gl, quad) {
      this.gl = gl; this.n = 0; this.data = new Float32Array(8 * 2048);
      this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      this.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
      gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW); this.cap = this.data.byteLength;
      const S = 32;
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, S, 0); gl.vertexAttribDivisor(1, 1);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, S, 12); gl.vertexAttribDivisor(2, 1);
      gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 1, gl.FLOAT, false, S, 28); gl.vertexAttribDivisor(3, 1);
      gl.bindVertexArray(null);
    }
    add(x, y, size, c, inten, kind) {
      if ((this.n + 1) * 8 > this.data.length) { const d = new Float32Array(this.data.length * 2); d.set(this.data); this.data = d; }
      const f = this.data, o = this.n * 8;
      f[o] = x; f[o + 1] = y; f[o + 2] = size; f[o + 3] = c[0]; f[o + 4] = c[1]; f[o + 5] = c[2]; f[o + 6] = inten; f[o + 7] = kind;
      this.n++;
    }
    draw() {
      if (!this.n) return;
      const gl = this.gl;
      gl.bindVertexArray(this.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
      if (this.data.byteLength > this.cap) { gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW); this.cap = this.data.byteLength; }
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.n * 8);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.n);
    }
  }

  class GLScene {
    constructor(canvas) {
      const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: "high-performance" });
      if (!gl) throw new Error(L("WebGL2 недоступен", "WebGL2 is not available"));
      this.gl = gl; this.canvas = canvas;
      this.hdr = !!gl.getExtension("EXT_color_buffer_float");
      this.pLine = this._prog(SHADERS.lineV, SHADERS.lineF);
      this.pPoint = this._prog(SHADERS.pointV, SHADERS.pointF);
      this.pSoma = this._prog(SHADERS.somaV, SHADERS.somaF);
      this.pDown = this._prog(SHADERS.fsV, SHADERS.downF);
      this.pUp = this._prog(SHADERS.fsV, SHADERS.upF);
      this.pComp = this._prog(SHADERS.fsV, SHADERS.compF);

      this.quad = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

      // линии (полосы треугольников)
      this.lineData = new Float32Array(9 * 32768); this.lineN = 0;
      this.vaoLine = gl.createVertexArray(); gl.bindVertexArray(this.vaoLine);
      this.bLine = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bLine);
      gl.bufferData(gl.ARRAY_BUFFER, this.lineData.byteLength, gl.DYNAMIC_DRAW); this.lineCap = this.lineData.byteLength;
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 36, 0);
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 36, 8);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 36, 20);

      // тела клеток
      this.somaData = new Float32Array(10 * 1024); this.somaN = 0;
      this.vaoSoma = gl.createVertexArray(); gl.bindVertexArray(this.vaoSoma);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      this.bSoma = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bSoma);
      gl.bufferData(gl.ARRAY_BUFFER, this.somaData.byteLength, gl.DYNAMIC_DRAW); this.somaCap = this.somaData.byteLength;
      gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 40, 0); gl.vertexAttribDivisor(1, 1);
      gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 40, 16); gl.vertexAttribDivisor(2, 1);
      gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, 40, 32); gl.vertexAttribDivisor(3, 1);
      gl.bindVertexArray(null);

      this.back = new PointBatch(gl, this.quad);
      this.front = new PointBatch(gl, this.quad);
      this.vaoFs = gl.createVertexArray();

      // временные массивы для построения полос
      const M = 64;
      this.SX = new Float32Array(M); this.SY = new Float32Array(M); this.SW = new Float32Array(M);
      this.SR = new Float32Array(M); this.SG = new Float32Array(M); this.SB = new Float32Array(M); this.SI = new Float32Array(M);

      // частицы в жидкости и размытые клетки на других глубинах (боке)
      const R = rand("dust");
      this.dust = [];
      for (let i = 0; i < 260; i++) this.dust.push({ x: R(), y: R(), s: 0.6 + R() * 1.4, ph: R() * 6.28, par: 0.35 + R() * 0.4, b: 0.08 + R() * 0.2 });
      this.bokeh = [];
      for (let i = 0; i < 34; i++) this.bokeh.push({ x: R(), y: R(), s: 18 + R() * 60, ph: R() * 6.28, par: 0.06 + R() * 0.18, c: toLin(hexRgb(PALETTE[(R() * PALETTE.length) | 0])), b: 0.002 + R() * 0.005 });
      this.w = 1; this.h = 1; this.dpr = 1; this.targets = null;
    }

    _prog(vs, fs) {
      const gl = this.gl;
      const mk = (type, src) => {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
        return s;
      };
      const p = gl.createProgram();
      gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
      return { p, u };
    }

    _target(w, h) {
      const gl = this.gl;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (this.hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (!ok && this.hdr) { gl.deleteTexture(tex); gl.deleteFramebuffer(fbo); this.hdr = false; return this._target(w, h); }
      return { tex, fbo, w, h };
    }

    _free() {
      if (!this.targets) return;
      const gl = this.gl;
      for (const t of [this.targets.scene].concat(this.targets.mips)) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo); }
      this.targets = null;
    }

    resize(w, h, dpr) {
      this.w = w; this.h = h; this.dpr = dpr;
      const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
      this.canvas.width = W; this.canvas.height = H;
      this.canvas.style.width = w + "px"; this.canvas.style.height = h + "px";
      this._free();
      const mips = [];
      let mw = W >> 1, mh = H >> 1;
      while (mips.length < 6 && mw >= 4 && mh >= 4) { mips.push(this._target(mw, mh)); mw >>= 1; mh >>= 1; }
      this.targets = { scene: this._target(W, H), mips };
    }

    dispose() { this._free(); const ext = this.gl.getExtension("WEBGL_lose_context"); ext && ext.loseContext(); }

    /* --- построение геометрии --- */
    // полоса по точкам SX/SY с полутолщиной SW (мир), цветом и яркостью
    _strip(n, z) {
      if (n < 2) return;
      const SX = this.SX, SY = this.SY, SW = this.SW, SR = this.SR, SG = this.SG, SB = this.SB, SI = this.SI;
      // место под всю полосу сразу (плюс две склейки), дальше пишем без проверок
      const need = (this.lineN + n * 2 + 2) * 9;
      if (need > this.lineData.length) { let L = this.lineData.length * 2; while (L < need) L *= 2; const d = new Float32Array(L); d.set(this.lineData); this.lineData = d; }
      const F = this.lineData;
      let o = this.lineN * 9;
      for (let i = 0; i < n; i++) {
        const i0 = i > 0 ? i - 1 : i, i1 = i < n - 1 ? i + 1 : i;
        let tx = SX[i1] - SX[i0], ty = SY[i1] - SY[i0];
        const tl = Math.sqrt(tx * tx + ty * ty) || 1;
        tx /= tl; ty /= tl;
        let hw = SW[i] * z, it = SI[i];
        if (hw < 0.55) { it *= Math.max(0.18, hw / 0.55); hw = 0.55; }
        const ext = hw + 1.8 + hw * 1.4;
        const ew = ext / z, nx = -ty * ew, ny = tx * ew;
        const r = SR[i], g = SG[i], b = SB[i];
        if (i === 0 && o) { // вырожденные треугольники между полосами
          for (let k = 0; k < 9; k++) F[o + k] = F[o - 9 + k];
          o += 9;
          F[o] = SX[0] + nx; F[o + 1] = SY[0] + ny; F[o + 2] = 1; F[o + 3] = hw; F[o + 4] = ext; F[o + 5] = r; F[o + 6] = g; F[o + 7] = b; F[o + 8] = it;
          o += 9;
        }
        F[o] = SX[i] + nx; F[o + 1] = SY[i] + ny; F[o + 2] = 1; F[o + 3] = hw; F[o + 4] = ext; F[o + 5] = r; F[o + 6] = g; F[o + 7] = b; F[o + 8] = it;
        o += 9;
        F[o] = SX[i] - nx; F[o + 1] = SY[i] - ny; F[o + 2] = -1; F[o + 3] = hw; F[o + 4] = ext; F[o + 5] = r; F[o + 6] = g; F[o + 7] = b; F[o + 8] = it;
        o += 9;
      }
      this.lineN = o / 9;
    }
    // боковая веточка дендрита
    _fork(d, f, bx, by, bth, bw, ks, c, it, t, z) {
      const SX = this.SX, SY = this.SY, SW = this.SW, SR = this.SR, SG = this.SG, SB = this.SB, SI = this.SI;
      const K = 5;
      for (let i = 0; i <= K; i++) {
        const s = i / K;
        const th = bth + f.da + d.curl * 0.4 * s + 0.12 * Math.sin(t * 0.9 + d.ph + 1 + s * 2);
        SX[i] = bx + Math.cos(th) * f.len * ks * s; SY[i] = by + Math.sin(th) * f.len * ks * s;
        SW[i] = bw * 0.75 * POW08_5[i] + 0.08;
        SR[i] = c[0]; SG[i] = c[1]; SB[i] = c[2];
        SI[i] = it * 0.85 * (1 - 0.4 * s);
      }
      this._strip(K + 1, z);
    }
    _soma(x, y, r, q, c, inten, fl, ph, dim) {
      if ((this.somaN + 1) * 10 > this.somaData.length) { const d = new Float32Array(this.somaData.length * 2); d.set(this.somaData); this.somaData = d; }
      const f = this.somaData, o = this.somaN * 10;
      f[o] = x; f[o + 1] = y; f[o + 2] = r; f[o + 3] = q;
      f[o + 4] = c[0] * inten; f[o + 5] = c[1] * inten; f[o + 6] = c[2] * inten; f[o + 7] = fl;
      f[o + 8] = ph; f[o + 9] = dim;
      this.somaN++;
    }

    // точка на живом отростке: кривая Безье + бегущая волна вдоль неё
    static edgePoint(e, u, t, out) {
      const A = e.a, B = e.b, iu = 1 - u;
      let x = iu * iu * A.x + 2 * iu * u * e.cx + u * u * B.x;
      let y = iu * iu * A.y + 2 * iu * u * e.cy + u * u * B.y;
      let tx = 2 * iu * (e.cx - A.x) + 2 * u * (B.x - e.cx), ty = 2 * iu * (e.cy - A.y) + 2 * u * (B.y - e.cy);
      const tl = Math.sqrt(tx * tx + ty * ty) || 1;
      const amp = Math.min(4.5, e.len * 0.028) * Math.sin(Math.PI * u);
      const k = 2 + ((e.idx * 7) % 3);
      const wv = amp * Math.sin(u * k * Math.PI - t * 1.4 + e.phase);
      out[0] = x - (ty / tl) * wv; out[1] = y + (tx / tl) * wv;
    }

    // фон-глубина: размытые клетки (боке) и частицы в жидкости, с параллаксом
    _depth(Rn) {
      const cam = Rn.cam, z = cam.z, t = Rn.time, fade = Rn.fade, px = 1 / z;
      const span = Math.max(Rn.w, Rn.h) + 200;
      for (const b of this.bokeh) {
        const sx = (((b.x * span - cam.x * z * b.par + Math.sin(t * 0.05 + b.ph) * 30) % span) + span) % span - 100;
        const sy = (((b.y * span - cam.y * z * b.par + Math.cos(t * 0.04 + b.ph) * 30) % span) + span) % span - 100;
        this.back.add(cam.x + (sx - Rn.w / 2) * px, cam.y + (sy - Rn.h / 2) * px, b.s * px, b.c, b.b * fade, 2);
      }
      const dustC = [0.55, 0.6, 0.52];
      for (const d of this.dust) {
        const sx = (((d.x * span - cam.x * z * d.par + Math.sin(t * 0.21 + d.ph) * 14 + t * 2.5) % span) + span) % span - 100;
        const sy = (((d.y * span - cam.y * z * d.par + Math.cos(t * 0.17 + d.ph) * 14 - t * 1.2) % span) + span) % span - 100;
        this.back.add(cam.x + (sx - Rn.w / 2) * px, cam.y + (sy - Rn.h / 2) * px, d.s * 1.6 * px, dustC, d.b * fade * (0.6 + 0.4 * Math.sin(t * 0.9 + d.ph)), 0);
      }
    }

    _build(Rn) {
      this.lineN = 0; this.somaN = 0; this.back.n = 0; this.front.n = 0;
      const cam = Rn.cam, z = cam.z, t = Rn.time, fade = Rn.fade;
      const hv = Rn.hover, hm = Rn.hoverMix, related = Rn._related;
      const dimOf = (nd) => (related && !related.has(nd) ? 1 - 0.78 * hm : 1) * nd.tv;
      const vw = Rn.w / z / 2 + 40, vh = Rn.h / z / 2 + 40;
      const vis = (x, y, m) => Math.abs(x - cam.x) < vw + m && Math.abs(y - cam.y) < vh + m;
      const px = 1 / z;
      const P = [0, 0];
      const SX = this.SX, SY = this.SY, SW = this.SW, SR = this.SR, SG = this.SG, SB = this.SB, SI = this.SI;
      const WHITE = [1, 0.95, 0.85];
      for (const n of Rn.nodes) if (!n.lin) n.lin = toLin(n.rgb);

      this._depth(Rn);
      // «ткань»: широкое мягкое свечение скоплений
      for (const n of Rn.nodes) {
        if (n.kind === "branch") continue;
        const big = n.kind === "note" || n.kind === "canvas";
        const R = big ? 34 + 7 * Math.sqrt(n.deg) : 18;
        if (!vis(n.x, n.y, R)) continue;
        this.back.add(n.x, n.y, R, n.lin, (big ? 0.035 : 0.012) * (1 + 1.5 * n.flash) * fade * dimOf(n), 0);
      }

      // --- аксоны: живые, сужающиеся, с переливом цвета от клетки к клетке ---
      const WCL = [0.7, 1.1, 1.8, 2.8];
      for (const e of Rn.edges) {
        const A = e.a, B = e.b;
        if (!vis((A.x + B.x) / 2, (A.y + B.y) / 2, e.len / 2 + 10)) continue;
        const hot = hv && (A === hv || B === hv);
        const dimE = (hot ? 1 : related ? 1 - 0.82 * hm : 1) * Math.min(1, e.tv * 3);
        const base = (e.taper ? 0.22 : 0.28) * fade * dimE * (hot ? 1 + 2.2 * hm : 1);
        const W = WCL[e.w <= 1 ? 0 : e.w <= 4 ? 1 : e.w <= 12 ? 2 : 3] * 0.5;
        const N = Math.max(4, Math.min(30, Math.round((e.len * z) / 9)));
        const kE = e.big && e.big.r0 ? Math.min(3, e.big.r / e.big.r0) : 1;
        const ca = A.lin, cb = B.lin;
        // в таймлайне связь прорастает от старшей клетки: рисуем только готовую часть
        const g = e.tv < 1 ? e.tv * e.tv * (3 - 2 * e.tv) : 1;
        const u0 = g < 1 && !e.fromOld ? 1 - g : 0, du = g;
        const TP = e.taper && g === 1 ? powTable(N, e.fromA) : null;
        for (let i = 0; i <= N; i++) {
          const u = u0 + (du * i) / N;
          GLScene.edgePoint(e, u, t, P);
          SX[i] = P[0]; SY[i] = P[1];
          if (TP) SW[i] = (e.w0 + (e.w1 - e.w0) * TP[i]) * 0.5 * kE;
          else if (e.taper) SW[i] = (e.w0 + (e.w1 - e.w0) * Math.pow(e.fromA ? u : 1 - u, 0.6)) * 0.5 * kE;
          else SW[i] = W;
          let r = ca[0] + (cb[0] - ca[0]) * u, g = ca[1] + (cb[1] - ca[1]) * u, b = ca[2] + (cb[2] - ca[2]) * u;
          if (hot) { r += (WHITE[0] - r) * 0.3 * hm; g += (WHITE[1] - g) * 0.3 * hm; b += (WHITE[2] - b) * 0.3 * hm; }
          SR[i] = r; SG[i] = g; SB[i] = b;
          SI[i] = base * (0.85 + 0.15 * Math.sin(u * 9 + e.phase - t * 0.6));
        }
        this._strip(N + 1, z);
        // синаптическая бляшка у цели
        if (B.kind !== "branch" && e.len * z > 30 && Rn.lod > 0 && g === 1) {
          GLScene.edgePoint(e, 1 - Math.min(0.25, (B.r + 2) / e.len), t, P);
          this.front.add(P[0], P[1], Math.max(1.2, 1.6 * px), cb, 0.35 * fade * dimE, 0);
        }
      }

      // --- дендриты: ветвятся, колышутся, вспыхивают вместе с клеткой ---
      if (Rn.lod > 0) {
        for (const n of Rn.nodes) {
          if (!n.dend.length || n.r * z < 0.9) continue;
          if (!vis(n.x, n.y, n.r * 8)) continue;
          const dim = dimOf(n) * fade;
          const grow = n.tv < 1 ? 1 - Math.pow(1 - n.tv, 3) : 1; // дендриты вырастают из новой клетки
          const ks = (n.r0 ? n.r / n.r0 : 1) * grow;
          const it = (0.3 + 1.2 * n.flash) * dim;
          const c = n.lin;
          for (const d of n.dend) {
            const M = n.r * z > 4 ? 10 : 5;
            const L = d.len * ks * (1 + 0.05 * Math.sin(t * 0.9 + d.ph));
            const w0 = Math.max(0.35, n.r * 0.17);
            let fx = 0, fy = 0, fth = 0, fw = 0, fx2 = 0, fy2 = 0, fth2 = 0, fw2 = 0;
            const PW = M === 10 ? POW085_10 : POW085_5;
            for (let i = 0; i <= M; i++) {
              const s = i / M;
              const th = d.ang + d.curl * s * s * 0.9 + 0.1 * Math.sin(t * 0.7 + d.ph + s * 2.6);
              const rho = n.r * 0.82 + L * s;
              SX[i] = n.x + Math.cos(th) * rho; SY[i] = n.y + Math.sin(th) * rho;
              SW[i] = w0 * PW[i] + 0.1;
              SR[i] = c[0]; SG[i] = c[1]; SB[i] = c[2];
              SI[i] = it * (1 - 0.4 * s);
              if (d.fork && Math.abs(s - d.fork.at) < 0.5 / M) { fx = SX[i]; fy = SY[i]; fth = th; fw = SW[i]; }
              if (d.fork2 && Math.abs(s - d.fork2.at) < 0.5 / M) { fx2 = SX[i]; fy2 = SY[i]; fth2 = th; fw2 = SW[i]; }
            }
            const tipX = SX[M], tipY = SY[M];
            this._strip(M + 1, z);
            if (d.fork && (fx || fy)) this._fork(d, d.fork, fx, fy, fth, fw, ks, c, it, t, z);
            if (d.fork2 && (fx2 || fy2)) this._fork(d, d.fork2, fx2, fy2, fth2, fw2, ks, c, it, t, z);
            if (n.r * z > 3) this.front.add(tipX, tipY, Math.max(0.9, 1.4 * px), c, 0.28 * it, 0);
          }
        }
      }

      // --- импульсы: яркая голова и светящийся след вдоль аксона ---
      for (const s of Rn.signals) {
        const e = s.e;
        if (!vis(e.cx, e.cy, e.len)) continue;
        const A = s.fwd ? e.a : e.b;
        const dir = s.fwd ? 1 : -1;
        const uh = s.fwd ? s.t : 1 - s.t;
        const tl = Math.min(0.45, 38 / Math.max(1, e.len));
        const K = 10;
        const c = A.lin;
        const cr = c[0] + (WHITE[0] - c[0]) * 0.5, cg = c[1] + (WHITE[1] - c[1]) * 0.5, cb2 = c[2] + (WHITE[2] - c[2]) * 0.5;
        const dimS = dimOf(s.fwd ? e.b : e.a) * fade;
        const hw = Math.max(0.5, (e.taper ? e.w1 : 0.7) * 0.75);
        for (let j = 0; j <= K; j++) {
          const k = j / K;
          let u = uh - dir * tl * (1 - k);
          u = Math.max(0, Math.min(1, u));
          GLScene.edgePoint(e, u, t, P);
          SX[j] = P[0]; SY[j] = P[1];
          SW[j] = hw * (0.4 + 0.6 * k);
          SR[j] = cr; SG[j] = cg; SB[j] = cb2;
          SI[j] = 2.4 * k * k * dimS;
        }
        this._strip(K + 1, z);
        GLScene.edgePoint(e, uh, t, P);
        this.front.add(P[0], P[1], Math.max(3.4, 4 * px), [cr, cg, cb2], 2.2 * dimS, 0);
        this.front.add(P[0], P[1], Math.max(1.1, 1.5 * px), WHITE, 5.5 * dimS, 0);
      }

      // --- волны кальция после вспышки ---
      for (const r of Rn.rings) {
        const k = r.t / 1.3;
        if (k >= 1 || !vis(r.n.x, r.n.y, r.n.r * 8)) continue;
        this.front.add(r.n.x, r.n.y, r.n.r * (1.3 + k * 5.5), r.n.lin, 0.55 * (1 - k) * (1 - k) * fade * dimOf(r.n), 1);
      }

      // --- тела клеток ---
      for (const n of Rn.nodes) {
        if (!vis(n.x, n.y, n.r * 5)) continue;
        const dim = dimOf(n) * fade;
        if (n.kind === "branch") {
          this.front.add(n.x, n.y, Math.max(1.6, 2.2 * px), n.lin, (0.45 + 1.8 * n.flash) * dim, 0);
          continue;
        }
        const r = Math.max(n.r, 0.85 * px) * (n.tv < 1 ? 0.35 + 0.65 * (1 - Math.pow(1 - n.tv, 3)) : 1);
        const inten = n.kind === "unresolved" ? 0.35 : n.kind === "note" || n.kind === "canvas" ? 0.62 : 0.5;
        const hl = n === hv ? 1 + 0.6 * hm : 1;
        const fall = r * 0.55 + 2.5 * px;                 // длина затухания ореола (как в шейдере)
        const q = Math.max(4.2, 1 + (6 * fall) / r);
        this._soma(n.x, n.y, r, q, n.lin, inten * hl, Math.min(1.4, n.flash), n.phase, dim);
      }
    }

    render(Rn) {
      if (!this.targets) return;
      const gl = this.gl, T = this.targets;
      this._build(Rn);
      const cam = Rn.cam;

      gl.bindFramebuffer(gl.FRAMEBUFFER, T.scene.fbo);
      gl.viewport(0, 0, T.scene.w, T.scene.h);
      gl.clearColor(0.0011, 0.0015, 0.0011, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);

      const setView = (pr) => {
        gl.useProgram(pr.p);
        gl.uniform3f(pr.u.u_cam, cam.x, cam.y, cam.z);
        gl.uniform2f(pr.u.u_view, this.w, this.h);
      };
      setView(this.pPoint);
      this.back.draw();

      if (this.lineN) {
        setView(this.pLine);
        gl.bindVertexArray(this.vaoLine);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bLine);
        if (this.lineData.byteLength > this.lineCap) { gl.bufferData(gl.ARRAY_BUFFER, this.lineData.byteLength, gl.DYNAMIC_DRAW); this.lineCap = this.lineData.byteLength; }
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.lineData, 0, this.lineN * 9);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.lineN);
      }

      setView(this.pPoint);
      this.front.draw();

      if (this.somaN) {
        setView(this.pSoma);
        gl.uniform1f(this.pSoma.u.u_time, Rn.time);
        gl.uniform1f(this.pSoma.u.u_px, 1 / cam.z);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.bindVertexArray(this.vaoSoma);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bSoma);
        if (this.somaData.byteLength > this.somaCap) { gl.bufferData(gl.ARRAY_BUFFER, this.somaData.byteLength, gl.DYNAMIC_DRAW); this.somaCap = this.somaData.byteLength; }
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.somaData, 0, this.somaN * 10);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.somaN);
      }

      // --- свечение (bloom): цепочка уменьшений и сложение обратно ---
      gl.bindVertexArray(this.vaoFs);
      gl.disable(gl.BLEND);
      gl.useProgram(this.pDown.p);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(this.pDown.u.u_src, 0);
      let src = T.scene;
      T.mips.forEach((m, i) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, m.fbo);
        gl.viewport(0, 0, m.w, m.h);
        gl.bindTexture(gl.TEXTURE_2D, src.tex);
        gl.uniform2f(this.pDown.u.u_texel, 1 / src.w, 1 / src.h);
        gl.uniform1f(this.pDown.u.u_thresh, i === 0 ? 0.035 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        src = m;
      });
      gl.useProgram(this.pUp.p);
      gl.uniform1i(this.pUp.u.u_src, 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = T.mips.length - 2; i >= 0; i--) {
        const dst = T.mips[i], from = T.mips[i + 1];
        gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
        gl.viewport(0, 0, dst.w, dst.h);
        gl.bindTexture(gl.TEXTURE_2D, from.tex);
        gl.uniform2f(this.pUp.u.u_texel, 1 / from.w, 1 / from.h);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      gl.disable(gl.BLEND);

      // --- итог: тон, виньетка, аберрация, зерно ---
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.canvas.width, this.canvas.height);
      gl.useProgram(this.pComp.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.scene.tex);
      gl.uniform1i(this.pComp.u.u_scene, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.mips.length ? T.mips[0].tex : T.scene.tex);
      gl.uniform1i(this.pComp.u.u_bloom, 1);
      gl.uniform2f(this.pComp.u.u_res, this.canvas.width, this.canvas.height);
      gl.uniform1f(this.pComp.u.u_time, Rn.time);
      gl.uniform1f(this.pComp.u.u_bloomK, T.mips.length ? 0.2 : 0);
      gl.uniform1f(this.pComp.u.u_exp, 0.95);
      gl.uniform1f(this.pComp.u.u_ca, this.ca == null ? 0.012 : this.ca);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindVertexArray(null);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Скин для обычного графа Obsidian                                    */
  /* Граф Obsidian сам считает раскладку, фильтры, группы, клики и drag;  */
  /* мы прячем его картинку и рисуем нейроны по его же данным.            */
  /* ------------------------------------------------------------------ */
  function fromCore(r) {
    const edges = new Map(), deg = {};
    for (const l of r.links || []) {
      const a = l.source && l.source.id, b = l.target && l.target.id;
      if (!a || !b || a === b) continue;
      const k = a < b ? a + "\u0000" + b : b + "\u0000" + a;
      const e = edges.get(k);
      if (e) { e.w++; continue; }
      edges.set(k, { a, b, w: 1 });
      deg[a] = (deg[a] || 0) + 1; deg[b] = (deg[b] || 0) + 1;
    }
    const gcount = {};
    const list = (r.nodes || []).map((cn) => {
      const id = cn.id, t = cn.type;
      const kind = t === "tag" ? "tag" : t === "unresolved" ? "unresolved" : t === "attachment" ? "attachment" : /\.canvas$/i.test(id) ? "canvas" : "note";
      const group = kind === "tag" ? "#" : kind === "unresolved" ? "?" : dirname(id);
      if (kind !== "tag" && kind !== "unresolved" && group) gcount[group] = (gcount[group] || 0) + 1;
      return {
        id, kind, group,
        label: kind === "tag" ? id : stripExt(basename(id)),
        path: kind === "tag" || kind === "unresolved" ? null : id,
        deg: deg[id] || 0, x: cn.x || 0, y: cn.y || 0, core: cn,
      };
    });
    const groups = Object.keys(gcount).sort((a, b) => gcount[b] - gcount[a] || a.localeCompare(b));
    const gcolor = {};
    groups.forEach((g, i) => (gcolor[g] = PALETTE[i % PALETTE.length]));
    for (const n of list) {
      const cc = n.core.color; // цвет из «Групп» в настройках графа важнее нашей палитры
      if (cc && cc.a > 0) n.color = "#" + ((cc.rgb | 0) & 0xffffff).toString(16).padStart(6, "0");
      else n.color = n.kind === "tag" ? "#f2c56b" : n.kind === "unresolved" ? UNRESOLVED_COLOR : n.group ? gcolor[n.group] : ROOT_COLOR;
    }
    // Виртуальные точки ветвления: листья большого узла собираются на общих отростках.
    // В раскладке Obsidian их нет — позицию считаем на лету (центр листьев, чуть к хабу).
    const byId = new Map(list.map((n) => [n.id, n]));
    const adj = {};
    for (const e of edges.values()) { (adj[e.a] = adj[e.a] || []).push(e.b); (adj[e.b] = adj[e.b] || []).push(e.a); }
    const ek = (a, b) => (a < b ? a + "\u0000" + b : b + "\u0000" + a);
    const branch = (hub, members, level) => {
      const CH = level === 0 ? 8 : 5;
      if (members.length <= CH + 3) return;
      members.sort((p, q) => (byId.get(p).group || "").localeCompare(byId.get(q).group || "") || p.localeCompare(q));
      const made = [];
      for (let i = 0; i < members.length; i += CH) {
        const chunk = members.slice(i, i + CH);
        if (chunk.length < 3 && made.length) { // хвост — к последней ветке
          const last = made[made.length - 1];
          for (const m of chunk) { edges.delete(ek(hub, m)); edges.set(ek(last.id, m), { a: last.id, b: m, w: 1 }); last.members.push(m); }
          continue;
        }
        const first = byId.get(chunk[0]);
        const b = { id: hub + "::b" + level + ":" + i, kind: "branch", label: "", group: first.group, color: first.color, path: null, deg: chunk.length + 1, members: chunk.slice(), hub, x: first.x, y: first.y };
        for (const m of chunk) { edges.delete(ek(hub, m)); edges.set(ek(b.id, m), { a: b.id, b: m, w: 1 }); }
        edges.set(ek(hub, b.id), { a: hub, b: b.id, w: chunk.length });
        byId.set(b.id, b); list.push(b); made.push(b);
      }
      if (made.length > 7) branch(hub, made.map((m) => m.id), level + 1);
    };
    for (const n of list.slice()) {
      if (n.kind === "attachment" || n.kind === "unresolved") continue;
      const leaves = (adj[n.id] || []).filter((m) => (deg[m] || 0) === 1);
      if (leaves.length > 11) branch(n.id, leaves, 0);
    }
    for (const n of list) n.deg = 0;
    for (const e of edges.values()) { byId.get(e.a).deg++; byId.get(e.b).deg++; }

    return { nodes: list, edges: [...edges.values()], groups: groups.map((g) => ({ name: g, color: gcolor[g], count: gcount[g] })) };
  }

  class CoreSkin {
    /** getRenderer() — возвращает текущий view.renderer обычного графа */
    constructor(getRenderer, opts) {
      opts = opts || {};
      this.getR = getRenderer;
      this.r = getRenderer();
      this.container = this.r.containerEl;
      this.onDead = opts.onDead;
      this.sizeK = opts.sizeK || 0.72;
      const doc = this.container.ownerDocument || floraDoc();
      this.ui = doc.createElement("canvas");
      this.ui.className = "ng-skin-ui";
      this.container.prepend(this.ui);
      this.container.classList.add("ng-skinned");
      this.frame = 0; this.sig = null; this.hash = ""; this.lastN = -1; this.lastL = -1;
      this.R = new NeuralRenderer(this.ui, {
        external: true, sync: (R) => this.sync(R),
        hud: !!opts.hud, labels: true, activity: opts.activity == null ? 1 : opts.activity,
      });
    }
    hidePixi(hide) {
      const r = this.r;
      for (const el of [r.px && r.px.view, r.iframeEl]) if (el && el.style) el.style.visibility = hide ? "hidden" : "";
    }
    _hash(nodes, links) {
      let h = links.length | 0;
      for (const n of nodes) {
        const id = n.id || "";
        h = (Math.imul(h, 31) + id.length + id.charCodeAt(0) + (id.charCodeAt(id.length - 1) | 0) * 7) | 0;
        h = (Math.imul(h, 17) + (n.color && n.color.a > 0 ? n.color.rgb | 0 : 3) + (n.type ? n.type.length : 0)) | 0;
      }
      return nodes.length + ":" + h;
    }
    sync(R) {
      const r = this.getR();
      if (!r || r !== this.r || r.destroyed || !this.container.isConnected) { if (this.onDead) this.onDead(); return; }
      this.frame++;
      if (this.frame % 30 === 1) this.hidePixi(true);
      const nodes = r.nodes || [], links = r.links || [];
      if (this.frame % 45 === 1 || nodes.length !== this.lastN || links.length !== this.lastL) {
        this.hash = this._hash(nodes, links);
        this.lastN = nodes.length; this.lastL = links.length;
      }
      if (this.hash !== this.sig) {
        this.sig = this.hash;
        R.setData(fromCore(r));
      }
      // позиции и размеры — прямо из раскладки Obsidian
      const ns = r.nodeScale || 1;
      for (const n of R.nodes) {
        const cn = n.core;
        if (!cn) {
          if (n.members) { // точка ветвления: центр своих листьев, подтянутый к хабу
            let sx = 0, sy = 0, k = 0;
            for (const id of n.members) { const m = R.byId.get(id); if (m) { sx += m.x; sy += m.y; k++; } }
            const hub = R.byId.get(n.hub);
            if (k && hub) { sx /= k; sy /= k; n.x = sx + (hub.x - sx) * 0.38; n.y = sy + (hub.y - sy) * 0.38; }
          }
          continue;
        }
        n.x = cn.x; n.y = cn.y;
        const size = typeof cn.getSize === "function" ? cn.getSize() : 8;
        n.r = Math.max(0.5, size * ns * this.sizeK * (n.kind === "attachment" || n.kind === "unresolved" ? 0.7 : 1));
      }
      // камера: у Obsidian экран = мир * scale + pan (в физических пикселях)
      const dpr = window.devicePixelRatio || 1;
      const sc = r.scale || 1;
      R.cam.z = sc / dpr;
      R.cam.x = ((r.width || R.w) * dpr / 2 - (r.panX || 0)) / sc;
      R.cam.y = ((r.height || R.h) * dpr / 2 - (r.panY || 0)) / sc;
      // наведение: тот же узел, что подсвечивает Obsidian
      const hn = typeof r.getHighlightNode === "function" ? r.getHighlightNode() : r.highlightNode;
      const ours = hn ? R.byId.get(hn.id) || null : null;
      if (ours !== R.hover) {
        R.hover = ours;
        if (ours) R.fire(ours, null, true);
      }
    }
    destroy() {
      this.R.destroy();
      this.ui.remove();
      this.hidePixi(false);
      this.container.classList.remove("ng-skinned");
    }
  }

  /* ------------------------------------------------------------------ */
  /* Скин для холстов (Canvas)                                           */
  /* Карточки остаются HTML Obsidian (их оформляет CSS плагина),         */
  /* а под ними видеокарта рисует ткань: фон, живые связи, импульсы.      */
  /* ------------------------------------------------------------------ */
  const CANVAS_PRESET = { 1: "#ff8a70", 2: "#f2a05a", 3: "#f2c56b", 4: "#8fe3a1", 5: "#7ab8ff", 6: "#e59be0" };
  const BONE = "#d8d2c4";
  function canvasColor(c, fallback) {
    c = String(c || "").trim();
    if (!c) return fallback;
    if (CANVAS_PRESET[c]) return CANVAS_PRESET[c];
    if (/^#[0-9a-f]{6}$/i.test(c)) return c;
    if (/^#[0-9a-f]{3}$/i.test(c)) return "#" + c[1] + c[1] + c[2] + c[2] + c[3] + c[3];
    return fallback;
  }
  // точка на стороне карточки (как у Obsidian)
  function sidePoint(bb, side) {
    switch (side) {
      case "top": return { x: (bb.minX + bb.maxX) / 2, y: bb.minY };
      case "right": return { x: bb.maxX, y: (bb.minY + bb.maxY) / 2 };
      case "bottom": return { x: (bb.minX + bb.maxX) / 2, y: bb.maxY };
      default: return { x: bb.minX, y: (bb.minY + bb.maxY) / 2 };
    }
  }
  function nodeBBox(n) {
    if (typeof n.getBBox === "function") return n.getBBox();
    return { minX: n.x, minY: n.y, maxX: n.x + n.width, maxY: n.y + n.height };
  }

  class CanvasScene extends GLScene {
    constructor(canvas) {
      super(canvas);
      const R = rand("cosmos");
      // туманности: большие мягкие облака цветов палитры, очень глубоко (почти не двигаются с камерой)
      this.nebula = [];
      for (let i = 0; i < 14; i++) {
        this.nebula.push({ x: R(), y: R(), s: 260 + R() * 520, ph: R() * 6.28, par: 0.03 + R() * 0.07,
          c: toLin(hexRgb(PALETTE[(R() * PALETTE.length) | 0])), b: 0.02 + R() * 0.035 });
      }
      // звёзды: мелкие и редкие крупные, мерцают, на разной глубине
      this.stars = [];
      for (let i = 0; i < 420; i++) {
        const big = R() < 0.06;
        const tint = R();
        this.stars.push({ x: R(), y: R(), s: big ? 1.6 + R() * 1.6 : 0.5 + R() * 0.9, ph: R() * 6.28, tw: 0.4 + R() * 2.2, par: 0.12 + R() * 0.45,
          b: big ? 0.5 + R() * 0.6 : 0.12 + R() * 0.3,
          c: tint < 0.15 ? [0.75, 0.85, 1.0] : tint < 0.28 ? [1.0, 0.86, 0.66] : [0.92, 0.94, 0.9] });
      }
    }
    // космос: туманности + звёзды с параллаксом (экранные координаты, бесшовный повтор)
    _cosmos(S) {
      const cam = S.cam, z = cam.z, t = S.time, fade = S.fade, px = 1 / z;
      const W = S.w, H = S.h;
      const wrap = (v, span) => ((v % span) + span) % span;
      const spanN = Math.max(W, H) + 1400;
      for (const n of this.nebula) {
        const sx = wrap(n.x * spanN - cam.x * z * n.par + Math.sin(t * 0.02 + n.ph) * 60, spanN) - 700;
        const sy = wrap(n.y * spanN - cam.y * z * n.par + Math.cos(t * 0.017 + n.ph) * 60, spanN) - 700;
        const pulse = 0.85 + 0.15 * Math.sin(t * 0.08 + n.ph);
        this.back.add(cam.x + (sx - W / 2) * px, cam.y + (sy - H / 2) * px, n.s * px, n.c, n.b * pulse * fade, 3);
      }
      const spanS = Math.max(W, H) + 200;
      for (const st of this.stars) {
        const sx = wrap(st.x * spanS - cam.x * z * st.par, spanS) - 100;
        const sy = wrap(st.y * spanS - cam.y * z * st.par, spanS) - 100;
        const tw = 0.55 + 0.45 * Math.sin(t * st.tw + st.ph);
        this.back.add(cam.x + (sx - W / 2) * px, cam.y + (sy - H / 2) * px, st.s * 1.8 * px, st.c, st.b * tw * fade, 0);
      }
    }

    _build(S) {
      this.lineN = 0; this.somaN = 0; this.back.n = 0; this.front.n = 0;
      const cam = S.cam, z = cam.z, t = S.time, fade = S.fade, px = 1 / z;
      const vw = S.w / z / 2 + 80, vh = S.h / z / 2 + 80;
      const vis = (x, y, m) => Math.abs(x - cam.x) < vw + m && Math.abs(y - cam.y) < vh + m;
      const SX = this.SX, SY = this.SY, SW = this.SW, SR = this.SR, SG = this.SG, SB = this.SB, SI = this.SI;
      const WHITE = [1, 0.95, 0.85];

      this._depth(S);

      this._cosmos(S);

      // свечение вокруг карточек (сами карточки — HTML поверх)
      for (const st of S.nodes) {
        const bb = st.bb;
        const cx = (bb.minX + bb.maxX) / 2, cy = (bb.minY + bb.maxY) / 2;
        const R = Math.max(bb.maxX - bb.minX, bb.maxY - bb.minY) * (st.group ? 0.6 : 0.62) + 24;
        if (!vis(cx, cy, R)) continue;
        this.back.add(cx, cy, R, st.lin, ((st.group ? 0.008 : 0.022) + (st.group ? 0.02 : 0.09) * st.flash) * fade, 0);
      }

      // связи — живые аксоны по кривой Obsidian: толще у начала, бусины, ветвление, поток света
      const P = [0, 0];
      for (const es of S.edges) {
        if (!es.pts) continue;
        const n = es.n;
        let mx = 0, my = 0;
        for (let i = 0; i < n; i++) { mx += es.pts[i * 2]; my += es.pts[i * 2 + 1]; }
        mx /= n; my /= n;
        if (!vis(mx, my, es.len / 2 + 60)) continue;
        const sel = es.selected ? 1 : 0;
        const base = (0.32 + 0.75 * sel + 0.55 * es.glow) * fade;
        const ca = es.ca, cb = es.cb;
        const dir = es.dir == null ? 1 : es.dir;
        const amp = Math.min(6, es.len * 0.022);
        const hw0 = 1.05 + 0.45 * sel;
        for (let i = 0; i < n; i++) {
          const u = i / (n - 1);
          const x = es.pts[i * 2], y = es.pts[i * 2 + 1];
          const i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1);
          const tx = es.pts[i1 * 2] - es.pts[i0 * 2], ty = es.pts[i1 * 2 + 1] - es.pts[i0 * 2 + 1];
          const tl = Math.sqrt(tx * tx + ty * ty) || 1;
          // органичная волна: две бегущие гармоники, гаснут к концам
          const env = Math.sin(Math.PI * u);
          const wv = amp * env * (0.7 * Math.sin(u * 3 * Math.PI - t * 1.25 + es.phase) + 0.3 * Math.sin(u * 7 * Math.PI + t * 0.9 + es.phase * 2));
          SX[i] = x - (ty / tl) * wv; SY[i] = y + (tx / tl) * wv;
          // толщина: «холмик» у начала, тонкая середина, лёгкое утолщение у входа в цель
          const us = dir < 0 ? 1 - u : u;
          const hill = 1 + 1.1 * Math.exp(-us * 9);
          const tail = 1 + 0.35 * Math.exp(-(1 - us) * 14);
          SW[i] = hw0 * hill * tail * (1 - 0.3 * env) * (1 + 0.06 * Math.sin(t * 1.7 + u * 11 + es.phase));
          let r = ca[0] + (cb[0] - ca[0]) * u, g = ca[1] + (cb[1] - ca[1]) * u, bb = ca[2] + (cb[2] - ca[2]) * u;
          if (sel) { r += (WHITE[0] - r) * 0.25; g += (WHITE[1] - g) * 0.25; bb += (WHITE[2] - bb) * 0.25; }
          SR[i] = r; SG[i] = g; SB[i] = bb;
          // медленный поток света по направлению стрелки
          const flowPhase = dir === 0 ? Math.sin(u * 10 - t * 1.6 + es.phase) : Math.sin(us * 12 - t * 2.2 + es.phase);
          const flow = Math.pow(0.5 + 0.5 * flowPhase, 6);
          SI[i] = base * (0.8 + 0.2 * Math.sin(u * 8 + es.phase - t * 0.7) + 0.9 * flow);
        }
        es.wx = SX.slice(0, n); es.wy = SY.slice(0, n); // для импульсов — та же волна
        const cx = es.wx, cy = es.wy;
        this._strip(n, z);

        const at = (u) => { // точка и касательная на ломаной
          const f = Math.max(0, Math.min(1, u)) * (n - 1), i = Math.min(n - 2, Math.floor(f)), k = f - i;
          P[0] = cx[i] + (cx[i + 1] - cx[i]) * k; P[1] = cy[i] + (cy[i + 1] - cy[i]) * k;
          const dx = cx[i + 1] - cx[i], dy = cy[i + 1] - cy[i], l = Math.sqrt(dx * dx + dy * dy) || 1;
          return [dx / l, dy / l];
        };
        const colAt = (u) => [ca[0] + (cb[0] - ca[0]) * u, ca[1] + (cb[1] - ca[1]) * u, ca[2] + (cb[2] - ca[2]) * u];

        // бусины (варикозы) — пульсируют
        if (es.len * z > 60) {
          for (const bd of es.beads) {
            at(bd.u);
            const pulse = 0.7 + 0.3 * Math.sin(t * bd.sp + bd.ph);
            this.front.add(P[0], P[1], Math.max(2.4, 2.6 * px) * (0.8 + 0.4 * pulse), colAt(bd.u), (0.28 + 0.6 * sel + 0.5 * es.glow) * pulse * fade, 0);
          }
        }

        // боковые веточки — колышутся
        if (es.len * z > 90) {
          for (const sp of es.sprouts) {
            const tg = at(sp.u);
            const bx = P[0], by = P[1];
            const nx = -tg[1] * sp.side, ny = tg[0] * sp.side;
            const L = sp.len * (1 + 0.08 * Math.sin(t * 0.9 + sp.ph));
            if (L * z < 5) continue;
            const c = colAt(sp.u);
            const K = 6;
            for (let j = 0; j <= K; j++) {
              const k = j / K;
              const sw = Math.sin(t * 0.8 + sp.ph + k * 2.2) * 0.35 * k;
              const ang = sp.ang + sp.curl * k * k + sw; // наружу под углом вперёд по ходу аксона, с изгибом
              const ux = tg[0] * Math.cos(ang) + nx * Math.sin(ang), uy = tg[1] * Math.cos(ang) + ny * Math.sin(ang);
              SX[j] = bx + ux * L * k; SY[j] = by + uy * L * k;
              SW[j] = hw0 * 0.75 * Math.pow(1 - k, 0.8) + 0.08;
              SR[j] = c[0]; SG[j] = c[1]; SB[j] = c[2];
              SI[j] = base * 0.75 * (1 - 0.45 * k);
            }
            const fx = SX[Math.round((sp.fork ? sp.fork.at : 0.5) * K)], fy = SY[Math.round((sp.fork ? sp.fork.at : 0.5) * K)];
            this._strip(K + 1, z);
            if (sp.fork) {
              const fk = sp.fork, k0 = fk.at;
              const ang0 = sp.ang + sp.curl * k0 * k0 + fk.da;
              for (let j = 0; j <= 4; j++) {
                const k = j / 4;
                const ang = ang0 + Math.sin(t * 1.1 + sp.ph + 1 + k) * 0.25 * k;
                const ux = tg[0] * Math.cos(ang) + nx * Math.sin(ang), uy = tg[1] * Math.cos(ang) + ny * Math.sin(ang);
                SX[j] = fx + ux * L * fk.len * k; SY[j] = fy + uy * L * fk.len * k;
                SW[j] = hw0 * 0.45 * (1 - k) + 0.07;
                SR[j] = c[0]; SG[j] = c[1]; SB[j] = c[2];
                SI[j] = base * 0.6 * (1 - 0.4 * k);
              }
              this._strip(5, z);
            }
          }
        }

        // кисточка у входа в цель: несколько тонких волокон веером
        const endU = dir < 0 ? 0.04 : 0.96, endIdx = dir < 0 ? 0 : n - 1;
        if (es.len * z > 40) {
          const tg = at(endU);
          const ex = cx[endIdx], ey = cy[endIdx];
          const back = dir < 0 ? 1 : -1;
          const c = dir < 0 ? ca : cb;
          for (const tf of es.tuft) {
            const L = tf.len * (1 + 0.1 * Math.sin(t * 1.3 + tf.ph));
            if (L * z < 4) continue;
            const K = 4;
            for (let j = 0; j <= K; j++) {
              const k = j / K;
              const ang = tf.ang + Math.sin(t * 1.2 + tf.ph + k * 2) * 0.22 * k;
              const ux = back * tg[0] * Math.cos(ang) - tg[1] * Math.sin(ang), uy = back * tg[1] * Math.cos(ang) + tg[0] * Math.sin(ang);
              SX[j] = ex + ux * L * k; SY[j] = ey + uy * L * k;
              SW[j] = hw0 * 0.5 * (1 - k) + 0.07;
              SR[j] = c[0]; SG[j] = c[1]; SB[j] = c[2];
              SI[j] = base * 0.7 * (1 - 0.5 * k);
            }
            this._strip(K + 1, z);
            this.front.add(SX[K], SY[K], Math.max(1.3, 1.6 * px), c, (0.2 + 0.4 * sel + 0.4 * es.glow) * fade, 0);
          }
        }

        // синапс у цели и «холмик» у источника
        this.front.add(cx[endIdx], cy[endIdx], Math.max(2.4, 2.8 * px), dir < 0 ? ca : cb, (0.38 + sel + 0.6 * es.glow) * fade, 0);
        const sIdx = dir < 0 ? n - 1 : 0;
        this.front.add(cx[sIdx], cy[sIdx], Math.max(3, 3.4 * px), dir < 0 ? cb : ca, (0.22 + 0.5 * sel + 0.4 * es.glow) * fade, 0);
      }

      // импульсы: яркая голова и след по отростку
      for (const s of S.signals) {
        const es = s.es;
        if (!es.wx) continue;
        const n = es.n;
        const at = (u) => { // точка на ломаной по параметру 0..1
          const f = Math.max(0, Math.min(1, u)) * (n - 1), i = Math.min(n - 2, Math.floor(f)), k = f - i;
          P[0] = es.wx[i] + (es.wx[i + 1] - es.wx[i]) * k; P[1] = es.wy[i] + (es.wy[i + 1] - es.wy[i]) * k;
        };
        const uh = s.rev ? 1 - s.t : s.t, dir = s.rev ? -1 : 1;
        const tl = Math.min(0.4, 70 / Math.max(1, es.len));
        const c = s.rev ? es.cb : es.ca;
        const cr = c[0] + (WHITE[0] - c[0]) * 0.5, cg = c[1] + (WHITE[1] - c[1]) * 0.5, cbb = c[2] + (WHITE[2] - c[2]) * 0.5;
        const K = 12;
        for (let j = 0; j <= K; j++) {
          const k = j / K;
          at(uh - dir * tl * (1 - k));
          SX[j] = P[0]; SY[j] = P[1];
          SW[j] = 1.6 * (0.35 + 0.65 * k);
          SR[j] = cr; SG[j] = cg; SB[j] = cbb;
          SI[j] = 2.6 * k * k * fade;
        }
        this._strip(K + 1, z);
        at(uh);
        this.front.add(P[0], P[1], Math.max(6, 5 * px), [cr, cg, cbb], 2.2 * fade, 0);
        this.front.add(P[0], P[1], Math.max(2.2, 1.8 * px), WHITE, 5 * fade, 0);
      }
    }
  }

  class CanvasSkin {
    /** getCanvas() — возвращает текущий view.canvas холста Obsidian */
    constructor(getCanvas, opts) {
      this.getC = getCanvas;
      this.cv = getCanvas();
      this.wrap = this.cv.wrapperEl;
      this.opts = Object.assign({ activity: 1, onDead: null }, opts || {});
      const doc = this.wrap.ownerDocument || floraDoc();
      this.wrap.classList.add("ng-canvas");
      this.glc = doc.createElement("canvas");
      this.glc.className = "ng-canvas-gl";
      this.wrap.prepend(this.glc);
      try { this.scene = new CanvasScene(this.glc); this.scene.ca = 0.003; }
      catch { this.scene = null; this.glc.remove(); this.wrap.classList.add("ng-canvas-nogl"); }
      this.S = { cam: { x: 0, y: 0, z: 1 }, time: 0, fade: 0, w: 1, h: 1, nodes: [], edges: [], signals: [] };
      this.nstate = new Map(); this.estate = new Map();
      this.hidden = new Set(); this.lastSel = new Set();
      this.resize();
      if (typeof ResizeObserver !== "undefined") { this._ro = new ResizeObserver(() => this.resize()); this._ro.observe(this.wrap); }
      this._last = performance.now();
      this._loop = this._loop.bind(this);
      if (this.scene) this.raf = window.requestAnimationFrame(this._loop);
    }
    resize() {
      const w = Math.max(1, this.wrap.clientWidth), h = Math.max(1, this.wrap.clientHeight);
      this.S.w = w; this.S.h = h;
      if (this.scene) this.scene.resize(w, h, Math.min(1.25, window.devicePixelRatio || 1));
    }
    _nodeState(node) {
      let st = this.nstate.get(node);
      if (!st) {
        st = { node, flash: 0, refr: Math.random(), cssF: -1, color: null, lin: null, group: false, bb: null };
        this.nstate.set(node, st);
      }
      const col = canvasColor(node.color, BONE);
      if (col !== st.color) { st.color = col; st.lin = toLin(hexRgb(col)); }
      st.group = !!(node.nodeEl && node.nodeEl.classList.contains("canvas-node-group"));
      st.bb = nodeBBox(node);
      return st;
    }
    _edgeState(edge) {
      let es = this.estate.get(edge);
      if (!es) {
        const R = rand(String(edge.id || Math.random()));
        es = { edge, phase: R() * 6.283, glow: 0, pts: null, n: 0, len: 1, dir: 1, beads: [], sprouts: [], tuft: [] };
        const nb = 2 + Math.floor(R() * 4);
        for (let i = 0; i < nb; i++) es.beads.push({ u: 0.15 + R() * 0.7, ph: R() * 6.28, sp: 0.8 + R() * 1.6 });
        const ns = 1 + Math.floor(R() * 3);
        for (let i = 0; i < ns; i++) es.sprouts.push({
          u: 0.18 + R() * 0.64, side: R() < 0.5 ? -1 : 1, len: 12 + R() * 26, ang: 0.6 + R() * 0.7, curl: (R() - 0.5) * 1.2, ph: R() * 6.28,
          fork: R() < 0.55 ? { at: 0.45 + R() * 0.3, da: (R() < 0.5 ? -1 : 1) * (0.4 + R() * 0.5), len: 0.35 + R() * 0.3 } : null,
        });
        const nt = 3 + Math.floor(R() * 3);
        for (let i = 0; i < nt; i++) es.tuft.push({ ang: (i / (nt - 1) - 0.5) * 2.4 + (R() - 0.5) * 0.4, len: 7 + R() * 9, ph: R() * 6.28 });
        this.estate.set(edge, es);
      }
      return es;
    }
    // геометрия связи: от стороны карточки → кривая Безье Obsidian → к стороне карточки
    _geom(es) {
      const e = es.edge, b = e.bezier;
      if (!b || !b.from || !b.to || !b.cp1 || !b.cp2) { es.pts = null; return; }
      const a0 = sidePoint(nodeBBox(e.from.node), e.from.side), a1 = sidePoint(nodeBBox(e.to.node), e.to.side);
      const chord = Math.hypot(b.to.x - b.from.x, b.to.y - b.from.y) + 1;
      const N = Math.max(8, Math.min(46, Math.round((chord * this.S.cam.z) / 14)));
      const n = N + 3;
      if (!es.pts || es.pts.length < n * 2) es.pts = new Float32Array(n * 2 + 16);
      const p = es.pts;
      p[0] = a0.x; p[1] = a0.y;
      for (let i = 0; i <= N; i++) {
        const u = i / N, iu = 1 - u;
        const A = iu * iu * iu, B = 3 * u * iu * iu, C = 3 * u * u * iu, D = u * u * u;
        p[(i + 1) * 2] = A * b.from.x + B * b.cp1.x + C * b.cp2.x + D * b.to.x;
        p[(i + 1) * 2 + 1] = A * b.from.y + B * b.cp1.y + C * b.cp2.y + D * b.to.y;
      }
      p[(N + 2) * 2] = a1.x; p[(N + 2) * 2 + 1] = a1.y;
      es.n = n;
      let len = 0;
      for (let i = 1; i < n; i++) len += Math.hypot(p[i * 2] - p[i * 2 - 2], p[i * 2 + 1] - p[i * 2 - 1]);
      es.len = len;
    }
    _fire(st, outs, strong) {
      st.flash = 1;
      st.refr = 1.1 + Math.random() * 1.2;
      const list = outs.get(st.node);
      if (!list) return;
      for (const o of list) {
        if (this.S.signals.length > 320) break;
        if (!strong && Math.random() > 0.8) continue;
        this.S.signals.push({ es: o.es, rev: o.rev, t: 0, sp: 240 + Math.random() * 160, to: o.to });
      }
    }
    _loop(now) {
      if (this._destroyed) return;
      this.raf = window.requestAnimationFrame(this._loop);
      const cv = this.getC();
      if (!cv || cv !== this.cv || !this.wrap.isConnected) { if (this.opts.onDead) this.opts.onDead(); return; }
      if (this.wrap.offsetParent === null) { this._last = now; return; }
      const S = this.S;
      const nx = cv.x || 0, ny = cv.y || 0, nz = cv.scale || Math.pow(2, cv.zoom || 0);
      const moved = nx !== S.cam.x || ny !== S.cam.y || nz !== S.cam.z;
      const busy = moved || S.signals.length > 0 && (cv.selection && cv.selection.size > 0);
      if (!frameGate(this, now, busy, this.opts.maxFps, this.wrap.ownerDocument)) return;
      const dt = Math.min(0.05, (now - this._last) / 1000);
      this._last = now;
      S.time += dt;
      S.fade = Math.min(1, S.fade + dt * 1.5);
      S.cam.x = nx; S.cam.y = ny; S.cam.z = nz;
      if (Math.abs(this.wrap.clientWidth - S.w) > 1 || Math.abs(this.wrap.clientHeight - S.h) > 1) this.resize();

      // карточки
      const nodes = [];
      const nodeMap = cv.nodes instanceof Map ? cv.nodes : new Map();
      for (const node of nodeMap.values()) nodes.push(this._nodeState(node));
      if (this.nstate.size > nodes.length + 20) for (const k of [...this.nstate.keys()]) if (!nodeMap.has(k.id)) this.nstate.delete(k);
      S.nodes = nodes;

      // связи: прячем родную линию (стрелки, подписи и клики остаются у Obsidian)
      const sel = cv.selection instanceof Set ? cv.selection : new Set();
      const edgeMap = cv.edges instanceof Map ? cv.edges : new Map();
      const edges = [], outs = new Map();
      for (const edge of edgeMap.values()) {
        if (!edge.from || !edge.to || !edge.from.node || !edge.to.node) continue;
        const es = this._edgeState(edge);
        this._geom(es);
        if (!es.pts) continue;
        const disp = edge.path && edge.path.display;
        if (disp && !this.hidden.has(disp)) { disp.classList.add("ng-path-hidden"); this.hidden.add(disp); }
        const sa = this._nodeState(edge.from.node), sb = this._nodeState(edge.to.node);
        const own = edge.color ? toLin(hexRgb(canvasColor(edge.color, BONE))) : null;
        es.ca = own || sa.lin; es.cb = own || sb.lin;
        es.selected = sel.has(edge);
        es.glow *= Math.exp(-dt * 2);
        edges.push(es);
        // направление импульсов — по стрелкам
        const fa = edge.from.end === "arrow", ta = edge.to.end !== "none";
        const fwd = ta || !fa, back = fa;
        es.dir = fwd && back ? 0 : back ? -1 : 1;
        if (fwd) { if (!outs.has(edge.from.node)) outs.set(edge.from.node, []); outs.get(edge.from.node).push({ es, rev: false, to: edge.to.node }); }
        if (back) { if (!outs.has(edge.to.node)) outs.set(edge.to.node, []); outs.get(edge.to.node).push({ es, rev: true, to: edge.from.node }); }
      }
      if (this.estate.size > edges.length + 20) for (const k of [...this.estate.keys()]) if (!edgeMap.has(k.id)) this.estate.delete(k);
      S.edges = edges;

      // активность: спонтанные вспышки, цепочки по схеме, отклик на выделение
      const act = this.opts.activity;
      for (const st of nodes) {
        st.flash *= Math.exp(-dt * 2.2);
        if (st.refr > 0) st.refr -= dt;
        if (act > 0 && st.refr <= 0 && outs.has(st.node) && Math.random() < 0.03 * act * dt * Math.sqrt(outs.get(st.node).length)) this._fire(st, outs, false);
      }
      for (const item of sel) {
        if (!this.lastSel.has(item) && this.nstate.has(item)) this._fire(this.nstate.get(item), outs, true);
      }
      this.lastSel = new Set(sel);
      for (let i = S.signals.length - 1; i >= 0; i--) {
        const s = S.signals[i];
        if (!edges.includes(s.es)) { S.signals.splice(i, 1); continue; }
        s.t += (s.sp * dt) / Math.max(30, s.es.len);
        s.es.glow = Math.max(s.es.glow, 0.6);
        if (s.t >= 1) {
          S.signals.splice(i, 1);
          const st = this.nstate.get(s.to);
          if (st) {
            st.flash = Math.max(st.flash, 0.9);
            if (st.refr <= 0 && Math.random() < 0.72) this._fire(st, outs, false);
          }
        }
      }

      this.scene.render(S);

      // вспышка карточки — через CSS-переменную (обводка и свечение в styles.css)
      for (const st of nodes) {
        const f = st.flash < 0.01 ? 0 : st.flash;
        if (Math.abs(f - st.cssF) > 0.03 || (f === 0 && st.cssF !== 0)) {
          st.cssF = f;
          if (st.node.nodeEl) st.node.nodeEl.style.setProperty("--ng-flash", f.toFixed(2));
        }
      }
    }
    destroy() {
      this._destroyed = true;
      window.cancelAnimationFrame(this.raf);
      this._ro && this._ro.disconnect();
      for (const el of this.hidden) el.classList.remove("ng-path-hidden");
      this.hidden.clear();
      for (const st of this.nstate.values()) if (st.node.nodeEl) st.node.nodeEl.style.removeProperty("--ng-flash");
      if (this.scene) this.scene.dispose();
      this.glc.remove();
      this.wrap.classList.remove("ng-canvas", "ng-canvas-nogl");
    }
  }

  return { buildGraph, fromCore, NeuralRenderer, GLScene, CoreSkin, CanvasSkin, PALETTE, ROOT_COLOR, SHADERS, rand, hexRgb, toLin };
})();


/* ------------------------------------------------------------------ */
/* Flora 3D — объёмный живой организм хранилища                        */
/* Заметка = яркая точка, ссылка = тонкая нить, вокруг — декоративная   */
/* пыль, которая повторяет структуру связей, но заметкой не считается.  */
/* Свой WebGL2-рендер: перспектива, глубина, HDR-свечение. Без зависимостей. */
/* ------------------------------------------------------------------ */
const F3D = (function () {
  "use strict";
  const rand = NG.rand, hexRgb = NG.hexRgb, toLin = NG.toLin;

  const PALETTES = [
    { id: "flora", name: () => L("Флора", "Flora"), c: NG.PALETTE },
    { id: "aurora", name: () => L("Аврора", "Aurora"), c: ["#ff5e7a", "#ffb347", "#ffe66d", "#5df2a0", "#42c9f5", "#7b8cff", "#d17bff", "#ff8ad8"] },
    { id: "ice", name: () => L("Лёд", "Ice"), c: ["#42c9f5", "#9be6ff", "#3d8bff", "#c4f3ff", "#5ee6e0", "#7aa8ff", "#e2f9ff", "#2fb4d8"] },
    { id: "emerald", name: () => L("Изумруд", "Emerald"), c: ["#47e6ad", "#a4f5c8", "#1fbf7a", "#c9f7a6", "#6ef0d0", "#2fd35f", "#e3ffcf", "#12a680"] },
    { id: "violet", name: () => L("Фиалка", "Violet"), c: ["#a58bff", "#d6b8ff", "#7b5cff", "#f0a8ff", "#8fb4ff", "#c07bff", "#ffd0f5", "#6a6cff"] },
    { id: "coral", name: () => L("Коралл", "Coral"), c: ["#ff7f90", "#ffb38a", "#ff4f6d", "#ffd28a", "#ff9bc0", "#ff6a3d", "#ffe2b8", "#e0486b"] },
    { id: "mono", name: () => L("Моно", "Mono"), c: ["#ffffff", "#cfd6e2", "#a9b4c6", "#eef2f8", "#bcc5d4", "#95a2b7", "#f6f8fb", "#b3bece"] },
  ];
  const DEFAULTS = {
    palette: "flora", form: "organism", groupBy: "folder", labels: "groups",
    density: 40000, pointSize: 1, links: 0.6, glow: 1, speed: 1,
    fires: 1, wave: 0.5, turning: true, motion: true, clickOpens: false,
  };
  const FOV = (42 * Math.PI) / 180;
  const WORLD = 100;          // радиус сцены в мировых единицах
  const MAX_LINES = 16000;    // одновременно видимых связей
  const GOLD = 2.399963229728653;
  const FORMS = ["organism", "brain", "anatomy", "spheres", "galaxy"];
  const fitOf = (f) => { const sh = F3S.get(f); return sh ? sh.fit || 1 : ({ brain: 1.04, anatomy: 1.1, galaxy: 1.0, spheres: 0.9 }[f] || 0.86); };
  const FAN_B = 16, FAN_L = 44, FS = 12;   // вспышки: сколько одновременно, лучей в каждой, чисел на вершину
  const FAN_DUR = 1.7;

  /* ---------- нервная система: позвоночник и нервы ---------- */
  const NV = 26;                             // позвонков
  function spinePt(t, o) {                   // t: 0 — у основания мозга, 1 — низ
    o[0] = 0; o[1] = 40 - 138 * t; o[2] = -8 + 7 * Math.sin(t * 5.4 + 0.4) * (1 - 0.35 * t) - 4 * t;
  }
  function nervePt(i, side, u, o) {          // i-й позвонок, u: 0..1 вдоль нерва
    const t = (i + 0.5) / NV;
    spinePt(t, o);
    if (t < 0.48) {                          // рёбра: дуги вперёд и вниз, шире всего посередине
      const k = Math.sin(Math.PI * Math.min(1, (t / 0.48) * 0.9 + 0.1)), a = u * Math.PI * 0.82;
      o[0] += side * (14 + 22 * k) * Math.sin(a); o[2] += (10 + 12 * k) * (1 - Math.cos(a)); o[1] -= 12 * u + 5 * u * u;
    } else {                                 // нижние нервы свисают в стороны
      const k = (t - 0.48) / 0.52;
      o[0] += side * (30 - 16 * k) * (1 - Math.pow(1 - u, 2)); o[1] -= (26 + 26 * (1 - k)) * u * u + 6 * u; o[2] += 5 * u;
    }
  }

  /* ---------- математика камеры ---------- */
  function persp(o, fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    o.fill(0); o[0] = f / aspect; o[5] = f; o[10] = (far + near) * nf; o[11] = -1; o[14] = 2 * far * near * nf;
  }
  function lookAt(o, ex, ey, ez, cx, cy, cz) {
    let zx = ex - cx, zy = ey - cy, zz = ez - cz;
    let l = Math.hypot(zx, zy, zz) || 1; zx /= l; zy /= l; zz /= l;
    let xx = zz, xy = 0, xz = -zx;                      // up(0,1,0) × z
    l = Math.hypot(xx, xy, xz) || 1; xx /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    o[0] = xx; o[1] = yx; o[2] = zx; o[3] = 0;
    o[4] = xy; o[5] = yy; o[6] = zy; o[7] = 0;
    o[8] = xz; o[9] = yz; o[10] = zz; o[11] = 0;
    o[12] = -(xx * ex + xy * ey + xz * ez); o[13] = -(yx * ex + yy * ey + yz * ez); o[14] = -(zx * ex + zy * ey + zz * ez); o[15] = 1;
  }
  function mul(o, a, b) {
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
  }
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

  /* ------------------------------------------------------------------ */
  /* Модель: группы и стабильная 3D-раскладка                            */
  /* Одна и та же база всегда даёт одну и ту же форму: случайность берётся */
  /* из пути заметки, а не из Math.random.                                */
  /* ------------------------------------------------------------------ */
  function groupKeys(nodes, adj, deg, by) {
    const N = nodes.length, keys = new Array(N), names = new Map();
    if (by === "tag") {
      const freq = new Map();
      for (const n of nodes) for (const t of n.tags || []) freq.set(t, (freq.get(t) || 0) + 1);
      for (let i = 0; i < N; i++) {
        let best = "", bc = 0;
        for (const t of nodes[i].tags || []) { const c = freq.get(t); if (c > bc || (c === bc && t < best)) { best = t; bc = c; } }
        keys[i] = best;
        if (!names.has(best)) names.set(best, best ? "#" + best : L("Без тегов", "No tags"));
      }
    } else if (by === "links") {
      // сообщества по ссылкам: каждая заметка берёт самую частую метку соседей
      const lab = new Int32Array(N);
      for (let i = 0; i < N; i++) lab[i] = i;
      const cnt = new Map();
      for (let it = 0; it < 14; it++) {
        let changed = 0;
        for (let i = 0; i < N; i++) {
          const a = adj[i];
          if (!a.length) continue;
          cnt.clear();
          let best = lab[i], bc = 0;
          for (let k = 0; k < a.length; k++) {
            const l = lab[a[k]], c = (cnt.get(l) || 0) + 1 + deg[a[k]] * 0.001;
            cnt.set(l, c);
            if (c > bc || (c === bc && l < best)) { best = l; bc = c; }
          }
          if (best !== lab[i]) { lab[i] = best; changed++; }
        }
        if (!changed) break;
      }
      const hub = new Map();
      for (let i = 0; i < N; i++) { if (!adj[i].length) continue; const h = hub.get(lab[i]); if (h == null || deg[i] > deg[h]) hub.set(lab[i], i); }
      for (let i = 0; i < N; i++) {
        if (!adj[i].length) { keys[i] = ""; names.set("", L("Без связей", "Unlinked")); continue; }
        const h = hub.get(lab[i]);
        keys[i] = "c:" + nodes[h].id;
        if (!names.has(keys[i])) names.set(keys[i], nodes[h].title);
      }
    } else {
      // папки: верхний уровень, а если их всего одна-две — на уровень глубже
      const top = (f, d) => f.split("/").slice(0, d).join("/");
      const tops = new Set();
      let deeper = false;
      for (const n of nodes) { tops.add(top(n.folder || "", 1)); if ((n.folder || "").indexOf("/") > 0) deeper = true; }
      const d = tops.size < 3 && deeper ? 2 : 1;
      for (let i = 0; i < N; i++) {
        const k = top(nodes[i].folder || "", d);
        keys[i] = k;
        if (!names.has(k)) names.set(k, k ? k.slice(k.lastIndexOf("/") + 1) : L("Корень хранилища", "Vault root"));
      }
    }
    return { keys, names };
  }

  // упаковка шаров: большие — к центру, без пересечений, связанные тянутся друг к другу
  function pack(n, rad, links, gap, seed, flat) {
    const X = new Float32Array(3 * n);
    if (n < 2) return X;
    const rnd = rand(seed);
    let vol = 0;
    for (let i = 0; i < n; i++) {
      const r = rad[i];
      if (i) {
        const y = rnd() * 2 - 1, a = rnd() * 6.2832, q = Math.sqrt(1 - y * y), d = Math.cbrt(vol) * 1.05 + r;
        X[i * 3] = Math.cos(a) * q * d; X[i * 3 + 1] = y * d; X[i * 3 + 2] = Math.sin(a) * q * d;
      }
      vol += r * r * r;
    }
    const iters = n > 1800 ? 0 : Math.min(180, Math.max(24, Math.floor(4e6 / (n * n))));
    for (let it = 0; it < iters; it++) {
      const settle = it >= iters - 14;      // last passes only push apart, so nothing ends up overlapping
      for (let i = 0; i < n; i++) {
        const ix = i * 3;
        for (let j = i + 1; j < n; j++) {
          const jx = j * 3;
          let dx = X[jx] - X[ix], dy = X[jx + 1] - X[ix + 1], dz = X[jx + 2] - X[ix + 2];
          const min = rad[i] + rad[j] + gap, d2 = dx * dx + dy * dy + dz * dz;
          if (d2 >= min * min) continue;
          let d = Math.sqrt(d2);
          if (d < 1e-4) { dx = 0.01 * (i + 1); dy = 0.013; dz = -0.007 * (j + 1); d = Math.hypot(dx, dy, dz); }
          const push = (min - d) / d, wi = rad[j] / (rad[i] + rad[j]), wj = 1 - wi;
          X[ix] -= dx * push * wi; X[ix + 1] -= dy * push * wi; X[ix + 2] -= dz * push * wi;
          X[jx] += dx * push * wj; X[jx + 1] += dy * push * wj; X[jx + 2] += dz * push * wj;
        }
      }
      if (links && !settle) for (let k = 0; k < links.length; k++) {
        const l = links[k], ix = l[0] * 3, jx = l[1] * 3;
        const dx = X[jx] - X[ix], dy = X[jx + 1] - X[ix + 1], dz = X[jx + 2] - X[ix + 2];
        const d = Math.hypot(dx, dy, dz), min = rad[l[0]] + rad[l[1]] + gap;
        if (d <= min) continue;
        const pull = ((d - min) / d) * 0.03 * Math.min(1, l[2] / 8);
        X[ix] += dx * pull; X[ix + 1] += dy * pull; X[ix + 2] += dz * pull;
        X[jx] -= dx * pull; X[jx + 1] -= dy * pull; X[jx + 2] -= dz * pull;
      }
      if (!settle) for (let i = 0; i < 3 * n; i++) X[i] *= 0.988;
      if (flat) for (let i = 0; i < n; i++) X[i * 3 + 1] *= settle ? 0 : 0.7;   // spheres lie in one plane, so none hides behind another
    }
    return X;
  }

  function buildModel(g, s) {
    const nodes = g.nodes, N = nodes.length;
    const idx = new Map();
    for (let i = 0; i < N; i++) idx.set(nodes[i].id, i);
    const adj = Array.from({ length: N }, () => []);
    const edges = [];
    for (const e of g.edges) {
      const a = idx.get(e.a), b = idx.get(e.b);
      if (a == null || b == null || a === b) continue;
      adj[a].push(b); adj[b].push(a); edges.push([a, b, e.w || 1]);
    }
    const deg = new Int32Array(N);
    for (let i = 0; i < N; i++) deg[i] = adj[i].length;
    const h1 = new Float32Array(N), h2 = new Float32Array(N);
    for (let i = 0; i < N; i++) { const r = rand(nodes[i].id); h1[i] = r(); h2[i] = r(); }
    const byDeg = (p, q) => deg[q] - deg[p] || (nodes[p].id < nodes[q].id ? -1 : 1);
    for (let i = 0; i < N; i++) adj[i].sort(byDeg);

    // группы
    const gk = groupKeys(nodes, adj, deg, s.groupBy);
    const cmap = new Map();
    for (let i = 0; i < N; i++) {
      let c = cmap.get(gk.keys[i]);
      if (!c) { c = { key: gk.keys[i], name: gk.names.get(gk.keys[i]), nodes: [] }; cmap.set(c.key, c); }
      c.nodes.push(i);
    }
    const clusters = [...cmap.values()].sort((p, q) => q.nodes.length - p.nodes.length || (p.key < q.key ? -1 : 1));
    const cof = new Int32Array(N);
    clusters.forEach((c, ci) => { c.i = ci; for (const i of c.nodes) cof[i] = ci; });

    // раскладка внутри группы: дерево связей растёт от самой связанной заметки
    const P = new Float32Array(3 * N);
    const par = new Int32Array(N), dep = new Int32Array(N), sub = new Int32Array(N), seen = new Uint8Array(N);
    const D = new Float32Array(3 * N);
    const crad = new Float32Array(clusters.length);
    for (const c of clusters) {
      const order = c.nodes.slice().sort(byDeg);
      const comps = [], loose = [];
      for (const root of order) {
        if (seen[root]) continue;
        seen[root] = 1;
        let has = false;
        for (const j of adj[root]) if (cof[j] === c.i) { has = true; break; }
        if (!has) { loose.push(root); continue; }
        const ord = [root];
        par[root] = -1; dep[root] = 0;
        for (let q = 0; q < ord.length; q++) {
          const u = ord[q];
          for (const v of adj[u]) if (!seen[v] && cof[v] === c.i) { seen[v] = 1; par[v] = u; dep[v] = dep[u] + 1; ord.push(v); }
        }
        for (let q = ord.length - 1; q >= 0; q--) { const u = ord[q]; sub[u] = (sub[u] || 0) + 1; if (par[u] >= 0) sub[par[u]] = (sub[par[u]] || 0) + sub[u]; }
        const kids = new Map();
        for (const u of ord) if (par[u] >= 0) { const l = kids.get(par[u]); if (l) l.push(u); else kids.set(par[u], [u]); }
        P[root * 3] = P[root * 3 + 1] = P[root * 3 + 2] = 0;
        let R = 0;
        for (const u of ord) {
          const ch = kids.get(u);
          if (!ch) continue;
          const k = ch.length, ux = u * 3;
          const dx = D[ux], dy = D[ux + 1], dz = D[ux + 2];
          let ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0, cap = 0;
          if (par[u] >= 0) {
            // базис вокруг направления роста
            if (Math.abs(dy) < 0.9) { ax = dz; ay = 0; az = -dx; } else { ax = 0; ay = -dz; az = dy; }
            const l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l;
            bx = dy * az - dz * ay; by = dz * ax - dx * az; bz = dx * ay - dy * ax;
            cap = Math.min(1.3, 0.3 + 0.17 * Math.sqrt(k));
          }
          const a0 = h1[u] * 6.2832;
          for (let i = 0; i < k; i++) {
            const v = ch[i], vx = v * 3;
            let nx, ny, nz;
            if (par[u] < 0) {
              const y = 1 - (2 * (i + 0.5)) / k, q = Math.sqrt(Math.max(0, 1 - y * y)), a = i * GOLD + a0;
              nx = Math.cos(a) * q; ny = y; nz = Math.sin(a) * q;
            } else {
              const ct = 1 - ((i + 0.5) / k) * (1 - Math.cos(cap)), st = Math.sqrt(Math.max(0, 1 - ct * ct)), a = i * GOLD + a0;
              const ca = Math.cos(a) * st, sa = Math.sin(a) * st;
              nx = dx * ct + ax * ca + bx * sa; ny = dy * ct + ay * ca + by * sa; nz = dz * ct + az * ca + bz * sa;
            }
            const len = (0.9 + 0.55 * Math.log2(1 + sub[v])) * Math.max(0.42, Math.pow(0.9, dep[v])) * (0.78 + 0.44 * h2[v]) * (1 + 0.06 * Math.sqrt(k));
            D[vx] = nx; D[vx + 1] = ny; D[vx + 2] = nz;
            P[vx] = P[ux] + nx * len; P[vx + 1] = P[ux + 1] + ny * len; P[vx + 2] = P[ux + 2] + nz * len;
            const r = Math.hypot(P[vx], P[vx + 1], P[vx + 2]);
            if (r > R) R = r;
          }
        }
        comps.push({ ord, r: R + 0.8 });
      }
      comps.sort((p, q) => q.ord.length - p.ord.length);
      const rr = new Float32Array(comps.length);
      comps.forEach((cp, i) => (rr[i] = cp.r));
      const cx = pack(comps.length, rr, null, 0.3, "comp:" + c.key);
      let Rin = 0;
      comps.forEach((cp, i) => {
        const ox = cx[i * 3], oy = cx[i * 3 + 1], oz = cx[i * 3 + 2];
        for (const u of cp.ord) { P[u * 3] += ox; P[u * 3 + 1] += oy; P[u * 3 + 2] += oz; }
        Rin = Math.max(Rin, Math.hypot(ox, oy, oz) + cp.r);
      });
      // заметки без связей внутри группы — рассеянное облако
      const m = loose.length;
      let Rl = 0;
      if (m) {
        Rl = Math.max(Rin * 1.22, 1.25 * Math.cbrt(m) + 0.5);
        for (const u of loose) {
          const y = h1[u] * 2 - 1, a = h2[u] * 6.2832, q = Math.sqrt(1 - y * y);
          const t = (h1[u] * 7.31 + h2[u] * 3.17) % 1;
          const r = Rin ? Rl * (0.5 + 0.5 * Math.cbrt(t)) : Rl * Math.pow(t, 0.55);
          P[u * 3] = Math.cos(a) * q * r; P[u * 3 + 1] = y * r; P[u * 3 + 2] = Math.sin(a) * q * r;
        }
      }
      crad[c.i] = Math.max(Rin, Rl) + 0.5;
      if (s.form === "spheres") {
        // группа — шар: самая связанная заметка в центре, остальные на оболочке, связи расходятся веером
        const n = order.length, Rs = 1.15 * Math.cbrt(n) + 0.9, a0 = h1[order[0]] * 6.2832;
        for (let k = 0; k < n; k++) {
          const u = order[k], y = 1 - (2 * (k + 0.5)) / n, q = Math.sqrt(Math.max(0, 1 - y * y)), a = k * GOLD + a0;
          const r = k === 0 && n > 3 ? 0 : Rs * (0.84 + 0.16 * h2[u]);
          P[u * 3] = Math.cos(a) * q * r; P[u * 3 + 1] = y * r; P[u * 3 + 2] = Math.sin(a) * q * r;
        }
        c.rs = Rs;
        crad[c.i] = Rs + 0.6;
      }
    }

    // группы в пространстве: связанные — ближе
    const cl = new Map();
    for (const e of edges) {
      const a = cof[e[0]], b = cof[e[1]];
      if (a === b) continue;
      const k = a < b ? a * 65536 + b : b * 65536 + a;
      const l = cl.get(k);
      if (l) l[2] += 1; else cl.set(k, [Math.min(a, b), Math.max(a, b), 1]);
    }
    let avg = 0;
    for (let i = 0; i < crad.length; i++) avg += crad[i];
    avg /= crad.length || 1;
    const cc = pack(clusters.length, crad, [...cl.values()], avg * 0.5, "clusters:" + s.groupBy, s.form === "spheres");
    for (let i = 0; i < N; i++) { const c = cof[i] * 3; P[i * 3] += cc[c]; P[i * 3 + 1] += cc[c + 1]; P[i * 3 + 2] += cc[c + 2]; }

    // центр и масштаб: вся сцена в шаре радиуса WORLD
    let mx = 0, my = 0, mz = 0;
    for (let i = 0; i < N; i++) { mx += P[i * 3]; my += P[i * 3 + 1]; mz += P[i * 3 + 2]; }
    if (N) { mx /= N; my /= N; mz /= N; }
    const rs = new Float32Array(N);
    for (let i = 0; i < N; i++) rs[i] = Math.hypot(P[i * 3] - mx, P[i * 3 + 1] - my, P[i * 3 + 2] - mz);
    const sorted = rs.slice().sort();
    const whole = s.form === "spheres";   // spheres keep their exact size, so scale by the farthest note instead
    const R = N ? Math.max(1e-3, whole ? sorted[N - 1] / 1.2 : sorted[Math.min(N - 1, Math.floor(N * 0.96))]) : 1;   // радиус основной массы
    const unit = N > 1 ? (WORLD * 0.8) / R : WORLD / 4;
    for (let i = 0; i < N; i++) {
      // основная масса занимает 80% радиуса; редкие дальние заметки мягко прижаты к границе сцены
      const r = rs[i] * unit, lim = WORLD * 0.8;
      const k = r > lim && !whole ? ((lim + WORLD * 0.2 * (1 - Math.exp(-(r - lim) / (WORLD * 0.2)))) / r) * unit : unit;
      P[i * 3] = (P[i * 3] - mx) * k; P[i * 3 + 1] = (P[i * 3 + 1] - my) * k; P[i * 3 + 2] = (P[i * 3 + 2] - mz) * k;
    }
    const fitR = WORLD * fitOf(s.form);

    if (s.form === "brain" || s.form === "anatomy") {
      // те же группы, вписанные в объём мозга: два полушария, плоское основание
      for (let i = 0; i < N; i++) {
        const x = P[i * 3], y = P[i * 3 + 1];
        P[i * 3] = x * 0.8 + (x >= 0 ? 5 : -5);
        P[i * 3 + 1] = y * (y > 0 ? 0.72 : 0.5) + 8;
        P[i * 3 + 2] *= 1.12;
      }
      if (s.form === "anatomy") {
        // нервная система: мозг наверху, ниже — позвоночник и нервы из частиц
        for (let i = 0; i < N; i++) { P[i * 3] *= 0.36; P[i * 3 + 1] = P[i * 3 + 1] * 0.36 + 58; P[i * 3 + 2] *= 0.36; }
      }
    } else if (s.form === "galaxy") {
      // галактика: группы ложатся вдоль спиральных рукавов, большие — ближе к ядру
      const A = clamp(clusters.length, 2, 5), armN = new Float32Array(A), armK = new Float32Array(A);
      clusters.forEach((c, ci) => { c.arm = ci % A; armN[c.arm] += c.nodes.length; });
      for (const c of clusters) {
        const ord = c.nodes.slice().sort((p, q) => P[p * 3] - P[q * 3] || p - q);   // соседи по раскладке остаются рядом
        for (const i of ord) {
          const t = (armK[c.arm]++ + 0.5) / armN[c.arm];
          const r = 9 + 84 * Math.sqrt(t), th = (c.arm * 6.2832) / A + 2.1 * Math.log(1 + r / 9);
          const dr = (h1[i] - 0.5) * 2 * (2.5 + 0.09 * r), w = (h2[i] - 0.5) * 2 * (2.5 + 0.11 * r);
          const y = (((h1[i] * 13.7) % 1) - 0.5) * 2 * (5 * Math.max(0, 1 - r / 120) + 1.2);
          P[i * 3] = Math.cos(th) * (r + dr) - Math.sin(th) * w; P[i * 3 + 1] = y; P[i * 3 + 2] = Math.sin(th) * (r + dr) + Math.cos(th) * w;
        }
      }
    }
    // фигура из каталога: заметки садятся на точки формы, группы идут по ней полосами
    const shape = F3S.get(s.form);
    let bands = null;
    if (shape && N) {
      const rf = rand("fig:" + shape.id), S = shape.scale || 94, o = [0, 0, 0, 0];
      const Q = new Float32Array(N * 3), K = new Float32Array(N);
      for (let i = 0; i < N; i++) {
        for (let tr = 0; tr < 6; tr++) { o[3] = 0; if (shape.sample(rf, o) !== 1) break; }     // заметки — на детали, а не на бледный контур
        Q[i * 3] = o[0] * S; Q[i * 3 + 1] = o[1] * S; Q[i * 3 + 2] = o[2] * S; K[i] = F3S.keyOf(shape, o);
      }
      const pts = [...Array(N).keys()].sort((a, b) => K[a] - K[b] || a - b);
      const ord = [...Array(N).keys()].sort((a, b) => cof[a] - cof[b] || P[a * 3] - P[b * 3] || a - b);
      const NP = new Float32Array(N * 3), keys = new Float32Array(N), kc = new Int32Array(N);
      for (let k = 0; k < N; k++) {
        const i = ord[k], j = pts[k];
        NP[i * 3] = Q[j * 3]; NP[i * 3 + 1] = Q[j * 3 + 1]; NP[i * 3 + 2] = Q[j * 3 + 2]; keys[k] = K[j]; kc[k] = cof[i];
      }
      P.set(NP);
      bands = { keys, kc };
    }
    for (const c of clusters) {
      let x = 0, y = 0, z = 0;
      for (const i of c.nodes) { x += P[i * 3]; y += P[i * 3 + 1]; z += P[i * 3 + 2]; }
      const n = c.nodes.length; x /= n; y /= n; z /= n;
      let r2 = 0;
      for (const i of c.nodes) { const dx = P[i * 3] - x, dy = P[i * 3 + 1] - y, dz = P[i * 3 + 2] - z; r2 += dx * dx + dy * dy + dz * dz; }
      c.x = x; c.y = y; c.z = z; c.r = Math.max(unit * 0.8, Math.sqrt(r2 / n) * 1.5);
    }
    return { nodes, N, adj, deg, edges, clusters, cof, P, unit, idx, h1, h2, fitR, shape, bands };
  }

  // точка мозга (единичные координаты): кора с извилинами, височные доли, мозжечок, ствол
  // x — вправо, y — вверх, z — вперёд (лоб)
  function brainPoint(rnd, out) {
    const pick = rnd();
    if (pick < 0.6) {
      for (let tries = 0; tries < 14; tries++) {
        const y = rnd() * 2 - 1, a = rnd() * 6.2832, q = Math.sqrt(1 - y * y);
        const dx = Math.cos(a) * q, dy = y, dz = Math.sin(a) * q;
        if (dy < -0.6) continue;
        // извилины: волнистые гребни, в бороздах точек почти нет
        const f1 = Math.sin(dx * 10 + Math.sin(dz * 7 + dy * 4) * 1.9 + dy * 6), f2 = Math.cos(dz * 9 + Math.sin(dx * 7 - dy * 3) * 1.6);
        const fold = Math.abs(f1 * f2);
        if (rnd() > 0.08 + 0.92 * Math.pow(fold, 0.8)) continue;
        if (Math.abs(dx) > 0.42 && dz > -0.5 && dz < 0.5 && Math.abs(dy - (-0.02 - 0.3 * dz)) < 0.03) continue;      // боковая борозда
        if (dy > 0.15 && Math.abs(dz - (-0.02 - 0.32 * (1 - dy))) < 0.022) continue;                                 // центральная борозда
        let r = 1 + 0.04 * fold;
        r *= 1 - 0.24 * Math.exp(-(dx * dx) / 0.01) * clamp((dy + 0.15) / 0.5, 0, 1);    // щель между полушариями
        r *= 1 + 0.07 * clamp(dz, 0, 1) * clamp(dy + 0.2, 0, 1);                          // лоб чуть выше
        r *= 1 - 0.09 * clamp(-dz - 0.5, 0, 1);                                           // затылок уже
        r *= 1 - 0.09 * rnd() * rnd();                                                    // толщина коры
        out[0] = dx * 0.84 * r; out[1] = dy * (dy > 0 ? 0.74 : 0.5) * r + 0.08; out[2] = dz * 1.1 * r;
        return 0;
      }
    }
    if (pick < 0.7) {
      // височные доли: два вытянутых овала снизу по бокам
      const y = rnd() * 2 - 1, a = rnd() * 6.2832, q = Math.sqrt(1 - y * y), side = rnd() < 0.5 ? -1 : 1;
      const r = 1 - 0.1 * rnd() * rnd();
      out[0] = side * 0.5 + Math.cos(a) * q * 0.3 * r; out[1] = -0.3 + y * 0.2 * r; out[2] = 0.18 + Math.sin(a) * q * 0.56 * r;
      return 0;
    }
    if (pick < 0.78) {
      // редкий внутренний объём, чтобы форма не выглядела пустой скорлупой
      const y = rnd() * 2 - 1, a = rnd() * 6.2832, q = Math.sqrt(1 - y * y), r = Math.cbrt(rnd()) * 0.9;
      out[0] = Math.cos(a) * q * 0.8 * r; out[1] = y * (y > 0 ? 0.7 : 0.46) * r + 0.08; out[2] = Math.sin(a) * q * 1.04 * r;
      return 3;
    }
    if (pick < 0.92) {
      for (let tries = 0; tries < 8; tries++) {
        const y = rnd() * 2 - 1, a = rnd() * 6.2832, q = Math.sqrt(1 - y * y);
        if (rnd() > 0.2 + 0.8 * Math.abs(Math.sin(y * 30))) continue;                     // листки мозжечка
        const r = 1 - 0.08 * rnd() * rnd();
        out[0] = Math.cos(a) * q * 0.52 * r; out[1] = y * 0.24 * r - 0.5; out[2] = Math.sin(a) * q * 0.34 * r - 0.68;
        return 1;
      }
    }
    const t = rnd(), a = rnd() * 6.2832, r = (0.13 - 0.06 * t) * (0.9 + 0.1 * rnd());
    out[0] = Math.cos(a) * r; out[1] = -0.42 - t * 0.78; out[2] = Math.sin(a) * r - 0.24 - t * 0.16;
    return 2;
  }

  /* ------------------------------------------------------------------ */
  /* Шейдеры                                                             */
  /* ------------------------------------------------------------------ */
  const SH = {
    pointV: `#version 300 es
    layout(location=0) in vec3 a_from; layout(location=1) in vec3 a_to; layout(location=2) in vec4 a_col; layout(location=3) in vec4 a_misc; layout(location=4) in float a_hl; layout(location=5) in vec3 a_colFrom;
    uniform mat4 u_vp; uniform float u_mix, u_time, u_px, u_size, u_motion, u_focusC, u_dim, u_dustDim, u_fog0, u_fog1, u_dpr, u_maxPt, u_stream, u_fade, u_wave, u_focus, u_minNode;
    uniform float u_flap, u_sway, u_beat;
    // живые формы: взмах крыльев, колыхание щупалец, биение сердца
    vec3 alive(vec3 p, float t) {
      if (u_flap > 0.0) { float a = u_flap * sin(t * 3.4); p.z += abs(p.x) * sin(a); p.x *= cos(a); }
      if (u_sway > 0.0) {
        float d = max(0.0, 50.0 - p.y) / 100.0;
        p.x += u_sway * 14.0 * d * d * sin(t * 1.2 + p.y * 0.07); p.z += u_sway * 14.0 * d * d * cos(t * 0.9 + p.y * 0.05);
        if (p.y > 50.0) p.xz *= 1.0 + u_sway * 0.05 * sin(t * 1.9);
      }
      if (u_beat > 0.0) { float f = fract(t * 1.05) * 6.0; p *= 1.0 + u_beat * (exp(-(f - 0.6) * (f - 0.6) * 8.0) + 0.55 * exp(-(f - 1.9) * (f - 1.9) * 8.0)); }
      return p;
    }
    uniform float u_build;
    // сборка по порядку: снизу вверх, из центра или слева направо; у каждой частицы своя небольшая задержка
    float build(vec3 to, float ph) {
      float ord = u_build < 0.5 ? ph : u_build < 1.5 ? clamp(to.y / 200.0 + 0.5, 0.0, 1.0) : u_build < 2.5 ? clamp(length(to) / 120.0, 0.0, 1.0) : clamp(to.x / 200.0 + 0.5, 0.0, 1.0);
      ord = mix(ord, ph, 0.16);
      float m = clamp(u_mix * 2.1 - ord * 1.1, 0.0, 1.0);
      return m * m * (3.0 - 2.0 * m);
    }
    out vec4 v_col; out float v_kind; out float v_px; out float v_ph;
    void main(){
      float ph = a_misc.y, kind = a_misc.w, inten = a_col.a, cm = 1.0;
      vec3 p;
      if (u_stream > 0.5) {
        float t = fract(ph * 7.0 + u_time * 0.11);      // частица течёт от выбранной заметки к соседу
        p = mix(a_from, a_to, t);
        inten *= sin(t * 3.14159);
      } else {
        float m = build(a_to, ph);
        cm = m;
        p = mix(a_from, a_to, m);
        p += sin(m * 3.14159) * (4.0 + 9.0 * ph) * vec3(sin(ph * 40.0), cos(ph * 27.0), sin(ph * 61.0));   // вихрь при перестройке
        if (kind < 0.5) p += 0.55 * u_motion * vec3(sin(u_time * 0.31 + ph * 6.283), sin(u_time * 0.23 + ph * 12.7), sin(u_time * 0.27 + ph * 19.1));
      }
      inten *= 1.0 - 0.45 * sin(cm * 3.14159);       // в полёте частица тусклее: посреди перестройки нет белого кома
      if (u_stream < 0.5) p = alive(p, u_time);
      p *= 1.0 + 0.011 * u_motion * sin(u_time * 0.42 - length(p) * 0.035);                       // дыхание
      vec4 clip = u_vp * vec4(p, 1.0);
      gl_Position = clip;
      float w = max(clip.w, 0.001);
      float size = a_misc.x * u_size * u_px / w;
      if (kind > 0.5) size *= 1.0 + 0.14 * u_motion * sin(u_time * 1.3 + ph * 43.0);              // нейроны слегка пульсируют
      float fog = clamp((u_fog1 - w) / (u_fog1 - u_fog0), 0.0, 1.0);
      inten *= mix(0.08, 1.0, fog * fog);
      // волны активности: области медленно разгораются и гаснут
      float wv = sin(dot(p, vec3(0.031, 0.043, 0.027)) - u_time * 0.5 + sin(p.y * 0.035 + u_time * 0.17) * 1.6);
      inten *= 1.0 - u_wave * u_motion * (kind > 0.5 ? 0.35 : 0.8) * (1.0 - smoothstep(-0.5, 0.6, wv));
      // глубина резкости: вдали от плоскости фокуса точка мягче и шире
      float coc = clamp(abs(w - u_focus) / u_focus, 0.0, 1.0);
      size *= 1.0 + 0.15 * coc; inten /= 1.0 + 0.5 * coc;
      float focus = (u_focusC < 0.0 || abs(a_misc.z - u_focusC) < 0.5) ? 1.0 : u_dim;
      inten *= focus * a_hl * (kind > 0.5 ? 1.0 : u_dustDim);
      inten *= 1.0 + u_motion * 2.4 * pow(max(0.0, sin(u_time * 0.6 + ph * 97.0)), 28.0);          // редкие вспышки-синапсы
      float minS = kind > 0.5 ? u_minNode * u_dpr : 1.5 * u_dpr;
      if (size < minS) { if (kind < 0.5) inten *= (size * size) / (minS * minS); size = minS; }
      // близкие точки не раздуваются в пятна: размер ограничен, лишний свет гаснет
      float maxS = min(u_maxPt, (kind > 0.5 ? 110.0 : 7.0) * u_dpr);
      if (size > maxS) { if (kind < 0.5) inten *= maxS / size; size = maxS; }
      gl_PointSize = size;
      v_px = size / u_dpr; v_ph = ph;
      inten *= u_fade;
      v_col = vec4(mix(a_colFrom, a_col.rgb, smoothstep(0.3, 0.7, cm)), inten); v_kind = kind;
    }`,
    pointF: `#version 300 es
    precision highp float;
    in vec4 v_col; in float v_kind; in float v_px; in float v_ph; uniform float u_time; out vec4 o;
    void main(){
      vec2 q = gl_PointCoord * 2.0 - 1.0;
      float d2 = dot(q, q);
      if (d2 > 1.0) discard;
      float d = sqrt(d2);
      float soft = exp(-d2 * 4.5) * (1.0 - d2);          // мелкая точка вдали: мягкое зерно, чтобы не мерцала
      vec3 col = v_col.rgb;
      float a;
      if (v_kind > 0.5) {
        // нейрон: светлое ядро с чётким краем, тонкая мембрана и изогнутые отростки — у каждого свои
        float sharp = clamp((v_px - 9.0) / 9.0, 0.0, 1.0);
        float aa = 2.0 / max(v_px, 1.0);
        float core = 1.0 - smoothstep(0.12 - aa, 0.12 + aa, d);
        float ring = exp(-pow((d - 0.215) / max(0.022, aa * 0.8), 2.0)) * 0.7;
        float halo = exp(-d2 * 16.0) * 0.6;
        float th = atan(q.y, q.x), arms = 0.0;
        for (int k = 0; k < 6; k++) {
          float fk = float(k);
          float h = fract(sin(v_ph * 91.7 + fk * 37.3) * 4375.85);
          float a0 = fk * 1.0472 + (h - 0.5) * 0.9 + (h > 0.5 ? 0.3 : -0.3) * sin(d * 4.5 + h * 6.0) + 0.07 * sin(u_time * 0.8 + fk * 2.1 + v_ph * 9.0);
          float da = abs(mod(th - a0 + 3.14159, 6.28318) - 3.14159);
          float len = 0.5 + 0.45 * fract(h * 7.13);
          float w = max(0.02, 1.1 / max(v_px, 1.0)) + 0.035 * (1.0 - d);
          arms += exp(-pow(da * d / w, 2.0)) * smoothstep(len, len * 0.35, d) * step(0.12, d);
        }
        arms = min(arms, 1.0) * 0.6;
        a = mix(soft * 0.5 + exp(-d2 * 26.0) * 1.7, halo + ring + arms, sharp);
        col = mix(col, vec3(1.0), (0.8 * core + 0.25 * arms) * sharp);
        a += core * sharp * 2.6;
      } else {
        // частица: маленький чёткий диск вместо размытого шарика
        float sharp = clamp((v_px - 2.5) / 3.0, 0.0, 1.0);
        float aa = 1.4 / max(v_px, 1.0);
        float disc = 1.0 - smoothstep(0.42 - aa, 0.42 + aa, d);
        a = mix(soft, disc * 1.15 + exp(-d2 * 3.0) * 0.08 * (1.0 - d2), sharp);
      }
      o = vec4(col * v_col.a * a, 1.0);
    }`,
    lineV: `#version 300 es
    layout(location=0) in vec3 a_from; layout(location=1) in vec3 a_to; layout(location=2) in vec4 a_col; layout(location=3) in vec2 a_misc;
    uniform mat4 u_vp; uniform float u_mix, u_time, u_motion, u_focusC, u_dim, u_fog0, u_fog1, u_k;
    uniform float u_flap, u_sway, u_beat;
    // живые формы: взмах крыльев, колыхание щупалец, биение сердца
    vec3 alive(vec3 p, float t) {
      if (u_flap > 0.0) { float a = u_flap * sin(t * 3.4); p.z += abs(p.x) * sin(a); p.x *= cos(a); }
      if (u_sway > 0.0) {
        float d = max(0.0, 50.0 - p.y) / 100.0;
        p.x += u_sway * 14.0 * d * d * sin(t * 1.2 + p.y * 0.07); p.z += u_sway * 14.0 * d * d * cos(t * 0.9 + p.y * 0.05);
        if (p.y > 50.0) p.xz *= 1.0 + u_sway * 0.05 * sin(t * 1.9);
      }
      if (u_beat > 0.0) { float f = fract(t * 1.05) * 6.0; p *= 1.0 + u_beat * (exp(-(f - 0.6) * (f - 0.6) * 8.0) + 0.55 * exp(-(f - 1.9) * (f - 1.9) * 8.0)); }
      return p;
    }
    uniform float u_build;
    // сборка по порядку: снизу вверх, из центра или слева направо; у каждой частицы своя небольшая задержка
    float build(vec3 to, float ph) {
      float ord = u_build < 0.5 ? ph : u_build < 1.5 ? clamp(to.y / 200.0 + 0.5, 0.0, 1.0) : u_build < 2.5 ? clamp(length(to) / 120.0, 0.0, 1.0) : clamp(to.x / 200.0 + 0.5, 0.0, 1.0);
      ord = mix(ord, ph, 0.16);
      float m = clamp(u_mix * 2.1 - ord * 1.1, 0.0, 1.0);
      return m * m * (3.0 - 2.0 * m);
    }
    out vec4 v_col; out float v_t; out float v_ph;
    void main(){
      float m = build(a_to, 0.5);
      vec3 p = alive(mix(a_from, a_to, m), u_time);
      p *= 1.0 + 0.011 * u_motion * sin(u_time * 0.42 - length(p) * 0.035);
      vec4 clip = u_vp * vec4(p, 1.0);
      gl_Position = clip;
      float fog = clamp((u_fog1 - clip.w) / (u_fog1 - u_fog0), 0.0, 1.0);
      float focus = (u_focusC < 0.0 || abs(a_misc.y - u_focusC) < 0.5) ? 1.0 : u_dim;
      float sw = sin(u_mix * 3.14159);
      v_col = vec4(a_col.rgb, a_col.a * u_k * mix(0.06, 1.0, fog * fog) * focus * m * m);
      v_t = mod(a_misc.x, 2.0); v_ph = floor(a_misc.x * 0.5) * 0.61;
    }`,
    lineF: `#version 300 es
    precision highp float;
    in vec4 v_col; in float v_t; in float v_ph; uniform float u_time, u_pulse, u_freq, u_spd; out vec4 o;
    void main(){
      // импульс бежит по связи от одной заметки к другой
      float sg = pow(max(0.0, sin(v_t * u_freq - u_time * u_spd + v_ph)), 12.0);
      o = vec4(v_col.rgb * v_col.a * (1.0 + u_pulse * 4.0 * sg), 1.0);
    }`,
    // вспышка нейрона: веер лучей вырастает из заметки в сторону связанной и гаснет
    fanV: `#version 300 es
    layout(location=0) in vec3 a_o; layout(location=1) in vec3 a_d; layout(location=2) in vec4 a_col; layout(location=3) in vec2 a_misc;
    uniform mat4 u_vp; uniform float u_time, u_motion, u_fog0, u_fog1, u_dpr, u_dur, u_pt;
    uniform float u_flap, u_sway, u_beat;
    // живые формы: взмах крыльев, колыхание щупалец, биение сердца
    vec3 alive(vec3 p, float t) {
      if (u_flap > 0.0) { float a = u_flap * sin(t * 3.4); p.z += abs(p.x) * sin(a); p.x *= cos(a); }
      if (u_sway > 0.0) {
        float d = max(0.0, 50.0 - p.y) / 100.0;
        p.x += u_sway * 14.0 * d * d * sin(t * 1.2 + p.y * 0.07); p.z += u_sway * 14.0 * d * d * cos(t * 0.9 + p.y * 0.05);
        if (p.y > 50.0) p.xz *= 1.0 + u_sway * 0.05 * sin(t * 1.9);
      }
      if (u_beat > 0.0) { float f = fract(t * 1.05) * 6.0; p *= 1.0 + u_beat * (exp(-(f - 0.6) * (f - 0.6) * 8.0) + 0.55 * exp(-(f - 1.9) * (f - 1.9) * 8.0)); }
      return p;
    }
    out vec4 v_col;
    void main(){
      float age = (u_time - a_col.a) / u_dur, v = a_misc.x;
      float grow = 1.0 - pow(1.0 - clamp(age * 1.9, 0.0, 1.0), 3.0);
      vec3 p = alive(a_o, u_time) + a_d * grow * v;
      p *= 1.0 + 0.011 * u_motion * sin(u_time * 0.42 - length(p) * 0.035);
      vec4 clip = u_vp * vec4(p, 1.0);
      gl_Position = clip;
      float env = (age <= 0.0 || age >= 1.0) ? 0.0 : smoothstep(0.0, 0.07, age) * pow(1.0 - age, 1.6);
      float fog = clamp((u_fog1 - clip.w) / (u_fog1 - u_fog0), 0.0, 1.0);
      float a = mix(1.0, 0.05, v) * env * mix(0.25, 1.0, fog);
      if (u_pt > 0.5) a *= v < 0.5 ? 0.06 : 3.0 * a_misc.y;
      v_col = vec4(mix(vec3(1.0), a_col.rgb, 0.3 + 0.7 * v), a);
      gl_PointSize = (v < 0.5 ? 9.0 : 2.4) * u_dpr * (0.5 + env);
    }`,
    fanF: `#version 300 es
    precision highp float;
    in vec4 v_col; uniform float u_pt; out vec4 o;
    void main(){
      float a = 1.0;
      if (u_pt > 0.5) { vec2 q = gl_PointCoord * 2.0 - 1.0; a = exp(-dot(q, q) * 4.0); }
      o = vec4(v_col.rgb * v_col.a * a, 1.0);
    }`,
    compF: `#version 300 es
    precision highp float;
    in vec2 v_uv; uniform sampler2D u_scene; uniform sampler2D u_bloom; uniform float u_bloomK, u_exp; uniform vec3 u_bg; out vec4 o;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 c = v_uv - 0.5;
      float r2 = dot(c, c);
      vec3 col = texture(u_scene, v_uv).rgb + texture(u_bloom, v_uv).rgb * u_bloomK;
      col += u_bg * (1.0 - smoothstep(0.0, 0.5, r2));          // едва заметная глубина в центре
      col *= 1.0 - smoothstep(0.16, 0.85, r2) * 0.5;
      col = pow(aces(col * u_exp), vec3(1.0 / 2.2));
      vec2 fp = gl_FragCoord.xy;
      col += (hash(fp) + hash(fp + vec2(17.31, 41.7)) - 1.0) / 255.0;
      o = vec4(col, 1.0);
    }`,
  };
  const PS = 17, LS = 12;   // чисел на точку и на вершину линии

  /* ------------------------------------------------------------------ */
  /* Сцена                                                               */
  /* ------------------------------------------------------------------ */
  class Flora3D {
    /**
     * host — элемент, в котором живёт сцена.
     * opts: { settings, icon(el, name), onOpen(node, ev), onSave(), onProgress(p), onReady() }
     */
    constructor(host, opts) {
      this.host = host;
      this.opts = opts || {};
      this.doc = host.ownerDocument;
      this.win = this.doc.defaultView || window;
      this.s = Object.assign({}, DEFAULTS, this.opts.settings || {});
      if (!PALETTES.some((p) => p.id === this.s.palette)) this.s.palette = DEFAULTS.palette;
      this.reduced = !!(this.win.matchMedia && this.win.matchMedia("(prefers-reduced-motion: reduce)").matches);
      this.motionOn = this.s.motion && !this.reduced;
      this.time = 0;
      this.cam = { yaw: 0.6, pitch: 0.18, dist: 330, x: 0, y: 0, z: 0 };
      this.camTo = Object.assign({}, this.cam);
      this.mixT = 1; this.dimCur = 1; this.dustDimCur = 1; this.focusC = -1;
      this.sel = -1; this.hover = -1; this.isolate = -1; this.hoverC = -1; this.found = null;
      this.model = null; this.nodeN = 0; this.dustN = 0; this.lineN = 0; this.streamN = 0; this.hiN = 0;
      this.quality = 1; this.slow = 0; this.dustCut = 1;
      if (!F3S.known(this.s.form)) this.s.form = DEFAULTS.form;
      this._custom();
      this.fanData = new Float32Array(FAN_B * FAN_L * 2 * FS);
      this.fanNext = 0; this.fanClock = 0.6; this.fanQueue = [];
      this.pointers = new Map();
      this.V = new Float32Array(16); this.Pm = new Float32Array(16); this.VP = new Float32Array(16);
      this.labelPool = []; this.labelsOn = [];
      this._build();
      try { this._initGL(); } catch (e) { this._fail(e); return; }
      this._bind();
      this.resize();
      this._tick = (now) => this._frame(now);
      this.raf = this.win.requestAnimationFrame(this._tick);
    }

    /* ---------- DOM ---------- */
    _el(tag, cls, parent, text) {
      const e = this.doc.createElement(tag);
      if (cls) e.className = cls;
      if (text != null) e.textContent = text;
      if (parent) parent.appendChild(e);
      return e;
    }
    _ico(el, name) { if (this.opts.icon) { el.textContent = ""; this.opts.icon(el, name); } }
    _btn(parent, icon, label, title) {
      const b = this._el("button", "ng-ctl-btn", parent);
      b.type = "button";
      b.setAttribute("aria-label", title || label);
      if (title) b.title = title;
      if (icon) this._ico(this._el("span", "ng-ctl-ico", b), icon);
      if (label) this._el("span", "ng-ctl-text", b, label); else b.classList.add("is-icon");
      return b;
    }

    _build() {
      const host = this.host;
      host.classList.add("f3d");
      host.tabIndex = 0;
      this.c = this._el("canvas", "f3d-canvas", host);
      this.labels = this._el("div", "f3d-labels", host);
      this.tip = this._el("div", "f3d-tip", host);

      // поиск
      const left = this._el("div", "f3d-left", host);
      const sb = this._el("div", "f3d-search ng-glass-dark", left);
      this._ico(this._el("span", "f3d-search-ico", sb), "search");
      this.q = this._el("input", "f3d-search-input", sb);
      this.q.type = "search";
      this.q.placeholder = L("Найти заметку, #тег или папку", "Find a note, #tag or folder");
      this.q.setAttribute("aria-label", this.q.placeholder);
      this.qCount = this._el("span", "f3d-search-count", sb);
      this.card = this._el("div", "f3d-card ng-glass-dark", left);
      this.card.hidden = true;

      // кнопки
      const bar = this._el("div", "ng-ctl f3d-ctl", host);
      const g1 = this._el("div", "ng-ctl-group", bar);
      this.bPlay = this._btn(g1, "pause", "", L("Пауза анимации (пробел)", "Pause animation (Space)"));
      this.bPlay.onclick = () => this.setMotion(!this.motionOn, true);
      this.bCat = this._btn(g1, "shapes", L("Формы", "Shapes"), L("Каталог форм: во что собрать нейроны", "Shape catalog: what the neurons build"));
      this.bCat.onclick = () => this._toggleCat();
      const fit = this._btn(g1, "scan", "", L("Показать всё (F или двойной клик по фону)", "Fit all (F or double-click the background)"));
      fit.onclick = () => this.fit();
      if (this.opts.onWall) this._btn(g1, "image", "", L("Живые обои", "Live wallpaper")).onclick = () => this.opts.onWall();
      this.bPanel = this._btn(g1, "sliders-horizontal", L("Вид", "Look"), L("Палитра, форма, частицы и свечение", "Palette, shape, particles and glow"));
      this.bPanel.onclick = () => this._togglePanel();

      this.panel = this._el("div", "f3d-panel ng-glass-dark", host);
      this.panel.hidden = true;
      this._buildPanel();

      this.cat = this._el("div", "f3d-cat ng-glass-dark", host);
      this.cat.hidden = true;
      this.legend = this._el("div", "f3d-legend ng-glass-dark", host);
      this.note = this._el("div", "f3d-note", host);
      this.note.hidden = true;
      this._syncPlay();
    }

    _buildPanel() {
      const p = this.panel, s = this.s;
      p.textContent = "";
      const section = (title) => { this._el("div", "f3d-h", p, title); return this._el("div", "f3d-sec", p); };
      const seg = (parent, key, items, after) => {
        const row = this._el("div", "f3d-seg", parent);
        const btns = items.map(([v, label]) => {
          const b = this._el("button", "f3d-seg-btn", row, label);
          b.type = "button";
          b.onclick = () => { if (s[key] === v) return; s[key] = v; sync(); this._save(); after(); };
          return [v, b];
        });
        const sync = () => btns.forEach(([v, b]) => { b.classList.toggle("is-on", s[key] === v); b.setAttribute("aria-pressed", String(s[key] === v)); });
        sync();
      };
      const slider = (parent, label, key, min, max, step, fmt, after) => {
        const row = this._el("label", "f3d-row", parent);
        this._el("span", "f3d-row-name", row, label);
        const val = this._el("span", "f3d-row-val", row, fmt(s[key]));
        const r = this._el("input", "f3d-range", row);
        r.type = "range"; r.min = min; r.max = max; r.step = step; r.value = s[key];
        r.oninput = () => { s[key] = Number(r.value); val.textContent = fmt(s[key]); this.dirty = true; if (after) after(false); };
        r.onchange = () => { this._save(); if (after) after(true); };
      };
      const toggle = (parent, label, key, after) => {
        const row = this._el("label", "f3d-row f3d-row-toggle", parent);
        this._el("span", "f3d-row-name", row, label);
        const t = this._el("input", "f3d-toggle", row);
        t.type = "checkbox"; t.checked = !!s[key];
        t.onchange = () => { s[key] = t.checked; this._save(); this.dirty = true; if (after) after(); };
      };
      const pct = (v) => Math.round(v * 100) + "%";

      let sec = section(L("Палитра", "Palette"));
      const pal = this._el("div", "f3d-pal", sec);
      const sw = PALETTES.map((P) => {
        const b = this._el("button", "f3d-pal-btn", pal);
        b.type = "button";
        b.title = P.name(); b.setAttribute("aria-label", P.name());
        b.style.setProperty("--f3d-sw", "linear-gradient(120deg, " + P.c.slice(0, 5).join(", ") + ")");
        b.onclick = () => { s.palette = P.id; syncPal(); this._save(); this._rebuild(false); };
        return [P.id, b];
      });
      const syncPal = () => sw.forEach(([id, b]) => b.classList.toggle("is-on", s.palette === id));
      syncPal();

      sec = section(L("Форма", "Shape"));
      { const b = this._el("button", "f3d-open f3d-open-cat", sec, L("Каталог форм", "Shape catalog")); b.type = "button"; b.onclick = () => this._toggleCat(true); }
      sec = section(L("Группы", "Groups"));
      seg(sec, "groupBy", [["folder", L("Папки", "Folders")], ["tag", L("Теги", "Tags")], ["links", L("Связи", "Links")]], () => { this.isolate = -1; this._rebuild(true); });
      sec = section(L("Подписи", "Labels"));
      seg(sec, "labels", [["off", L("Нет", "Off")], ["groups", L("Группы", "Groups")], ["hubs", L("И заметки", "And notes")]], () => { this.dirty = true; });

      sec = section(L("Частицы и свет", "Particles and light"));
      slider(sec, L("Частицы", "Particles"), "density", 5000, 120000, 5000, (v) => floraNum(Math.round(v / 1000)) + L(" тыс.", "k"), (done) => { if (done) this._rebuild(false); });
      slider(sec, L("Размер точек", "Point size"), "pointSize", 0.5, 2, 0.05, pct);
      slider(sec, L("Связи", "Links"), "links", 0, 1.5, 0.05, pct);
      slider(sec, L("Свечение", "Glow"), "glow", 0, 2, 0.05, pct);

      sec = section(L("Движение", "Motion"));
      slider(sec, L("Скорость", "Speed"), "speed", 0.2, 3, 0.1, (v) => "×" + v.toFixed(1));
      slider(sec, L("Вспышки нейронов", "Neuron firing"), "fires", 0, 3, 0.1, (v) => (v ? "×" + v.toFixed(1) : L("нет", "off")));
      slider(sec, L("Волны активности", "Activity waves"), "wave", 0, 1, 0.05, pct);
      toggle(sec, L("Медленное вращение", "Slow rotation"), "turning");
      toggle(sec, L("Открывать заметку одним кликом", "Open a note with one click"), "clickOpens");
    }

    // свои формы: слово собирается сразу, картинка — когда загрузится сохранённая маска
    _custom() {
      const s = this.s;
      F3S.custom.word = s.customText ? F3S.textShape(this.doc, s.customText) : null;
      if (s.customMask && !this._maskAt) {
        this._maskAt = s.customMask;
        F3S.loadImage(this.doc, s.customMask).then((im) => {
          const cv = this.doc.createElement("canvas"); cv.width = im.width; cv.height = im.height;
          cv.getContext("2d").drawImage(im, 0, 0);
          F3S.custom.image = F3S.fromMask("image", cv, false);
          if (this.s.form === "image" && !this.destroyed && this.graph) this._rebuild(true);
        }).catch(() => {});
      }
    }
    setForm(id) {
      this.s.form = id; this._save();
      this._pose(); this._rebuild(true); this._syncCat();
    }
    // разобрать сцену и собрать заново из разлетевшихся нейронов
    replay() { this._scatter = true; this._rebuild(true); this._scatter = false; }
    _toggleCat(force) {
      const open = force == null ? this.cat.hidden : force;
      if (open && !this.cat.firstChild) this._buildCat();
      this.cat.hidden = !open;
      this.bCat.classList.toggle("is-on", open);
      if (open) this._togglePanel(false);
    }
    _syncCat() { for (const [id, b] of this.catBtns || []) b.classList.toggle("is-on", this.s.form === id); }
    _buildCat() {
      const c = this.cat, s = this.s;
      c.textContent = "";
      this.catBtns = [];
      const card = (parent, sh, name) => {
        const b = this._el("button", "f3d-shape", parent);
        b.type = "button"; b.title = name;
        const cv = this._el("canvas", "f3d-shape-cv", b); cv.width = 132; cv.height = 132;
        F3S.preview(cv, sh);
        this._el("span", "f3d-shape-name", b, name);
        this.catBtns.push([sh.id, b]);
        return b;
      };
      // свои формы: слово и картинка
      const row = this._el("div", "f3d-cat-row", c);
      this._el("div", "f3d-cat-name", row, L("Из вашего", "From yours"));
      const own = this._el("div", "f3d-cat-own", row);
      const inp = this._el("input", "f3d-cat-input", own);
      inp.type = "text"; inp.maxLength = 60; inp.value = s.customText || this.opts.vaultName || "";
      inp.placeholder = L("Слово или название — соберётся из нейронов", "A word or a title — built from neurons");
      const go = this._el("button", "f3d-cat-btn is-main", own, L("Собрать слово", "Build the word"));
      go.type = "button";
      const build = () => {
        const sh = F3S.textShape(this.doc, inp.value);
        if (!sh) return;
        s.customText = inp.value.trim(); F3S.custom.word = sh; this.setForm("word");
      };
      go.onclick = build;
      inp.onkeydown = (ev) => { if (ev.key === "Enter") build(); ev.stopPropagation(); };
      const file = this._el("input", "", own); file.type = "file"; file.accept = "image/*"; file.hidden = true;
      const pic = this._el("button", "f3d-cat-btn", own, L("Картинка…", "Picture…"));
      pic.type = "button"; pic.title = L("Нейроны повторят силуэт картинки. Лучше всего — рисунок на прозрачном или ровном фоне", "The neurons repeat the picture's outline. Works best with a drawing on a transparent or plain background");
      pic.onclick = () => file.click();
      file.onchange = () => {
        const f = file.files && file.files[0];
        if (!f) return;
        const rd = new FileReader();
        rd.onload = () => F3S.loadImage(this.doc, rd.result).then((im) => {
          const cv = F3S.maskFromImage(this.doc, im), sh = F3S.fromMask("image", cv, false);
          if (!sh) return;
          s.customMask = cv.toDataURL("image/png"); this._maskAt = s.customMask; F3S.custom.image = sh; this.setForm("image");
        }).catch(() => {});
        rd.readAsDataURL(f); file.value = "";
      };
      const again = this._el("button", "f3d-cat-btn", own, L("Собрать заново", "Build again"));
      again.type = "button"; again.title = L("Разобрать сцену и посмотреть, как нейроны собирают форму", "Take the scene apart and watch the neurons build the shape");
      again.onclick = () => this.replay();
      for (const [cid, cname] of F3S.CATS) {
        const row = this._el("div", "f3d-cat-row", c);
        this._el("div", "f3d-cat-name", row, cname());
        const grid = this._el("div", "f3d-cat-grid", row);
        for (const sh of F3S.SHAPES) if (sh.cat === cid) card(grid, sh, sh.name()).onclick = () => this.setForm(sh.id);
      }
      this._syncCat();
    }

    // у каждой формы свой выгодный ракурс
    _pose() {
      const f = this.s.form;
      const sh = F3S.get(f), turn = Math.round(this.camTo.yaw / 6.2832) * 6.2832;
      this.camTo.pitch = sh ? sh.pose.pitch : f === "galaxy" ? 0.62 : f === "spheres" ? 0.85 : f === "anatomy" ? 0.04 : f === "brain" ? 0.14 : 0.2;
      if (sh) this.camTo.yaw = turn + sh.pose.yaw; else if (f === "anatomy" || f === "brain") this.camTo.yaw = turn + (f === "brain" ? 1.2 : 0.3);
      if (this.model) this.model.fitR = WORLD * fitOf(f);
      this.isolate = -1; this.select(-1);
      const aspect = this.w / Math.max(1, this.h), half = aspect >= 1 ? FOV / 2 : Math.atan(Math.tan(FOV / 2) * aspect);
      Object.assign(this.camTo, { x: 0, y: 0, z: 0, dist: (this.model ? this.model.fitR : WORLD) * 1.08 / Math.sin(half) });
    }

    _togglePanel(force) {
      const open = force == null ? this.panel.hidden : force;
      this.panel.hidden = !open;
      this.bPanel.classList.toggle("is-on", open);
      if (open && this.cat) { this.cat.hidden = true; this.bCat.classList.remove("is-on"); }
    }
    _syncPlay() {
      this._ico(this.bPlay.querySelector(".ng-ctl-ico"), this.motionOn ? "pause" : "play");
      this.bPlay.classList.toggle("is-on", !this.motionOn);
    }
    _save() { if (this.opts.onSave) this.opts.onSave(this.s); }
    _fail(e) {
      console.error("Flora 3D:", e);
      this.dead = true;
      this.note.hidden = false;
      this.note.textContent = L("Не удалось запустить 3D-графику: этому устройству нужен WebGL2.", "3D graphics could not start: this device needs WebGL2.");
      if (this.opts.onReady) this.opts.onReady();
    }

    setMotion(on, user) {
      this.motionOn = on;
      if (user) { this.s.motion = on; this._save(); }
      this._syncPlay();
      this.dirty = true;
    }

    /* ---------- WebGL ---------- */
    _prog(vs, fs) {
      const gl = this.gl;
      const mk = (type, src) => {
        const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
        return sh;
      };
      const p = gl.createProgram();
      gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      const u = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); u[info.name] = gl.getUniformLocation(p, info.name); }
      return { p, u };
    }

    _initGL() {
      const gl = this.c.getContext("webgl2", { antialias: false, alpha: false, depth: false, stencil: false, premultipliedAlpha: false, powerPreference: "high-performance" });
      if (!gl) throw new Error("WebGL2");
      this.gl = gl;
      this.hdr = !!gl.getExtension("EXT_color_buffer_float");
      this.pPoint = this._prog(SH.pointV, SH.pointF);
      this.pLine = this._prog(SH.lineV, SH.lineF);
      this.pFan = this._prog(SH.fanV, SH.fanF);
      this.pDown = this._prog(NG.SHADERS.fsV, NG.SHADERS.downF);
      this.pUp = this._prog(NG.SHADERS.fsV, NG.SHADERS.upF);
      this.pComp = this._prog(NG.SHADERS.fsV, SH.compF);
      const range = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE);
      this.maxPt = range ? range[1] : 64;
      const pointVao = (withHl) => {
        const vao = gl.createVertexArray(), buf = gl.createBuffer();
        gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        const S = PS * 4;
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, S, 0);
        gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, S, 12);
        gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, S, 24);
        gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.FLOAT, false, S, 40);
        gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 3, gl.FLOAT, false, S, 56);
        let hl = null;
        if (withHl) { hl = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, hl); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 1, gl.FLOAT, false, 4, 0); }
        return { vao, buf, hl };
      };
      const lineVao = () => {
        const vao = gl.createVertexArray(), buf = gl.createBuffer();
        gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        const S = LS * 4;
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, S, 0);
        gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, S, 12);
        gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, S, 24);
        gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 2, gl.FLOAT, false, S, 40);
        return { vao, buf };
      };
      this.gDust = pointVao(false); this.gNode = pointVao(true); this.gStream = pointVao(false);
      this.gLine = lineVao(); this.gHi = lineVao();
      this.gFan = lineVao();     // та же разметка: 3 + 3 + 4 + 2 числа на вершину
      for (let i = 0; i < this.fanData.length; i += FS) this.fanData[i + 9] = -1e6;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.gFan.buf); gl.bufferData(gl.ARRAY_BUFFER, this.fanData, gl.DYNAMIC_DRAW);
      this.vaoFs = gl.createVertexArray();
      gl.bindVertexArray(null);
      this.targets = null;
    }

    _target(w, h) {
      const gl = this.gl;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (this.hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      const ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (!ok && this.hdr) { gl.deleteTexture(tex); gl.deleteFramebuffer(fbo); this.hdr = false; return this._target(w, h); }
      return { tex, fbo, w, h };
    }
    _free() {
      if (!this.targets) return;
      const gl = this.gl;
      for (const t of [this.targets.scene].concat(this.targets.mips)) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fbo); }
      this.targets = null;
    }

    resize() {
      if (this.dead) return;
      const w = Math.max(1, this.host.clientWidth), h = Math.max(1, this.host.clientHeight);
      const dpr = Math.max(1, Math.min(this.win.devicePixelRatio || 1, 2) * this.quality);
      const W = Math.round(w * dpr), H = Math.round(h * dpr);
      if (this.targets && W === this.c.width && H === this.c.height) return;
      this.w = w; this.h = h; this.dpr = dpr;
      this.c.width = W; this.c.height = H;
      this._free();
      const mips = [];
      let mw = W >> 1, mh = H >> 1;
      while (mips.length < 6 && mw >= 4 && mh >= 4) { mips.push(this._target(mw, mh)); mw >>= 1; mh >>= 1; }
      this.targets = { scene: this._target(W, H), mips };
      this.dirty = true;
    }

    /* ---------- данные ---------- */
    _yield() { return new Promise((r) => this.win.setTimeout(r, 0)); }

    /** graph: { nodes: [{id, title, folder, tags}], edges: [{a, b, w}] } */
    async setData(graph) {
      if (this.dead) return;
      const token = (this._token = (this._token || 0) + 1);
      const selId = this.sel >= 0 && this.model ? this.model.nodes[this.sel].id : null;
      this.graph = graph;
      const progress = (p) => { if (this.opts.onProgress) this.opts.onProgress(p); };
      progress(0.1);
      await this._yield();
      if (token !== this._token || this.destroyed) return;
      const model = buildModel(graph, this.s);
      progress(0.55);
      await this._yield();
      if (token !== this._token || this.destroyed) return;
      this._apply(model, true);
      progress(1);
      const first = !this.ready;
      this.ready = true;
      if (first) this.fit(true);
      this.sel = -1;
      if (selId != null && model.idx.has(selId)) this.select(model.idx.get(selId), true); else this._card();
      if (this.q.value) this.search(this.q.value);
      this.note.hidden = model.N > 0;
      if (!model.N) this.note.textContent = L("В хранилище пока нет заметок. Создайте первую — и здесь появится её точка.", "This vault has no notes yet. Create one and its point will appear here.");
      if (this.opts.onReady) this.opts.onReady();
    }

    // пересчёт после смены настроек; morph — плавный перелёт точек на новые места
    _rebuild(morph) {
      if (!this.graph || this.dead) return;
      const selId = this.sel >= 0 ? this.model.nodes[this.sel].id : null;
      const relayout = morph || !this.model;
      const model = relayout ? buildModel(this.graph, this.s) : this.model;
      this._apply(model, morph);
      this.sel = -1;
      if (selId != null && model.idx.has(selId)) this.select(model.idx.get(selId), true); else this._card();
      if (this.q.value) this.search(this.q.value); else this._hl();
    }

    _colors(model) {
      const pal = (PALETTES.find((p) => p.id === this.s.palette) || PALETTES[0]).c;
      const n = pal.length;
      model.clusters.forEach((c, i) => {
        const base = hexRgb(pal[i % n]), tier = (i / n) | 0, k = tier ? Math.min(0.5, 0.22 * tier) : 0;
        const rgb = [base[0] + (255 - base[0]) * k, base[1] + (255 - base[1]) * k, base[2] + (255 - base[2]) * k];
        c.hex = "rgb(" + rgb.map((v) => v | 0).join(",") + ")";
        c.lin = toLin(rgb);
      });
      this.bg = toLin(hexRgb(pal[0])).map((v) => v * 0.006);
    }

    _apply(model, morph) {
      const gl = this.gl, s = this.s, N = model.N, P = model.P, unit = model.unit;
      const prev = this.model, e = ease(this.mixT);
      this._colors(model);
      // в маленьком хранилище заметки далеко друг от друга: размеры точек и ореолов не растут вместе с расстояниями
      const us = Math.min(unit, 2.4);
      const nb = clamp(0.62 * us, 0.55, 3.2) * (N < 200 ? 1.3 : 1);     // базовый размер точки в мире
      model.nb = nb;

      /* заметки */
      const nd = new Float32Array(N * PS);
      model.size = new Float32Array(N);
      // отросткам нужно место: в маленьком хранилище нейрон крупный, в большом — скромнее, чтобы клетки не сливались
      const sk = clamp(2.6 * Math.pow(200 / Math.max(1, N), 0.3), 1.15, 2.6);
      model.sk = sk;
      for (let i = 0; i < N; i++) {
        const o = i * PS, c = model.clusters[model.cof[i]], d = model.deg[i];
        let fx = P[i * 3] * 0.04, fy = P[i * 3 + 1] * 0.04, fz = P[i * 3 + 2] * 0.04;   // первый показ: всё раскрывается из центра
        let pc = -1;                                                                    // откуда взять прежний цвет точки
        if (this._scatter) {
          // сборка заново: нейроны слетаются издалека
          const a = model.h1[i] * 6.2832, yy = model.h2[i] * 2 - 1, q = Math.sqrt(1 - yy * yy), d = 170 + 130 * model.h1[i];
          fx = Math.cos(a) * q * d; fy = yy * d; fz = Math.sin(a) * q * d;
        } else if (prev && morph) {
          const j = prev.idx.get(model.nodes[i].id);
          if (j != null) {
            const a = this.nodeData, q = j * PS;
            fx = a[q] + (a[q + 3] - a[q]) * e; fy = a[q + 1] + (a[q + 4] - a[q + 1]) * e; fz = a[q + 2] + (a[q + 5] - a[q + 2]) * e;
            pc = q;
          }
        } else if (prev) { fx = P[i * 3]; fy = P[i * 3 + 1]; fz = P[i * 3 + 2]; }
        nd[o] = fx; nd[o + 1] = fy; nd[o + 2] = fz;
        nd[o + 3] = P[i * 3]; nd[o + 4] = P[i * 3 + 1]; nd[o + 5] = P[i * 3 + 2];
        const wk = Math.min(0.5, 0.1 + 0.07 * Math.log2(1 + d));          // связанные заметки светлее
        nd[o + 6] = c.lin[0] + (1 - c.lin[0]) * wk; nd[o + 7] = c.lin[1] + (1 - c.lin[1]) * wk; nd[o + 8] = c.lin[2] + (1 - c.lin[2]) * wk;
        nd[o + 9] = 0.55 + 0.2 * Math.min(4, Math.log2(1 + d));
        const sz = nb * (2.0 + 0.9 * Math.log2(1 + d)) * sk * (s.form === "anatomy" ? 0.6 : model.shape ? 0.72 : 1);       // вместе с отростками
        model.size[i] = sz;
        if (s.form === "anatomy" || model.shape) nd[o + 9] *= 0.6;       // in the small crown the notes sit close together
        nd[o + 10] = sz; nd[o + 11] = model.h1[i]; nd[o + 12] = model.cof[i]; nd[o + 13] = 1;
        // цвет при смене формы не перескакивает: точка несёт прежний и плавно приходит к новому
        for (let k = 0; k < 3; k++) nd[o + 14 + k] = pc < 0 ? nd[o + 6 + k] : this.nodeData[pc + 14 + k] + (this.nodeData[pc + 6 + k] - this.nodeData[pc + 14 + k]) * e;
      }

      /* декоративная пыль */
      let Dn = Math.round(clamp(s.density, 2000, 200000));
      if (model.shape && model.shape.dust) Dn = Math.min(160000, Math.round(Dn * model.shape.dust));
      if (s.form === "spheres") Dn = Math.min(Dn, 6000 + 2500 * model.clusters.length + 250 * N + model.edges.length * 70);
      const dd = new Float32Array(Dn * PS);
      const rnd = rand("dust:" + s.form + ":" + s.groupBy);
      const gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 0.87;
      const E = model.edges.length;
      const SHP = model.shape, F = SHP || FORMS.indexOf(s.form) >= 0 ? s.form : "organism";
      let [shEdge, shHalo, shShell] = SHP ? [0.04, 0.06, 0.86] : { brain: [0.24, 0.2, 0.5], anatomy: [0.08, 0.1, 0.78], spheres: [0.2, 0.12, 0.62], galaxy: [0.1, 0.76, 0.08] }[F] || [0.48, 0.45, 0];
      // выбор группы с весом по размеру: для разноцветной оболочки и сфер
      const CW = model.clusters.map((c) => Math.pow(c.nodes.length, F === "spheres" ? 0.667 : 1));
      let cwSum = 0;
      for (const w of CW) cwSum += w;
      const pickCluster = () => { let t = rnd() * cwSum; for (let i = 0; i < CW.length; i++) { t -= CW[i]; if (t <= 0) return i; } return CW.length - 1; };
      if (!N) { shEdge = 0; shHalo = 0; }
      const nAmb = Math.round(Dn * Math.max(0.04, 1 - shEdge - shHalo - shShell));
      // на одну связь и на одну заметку — не больше своей доли пыли: иначе при малом числе заметок
      // всё сбивается в несколько ярких комков. Остаток уходит в строение самой формы.
      let haloCap = 0;
      for (let i = 0; i < N; i++) haloCap += 60 * (1 + Math.sqrt(model.deg[i]));
      const nEdge = Math.min(Math.round(Dn * shEdge), E * 70), nHalo = Math.min(Math.round(Dn * shHalo), Math.round(haloCap));
      let nShell = Math.round(Dn * shShell), nStruct = Math.max(0, Dn - nAmb - nEdge - nHalo - nShell);
      if (!N) nStruct = 0;
      else if (F !== "organism" && F !== "galaxy") { nShell += nStruct; nStruct = 0; }
      // дендриты: от каждой заметки расходятся изогнутые ветви частиц, как отростки нейрона
      const hs = (a, b, c) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - Math.floor(v); };
      const reach = clamp((0.42 * WORLD * 1.6) / Math.cbrt(Math.max(1, N)), 3 * us, 24);
      const dv = [0, 0, 0];
      const branch = (i, b, t, out) => {
        const y = hs(i, b, 1) * 2 - 1, a = hs(i, b, 2) * 6.2832, q = Math.sqrt(1 - y * y);
        const dx = Math.cos(a) * q, dy = y, dz = Math.sin(a) * q;
        let ex, ey, ez;
        if (Math.abs(dy) < 0.9) { ex = dz; ey = 0; ez = -dx; } else { ex = 0; ey = -dz; ez = dy; }
        const l = Math.hypot(ex, ey, ez) || 1; ex /= l; ey /= l; ez /= l;
        const fx = dy * ez - dz * ey, fy = dz * ex - dx * ez, fz = dx * ey - dy * ex;
        const w1 = 0.24 * t * Math.sin(t * 4.4 + hs(i, b, 3) * 6.2832), w2 = 0.24 * t * Math.sin(t * 3.1 + hs(i, b, 4) * 6.2832);
        out[0] = dx * t + ex * w1 + fx * w2; out[1] = dy * t + ey * w1 + fy * w2; out[2] = dz * t + ez * w1 + fz * w2;
      };
      // веса заметок для ореолов: у связанных пыли больше
      let cum = null;
      if (N) { cum = new Float32Array(N); let a = 0; for (let i = 0; i < N; i++) { a += 1 + Math.sqrt(model.deg[i]); cum[i] = a; } }
      const pickNode = () => {
        const t = rnd() * cum[N - 1];
        let lo = 0, hi = N - 1;
        while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < t) lo = m + 1; else hi = m; }
        return lo;
      };
      const bp = [0, 0, 0], bp4 = [0, 0, 0, 0];
      // к какой группе относится место на фигуре: группы лежат на ней полосами
      const bandCl = (key) => { const ks = model.bands.keys; let lo = 0, hi = ks.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (ks[m] < key) lo = m + 1; else hi = m; } return model.bands.kc[lo]; };
      const neutral = toLin([150, 165, 190]);
      for (let k = 0; k < Dn; k++) {
        const o = k * PS;
        let x, y, z, r, g, b, inten, size, cl = -1;
        if (k < nEdge) {
          // вдоль связи: веретено из частиц
          const ed = model.edges[(rnd() * E) | 0], a = ed[0], bn = ed[1], t = rnd();
          const sp = us * (0.1 + 0.34 * Math.sin(t * Math.PI));
          x = P[a * 3] + (P[bn * 3] - P[a * 3]) * t + gauss() * sp;
          y = P[a * 3 + 1] + (P[bn * 3 + 1] - P[a * 3 + 1]) * t + gauss() * sp;
          z = P[a * 3 + 2] + (P[bn * 3 + 2] - P[a * 3 + 2]) * t + gauss() * sp;
          const ca = model.clusters[model.cof[a]].lin, cb = model.clusters[model.cof[bn]].lin;
          r = ca[0] + (cb[0] - ca[0]) * t; g = ca[1] + (cb[1] - ca[1]) * t; b = ca[2] + (cb[2] - ca[2]) * t;
          cl = model.cof[t < 0.5 ? a : bn];
          inten = 0.2 + 0.34 * rnd(); size = nb * (0.45 + 0.6 * rnd());
        } else if (k < nEdge + nHalo) {
          const i = pickNode(), sp = F === "galaxy" ? 1.2 + 5 * rnd() * rnd() : us * (0.35 + 1.25 * rnd() * rnd());
          x = P[i * 3] + gauss() * sp; y = P[i * 3 + 1] + gauss() * (F === "galaxy" ? 1.3 : sp); z = P[i * 3 + 2] + gauss() * sp;
          const c = model.clusters[model.cof[i]].lin, wk = rnd() * 0.35;
          r = c[0] + (1 - c[0]) * wk; g = c[1] + (1 - c[1]) * wk; b = c[2] + (1 - c[2]) * wk;
          cl = model.cof[i];
          inten = 0.18 + 0.36 * rnd(); size = nb * (0.4 + 0.7 * rnd());
        } else if (k < nEdge + nHalo + nShell) {
          let c = neutral, tint = 0;
          inten = 0.2 + 0.24 * rnd(); size = 0.75 + 0.75 * rnd();
          const NC = model.clusters.length;
          if (SHP) {
            bp4[3] = 0;
            const part = SHP.sample(rnd, bp4), S = SHP.scale || 94;
            x = bp4[0] * S; y = bp4[1] * S; z = bp4[2] * S;
            if (model.bands) { cl = bandCl(F3S.keyOf(SHP, bp4)); c = model.clusters[cl].lin; }
            tint = part === 1 ? 0.3 : 0.8;
            inten = part === 1 ? 0.1 + 0.12 * rnd() : part === 2 ? 0.46 + 0.4 * rnd() : 0.22 + 0.26 * rnd();
            size = 0.55 + 0.6 * rnd();
          } else if (F === "spheres" && NC) {
            // оболочка шара группы
            const ci = pickCluster(), cc = model.clusters[ci], R = cc.rs * unit * (0.96 + 0.08 * rnd());
            const yy = rnd() * 2 - 1, a = rnd() * 6.2832, q = Math.sqrt(1 - yy * yy);
            x = cc.x + Math.cos(a) * q * R; y = cc.y + yy * R; z = cc.z + Math.sin(a) * q * R;
            c = cc.lin; tint = 0.55 + 0.4 * rnd(); cl = ci; size = 0.6 + 0.6 * rnd(); inten *= 0.75;
          } else if (F === "galaxy") {
            // светлое ядро
            { const bw = 3 + 9 * rnd() * rnd(); x = gauss() * bw; y = gauss() * bw * 0.5; z = gauss() * bw; size = 0.5 + 0.5 * rnd(); }
            c = toLin([255, 236, 205]); tint = 0.8; inten = 0.16 + 0.3 * rnd();
          } else if (F === "anatomy" && rnd() > 0.42) {
            const pk = rnd(), vi = (rnd() * NV) | 0, tv = (vi + 0.5) / NV;
            if (pk < 0.2) {
              // позвонок: плотный диск
              spinePt(tv, bp);
              const a = rnd() * 6.2832, R = (3.4 - 1.5 * tv) * Math.sqrt(rnd());
              x = bp[0] + Math.cos(a) * R; y = bp[1] + (rnd() - 0.5) * 1.1; z = bp[2] + Math.sin(a) * R;
              inten = 0.4 + 0.4 * rnd(); tint = 0.75;
            } else if (pk < 0.32) {
              // спинной мозг между позвонками
              spinePt(rnd(), bp);
              x = bp[0] + gauss() * 0.7; y = bp[1]; z = bp[2] + gauss() * 0.7;
              inten = 0.3 + 0.3 * rnd(); tint = 0.5;
            } else {
              // нервы и рёбра, вокруг них — лёгкая дымка
              const u = Math.pow(rnd(), 0.8), fz = rnd() < 0.22 ? 2.6 : 0.45;
              nervePt(vi, rnd() < 0.5 ? -1 : 1, u, bp);
              x = bp[0] + gauss() * fz; y = bp[1] + gauss() * fz; z = bp[2] + gauss() * fz;
              inten = (0.3 - 0.16 * u) * (fz > 1 ? 0.5 : 1) + 0.16 * rnd(); tint = 0.6; size = 0.6 + 0.6 * rnd();
            }
            if (NC) c = model.clusters[Math.min(NC - 1, (tv * Math.min(NC, 8)) | 0)].lin;   // цвета групп идут вниз по позвоночнику
          } else {
            // мозг: кора, мозжечок, ствол; часть точек окрашена цветами групп
            const part = brainPoint(rnd, bp), k = F === "anatomy" ? 0.36 : 1;
            x = bp[0] * 94 * k; y = bp[1] * 94 * k + (F === "anatomy" ? 58 : 0); z = bp[2] * 94 * k;
            if (NC && rnd() < 0.5) { c = model.clusters[pickCluster()].lin; tint = 0.7; } else if (NC) { c = model.clusters[0].lin; tint = part === 0 ? 0.25 : 0.12; }
            inten = (part === 0 ? 0.3 : part === 3 ? 0.12 : 0.18) + 0.24 * rnd();
            if (F === "anatomy") { size = 0.5 + 0.5 * rnd(); inten *= 1.25; }
          }
          r = neutral[0] + (c[0] - neutral[0]) * tint; g = neutral[1] + (c[1] - neutral[1]) * tint; b = neutral[2] + (c[2] - neutral[2]) * tint;
        } else if (k < nEdge + nHalo + nShell + nStruct) {
          if (F === "galaxy") {
            // рукава галактики: спирали из частиц, которые есть при любом числе заметок
            const NC = model.clusters.length, A = clamp(NC, 2, 5), arm = (rnd() * A) | 0, t = rnd();
            const rr = 9 + 84 * Math.sqrt(t), th = (arm * 6.2832) / A + 2.1 * Math.log(1 + rr / 9);
            const w = gauss() * (2.2 + 0.1 * rr), dr = gauss() * (1.5 + 0.05 * rr);
            x = Math.cos(th) * (rr + dr) - Math.sin(th) * w; z = Math.sin(th) * (rr + dr) + Math.cos(th) * w;
            y = gauss() * 2.4 * Math.max(0.3, 1 - rr / 110);
            const ci = arm + A * ((rnd() * Math.ceil((NC - arm) / A)) | 0), c = ci < NC ? model.clusters[ci].lin : neutral, tint = 0.5 * rnd();
            r = neutral[0] + (c[0] - neutral[0]) * tint; g = neutral[1] + (c[1] - neutral[1]) * tint; b = neutral[2] + (c[2] - neutral[2]) * tint;
            inten = 0.1 + 0.2 * rnd(); size = 0.6 + 0.6 * rnd();
          } else {
            const i = pickNode(), B = 5 + ((hs(i, 0, 9) * 5) | 0), bi = (rnd() * B) | 0, t = Math.pow(rnd(), 1.35);
            let px, py, pz, far = t;
            if (rnd() < 0.5) { branch(i, bi, t, dv); px = dv[0]; py = dv[1]; pz = dv[2]; }
            else {
              // боковая веточка: отходит от основной и тянется в свою сторону
              const kk = (rnd() * 3) | 0, t0 = 0.22 + 0.55 * hs(i, bi, 10 + kk);
              branch(i, bi, t0, dv); px = dv[0]; py = dv[1]; pz = dv[2];
              branch(i, bi * 7 + kk + 11, t, dv);
              px += dv[0] * 0.5; py += dv[1] * 0.5; pz += dv[2] * 0.5; far = t0 + t * 0.5;
            }
            const jit = reach * 0.012 * (1 + 2 * far);
            x = P[i * 3] + px * reach + gauss() * jit; y = P[i * 3 + 1] + py * reach + gauss() * jit; z = P[i * 3 + 2] + pz * reach + gauss() * jit;
            const c = model.clusters[model.cof[i]].lin, wk = 0.25 * rnd();
            r = c[0] + (1 - c[0]) * wk; g = c[1] + (1 - c[1]) * wk; b = c[2] + (1 - c[2]) * wk;
            cl = model.cof[i];
            inten = Math.max(0.06, 0.36 - 0.24 * far) + 0.14 * rnd(); size = nb * (0.4 + 0.5 * rnd());
          }
        } else {
          // редкая далёкая пыль: даёт ощущение пространства
          const yy = rnd() * 2 - 1, a = rnd() * 6.2832, q = Math.sqrt(1 - yy * yy), d = WORLD * (0.5 + 1.5 * Math.cbrt(rnd()));
          x = Math.cos(a) * q * d; y = yy * d; z = Math.sin(a) * q * d;
          r = neutral[0]; g = neutral[1]; b = neutral[2];
          inten = 0.06 + 0.12 * rnd(); size = 0.7 + 0.8 * rnd();
        }
        if (rnd() < 0.018) { inten *= 3.2; size *= 1.6; }       // редкие яркие «синапсы»
        let fx = x * 0.04, fy = y * 0.04, fz = z * 0.04, pr = r, pg = g, pb = b;
        if (this._scatter) { const d = 2.0 + 1.8 * rnd(); fx = x * d + gauss() * 45; fy = y * d + gauss() * 45; fz = z * d + gauss() * 45; }
        else if (prev && morph && this.dustData && k * PS < this.dustData.length) {
          const a = this.dustData;
          fx = a[o] + (a[o + 3] - a[o]) * e; fy = a[o + 1] + (a[o + 4] - a[o + 1]) * e; fz = a[o + 2] + (a[o + 5] - a[o + 2]) * e;
          pr = a[o + 14] + (a[o + 6] - a[o + 14]) * e; pg = a[o + 15] + (a[o + 7] - a[o + 15]) * e; pb = a[o + 16] + (a[o + 8] - a[o + 16]) * e;
        } else if (prev) { fx = x; fy = y; fz = z; }
        dd[o] = fx; dd[o + 1] = fy; dd[o + 2] = fz; dd[o + 3] = x; dd[o + 4] = y; dd[o + 5] = z;
        dd[o + 6] = r; dd[o + 7] = g; dd[o + 8] = b; dd[o + 9] = inten;
        dd[o + 10] = size; dd[o + 11] = rnd(); dd[o + 12] = cl; dd[o + 13] = 0;
        dd[o + 14] = pr; dd[o + 15] = pg; dd[o + 16] = pb;
      }
      // перемешиваем, чтобы любая первая часть была равномерной выборкой (для снижения качества на слабом железе)
      const sh = rand("shuffle"), tmp = new Float32Array(PS);
      for (let k = Dn - 1; k > 0; k--) {
        const j = (sh() * (k + 1)) | 0;
        if (j === k) continue;
        tmp.set(dd.subarray(k * PS, k * PS + PS)); dd.copyWithin(k * PS, j * PS, j * PS + PS); dd.set(tmp, j * PS);
      }

      /* связи */
      let edges = model.edges;
      if (edges.length > MAX_LINES) edges = edges.slice().sort((p, q) => q[2] - p[2] || model.deg[q[0]] + model.deg[q[1]] - model.deg[p[0]] - model.deg[p[1]]).slice(0, MAX_LINES);
      // нервная система: позвоночник и нервы тонкими линиями (украшение, не связи заметок)
      const deco = [];
      if (F === "anatomy") {
        const a = [0, 0, 0], b = [0, 0, 0], NC = model.clusters.length;
        const seg = (tv, al) => {
          const c = NC ? model.clusters[Math.min(NC - 1, (tv * Math.min(NC, 8)) | 0)].lin : neutral;
          deco.push(a[0], a[1], a[2], b[0], b[1], b[2], neutral[0] + (c[0] - neutral[0]) * 0.6, neutral[1] + (c[1] - neutral[1]) * 0.6, neutral[2] + (c[2] - neutral[2]) * 0.6, al);
        };
        for (let k = 0; k < 70; k++) { spinePt(k / 70, a); spinePt((k + 1) / 70, b); seg(k / 70, 0.8); }
        for (let vi = 0; vi < NV; vi++) for (let side = -1; side <= 1; side += 2) for (let k = 0; k < 16; k++) {
          nervePt(vi, side, k / 16, a); nervePt(vi, side, (k + 1) / 16, b); seg((vi + 0.5) / NV, 0.42 * (1 - (k / 16) * 0.7));
        }
      }
      if (SHP && SHP.lines) {
        const S = SHP.scale || 94, kk = [0, 0, 0, 0];
        SHP.lines((ax, ay, az, bx, by, bz, al) => {
          let c = neutral;
          if (model.bands) { kk[0] = (ax + bx) / 2; kk[1] = (ay + by) / 2; kk[2] = (az + bz) / 2; c = model.clusters[SHP.key === "custom" ? 0 : bandCl(F3S.keyOf(SHP, kk))].lin; }
          deco.push(ax * S, ay * S, az * S, bx * S, by * S, bz * S, neutral[0] + (c[0] - neutral[0]) * 0.55, neutral[1] + (c[1] - neutral[1]) * 0.55, neutral[2] + (c[2] - neutral[2]) * 0.55, al * 0.5);
        });
      }
      const DL = deco.length / 10, E2 = edges.length;
      // связь — не прямая, а плавная дуга; у нейрона — свои изогнутые отростки
      const SEG = E2 > 9000 ? 2 : E2 > 4000 ? 3 : 5;
      const FB = N > 5000 ? 0 : N > 2500 ? 2 : N > 900 ? 3 : 4, FSG = 4, fibN = N * FB * FSG;
      const ld = new Float32Array((E2 * SEG + DL + fibN) * 2 * LS);
      const thin = clamp(Math.sqrt(1400 / Math.max(1, E2)), 0.22, 1);
      for (let k = 0; k < DL; k++) for (let v = 0; v < 2; v++) {
        const o = (E2 * SEG + k) * 2 * LS + v * LS, q = k * 10 + v * 3;
        ld[o] = ld[o + 3] = deco[q]; ld[o + 1] = ld[o + 4] = deco[q + 1]; ld[o + 2] = ld[o + 5] = deco[q + 2];
        ld[o + 6] = deco[k * 10 + 6]; ld[o + 7] = deco[k * 10 + 7]; ld[o + 8] = deco[k * 10 + 8]; ld[o + 9] = deco[k * 10 + 9];
        ld[o + 10] = v + 2 * ((k * 7) % 64); ld[o + 11] = -1;
      }
      const arc = (q0, q1, off, k, t, o, at) => {
        // точка дуги между двумя заметками: середина отходит вбок, у каждой связи в свою сторону
        const ax = nd[q0 + off], ay = nd[q0 + off + 1], az = nd[q0 + off + 2], dx = nd[q1 + off] - ax, dy = nd[q1 + off + 1] - ay, dz = nd[q1 + off + 2] - az;
        const hx = hs(k, 1, 7) - 0.5, hy = hs(k, 2, 7) - 0.5, hz = hs(k, 3, 7) - 0.5;
        let nx = dy * hz - dz * hy, ny = dz * hx - dx * hz, nz = dx * hy - dy * hx;
        const nl = Math.hypot(nx, ny, nz) || 1, bl = Math.min(0.14 * Math.hypot(dx, dy, dz), 8) * Math.sin(Math.PI * t) / nl;
        ld[o + at] = ax + dx * t + nx * bl; ld[o + at + 1] = ay + dy * t + ny * bl; ld[o + at + 2] = az + dz * t + nz * bl;
      };
      for (let k = 0; k < E2; k++) {
        const ed = edges[k], same = model.cof[ed[0]] === model.cof[ed[1]], q0 = ed[0] * PS, q1 = ed[1] * PS;
        const ca = model.clusters[model.cof[ed[0]]].lin, cb = model.clusters[model.cof[ed[1]]].lin;
        const al = (same ? 0.5 : 0.24) * thin * (F === "galaxy" ? 0.4 : 1) * (SHP ? 0.22 : 1), ph = 2 * ((k * 37) % 97);
        for (let sg = 0; sg < SEG; sg++) for (let v = 0; v < 2; v++) {
          const t = (sg + v) / SEG, o = ((k * SEG + sg) * 2 + v) * LS;
          arc(q0, q1, 0, k, t, o, 0); arc(q0, q1, 3, k, t, o, 3);
          ld[o + 6] = ca[0] + (cb[0] - ca[0]) * t; ld[o + 7] = ca[1] + (cb[1] - ca[1]) * t; ld[o + 8] = ca[2] + (cb[2] - ca[2]) * t; ld[o + 9] = al;
          ld[o + 10] = t * 0.999 + ph; ld[o + 11] = model.cof[t < 0.5 ? ed[0] : ed[1]];
        }
      }
      if (fibN) {
        const fr = SHP ? Math.min(reach, 6.5) : F === "organism" ? reach : reach * 0.55, base = (E2 * SEG + DL) * 2 * LS;
        for (let i = 0; i < N; i++) for (let fb = 0; fb < FB; fb++) for (let sg = 0; sg < FSG; sg++) for (let v = 0; v < 2; v++) {
          const t = (sg + v) / FSG, o = base + (((i * FB + fb) * FSG + sg) * 2 + v) * LS, q = i * PS;
          branch(i, fb, t, dv);
          ld[o] = nd[q] + dv[0] * fr; ld[o + 1] = nd[q + 1] + dv[1] * fr; ld[o + 2] = nd[q + 2] + dv[2] * fr;
          ld[o + 3] = nd[q + 3] + dv[0] * fr; ld[o + 4] = nd[q + 4] + dv[1] * fr; ld[o + 5] = nd[q + 5] + dv[2] * fr;
          ld[o + 6] = nd[q + 6]; ld[o + 7] = nd[q + 7]; ld[o + 8] = nd[q + 8]; ld[o + 9] = 0.42 * (1 - t) + 0.03;
          ld[o + 10] = t * 0.999 + 2 * ((i * 13 + fb * 5) % 61); ld[o + 11] = model.cof[i];
        }
      }

      this.model = model;
      this.nodeData = nd; this.dustData = dd;
      this.nodeN = N; this.dustN = Dn; this.lineN = (E2 * SEG + DL + fibN) * 2;
      // старые вспышки остались бы на прежних местах
      for (let i = 0; i < this.fanData.length; i += FS) this.fanData[i + 9] = -1e6;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.gFan.buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.fanData);
      this.fanQueue.length = 0;
      this.hlData = new Float32Array(N).fill(1);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.gNode.buf); gl.bufferData(gl.ARRAY_BUFFER, nd, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.gNode.hl); gl.bufferData(gl.ARRAY_BUFFER, this.hlData, gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.gDust.buf); gl.bufferData(gl.ARRAY_BUFFER, dd, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.gLine.buf); gl.bufferData(gl.ARRAY_BUFFER, ld, gl.STATIC_DRAW);
      this.mixT = !prev || morph ? 0 : 1;
      this.reveal = !prev;
      this.cur = null;
      this.streamN = 0; this.hiN = 0;
      this.hover = -1; this.hoverC = -1;
      if (this.isolate >= model.clusters.length) this.isolate = -1;
      this._legend();
      this.dirty = true;
    }

    // текущие координаты заметок (во время перелёта — промежуточные)
    _pos() {
      const m = this.model;
      if (this.mixT >= 1) return m.P;
      const e = ease(this.mixT), a = this.nodeData, N = m.N;
      const c = this.cur && this.cur.length === 3 * N ? this.cur : (this.cur = new Float32Array(3 * N));
      for (let i = 0; i < N; i++) { const o = i * PS; c[i * 3] = a[o] + (a[o + 3] - a[o]) * e; c[i * 3 + 1] = a[o + 1] + (a[o + 4] - a[o + 1]) * e; c[i * 3 + 2] = a[o + 2] + (a[o + 5] - a[o + 2]) * e; }
      return c;
    }

    /* ---------- легенда, карточка, поиск ---------- */
    _legend() {
      const m = this.model, el = this.legend;
      el.textContent = "";
      el.hidden = !m || !m.N;
      if (!m || !m.N) return;
      const head = this._el("div", "f3d-legend-head", el);
      const E = m.edges.length;
      head.textContent = floraNum(m.N) + " " + plural(m.N, ["заметка", "заметки", "заметок"], ["note", "notes"]) + " · " +
        floraNum(E) + " " + plural(E, ["связь", "связи", "связей"], ["link", "links"]);
      const list = this._el("div", "f3d-legend-list", el);
      this.legendRows = [];
      m.clusters.slice(0, 40).forEach((c) => {
        const row = this._el("button", "f3d-legend-row", list);
        row.type = "button";
        const dot = this._el("span", "f3d-legend-dot", row);
        dot.style.setProperty("--f3d-c", c.hex);
        this._el("span", "f3d-legend-name", row, c.name);
        this._el("span", "f3d-legend-count", row, floraNum(c.nodes.length));
        row.title = L("Показать только эту группу", "Show only this group");
        row.onclick = () => this.focusCluster(this.isolate === c.i ? -1 : c.i);
        row.onpointerenter = () => { this.hoverC = c.i; this.dirty = true; };
        row.onpointerleave = () => { this.hoverC = -1; this.dirty = true; };
        this.legendRows.push(row);
      });
      if (m.clusters.length > 40) this._el("div", "f3d-legend-more", list, L("и ещё ", "and ") + floraNum(m.clusters.length - 40) + L("", " more"));
      this._syncLegend();
    }
    _syncLegend() { (this.legendRows || []).forEach((r, i) => r.classList.toggle("is-on", this.isolate === i)); }

    focusCluster(ci) {
      this.isolate = ci;
      this._syncLegend();
      if (ci >= 0) {
        const c = this.model.clusters[ci];
        this.select(-1);
        this.camTo.x = c.x; this.camTo.y = c.y; this.camTo.z = c.z;
        this.camTo.dist = clamp((c.r * 1.9) / Math.sin(FOV / 2), 30, 600);
      }
      this._hl();
    }

    _card() {
      const m = this.model, el = this.card, i = this.sel;
      el.textContent = "";
      el.hidden = i < 0 || !m;
      if (el.hidden) return;
      const n = m.nodes[i], c = m.clusters[m.cof[i]];
      const head = this._el("div", "f3d-card-head", el);
      const dot = this._el("span", "f3d-legend-dot", head);
      dot.style.setProperty("--f3d-c", c.hex);
      this._el("div", "f3d-card-title", head, n.title);
      const x = this._el("button", "f3d-card-x", head);
      x.type = "button"; x.setAttribute("aria-label", L("Снять выделение", "Clear selection"));
      this._ico(x, "x");
      x.onclick = () => this.select(-1);
      const d = m.deg[i];
      this._el("div", "f3d-card-meta", el, (n.folder || L("Корень хранилища", "Vault root")) + " · " + floraNum(d) + " " + plural(d, ["связь", "связи", "связей"], ["link", "links"]));
      if (n.tags && n.tags.length) {
        const tags = this._el("div", "f3d-card-tags", el);
        n.tags.slice(0, 6).forEach((t) => {
          const b = this._el("button", "f3d-chip", tags, "#" + t);
          b.type = "button";
          b.onclick = () => { this.q.value = "#" + t; this.search(this.q.value); };
        });
      }
      const open = this._el("button", "f3d-open", el, L("Открыть заметку", "Open note"));
      open.type = "button";
      open.onclick = (ev) => this._open(i, ev);
      const nb = m.adj[i];
      if (nb.length) {
        this._el("div", "f3d-card-sub", el, L("Связанные заметки", "Linked notes"));
        const list = this._el("div", "f3d-card-list", el);
        nb.slice(0, 8).forEach((j) => {
          const b = this._el("button", "f3d-card-link", list);
          b.type = "button";
          const dt = this._el("span", "f3d-legend-dot", b);
          dt.style.setProperty("--f3d-c", m.clusters[m.cof[j]].hex);
          this._el("span", "", b, m.nodes[j].title);
          b.onclick = () => this.select(j);
        });
        if (nb.length > 8) this._el("div", "f3d-legend-more", list, L("и ещё ", "and ") + floraNum(nb.length - 8) + L("", " more"));
      }
    }

    _open(i, ev) { if (this.opts.onOpen && this.model) this.opts.onOpen(this.model.nodes[i], ev); }

    search(text) {
      const m = this.model;
      if (!m) return;
      const tokens = String(text || "").toLowerCase().split(/\s+/).filter(Boolean);
      if (!tokens.length) { this.found = null; this.qCount.textContent = ""; this._hl(); return; }
      const hit = new Uint8Array(m.N);
      let count = 0, best = -1;
      for (let i = 0; i < m.N; i++) {
        const n = m.nodes[i];
        if (!n._lc) n._lc = (n.title + " " + n.id).toLowerCase();
        let ok = true;
        for (const t of tokens) {
          if (t[0] === "#" && t.length > 1) { const tag = t.slice(1); if (!(n.tags || []).some((x) => x.toLowerCase().startsWith(tag))) { ok = false; break; } }
          else if (n._lc.indexOf(t) < 0) { ok = false; break; }
        }
        if (!ok) continue;
        hit[i] = 1; count++;
        if (best < 0 || m.deg[i] > m.deg[best]) best = i;
      }
      this.found = { hit, count, best };
      this.qCount.textContent = count ? floraNum(count) : L("ничего", "none");
      this._hl();
    }

    // яркость каждой заметки: поиск, выделение, соседи
    _hl() {
      const m = this.model;
      if (!m || this.dead) return;
      const h = this.hlData, f = this.found, s = this.sel;
      for (let i = 0; i < m.N; i++) h[i] = f ? (f.hit[i] ? 1.3 : 0.05) : 1;
      if (s >= 0) {
        if (!f) for (let i = 0; i < m.N; i++) h[i] = 0.2;
        for (const j of m.adj[s]) h[j] = Math.max(h[j], 1.2);
        h[s] = 2.4;
      }
      const gl = this.gl;
      gl.bindBuffer(gl.ARRAY_BUFFER, this.gNode.hl);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, h);
      this.dirty = true;
    }

    select(i, keepCam) {
      const m = this.model;
      if (!m) return;
      this.sel = i;
      this.streamN = 0; this.hiN = 0;
      if (i >= 0) {
        const P = this._pos(), gl = this.gl, nb = m.adj[i], k = nb.length;
        if (!keepCam) {
          this.camTo.x = P[i * 3]; this.camTo.y = P[i * 3 + 1]; this.camTo.z = P[i * 3 + 2];
          let far = m.unit * 3;
          for (const j of nb) far = Math.max(far, Math.hypot(P[j * 3] - P[i * 3], P[j * 3 + 1] - P[i * 3 + 1], P[j * 3 + 2] - P[i * 3 + 2]));
          this.camTo.dist = clamp((far * 1.5) / Math.sin(FOV / 2), 26, Math.max(26, this.cam.dist));
        }
        if (k) {
          // световые потоки: частицы текут от выбранной заметки к каждой связанной
          const per = clamp(Math.round(1600 / k), 8, 90), S = per * k;
          const sd = new Float32Array(S * PS), hd = new Float32Array(k * 2 * LS);
          const rnd = rand("stream:" + m.nodes[i].id);
          const g = () => (rnd() + rnd() + rnd() - 1.5) * 1.2;
          const ci = m.clusters[m.cof[i]].lin;
          let q = 0;
          nb.forEach((j, n) => {
            const cj = m.clusters[m.cof[j]].lin;
            for (let p = 0; p < per; p++, q += PS) {
              const j1 = m.nb * 0.25, j2 = m.nb * 0.9;
              sd[q] = P[i * 3] + g() * j1; sd[q + 1] = P[i * 3 + 1] + g() * j1; sd[q + 2] = P[i * 3 + 2] + g() * j1;
              sd[q + 3] = P[j * 3] + g() * j2; sd[q + 4] = P[j * 3 + 1] + g() * j2; sd[q + 5] = P[j * 3 + 2] + g() * j2;
              sd[q + 6] = cj[0] * 0.6 + 0.4; sd[q + 7] = cj[1] * 0.6 + 0.4; sd[q + 8] = cj[2] * 0.6 + 0.4; sd[q + 9] = 0.5 + 0.7 * rnd();
              sd[q + 10] = m.nb * (0.8 + 1.0 * rnd()); sd[q + 11] = rnd(); sd[q + 12] = -1; sd[q + 13] = 0;
            }
            for (let v = 0; v < 2; v++) {
              const o = (n * 2 + v) * LS, a = v ? j : i, c = v ? cj : ci;
              hd[o] = hd[o + 3] = P[a * 3]; hd[o + 1] = hd[o + 4] = P[a * 3 + 1]; hd[o + 2] = hd[o + 5] = P[a * 3 + 2];
              hd[o + 6] = c[0] * 0.5 + 0.5; hd[o + 7] = c[1] * 0.5 + 0.5; hd[o + 8] = c[2] * 0.5 + 0.5; hd[o + 9] = 1;
              hd[o + 10] = v; hd[o + 11] = -1;
            }
          });
          gl.bindBuffer(gl.ARRAY_BUFFER, this.gStream.buf); gl.bufferData(gl.ARRAY_BUFFER, sd, gl.DYNAMIC_DRAW);
          gl.bindBuffer(gl.ARRAY_BUFFER, this.gHi.buf); gl.bufferData(gl.ARRAY_BUFFER, hd, gl.DYNAMIC_DRAW);
          this.streamN = S; this.hiN = k * 2;
        }
      }
      this._card();
      this._hl();
    }

    // вспышка: веер лучей из заметки i в сторону связанной заметки; иногда импульс идёт дальше по цепочке
    _fire(i, depth) {
      const m = this.model, P = m.P, nb = m.adj[i], gl = this.gl;
      let ax, ay, az, len, j = -1;
      if (nb.length) {
        j = nb[(Math.random() * nb.length) | 0];
        ax = P[j * 3] - P[i * 3]; ay = P[j * 3 + 1] - P[i * 3 + 1]; az = P[j * 3 + 2] - P[i * 3 + 2];
        len = Math.hypot(ax, ay, az) || 1;
        ax /= len; ay /= len; az /= len;
        len = clamp(len, 5 * m.nb, 34);
      } else {
        const y = Math.random() * 2 - 1, a = Math.random() * 6.2832, q = Math.sqrt(1 - y * y);
        ax = Math.cos(a) * q; ay = y; az = Math.sin(a) * q; len = 9 * m.nb;
      }
      let ux, uy, uz;
      if (Math.abs(ay) < 0.9) { ux = az; uy = 0; uz = -ax; } else { ux = 0; uy = -az; uz = ay; }
      const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
      const vx = ay * uz - az * uy, vy = az * ux - ax * uz, vz = ax * uy - ay * ux;
      const cone = 0.2 + 0.26 * Math.random(), c = m.clusters[m.cof[i]].lin, cj = j >= 0 ? m.clusters[m.cof[j]].lin : c;
      const slot = this.fanNext, base = slot * FAN_L * 2 * FS, f = this.fanData;
      this.fanNext = (slot + 1) % FAN_B;
      for (let k = 0; k < FAN_L; k++) {
        const th = cone * Math.sqrt(Math.random()), ph = Math.random() * 6.2832, st = Math.sin(th), ct = Math.cos(th);
        const l = len * (k < 3 ? 1 : 0.45 + 0.55 * Math.random()), ca = Math.cos(ph) * st, sa = Math.sin(ph) * st;
        const dx = (ax * ct + ux * ca + vx * sa) * l, dy = (ay * ct + uy * ca + vy * sa) * l, dz = (az * ct + uz * ca + vz * sa) * l;
        const sd = Math.random();
        for (let v = 0; v < 2; v++) {
          const o = base + (k * 2 + v) * FS, cc = v ? cj : c;
          f[o] = P[i * 3]; f[o + 1] = P[i * 3 + 1]; f[o + 2] = P[i * 3 + 2];
          f[o + 3] = dx; f[o + 4] = dy; f[o + 5] = dz;
          f[o + 6] = cc[0]; f[o + 7] = cc[1]; f[o + 8] = cc[2]; f[o + 9] = this.time;
          f[o + 10] = v; f[o + 11] = sd;
        }
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, this.gFan.buf);
      gl.bufferSubData(gl.ARRAY_BUFFER, base * 4, f, base, FAN_L * 2 * FS);
      if (j >= 0 && depth < 3 && Math.random() < 0.6) this.fanQueue.push({ t: this.time + FAN_DUR * 0.3, i: j, d: depth + 1 });
    }

    _fires(dt) {
      const m = this.model, s = this.s;
      if (!m || !m.N || this.mixT < 1 || !(s.fires > 0)) return;
      const q = this.fanQueue;
      for (let k = q.length - 1; k >= 0; k--) if (q[k].t <= this.time) { const e = q[k]; q.splice(k, 1); if (e.i < m.N) this._fire(e.i, e.d); }
      this.fanClock -= dt * s.speed * s.fires;
      if (this.fanClock > 0) return;
      this.fanClock = 0.35 + 0.75 * Math.random();
      // вспыхивают видимые заметки, охотнее — связанные
      for (let tries = 0; tries < 8; tries++) {
        const i = (Math.random() * m.N) | 0;
        if (this.hlData[i] < 0.1 || (this.isolate >= 0 && m.cof[i] !== this.isolate)) continue;
        if (!m.deg[i] && tries < 6) continue;
        this._fire(i, 0);
        break;
      }
    }

    fit(instant) {
      const aspect = this.w / Math.max(1, this.h);
      const half = aspect >= 1 ? FOV / 2 : Math.atan(Math.tan(FOV / 2) * aspect);
      Object.assign(this.camTo, { x: 0, y: 0, z: 0, dist: ((this.model ? this.model.fitR : WORLD) * 1.08) / Math.sin(half) });
      if (this.isolate >= 0) { this.isolate = -1; this._syncLegend(); }
      if (instant) Object.assign(this.cam, this.camTo, { dist: this.camTo.dist * 1.35 });
      this.dirty = true;
    }

    /* ---------- управление ---------- */
    _bind() {
      const c = this.c, on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); (this._off = this._off || []).push(() => el.removeEventListener(ev, fn, o)); };
      on(c, "pointerdown", (ev) => {
        c.setPointerCapture(ev.pointerId);
        this.host.focus({ preventScroll: true });
        this.pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        this.down = { x: ev.clientX, y: ev.clientY, t: ev.timeStamp, moved: false, pan: ev.button !== 0 || ev.shiftKey || ev.altKey };
        this.pinch = null;
        this._tip(-1);
      });
      on(c, "pointermove", (ev) => {
        const p = this.pointers.get(ev.pointerId);
        if (!p) { this._hover(ev); return; }
        const dx = ev.clientX - p.x, dy = ev.clientY - p.y;
        p.x = ev.clientX; p.y = ev.clientY;
        const d = this.down;
        if (d && Math.hypot(ev.clientX - d.x, ev.clientY - d.y) > 4) d.moved = true;
        const T = this.camTo;
        if (this.pointers.size >= 2) {
          // два пальца: щипок — масштаб, сдвиг — панорама
          const pts = [...this.pointers.values()];
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y), cx = (pts[0].x + pts[1].x) / 2, cy = (pts[0].y + pts[1].y) / 2;
          if (this.pinch) { T.dist = clamp(T.dist * (this.pinch.d / Math.max(1, dist)), 6, 900); this._pan(cx - this.pinch.x, cy - this.pinch.y); }
          this.pinch = { d: dist, x: cx, y: cy };
          if (d) d.moved = true;
        } else if (d && d.moved) {
          if (d.pan) this._pan(dx, dy);
          else { T.yaw -= dx * 0.0052; T.pitch = clamp(T.pitch + dy * 0.0052, -1.5, 1.5); }
        }
        this.dirty = true;
      });
      const up = (ev) => {
        if (!this.pointers.has(ev.pointerId)) return;
        this.pointers.delete(ev.pointerId);
        this.pinch = null;
        const d = this.down;
        if (this.pointers.size) return;
        this.down = null;
        if (!d || d.moved || ev.type === "pointercancel" || ev.button !== 0) return;
        const i = this._pick(ev);
        if (i >= 0) {
          const mod = ev.ctrlKey || ev.metaKey;
          if (this.s.clickOpens || mod) this._open(i, ev);
          this.select(i);
        } else if (this.sel >= 0) this.select(-1);
        else if (this.isolate >= 0) this.focusCluster(-1);
      };
      on(c, "pointerup", up);
      on(c, "pointercancel", up);
      on(c, "pointerleave", () => { this._tip(-1); });
      on(c, "dblclick", (ev) => { const i = this._pick(ev); if (i >= 0) this._open(i, ev); else this.fit(); });
      on(c, "contextmenu", (ev) => ev.preventDefault());
      on(c, "wheel", (ev) => {
        ev.preventDefault();
        const k = ev.deltaMode === 1 ? 30 : 1;
        this.camTo.dist = clamp(this.camTo.dist * Math.exp(ev.deltaY * k * 0.0011), 6, 900);
        this.dirty = true;
      }, { passive: false });
      on(this.host, "keydown", (ev) => {
        if (ev.target === this.q) {
          if (ev.key === "Escape") { this.q.value = ""; this.search(""); this.host.focus(); }
          else if (ev.key === "Enter" && this.found && this.found.best >= 0) this.select(this.found.best);
          return;
        }
        if (ev.target !== this.host && ev.target.tagName !== "CANVAS") return;
        if (ev.key === "Escape") { if (this.sel >= 0) this.select(-1); else if (this.isolate >= 0) this.focusCluster(-1); else { this._togglePanel(false); this._toggleCat(false); } }
        else if (ev.key === "f" || ev.key === "F" || ev.key === "а" || ev.key === "А") this.fit();
        else if (ev.key === " ") this.setMotion(!this.motionOn, true);
        else if (ev.key === "/") this.q.focus();
        else return;
        ev.preventDefault();
      });
      on(this.q, "input", () => this.search(this.q.value));
      if (typeof ResizeObserver !== "undefined") { this._ro = new ResizeObserver(() => this.resize()); this._ro.observe(this.host); }
      on(c, "webglcontextlost", (ev) => { ev.preventDefault(); this.lost = true; });
      on(c, "webglcontextrestored", () => {
        this.lost = false;
        try { this._initGL(); this.resize(); if (this.graph) { this.model = null; this._rebuild(false); this.mixT = 1; } } catch (e) { this._fail(e); }
      });
    }

    _pan(dx, dy) {
      const C = this.cam, T = this.camTo;
      const k = (2 * Math.tan(FOV / 2) * C.dist) / Math.max(1, this.h);
      const cy = Math.cos(C.yaw), sy = Math.sin(C.yaw), cp = Math.cos(C.pitch), sp = Math.sin(C.pitch);
      // сцена едет за указателем: цель камеры сдвигается против «вправо» и по «вверх» экрана
      T.x += (-cy * dx - sp * sy * dy) * k; T.y += cp * dy * k; T.z += (sy * dx - sp * cy * dy) * k;
    }

    _pick(ev) {
      const m = this.model;
      if (!m || !m.N) return -1;
      const rc = this.c.getBoundingClientRect(), px = ev.clientX - rc.left, py = ev.clientY - rc.top;
      const P = this._pos(), vp = this.VP, h = this.hlData, w = this.w, hh = this.h;
      const scale = this.s.pointSize * this.pxScale / this.dpr;
      let best = -1, bs = 1e9;
      for (let i = 0; i < m.N; i++) {
        if (h[i] < 0.1 || (this.isolate >= 0 && m.cof[i] !== this.isolate)) continue;
        const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
        const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
        if (cw <= 0.5) continue;
        const sx = ((vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / cw * 0.5 + 0.5) * w;
        const sy = (0.5 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / cw * 0.5) * hh;
        const d = Math.hypot(sx - px, sy - py), r = ((m.size[i] * scale) / cw) * (0.26 / m.sk);
        if (d > Math.max(9, r + 5)) continue;
        const score = d + cw * 0.02;
        if (score < bs) { bs = score; best = i; }
      }
      return best;
    }

    _hover(ev) {
      if (ev.pointerType === "touch") return;
      const i = this._pick(ev);
      if (i !== this.hover) { this.hover = i; this.dirty = true; this.c.classList.toggle("is-hot", i >= 0); }
      this._tip(i, ev);
    }
    _tip(i, ev) {
      const t = this.tip;
      if (i < 0 || !ev) { t.classList.remove("is-on"); return; }
      const m = this.model, n = m.nodes[i];
      if (t._i !== i) {
        t._i = i;
        t.textContent = "";
        this._el("div", "f3d-tip-title", t, n.title);
        this._el("div", "f3d-tip-meta", t, m.clusters[m.cof[i]].name + " · " + floraNum(m.deg[i]) + " " + plural(m.deg[i], ["связь", "связи", "связей"], ["link", "links"]));
      }
      const rc = this.host.getBoundingClientRect();
      const x = ev.clientX - rc.left, y = ev.clientY - rc.top;
      t.style.setProperty("--x", Math.min(x + 14, this.w - 250) + "px");
      t.style.setProperty("--y", (y > this.h - 80 ? y - 56 : y + 16) + "px");
      t.classList.add("is-on");
    }

    /* ---------- подписи ---------- */
    _label(k) {
      let l = this.labelPool[k];
      if (!l) {
        l = this.labelPool[k] = this._el("button", "f3d-label", this.labels);
        l.type = "button";
        l.onclick = () => { if (l._kind === "c") this.focusCluster(this.isolate === l._i ? -1 : l._i); else this.select(l._i); };
      }
      return l;
    }
    _labels() {
      const m = this.model, mode = this.s.labels;
      let used = 0;
      if (m && m.N && this.mixT >= 1) {
        const vp = this.VP, w = this.w, h = this.h, boxes = [];
        const put = (kind, i, text, x, y, z, lift, liftPx, strong) => {
          const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
          if (cw <= 1) return;
          const sx = ((vp[0] * x + vp[4] * y + vp[8] * z + vp[12]) / cw * 0.5 + 0.5) * w;
          const sy = (0.5 - (vp[1] * x + vp[5] * y + vp[9] * z + vp[13]) / cw * 0.5) * h - lift / cw - liftPx;
          if (sx < 8 || sx > w - 8 || sy < 44 || sy > h - 12) return;
          const bw = Math.min(190, text.length * 7 + 22), bx = sx - bw / 2, by = sy - 11;
          for (const b of boxes) if (bx < b[0] + b[2] && bx + bw > b[0] && by < b[1] + 24 && by + 24 > b[1]) return;
          boxes.push([bx, by, bw]);
          const l = this._label(used++);
          if (l._text !== text) { l._text = text; l.textContent = text; }
          l._kind = kind; l._i = i;
          l.className = "f3d-label" + (kind === "c" ? " is-group" : "") + (strong ? " is-strong" : "");
          const fog = clamp((this.fog1 - cw) / (this.fog1 - this.fog0), 0, 1);
          l.style.setProperty("--x", sx.toFixed(1) + "px");
          l.style.setProperty("--y", sy.toFixed(1) + "px");
          l.style.setProperty("--o", strong ? "1" : (0.35 + 0.65 * fog).toFixed(2));
          l.style.setProperty("--f3d-c", kind === "c" ? m.clusters[i].hex : m.clusters[m.cof[i]].hex);
          l.hidden = false;
        };
        const P = m.P, lift = this.pxScale / this.dpr;
        if (this.sel >= 0) {
          const s = this.sel;
          put("n", s, m.nodes[s].title, P[s * 3], P[s * 3 + 1], P[s * 3 + 2], m.size[s] * lift * (0.36 / m.sk), 12, true);
          m.adj[s].slice(0, 10).forEach((j) => put("n", j, m.nodes[j].title, P[j * 3], P[j * 3 + 1], P[j * 3 + 2], m.size[j] * lift * (0.36 / m.sk), 8, false));
        }
        if (mode !== "off") {
          const cs = m.clusters;
          for (let i = 0; i < cs.length && i < 16; i++) {
            const c = cs[i];
            if (this.isolate >= 0 && this.isolate !== i) continue;
            if (c.nodes.length < 2 && cs.length > 6) continue;
            put("c", i, c.name, c.x, c.y + c.r * (this.s.form === "galaxy" ? 0.2 : this.s.form === "spheres" ? 0.75 : 0.9), c.z, 0, this.s.form === "galaxy" ? 14 : 0, this.isolate === i);
          }
        }
        if (mode === "hubs" && this.sel < 0) {
          if (!m.hubs) m.hubs = [...Array(m.N).keys()].filter((i) => m.deg[i] > 2).sort((p, q) => m.deg[q] - m.deg[p]).slice(0, 28);
          for (const i of m.hubs) {
            if (this.isolate >= 0 && m.cof[i] !== this.isolate) continue;
            if (this.found && !this.found.hit[i]) continue;
            put("n", i, m.nodes[i].title, P[i * 3], P[i * 3 + 1], P[i * 3 + 2], m.size[i] * lift * (0.36 / m.sk), 8, false);
          }
        }
      }
      for (let k = used; k < this.labelPool.length; k++) this.labelPool[k].hidden = true;
    }

    /* ---------- кадр ---------- */
    _frame(now) {
      if (this.destroyed) return;
      this.raf = this.win.requestAnimationFrame(this._tick);
      if (this.dead || this.lost || !this.targets || !this.c.isConnected || this.c.offsetParent === null) { this._last = now; return; }
      const C = this.cam, T = this.camTo;
      const camMoving = Math.abs(C.yaw - T.yaw) + Math.abs(C.pitch - T.pitch) > 2e-4 || Math.abs(C.dist - T.dist) > 0.001 * C.dist ||
        Math.abs(C.x - T.x) + Math.abs(C.y - T.y) + Math.abs(C.z - T.z) > 0.02;
      const focusGoal = this.isolate >= 0 ? this.isolate : this.hoverC >= 0 ? this.hoverC : this.hover >= 0 && this.sel < 0 && !this.found ? this.model.cof[this.hover] : -1;
      const dimGoal = this.isolate >= 0 ? 0.04 : focusGoal >= 0 ? 0.42 : 1;
      const dustGoal = this.sel >= 0 || this.found ? 0.28 : 1;
      const easing = Math.abs(this.dimCur - dimGoal) > 0.004 || Math.abs(this.dustDimCur - dustGoal) > 0.004;
      const busy = this.pointers.size > 0 || camMoving || this.mixT < 1 || easing;
      if (!busy && !this.motionOn && !this.dirty) { this._last = now; return; }
      let fps = busy ? 60 : 40;
      if (typeof this.doc.hasFocus === "function" && !this.doc.hasFocus()) fps = Math.min(fps, 15);
      if (now - (this._lastDraw || 0) < 1000 / fps - 3) return;
      const real = (now - (this._lastDraw || now)) / 1000, dt = Math.min(0.05, real);
      // слабое железо: сначала снижаем разрешение, потом количество пыли
      if (busy && this._lastDraw && now - this._lastDraw > 45) {
        if (++this.slow > 40) {
          this.slow = 0;
          if (this.quality > 0.5) { this.quality *= 0.75; this.resize(); } else if (this.dustCut > 0.3) this.dustCut *= 0.7;
        }
      } else if (this.slow > 0) this.slow--;
      this._lastDraw = now;
      this.dirty = false;

      if (this.motionOn) {
        this.time += dt * this.s.speed;
        if (this.s.turning && !this.pointers.size && this.sel < 0) { T.yaw += dt * 0.045 * this.s.speed; }
        this._fires(dt);
      }
      const k = 1 - Math.exp(-dt * 7);
      C.yaw += (T.yaw - C.yaw) * k; C.pitch += (T.pitch - C.pitch) * k; C.dist += (T.dist - C.dist) * k;
      C.x += (T.x - C.x) * k; C.y += (T.y - C.y) * k; C.z += (T.z - C.z) * k;
      if (this.mixT < 1) this.mixT = Math.min(1, this.mixT + Math.min(0.25, real) / (this.model && this.model.shape ? 3.0 : 2.3));
      const kd = 1 - Math.exp(-dt * 9);
      if (focusGoal >= 0) this.focusC = focusGoal; else if (this.dimCur > 0.985) this.focusC = -1;
      this.dimCur += (dimGoal - this.dimCur) * kd;
      this.dustDimCur += (dustGoal - this.dustDimCur) * kd;
      this._render();
      this._labels();
    }

    _render() {
      const gl = this.gl, T = this.targets, C = this.cam, s = this.s;
      const cp = Math.cos(C.pitch);
      const ex = C.x + C.dist * cp * Math.sin(C.yaw), ey = C.y + C.dist * Math.sin(C.pitch), ez = C.z + C.dist * cp * Math.cos(C.yaw);
      lookAt(this.V, ex, ey, ez, C.x, C.y, C.z);
      persp(this.Pm, FOV, T.scene.w / T.scene.h, Math.max(0.5, C.dist * 0.02), C.dist + WORLD * 6);
      mul(this.VP, this.Pm, this.V);
      this.pxScale = (T.scene.h * 0.5) / Math.tan(FOV / 2);
      const center = Math.hypot(ex, ey, ez);
      this.fog0 = Math.max(1, center - WORLD * 0.9); this.fog1 = center + WORLD * 1.35;
      const mix = this.mixT, motion = this.motionOn ? 1 : 0;
      const shp = this.model && this.model.shape, an = (shp && shp.anim) || {}, bmode = shp ? shp.build || 0 : 0;
      const live = (pr) => { gl.uniform1f(pr.u.u_flap, an.flap || 0); gl.uniform1f(pr.u.u_sway, an.sway || 0); gl.uniform1f(pr.u.u_beat, an.beat || 0); };

      gl.bindFramebuffer(gl.FRAMEBUFFER, T.scene.fbo);
      gl.viewport(0, 0, T.scene.w, T.scene.h);
      gl.clearColor(0, 0, 0, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);

      // связи
      const pl = this.pLine;
      gl.useProgram(pl.p);
      gl.uniformMatrix4fv(pl.u.u_vp, false, this.VP);
      gl.uniform1f(pl.u.u_mix, mix); gl.uniform1f(pl.u.u_time, this.time); gl.uniform1f(pl.u.u_motion, motion);
      gl.uniform1f(pl.u.u_build, bmode); live(pl);
      gl.uniform1f(pl.u.u_fog0, this.fog0); gl.uniform1f(pl.u.u_fog1, this.fog1);
      if (this.lineN && s.links > 0) {
        gl.uniform1f(pl.u.u_focusC, this.focusC); gl.uniform1f(pl.u.u_dim, this.dimCur);
        gl.uniform1f(pl.u.u_k, s.links * 0.9 * (0.35 + 0.65 * this.dustDimCur));
        gl.uniform1f(pl.u.u_pulse, motion * Math.min(1, s.fires)); gl.uniform1f(pl.u.u_freq, 3.1); gl.uniform1f(pl.u.u_spd, 1.1);
        gl.bindVertexArray(this.gLine.vao);
        gl.drawArrays(gl.LINES, 0, this.lineN);
      }
      if (this.hiN) {
        gl.uniform1f(pl.u.u_focusC, -1); gl.uniform1f(pl.u.u_dim, 1);
        gl.uniform1f(pl.u.u_k, 1.2); gl.uniform1f(pl.u.u_pulse, motion * 0.6); gl.uniform1f(pl.u.u_freq, 9.0); gl.uniform1f(pl.u.u_spd, 2.2);
        gl.bindVertexArray(this.gHi.vao);
        gl.drawArrays(gl.LINES, 0, this.hiN);
      }

      // вспышки нейронов
      if (motion && s.fires > 0) {
        const pf = this.pFan;
        gl.useProgram(pf.p);
        gl.uniformMatrix4fv(pf.u.u_vp, false, this.VP);
        gl.uniform1f(pf.u.u_time, this.time); gl.uniform1f(pf.u.u_motion, motion); gl.uniform1f(pf.u.u_dur, FAN_DUR); live(pf);
        gl.uniform1f(pf.u.u_fog0, this.fog0); gl.uniform1f(pf.u.u_fog1, this.fog1); gl.uniform1f(pf.u.u_dpr, this.dpr);
        gl.bindVertexArray(this.gFan.vao);
        gl.uniform1f(pf.u.u_pt, 0); gl.drawArrays(gl.LINES, 0, FAN_B * FAN_L * 2);
        gl.uniform1f(pf.u.u_pt, 1); gl.drawArrays(gl.POINTS, 0, FAN_B * FAN_L * 2);
      }

      // пыль, потоки и заметки
      const pp = this.pPoint;
      gl.useProgram(pp.p);
      gl.uniformMatrix4fv(pp.u.u_vp, false, this.VP);
      gl.uniform1f(pp.u.u_mix, mix); gl.uniform1f(pp.u.u_time, this.time); gl.uniform1f(pp.u.u_motion, motion);
      gl.uniform1f(pp.u.u_build, bmode); live(pp);
      gl.uniform1f(pp.u.u_px, this.pxScale); gl.uniform1f(pp.u.u_size, s.pointSize);
      gl.uniform1f(pp.u.u_fog0, this.fog0); gl.uniform1f(pp.u.u_fog1, this.fog1);
      gl.uniform1f(pp.u.u_dpr, this.dpr); gl.uniform1f(pp.u.u_maxPt, Math.min(this.maxPt, 120 * this.dpr));
      gl.uniform1f(pp.u.u_focusC, this.focusC); gl.uniform1f(pp.u.u_dim, this.dimCur);
      gl.uniform1f(pp.u.u_dustDim, this.dustDimCur); gl.uniform1f(pp.u.u_stream, 0);
      gl.uniform1f(pp.u.u_fade, this.reveal ? 0.12 + 0.88 * mix * mix : 1);
      gl.uniform1f(pp.u.u_wave, s.wave); gl.uniform1f(pp.u.u_focus, Math.max(1, center));
      // чем меньше заметок, тем крупнее каждая на экране: нейрон всегда читается как клетка, а не как точка
      gl.uniform1f(pp.u.u_minNode, clamp(46 - 10 * Math.log10(this.nodeN + 1), 14, 40));
      gl.vertexAttrib1f(4, 1);
      if (this.dustN) { gl.bindVertexArray(this.gDust.vao); gl.drawArrays(gl.POINTS, 0, Math.round(this.dustN * this.dustCut)); }
      if (this.streamN) {
        gl.uniform1f(pp.u.u_stream, 1); gl.uniform1f(pp.u.u_dustDim, 1); gl.uniform1f(pp.u.u_focusC, -1);
        gl.bindVertexArray(this.gStream.vao); gl.drawArrays(gl.POINTS, 0, this.streamN);
        gl.uniform1f(pp.u.u_stream, 0); gl.uniform1f(pp.u.u_focusC, this.focusC);
      }
      if (this.nodeN) { gl.bindVertexArray(this.gNode.vao); gl.drawArrays(gl.POINTS, 0, this.nodeN); }

      // свечение: цепочка уменьшений и сложение обратно
      gl.bindVertexArray(this.vaoFs);
      gl.disable(gl.BLEND);
      gl.useProgram(this.pDown.p);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(this.pDown.u.u_src, 0);
      let src = T.scene;
      T.mips.forEach((m, i) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, m.fbo);
        gl.viewport(0, 0, m.w, m.h);
        gl.bindTexture(gl.TEXTURE_2D, src.tex);
        gl.uniform2f(this.pDown.u.u_texel, 1 / src.w, 1 / src.h);
        gl.uniform1f(this.pDown.u.u_thresh, i === 0 ? 0.07 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        src = m;
      });
      gl.useProgram(this.pUp.p);
      gl.uniform1i(this.pUp.u.u_src, 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      for (let i = T.mips.length - 2; i >= 0; i--) {
        const dst = T.mips[i], from = T.mips[i + 1];
        gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fbo);
        gl.viewport(0, 0, dst.w, dst.h);
        gl.bindTexture(gl.TEXTURE_2D, from.tex);
        gl.uniform2f(this.pUp.u.u_texel, 1 / from.w, 1 / from.h);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      gl.disable(gl.BLEND);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.c.width, this.c.height);
      const pc = this.pComp;
      gl.useProgram(pc.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.scene.tex);
      gl.uniform1i(pc.u.u_scene, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.mips.length ? T.mips[0].tex : T.scene.tex);
      gl.uniform1i(pc.u.u_bloom, 1);
      gl.uniform1f(pc.u.u_bloomK, T.mips.length ? 0.15 * s.glow : 0);
      gl.uniform1f(pc.u.u_exp, 1.05);
      const bg = this.bg || [0, 0, 0];
      gl.uniform3f(pc.u.u_bg, bg[0], bg[1], bg[2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindVertexArray(null);
    }

    destroy() {
      this.destroyed = true;
      this.win.cancelAnimationFrame(this.raf);
      if (this._ro) this._ro.disconnect();
      for (const off of this._off || []) off();
      if (this.gl) {
        this._free();
        const ext = this.gl.getExtension("WEBGL_lose_context");
        if (ext) ext.loseContext();
      }
      this.host.textContent = "";
      this.host.classList.remove("f3d");
    }
  }

  return { Flora3D, buildModel, PALETTES, DEFAULTS, brainPoint };
})();

/* ------------------------------------------------------------------ */
/* Вкладка Obsidian                                                    */
/* ------------------------------------------------------------------ */
const FLORA3D_VIEW = "flora-3d";

class Flora3DView extends obsidian.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.scene = null;
    this._timer = null;
  }
  getViewType() { return FLORA3D_VIEW; }
  getDisplayText() { return "Flora 3D"; }
  getIcon() { return "atom"; }

  async onOpen() {
    const el = this.contentEl;
    el.empty();
    el.addClass("ng-view", "f3d-view");
    const wrap = el.createDiv({ cls: "ng-wrap" });
    const stage = wrap.createDiv({ cls: "f3d-stage" });
    const loader = floraLoader(wrap);
    loader.set(L("Собираю заметки", "Gathering notes"));
    this._loader = loader;
    const shownAt = performance.now();
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      window.setTimeout(() => { loader.done(); stage.addClass("is-ready"); }, Math.max(0, 900 - (performance.now() - shownAt)));
    };
    this.scene = new F3D.Flora3D(stage, {
      settings: this.plugin.settings.f3d,
      icon: (e, name) => { if (typeof obsidian.setIcon === "function") obsidian.setIcon(e, name); },
      vaultName: this.app.vault.getName(),
      onOpen: (n, ev) => this.openNode(n, ev),
      onSave: (s) => {
        this.plugin.settings.f3d = Object.assign({}, s);
        window.clearTimeout(this._saveT);
        this._saveT = window.setTimeout(() => this.plugin.saveSettings(), 400);
      },
      onProgress: (p) => { if (!finished) loader.set(L("Выращиваю организм", "Growing the organism") + "  " + Math.round(p * 100) + "%", p); },
      onReady: finish,
      onWall: () => new FloraWallModal(this.app, this.plugin).open(),
    });
    this.stageEl = stage;
    this.setWall(this.plugin.settings.wall);
    await this.refresh();

    const later = () => { window.clearTimeout(this._timer); this._timer = window.setTimeout(() => this.refresh(), 1500); };
    this.registerEvent(this.app.metadataCache.on("resolved", later));
    this.registerEvent(this.app.vault.on("create", later));
    this.registerEvent(this.app.vault.on("delete", later));
    this.registerEvent(this.app.vault.on("rename", later));
  }

  async onClose() {
    window.clearTimeout(this._timer);
    window.clearTimeout(this._saveT);
    if (this._loader) { this._loader.remove(); this._loader = null; }
    if (this.wall) { this.wall.destroy(); this.wall = null; }
    if (this.scene) this.scene.destroy();
    this.scene = null;
  }

  onResize() { if (this.scene) this.scene.resize(); }
  setWall(id) { if (this.stageEl) this.wall = FloraWalls.under(this.stageEl, this.wall, id); }

  // заметки и настоящие ссылки между ними; ничего не выдумываем
  collect() {
    const app = this.app;
    const files = app.vault.getMarkdownFiles();
    const known = new Set(files.map((f) => f.path));
    const nodes = files.map((f) => {
      const cache = app.metadataCache.getFileCache(f);
      const raw = cache && typeof obsidian.getAllTags === "function" ? obsidian.getAllTags(cache) || [] : [];
      const folder = f.parent && f.parent.path !== "/" ? f.parent.path : "";
      return { id: f.path, title: f.basename, folder, tags: [...new Set(raw.map((t) => t.replace(/^#/, "")))] };
    });
    const edges = [], seen = new Map();
    const rl = app.metadataCache.resolvedLinks || {};
    for (const src in rl) {
      if (!known.has(src)) continue;
      for (const dst in rl[src]) {
        if (!known.has(dst) || dst === src) continue;
        const k = src < dst ? src + "\u0000" + dst : dst + "\u0000" + src;
        const e = seen.get(k);
        if (e) e.w += rl[src][dst]; else { const ne = { a: src, b: dst, w: rl[src][dst] }; seen.set(k, ne); edges.push(ne); }
      }
    }
    return { nodes, edges };
  }

  async refresh() {
    if (!this.scene) return;
    try {
      const g = this.collect();
      // обновление, которое ничего не меняет, сцену не трогает
      const sig = g.nodes.length + "|" + g.edges.length + "|" + g.nodes.map((n) => n.id + "#" + n.tags.join(",")).join("\n") + "|" + g.edges.map((e) => e.a + ">" + e.b).join("\n");
      if (sig === this._sig) return;
      this._sig = sig;
      await this.scene.setData(g);
    } catch (e) {
      console.error("Flora 3D:", e);
    }
  }

  async openNode(n, ev) {
    const f = this.app.vault.getAbstractFileByPath(n.id);
    if (!(f instanceof obsidian.TFile)) return;
    let target = null;
    if (!obsidian.Keymap.isModEvent(ev)) {
      this.app.workspace.iterateRootLeaves((l) => {
        if (!target && l !== this.leaf && l.view && l.view.getViewType() === "markdown") target = l;
      });
    }
    if (!target) target = this.app.workspace.getLeaf("tab");
    await target.openFile(f);
    this.app.workspace.setActiveLeaf(target, { focus: true });
  }
}


/* ------------------------------------------------------------------ */
/* Каталог форм Flora 3D                                               */
/* Каждая форма — функция, которая выдаёт точку фигуры в единичных      */
/* координатах (x вправо, y вверх, z к зрителю). Нейроны и частицы      */
/* садятся на эти точки, и фигура собирается из них.                    */
/* sample(rnd, o) → часть: 0 — обычная, 1 — приглушённый контур,        */
/* 2 — яркая деталь. o[3] — ключ для раскраски по группам (если есть).  */
/* ------------------------------------------------------------------ */
const F3S = (function () {
  "use strict";
  const TAU = 6.283185307179586, PI = Math.PI;
  const gs = (r) => (r() + r() + r() + r() - 2) * 0.87;
  function dir(r, o) { const y = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - y * y); o[0] = Math.cos(a) * q; o[1] = y; o[2] = Math.sin(a) * q; }
  function ell(r, C, R, o) { dir(r, o); o[0] = C[0] + o[0] * R[0]; o[1] = C[1] + o[1] * R[1]; o[2] = C[2] + o[2] * R[2]; }
  function blobAt(r, C, R, o) { dir(r, o); const k = R * Math.cbrt(r()); o[0] = C[0] + o[0] * k; o[1] = C[1] + o[1] * k; o[2] = C[2] + o[2] * k; }
  // точка на поверхности трубки A→B; радиус — число, пара или профиль по длине
  function tube(r, A, B, ra, rb, o, t) {
    if (t == null) t = r();
    const dx = B[0] - A[0], dy = B[1] - A[1], dz = B[2] - A[2], l = Math.hypot(dx, dy, dz) || 1;
    let ux, uy, uz;
    if (Math.abs(dy) < 0.9 * l) { ux = dz; uy = 0; uz = -dx; } else { ux = 0; uy = -dz; uz = dy; }
    const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    const vx = (dy * uz - dz * uy) / l, vy = (dz * ux - dx * uz) / l, vz = (dx * uy - dy * ux) / l;
    let R;
    if (typeof ra === "number") R = ra + (rb - ra) * t;
    else { const f = t * (ra.length - 1), i = Math.min(ra.length - 2, f | 0); R = ra[i] + (ra[i + 1] - ra[i]) * (f - i); }
    const a = r() * TAU, c = Math.cos(a) * R, s = Math.sin(a) * R;
    o[0] = A[0] + dx * t + ux * c + vx * s; o[1] = A[1] + dy * t + uy * c + vy * s; o[2] = A[2] + dz * t + uz * c + vz * s;
  }
  function onPath(P, t, o) {
    const n = P.length - 1, f = Math.min(n - 1e-6, Math.max(0, t) * n), i = f | 0, k = f - i, a = P[i], b = P[i + 1];
    o[0] = a[0] + (b[0] - a[0]) * k; o[1] = a[1] + (b[1] - a[1]) * k; o[2] = a[2] + (b[2] - a[2]) * k;
  }
  // трубка вдоль ломаной
  function pipe(r, P, ra, rb, o) { const n = P.length - 1, f = r() * n, i = Math.min(n - 1, f | 0); tube(r, P[i], P[i + 1], ra + (rb - ra) * (i / n), ra + (rb - ra) * ((i + 1) / n), o, f - i); }
  // тело вращения с овальным сечением: кольца [y, rx, rz, cx, cz]
  function mkLathe(rings) { let a = 0; return { rings, cum: rings.slice(1).map((q, i) => (a += Math.abs(q[0] - rings[i][0]) * (q[1] + q[2] + rings[i][1] + rings[i][2]) + 1e-4)) }; }
  function lathe(r, L, o) {
    const i = pick(L.cum, r), a = L.rings[i], b = L.rings[i + 1], t = r(), an = r() * TAU;
    o[0] = a[3] + (b[3] - a[3]) * t + (a[1] + (b[1] - a[1]) * t) * Math.cos(an); o[1] = a[0] + (b[0] - a[0]) * t; o[2] = a[4] + (b[4] - a[4]) * t + (a[2] + (b[2] - a[2]) * t) * Math.sin(an);
  }
  function weights(S) { let a = 0; return S.map((s) => (a += Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1], s.b[2] - s.a[2]) + 0.02)); }
  function pick(cum, r) { const t = r() * cum[cum.length - 1]; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < t) lo = m + 1; else hi = m; } return lo; }
  // плавная кривая через точки (Катмулл — Ром)
  function spline(P, per, closed) {
    const n = P.length, out = [], g = (i) => (closed ? P[(i + n) % n] : P[Math.max(0, Math.min(n - 1, i))]);
    for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < per; k++) {
      const t = k / per, a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), q = [];
      for (let m = 0; m < b.length; m++) q.push(0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t));
      out.push(q);
    }
    if (!closed) out.push(P[n - 1].slice());
    return out;
  }
  function grow(S, a, d, len, rad, depth, r, c, tag) {
    const b = [a[0] + d[0] * len, a[1] + d[1] * len, a[2] + d[2] * len];
    S.push({ a, b, ra: rad, rb: rad * c.taper, depth, tag });
    if (depth <= 0) { c.tips.push({ p: b, tag }); return; }
    const n = c.split + (r() < c.extra ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const nd = [d[0] + (r() * 2 - 1) * c.spread + c.bias[0], d[1] + (r() * 2 - 1) * c.spread + c.bias[1], d[2] + (r() * 2 - 1) * c.spread];
      const l = Math.hypot(nd[0], nd[1], nd[2]) || 1; nd[0] /= l; nd[1] /= l; nd[2] /= l;
      grow(S, b, nd, len * c.shrink * (0.8 + 0.4 * r()), rad * c.taper, depth - 1, r, c, tag == null ? i : tag);
    }
  }
  const lazy = (f) => { let v; return () => v || (v = f()); };
  const polyLines = (emit, P, al, mx) => { for (let i = 0; i + 1 < P.length; i++) { emit(P[i][0], P[i][1], P[i][2], P[i + 1][0], P[i + 1][1], P[i + 1][2], al); if (mx) emit(-P[i][0], P[i][1], P[i][2], -P[i + 1][0], P[i + 1][1], P[i + 1][2], al); } };

  /* ---------- сердце: желудочки с мышечными волокнами, предсердия, аорта с дугой, лёгочный ствол, полые вены, коронарные артерии ---------- */
  const HEART = lazy(() => {
    const A = [-0.06, 0.26, 0], B = [0.2, -0.74, 0.08], d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], len = Math.hypot(d[0], d[1], d[2]);
    d[0] /= len; d[1] /= len; d[2] /= len;
    const u = [d[1], -d[0], 0], ul = Math.hypot(u[0], u[1]); u[0] /= ul; u[1] /= ul;
    const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    // поверхность желудочков: t — от основания к верхушке, a — вокруг оси
    const vent = (t, a, o) => {
      const R = 0.47 * Math.pow(Math.max(0, 1 - Math.pow(t, 1.9)), 0.55) * (0.86 + 0.14 * Math.sin(PI * Math.min(1, t * 1.3))) * (1 - 0.07 * Math.exp(-Math.pow((((a - 1.2 + PI) % TAU + TAU) % TAU - PI) / 0.16, 2)));
      const c = Math.cos(a) * R * (1 + 0.1 * Math.cos(a)), s = Math.sin(a) * R * 0.84, l = t * len;
      o[0] = A[0] + d[0] * l + u[0] * c + v[0] * s; o[1] = A[1] + d[1] * l + u[1] * c + v[1] * s; o[2] = A[2] + d[2] * l + u[2] * c + v[2] * s;
    };
    const cor = [], P = (f) => { const q = []; for (let i = 0; i <= 26; i++) { const o = [0, 0, 0]; f(i / 26, o); q.push(o); } cor.push(q); };
    P((k, o) => vent(0.05 + 0.9 * k, 1.2 + 0.1 * Math.sin(k * 9), o));                       // передняя межжелудочковая
    for (const [t0, s] of [[0.2, 1], [0.38, 1], [0.3, -1], [0.55, -1]]) P((k, o) => vent(t0 + 0.4 * k, 1.2 + s * (0.25 + 0.75 * k) + 0.06 * Math.sin(k * 11), o));
    P((k, o) => vent(0.07 + 0.03 * Math.sin(k * 8), 1.2 - k * 4.2, o));                      // правая венечная по борозде
    for (const a0 of [-0.3, -1.3, -2.4]) P((k, o) => vent(0.1 + 0.7 * k, 1.2 + a0 + 0.12 * Math.sin(k * 7), o));
    P((k, o) => vent(0.06 + 0.02 * Math.sin(k * 6), 1.2 + k * 1.9, o));                      // огибающая
    const ves = [
      { p: spline([[-0.02, 0.3, 0.05], [-0.07, 0.52, 0.06], [-0.02, 0.76, 0.02], [0.14, 0.86, -0.08], [0.27, 0.76, -0.2], [0.3, 0.45, -0.27], [0.28, 0.02, -0.3]], 6), ra: 0.09, rb: 0.072, k: 3 },
      { p: [[-0.02, 0.8, 0.0], [-0.08, 1.02, 0.02]], ra: 0.034, rb: 0.03, k: 3.2 }, { p: [[0.08, 0.85, -0.05], [0.09, 1.04, -0.05]], ra: 0.03, rb: 0.026, k: 3.3 }, { p: [[0.2, 0.83, -0.14], [0.27, 1.0, -0.16]], ra: 0.03, rb: 0.026, k: 3.4 },
      { p: spline([[0.1, 0.28, 0.16], [0.07, 0.46, 0.14], [0.04, 0.6, 0.06]], 5), ra: 0.085, rb: 0.075, k: 4 },
      { p: spline([[0.04, 0.6, 0.06], [0.2, 0.64, -0.02], [0.4, 0.6, -0.1]], 5), ra: 0.06, rb: 0.045, k: 4.2 }, { p: spline([[0.04, 0.6, 0.06], [-0.12, 0.62, -0.06], [-0.36, 0.58, -0.12]], 5), ra: 0.06, rb: 0.045, k: 4.3 },
      { p: [[-0.31, 0.5, 0.0], [-0.32, 0.98, -0.03]], ra: 0.062, rb: 0.058, k: 5 }, { p: [[-0.29, 0.18, -0.06], [-0.27, -0.12, -0.12]], ra: 0.064, rb: 0.06, k: 5.2 },
      { p: [[0.26, 0.42, -0.2], [0.44, 0.44, -0.24]], ra: 0.03, rb: 0.026, k: 6 }, { p: [[0.24, 0.32, -0.22], [0.42, 0.3, -0.27]], ra: 0.03, rb: 0.026, k: 6.1 },
    ];
    let a = 0; const vc = ves.map((q) => (a += (q.p.length - 1) * (q.ra + q.rb)));
    return { vent, cor, ves, vc };
  });
  function heart(r, o) {
    const H = HEART(), k = r();
    if (k < 0.46) {
      for (;;) { const t = Math.pow(r(), 0.8), a = r() * TAU; if (r() > 0.4 + 0.6 * Math.abs(Math.sin(a * 5 + t * 8))) continue; H.vent(t, a, o); o[3] = t; break; }   // спиральные мышечные волокна
      return 0;
    }
    if (k < 0.6) { if (r() < 0.5) ell(r, [-0.31, 0.33, 0.04], [0.21, 0.2, 0.19], o); else ell(r, [0.14, 0.4, -0.18], [0.21, 0.17, 0.17], o); o[3] = 1.5 + (o[0] > 0 ? 0.3 : 0); return r() < 0.75 ? 0 : 1; }
    if (k < 0.86) { const q = H.ves[pick(H.vc, r)]; pipe(r, q.p, q.ra, q.rb, o); o[3] = q.k; return r() < 0.15 ? 2 : 0; }
    onPath(H.cor[(r() * H.cor.length) | 0], r(), o); o[0] += gs(r) * 0.006; o[1] += gs(r) * 0.006; o[2] += gs(r) * 0.006; o[3] = 0.5;
    return 2;
  }
  function heartLines(emit) { const H = HEART(); for (const c of H.cor) polyLines(emit, c, 0.9); for (const q of H.ves) polyLines(emit, q.p, 0.35); }
  const heartFix = (f) => (r, o) => { const p = f(r, o); o[0] *= 0.92; o[1] = (o[1] - 0.14) * 0.92; o[2] *= 0.92; return p; };

  /* ---------- ДНК: две цепи со смещением, сахарофосфатный остов из бусин, пары оснований из двух половин ---------- */
  const BP = 34, strand = (t, s, o, R) => { const a = t * TAU * 3.2 + s * 2.45; o[0] = Math.cos(a) * (R || 0.3); o[1] = t * 1.96 - 0.98; o[2] = Math.sin(a) * (R || 0.3); };
  function dna(r, o) {
    const k = r(), p = [0, 0, 0];
    if (k < 0.3) { strand(r(), r() < 0.5 ? 0 : 1, o); const a = r() * TAU; o[0] += Math.cos(a) * 0.022; o[1] += gs(r) * 0.006; o[2] += Math.sin(a) * 0.022; o[3] = -o[1]; return 0; }
    const i = (r() * BP) | 0, t = (i + 0.5) / BP;
    if (k < 0.5) { strand(t, r() < 0.5 ? 0 : 1, p); blobAt(r, p, 0.034, o); o[3] = -o[1]; return 2; }       // фосфатные группы
    if (k < 0.94) {
      // основание: плоская пластинка от цепи к оси, пары встречаются посередине с зазором
      const s = r() < 0.5 ? 0 : 1, u = 0.08 + 0.38 * r(), q = [0, 0, 0];
      strand(t, s, p); strand(t, 1 - s, q);
      o[0] = p[0] + (q[0] - p[0]) * u + gs(r) * 0.006; o[1] = p[1] + (r() - 0.5) * 0.03; o[2] = p[2] + (q[2] - p[2]) * u + gs(r) * 0.006;
      o[3] = -o[1] + (s ? 0.012 : 0);
      return u > 0.42 ? 2 : 0;
    }
    strand(r(), r() < 0.5 ? 0 : 1, o, 0.3 + Math.abs(gs(r)) * 0.14); o[1] += gs(r) * 0.03; o[3] = -o[1];
    return 1;
  }
  function dnaLines(emit) {
    const a = [0, 0, 0], b = [0, 0, 0];
    for (let s = 0; s < 2; s++) for (let i = 0; i < 220; i++) { strand(i / 220, s, a); strand((i + 1) / 220, s, b); emit(a[0], a[1], a[2], b[0], b[1], b[2], 0.9); }
    for (let i = 0; i < BP; i++) { strand((i + 0.5) / BP, 0, a); strand((i + 0.5) / BP, 1, b); emit(a[0], a[1], a[2], b[0], b[1], b[2], 0.45); }
  }

  /* ---------- человек: кожа контуром, внутри скелет, мозг, лёгкие, сердце, спинной мозг и нервы ---------- */
  const BODY = lazy(() => {
    const head = mkLathe([[1, 0.012, 0.012, 0, 0], [0.975, 0.058, 0.07, 0, -0.005], [0.93, 0.076, 0.092, 0, -0.004], [0.88, 0.079, 0.096, 0, 0], [0.83, 0.073, 0.09, 0, 0.006], [0.79, 0.062, 0.074, 0, 0.012], [0.762, 0.042, 0.05, 0, 0.018], [0.75, 0.014, 0.016, 0, 0.022]]);
    const torso = mkLathe([[0.752, 0.036, 0.04, 0, 0], [0.7, 0.042, 0.044, 0, -0.004], [0.672, 0.11, 0.056, 0, -0.006], [0.645, 0.168, 0.072, 0, -0.004], [0.6, 0.172, 0.086, 0, 0], [0.54, 0.16, 0.092, 0, 0.004], [0.47, 0.146, 0.086, 0, 0.004], [0.4, 0.13, 0.076, 0, 0.002], [0.345, 0.124, 0.072, 0, 0], [0.28, 0.136, 0.078, 0, -0.002], [0.22, 0.152, 0.088, 0, -0.004], [0.16, 0.156, 0.092, 0, -0.004], [0.105, 0.135, 0.086, 0, -0.002]]);
    const S = [0.2, 0.632, -0.004], E = [0.25, 0.36, -0.01], W = [0.276, 0.125, 0.02], K = [0.288, 0.04, 0.03];
    const H = [0.086, 0.1, 0], Kn = [0.098, -0.43, 0.008], An = [0.092, -0.915, -0.012], heel = [0.092, -0.97, -0.05], toe = [0.1, -0.985, 0.125];
    const limbs = [
      { a: S, b: E, p: [0.05, 0.05, 0.047, 0.041, 0.036, 0.034] }, { a: E, b: W, p: [0.035, 0.04, 0.037, 0.03, 0.024, 0.021] }, { a: W, b: K, p: [0.022, 0.03, 0.034, 0.033], fz: 0.45 },
      { a: H, b: Kn, p: [0.082, 0.09, 0.083, 0.069, 0.057, 0.05] }, { a: Kn, b: An, p: [0.05, 0.056, 0.058, 0.046, 0.034, 0.03] }, { a: heel, b: toe, p: [0.03, 0.037, 0.035, 0.028, 0.018], fy: 0.6 },
    ];
    const tips = [];
    for (let f = 0; f < 4; f++) { const tp = [K[0] + 0.006, K[1] - 0.088 + Math.abs(f - 1.5) * 0.012, K[2] + (f - 1.5) * 0.021]; tips.push(tp); limbs.push({ a: [K[0], K[1], K[2] + (f - 1.5) * 0.016], b: tp, p: [0.0088, 0.008, 0.007, 0.0055] }); }
    const thumb = [0.262, 0.03, 0.078]; tips.push(thumb); limbs.push({ a: [0.268, 0.1, 0.045], b: thumb, p: [0.011, 0.01, 0.0085, 0.0065] });
    let acc = 0; const lc = limbs.map((q) => (acc += Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]) * (q.p[1] + q.p[2]) + 2e-4));
    // скелет: кости справа, слева — зеркально; C — кости по центру
    const sz = (y) => -0.034 + 0.02 * Math.sin((y - 0.13) * 9.5), spine = [];
    for (let i = 0; i <= 34; i++) { const y = 0.762 - 0.642 * (i / 34); spine.push([0, y, sz(y)]); }
    const B = [], C = [spine, [[0, 0.632, 0.086], [0, 0.56, 0.094], [0, 0.47, 0.09]], [[0, 0.2, -0.06], [0, 0.15, -0.075], [0, 0.11, -0.06]]];
    for (let k = 0; k < 12; k++) {
      const y0 = 0.655 - k * 0.021, w = 0.075 + 0.075 * Math.sin(PI * (k + 1.5) / 13), dk = 0.062 + 0.03 * Math.sin(PI * (k + 1) / 12), amax = PI * (k < 7 ? 0.92 : k < 10 ? 0.74 : 0.42), rib = [];
      for (let i = 0; i <= 12; i++) { const a = amax * i / 12; rib.push([w * Math.sin(a), y0 - 0.04 * Math.sin(a * 0.6), sz(y0) + dk * (1 - Math.cos(a))]); }
      B.push(rib);
    }
    B.push([[0.012, 0.635, 0.078], [0.1, 0.652, 0.045], [0.185, 0.645, 0.002]], [[0.1, 0.62, -0.07], [0.172, 0.6, -0.06], [0.12, 0.5, -0.078], [0.1, 0.62, -0.07]]);
    B.push(spline([[0.03, 0.2, -0.06], [0.09, 0.246, -0.05], [0.142, 0.236, 0], [0.136, 0.19, 0.05], [0.08, 0.13, 0.072], [0.01, 0.105, 0.078]], 4), spline([[0.05, 0.13, -0.03], [0.072, 0.08, -0.02], [0.042, 0.07, 0.03], [0.01, 0.1, 0.07]], 4));
    B.push([S, E], [E, [W[0] - 0.012, W[1], W[2] + 0.012]], [[E[0] + 0.006, E[1], E[2] - 0.012], [W[0] + 0.012, W[1], W[2] - 0.01]]);
    for (const tp of tips) B.push([W, [(W[0] + tp[0]) / 2 + 0.004, (W[1] + tp[1]) / 2 + 0.012, (W[2] + tp[2]) / 2], tp]);
    B.push([[0.06, 0.125, 0], [0.125, 0.09, -0.01], Kn], [Kn, An], [[Kn[0] + 0.022, Kn[1] - 0.02, -0.01], [An[0] + 0.018, An[1], -0.02]], [An, heel]);
    for (let f = 0; f < 5; f++) B.push([An, [0.075 + 0.012 * f, -0.965, 0.05], [0.07 + 0.016 * f, -0.985, 0.12 - 0.006 * f]]);
    B.push(spline([[0, 0.765, 0.072], [0.046, 0.776, 0.046], [0.066, 0.81, -0.008], [0.069, 0.862, -0.02]], 4));
    // нервы: спинной мозг и главные стволы
    const N = [spine.map((q) => [0, q[1], q[2] + 0.006])], Nm = [];
    for (const tp of [tips[0], tips[2], tips[4]]) Nm.push(spline([[0.012, 0.66, -0.02], [0.1, 0.645, -0.01], [S[0] - 0.01, S[1] - 0.03, 0.01], [E[0] - 0.012, E[1], 0.012], [W[0] - 0.004, W[1], W[2] + 0.004], tp], 4));
    for (const tx of [0.075, 0.11]) Nm.push(spline([[0.012, 0.17, -0.05], [0.07, 0.11, -0.03], [H[0] + 0.012, 0.0, -0.02], [Kn[0], Kn[1], -0.025], [An[0], An[1] + 0.05, -0.02], [tx, -0.98, 0.11]], 4));
    for (let k = 0; k < 8; k++) Nm.push([[0.01, 0.62 - k * 0.05, sz(0.62 - k * 0.05)], [0.06 + 0.02 * Math.sin(k), 0.6 - k * 0.05, -0.02], [0.1 + 0.025 * Math.sin(k * 2), 0.585 - k * 0.052, 0.02]]);
    const joints = [S, E, W, H, Kn, An];
    return { head, torso, limbs, lc, B, C, N, Nm, joints, spine };
  });
  function body(r, o) {
    const Bd = BODY(), k = r();
    let mirror = true, part;
    if (k < 0.3) {
      // кожа
      const m = r();
      if (m < 0.12) lathe(r, Bd.head, o); else if (m < 0.48) lathe(r, Bd.torso, o);
      else { const q = Bd.limbs[pick(Bd.lc, r)]; tube(r, q.a, q.b, q.p, 0, o); if (q.fz) o[2] = q.a[2] + (o[2] - q.a[2]) * q.fz + (q.b[2] - q.a[2]) * 0.3; if (q.fy) o[1] = q.a[1] + (o[1] - q.a[1]) * q.fy; }
      part = 1;
    } else if (k < 0.62) {
      // кости
      const m = r();
      if (m < 0.2) {
        const q = Bd.spine[(r() * 25 | 0) + 2]; const a = r() * TAU, R = 0.017 * Math.sqrt(r());
        o[0] = Math.cos(a) * R; o[1] = q[1] + (r() - 0.5) * 0.008; o[2] = q[2] + Math.sin(a) * R; mirror = false; part = 2;     // позвонки
      } else if (m < 0.34) { lathe(r, Bd.head, o); o[0] *= 0.9; o[1] = 0.885 + (o[1] - 0.885) * 0.9; o[2] *= 0.9; if (o[1] < 0.8) o[1] = 0.8 + (o[1] - 0.8) * 0.4; part = 0; }
      else if (m < 0.4) { const e = [0.031, 0.888, 0.083], a = r() * TAU; o[0] = e[0] + Math.cos(a) * 0.019; o[1] = e[1] + Math.sin(a) * 0.016; o[2] = e[2]; part = 2; }
      else if (m < 0.46) { blobAt(r, Bd.joints[(r() * 6) | 0], 0.02, o); part = 2; }
      else {
        const cen = r() < 0.12, P = cen ? Bd.C[1 + ((r() * 2) | 0)] : Bd.B[(r() * Bd.B.length) | 0];
        onPath(P, r(), o); const a = r() * TAU, R = 0.007; o[0] += Math.cos(a) * R; o[1] += gs(r) * 0.003; o[2] += Math.sin(a) * R;
        mirror = !cen; part = 0;
      }
    } else if (k < 0.69) { F3D.brainPoint(r, o); o[0] *= 0.076; o[1] = o[1] * 0.076 + 0.895; o[2] = o[2] * 0.076 - 0.004; mirror = false; part = 2; }
    else if (k < 0.78) {
      // лёгкие с бронхами
      const m = r();
      if (m < 0.7) { ell(r, [0.078, 0.535, 0.012], [0.055, 0.095, 0.052], o); if (o[0] < 0.03) o[0] = 0.03 + (o[0] - 0.03) * 0.3; part = 1; }
      else { const t = r(), b = r(); o[0] = 0.01 + 0.07 * t + gs(r) * 0.012 * t; o[1] = 0.6 - 0.07 * t - b * 0.1 * t + gs(r) * 0.02 * t; o[2] = 0.01 + gs(r) * 0.02 * t; part = 0; }
    } else if (k < 0.82) { heart(r, o); o[0] = 0.022 + o[0] * 0.055; o[1] = 0.545 + o[1] * 0.055; o[2] = 0.05 + o[2] * 0.055; mirror = false; part = 2; }
    else {
      const cen = r() < 0.2;
      onPath(cen ? Bd.N[0] : Bd.Nm[(r() * Bd.Nm.length) | 0], r(), o); o[0] += gs(r) * 0.004; o[1] += gs(r) * 0.004; o[2] += gs(r) * 0.004;
      mirror = !cen; part = 2;
    }
    if (mirror && r() < 0.5) o[0] = -o[0];
    return part;
  }
  function bodyLines(emit) { const Bd = BODY(); for (const P of Bd.B) polyLines(emit, P, 0.8, true); for (const P of Bd.C) polyLines(emit, P, 0.9); for (const P of Bd.Nm) polyLines(emit, P, 0.45, true); }

  /* ---------- глаз: радужка из волокон с воротничком и криптами, зрачок, блик, сосуды склеры, веки с ресницами ---------- */
  const EYE = lazy(() => {
    const r = NG.rand("shape:eye"), V = [], Ls = [];
    const sp = (x, y) => [x, y, Math.sqrt(Math.max(0.0001, 0.36 - x * x - y * y)) + 0.002];
    for (let i = 0; i < 16; i++) {
      // сосуды идут от края глазного яблока к радужке и ветвятся
      const a = i / 16 * TAU + r() * 0.3; let rr = 0.58, an = a; const q = [];
      for (let k = 0; k < 9; k++) { q.push(sp(Math.cos(an) * rr, Math.sin(an) * rr)); rr -= 0.022 + r() * 0.012; an += (r() - 0.5) * 0.22; }
      V.push(q);
      if (r() < 0.7) { const b = []; let r2 = q[3][0], an2 = an + (r() < 0.5 ? 0.35 : -0.35), rr2 = Math.hypot(q[3][0], q[3][1]); r2 = rr2; for (let k = 0; k < 5; k++) { b.push(sp(Math.cos(an2) * r2, Math.sin(an2) * r2)); r2 -= 0.02; an2 += (r() - 0.5) * 0.3; } V.push(b); }
    }
    const lid = (x, up) => { const h = up > 0 ? 0.47 * Math.pow(Math.max(0, 1 - x * x), 0.62) * (1 + 0.1 * x) : -0.36 * Math.pow(Math.max(0, 1 - x * x), 0.8); return [x * 0.98 + 0.0, h, 0.34 + 0.27 * (1 - x * x)]; };
    for (let i = 0; i < 44; i++) { const x = -0.9 + 1.8 * (i + r() * 0.6) / 44, b = lid(x, 1), l = 0.1 + 0.07 * Math.sin(PI * (x + 1) / 2) + r() * 0.03, sw = (x - 0.1) * 0.12; Ls.push([b, [b[0] + sw * 0.5, b[1] + l * 0.55, b[2] + 0.07], [b[0] + sw, b[1] + l, b[2] + 0.05]]); }
    for (let i = 0; i < 26; i++) { const x = -0.8 + 1.6 * (i + r() * 0.6) / 26, b = lid(x, -1), l = 0.045 + r() * 0.02; Ls.push([b, [b[0] + (x - 0.1) * 0.05, b[1] - l, b[2] + 0.04]]); }
    return { V, Ls, lid };
  });
  function eye(r, o) {
    const Ey = EYE(), k = r();
    const dome = (x, y) => Math.sqrt(Math.max(0.0001, 0.36 - x * x - y * y)) + 0.035;
    if (k < 0.1) { for (;;) { dir(r, o); if (o[2] > -0.05) break; } o[0] *= 0.6; o[1] *= 0.6; o[2] *= 0.6; o[3] = 0.95; return 1; }
    if (k < 0.2) { onPath(Ey.V[(r() * Ey.V.length) | 0], r(), o); o[0] += gs(r) * 0.004; o[1] += gs(r) * 0.004; o[3] = 0.9; return 0; }
    if (k < 0.66) {
      // радужка: тонкие волнистые волокна, плотнее у зрачка, с промежутками-криптами
      for (;;) {
        const f = ((r() * 150) | 0) / 150 * TAU, rr = 0.128 + 0.2 * Math.pow(r(), 0.85), wav = 0.012 * Math.sin(rr * 70 + f * 9), a = f + wav + gs(r) * 0.004;
        if (rr > 0.19 && r() > 0.42 + 0.58 * Math.abs(Math.sin(f * 11.5) * Math.sin(rr * 46 + f * 3))) continue;
        o[0] = Math.cos(a) * rr; o[1] = Math.sin(a) * rr; o[2] = dome(o[0], o[1]); o[3] = rr;
        return rr < 0.19 ? 2 : 0;
      }
    }
    if (k < 0.74) {
      // край зрачка, зубчатый воротничок и лимб
      const m = r(), a = r() * TAU, rr = m < 0.4 ? 0.126 + gs(r) * 0.002 : m < 0.75 ? 0.19 + 0.008 * Math.sin(a * 26) + gs(r) * 0.002 : 0.332 + gs(r) * 0.004;
      o[0] = Math.cos(a) * rr; o[1] = Math.sin(a) * rr; o[2] = dome(o[0], o[1]); o[3] = rr;
      return m < 0.75 ? 2 : 1;
    }
    if (k < 0.77) { blobAt(r, [0.085, 0.11, 0.6], 0.03, o); o[2] = dome(o[0], o[1]) + 0.012; o[3] = 0.1; return 2; }       // блик на роговице
    if (k < 0.9) {
      const up = r() < 0.6 ? 1 : -1, x = r() * 2 - 1, p = Ey.lid(x, up), m = r();
      o[0] = p[0]; o[1] = p[1] + (m < 0.3 && up > 0 ? 0.09 + 0.05 * (1 - x * x) : 0) + gs(r) * 0.006; o[2] = p[2] + gs(r) * 0.008 - (m < 0.3 && up > 0 ? 0.05 : 0); o[3] = 0.8;
      return m < 0.3 ? 1 : 2;
    }
    if (k < 0.92) { blobAt(r, [-0.93, -0.02, 0.36], 0.045, o); o[3] = 0.85; return 0; }
    onPath(Ey.Ls[(r() * Ey.Ls.length) | 0], Math.pow(r(), 0.8), o); o[3] = 0.85;
    return 1;
  }
  function eyeLines(emit) {
    const Ey = EYE(), z = (x, y) => Math.sqrt(Math.max(0.0001, 0.36 - x * x - y * y)) + 0.035;
    for (let i = 0; i < 75; i++) { const f = i / 75 * TAU, a = 0.13, b = 0.33; emit(Math.cos(f) * a, Math.sin(f) * a, z(Math.cos(f) * a, Math.sin(f) * a), Math.cos(f + 0.03) * b, Math.sin(f + 0.03) * b, z(Math.cos(f) * b, Math.sin(f) * b), 0.4); }
    for (const up of [1, -1]) { const P = []; for (let i = 0; i <= 50; i++) P.push(Ey.lid(-1 + i / 25, up)); polyLines(emit, P, 1); }
    for (const q of Ey.V) polyLines(emit, q, 0.5);
    for (const q of Ey.Ls) polyLines(emit, q, 0.7);
  }

  /* ---------- нейрон: тело с ядром, дендриты с шипиками, аксон в миелиновых муфтах, окончания с пузырьками ---------- */
  const NEURON = lazy(() => {
    const r = NG.rand("shape:neuron"), D = [], A = [], Tm = [], c = { split: 2, extra: 0.32, spread: 0.6, shrink: 0.72, taper: 0.68, bias: [-0.1, 0], tips: [] };
    const C = [-0.42, 0.08, 0];
    for (let i = 0; i < 7; i++) {
      const a = PI * (0.42 + 1.16 * (i / 6)), e = (r() * 2 - 1) * 0.7, d = [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)];
      grow(D, [C[0] + d[0] * 0.1, C[1] + d[1] * 0.1, d[2] * 0.1], d, 0.19, 0.026, 5, r, c, i);
    }
    for (let i = 0; i <= 48; i++) { const x = -0.31 + 0.93 * (i / 48); A.push([x, 0.06 + 0.06 * Math.sin(x * 7), 0.04 * Math.sin(x * 5)]); }
    const tc = { split: 2, extra: 0.5, spread: 0.7, shrink: 0.72, taper: 0.72, bias: [0.25, 0], tips: [] };
    grow(Tm, A[48], [1, 0.1, 0], 0.1, 0.014, 4, r, tc, 0);
    return { C, D, dc: weights(D), A, Tm, tmc: weights(Tm), tips: tc.tips };
  });
  function neuron(r, o) {
    const Nn = NEURON(), k = r();
    if (k < 0.12) {
      const m = r();
      if (m < 0.6) ell(r, Nn.C, [0.125, 0.115, 0.115], o); else if (m < 0.9) ell(r, [Nn.C[0] + 0.01, Nn.C[1], 0.01], [0.05, 0.05, 0.05], o); else blobAt(r, [Nn.C[0] + 0.02, Nn.C[1] + 0.01, 0.02], 0.016, o);
      return m < 0.6 ? 0 : 2;
    }
    if (k < 0.56) {
      const s = Nn.D[pick(Nn.dc, r)], spine = r() < 0.28;
      tube(r, s.a, s.b, spine ? s.ra + 0.012 + 0.014 * r() : s.ra, spine ? s.rb + 0.012 + 0.014 * r() : s.rb, o);       // шипики на дендритах
      return spine ? 2 : 0;
    }
    if (k < 0.82) {
      const t = r(), m = (t * 8) % 1, hill = t < 0.05;
      onPath(Nn.A, t, o);
      const R = hill ? 0.05 - 0.6 * t : m < 0.08 || m > 0.92 ? 0.011 : 0.046 * (0.8 + 0.2 * Math.sin(PI * m)), a = r() * TAU;
      o[1] += Math.cos(a) * R; o[2] += Math.sin(a) * R;
      return R < 0.02 ? 2 : r() < 0.2 ? 1 : 0;
    }
    if (k < 0.92) { const s = Nn.Tm[pick(Nn.tmc, r)]; tube(r, s.a, s.b, s.ra, s.rb, o); return 0; }
    blobAt(r, Nn.tips[(r() * Nn.tips.length) | 0].p, 0.026, o);
    return 2;
  }
  function neuronLines(emit) { const Nn = NEURON(); for (const s of Nn.D.concat(Nn.Tm)) emit(s.a[0], s.a[1], s.a[2], s.b[0], s.b[1], s.b[2], 0.6); polyLines(emit, Nn.A, 0.9); }

  /* ---------- дерево: ствол с расширением у корней, шесть уровней ветвей, листва гроздьями, корни ---------- */
  const TREE = lazy(() => {
    const r = NG.rand("shape:tree"), W = [], Rt = [];
    const c = { split: 2, extra: 0.42, spread: 0.58, shrink: 0.76, taper: 0.7, bias: [0, 0.16], tips: [] };
    for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.5, d = [Math.cos(a) * 0.6, 0.8, Math.sin(a) * 0.6]; grow(W, [0.01 * Math.cos(a), -0.36 - 0.035 * i, 0.01 * Math.sin(a)], d, 0.3, 0.046, 5, r, c, i); }
    const rc = { split: 2, extra: 0.4, spread: 0.7, shrink: 0.7, taper: 0.62, bias: [0, -0.08], tips: [] };
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; grow(Rt, [0, -0.92, 0], [Math.cos(a) * 0.92, -0.28, Math.sin(a) * 0.92], 0.18, 0.04, 3, r, rc, i); }
    const twigs = W.filter((s) => s.depth <= 1);
    return { W, wc: weights(W), Rt, rc: weights(Rt), twigs, trunk: mkLathe([[-0.96, 0.12, 0.12, 0, 0], [-0.9, 0.085, 0.085, 0, 0], [-0.75, 0.07, 0.07, 0, 0], [-0.5, 0.062, 0.062, 0.006, 0], [-0.34, 0.056, 0.056, 0.01, 0]]) };
  });
  function tree(r, o) {
    const Tr = TREE(), k = r();
    if (k < 0.56) {
      // лист у случайной тонкой ветки
      const s = Tr.twigs[(r() * Tr.twigs.length) | 0], t = r(), sp = 0.035 + 0.05 * r();
      o[0] = s.a[0] + (s.b[0] - s.a[0]) * t + gs(r) * sp; o[1] = s.a[1] + (s.b[1] - s.a[1]) * t + gs(r) * sp * 0.8; o[2] = s.a[2] + (s.b[2] - s.a[2]) * t + gs(r) * sp;
      o[3] = s.tag + 0.2 - 0.2 * o[1];
      return r() < 0.12 ? 2 : 0;
    }
    if (k < 0.7) { for (;;) { lathe(r, Tr.trunk, o); if (r() < 0.35 + 0.65 * Math.abs(Math.sin(Math.atan2(o[2], o[0]) * 9 + o[1] * 4))) break; } o[3] = 4.6; return 1; }       // кора бороздами
    if (k < 0.9) { const s = Tr.W[pick(Tr.wc, r)]; tube(r, s.a, s.b, s.ra, s.rb, o); o[3] = s.tag + 0.5 - 0.2 * o[1]; return s.depth < 2 ? 0 : 1; }
    const s = Tr.Rt[pick(Tr.rc, r)]; tube(r, s.a, s.b, s.ra, s.rb, o); o[3] = 5;
    return 1;
  }
  function treeLines(emit) { const Tr = TREE(); for (const s of Tr.W.concat(Tr.Rt)) emit(s.a[0], s.a[1], s.a[2], s.b[0], s.b[1], s.b[2], s.depth < 3 ? 0.45 : 0.8); }

  /* ---------- цветок Flora: пять лепестков с выемкой и волнистым краем, жилки, тычинки с пыльниками, чашелистики, стебель с листьями ---------- */
  function petal(k, u, v, o, sc, tw) {
    const f = PI / 2 - k * TAU / 5 + (tw || 0), s = sc || 1, rho = (0.07 + 0.8 * u * (1 - 0.06 * Math.exp(-v * v * 9) * Math.pow(u, 6))) * s;
    const lat = v * 0.32 * s * Math.pow(Math.sin(PI * Math.min(1, u * 1.01)), 0.72) * (1 - 0.18 * u);
    o[0] = (Math.cos(f) * rho - Math.sin(f) * lat) * 0.76; o[1] = (Math.sin(f) * rho + Math.cos(f) * lat) * 0.76 + 0.3;
    o[2] = (0.34 * u * u * s - 1.1 * lat * lat + 0.018 * u * Math.sin(v * 9 + k) * Math.sin(u * 5)) * 0.76 + (sc ? 0.05 : 0);
  }
  const stemAt = (t, o) => { o[0] = 0.09 * Math.sin(t * 2.4); o[1] = 0.3 - t * 1.27; o[2] = -0.05 - 0.24 * t; };
  function leaf(side, at, u, v, o) { const b = [0, 0, 0]; stemAt(at, b); const L = 0.34 * u, w = v * 0.085 * Math.sin(PI * u) ; o[0] = b[0] + side * L * 0.9 + 0; o[1] = b[1] + L * 0.42 - 0.3 * L * L + w * 0.5; o[2] = b[2] + 0.05 * u + w * side * 0.6 + 0.02; }
  function flower(r, o) {
    const k = r();
    if (k < 0.66) {
      const p = (r() * 5) | 0, m = r(), u = Math.pow(r(), 0.72), inner = r() < 0.25;
      const v = m < 0.26 ? (r() < 0.5 ? -1 : 1) * (0.965 + 0.035 * r()) : m < 0.5 ? (((r() * 7) | 0) - 3) / 3.4 * (0.25 + 0.75 * u) + gs(r) * 0.012 : r() * 2 - 1;
      petal(p, u, v, o, inner ? 0.55 : 1, inner ? TAU / 10 : 0);
      o[2] += gs(r) * 0.005; o[3] = p + 0.3 * u + (inner ? 0.4 : 0);
      return m < 0.5 ? 2 : 0;
    }
    if (k < 0.76) {
      // тычинки: нити расходятся из центра, на концах пыльники
      const i = (r() * 14) | 0, a = i / 14 * TAU + 0.2, t = r(), L = 0.17 + 0.05 * Math.sin(i * 3), an = t > 0.86;
      o[0] = Math.cos(a) * L * t * 0.8; o[1] = 0.3 + Math.sin(a) * L * t * 0.8; o[2] = 0.05 + 0.2 * t - 0.07 * t * t;
      if (an) { o[0] += gs(r) * 0.012; o[1] += gs(r) * 0.012; o[2] += gs(r) * 0.01; }
      o[3] = 5;
      return an ? 2 : 0;
    }
    if (k < 0.8) { blobAt(r, [0, 0.3, 0.07], 0.045, o); o[3] = 5; return 2; }
    if (k < 0.86) { const p = (r() * 5) | 0; petal(p, r() * 0.42, r() * 2 - 1, o, 0.6, TAU / 10); o[2] = -0.02 - Math.abs(o[2]) * 0.6; o[3] = 6; return 1; }       // чашелистики
    if (k < 0.93) { stemAt(r(), o); const a = r() * TAU; o[0] += Math.cos(a) * 0.02; o[2] += Math.sin(a) * 0.02; o[3] = 6.2 - o[1]; return 1; }
    const side = r() < 0.5 ? -1 : 1, m = r();
    leaf(side, side > 0 ? 0.48 : 0.66, Math.pow(r(), 0.8), m < 0.3 ? (r() < 0.5 ? -1 : 1) : m < 0.45 ? 0 : r() * 2 - 1, o); o[3] = 6.5 - o[1];
    return m < 0.45 ? 0 : 1;
  }
  function flowerLines(emit) {
    const a = [0, 0, 0], b = [0, 0, 0];
    for (let p = 0; p < 5; p++) for (const v of [-1, -0.6, -0.3, 0, 0.3, 0.6, 1]) for (let i = 0; i < 24; i++) { const w0 = Math.abs(v) < 1 ? v * (0.25 + 0.75 * i / 24) : v, w1 = Math.abs(v) < 1 ? v * (0.25 + 0.75 * (i + 1) / 24) : v; petal(p, i / 24, w0, a); petal(p, (i + 1) / 24, w1, b); emit(a[0], a[1], a[2], b[0], b[1], b[2], Math.abs(v) === 1 ? 0.9 : 0.4); }
    for (let i = 0; i < 30; i++) { stemAt(i / 30, a); stemAt((i + 1) / 30, b); emit(a[0], a[1], a[2], b[0], b[1], b[2], 0.7); }
    for (const [side, at] of [[1, 0.48], [-1, 0.66]]) for (const v of [-1, 0, 1]) for (let i = 0; i < 12; i++) { leaf(side, at, i / 12, v, a); leaf(side, at, (i + 1) / 12, v, b); emit(a[0], a[1], a[2], b[0], b[1], b[2], 0.6); }
  }

  /* ---------- бабочка: передние и задние крылья своей формы, ячейка и жилки, тёмная кайма с пятнами, тело из трёх отделов, усики с булавами ---------- */
  const FLY = lazy(() => {
    const fw = spline([[0.035, 0.12], [0.22, 0.44], [0.52, 0.72], [0.82, 0.86], [0.97, 0.8], [0.95, 0.6], [0.84, 0.38], [0.72, 0.2], [0.42, 0.1], [0.16, 0.065]], 7, true);
    const hw = spline([[0.035, 0.03], [0.3, 0.06], [0.62, 0.1], [0.74, -0.04], [0.73, -0.3], [0.6, -0.55], [0.42, -0.7], [0.24, -0.68], [0.11, -0.46], [0.05, -0.2]], 7, true);
    const mk = (P) => { let a = 0; const cum = []; for (let i = 1; i + 1 < P.length; i++) cum.push((a += Math.abs((P[i][0] - P[0][0]) * (P[i + 1][1] - P[0][1]) - (P[i + 1][0] - P[0][0]) * (P[i][1] - P[0][1])) + 1e-5)); return { P, cum }; };
    return { w: [mk(fw), mk(hw)], cell: [[0.4, 0.42], [0.36, -0.2]] };
  });
  const wz = (x, y) => 0.11 * Math.abs(x) + 0.02 * Math.sin(y * 6);
  function butterfly(r, o) {
    const Fl = FLY(), k = r();
    if (k < 0.1) {
      const m = r();
      if (m < 0.14) blobAt(r, [0, 0.215, 0.01], 0.03, o); else if (m < 0.45) ell(r, [0, 0.11, 0.01], [0.036, 0.08, 0.042], o);
      else { const t = r(), R = 0.032 * (1 - 0.8 * t) * (0.86 + 0.14 * Math.abs(Math.sin(t * 28))), a = r() * TAU; o[0] = Math.cos(a) * R; o[1] = 0.04 - 0.36 * t; o[2] = Math.sin(a) * R; }
      o[3] = 0; return 2;
    }
    if (k < 0.14) { const s = r() < 0.5 ? -1 : 1, t = r(), club = t > 0.9; o[0] = s * (0.02 + 0.2 * t * t) + (club ? gs(r) * 0.008 : 0); o[1] = 0.23 + 0.4 * t + (club ? gs(r) * 0.01 : 0); o[2] = 0.03 * t; o[3] = 0; return 2; }
    const wi = r() < 0.56 ? 0 : 1, Wg = Fl.w[wi], P = Wg.P, root = P[0], i = pick(Wg.cum, r) + 1, m = r(), cell = Fl.cell[wi];
    let f, e = r();
    if (m < 0.2) f = 0.955 + 0.045 * r();                               // кромка
    else if (m < 0.42) { f = 0.82 + 0.12 * (r() < 0.5 ? 0.25 : 0.8) + gs(r) * 0.012; e = (((e * 9) | 0) + 0.5) / 9; }     // два ряда пятен в кайме
    else if (m < 0.66) { f = r(); e = r() < 0.5 ? 0.02 : 0.98; }         // жилки: идут вдоль лучей к каждой вершине края
    else f = Math.sqrt(r());
    const ex = P[i][0] + (P[i + 1][0] - P[i][0]) * e, ey = P[i][1] + (P[i + 1][1] - P[i][1]) * e;
    // жилки начинаются от конца срединной ячейки, а не от корня
    const sx = f > 0.45 ? cell[0] + (root[0] - cell[0]) * 0.35 : root[0], sy = f > 0.45 ? cell[1] + (root[1] - cell[1]) * 0.35 : root[1], g = m >= 0.42 && m < 0.66 && f > 0.45 ? (f - 0.45) / 0.55 : null;
    let x = g == null ? root[0] + (ex - root[0]) * f : sx + (ex - sx) * g, y = g == null ? root[1] + (ey - root[1]) * f : sy + (ey - sy) * g;
    if (r() < 0.5) x = -x;
    o[0] = x; o[1] = y - 0.04; o[2] = wz(x, y) + gs(r) * 0.006; o[3] = Math.hypot(x, y - 0.05) + wi * 0.02;
    return m < 0.2 ? 1 : m < 0.42 ? 2 : m < 0.66 ? 2 : f > 0.8 ? 1 : 0;
  }
  function butterflyLines(emit) {
    const Fl = FLY();
    for (let wi = 0; wi < 2; wi++) {
      const P = Fl.w[wi].P, c = Fl.cell[wi], n = P.length;
      for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; for (const s of [1, -1]) emit(s * a[0], a[1] - 0.04, wz(a[0], a[1]), s * b[0], b[1] - 0.04, wz(b[0], b[1]), 1); }
      const sx = c[0] + (P[0][0] - c[0]) * 0.35, sy = c[1] + (P[0][1] - c[1]) * 0.35;
      for (let i = 6; i < n - 4; i += 5) for (const s of [1, -1]) emit(s * sx, sy - 0.04, wz(sx, sy), s * P[i][0], P[i][1] - 0.04, wz(P[i][0], P[i][1]), 0.5);
      for (const s of [1, -1]) { emit(s * P[0][0], P[0][1] - 0.04, 0, s * sx, sy - 0.04, wz(sx, sy), 0.6); emit(s * P[0][0], P[0][1] - 0.04, 0, s * c[0], c[1] - 0.04, wz(c[0], c[1]), 0.6); emit(s * sx, sy - 0.04, wz(sx, sy), s * c[0], c[1] - 0.04, wz(c[0], c[1]), 0.6); }
    }
  }

  /* ---------- медуза: купол с радиальными каналами, кольцевой канал, четыре гонады, ротовые лопасти с оборками, щупальца разной длины ---------- */
  const NT = 28, tentAt = (k, t, o) => { const a = k / NT * TAU, R = 0.484 * (1 - 0.3 * t), L = 1.1 + 0.42 * Math.sin(k * 2.3); o[0] = R * Math.cos(a) + 0.045 * Math.sin(t * 9 + k); o[1] = 0.535 - t * L; o[2] = R * Math.sin(a) + 0.045 * Math.cos(t * 8 + k * 2); };
  function jelly(r, o) {
    const k = r();
    if (k < 0.38) {
      const inner = k > 0.31;
      for (;;) {
        const a = r() * TAU, cf = 1 - r() * 0.75, sf = Math.sqrt(1 - cf * cf), R = inner ? 0.37 : 0.5;
        if (!inner && r() > 0.22 + 0.78 * Math.pow(Math.abs(Math.cos(a * 8)), 6) && r() > 0.3) continue;
        o[0] = R * sf * Math.cos(a); o[1] = 0.42 + 0.46 * cf * (inner ? 0.8 : 1); o[2] = R * sf * Math.sin(a);
        return inner ? 1 : 0;
      }
    }
    if (k < 0.45) { const a = r() * TAU; o[0] = 0.484 * Math.cos(a); o[1] = 0.535 + 0.022 * Math.sin(a * NT) + gs(r) * 0.005; o[2] = 0.484 * Math.sin(a); return 2; }
    if (k < 0.53) { const q = (r() * 4) | 0, a = q * TAU / 4 + 0.39 + (r() - 0.5) * 0.9, R = 0.17 + 0.05 * Math.cos((a - q * TAU / 4 - 0.39) * 3.4) + gs(r) * 0.008; o[0] = R * Math.cos(a); o[1] = 0.74 + gs(r) * 0.012; o[2] = R * Math.sin(a); return 2; }       // гонады
    if (k < 0.74) {
      const q = (r() * 4) | 0, t = r(), a = q * TAU / 4 + t * 2.4, R = 0.09 + 0.05 * Math.sin(t * 9), w = (r() * 2 - 1) * 0.05 * (1 + 2 * t), ru = 0.02 * Math.sin(w * 90 + t * 30) * (1 + 2 * t);
      o[0] = R * Math.cos(a) + Math.cos(a + 1.57) * w + ru; o[1] = 0.52 - t * 1.0; o[2] = R * Math.sin(a) + Math.sin(a + 1.57) * w + ru;
      return Math.abs(w) > 0.045 * (1 + 2 * t) ? 2 : 0;
    }
    tentAt((r() * NT) | 0, Math.pow(r(), 0.85), o); o[0] += gs(r) * 0.005; o[2] += gs(r) * 0.005;
    return r() < 0.22 ? 2 : 0;
  }
  function jellyLines(emit) {
    const a = [0, 0, 0], b = [0, 0, 0];
    for (let k = 0; k < NT; k++) for (let i = 0; i < 26; i++) { tentAt(k, i / 26, a); tentAt(k, (i + 1) / 26, b); emit(a[0], a[1], a[2], b[0], b[1], b[2], 0.7 * (1 - i / 30)); }
    for (let k = 0; k < 16; k++) for (let i = 0; i < 10; i++) { const an = k / 16 * TAU, f = (c) => { const cf = 1 - c * 0.75, sf = Math.sqrt(1 - cf * cf); return [0.5 * sf * Math.cos(an), 0.42 + 0.46 * cf, 0.5 * sf * Math.sin(an)]; }, p = f(i / 10), q = f((i + 1) / 10); emit(p[0], p[1], p[2], q[0], q[1], q[2], 0.5); }
  }

  /* ---------- паук: брюшко с рисунком и паутинными бородавками, головогрудь, восемь глаз, хелицеры, педипальпы, ноги из пяти члеников с волосками ---------- */
  const SPIDER = lazy(() => {
    const Lg = [], up = 0.1, Pp = [];
    for (const s of [-1, 1]) {
      [34, 66, 102, 140].forEach((deg, i) => {
        const be = deg * PI / 180, h = [s * Math.sin(be), 0, Math.cos(be)], k = i === 0 || i === 3 ? 1.1 : 0.92, p0 = [s * 0.13 * Math.sin(be), 0.03 + up, 0.1 + 0.15 * Math.cos(be)];
        const st = (p, l, dy) => [p[0] + h[0] * l * k, p[1] + dy, p[2] + h[2] * l * k];
        const p1 = st(p0, 0.06, 0.03), p2 = st(p1, 0.2, 0.28), p3 = st(p2, 0.1, 0.05), p4 = st(p3, 0.26, -0.3), p5 = st(p4, 0.2, -0.34), p6 = st(p5, 0.05, -0.06);
        Lg.push([p0, p1, p2, p3, p4, p5, p6]);
      });
      Pp.push([[s * 0.06, 0.02 + up, 0.27], [s * 0.1, 0.07 + up, 0.37], [s * 0.09, -0.02 + up, 0.44], [s * 0.08, -0.08 + up, 0.45]]);
    }
    return { Lg, Pp, up };
  });
  function spider(r, o) {
    const Sp = SPIDER(), k = r(), up = Sp.up;
    if (k < 0.24) {
      ell(r, [0, 0.1 + up, -0.36], [0.27, 0.23, 0.34], o);
      const z = o[2] + 0.36, top = o[1] > 0.2 + up, mark = top && (Math.abs(o[0]) < 0.03 + 0.05 * Math.abs(Math.sin(z * 14)) || (Math.abs(z + 0.02) < 0.03 && Math.abs(o[0]) < 0.14));
      o[3] = 0;
      return mark ? 2 : r() < 0.45 + 0.55 * Math.cos(z * 30) ? 0 : 1;
    }
    if (k < 0.27) { const s = r() < 0.5 ? -1 : 1; tube(r, [s * 0.03, 0.02 + up, -0.68], [s * 0.035, -0.02 + up, -0.74], 0.02, 0.008, o); o[3] = 0; return 2; }
    if (k < 0.37) { ell(r, [0, 0.04 + up, 0.1], [0.17, 0.12, 0.2], o); if (Math.abs(o[0]) < 0.012 && o[1] > 0.1 + up) o[1] -= 0.01; o[3] = 1; return 0; }
    if (k < 0.41) { const i = (r() * 8) | 0, row = i < 4 ? 0 : 1, j = i % 4, e = [(j - 1.5) * (row ? 0.05 : 0.036), 0.1 + up + row * 0.035, 0.285 - row * 0.03]; blobAt(r, e, row ? 0.012 : 0.016, o); o[3] = 1; return 2; }
    if (k < 0.45) { const s = r() < 0.5 ? -1 : 1, t = r(); if (t < 0.6) tube(r, [s * 0.04, 0.02 + up, 0.29], [s * 0.045, -0.06 + up, 0.33], 0.03, 0.022, o); else tube(r, [s * 0.045, -0.06 + up, 0.33], [s * 0.02, -0.13 + up, 0.31], 0.012, 0.003, o); o[3] = 1; return t < 0.6 ? 0 : 2; }
    if (k < 0.5) { const P = Sp.Pp[(r() * 2) | 0]; pipe(r, P, 0.022, 0.012, o); o[3] = 1.5; return 0; }
    const li = (r() * 8) | 0, P = Sp.Lg[li], sg = (r() * 6) | 0, m = r(), R = [0.036, 0.034, 0.03, 0.026, 0.02, 0.013, 0.006];
    o[3] = 2 + li / 8;
    if (m < 0.1) { blobAt(r, P[1 + ((r() * 5) | 0)], 0.03, o); return 2; }
    tube(r, P[sg], P[sg + 1], m < 0.34 ? R[sg] + 0.012 + 0.03 * r() : R[sg], m < 0.34 ? R[sg + 1] + 0.012 + 0.03 * r() : R[sg + 1], o);       // волоски вокруг ног
    return m < 0.34 ? 1 : 0;
  }
  function spiderLines(emit) { const Sp = SPIDER(); for (const P of Sp.Lg.concat(Sp.Pp)) polyLines(emit, P, 0.85); }

  /* ---------- узел ---------- */
  const knotAt = (t, o) => { const c = 2 + Math.cos(3 * t); o[0] = c * Math.cos(2 * t) / 3.3; o[1] = c * Math.sin(2 * t) / 3.3; o[2] = Math.sin(3 * t) * 1.25 / 3.3; };
  function knot(r, o) {
    const t = r() * TAU, a = [0, 0, 0], b = [0, 0, 0];
    knotAt(t, a); knotAt(t + 0.01, b);
    if (r() < 0.2) { o[0] = a[0] + gs(r) * 0.006; o[1] = a[1] + gs(r) * 0.006; o[2] = a[2] + gs(r) * 0.006; o[3] = t; return 2; }
    tube(r, a, b, 0.09, 0.09, o, 0); o[3] = t;
    return r() < 0.3 + 0.7 * Math.abs(Math.sin(t * 24)) ? 0 : 1;
  }
  function knotLines(emit) { const a = [0, 0, 0], b = [0, 0, 0]; for (let i = 0; i < 360; i++) { knotAt(i / 360 * TAU, a); knotAt((i + 1) / 360 * TAU, b); emit(a[0], a[1], a[2], b[0], b[1], b[2], 0.8); } }

  /* ---------- планета: полосы облаков, кольца C, B, A со щелями Кассини и Энке, тонкое кольцо F, спутники ---------- */
  const tilt = (o) => { const x = o[0], y = o[1], z = o[2], c = Math.cos(0.42), s = Math.sin(0.42), y1 = y * c - x * s, x1 = x * c + y * s, c2 = Math.cos(0.3), s2 = Math.sin(0.3); o[0] = x1; o[1] = y1 * c2 - z * s2; o[2] = z * c2 + y1 * s2; };
  function saturn(r, o) {
    const k = r();
    if (k < 0.4) { for (;;) { dir(r, o); if (r() < 0.18 + 0.82 * (0.5 + 0.5 * Math.sin(o[1] * 19 + 0.6 * Math.sin(o[1] * 7)))) break; } o[3] = 0.2 + 0.2 * o[1]; o[0] *= 0.4; o[1] *= 0.365; o[2] *= 0.4; tilt(o); return 0; }
    if (k < 0.43) { const m = (r() * 3) | 0, c = [[0.78, 0.02, 0.5], [-0.9, -0.03, 0.2], [0.3, 0.05, -0.95]][m]; blobAt(r, c, 0.02, o); o[3] = 1.2; tilt(o); return 2; }
    let rr;
    for (;;) { rr = 0.5 + 0.5 * r(); if (rr > 0.742 && rr < 0.782) continue; if (rr > 0.878 && rr < 0.888) continue; if (rr > 0.925 && rr < 0.965) continue; if (rr < 0.58 && r() < 0.7) continue; if (rr > 0.975 && r() < 0.6) continue; break; }
    const a = r() * TAU; o[0] = rr * Math.cos(a); o[1] = gs(r) * 0.003; o[2] = rr * Math.sin(a); o[3] = rr; tilt(o);
    return rr < 0.58 ? 1 : rr < 0.742 ? 0 : rr > 0.965 ? 2 : 0;
  }
  function saturnLines(emit) { const a = [0, 0, 0], b = [0, 0, 0]; for (const rr of [0.5, 0.58, 0.742, 0.782, 0.925, 0.97]) for (let i = 0; i < 140; i++) { const f = i / 140 * TAU, g = (i + 1) / 140 * TAU; a[0] = rr * Math.cos(f); a[1] = 0; a[2] = rr * Math.sin(f); b[0] = rr * Math.cos(g); b[1] = 0; b[2] = rr * Math.sin(g); tilt(a); tilt(b); emit(a[0], a[1], a[2], b[0], b[1], b[2], 0.4); } }

  /* ---------- своя форма: слово или картинка ---------- */
  function fromMask(id, cv, keyX, lineH) {
    const w = cv.width, h = cv.height, d = cv.getContext("2d").getImageData(0, 0, w, h).data;
    const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 110;
    const fill = [], edge = [];
    let x0 = w, x1 = 0, y0 = h, y1 = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!on(x, y)) continue;
      fill.push(y * w + x);
      if (!on(x - 1, y) || !on(x + 1, y) || !on(x, y - 1) || !on(x, y + 1)) edge.push(y * w + x);
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (fill.length < 12) return null;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, sc = 1.9 / Math.max(x1 - x0 + 1, (y1 - y0 + 1) * 1.15);
    return {
      id, cat: "custom", scale: 96, fit: 1.0, pose: { yaw: 0, pitch: 0.02 }, key: "custom", build: keyX ? 3 : 2, anim: {},
      sample(r, o) {
        const e = r() < 0.4, p = e ? edge[(r() * edge.length) | 0] : fill[(r() * fill.length) | 0], px = p % w, py = (p / w) | 0;
        o[0] = (px + r() - 0.5 - cx) * sc; o[1] = -(py + r() - 0.5 - cy) * sc; o[2] = gs(r) * (e ? 0.012 : 0.04);
        o[3] = keyX ? Math.round((py - y0) / (lineH || h)) * 10 + o[0] : -o[1];
        return e ? 2 : 0;
      },
    };
  }
  function textShape(doc, text) {
    text = String(text || "").trim().slice(0, 60);
    if (!text) return null;
    const cv = doc.createElement("canvas"); cv.width = 720; cv.height = 360;
    const g = cv.getContext("2d"), words = text.split(/\s+/);
    const nl = text.length > 22 ? 3 : text.length > 9 && words.length > 1 ? 2 : 1, lines = [];
    const per = Math.ceil(text.length / nl);
    let cur = "";
    for (const wd of words) { if (cur && (cur + " " + wd).length > per && lines.length < nl - 1) { lines.push(cur); cur = wd; } else cur = cur ? cur + " " + wd : wd; }
    lines.push(cur);
    let fs = Math.min(200, 330 / lines.length);
    const font = () => (g.font = "800 " + fs + 'px -apple-system, "Segoe UI", system-ui, sans-serif');
    font();
    while (fs > 24 && Math.max(...lines.map((l) => g.measureText(l).width)) > 690) { fs -= 6; font(); }
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
    lines.forEach((l, i) => g.fillText(l, 360, 180 + (i - (lines.length - 1) / 2) * fs * 1.08));
    return fromMask("word", cv, true, fs * 1.08);
  }
  function maskFromImage(doc, img) {
    const m = 220 / Math.max(img.width, img.height), cv = doc.createElement("canvas");
    cv.width = Math.max(8, Math.round(img.width * m)); cv.height = Math.max(8, Math.round(img.height * m));
    const g = cv.getContext("2d"); g.drawImage(img, 0, 0, cv.width, cv.height);
    const im = g.getImageData(0, 0, cv.width, cv.height), d = im.data, n = cv.width * cv.height;
    let clear = 0;
    for (let i = 0; i < n; i++) if (d[i * 4 + 3] < 200) clear++;
    const c = [0, 0, 0];
    for (const i of [0, cv.width - 1, n - cv.width, n - 1]) for (let k = 0; k < 3; k++) c[k] += d[i * 4 + k] / 4;
    for (let i = 0; i < n; i++) {
      const fg = clear > n * 0.04 ? d[i * 4 + 3] > 128 : Math.abs(d[i * 4] - c[0]) + Math.abs(d[i * 4 + 1] - c[1]) + Math.abs(d[i * 4 + 2] - c[2]) > 90;
      d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255; d[i * 4 + 3] = fg ? 255 : 0;
    }
    g.putImageData(im, 0, 0);
    return cv;
  }
  function loadImage(doc, src) { return new Promise((res, rej) => { const im = doc.createElement("img"); im.onload = () => res(im); im.onerror = rej; im.src = src; }); }

  /* ---------- каталог ---------- */
  const blob = (C) => (r, o) => { const c = C[(r() * C.length) | 0]; o[0] = c[0] + gs(r) * c[3]; o[1] = c[1] + gs(r) * c[3]; o[2] = c[2] + gs(r) * c[3]; return 0; };
  const P1 = [[-0.4, 0.3, 0, 0.2], [0.35, 0.35, 0.1, 0.17], [0.1, -0.2, 0, 0.24], [-0.45, -0.4, 0, 0.14], [0.55, -0.35, 0, 0.13]];
  const SHAPES = [
    { id: "organism", cat: "data", name: () => L("Организм", "Organism"), prev: blob(P1) },
    { id: "spheres", cat: "data", name: () => L("Сферы", "Spheres"), prev: (r, o) => { const c = P1[(r() * 5) | 0]; dir(r, o); o[0] = c[0] + o[0] * c[3] * 1.2; o[1] = c[1] + o[1] * c[3] * 1.2; o[2] = o[2] * c[3]; return 0; } },
    { id: "galaxy", cat: "data", name: () => L("Галактика", "Galaxy"), prev: (r, o) => { const t = r(), a = ((r() * 3) | 0) * TAU / 3 + 2.4 * Math.log(1 + t * 6), R = 0.1 + 0.85 * Math.sqrt(t); o[0] = Math.cos(a) * R + gs(r) * 0.05; o[1] = (Math.sin(a) * R + gs(r) * 0.05) * 0.55; o[2] = 0; return 0; } },
    { id: "brain", cat: "anatomy", name: () => L("Мозг", "Brain"), prev: (r, o) => { F3D.brainPoint(r, o); const x = o[0]; o[0] = o[2] * 0.85; o[2] = x; o[1] = o[1] * 0.85 + 0.1; return 0; } },
    { id: "anatomy", cat: "anatomy", name: () => L("Нервы", "Nerves"), prev: (r, o) => { if (r() < 0.5) { F3D.brainPoint(r, o); o[0] *= 0.36; o[1] = o[1] * 0.36 + 0.6; o[2] *= 0.36; } else { const t = r(), s = r() < 0.5 ? -1 : 1, u = r() < 0.4 ? 0 : r(); o[0] = s * u * 0.34 * Math.sin(PI * Math.min(1, t * 1.6)); o[1] = 0.4 - t * 1.35 - u * 0.12; o[2] = 0; } return 0; } },
    { id: "body", cat: "anatomy", name: () => L("Человек", "Human"), sample: body, lines: bodyLines, key: "y", build: 1, scale: 100, fit: 1.06, pose: { yaw: 0.3, pitch: 0.03 }, anim: {}, dust: 1.6 },
    { id: "heart", cat: "anatomy", name: () => L("Сердце", "Heart"), sample: heartFix(heart), lines: (emit) => heartLines((a, b, c, d, e, f, al) => emit(a * 0.92, (b - 0.14) * 0.92, c * 0.92, d * 0.92, (e - 0.14) * 0.92, f * 0.92, al)), key: "custom", build: 1, scale: 96, fit: 0.98, pose: { yaw: 0.15, pitch: 0.05 }, anim: { beat: 0.045 }, dust: 1.4 },
    { id: "eye", cat: "anatomy", name: () => L("Глаз", "Eye"), sample: eye, lines: eyeLines, key: "custom", build: 2, scale: 96, fit: 0.92, pose: { yaw: 0.16, pitch: 0.04 }, anim: {}, dust: 1.4 },
    { id: "neuron", cat: "anatomy", name: () => L("Нейрон", "Neuron"), sample: neuron, lines: neuronLines, key: "x", build: 3, scale: 100, fit: 0.9, pose: { yaw: 0.15, pitch: 0.08 }, anim: {}, dust: 1.2 },
    { id: "dna", cat: "anatomy", name: () => L("ДНК", "DNA"), sample: dna, lines: dnaLines, key: "custom", build: 1, scale: 98, fit: 1.02, pose: { yaw: 0.3, pitch: 0.1 }, anim: {}, dust: 1.2 },
    { id: "flower", cat: "nature", name: () => L("Цветок", "Flower"), sample: flower, lines: flowerLines, key: "custom", build: 2, scale: 98, fit: 1.0, pose: { yaw: 0.22, pitch: 0.1 }, anim: {}, dust: 1.3 },
    { id: "tree", cat: "nature", name: () => L("Дерево", "Tree"), sample: tree, lines: treeLines, key: "custom", build: 1, scale: 100, fit: 1.05, pose: { yaw: 0.4, pitch: 0.08 }, anim: {}, dust: 1.5 },
    { id: "butterfly", cat: "nature", name: () => L("Бабочка", "Butterfly"), sample: butterfly, lines: butterflyLines, key: "custom", build: 2, scale: 100, fit: 0.98, pose: { yaw: 0.22, pitch: 0.14 }, anim: { flap: 0.5 }, dust: 1.4 },
    { id: "jellyfish", cat: "nature", name: () => L("Медуза", "Jellyfish"), sample: jelly, lines: jellyLines, key: "y", build: 1, scale: 100, fit: 1.05, pose: { yaw: 0.3, pitch: 0.06 }, anim: { sway: 1 }, dust: 1.3 },
    { id: "spider", cat: "nature", name: () => L("Паук", "Spider"), sample: spider, lines: spiderLines, key: "custom", build: 2, scale: 98, fit: 1.02, pose: { yaw: 0.6, pitch: 0.42 }, anim: {}, dust: 1.3 },
    { id: "knot", cat: "abstract", name: () => L("Узел", "Knot"), sample: knot, lines: knotLines, key: "custom", build: 0, scale: 100, fit: 0.95, pose: { yaw: 0.2, pitch: 0.5 }, anim: {} },
    { id: "saturn", cat: "abstract", name: () => L("Планета", "Planet"), sample: saturn, lines: saturnLines, key: "custom", build: 2, scale: 98, fit: 0.98, pose: { yaw: 0.2, pitch: 0.24 }, anim: {}, dust: 1.2 },
  ];
  const CATS = [["data", () => L("По связям", "By links")], ["anatomy", () => L("Анатомия", "Anatomy")], ["nature", () => L("Живое", "Living")], ["abstract", () => L("Абстракция", "Abstract")]];
  const custom = {};
  function get(id) { if (id === "word" || id === "image") return custom[id] || null; const s = SHAPES.find((x) => x.id === id); return s && s.sample ? s : null; }
  const known = (id) => id === "word" || id === "image" || SHAPES.some((x) => x.id === id);
  const keyOf = (sh, o) => (sh.key === "x" ? o[0] : sh.key === "custom" ? o[3] : -o[1]);

  function preview(cv, sh) {
    const g = cv.getContext("2d"), w = cv.width, h = cv.height, f = sh.sample || sh.prev, r = NG.rand("prev:" + sh.id), o = [0, 0, 0, 0];
    g.clearRect(0, 0, w, h);
    if (!f) return;
    const yaw = (sh.pose ? sh.pose.yaw : 0.3), cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(0.2), sp = Math.sin(0.2);
    for (let i = 0; i < 1100; i++) {
      const part = f(r, o), x = o[0] * cy + o[2] * sy, z = o[2] * cy - o[0] * sy, y = o[1] * cp - z * sp;
      g.fillStyle = "rgba(255,255,255," + (part === 1 ? 0.22 : part === 2 ? 0.95 : 0.55) + ")";
      g.fillRect(w / 2 + x * w * 0.45, h / 2 - y * h * 0.45, 1.2, 1.2);
    }
  }
  return { SHAPES, CATS, get, known, keyOf, custom, textShape, maskFromImage, fromMask, loadImage, preview };
})();


/* ------------------------------------------------------------------ */
/* Паук Flora                                                          */
/* Ходит по графу, читает заметки и находит связи, которых ещё нет:     */
/* упоминания без ссылки, общие редкие теги, похожие названия.          */
/* Всё считается на этом компьютере. Заметки паук не меняет: он только  */
/* показывает находки, а ссылку ставит человек.                         */
/* ------------------------------------------------------------------ */
const FloraSpider = (function () {
  "use strict";
  const TAU = 6.283185307179586;
  const KINDS = {
    mention: { color: "#7fd6ff", name: () => L("Упоминания", "Mentions") },
    tags: { color: "#e59be0", name: () => L("Общие теги", "Shared tags") },
    title: { color: "#f2c56b", name: () => L("Похожие названия", "Similar titles") },
  };
  const words = (s) => String(s).toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];

  /* ---------- поиск недостающих связей ---------- */
  /**
   * app — приложение Obsidian. onProgress(done, total, stage). alive() — false, если поиск отменили.
   * Возвращает [{ kind, a, b, why, snippet, score }]: a — заметка, в которой стоит поставить ссылку на b.
   */
  async function scan(app, onProgress, alive) {
    const files = app.vault.getMarkdownFiles(), N = files.length, rl = app.metadataCache.resolvedLinks || {};
    const linked = (a, b) => !!((rl[a] && rl[a][b]) || (rl[b] && rl[b][a]));
    const found = [], seen = new Set();
    const add = (kind, a, b, why, score, snippet) => {
      const k = a < b ? a + "\u0000" + b : b + "\u0000" + a;
      if (a === b || seen.has(k) || linked(a, b)) return;
      seen.add(k); found.push({ kind, a, b, why, score, snippet: snippet || "" });
    };
    // названия и псевдонимы заметок, по которым ищем упоминания
    const titles = new Map(), tagFiles = new Map(), tokFiles = new Map(), tokOf = new Map();
    let maxW = 1;
    for (const f of files) {
      const cache = app.metadataCache.getFileCache(f) || {}, names = [f.basename];
      const al = cache.frontmatter && (cache.frontmatter.aliases || cache.frontmatter.alias);
      if (Array.isArray(al)) names.push(...al); else if (typeof al === "string") names.push(al);
      for (const nm of names) {
        const w = words(nm), key = w.join(" ");
        if (key.length < 4 || w.length > 6 || /^[\d ]+$/.test(key)) continue;       // слишком короткое или просто дата
        if (!titles.has(key)) titles.set(key, { path: f.path, name: String(nm) });
        if (w.length > maxW) maxW = w.length;
      }
      const tags = typeof obsidian.getAllTags === "function" ? obsidian.getAllTags(cache) || [] : [];
      for (const t of new Set(tags)) { const l = tagFiles.get(t); if (l) l.push(f.path); else tagFiles.set(t, [f.path]); }
      const tk = new Set(words(f.basename).filter((x) => x.length >= 3 && !/^\d+$/.test(x)));
      tokOf.set(f.path, tk);
      for (const t of tk) { const l = tokFiles.get(t); if (l) l.push(f.path); else tokFiles.set(t, [f.path]); }
    }
    // 1. упоминания без ссылки: читаем текст и ищем в нём названия других заметок
    const hits = new Map();
    for (let i = 0; i < N; i++) {
      if (alive && !alive()) return null;
      const f = files[i];
      let text;
      try { text = await app.vault.cachedRead(f); } catch { continue; }
      text = text.slice(0, 200000)
        .replace(/^---\n[\s\S]*?\n---\n?/, " ").replace(/```[\s\S]*?```/g, " ").replace(/`[^`\n]*`/g, " ")
        .replace(/!?\[\[[^\]]*\]\]/g, " ").replace(/!?\[[^\]]*\]\([^)]*\)/g, " ").replace(/https?:\/\/\S+/g, " ");
      const ms = [...text.matchAll(/[\p{L}\p{N}]+/gu)], lw = ms.map((m) => m[0].toLowerCase());
      for (let p = 0; p < lw.length; p++) {
        let key = "";
        for (let n = 0; n < maxW && p + n < lw.length; n++) {
          key = n ? key + " " + lw[p + n] : lw[p];
          const t = titles.get(key);
          if (!t || t.path === f.path) continue;
          const st = ms[p].index, en = ms[p + n].index + ms[p + n][0].length;
          const sn = (st > 40 ? "…" : "") + text.slice(Math.max(0, st - 40), Math.min(text.length, en + 40)).replace(/\s+/g, " ").trim() + (en + 40 < text.length ? "…" : "");
          add("mention", f.path, t.path, L("В тексте есть «", "The text says “") + t.name + L("», а ссылки нет", "” but there is no link"), 3 + n * 0.3, sn);
          hits.set(t.path, (hits.get(t.path) || 0) + 1);
        }
      }
      if (i % 12 === 0) { onProgress && onProgress(i + 1, N, 0); await new Promise((r) => window.setTimeout(r, 0)); }
    }
    onProgress && onProgress(N, N, 1);
    // слишком общее слово (упомянуто в трети хранилища) связью не считаем
    const generic = new Set([...hits].filter(([, c]) => N > 12 && c > N * 0.3).map(([p]) => p));
    let out = found.filter((x) => !generic.has(x.b));
    found.length = 0;
    // 2. общие редкие теги
    const pair = new Map();
    for (const [tag, list] of tagFiles) {
      if (list.length < 2 || list.length > 15) continue;
      const w = 1 / Math.log2(1 + list.length);
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const k = list[i] < list[j] ? list[i] + "\u0000" + list[j] : list[j] + "\u0000" + list[i], e = pair.get(k);
        if (e) { e.s += w; e.t.push(tag); } else pair.set(k, { s: w, t: [tag] });
      }
    }
    for (const [k, e] of [...pair].filter(([, e]) => e.s >= 0.6).sort((p, q) => q[1].s - p[1].s).slice(0, 80)) {
      const [a, b] = k.split("\u0000");
      add("tags", a, b, L("Общие теги: ", "Shared tags: ") + e.t.slice(0, 4).join(" "), 1 + e.s);
    }
    // 3. похожие названия
    const tp = new Map();
    for (const [, list] of tokFiles) {
      if (list.length < 2 || list.length > 20) continue;
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const k = list[i] < list[j] ? list[i] + "\u0000" + list[j] : list[j] + "\u0000" + list[i]; tp.set(k, (tp.get(k) || 0) + 1); }
    }
    const sim = [];
    for (const [k, c] of tp) {
      if (c < 2) continue;
      const [a, b] = k.split("\u0000"), ja = c / (tokOf.get(a).size + tokOf.get(b).size - c);
      if (ja >= 0.5) sim.push([a, b, ja]);
    }
    for (const [a, b, ja] of sim.sort((p, q) => q[2] - p[2]).slice(0, 60)) add("title", a, b, L("Похожие названия", "Similar titles"), ja);
    out = out.concat(found).sort((p, q) => q.score - p.score).slice(0, 300);
    onProgress && onProgress(N, N, 2);
    return out;
  }

  /* ---------- паук: тело из нейронов и восемь шагающих лап ---------- */
  const REST = [[38, 64], [72, 58], [106, 58], [142, 68]];         // угол от направления хода и вылет лапы
  const LEGC = ["#7fd6ff", "#a6f5bb", "#ffdf8a", "#ffb0a3", "#ebbcff", "#7ab8ff", "#f2c56b", "#e59be0"];
  class Walker {
    constructor() {
      this.x = 0; this.y = 0; this.h = -Math.PI / 2; this.vx = 0; this.vy = 0; this.s = 1; this.t = 0;
      this.legs = [];
      for (let i = 0; i < 8; i++) this.legs.push({ side: i % 2 ? -1 : 1, k: i >> 1, x: 0, y: 0, fx: 0, fy: 0, tx: 0, ty: 0, st: 1, placed: false });
    }
    rest(l, out) {
      const [deg, R] = REST[l.k], a = this.h + l.side * deg * Math.PI / 180, lead = 0.11;
      out[0] = this.x + Math.cos(a) * R * this.s + this.vx * lead; out[1] = this.y + Math.sin(a) * R * this.s + this.vy * lead;
    }
    place(x, y) { this.x = x; this.y = y; const o = [0, 0]; for (const l of this.legs) { this.rest(l, o); l.x = o[0]; l.y = o[1]; l.st = 1; } }
    // цель — точка на экране; паук идёт к ней, лапы переставляются по две пары накрест
    step(dt, tx, ty) {
      this.t += dt;
      const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy), sp = Math.min(520 * this.s, d * 3.4 + 8);
      const k = 1 - Math.exp(-dt * 7), wx = d > 1.5 ? dx / d * sp : 0, wy = d > 1.5 ? dy / d * sp : 0;
      this.vx += (wx - this.vx) * k; this.vy += (wy - this.vy) * k;
      this.x += this.vx * dt; this.y += this.vy * dt;
      const v = Math.hypot(this.vx, this.vy);
      if (v > 12) { let da = Math.atan2(this.vy, this.vx) - this.h; da = Math.atan2(Math.sin(da), Math.cos(da)); this.h += da * (1 - Math.exp(-dt * 6)); }
      // лапы ходят двумя четвёрками накрест: пока одна четвёрка в воздухе, другая стоит
      const o = [0, 0], need = [0, 0];
      let moving = false;
      for (const l of this.legs) {
        l.g = (l.k + (l.side > 0 ? 0 : 1)) % 2;
        if (l.st < 1) {
          moving = true;
          l.st = Math.min(1, l.st + dt / 0.13);
          const e = l.st * l.st * (3 - 2 * l.st);
          this.rest(l, o); l.tx += (o[0] - l.tx) * 0.5; l.ty += (o[1] - l.ty) * 0.5;       // цель шага догоняет тело
          l.x = l.fx + (l.tx - l.fx) * e; l.y = l.fy + (l.ty - l.fy) * e;
        } else { this.rest(l, o); l.dv = Math.hypot(o[0] - l.x, o[1] - l.y); if (l.dv > need[l.g]) need[l.g] = l.dv; }
      }
      if (!moving) {
        const g = need[0] >= need[1] ? 0 : 1;
        if (need[g] > 20 * this.s) for (const l of this.legs) if (l.g === g && l.dv > 8 * this.s) { this.rest(l, o); l.fx = l.x; l.fy = l.y; l.tx = o[0]; l.ty = o[1]; l.st = 0; }
      }
      for (const l of this.legs) if (Math.hypot(l.x - this.x, l.y - this.y) > 130 * this.s) { this.rest(l, o); l.x = o[0]; l.y = o[1]; l.st = 1; }       // отставшая лапа сразу встаёт на место
      return d;
    }
    // свечение — заранее нарисованные пятна: размытые тени на большом холсте стоят слишком дорого
    glow(doc, col) {
      const k = this.sp || (this.sp = new Map());
      let c = k.get(col);
      if (!c) {
        c = doc.createElement("canvas"); c.width = c.height = 48;
        const x = c.getContext("2d"), gr = x.createRadialGradient(24, 24, 0, 24, 24, 24);
        gr.addColorStop(0, "#fff"); gr.addColorStop(0.18, col); gr.addColorStop(0.5, col + "55"); gr.addColorStop(1, col + "00");
        x.fillStyle = gr; x.fillRect(0, 0, 48, 48);
        k.set(col, c);
      }
      return c;
    }
    // тело рисуется один раз в отдельный холст и потом только поворачивается
    body(doc) {
      const q = Math.round(this.s * 20) / 20;
      if (this.bd && this.bq === q) return this.bd;
      const c = doc.createElement("canvas"), W = 132, H = 84, k = 2 * q;
      c.width = Math.ceil(W * k); c.height = Math.ceil(H * k);
      const x = c.getContext("2d");
      x.scale(k, k); x.translate(82, H / 2);
      const sh = x.createRadialGradient(-14, 0, 6, -14, 0, 64);
      sh.addColorStop(0, "rgba(2,4,10,0.75)"); sh.addColorStop(0.6, "rgba(2,4,10,0.4)"); sh.addColorStop(1, "rgba(2,4,10,0)");
      x.fillStyle = sh; x.fillRect(-82, -H / 2, W, H);
      const glass = (lx, rx, ry, tint) => {
        x.save(); x.translate(lx, 0); x.scale(rx, ry);
        const gr = x.createRadialGradient(-0.25, -0.3, 0.05, 0, 0, 1);
        gr.addColorStop(0, "rgba(255,255,255,0.55)"); gr.addColorStop(0.45, tint); gr.addColorStop(1, "rgba(20,30,60,0.6)");
        x.fillStyle = gr; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill(); x.restore();
        x.strokeStyle = "rgba(255,255,255,0.6)"; x.lineWidth = 1.1; x.beginPath(); x.ellipse(lx, 0, rx, ry, 0, 0, TAU); x.stroke();
      };
      glass(-27, 22, 18, "rgba(138,90,255,0.45)"); glass(4, 13, 11, "rgba(80,150,255,0.48)");
      for (let i = 0; i < 16; i++) { const a = i * 2.4, rr = 0.25 + 0.6 * ((i * 0.618) % 1); x.drawImage(this.glow(doc, LEGC[i % 8]), -27 + Math.cos(a) * 20 * rr - 4, Math.sin(a) * 16 * rr - 4, 8, 8); }
      for (let i = 0; i < 5; i++) { const a = i * TAU / 5; x.fillStyle = ["#7fd6ff", "#ffdf8a", "#ebbcff", "#ffb0a3", "#a6f5bb"][i]; x.beginPath(); x.ellipse(-27 + Math.cos(a) * 5.5, Math.sin(a) * 5.5, 4.2, 2.2, a, 0, TAU); x.fill(); }
      for (const e of [-3.5, 3.5]) x.drawImage(this.glow(doc, "#ffffff"), 13 - 5, e - 5, 10, 10);
      this.bd = c; this.bq = q;
      return c;
    }
    draw(g, doc) {
      const s = this.s, c = Math.cos(this.h), sn = Math.sin(this.h), br = 1 + 0.03 * Math.sin(this.t * 2.2);
      const P = (lx, ly) => [this.x + (c * lx - sn * ly) * s, this.y + (sn * lx + c * ly) * s];
      const white = this.glow(doc, "#ffffff");
      g.lineCap = "round"; g.lineJoin = "round";
      // тело с тёмной подложкой: паук читается и поверх ярких нейронов
      const bd = this.body(doc), bw = 132 * s * br, bh = 84 * s * br;
      g.globalCompositeOperation = "source-over";
      g.save(); g.translate(this.x, this.y); g.rotate(this.h); g.drawImage(bd, -82 * s * br, -bh / 2, bw, bh); g.restore();
      g.globalCompositeOperation = "lighter";
      // лапы: бедро и голень с коленом, на суставах — нейроны
      for (let i = 0; i < 8; i++) {
        const l = this.legs[i], deg = REST[l.k][0], ha = l.side * deg * Math.PI / 180, hip = P(Math.cos(ha) * 11, Math.sin(ha) * 11);
        const dx = l.x - hip[0], dy = l.y - hip[1], d = Math.min(Math.hypot(dx, dy), 78 * s), Lh = 40 * s, lift = l.st < 1 ? Math.sin(Math.PI * l.st) : 0;
        const hgt = Math.sqrt(Math.max(4, Lh * Lh - d * d / 4)) * (0.75 + 0.5 * lift), mx = hip[0] + dx * 0.5, my = hip[1] + dy * 0.5;
        let px = -dy, py = dx; const pl = Math.hypot(px, py) || 1; px /= pl; py /= pl;
        if ((mx + px - this.x) ** 2 + (my + py - this.y) ** 2 < (mx - px - this.x) ** 2 + (my - py - this.y) ** 2) { px = -px; py = -py; }
        const kx = mx + px * hgt * 0.55, ky = my + py * hgt * 0.55;
        g.strokeStyle = LEGC[i];
        g.beginPath(); g.moveTo(hip[0], hip[1]); g.lineTo(kx, ky); g.lineTo(l.x, l.y);
        g.globalAlpha = 0.2; g.lineWidth = 7 * s; g.stroke();          // широкий слабый штрих вместо размытой тени
        g.globalAlpha = 0.95; g.lineWidth = 2.3 * s; g.stroke();
        g.globalAlpha = 1;
        const kr = 5 * s, fr = (4 + 3 * (1 - lift)) * s;
        g.drawImage(white, kx - kr, ky - kr, kr * 2, kr * 2); g.drawImage(white, l.x - fr, l.y - fr, fr * 2, fr * 2);
      }
      return P(15, 0);
    }
  }

  /* ---------- слой поверх графа: паук, луч чтения, нити найденных связей ---------- */
  class Web {
    /**
     * R — рендер графа (Нейрограф или скин обычного графа), host — элемент, в котором он живёт.
     * opts: { app, open(path, ev), icon(el, name), onClose() }
     * Для других графов (проекты с ИИ): scan(onProgress, alive), kinds, name(id), steps, note, onDone(found).
     */
    constructor(R, host, opts) {
      this.R = R; this.host = host; this.opts = opts;
      this.kinds = opts.kinds || KINDS;
      const doc = (this.doc = host.ownerDocument); this.win = doc.defaultView || window;
      this.cv = doc.createElement("canvas"); this.cv.className = "fsp-canvas"; host.appendChild(this.cv);
      this.g = this.cv.getContext("2d");
      this.w = new Walker();
      this.threads = []; this.queue = []; this.found = []; this.shown = 0; this.focus = null; this.target = null; this.dwell = 0; this.stage = 0; this.done = false;
      this._panel();
      this.alive = true; this.started = false; this.last = 0;
      this._tick = (now) => this._frame(now);
      this.raf = this.win.requestAnimationFrame(this._tick);
      this._run();
    }
    _el(tag, cls, parent, text) { const e = this.doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (parent) parent.appendChild(e); return e; }
    _panel() {
      const p = (this.panel = this._el("div", "fsp-panel ng-glass-dark", this.host));
      const head = this._el("div", "fsp-head", p);
      this._el("div", "fsp-title", head, L("Паук", "Spider"));
      this.pct = this._el("div", "fsp-pct", head, "0%");
      const x = this._el("button", "fsp-x", head); x.type = "button"; x.setAttribute("aria-label", L("Закрыть", "Close"));
      if (this.opts.icon) this.opts.icon(x, "x"); else x.textContent = "×";
      x.onclick = () => { this.destroy(); if (this.opts.onClose) this.opts.onClose(); };
      const bar = this._el("div", "fsp-bar", p); this.fill = this._el("div", "fsp-fill", bar);
      this.steps = (this.opts.steps || [L("Читаю заметки", "Reading notes"), L("Сверяю теги и названия", "Comparing tags and titles"), L("Плету связи", "Weaving links")]).map((t) => { const r = this._el("div", "fsp-step", p); this._el("span", "fsp-dot", r); r._t = this._el("span", "", r, t); r._t0 = t; return r; });
      this.sum = this._el("div", "fsp-sum", p);
      this.list = this._el("div", "fsp-list", p);
      this._el("div", "fsp-note", p, this.opts.note || L("Паук ничего не меняет в заметках. Нажмите на находку, чтобы открыть заметку и поставить ссылку самому.", "The spider never changes your notes. Click a finding to open the note and add the link yourself."));
      this._stage(0);
    }
    _stage(n) { this.stage = n; this.steps.forEach((r, i) => { r.classList.toggle("is-done", i < n); r.classList.toggle("is-on", i === n); }); }
    _name(path) { if (this.opts.name) return this.opts.name(path); const i = path.lastIndexOf("/"); return path.slice(i + 1).replace(/\.md$/i, ""); }
    _row(f) {
      const row = this._el("button", "fsp-row", this.list); row.type = "button";
      const dot = this._el("span", "fsp-kind", row); dot.style.setProperty("--fsp-c", this.kinds[f.kind].color);
      const tx = this._el("span", "fsp-tx", row);
      const top = this._el("span", "fsp-pair", tx); this._el("b", "", top, this._name(f.a)); this._el("i", "", top, " → "); this._el("b", "", top, this._name(f.b));
      this._el("span", "fsp-why", tx, f.snippet || f.why);
      row.title = f.why;
      row.onclick = (ev) => this.opts.open && this.opts.open(f.a, ev);
      row.onpointerenter = () => { this.focus = f; this.queue = [{ id: f.a, f, show: true }]; };
      row.onpointerleave = () => { if (this.focus === f) this.focus = null; };
    }
    _summary() {
      const n = this.found.length, c = {};
      for (const f of this.found) c[f.kind] = (c[f.kind] || 0) + 1;
      this.sum.textContent = n ? L("Нашёл ", "Found ") + floraNum(n) + " " + plural(n, ["возможную связь", "возможные связи", "возможных связей"], ["possible link", "possible links"]) + ": " +
        Object.keys(c).map((k) => this.kinds[k].name().toLowerCase() + " " + c[k]).join(", ") : (this.opts.empty || L("Недостающих связей не нашёл: всё, что упомянуто, уже связано.", "No missing links found: everything that is mentioned is already linked."));
    }
    async _run() {
      const t0 = this.win.performance.now();
      let res = null;
      try {
        const prog = (d, n, st) => { if (!this.alive) return; const p = n ? d / n : 1; this.readP = st ? 1 : p; this.steps[0]._t.textContent = this.steps[0]._t0 + "  " + floraNum(d) + " / " + floraNum(n); if (st >= 1 && this.stage < 1) this._stage(1); };
        res = this.opts.scan ? await this.opts.scan(prog, () => this.alive) : await scan(this.opts.app, prog, () => this.alive);
      } catch (e) { console.error("Flora spider:", e); res = []; }
      if (!this.alive || !res) return;
      // чтение быстрое, а пауку нужно время пройтись: не показываем итог раньше, чем он обойдёт несколько узлов
      const wait = Math.max(0, 2400 - (this.win.performance.now() - t0));
      this.win.setTimeout(() => {
        if (!this.alive) return;
        this.found = res; this._stage(2);
        const live = res.filter((f) => this.R.byId.get(f.a) && this.R.byId.get(f.b)).slice(0, 14);
        this.queue = live.map((f) => ({ id: f.a, f, show: true }));
        this.rest = res.filter((f) => live.indexOf(f) < 0);
        if (!this.queue.length) this._finish();
      }, wait);
    }
    _finish() {
      if (this.done) return;
      this.done = true;
      for (const f of this.rest || []) this._row(f);
      this._stage(3); this.pct.textContent = "100%"; this.fill.style.setProperty("--p", "1");
      this._summary();
      this.panel.classList.add("is-done");
      if (this.opts.onDone) try { this.opts.onDone(this.found); } catch (e) { console.error("Flora spider:", e); }
    }
    _xy(id, o) {
      const n = this.R.byId.get(id), R = this.R;
      if (!n) return false;
      o[0] = (n.x - R.cam.x) * R.cam.z + R.w / 2; o[1] = (n.y - R.cam.y) * R.cam.z + R.h / 2;
      return true;
    }
    _frame(now) {
      if (!this.alive) return;
      this.raf = this.win.requestAnimationFrame(this._tick);
      const R = this.R, g = this.g, dt = Math.min(0.05, (now - (this.last || now)) / 1000);
      this.last = now;
      if (!this.cv.isConnected || this.cv.offsetParent === null || !R.w) return;
      // в покое (поиск окончен, паук стоит, курсор не на находке) хватает нескольких кадров в секунду
      const idle = this.done && !this.focus && !this.target && Math.hypot(this.w.vx, this.w.vy) < 3;
      if (idle && now - (this.drawn || 0) < 110) return;
      this.drawn = now;
      const dpr = Math.min(this.win.devicePixelRatio || 1, 1.5), W = Math.round(R.w * dpr), H = Math.round(R.h * dpr);
      if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, R.w, R.h);
      this.w.s = Math.max(0.7, Math.min(1.35, Math.min(R.w, R.h) / 520));
      if (!this.started) { this.started = true; this.w.place(R.w * 0.5, R.h + 90); }
      const a = [0, 0], b = [0, 0];
      // куда идти: к заметке из очереди, а пока читает — по самым связанным узлам графа
      if (!this.target) {
        const q = this.queue.shift();
        if (q) { this.target = q; this.dwell = 0; }
        else if (!this.done && this.stage < 2 && R.nodes.length) {
          if (!this.tour) this.tour = R.nodes.filter((n) => n.kind !== "branch").sort((p, q2) => (q2.deg || 0) - (p.deg || 0)).slice(0, 40);
          const n = this.tour[(Math.random() * this.tour.length) | 0];
          if (n) { this.target = { id: n.id, read: true }; this.dwell = 0; }
        } else if (this.stage === 2 && !this.done) this._finish();
      }
      let tx = this.w.x, ty = this.w.y, onNode = false;
      if (this.target && this._xy(this.target.id, a)) { tx = a[0] - 34 * this.w.s; ty = a[1] + 30 * this.w.s; onNode = true; }
      else if (this.target) this.target = null;
      else if (this.done && !this.focus) { tx = Math.max(70, R.w * 0.16); ty = R.h - 80; }
      const d = this.w.step(dt, tx, ty);
      // прогресс: чтение заметок — первые 60%, плетение — остальное
      if (!this.done) { const p = this.stage < 2 ? 0.6 * (this.readP || 0) : 0.6 + 0.4 * (this.shown / Math.max(1, this.shown + this.queue.length + (this.target ? 1 : 0))), pc = Math.round(p * 100); if (pc !== this.pc) { this.pc = pc; this.pct.textContent = pc + "%"; this.fill.style.setProperty("--p", String(p)); } }
      g.globalCompositeOperation = "lighter";
      // нити найденных связей
      for (const t of this.threads) {
        if (!this._xy(t.f.a, a) || !this._xy(t.f.b, b)) continue;
        t.p = Math.min(1, t.p + dt / 0.5);
        const hot = this.focus === t.f, col = this.kinds[t.f.kind].color;
        const al = hot ? 1 : this.focus ? 0.18 : 0.6, ex = a[0] + (b[0] - a[0]) * t.p, ey = a[1] + (b[1] - a[1]) * t.p;
        g.strokeStyle = col;
        g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(ex, ey);
        g.globalAlpha = al * 0.22; g.lineWidth = hot ? 7 : 5; g.stroke();
        g.globalAlpha = al; g.lineWidth = hot ? 2.2 : 1.3;
        g.setLineDash([7, 6]); g.lineDashOffset = -now / 40; g.stroke();
        g.setLineDash([]);
        for (const q of [a, b]) { g.beginPath(); g.arc(q[0], q[1], (hot ? 9 : 6) + 2 * Math.sin(now / 300), 0, TAU); g.stroke(); }
      }
      g.globalAlpha = 1;
      const head = this.w.draw(g, this.doc);
      g.globalCompositeOperation = "lighter";
      // луч: паук читает заметку, на которой стоит
      if (this.target && onNode && d < 60 * this.w.s && this._xy(this.target.id, a)) {
        this.dwell += dt;
        const gr = g.createLinearGradient(head[0], head[1], a[0], a[1]);
        gr.addColorStop(0, "rgba(160,220,255,0.75)"); gr.addColorStop(1, "rgba(160,220,255,0)");
        const dx = a[0] - head[0], dy = a[1] - head[1], l = Math.hypot(dx, dy) || 1, px = -dy / l * 13, py = dx / l * 13;
        g.fillStyle = gr; g.beginPath(); g.moveTo(head[0], head[1]); g.lineTo(a[0] + px, a[1] + py); g.lineTo(a[0] - px, a[1] - py); g.closePath(); g.fill();
        g.strokeStyle = "rgba(200,235,255,0.9)"; g.lineWidth = 1.4; g.beginPath(); g.arc(a[0], a[1], 8 + 14 * ((this.dwell * 1.6) % 1), 0, TAU); g.globalAlpha = 1 - ((this.dwell * 1.6) % 1); g.stroke(); g.globalAlpha = 1;
        if (this.target.f && this.target.show && !this.target.woven) {
          this.target.woven = true;
          if (!this.threads.some((t) => t.f === this.target.f)) { this.threads.push({ f: this.target.f, p: 0 }); if (!this.done) { this._row(this.target.f); this.shown++; this.sum.textContent = L("Найдено: ", "Found: ") + floraNum(this.shown); } }
          if (typeof R.fire === "function") { const n = R.byId.get(this.target.f.b); if (n) try { R.fire(n, null, true); } catch { /* вспышка — украшение */ } }
        }
        if (this.dwell > (this.target.read ? 0.45 : 0.5) && this.focus !== this.target.f) this.target = null;
      }
      g.globalCompositeOperation = "source-over";
    }
    destroy() {
      this.alive = false;
      this.win.cancelAnimationFrame(this.raf);
      this.cv.remove(); this.panel.remove();
    }
  }
  return { scan, Web, Walker, KINDS };
})();


/* ------------------------------------------------------------------ */
/* Живые обои Flora                                                    */
/* Картинка складывается из клеточек-символов, как мозаика, и всё время */
/* тихо движется. Рисуется редко (около 12 кадров в секунду) на обычном */
/* холсте под интерфейсом, поэтому почти ничего не стоит.               */
/* ------------------------------------------------------------------ */
const FloraWalls = (function () {
  "use strict";
  const TAU = 6.283185307179586;
  const hash = (a, b) => { const v = Math.sin(a * 127.1 + (b || 0) * 311.7) * 43758.5453; return v - Math.floor(v); };
  const GLYPH = ["·", "+", "×", "*", "o", "#", "=", "~"];
  const FLORA = ["#5aa9ff", "#ffb347", "#b48cff", "#ff6f91", "#5fe0a0"];

  /* ---------- кисть: сетка клеток ---------- */
  class Brush {
    constructor(g, cell, cols, rows, dark) { this.g = g; this.c = cell; this.W = cols; this.H = rows; this.dark = dark; }
    // одна клетка: плитка и, если просили, символ внутри
    put(x, y, col, a, ch) {
      x = Math.round(x); y = Math.round(y);
      if (x < 0 || y < 0 || x >= this.W || y >= this.H || a <= 0.01) return;
      const g = this.g, c = this.c;
      g.globalAlpha = a > 1 ? 1 : a; g.fillStyle = col;
      g.fillRect(x * c + 1, y * c + 1, c - 2, c - 2);
      if (ch !== false && c >= 9) {
        g.globalAlpha = Math.min(1, a * 0.6); g.fillStyle = this.dark ? "#ffffff" : "#1b2440";
        g.fillText(ch || GLYPH[(hash(x, y) * GLYPH.length) | 0], x * c + c / 2, y * c + c / 2 + 0.5);
      }
    }
    // круг или овал из клеток; edge — насколько мягче к краю
    disc(cx, cy, rx, ry, col, a, edge) {
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
        if (d <= 1) this.put(x, y, col, a * (edge ? 1 - edge * d : 1));
      }
    }
    line(x0, y0, x1, y1, col, a, gap) {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      for (let i = 0; i <= n; i++) if (!gap || i % gap === 0) this.put(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, col, a, false);
    }
    stars(n, t, col, top) { for (let i = 0; i < n; i++) this.put(hash(i, 1) * this.W, hash(i, 2) * this.H * (top || 1), col, 0.25 + 0.6 * Math.max(0, Math.sin(t * (0.5 + hash(i, 3)) + i)), "·"); }
  }

  /* ---------- сцены ---------- */
  const LIST = [
    {
      id: "bloom", name: () => L("Цветение", "Bloom"),
      bg: (d) => (d ? ["#0a1024", "#12203a", "#0f2a2a"] : ["#eaf3ff", "#f3ecff", "#e6f7ee"]),
      draw(b, t) {
        const n = Math.max(5, Math.round(b.W / 18)), gr = b.dark ? "#3fae7a" : "#2f9c68";
        for (let i = 0; i < n; i++) {
          const x = (i + 0.5 + (hash(i, 9) - 0.5) * 0.6) * b.W / n, hgt = b.H * (0.28 + 0.34 * hash(i, 4)), open = 0.55 + 0.45 * Math.sin(t * 0.28 + i * 1.7), top = b.H - hgt;
          for (let y = b.H - 1; y > top; y--) b.put(x + Math.sin(y * 0.22 + i + t * 0.4) * 1.1, y, gr, 0.75, "|");
          b.disc(x + 2.2, top + hgt * 0.45, 2, 1, gr, 0.7); b.disc(x - 2.4, top + hgt * 0.62, 2, 1, gr, 0.7);
          const R = 1.4 + 1.9 * open, sway = Math.sin(t * 0.4 + i) * 1.1, col = FLORA[i % 5];
          for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + t * 0.07 + i; b.disc(x + sway + Math.cos(a) * R * 1.15, top + Math.sin(a) * R * 1.15, R * 0.85, R * 0.85, k % 2 ? col : FLORA[(i + 2) % 5], 0.82, 0.35); }
          b.disc(x + sway, top, 1.1, 1.1, "#fff6c9", 0.95);
        }
        for (let i = 0; i < 46; i++) { const ph = (t * 0.035 * (0.5 + hash(i, 5)) + hash(i, 6)) % 1; b.put(hash(i, 7) * b.W + Math.sin(t * 0.5 + i) * 2, b.H * (1 - ph), FLORA[i % 5], 0.55 * Math.sin(Math.PI * ph), "·"); }
      },
    },
    {
      id: "neurons", name: () => L("Нейроны", "Neurons"),
      bg: (d) => (d ? ["#05070f", "#0b1226", "#12082a"] : ["#eef1ff", "#f4eeff", "#e9f4ff"]),
      draw(b, t) {
        const K = Math.max(9, Math.round(b.W * b.H / 620)), P = [];
        for (let i = 0; i < K; i++) P.push([(0.06 + 0.88 * hash(i, 11)) * b.W + Math.sin(t * 0.13 + i) * 1.5, (0.08 + 0.84 * hash(i, 12)) * b.H + Math.cos(t * 0.11 + i * 2) * 1.2]);
        for (let i = 0; i < K; i++) {
          // каждый нейрон тянется к двум ближайшим
          const near = P.map((p, j) => [j, (p[0] - P[i][0]) ** 2 + (p[1] - P[i][1]) ** 2 * 2]).filter((q) => q[0] !== i).sort((p, q) => p[1] - q[1]).slice(0, 2);
          for (const [j] of near) {
            const col = FLORA[(i + j) % 5];
            b.line(P[i][0], P[i][1], P[j][0], P[j][1], col, b.dark ? 0.2 : 0.3, 2);
            const ph = (t * (0.16 + 0.1 * hash(i, j)) + hash(j, i)) % 1;
            b.put(P[i][0] + (P[j][0] - P[i][0]) * ph, P[i][1] + (P[j][1] - P[i][1]) * ph, "#ffffff", 0.95, "*");
            b.put(P[i][0] + (P[j][0] - P[i][0]) * (ph - 0.04), P[i][1] + (P[j][1] - P[i][1]) * (ph - 0.04), col, 0.6, "+");
          }
        }
        for (let i = 0; i < K; i++) {
          const f = Math.max(0, Math.sin(t * (0.5 + hash(i, 14)) + i * 2.1)), col = FLORA[i % 5];
          b.disc(P[i][0], P[i][1], 2.6, 2.6, col, 0.25 + 0.3 * f, 0.7); b.disc(P[i][0], P[i][1], 1.2, 1.2, col, 0.9);
          b.put(P[i][0], P[i][1], "#ffffff", 0.5 + 0.5 * f, "o");
        }
      },
    },
    {
      id: "clouds", name: () => L("Облака", "Clouds"),
      bg: (d) => (d ? ["#0b1736", "#132a55", "#1c3f6e"] : ["#7cc4ff", "#a9dbff", "#d9f0ff"]),
      draw(b, t) {
        if (b.dark) b.stars(50, t, "#dfe9ff", 0.7);
        const n = Math.max(5, Math.round(b.W / 22)), col = b.dark ? "#9db6e6" : "#ffffff";
        for (let i = 0; i < n; i++) {
          const sp = 0.6 + 1.4 * hash(i, 21), w = 6 + 7 * hash(i, 22), x = ((hash(i, 23) * (b.W + 40) + t * sp) % (b.W + 40)) - 20, y = (0.08 + 0.72 * hash(i, 24)) * b.H;
          for (let k = 0; k < 4; k++) b.disc(x + (k - 1.5) * w * 0.42, y - (k === 1 || k === 2 ? 1.6 : 0) + Math.sin(t * 0.3 + i + k) * 0.4, w * 0.36, 2.2 + (k === 1 ? 1.2 : 0), col, b.dark ? 0.5 : 0.9, 0.3);
        }
      },
    },
    {
      id: "pond", name: () => L("Пруд", "Pond"),
      bg: (d) => (d ? ["#062a2a", "#0b3d3a", "#0a2f3f"] : ["#8fe0cf", "#b5ecd9", "#9fdcea"]),
      draw(b, t) {
        const pads = Math.max(5, Math.round(b.W / 20));
        for (let i = 0; i < pads; i++) {
          const x = hash(i, 31) * b.W, y = hash(i, 32) * b.H, r = 2.6 + 2.2 * hash(i, 33), a0 = hash(i, 34) * TAU + Math.sin(t * 0.2 + i) * 0.2;
          for (let yy = Math.floor(y - r); yy <= y + r; yy++) for (let xx = Math.floor(x - r * 1.3); xx <= x + r * 1.3; xx++) {
            const dx = (xx - x) / 1.3, dy = yy - y, d = Math.hypot(dx, dy);
            if (d > r) continue;
            let da = Math.atan2(dy, dx) - a0; da = Math.atan2(Math.sin(da), Math.cos(da));
            if (Math.abs(da) < 0.38 && d > r * 0.25) continue;        // вырез листа кувшинки
            b.put(xx, yy, d > r - 1 ? "#2f9c5a" : "#46c070", b.dark ? 0.75 : 0.9);
          }
          if (hash(i, 35) > 0.6) b.disc(x + r * 0.3, y - r * 0.2, 1.3, 1.3, "#ff9fc4", 0.95);
        }
        const fish = Math.max(3, Math.round(b.W / 34));
        for (let i = 0; i < fish; i++) {
          const sp = 0.22 + 0.2 * hash(i, 41), ph = t * sp + hash(i, 42) * 20, px = (0.5 + 0.46 * Math.sin(ph * 0.7 + i)) * b.W, py = (0.5 + 0.42 * Math.sin(ph * 1.1 + i * 2)) * b.H;
          const vx = Math.cos(ph * 0.7 + i) * 0.7 * 0.46 * b.W, vy = Math.cos(ph * 1.1 + i * 2) * 1.1 * 0.42 * b.H, vl = Math.hypot(vx, vy) || 1, dx = vx / vl, dy = vy / vl;
          const prof = [1.0, 1.7, 1.9, 1.7, 1.3, 0.9, 0.5, 1.2, 1.7];
          for (let s = 0; s < prof.length; s++) {
            const wig = Math.sin(t * 5 - s * 0.9 + i) * 0.16 * s, cx = px - dx * s * 1.25 - dy * wig, cy = py - dy * s * 1.25 + dx * wig, h = hash(i * 7 + s, 43);
            b.disc(cx, cy, prof[s] * 1.15, prof[s], h > 0.62 ? "#fff3e6" : h > 0.2 ? "#ff8a3d" : "#e2552a", 0.95, 0.2);
          }
          b.put(px + dx * 0.4 - dy * 0.8, py + dy * 0.4 + dx * 0.8, "#1b1b1b", 0.9, false);
        }
        for (let i = 0; i < 4; i++) { const ph = (t * 0.2 + hash(i, 51)) % 1, x = hash(i, 52 + Math.floor(t * 0.2 + hash(i, 51))) * b.W, y = hash(i, 53) * b.H, r = 1 + ph * 9; for (let k = 0; k < 26; k++) b.put(x + Math.cos(k / 26 * TAU) * r * 1.3, y + Math.sin(k / 26 * TAU) * r, "#ffffff", 0.3 * (1 - ph), "~"); }
      },
    },
    {
      id: "jelly", name: () => L("Медузы", "Jellyfish"),
      bg: (d) => (d ? ["#04122e", "#0a2350", "#0c1b3f"] : ["#bfe3ff", "#d4d9ff", "#c2f0f7"]),
      draw(b, t) {
        for (let i = 0; i < 60; i++) b.put(hash(i, 61) * b.W + Math.sin(t * 0.3 + i) * 2, (((hash(i, 62) * b.H - t * (0.3 + hash(i, 63))) % b.H) + b.H) % b.H, b.dark ? "#8fd3ff" : "#5a8ed6", 0.28, "·");
        const n = Math.max(4, Math.round(b.W / 17)), cols = ["#ff8fc8", "#c79bff", "#ffc49b", "#8fe9ff", "#ffa8a8"];
        for (let i = 0; i < n; i++) {
          const rx = 3.4 + 2.6 * hash(i, 71), ry = rx * 0.72, x = (0.08 + 0.84 * hash(i, 72)) * b.W + Math.sin(t * 0.25 + i) * 3;
          const span = b.H + 34, y = b.H + 14 - ((t * (0.8 + 0.8 * hash(i, 73)) + hash(i, 74) * span) % span), pulse = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 2), col = cols[i % 5], w = rx * (0.86 + 0.16 * pulse);
          for (let yy = Math.floor(y - ry); yy <= y; yy++) for (let xx = Math.floor(x - w); xx <= x + w; xx++) { const d = ((xx - x) / w) ** 2 + ((yy - y) / ry) ** 2; if (d <= 1) b.put(xx, yy, d > 0.6 ? col : "#ffffff", d > 0.6 ? 0.9 : 0.55); }
          const tn = Math.max(4, Math.round(w * 1.3));
          for (let k = 0; k < tn; k++) { const bx = x - w * 0.8 + k * (1.6 * w) / (tn - 1), len = 6 + 9 * hash(i * 9 + k, 75); for (let s = 1; s < len; s++) b.put(bx + Math.sin(t * 1.8 + s * 0.55 + k + i) * (0.3 + s * 0.09), y + s, col, 0.75 * (1 - s / len), s % 3 ? "|" : ":"); }
        }
      },
    },
    {
      id: "fireflies", name: () => L("Светлячки", "Fireflies"),
      bg: (d) => (d ? ["#04100c", "#0a1f16", "#0d2a1c"] : ["#dff5d8", "#eaf7cf", "#d3efd9"]),
      draw(b, t) {
        const gr = b.dark ? "#2f8f4e" : "#3fa35c";
        for (let x = 0; x < b.W; x++) { const h = 2 + 6 * hash(x, 81) * hash(x >> 2, 82) + 2 * hash(x >> 3, 83); for (let s = 0; s < h; s++) b.put(x + Math.sin(t * 0.8 + x * 0.3) * s * 0.07, b.H - 1 - s, gr, 0.3 + 0.5 * (1 - s / h), s === Math.floor(h) ? "'" : "|"); }
        const n = Math.max(12, Math.round(b.W / 5)), col = b.dark ? "#f4ff7a" : "#d99a00";
        for (let i = 0; i < n; i++) {
          const x = (hash(i, 91) + 0.08 * Math.sin(t * 0.21 * (0.5 + hash(i, 92)) + i)) * b.W, y = (0.12 + 0.72 * hash(i, 93) + 0.06 * Math.sin(t * 0.17 + i * 3)) * b.H, f = Math.pow(Math.max(0, Math.sin(t * (0.6 + 0.9 * hash(i, 94)) + i * 2.3)), 3);
          if (f < 0.03) continue;
          b.put(x, y, col, f, "*");
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) b.put(x + dx, y + dy, col, f * 0.3, false);
        }
      },
    },
    {
      id: "moon", name: () => L("Лунная ночь", "Moonlit"),
      bg: (d) => (d ? ["#090d2a", "#141b4d", "#1d2a66"] : ["#c9d6ff", "#e3d9ff", "#f6e7ee"]),
      draw(b, t) {
        b.stars(Math.round(b.W * 0.7), t, b.dark ? "#ffffff" : "#6b6fc9", 0.8);
        const mx = b.W * 0.78, my = b.H * 0.24, R = Math.max(4, Math.min(b.W, b.H) * 0.13), mc = b.dark ? "#f3e9c6" : "#fff6d6";
        for (let y = Math.floor(my - R); y <= my + R; y++) for (let x = Math.floor(mx - R * 1.3); x <= mx + R * 1.3; x++) {
          const d = Math.hypot((x - mx) / 1.3, y - my), d2 = Math.hypot((x - mx) / 1.3 + R * 0.5, y - my + R * 0.2);
          if (d <= R && d2 > R * 0.92) b.put(x, y, mc, 0.95, hash(x, y) > 0.8 ? "o" : "#");
        }
        const n = Math.max(4, Math.round(b.W / 26)), col = b.dark ? "#6f86e0" : "#ffffff";
        for (let i = 0; i < n; i++) {
          const w = 9 + 12 * hash(i, 101), x = ((hash(i, 102) * (b.W + 50) + t * (0.35 + 0.5 * hash(i, 103))) % (b.W + 50)) - 25, y = (0.2 + 0.6 * hash(i, 104)) * b.H;
          for (let r = 0; r < 3; r++) { const ww = w * (r === 1 ? 1 : 0.66), ox = (hash(i, 105 + r) - 0.5) * 5; for (let k = Math.floor(-ww); k <= ww; k++) b.put(x + ox + k, y + r, col, (b.dark ? 0.5 : 0.85) * (1 - Math.abs(k) / (ww + 1) * 0.5), "="); }
        }
      },
    },
    {
      id: "aurora", name: () => L("Сияние", "Aurora"),
      bg: (d) => (d ? ["#030816", "#06142a", "#0a1f33"] : ["#d8f3ee", "#e2e9ff", "#efe4ff"]),
      draw(b, t) {
        if (b.dark) b.stars(Math.round(b.W * 0.5), t, "#ffffff", 0.55);
        const cols = b.dark ? ["#4dffb4", "#56d9ff", "#b388ff"] : ["#1fb98a", "#3d8fe0", "#8a5fe0"];
        for (let k = 0; k < 3; k++) for (let x = 0; x < b.W; x++) {
          const yc = b.H * (0.16 + 0.13 * k) + Math.sin(x * 0.07 + t * 0.22 + k * 2) * b.H * 0.07 + Math.sin(x * 0.19 - t * 0.31 + k) * 1.6, h = 4 + 5 * (0.5 + 0.5 * Math.sin(x * 0.13 + t * 0.4 + k * 3)), pw = 0.45 + 0.55 * Math.sin(x * 0.045 + t * 0.15 + k * 1.3) ** 2;
          for (let s = 0; s < h; s++) b.put(x, yc + s, cols[k], pw * (b.dark ? 0.7 : 0.75) * (1 - s / h), s === 0 ? "=" : "|");
        }
        for (let x = 0; x < b.W; x++) { const h = b.H * (0.1 + 0.12 * Math.abs(Math.sin(x * 0.06) * Math.cos(x * 0.021 + 1)) + 0.05 * hash(x >> 2, 111)); for (let s = 0; s < h; s++) b.put(x, b.H - 1 - s, s > h - 2 ? (b.dark ? "#cfe3ff" : "#ffffff") : (b.dark ? "#101c36" : "#8fa3c9"), 0.95, s > h - 2 ? "^" : false); }
      },
    },
  ];
  const get = (id) => LIST.find((w) => w.id === id) || null;

  /* ---------- холст с обоями ---------- */
  class Wall {
    /** host — куда положить холст. opts: { id, cell, fps, dark() } */
    constructor(host, opts) {
      this.host = host; this.o = opts;
      const doc = host.ownerDocument; this.win = doc.defaultView || window;
      this.cv = doc.createElement("canvas"); this.cv.className = opts.cls || "fl-wall-canvas";
      host.prepend(this.cv);
      this.g = this.cv.getContext("2d");
      this.t = hash(opts.id.length, 3) * 40; this.last = 0; this.alive = true; this.gone = 0;
      this.still = !!(this.win.matchMedia && this.win.matchMedia("(prefers-reduced-motion: reduce)").matches);
      this._tick = (now) => this._frame(now);
      this.raf = this.win.requestAnimationFrame(this._tick);
    }
    set(id) { this.o.id = id; this.tone = null; this.painted = false; }
    _frame(now) {
      if (!this.alive) return;
      this.raf = this.win.requestAnimationFrame(this._tick);
      if (!this.cv.isConnected) { if (++this.gone > 180) this.destroy(); return; }       // раздел закрыли — обои гаснут сами
      this.gone = 0;
      const doc = this.cv.ownerDocument, w = this.cv.clientWidth, h = this.cv.clientHeight, wall = get(this.o.id);
      if (!wall || !w || !h || doc.hidden) return;
      const fps = this.o.fps || (typeof doc.hasFocus === "function" && !doc.hasFocus() ? 4 : 12);
      if (this.painted && (this.still || now - this.last < 1000 / fps)) return;
      const dt = Math.min(0.5, (now - (this.last || now)) / 1000);
      this.last = now; this.t += dt;
      const dark = this.o.dark ? this.o.dark() : true, dpr = Math.min(this.win.devicePixelRatio || 1, 2), W = Math.round(w * dpr), H = Math.round(h * dpr);
      if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; this.tone = null; }
      if (this.tone !== dark) { const c = wall.bg(dark); this.cv.style.setProperty("--fl-wall-a", c[0]); this.cv.style.setProperty("--fl-wall-b", c[1]); this.cv.style.setProperty("--fl-wall-c", c[2]); this.tone = dark; }
      const g = this.g, cell = this.o.cell || 12;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      g.font = "600 " + Math.round(cell * 0.72) + 'px ui-monospace, "SF Mono", Menlo, Consolas, monospace'; g.textAlign = "center"; g.textBaseline = "middle";
      wall.draw(new Brush(g, cell, Math.ceil(w / cell), Math.ceil(h / cell), dark), this.t);
      g.globalAlpha = 1;
      this.painted = true;
    }
    destroy() { this.alive = false; this.win.cancelAnimationFrame(this.raf); this.cv.remove(); }
  }
  // обои под сценой раздела (Нейрограф, Flora 3D): всегда тёмная версия, сцена ложится поверх светом
  function under(host, cur, id) {
    const on = !!get(id);
    host.classList.toggle("fl-wall-on", on);
    if (!on) { if (cur) cur.destroy(); return null; }
    if (cur && cur.cv.isConnected) { cur.set(id); return cur; }
    return new Wall(host, { id, dark: () => true, cls: "fl-wall-canvas fl-wall-under" });
  }
  return { LIST, get, Wall, under };
})();


/* ------------------------------------------------------------------ */
/* Журнал дня: шапка ежедневной заметки                                 */
/* ------------------------------------------------------------------ */
const EN_MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
// названия месяцев в родительном падеже («9 ноября»); в английском падежей нет
const monthsGen = floraLazy(() => L(["января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"], EN_MONTHS));
const monthNames = floraLazy(() => L(["январь", "февраль", "март", "апрель", "май", "июнь", "июль", "август", "сентябрь", "октябрь", "ноябрь", "декабрь"], EN_MONTHS));
const weekdayNames = floraLazy(() => L(["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"], ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]));
function journalTemplate() {
  return L("## Наблюдения\n- \n\n## Задачи\n- [ ] \n\n## Мысли\n\n\n## Связи дня\n- \n", "## Notes\n- \n\n## Tasks\n- [ ] \n\n## Thoughts\n\n\n## Links of the day\n- \n");
}
// «9 ноября» / «November 9»
function dayMonthText(d) { return L(d.getDate() + " " + monthsGen()[d.getMonth()], monthsGen()[d.getMonth()] + " " + d.getDate()); }

function pad2(n) { return (n < 10 ? "0" : "") + n; }
function dayStart(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
function sameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
function dayOfYear(d) { return Math.round((dayStart(d) - new Date(d.getFullYear(), 0, 1)) / 864e5) + 1; }
function isoWeek(d) {
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const wd = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - wd);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t - y0) / 864e5 + 1) / 7);
}

class DailyTools {
  constructor(app, store) {
    this.app = app;
    // store: { get(): {path: "YYYY-MM-DD"}, save() } — память о переименованных журналах
    this.store = store || { get: () => ({}), save: () => {} };
  }
  isoOf(date) { return date.getFullYear() + "-" + pad2(date.getMonth() + 1) + "-" + pad2(date.getDate()); }
  fromIso(s) { const r = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return r ? new Date(+r[1], +r[2] - 1, +r[3]) : null; }
  /** путь файла совпадает с форматом дня в папке ежедневных заметок */
  dayByName(file) { return this.dateFromPath(file.path); }
  // Формат может содержать подпапки (например YYYY/MM-MMMM/DD-MM-YYYY-dddd),
  // поэтому сравниваем с форматом весь путь внутри папки, а не только имя файла.
  dateFromPath(path) {
    const o = this.options();
    let rel = String(path || "").replace(/\.md$/i, "");
    if (o.folder) {
      if (!rel.startsWith(o.folder + "/")) return null;
      rel = rel.slice(o.folder.length + 1);
    }
    return this.parse(rel, o.format);
  }
  /** журнал узнаётся по разделам заготовки — для заметок, переименованных раньше */
  looksLikeJournal(file) {
    const c = this.app.metadataCache && this.app.metadataCache.getFileCache && this.app.metadataCache.getFileCache(file);
    const hs = c && c.headings ? c.headings.map((h) => String(h.heading).trim().toLowerCase()) : [];
    const has = (...need) => need.every((x) => hs.includes(x));
    return has("наблюдения", "задачи", "связи дня") || has("notes", "tasks", "links of the day");
  }
  remember(file, date) {
    const map = this.store.get();
    const iso = this.isoOf(date);
    if (map[file.path] === iso) return;
    map[file.path] = iso;
    this.store.save();
  }
  /** переименование/перенос: журнал остаётся журналом своего дня */
  onRename(file, oldPath) {
    if (!file || file.extension !== "md") return;
    const map = this.store.get();
    let date = this.fromIso(map[oldPath]);
    if (!date) date = this.dateFromPath(oldPath);
    if (map[oldPath]) delete map[oldPath];
    if (date && !this.dayByName(file)) map[file.path] = this.isoOf(date);
    else if (map[file.path]) delete map[file.path];
    this.store.save();
  }
  onDelete(file) {
    const map = this.store.get();
    if (file && map[file.path]) { delete map[file.path]; this.store.save(); }
  }
  options() {
    let o = {};
    try {
      const p = this.app.internalPlugins && this.app.internalPlugins.getPluginById && this.app.internalPlugins.getPluginById("daily-notes");
      o = (p && p.instance && p.instance.options) || {};
    } catch { /* нет плагина — значения по умолчанию */ }
    return {
      format: (o.format || "YYYY-MM-DD").trim() || "YYYY-MM-DD",
      folder: (o.folder || "").trim().replace(/^\/+|\/+$/g, ""),
      template: (o.template || "").trim(),
    };
  }
  format(date, fmt) {
    const m = window.moment;
    if (m) return m(date).format(fmt);
    return fmt.replace("YYYY", String(date.getFullYear())).replace("MM", pad2(date.getMonth() + 1)).replace("DD", pad2(date.getDate()));
  }
  parse(name, fmt) {
    const m = window.moment;
    if (m) { const d = m(name, fmt, true); return d.isValid() ? d.toDate() : null; }
    const r = /^(\d{4})-(\d{2})-(\d{2})$/.exec(name);
    return fmt === "YYYY-MM-DD" && r ? new Date(+r[1], +r[2] - 1, +r[3]) : null;
  }
  /** дата ежедневной заметки или null */
  dayOf(file) {
    if (!file || file.extension !== "md") return null;
    const byName = this.dayByName(file);
    if (byName) return byName;
    const mapped = this.fromIso(this.store.get()[file.path]);
    if (mapped) return mapped;
    if (this.looksLikeJournal(file) && file.stat) {
      const d = dayStart(new Date(file.stat.ctime));
      this.remember(file, d);
      return d;
    }
    return null;
  }
  /** название переименованного журнала (или null, если имя — просто дата) */
  customName(file) { return this.dayByName(file) ? null : file.basename; }
  pathFor(date) {
    const o = this.options();
    const name = this.format(date, o.format) + ".md";
    return obsidian.normalizePath(o.folder ? o.folder + "/" + name : name);
  }
  fileFor(date) {
    const direct = this.app.vault.getAbstractFileByPath(this.pathFor(date));
    if (direct) return direct;
    const iso = this.isoOf(date), map = this.store.get();
    for (const p in map) if (map[p] === iso) { const f = this.app.vault.getAbstractFileByPath(p); if (f) return f; }
    return null;
  }
  async templateText(date) {
    const o = this.options();
    if (!o.template) return "";
    const tf = this.app.metadataCache.getFirstLinkpathDest(o.template, "");
    if (!tf) return "";
    const raw = await this.app.vault.read(tf);
    const now = new Date();
    return raw
      .replace(/{{\s*date\s*:\s*([^}]+?)\s*}}/g, (_, f) => this.format(date, f))
      .replace(/{{\s*time\s*:\s*([^}]+?)\s*}}/g, (_, f) => this.format(now, f))
      .replace(/{{\s*date\s*}}/g, this.format(date, o.format))
      .replace(/{{\s*time\s*}}/g, this.format(now, "HH:mm"))
      .replace(/{{\s*title\s*}}/g, this.format(date, o.format));
  }
  async openDay(date, leaf) {
    const f = await this.ensureDay(date);
    await (leaf || this.app.workspace.getLeaf(false)).openFile(f);
  }
  // заметка дня: найти или создать (со всеми папками на пути)
  async ensureDay(date) {
    let f = this.fileFor(date);
    if (!f) {
      const path = this.pathFor(date);
      // создаём все недостающие папки на пути, включая подпапки из формата даты
      const slash = path.lastIndexOf("/");
      if (slash > 0) {
        let cur = "";
        for (const part of path.slice(0, slash).split("/")) {
          cur = cur ? cur + "/" + part : part;
          if (!this.app.vault.getAbstractFileByPath(cur)) await this.app.vault.createFolder(cur);
        }
      }
      f = await this.app.vault.create(path, await this.templateText(date));
    }
    return f;
  }
  /** соседняя существующая ежедневная заметка (dir = -1 / +1) */
  neighbour(date, dir) {
    let best = null;
    for (const f of this.app.vault.getMarkdownFiles()) {
      const d = this.dayOf(f);
      if (!d) continue;
      const diff = dayStart(d) - dayStart(date);
      if (dir < 0 ? diff < 0 : diff > 0) {
        if (!best || (dir < 0 ? d > best.d : d < best.d)) best = { d, f };
      }
    }
    return best;
  }
}

class DayHeader {
  constructor(plugin, leaf) {
    this.plugin = plugin;
    this.app = plugin.app;
    this.leaf = leaf;
    this.tools = plugin.daily;
    this.file = null; this.el = null; this.R = null; this.sig = ""; this.tick = 0;
  }

  update() {
    const view = this.leaf.view;
    const file = view && view.file;
    const isMd = view && typeof view.getViewType === "function" && view.getViewType() === "markdown";
    const day = isMd ? this.tools.dayOf(file) : null;
    if (!day) { this.destroy(); return; }
    if (!this.el || this.file !== file) this.build(file, day);
    // шапка — первым элементом текста заметки (в редакторе и в режиме чтения)
    const mode = typeof view.getMode === "function" ? view.getMode() : "source";
    const host = mode === "preview" ? view.contentEl.querySelector(".markdown-reading-view .markdown-preview-sizer, .markdown-preview-sizer")
                                    : view.contentEl.querySelector(".cm-sizer");
    if (host && host.firstChild !== this.el) host.prepend(this.el);
    view.containerEl.classList.add("ng-daily");
    // переименованный журнал: своё название остаётся видно под шапкой
    view.containerEl.classList.toggle("ng-daily-named", !!this.tools.customName(file));
    // раз в несколько секунд — пересчитать «нейроны дня» и месяц
    if (++this.tick % 5 === 0) this.refresh(false);
  }

  build(file, day) {
    this.destroy(true);
    this.file = file; this.day = day;
    const doc = this.leaf.view.containerEl.ownerDocument || floraDoc();
    const el = this.el = doc.createElement("div");
    el.className = "ng-day";
    el.setAttribute("contenteditable", "false");
    for (const ev of ["mousedown", "click", "pointerdown", "keydown"]) el.addEventListener(ev, (e) => e.stopPropagation());

    const band = el.appendChild(doc.createElement("div"));
    band.className = "ng-day-band";
    const canvas = band.appendChild(doc.createElement("canvas"));
    const title = band.appendChild(doc.createElement("div"));
    title.className = "ng-day-title";
    const kicker = title.appendChild(doc.createElement("div")); kicker.className = "ng-day-kicker";
    const big = title.appendChild(doc.createElement("div")); big.className = "ng-day-date";
    const week = title.appendChild(doc.createElement("div")); week.className = "ng-day-week";
    const stat = title.appendChild(doc.createElement("div")); stat.className = "ng-day-stat";
    this.statEl = stat;
    const today = new Date();
    const rel = sameDay(day, today) ? L("сегодня", "today") : sameDay(day, addDays(today, -1)) ? L("вчера", "yesterday") : sameDay(day, addDays(today, 1)) ? L("завтра", "tomorrow") : "";
    const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    const wd = weekdayNames()[day.getDay()];
    kicker.textContent = rel ? cap(rel) + ", " + wd : cap(wd);
    big.textContent = dayMonthText(day);
    week.textContent = L(dayOfYear(day) + "-й день года, " + isoWeek(day) + "-я неделя", "Day " + dayOfYear(day) + ", week " + isoWeek(day));

    const nav = band.appendChild(doc.createElement("div"));
    nav.className = "ng-day-nav";
    const setIco = (el, name, glyph) => { if (typeof obsidian.setIcon === "function") obsidian.setIcon(el, name); else el.textContent = glyph; };
    const mkBtn = (parent, icon, glyph, text, title, fn) => {
      const b = parent.appendChild(doc.createElement("button"));
      if (icon) { const i = b.appendChild(doc.createElement("span")); i.className = "ng-day-ico"; setIco(i, icon, glyph); }
      if (text) { const t = b.appendChild(doc.createElement("span")); t.className = "ng-day-btn-text"; t.textContent = text; }
      b.setAttribute("aria-label", title);
      b.addEventListener("click", (e) => { e.preventDefault(); fn(); });
      return b;
    };
    this.resetBtn = mkBtn(nav, "rotate-ccw", "↺", "", L("Сбросить запись к заготовке (нажать дважды)", "Reset the entry to the template (click twice)"), () => this.askReset());
    this.resetBtn.classList.add("ng-day-reset");
    const seg = nav.appendChild(doc.createElement("div")); seg.className = "ng-day-seg";
    this.prevBtn = mkBtn(seg, "chevron-left", "‹", "", L("Предыдущая запись", "Previous entry"), () => { const n = this.tools.neighbour(this.day, -1); if (n) this.leaf.openFile(n.f); });
    mkBtn(seg, null, "", L("Сегодня", "Today"), L("Открыть сегодняшнюю заметку", "Open today's note"), () => this.tools.openDay(new Date(), this.leaf));
    this.nextBtn = mkBtn(seg, "chevron-right", "›", "", L("Следующая запись", "Next entry"), () => { const n = this.tools.neighbour(this.day, 1); if (n) this.leaf.openFile(n.f); });

    const month = el.appendChild(doc.createElement("div"));
    month.className = "ng-day-month";
    this.monthEl = month;

    this.startEl = el.appendChild(doc.createElement("div"));
    this.startEl.className = "ng-day-start";

    this.R = new NG.NeuralRenderer(canvas, {
      hud: false, labels: true, activity: Math.max(0.5, this.plugin.settings.activity) * 1.6,
      noWheel: true, pauseOffscreen: true, fitShift: 0.2, maxFitZoom: 1.6, maxFps: 30, renderScale: 1,
      onOpen: (n) => { const f = this.app.vault.getAbstractFileByPath(n.path); if (f && f !== this.file) this.leaf.openFile(f); },
    });
    this.refresh(true);
  }

  // заметки, созданные или изменённые в этот день
  touched() {
    const a = dayStart(this.day).getTime(), b = a + 864e5;
    const out = [];
    for (const f of this.app.vault.getFiles()) {
      if (f === this.file || !f.stat) continue;
      const hit = (f.stat.mtime >= a && f.stat.mtime < b) || (f.stat.ctime >= a && f.stat.ctime < b);
      if (hit && (f.extension === "md" || f.extension === "canvas" || /^(png|jpe?g|gif|webp|svg|pdf)$/i.test(f.extension))) out.push(f);
    }
    out.sort((p, q) => q.stat.mtime - p.stat.mtime);
    return out.slice(0, 80);
  }

  refresh(force) {
    if (!this.el || !this.file) return;
    const files = this.touched();
    const sig = files.map((f) => f.path).join("|");
    // нейроны дня
    if (force || sig !== this.sig) {
      this.sig = sig;
      const me = this.file.path;
      const set = new Set(files.map((f) => f.path).concat([me]));
      const links = {};
      const rl = this.app.metadataCache.resolvedLinks || {};
      for (const src of set) {
        const row = rl[src];
        if (!row) continue;
        for (const dst in row) if (set.has(dst)) (links[src] = links[src] || {})[dst] = row[dst];
      }
      for (const f of files) { // каждую заметку дня связываем с днём
        if (!(links[me] && links[me][f.path]) && !(links[f.path] && links[f.path][me])) (links[me] = links[me] || {})[f.path] = 1;
      }
      const g = NG.buildGraph({
        files: [...set], links, canvases: {}, resolve: () => null,
        cards: false, orphans: true, unresolved: false,
      });
      for (const n of g.nodes) if (n.id === me) { n.color = "#8fe3a1"; n.kind = "note"; }
      this.R.setData(g);
      const k = files.length;
      const word = plural(k, ["заметка", "заметки", "заметок"], ["note", "notes"]);
      this.statEl.textContent = k ? k + " " + word + L(" за этот день", " from this day") : L("За этот день пока нет заметок", "No notes from this day yet");
    }
    this.renderMonth();
    this.renderStart();
    const p = this.tools.neighbour(this.day, -1), n = this.tools.neighbour(this.day, 1);
    this.prevBtn.disabled = !p; this.nextBtn.disabled = !n;
  }

  renderMonth() {
    const doc = this.el.ownerDocument;
    const d0 = new Date(this.day.getFullYear(), this.day.getMonth(), 1);
    const days = new Date(this.day.getFullYear(), this.day.getMonth() + 1, 0).getDate();
    const today = new Date();
    const key = d0.getTime() + ":" + days;
    if (this.monthKey !== key) {
      this.monthKey = key;
      this.monthEl.empty ? this.monthEl.empty() : (this.monthEl.textContent = "");
      const label = this.monthEl.appendChild(doc.createElement("span"));
      label.className = "ng-day-month-label";
      const mn = monthNames()[this.day.getMonth()];
      label.textContent = mn.charAt(0).toUpperCase() + mn.slice(1);
      this.dots = [];
      for (let i = 1; i <= days; i++) {
        const date = new Date(this.day.getFullYear(), this.day.getMonth(), i);
        const dot = this.monthEl.appendChild(doc.createElement("button"));
        dot.className = "ng-day-dot";
        dot.setAttribute("aria-label", dayMonthText(date));
        if (date.getDay() === 1) dot.classList.add("is-monday");
        dot.addEventListener("click", (e) => { e.preventDefault(); this.tools.openDay(date, this.leaf); });
        this.dots.push({ dot, date });
      }
    }
    for (const { dot, date } of this.dots) {
      const f = this.tools.fileFor(date);
      const size = f && f.stat ? f.stat.size : -1;
      const lvl = size < 0 ? 0 : size < 120 ? 1 : size < 1200 ? 2 : 3;
      dot.dataset.level = String(lvl);
      dot.classList.toggle("is-today", sameDay(date, today));
      dot.classList.toggle("is-current", sameDay(date, this.day));
    }
  }

  // сброс дня: первое нажатие — «точно?», второе в течение 3 с — заменить текст заготовкой
  askReset() {
    const b = this.resetBtn;
    if (!this.resetArmed) {
      this.resetArmed = true;
      b.classList.add("is-armed");
      b.classList.add("is-armed-text"); b.dataset.label = L("Сбросить?", "Reset?");
      window.clearTimeout(this.resetTimer);
      this.resetTimer = window.setTimeout(() => this.disarmReset(), 3000);
      return;
    }
    this.disarmReset();
    this.resetDay();
  }
  disarmReset() {
    this.resetArmed = false;
    window.clearTimeout(this.resetTimer);
    if (this.resetBtn) { this.resetBtn.classList.remove("is-armed", "is-armed-text"); }
  }
  async resetDay() {
    const tpl = (await this.tools.templateText(this.day)) || journalTemplate();
    const ed = this.leaf.view && this.leaf.view.editor;
    if (ed && typeof ed.setValue === "function") ed.setValue(tpl);
    else await this.app.vault.process(this.file, () => tpl);
    // курсор — в первый пункт списка
    if (ed && typeof ed.setCursor === "function") {
      const lines = tpl.split("\n");
      const i = lines.findIndex((l) => /^\s*-\s/.test(l));
      if (i >= 0) ed.setCursor({ line: i, ch: lines[i].length });
    }
    if (this.startEl) this.startEl.classList.add("is-hidden");
  }

  isEmpty() {
    const ed = this.leaf.view && this.leaf.view.editor;
    if (ed && typeof ed.getValue === "function") return ed.getValue().trim() === "";
    return !!(this.file.stat && this.file.stat.size === 0);
  }

  renderStart() {
    const empty = this.isEmpty();
    if (!empty) { this.startEl.classList.add("is-hidden"); return; }
    this.startEl.classList.remove("is-hidden");
    if (this.startEl.childElementCount) return;
    const doc = this.el.ownerDocument;
    const b = this.startEl.appendChild(doc.createElement("button"));
    b.textContent = L("Начать запись", "Start the entry");
    const hint = this.startEl.appendChild(doc.createElement("span"));
    hint.textContent = L("Разделы: наблюдения, задачи, мысли и связи дня", "Sections: notes, tasks, thoughts and links of the day");
    b.addEventListener("click", (e) => { e.preventDefault(); this.resetDay(); });
  }

  destroy(keepState) {
    window.clearTimeout(this.resetTimer); this.resetArmed = false;
    if (this.R) { this.R.destroy(); this.R = null; }
    if (this.el) { this.el.remove(); this.el = null; }
    this.monthKey = null; this.sig = "";
    if (!keepState) {
      this.file = null;
      const v = this.leaf.view;
      if (v && v.containerEl) v.containerEl.classList.remove("ng-daily", "ng-daily-named");
    }
  }
}

/**
 * Автозадачи: в разделе «Задачи» ежедневной заметки строка с текстом сама становится «- [ ] ».
 * Возвращает true, если строка была переделана.
 */
function autoTaskLine(editor) {
  const cur = editor.getCursor();
  const line = editor.getLine(cur.line);
  if (!line || !line.trim()) return false;
  const m = /^(\s*)(.*)$/.exec(line);
  const indent = m[1], body = m[2];
  if (/^[-*+]\s*(\[[^\]]?\]?)?\s*$/.test(body)) return false;          // человек сам набирает «- [ ]» — ждём
  if (/^(#|>|```|\||\d+[.)]\s|---)/.test(body)) return false; // заголовок, цитата, код, таблица, нумерация
  let section = null;
  for (let i = cur.line - 1; i >= 0; i--) {
    const h = /^(#{1,6})\s+(.*)$/.exec(editor.getLine(i));
    if (h) { section = h[2]; break; }
  }
  if (!section || !/задач|todo|tasks?/i.test(section)) return false;
  let rest;
  const task = /^[-*+]\s+\[(.)\](.*)$/.exec(body);
  if (task) {
    // уже задача; чиним только «- [ ]текст» без пробела
    if (!task[2] || /^\s/.test(task[2])) return false;
    rest = task[2];
    const fixed = indent + "- [" + task[1] + "] " + rest;
    editor.replaceRange(fixed, { line: cur.line, ch: 0 }, { line: cur.line, ch: line.length });
    editor.setCursor({ line: cur.line, ch: Math.max(0, cur.ch + fixed.length - line.length) });
    return true;
  }
  const bm = /^[-*+]\s+(.*)$/.exec(body);
  rest = bm ? bm[1] : body;
  rest = rest.replace(/^\[\s?\]?\s*/, ""); // «[текст» → «текст»
  const next = indent + "- [ ] " + rest;
  if (next === line) return false;
  editor.replaceRange(next, { line: cur.line, ch: 0 }, { line: cur.line, ch: line.length });
  editor.setCursor({ line: cur.line, ch: Math.max(0, cur.ch + next.length - line.length) });
  return true;
}


/* ------------------------------------------------------------------ */
/* Стартовый экран Flora: нейроны-цветы под жидким стеклом              */
/* ------------------------------------------------------------------ */
const labApps = floraLazy(() => [
  { label: L("Заметка", "Note"), glyph: "＋", icon: "file-plus", from: "#5ac8fa", to: "#0a63ff", cmd: "file-explorer:new-file" },
  { label: L("Журнал дня", "Today's journal"), glyph: "◐", icon: "calendar-days", from: "#ffd36b", to: "#ff8a00", cmd: "flora:open-today-journal" },
  { label: L("Нейрограф", "Neurograph"), glyph: "✺", icon: "brain", from: "#e3a6ff", to: "#9b3dff", cmd: "flora:open" },
  { label: L("Расследование", "Investigation"), glyph: "⌖", icon: "fingerprint", from: "#ff9a8b", to: "#ff2d55", cmd: "flora:open-case" },
  { label: L("Холст", "Canvas"), glyph: "▦", icon: "layout-dashboard", from: "#8ef0a8", to: "#16b45a", cmd: "canvas:new-file" },
  { label: L("Нейрон", "Neuron"), glyph: "⟡", icon: "brain-circuit", from: "#a8f5d6", to: "#1f9e7a", cmd: "flora:open-neuron" },
  { label: "Space Neurons", glyph: "✧", icon: "orbit", from: "#c7d2ff", to: "#4b3bd6", cmd: "flora:open-space" },
  { label: L("ИИ-проекты", "AI projects"), glyph: "✦", icon: "sparkles", from: "#ffc29e", to: "#d9663a", cmd: "flora:open-ai", desktop: true },
]);
const labFileKinds = floraLazy(() => {
  const img = [L("Картинка", "Image"), "image", "#ffd36b", "#ff9500"];
  return {
    md: [L("Заметка", "Note"), "file-text", "#8e8e93", "#5b5b60"], canvas: [L("Холст", "Canvas"), "layout-dashboard", "#8ef0a8", "#16b45a"],
    base: [L("База", "Base"), "table", "#7cc6ff", "#2f7bff"], pdf: ["PDF", "file-text", "#ff9a8b", "#e0343c"],
    png: img, jpg: img, jpeg: img, webp: img,
  };
});

// «клумба» из клеток: несколько цветков разных цветов по всему экрану
function labGraph() {
  const R = (function (seed) { let s = seed >>> 0; return () => { s = Math.imul(s ^ (s >>> 15), 2246822507) + 0x6d2b79f5 | 0; s ^= s >>> 13; return (s >>> 0) / 4294967296; }; })(Date.now() & 0xffff);
  const nodes = [], edges = [];
  const colors = ["#ff8a70", "#f2c56b", "#8fe3a1", "#7ab8ff", "#e59be0", "#9fe6dc", "#ff8a70"];
  const clusters = 7;
  for (let c = 0; c < clusters; c++) {
    const color = colors[c % colors.length];
    const hub = "h" + c;
    nodes.push({ id: hub, kind: "note", label: "", group: "g" + c, color, deg: 0 });
    const n = 7 + Math.floor(R() * 8);
    for (let i = 0; i < n; i++) {
      const id = hub + "-" + i;
      nodes.push({ id, kind: R() < 0.72 ? "card" : "note", label: "", group: "g" + c, color, deg: 0 });
      edges.push({ a: hub, b: id, w: 1 });
      if (i > 1 && R() < 0.3) edges.push({ a: id, b: hub + "-" + Math.floor(R() * i), w: 1 });
    }
    if (c > 0 && R() < 0.75) edges.push({ a: hub, b: "h" + Math.floor(R() * c), w: 2 });
  }
  const deg = {};
  for (const e of edges) { deg[e.a] = (deg[e.a] || 0) + 1; deg[e.b] = (deg[e.b] || 0) + 1; }
  for (const n of nodes) n.deg = deg[n.id] || 0;
  return { nodes, edges, groups: [] };
}

class LabScreen {
  constructor(plugin, leaf) { this.plugin = plugin; this.app = plugin.app; this.leaf = leaf; this.el = null; this.R = null; }

  update() {
    const view = this.leaf.view;
    const isEmpty = view && typeof view.getViewType === "function" && view.getViewType() === "empty";
    if (!isEmpty || !this.plugin.settings.labScreen) { this.destroy(); return; }
    const host = view.contentEl || view.containerEl;
    if (!host) return;
    if (!this.el || !host.contains(this.el)) this.build(host);
    else if (++this.tick % 10 === 0) this.renderRecent();
  }

  icon(el, name, glyph) { if (typeof obsidian.setIcon === "function") obsidian.setIcon(el, name); else el.textContent = glyph || ""; }
  run(cmd) {
    const ok = this.app.commands && this.app.commands.executeCommandById && this.app.commands.executeCommandById(cmd);
    if (ok === false) new obsidian.Notice(L("Эта функция выключена в настройках Obsidian", "This feature is turned off in Obsidian settings"));
  }

  build(host) {
    this.destroy();
    this.tick = 0;
    const doc = host.ownerDocument || floraDoc();
    const mk = (tag, cls, parent, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; (parent || el).appendChild(e); return e; };
    const el = this.el = doc.createElement("div");
    el.className = "ng-lab";
    host.classList.add("ng-lab-host");
    host.appendChild(el);
    const canvas = mk("canvas", "ng-lab-canvas", el);
    mk("div", "ng-lab-bloom", el);

    const mark = mk("div", "ng-lab-mark", el);
    mk("span", "ng-lab-mark-flower", mark);
    mk("span", "ng-lab-mark-word", mark, "flora");

    const inner = mk("div", "ng-lab-inner");
    const now = new Date();
    const wd = weekdayNames()[now.getDay()];
    mk("div", "ng-lab-date", inner, wd.charAt(0).toUpperCase() + wd.slice(1) + ", " + dayMonthText(now));
    const hour = now.getHours();
    mk("h1", "ng-lab-title", inner, hour < 5 ? L("Доброй ночи", "Good night") : hour < 12 ? L("Доброе утро", "Good morning") : hour < 18 ? L("Добрый день", "Good afternoon") : L("Добрый вечер", "Good evening"));

    const search = mk("button", "ng-lab-search ng-glass", inner);
    const sic = mk("span", "ng-lab-search-icon", search); this.icon(sic, "search", "⌕");
    mk("span", "ng-lab-search-text", search, L("Найти заметку", "Search notes"));
    mk("kbd", "ng-lab-search-key", search, "Ctrl O");
    search.addEventListener("click", () => this.run("switcher:open"));

    const dock = mk("div", "ng-lab-dock ng-glass", inner);
    for (const a of labApps()) {
      if (a.desktop && !FloraAI.available()) continue;
      const b = mk("button", "ng-lab-app", dock);
      const ic = mk("span", "ng-lab-app-icon", b);
      ic.style.setProperty("--from", a.from); ic.style.setProperty("--to", a.to);
      this.icon(ic, a.icon, a.glyph);
      mk("span", "ng-lab-app-label", b, a.label);
      b.addEventListener("click", () => this.run(a.cmd));
    }

    const widget = mk("div", "ng-lab-widget ng-glass", inner);
    mk("div", "ng-lab-widget-title", widget, L("Недавние", "Recent"));
    this.recentEl = mk("div", "ng-lab-list", widget);
    this.renderRecent();

    this.R = new NG.NeuralRenderer(canvas, { hud: false, labels: false, noWheel: true, activity: 2.6, maxFitZoom: 2.6, maxFps: 30, renderScale: 1 });
    this.R.setData(labGraph());
  }

  renderRecent() {
    if (!this.recentEl) return;
    const doc = this.recentEl.ownerDocument;
    const paths = (this.app.workspace.getLastOpenFiles ? this.app.workspace.getLastOpenFiles() : []).slice(0, 5);
    const key = paths.join("|");
    if (key === this.recentKey) return;
    this.recentKey = key;
    this.recentEl.textContent = "";
    const files = paths.map((p) => this.app.vault.getAbstractFileByPath(p)).filter(Boolean);
    if (!files.length) {
      const e = doc.createElement("div"); e.className = "ng-lab-empty";
      e.textContent = L("Здесь появятся заметки, которые вы открывали", "Notes you open will show up here");
      this.recentEl.appendChild(e);
      return;
    }
    for (const f of files) {
      const kinds = labFileKinds();
      const kind = kinds[(f.extension || "").toLowerCase()] || kinds.md;
      const b = doc.createElement("button");
      b.className = "ng-lab-row";
      const ic = doc.createElement("span"); ic.className = "ng-lab-row-icon";
      ic.style.setProperty("--from", kind[2]); ic.style.setProperty("--to", kind[3]);
      this.icon(ic, kind[1], "▤"); b.appendChild(ic);
      const txt = doc.createElement("span"); txt.className = "ng-lab-row-text"; b.appendChild(txt);
      const name = doc.createElement("span"); name.className = "ng-lab-row-name"; name.textContent = f.basename || f.name; txt.appendChild(name);
      const sub = doc.createElement("span"); sub.className = "ng-lab-row-kind";
      const folder = f.parent && f.parent.path && f.parent.path !== "/" ? f.parent.path.split("/").pop() : "";
      sub.textContent = kind[0] + (folder ? ", " + folder : "");
      txt.appendChild(sub);
      const ch = doc.createElement("span"); ch.className = "ng-lab-row-chevron"; this.icon(ch, "chevron-right", "›"); b.appendChild(ch);
      b.addEventListener("click", () => this.leaf.openFile(f));
      this.recentEl.appendChild(b);
    }
  }

  destroy() {
    if (this.R) { this.R.destroy(); this.R = null; }
    if (this.el) {
      const host = this.el.parentElement;
      this.el.remove(); this.el = null;
      if (host) host.classList.remove("ng-lab-host");
    }
    this.recentEl = null; this.recentKey = null;
  }
}


/* ------------------------------------------------------------------ */
/* «Расследование» — доска дела для OSINT                              */
/* Ничего не ищет и никуда не ходит: красиво оформляет то, что человек  */
/* находит и записывает сам. Дело — обычная заметка в папке             */
/* «Расследования»: машинный блок ```ng-case``` + читаемая сводка.      */
/* ------------------------------------------------------------------ */
const CASE_VIEW = "ng-case-view";
// папка для новых дел; сами дела находятся по свойству ng-case в любой папке (и в «Расследования», и в «Investigations»)
function caseFolder() { return L("Расследования", "Investigations"); }
const caseTypes = floraLazy(() => ({
  person:  { label: L("Человек", "Person"),          icon: "user",        glyph: "◉", color: "#8fe3a1", fields: [["fio", L("ФИО", "Full name")], ["alias", L("Псевдонимы", "Aliases")], ["born", L("Дата рождения", "Date of birth")], ["city", L("Город", "City")], ["role", L("Роль в деле", "Role in the case")]] },
  org:     { label: L("Организация", "Organization"), icon: "building-2",  glyph: "▣", color: "#7ab8ff", fields: [["name", L("Название", "Name")], ["reg", L("Рег. номер", "Registration number")], ["country", L("Страна", "Country")], ["site", L("Сайт", "Website")]] },
  account: { label: L("Аккаунт", "Account"),          icon: "at-sign",     glyph: "@", color: "#e59be0", fields: [["platform", L("Платформа", "Platform")], ["handle", L("Ник", "Username")], ["url", L("Ссылка", "Link")], ["uid", "ID"]] },
  email:   { label: L("Почта", "Email"),              icon: "mail",        glyph: "✉", color: "#f2c56b", fields: [["addr", L("Адрес", "Address")], ["provider", L("Сервис", "Provider")]] },
  phone:   { label: L("Телефон", "Phone"),            icon: "phone",       glyph: "☏", color: "#ff8a70", fields: [["num", L("Номер", "Number")], ["carrier", L("Оператор", "Carrier")], ["region", L("Регион", "Region")]] },
  domain:  { label: L("Домен", "Domain"),             icon: "globe",       glyph: "◎", color: "#9fe6dc", fields: [["host", L("Домен", "Domain")], ["registrar", L("Регистратор", "Registrar")], ["created", L("Создан", "Registered on")]] },
  ip:      { label: L("IP / сервер", "IP / server"),  icon: "server",      glyph: "▤", color: "#c6e07a", fields: [["ip", L("Адрес", "Address")], ["asn", "ASN"], ["geo", L("Гео", "Location")]] },
  place:   { label: L("Место", "Place"),              icon: "map-pin",     glyph: "⌖", color: "#d9b38c", fields: [["addr", L("Адрес", "Address")], ["coords", L("Координаты", "Coordinates")]] },
  vehicle: { label: L("Транспорт", "Vehicle"),        icon: "car",         glyph: "▶", color: "#a7b4c8", fields: [["model", L("Модель", "Model")], ["plate", L("Номер", "Plate number")], ["color", L("Цвет", "Color")]] },
  doc:     { label: L("Документ", "Document"),        icon: "file-text",   glyph: "▦", color: "#d8d2c4", fields: [["kind", L("Вид", "Type")], ["num", L("Номер", "Number")], ["date", L("Дата", "Date")]] },
}));
const caseConf = floraLazy(() => [["confirmed", L("подтверждено", "confirmed")], ["likely", L("вероятно", "likely")], ["unverified", L("не проверено", "unverified")]]);
// статус дела хранится как id; старые дела хранили русское слово — оно тоже понимается
const CASE_STATUS = ["open", "active", "paused", "closed"];
const CASE_STATUS_RU = ["открыто", "в работе", "на паузе", "закрыто"];
const CASE_STATUS_EN = ["open", "in progress", "paused", "closed"];
function caseStatusId(v) {
  const t = String(v == null ? "" : v).trim().toLowerCase();
  for (const list of [CASE_STATUS, CASE_STATUS_RU, CASE_STATUS_EN]) { const i = list.indexOf(t); if (i >= 0) return CASE_STATUS[i]; }
  return CASE_STATUS[0];
}
function caseStatusLabel(id) { const i = Math.max(0, CASE_STATUS.indexOf(caseStatusId(id))); return L(CASE_STATUS_RU[i], CASE_STATUS_EN[i]); }
// шкала оценки источников (как в разведке): надёжность источника A–F, достоверность сведений 1–6
const caseRel = floraLazy(() => ({
  A: L("полностью надёжен", "Completely reliable"), B: L("обычно надёжен", "Usually reliable"), C: L("довольно надёжен", "Fairly reliable"),
  D: L("обычно ненадёжен", "Not usually reliable"), E: L("ненадёжен", "Unreliable"), F: L("нельзя оценить", "Reliability cannot be judged"),
}));
const caseCred = floraLazy(() => ({
  1: L("подтверждено другими", "Confirmed by other sources"), 2: L("вероятно правда", "Probably true"), 3: L("возможно правда", "Possibly true"),
  4: L("сомнительно", "Doubtful"), 5: L("маловероятно", "Improbable"), 6: L("нельзя оценить", "Truth cannot be judged"),
}));
// подсказка к оценке: «A — полностью надёжен» / «A: Completely reliable»
function caseGradeTitle(k, text) { return k + L(" — ", ": ") + text; }

const P_OBJ = [["объект", "объекта", "объектов"], ["entity", "entities"]], P_LINK = [["связь", "связи", "связей"], ["link", "links"]];
const P_EV = [["событие", "события", "событий"], ["event", "events"]], P_SRC = [["источник", "источника", "источников"], ["source", "sources"]];
const P_CONF = [["подтверждено", "подтверждено", "подтверждено"], ["confirmed", "confirmed"]];
function uid() { return Math.random().toString(36).slice(2, 9); }
function todayIso() { const d = new Date(); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
function entityType(e) { const T = caseTypes(); return T[e && e.type] || T.doc; }
function entityName(e) {
  const t = entityType(e);
  for (const [k] of t.fields) if (e.fields && String(e.fields[k] || "").trim()) return String(e.fields[k]).trim();
  return L("без имени", "unnamed");
}
// номер дела из свойств заметки: «код» (старые и русские дела) или «code»
function caseFmCode(fm) { return fm ? (fm["код"] != null ? fm["код"] : fm["code"]) : null; }
function caseFmStatus(fm) { return caseStatusId(fm ? (fm["статус"] != null ? fm["статус"] : fm["status"]) : null); }

class CaseStore {
  constructor(app) { this.app = app; }
  isCase(file) {
    if (!file || file.extension !== "md") return false;
    const c = this.app.metadataCache.getFileCache && this.app.metadataCache.getFileCache(file);
    return !!(c && c.frontmatter && c.frontmatter["ng-case"]);
  }
  list() {
    return this.app.vault.getMarkdownFiles().filter((f) => this.isCase(f)).sort((a, b) => b.stat.mtime - a.stat.mtime);
  }
  async load(file) {
    const text = await this.app.vault.read(file);
    const m = /```ng-case\s*\n([\s\S]*?)\n```/.exec(text);
    if (!m) return null;
    try { return this.normalize(JSON.parse(m[1])); } catch { return null; }
  }
  normalize(d) {
    d = d || {};
    return {
      v: 1, code: d.code || "0001", title: d.title || L("Новое дело", "New case"), status: caseStatusId(d.status),
      created: d.created || todayIso(), summary: d.summary || "",
      entities: Array.isArray(d.entities) ? d.entities : [], links: Array.isArray(d.links) ? d.links : [],
      events: Array.isArray(d.events) ? d.events : [], sources: Array.isArray(d.sources) ? d.sources : [],
    };
  }
  render(d) {
    const byId = new Map(d.entities.map((e) => [e.id, e]));
    const CONF = caseConf();
    const conf = (c) => (CONF.find((x) => x[0] === c) || CONF[2])[1];
    const ru = FLORA_LANG === "ru";
    // сводка ниже — только для чтения человеком; данные дела берутся из блока ng-case
    const out = [];
    out.push("---", "ng-case: true");
    if (ru) out.push("код: \"" + d.code + "\"", "статус: " + caseStatusLabel(d.status), "создано: " + d.created);
    else out.push("code: \"" + d.code + "\"", "status: " + caseStatusLabel(d.status), "created: " + d.created);
    out.push("---", "");
    out.push(L("%% Это дело ведёт Flora. Меняйте его на доске «Расследование»: сводка ниже пересобирается автоматически. %%",
      "%% This case is managed by Flora. Edit it on the Investigation board: the summary below is rebuilt automatically. %%"), "");
    out.push("```ng-case", JSON.stringify(d, null, 1), "```", "");
    out.push("# " + d.title, "");
    if (d.summary) out.push("> " + d.summary.replace(/\n/g, "\n> "), "");
    if (d.entities.length) {
      out.push(L("## Объекты", "## Entities"));
      for (const e of d.entities) {
        const t = entityType(e);
        const extra = t.fields.map(([k, lab]) => (e.fields && e.fields[k] ? lab + ": " + e.fields[k] : "")).filter(Boolean).slice(1).join("; ");
        const note = e.note ? " _(" + e.note + ")_" : "";
        if (ru) out.push("- **" + entityName(e) + "** · " + t.label + " · " + conf(e.conf) + (extra ? " — " + extra : "") + note);
        else out.push("- **" + entityName(e) + "** (" + t.label + ", " + conf(e.conf) + ")" + (extra ? ". " + extra : "") + note);
      }
      out.push("");
    }
    if (d.links.length) {
      out.push(L("## Связи", "## Links"));
      for (const l of d.links) {
        const a = byId.get(l.a), b = byId.get(l.b);
        if (a && b) out.push("- " + entityName(a) + " → " + entityName(b) + (l.label ? L(" — «" + l.label + "»", ": \"" + l.label + "\"") : "") + " (" + conf(l.conf) + ")");
      }
      out.push("");
    }
    if (d.events.length) {
      out.push(L("## Хронология", "## Timeline"));
      for (const ev of d.events.slice().sort((x, y) => String(x.date).localeCompare(String(y.date)))) out.push("- " + (ev.date || L("без даты", "no date")) + L(" — ", ": ") + (ev.text || ""));
      out.push("");
    }
    if (d.sources.length) {
      out.push(L("## Источники", "## Sources"));
      for (const s of d.sources) out.push("- [" + s.rel + s.cred + "] " + (s.title || L("без названия", "untitled")) + (s.url ? L(" — ", ", ") + s.url : "") + (s.accessed ? " (" + s.accessed + ")" : ""));
      out.push("");
    }
    return out.join("\n");
  }
  async save(file, d) { const text = this.render(d); await this.app.vault.process(file, () => text); }
  async create() {
    let max = 0;
    for (const f of this.list()) { const c = this.app.metadataCache.getFileCache(f); const n = parseInt(caseFmCode(c && c.frontmatter), 10); if (n > max) max = n; }
    const code = String(max + 1).padStart(4, "0");
    const folder = obsidian.normalizePath(caseFolder()), name = L("Дело ", "Case ") + code;
    if (!this.app.vault.getAbstractFileByPath(folder)) await this.app.vault.createFolder(folder);
    let path = obsidian.normalizePath(folder + "/" + name + ".md"), i = 2;
    while (this.app.vault.getAbstractFileByPath(path)) path = obsidian.normalizePath(folder + "/" + name + " (" + i++ + ").md");
    const d = this.normalize({ code, title: name });
    return this.app.vault.create(path, this.render(d));
  }
}

class CaseView extends obsidian.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.store = plugin.cases;
    this.file = null; this.data = null; this.R = null;
  }
  getViewType() { return CASE_VIEW; }
  getDisplayText() { return this.data ? L("Дело ", "Case ") + this.data.code : L("Расследование", "Investigation"); }
  getIcon() { return "fingerprint"; }
  getState() { return { file: this.file ? this.file.path : null }; }
  async setState(state, result) {
    if (state && state.file) { const f = this.app.vault.getAbstractFileByPath(state.file); if (f) await this.openCase(f); }
    if (super.setState) return super.setState(state, result);
  }

  async onOpen() {
    const root = this.contentEl;
    root.empty ? root.empty() : (root.textContent = "");
    root.classList.add("ng-case-root");
    this.doc = root.ownerDocument || floraDoc();
    this.side = this.mk("aside", "ng-case-side", root);
    this.main = this.mk("main", "ng-case-main", root);
    this.renderSide();
    this.registerEvent(this.app.metadataCache.on("changed", (f) => { if (this.store.isCase(f)) { window.clearTimeout(this.sideT); this.sideT = window.setTimeout(() => this.renderSide(), 300); } }));
    this.registerEvent(this.app.vault.on("modify", (f) => {
      // файл дела поправили руками — перечитываем (свои записи пропускаем)
      if (this.file && f === this.file && Date.now() - (this.selfWrite || 0) > 1500 && !this.dirty) this.openCase(f);
    }));
    if (!this.file) {
      const first = this.store.list()[0];
      if (first) await this.openCase(first); else this.renderEmpty();
    }
  }
  async onClose() { if (this.R) { this.R.destroy(); this.R = null; } window.clearTimeout(this.saveT); if (this.dirty) await this.flush(); }

  mk(tag, cls, parent, text) {
    const e = this.doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  setIco(el, name, glyph) { if (typeof obsidian.setIcon === "function") obsidian.setIcon(el, name); else el.textContent = glyph || "•"; }
  input(parent, value, ph, onChange, cls) {
    const i = this.mk("input", "ng-case-input" + (cls ? " " + cls : ""), parent);
    i.type = "text"; i.value = value || ""; i.placeholder = ph || "";
    i.addEventListener("input", () => { onChange(i.value); this.changed(); });
    return i;
  }
  chips(parent, items, current, onPick, cls) {
    const row = this.mk("div", "ng-case-chips" + (cls ? " " + cls : ""), parent);
    for (const [val, label, title] of items) {
      const b = this.mk("button", "ng-case-chip", row, label);
      if (title) b.setAttribute("aria-label", title);
      b.dataset.val = val;
      if (val === current) b.classList.add("is-on");
      b.addEventListener("click", () => {
        for (const x of row.children) x.classList.toggle("is-on", x === b);
        onPick(val); this.changed();
      });
    }
    return row;
  }

  // ---------- сохранение ----------
  changed(structural) {
    this.dirty = true;
    window.clearTimeout(this.saveT);
    this.saveT = window.setTimeout(() => this.flush(), 700);
    window.clearTimeout(this.mapT);
    this.mapT = window.setTimeout(() => this.renderMap(), structural ? 0 : 500);
    this.renderStats();
  }
  async flush() {
    if (!this.dirty || !this.file || !this.data) return;
    this.dirty = false;
    this.selfWrite = Date.now();
    await this.store.save(this.file, this.data);
    this.renderSide();
  }

  async openCase(file) {
    if (this.dirty) await this.flush();
    const d = await this.store.load(file);
    if (!d) { new obsidian.Notice(L("В этой заметке нет данных дела", "This note has no case data")); return; }
    this.file = file; this.data = d;
    this.renderSide();
    this.renderMain();
    if (this.leaf.updateHeader) this.leaf.updateHeader();
  }
  async newCase() {
    const f = await this.store.create();
    await this.openCase(f);
  }

  // ---------- список дел ----------
  renderSide() {
    const s = this.side;
    if (!s) return;
    s.textContent = "";
    this.mk("div", "ng-case-side-title", s, L("Дела", "Cases"));
    const nb = this.mk("button", "ng-case-new", s);
    const nbi = this.mk("span", "ng-case-btn-ico", nb); this.setIco(nbi, "plus", "＋");
    this.mk("span", null, nb, L("Новое дело", "New case"));
    nb.addEventListener("click", () => this.newCase());
    const list = this.mk("div", "ng-case-list", s);
    for (const f of this.store.list()) {
      const c = this.app.metadataCache.getFileCache(f) || {};
      const fm = c.frontmatter || {};
      const b = this.mk("button", "ng-case-item" + (this.file && f.path === this.file.path ? " is-active" : ""), list);
      this.mk("span", "ng-case-item-code", b, L("Дело ", "Case ") + (caseFmCode(fm) || "—"));
      this.mk("span", "ng-case-item-title", b, (this.file && f.path === this.file.path && this.data ? this.data.title : f.basename));
      const st = caseFmStatus(fm);
      this.mk("span", "ng-case-item-status st-" + CASE_STATUS.indexOf(st), b, caseStatusLabel(st));
      b.addEventListener("click", () => this.openCase(f));
    }
  }
  renderEmpty() {
    const m = this.main;
    m.textContent = "";
    const box = this.mk("div", "ng-case-empty", m);
    const ei = this.mk("div", "ng-case-empty-icon", box); this.setIco(ei, "fingerprint", "⌖");
    this.mk("div", "ng-case-empty-title", box, L("Пока ни одного дела", "No cases yet"));
    this.mk("div", "ng-case-empty-text", box, L("Дело — это доска: объекты (люди, аккаунты, домены, места…), связи между ними, хронология и источники с оценкой надёжности. Хранится обычной заметкой в папке «" + caseFolder() + "».",
      "A case is a board: entities (people, accounts, domains, places and more), the links between them, a timeline, and sources rated for reliability. It is stored as a regular note in the \"" + caseFolder() + "\" folder."));
    const b = this.mk("button", "ng-case-cta", box, L("Создать первое дело", "Create the first case"));
    b.addEventListener("click", () => this.newCase());
  }

  // ---------- доска дела ----------
  renderMain() {
    const m = this.main, d = this.data;
    if (this.R) { this.R.destroy(); this.R = null; }
    m.textContent = "";
    const head = this.mk("header", "ng-case-head", m);
    this.mk("div", "ng-case-meta", head, L("Дело " + d.code + ", открыто " + d.created.split("-").reverse().join("."), "Case " + d.code + ", opened " + d.created));
    const title = this.input(head, d.title, L("Название дела", "Case title"), (v) => { d.title = v; }, "ng-case-title");
    title.addEventListener("change", () => this.renderSide());
    const sum = this.mk("textarea", "ng-case-summary", head);
    sum.value = d.summary; sum.placeholder = L("Суть дела: что известно, что ищем, гипотеза…", "What the case is about: what is known, what you are looking for, your hypothesis…"); sum.rows = 2;
    sum.addEventListener("input", () => { d.summary = sum.value; this.changed(); });
    const row = this.mk("div", "ng-case-head-row", head);
    this.chips(row, CASE_STATUS.map((s) => { const t = caseStatusLabel(s); return [s, t.charAt(0).toUpperCase() + t.slice(1)]; }), d.status, (v) => { d.status = v; window.setTimeout(() => this.renderSide(), 800); }, "ng-case-status ng-seg");
    this.statsEl = this.mk("div", "ng-case-stats", row);

    // карта связей — живая ткань
    const mapWrap = this.mk("section", "ng-case-map", m);
    const mapCanvas = this.mk("canvas", null, mapWrap);
    this.mapHint = this.mk("div", "ng-case-map-hint", mapWrap);
    this.R = new NG.NeuralRenderer(mapCanvas, {
      hud: false, labels: true, noWheel: true, pauseOffscreen: true, activity: 1.6, maxFitZoom: 1.8, maxFps: 30, renderScale: 1,
      onOpen: (n) => { const card = m.querySelector('[data-entity="' + n.id + '"]'); if (card) { card.scrollIntoView({ behavior: "smooth", block: "center" }); card.classList.add("is-flash"); window.setTimeout(() => card.classList.remove("is-flash"), 900); } },
    });

    this.sectionEntities(m);
    this.sectionLinks(m);
    this.sectionEvents(m);
    this.sectionSources(m);
    this.renderStats();
    this.renderMap();
  }

  section(parent, num, title, hint) {
    const sec = this.mk("section", "ng-case-sec", parent);
    const h = this.mk("div", "ng-case-sec-head", sec);
    this.mk("h2", "ng-case-sec-title", h, title);
    if (hint) this.mk("span", "ng-case-sec-hint", h, hint);
    return sec;
  }

  sectionEntities(m) {
    const d = this.data;
    const sec = this.entSec = this.section(m, "", L("Объекты", "Entities"), L("Люди, аккаунты, адреса и всё, что фигурирует в деле", "People, accounts, addresses and anything else that appears in the case"));
    const grid = this.mk("div", "ng-case-grid", sec);
    for (const e of d.entities) this.entityCard(grid, e);
    // выбор типа нового объекта
    const add = this.mk("div", "ng-case-add", sec);
    this.mk("span", "ng-case-add-label", add, L("Добавить", "Add"));
    for (const [type, t] of Object.entries(caseTypes())) {
      const b = this.mk("button", "ng-case-add-type", add);
      b.style.setProperty("--ng-c", t.color);
      const ic = this.mk("span", "ng-case-add-icon", b); this.setIco(ic, t.icon, t.glyph);
      this.mk("span", null, b, t.label);
      b.addEventListener("click", () => {
        const e = { id: uid(), type, fields: {}, conf: "unverified", note: "" };
        d.entities.push(e);
        const card = this.entityCard(grid, e);
        const first = card.querySelector("input"); if (first) first.focus();
        this.changed(true); this.refreshLinkSelects();
      });
    }
  }

  entityCard(grid, e) {
    const d = this.data;
    const t = entityType(e);
    const card = this.mk("div", "ng-case-card", grid);
    card.dataset.entity = e.id;
    card.style.setProperty("--ng-c", t.color);
    const top = this.mk("div", "ng-case-card-top", card);
    const ic = this.mk("span", "ng-case-card-icon", top); this.setIco(ic, t.icon, t.glyph);
    this.mk("span", "ng-case-card-type", top, t.label);
    const del = this.mk("button", "ng-case-del", top, "×");
    del.setAttribute("aria-label", L("Убрать объект", "Remove entity"));
    del.addEventListener("click", () => {
      d.entities = d.entities.filter((x) => x !== e);
      d.links = d.links.filter((l) => l.a !== e.id && l.b !== e.id);
      card.remove(); this.changed(true); this.rerenderLinks(); this.refreshLinkSelects();
    });
    const fields = this.mk("div", "ng-case-fields", card);
    t.fields.forEach(([k, label], i) => {
      const row = this.mk("label", "ng-case-field" + (i === 0 ? " is-main" : ""), fields);
      this.mk("span", "ng-case-field-label", row, label);
      this.input(row, e.fields[k], i === 0 ? label + "…" : "", (v) => { e.fields[k] = v; if (i === 0) this.refreshLinkSelects(true); });
    });
    const note = this.mk("textarea", "ng-case-note", card);
    note.placeholder = L("заметка, откуда известно…", "note: how you know this…"); note.rows = 1; note.value = e.note || "";
    note.addEventListener("input", () => { e.note = note.value; this.changed(); });
    this.chips(card, caseConf().map(([v, l]) => [v, l]), e.conf, (v) => { e.conf = v; card.dataset.conf = v; }, "ng-case-conf");
    card.dataset.conf = e.conf;
    return card;
  }

  sectionLinks(m) {
    const sec = this.linkSec = this.section(m, "", L("Связи", "Links"), L("Кто с кем и как связан", "Who is connected to whom, and how"));
    this.linkList = this.mk("div", "ng-case-links", sec);
    this.rerenderLinks();
    const add = this.mk("button", "ng-case-addrow", sec, L("Добавить связь", "Add link"));
    add.addEventListener("click", () => {
      const d = this.data;
      if (d.entities.length < 2) { new obsidian.Notice(L("Для связи нужно хотя бы два объекта", "A link needs at least two entities")); return; }
      d.links.push({ id: uid(), a: d.entities[0].id, b: d.entities[1].id, label: "", conf: "unverified" });
      this.rerenderLinks(); this.changed(true);
    });
  }
  rerenderLinks() {
    if (!this.linkList) return;
    const d = this.data;
    this.linkList.textContent = "";
    this.linkList.classList.toggle("is-empty", !d.links.length);
    if (!d.links.length) this.mk("div", "ng-case-none", this.linkList, L("Связей пока нет", "No links yet"));
    for (const l of d.links) {
      const row = this.mk("div", "ng-case-link", this.linkList);
      const sel = (val, on) => {
        const s = this.mk("select", "ng-case-select dropdown", row);
        s.dataset.role = "entity";
        this.fillSelect(s, val);
        s.addEventListener("change", () => { on(s.value); this.changed(true); });
        return s;
      };
      sel(l.a, (v) => { l.a = v; });
      this.mk("span", "ng-case-arrow", row, "—");
      this.input(row, l.label, L("как связаны: владелец, друг, звонил…", "how they are linked: owner, friend, called…"), (v) => { l.label = v; }, "ng-case-link-label");
      this.mk("span", "ng-case-arrow", row, "→");
      sel(l.b, (v) => { l.b = v; });
      this.chips(row, caseConf().map(([v, lab]) => [v, v === "unverified" ? "?" : v === "confirmed" ? "✓" : "≈", lab]), l.conf, (v) => { l.conf = v; }, "ng-case-conf mini");
      const del = this.mk("button", "ng-case-del", row, "×");
      del.addEventListener("click", () => { d.links = d.links.filter((x) => x !== l); this.rerenderLinks(); this.changed(true); });
    }
  }
  fillSelect(s, val) {
    s.textContent = "";
    for (const e of this.data.entities) {
      const o = this.doc.createElement("option");
      o.value = e.id; o.textContent = entityType(e).glyph + " " + entityName(e);
      if (e.id === val) o.selected = true;
      s.appendChild(o);
    }
  }
  refreshLinkSelects(namesOnly) {
    if (!this.linkList) return;
    for (const s of this.linkList.querySelectorAll('select[data-role="entity"]')) { const v = s.value; this.fillSelect(s, v); }
    if (!namesOnly) this.rerenderLinks();
  }

  sectionEvents(m) {
    const sec = this.section(m, "", L("Хронология", "Timeline"), L("Что и когда произошло", "What happened and when"));
    const list = this.mk("div", "ng-case-timeline", sec);
    const draw = () => {
      list.textContent = "";
      const d = this.data;
      if (!d.events.length) this.mk("div", "ng-case-none", list, L("Событий пока нет", "No events yet"));
      for (const ev of d.events) {
        const row = this.mk("div", "ng-case-event", list);
        this.mk("span", "ng-case-event-dot", row);
        const date = this.mk("input", "ng-case-input ng-case-date", row);
        date.type = "date"; date.value = ev.date || "";
        date.addEventListener("change", () => { ev.date = date.value; this.changed(); });
        this.input(row, ev.text, L("что произошло…", "what happened…"), (v) => { ev.text = v; }, "ng-case-event-text");
        const del = this.mk("button", "ng-case-del", row, "×");
        del.addEventListener("click", () => { d.events = d.events.filter((x) => x !== ev); draw(); this.changed(); });
      }
    };
    draw();
    const add = this.mk("button", "ng-case-addrow", sec, L("Добавить событие", "Add event"));
    add.addEventListener("click", () => { this.data.events.push({ id: uid(), date: todayIso(), text: "" }); draw(); this.changed(); const inp = list.querySelectorAll(".ng-case-event-text"); if (inp.length) inp[inp.length - 1].focus(); });
  }

  sectionSources(m) {
    const sec = this.section(m, "", L("Источники", "Sources"), L("Откуда сведения и насколько им верить", "Where the information comes from and how much to trust it"));
    const list = this.mk("div", "ng-case-sources", sec);
    const draw = () => {
      list.textContent = "";
      const d = this.data;
      if (!d.sources.length) this.mk("div", "ng-case-none", list, L("Источников пока нет", "No sources yet"));
      for (const s of d.sources) {
        const card = this.mk("div", "ng-case-source", list);
        const grade = this.mk("div", "ng-case-grade", card, s.rel + s.cred);
        grade.dataset.rel = s.rel;
        const body = this.mk("div", "ng-case-source-body", card);
        this.input(body, s.title, L("название источника", "source name"), (v) => { s.title = v; }, "ng-case-source-title");
        this.input(body, s.url, L("ссылка или где лежит", "link or where it is kept"), (v) => { s.url = v; }, "ng-case-source-url");
        const scales = this.mk("div", "ng-case-scales", body);
        this.mk("span", "ng-case-scale-label", scales, L("Надёжность", "Reliability"));
        const REL = caseRel(), CRED = caseCred();
        this.chips(scales, Object.keys(REL).map((k) => [k, k, caseGradeTitle(k, REL[k])]), s.rel, (v) => { s.rel = v; grade.textContent = s.rel + s.cred; grade.dataset.rel = v; }, "ng-case-scale");
        this.mk("span", "ng-case-scale-label", scales, L("Достоверность", "Credibility"));
        this.chips(scales, Object.keys(CRED).map((k) => [k, k, caseGradeTitle(k, CRED[k])]), s.cred, (v) => { s.cred = v; grade.textContent = s.rel + s.cred; }, "ng-case-scale");
        const del = this.mk("button", "ng-case-del", card, "×");
        del.addEventListener("click", () => { d.sources = d.sources.filter((x) => x !== s); draw(); this.changed(); });
      }
    };
    draw();
    const add = this.mk("button", "ng-case-addrow", sec, L("Добавить источник", "Add source"));
    add.addEventListener("click", () => { this.data.sources.push({ id: uid(), title: "", url: "", rel: "F", cred: "6", accessed: todayIso() }); draw(); this.changed(); });
  }

  renderStats() {
    if (!this.statsEl || !this.data) return;
    const d = this.data;
    const conf = d.entities.filter((e) => e.conf === "confirmed").length;
    this.statsEl.textContent = "";
    for (const [n, f] of [[d.entities.length, P_OBJ], [conf, P_CONF], [d.links.length, P_LINK], [d.events.length, P_EV], [d.sources.length, P_SRC]]) {
      const c = this.mk("span", "ng-case-stat", this.statsEl);
      this.mk("b", null, c, String(n));
      this.mk("span", null, c, " " + plural(n, f[0], f[1]));
    }
  }

  renderMap() {
    if (!this.R || !this.data) return;
    const d = this.data;
    const ids = new Set(d.entities.map((e) => e.id));
    const edges = d.links.filter((l) => ids.has(l.a) && ids.has(l.b) && l.a !== l.b).map((l) => ({ a: l.a, b: l.b, w: l.conf === "confirmed" ? 3 : l.conf === "likely" ? 2 : 1 }));
    const deg = {};
    for (const e of edges) { deg[e.a] = (deg[e.a] || 0) + 1; deg[e.b] = (deg[e.b] || 0) + 1; }
    const nodes = d.entities.map((e) => {
      const t = entityType(e);
      return { id: e.id, kind: e.type === "person" || e.type === "org" ? "note" : "card", label: entityName(e), group: e.type, color: t.color, deg: deg[e.id] || 0, path: e.id };
    });
    this.R.setData({ nodes, edges, groups: [] });
    this.mapHint.textContent = nodes.length ? L("Карта связей. Нажмите на клетку, чтобы перейти к карточке", "Link map. Click a cell to jump to its card") : L("Карта появится, когда вы добавите объекты", "The map appears once you add entities");
  }
}

/** Карточка дела внутри самой заметки (блок ```ng-case```) */
function renderCaseBlock(plugin, src, el, ctx) {
  let d;
  try { d = plugin.cases.normalize(JSON.parse(src)); } catch { el.textContent = L("Данные дела повреждены", "The case data is damaged"); return; }
  const doc = el.ownerDocument || floraDoc();
  const mk = (tag, cls, parent, text) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; parent.appendChild(e); return e; };
  const box = mk("div", "ng-case-block", el);
  mk("div", "ng-case-block-meta", box, L("Дело ", "Case ") + d.code + ", " + caseStatusLabel(d.status));
  mk("div", "ng-case-block-title", box, d.title);
  const stats = mk("div", "ng-case-block-stats", box);
  for (const [n, f] of [[d.entities.length, P_OBJ], [d.links.length, P_LINK], [d.events.length, P_EV], [d.sources.length, P_SRC]]) {
    const s = mk("span", "ng-case-stat", stats); mk("b", null, s, String(n)); mk("span", null, s, " " + plural(n, f[0], f[1]));
  }
  const types = mk("div", "ng-case-block-types", box);
  for (const e of d.entities.slice(0, 18)) {
    const t = entityType(e);
    const chip = mk("span", "ng-case-block-chip", types, entityName(e));
    chip.style.setProperty("--ng-c", t.color);
  }
  const b = mk("button", "ng-case-cta", box, L("Открыть доску дела", "Open the case board"));
  b.addEventListener("click", () => plugin.openCaseBoard(ctx && ctx.sourcePath));
}

/* ------------------------------------------------------------------ */
/* Flora AI: проекты, которые вы делаете с ИИ                          */
/* Читает истории Claude Code и Codex на этом компьютере и собирает     */
/* из них проекты: по папкам, где шла работа, и по памяти Claude.       */
/* Ничего не отправляет в сеть. Сохраняет только названия, даты, папки. */
/* ------------------------------------------------------------------ */
const FloraAI = (function () {
  "use strict";
  let N = null;
  // fs/os/path есть только в настольном Obsidian; на телефоне раздел просто недоступен
  function nodeApi() {
    if (N) return N;
    try { N = { fs: require("fs"), path: require("path"), os: require("os") }; } catch { N = false; }
    return N;
  }
  const available = () => !!nodeApi();

  const AIS = {
    claude: { name: "Claude Code", color: "#f0a57c", icon: "sparkles" },
    codex: { name: "Codex", color: "#8fd1ff", icon: "terminal-square" },
  };

  /* ---------- где лежат истории ---------- */
  function homeDir() { const n = nodeApi(); return n ? n.os.homedir() : ""; }
  function env(k) { try { return (typeof process !== "undefined" && process.env && process.env[k]) || ""; } catch { return ""; } }
  function defaultRoots() {
    const n = nodeApi(); if (!n) return [];
    const h = homeDir();
    return [
      { ai: "claude", dir: env("CLAUDE_CONFIG_DIR") || n.path.join(h, ".claude"), own: true },
      { ai: "codex", dir: env("CODEX_HOME") || n.path.join(h, ".codex"), own: true },
    ];
  }
  async function isDir(p) { try { return (await nodeApi().fs.promises.stat(p)).isDirectory(); } catch { return false; } }
  async function ls(p) { try { return await nodeApi().fs.promises.readdir(p, { withFileTypes: true }); } catch { return []; } }
  async function walk(dir, test, out, depth) {
    if (depth < 0) return out;
    for (const e of await ls(dir)) {
      const p = nodeApi().path.join(dir, e.name);
      if (e.isDirectory()) { if (e.name !== "node_modules" && e.name !== ".git" && e.name !== "subagents") await walk(p, test, out, depth - 1); }
      else if (test(e.name, p)) out.push(p);
    }
    return out;
  }
  /** Папка, добавленная вручную: определяем, чья это история. */
  async function sniff(dir) {
    const path = nodeApi().path;
    if (await isDir(path.join(dir, "projects"))) return "claude";
    if (await isDir(path.join(dir, "sessions"))) return "codex";
    const base = path.basename(dir).toLowerCase();
    if (base === "projects" || base.includes("claude")) return "claude";
    if (base === "sessions" || base.includes("codex")) return "codex";
    return null;
  }
  /** Файлы одного источника: сессии и память. */
  async function filesOf(src) {
    const path = nodeApi().path, d = src.dir;
    if (src.ai === "claude") {
      const proj = (await isDir(path.join(d, "projects"))) ? path.join(d, "projects") : d;
      const sessions = [], memory = [];
      for (const e of await ls(proj)) {
        if (!e.isDirectory()) continue;
        const pd = path.join(proj, e.name);
        for (const f of await ls(pd)) if (f.isFile() && f.name.endsWith(".jsonl")) sessions.push(path.join(pd, f.name));
        for (const f of await ls(path.join(pd, "memory"))) if (f.isFile() && f.name.endsWith(".md") && f.name !== "MEMORY.md") memory.push(path.join(pd, "memory", f.name));
      }
      return { sessions, memory };
    }
    const base = (await isDir(path.join(d, "sessions"))) ? d : path.dirname(d);
    const sessions = [];
    for (const sub of ["sessions", "archived_sessions"]) await walk(path.join(base, sub), (n) => n.endsWith(".jsonl"), sessions, 5);
    return { sessions, memory: [], index: path.join(base, "session_index.jsonl"), history: path.join(base, "history.jsonl") };
  }
  /** Что найдено у каждого ИИ — для стартового экрана. */
  async function detect(extra) {
    const out = {};
    for (const k in AIS) out[k] = { ai: k, sources: [], sessions: 0, memory: 0, bytes: 0 };
    const roots = defaultRoots().concat((extra || []).map((x) => ({ ai: x.ai, dir: x.dir, own: false })));
    for (const r of roots) {
      if (!r.ai || !out[r.ai] || !(await isDir(r.dir))) continue;
      const f = await filesOf(r);
      let bytes = 0;
      for (const p of f.sessions) { try { bytes += (await nodeApi().fs.promises.stat(p)).size; } catch { /* файл исчез */ } }
      out[r.ai].sources.push({ dir: r.dir, own: r.own, sessions: f.sessions.length, memory: f.memory.length });
      out[r.ai].sessions += f.sessions.length; out[r.ai].memory += f.memory.length; out[r.ai].bytes += bytes;
    }
    return out;
  }

  /* ---------- путь → проект ---------- */
  // папки-«контейнеры»: проект — первая папка внутри них
  const CONTAINERS = new Set(["desktop", "рабочий стол", "documents", "документы", "downloads", "загрузки", "projects", "проекты", "project", "проект",
    "repos", "repositories", "repo", "code", "dev", "src", "source", "work", "работа", "github", "git", "gitlab", "workspace", "workspaces", "sites", "www",
    "games", "игры", "onedrive", "dropbox", "yandex.disk", "яндекс.диск", "google drive", "mega", "files", "файлы"]);
  const FILEISH = /\.[A-Za-z0-9]{1,9}$/;
  // папки программ и медиатеки, а не проекты
  const NOT_PROJECT = /^(appdata|library|snap|go|bin|opt|sdk|android|miniconda3|anaconda3|applications|unity|unity hub|unityhub|blender|godot|steam|steamlibrary|epic games|videos|видео|pictures|изображения|music|музыка|public|общедоступные|шаблоны|templates)$/i;
  function splitPath(raw) {
    let p = String(raw || "").trim().replace(/^file:\/\//, "");
    if (!p) return null;
    if (p[0] === "~") { const h = homeDir(); if (!h) return null; p = h + p.slice(1); }
    p = p.replace(/\\+/g, "/");
    const win = /^[A-Za-z]:\//.test(p);
    if (!win && p[0] !== "/") return null;
    return { win, segs: p.split("/").filter((s) => s && s !== ".") };
  }
  /**
   * Корень проекта для пути, или null. { key, name, path }
   * key — нормализованный, для сравнения; path — как показать человеку.
   */
  function rootOf(raw, isFile) {
    const sp = splitPath(raw);
    if (!sp) return null;
    const s = sp.segs;
    if (s.some((x) => x === "..")) return null;
    let base = -1;
    const lo = (i) => (s[i] || "").toLowerCase();
    if (sp.win) {
      if (lo(1) === "users" && s[2]) base = 3;
      else if (lo(0) !== "c:") base = 1;            // D:/проект
      else return null;
    } else if ((lo(0) === "home" || lo(0) === "users") && s[1]) base = 2;
    else if (lo(0) === "root") base = 1;
    else if (lo(0) === "mnt" && s[1]) base = 2;
    else if (lo(0) === "media" && s[2]) base = 3;
    else if (lo(0) === "run" && lo(1) === "media" && s[3]) base = 4;
    else if (lo(0) === "srv" || lo(0) === "data") base = 1;
    else return null;
    const rest = s.slice(base);
    if (!rest.length) return null;
    if (rest[0][0] === "." || NOT_PROJECT.test(rest[0])) return null;
    let i = 0;
    while (i < rest.length - 1 && CONTAINERS.has(rest[i].toLowerCase())) i++;
    if (CONTAINERS.has(rest[i].toLowerCase()) && i === rest.length - 1) return null;
    // хвост из текста: «prototype:», «NewGame —»
    rest[i] = rest[i].replace(/[\s:;,.!?—–-]+$/, "");
    const name = rest[i];
    if (!name) return null;
    if (name[0] === "." || NOT_PROJECT.test(name) || /^(node_modules|\$recycle\.bin|tmp|temp)$/i.test(name)) return null;
    if (i === rest.length - 1 && (isFile || FILEISH.test(name))) return null;  // файл прямо на рабочем столе — не проект
    const parts = s.slice(0, base).concat(rest.slice(0, i + 1));
    const path = sp.win ? parts.join("\\") : "/" + parts.join("/");
    return { key: (sp.win ? "w:" : "u:") + parts.join("/").toLowerCase(), name, path };
  }

  // пути внутри команд и кода: в кавычках или без (с экранированными пробелами)
  const PATH_RE = /(["'\x60])((?:~\/|\/|[A-Za-z]:[\\\/])[^"'\x60\n]{1,260}?)\1|(?:^|[\s=(:,])((?:~\/|\/(?:home|Users|mnt|media|run\/media|root)\/|[A-Za-z]:[\\\/])(?:\\ |[^\s"'\x60;|&<>(),])+)/g;
  function pathsIn(text, max) {
    const out = [];
    if (!text || text.length > 400000) return out;
    PATH_RE.lastIndex = 0;
    let m;
    while ((m = PATH_RE.exec(text)) && out.length < (max || 40)) out.push(m[2] || m[3].replace(/\\ /g, " "));
    return out;
  }

  /* ---------- чем делали проект ---------- */
  const STACK = [
    ["blender", "Blender", /blender|\.blend\b|\bbpy\b/i],
    ["unity", "Unity", /unity|\.unity\b|\.prefab\b|\.cs\b/i],
    ["godot", "Godot", /godot|\.gd\b|\.tscn\b|\.tres\b/i],
    ["roblox", "Roblox", /roblox|\.luau?\b|\.rbxl/i],
    ["unreal", "Unreal", /unreal|\.uproject\b|\.uasset\b/i],
    ["minecraft", "Minecraft", /minecraft|neoforge|forge-?1\.|mods\.toml|fabric\.mod|gradle|\.java\b/i],
    ["web", "Web", /\.(html?|css|tsx?|jsx|vue|svelte)\b|\bnpm |\bvite\b|package\.json/i],
    ["python", "Python", /\.py\b|\bpython3?\b|\bpip\b/i],
    ["obsidian", "Obsidian", /obsidian|\.canvas\b/i],
    ["video", () => L("Видео", "Video"), /ffmpeg|\.mp4\b|\.mov\b|hyperframes|remotion|davinci/i],
    ["image", () => L("Картинки", "Images"), /imagegen|image_gen|generate_image|higgsfield|unsplash|\.psd\b/i],
    ["mods", () => L("Моды", "Mods"), /\bmods\b|modpack|7dtd|7 days|zomboid|steam ?workshop/i],
  ];
  const GENERIC = new Set(["python", "web"]);
  const stackName = (id) => { const s = STACK.find((x) => x[0] === id); return s ? (typeof s[1] === "function" ? s[1]() : s[1]) : id; };
  function tagStack(text, into, w) {
    if (!text) return;
    const t = text.length > 4000 ? text.slice(0, 4000) : text;
    // общие (Python, веб) весят меньше: они есть почти везде, а проект «про» движок или редактор
    for (const s of STACK) if (s[2].test(t)) into[s[0]] = (into[s[0]] || 0) + (w || 1) * (GENERIC.has(s[0]) ? 0.4 : 1);
  }

  /* ---------- чтение jsonl построчно, без лишних копий ---------- */
  async function eachLine(file, fn) {
    const fs = nodeApi().fs;
    const fh = await fs.promises.open(file, "r");
    const CH = 1 << 22, buf = Buffer.allocUnsafe(CH);
    let carry = null, pos = 0;
    try {
      for (;;) {
        const { bytesRead } = await fh.read(buf, 0, CH, pos);
        if (!bytesRead) break;
        pos += bytesRead;
        let chunk = buf.subarray(0, bytesRead);
        if (carry) { chunk = Buffer.concat([carry, chunk]); carry = null; }
        let s = 0, i;
        while ((i = chunk.indexOf(10, s)) >= 0) { if (i > s) fn(chunk, s, i); s = i + 1; }
        if (s < chunk.length) carry = Buffer.from(chunk.subarray(s));
      }
      if (carry && carry.length) fn(carry, 0, carry.length);
    } finally { await fh.close(); }
  }
  const unq = (s) => { try { return JSON.parse('"' + s + '"'); } catch { return s; } };
  const lastStr = (text, key) => {
    const k = '"' + key + '":"', i = text.lastIndexOf(k);
    if (i < 0) return null;
    const m = /^((?:[^"\\]|\\.)*)"/.exec(text.slice(i + k.length, i + k.length + 2000));
    return m ? unq(m[1]) : null;
  };
  const firstStr = (text, key) => {
    const m = new RegExp('"' + key + '":"((?:[^"\\\\]|\\\\.)*)"').exec(text);
    return m ? unq(m[1]) : null;
  };
  // строка в окне: целиком, если она небольшая, иначе только начало и конец (метаданные там)
  function window_(buf, s, e, limit) {
    if (e - s <= limit) return { text: buf.toString("utf8", s, e), whole: true };
    return { text: buf.toString("utf8", s, s + 1500) + "\n" + buf.toString("utf8", e - 5000, e), whole: false };
  }
  function cleanTitle(t) {
    t = String(t || "").replace(/\s+/g, " ").trim()
      // ключи и токены, вставленные в чат, не попадают ни в граф, ни в кэш
      .replace(/\b(?:sk|pk|rk|ghp|gho|ghs|github_pat|xox[abpr]|AIza|ya29|glpat)[-_A-Za-z0-9]{6,}/g, "•••")
      .replace(/\b[A-Za-z0-9+_-]{28,}={0,2}/g, "•••").replace(/\b[a-f0-9]{16,}\b/gi, "•••");
    if (!t || t[0] === "<" || /^(#|caveat:|\[request interrupted|\[image|this session is being continued|base directory for this skill)/i.test(t)) return "";
    return t.length > 90 ? t.slice(0, 89) + "…" : t;
  }

  function newSession(ai, id, file) { return { ai, id, file, title: "", t0: 0, t1: 0, prompts: 0, tools: 0, roots: {}, names: {}, stack: {}, days: {} }; }
  function touch(S, raw, w, isFile) {
    const r = rootOf(raw, isFile);
    if (!r) return;
    S.roots[r.key] = (S.roots[r.key] || 0) + w;
    if (!S.names[r.key]) S.names[r.key] = [r.name, r.path];
    tagStack(raw, S.stack, w * 0.5);
  }
  function stamp(S, ts) {
    const t = Date.parse(ts);
    if (!(t > 0)) return;
    if (!S.t0 || t < S.t0) S.t0 = t;
    if (t > S.t1) S.t1 = t;
    const d = new Date(t), k = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
    S.days[k] = 1;
  }

  /* Claude Code: ~/.claude/projects/<папка>/<сессия>.jsonl */
  async function readClaude(file) {
    const S = newSession("claude", nodeApi().path.basename(file, ".jsonl"), file);
    let cwdSeen = 0, lastCwd = null, fallback = "";
    await eachLine(file, (buf, s, e) => {
      const head = buf.toString("utf8", s, Math.min(e, s + 400));
      const tm = /"type":"([a-z-]+)"/.exec(head);
      const type = tm ? tm[1] : "";
      if (type === "ai-title" || type === "summary") {
        if (e - s > 20000) return;
        try { const o = JSON.parse(buf.toString("utf8", s, e)); const t = cleanTitle(o.aiTitle || o.summary); if (t) S.title = t; } catch { /* битая строка */ }
        return;
      }
      if (type !== "user" && type !== "assistant") return;
      if (/"isSidechain":true/.test(head)) return;
      const W = window_(buf, s, e, type === "assistant" ? 3000000 : 200000);
      const ts = lastStr(W.text, "timestamp");
      if (ts) stamp(S, ts);
      const cwd = lastStr(W.text, "cwd");
      if (cwd && (cwd !== lastCwd || cwdSeen++ % 8 === 0)) { touch(S, cwd, 0.5, false); lastCwd = cwd; if (!S.cwd) S.cwd = cwd; }
      if (!W.whole) return;
      if (type === "user") {
        if (W.text.indexOf('"tool_result"') >= 0) return;
        let o; try { o = JSON.parse(W.text); } catch { return; }
        const c = o.message && o.message.content;
        const txt = typeof c === "string" ? c : Array.isArray(c) ? (c.find((b) => b && b.type === "text") || {}).text : "";
        const t = cleanTitle(txt);
        if (t) { S.prompts++; if (!fallback || (fallback.length < 15 && t.length >= 15 && S.prompts <= 5)) fallback = t; }
        return;
      }
      if (W.text.indexOf('"tool_use"') < 0) return;
      let o; try { o = JSON.parse(W.text); } catch { return; }
      const c = (o.message && o.message.content) || [];
      if (!Array.isArray(c)) return;
      for (const b of c) {
        if (!b || b.type !== "tool_use") continue;
        const name = String(b.name || ""), inp = b.input || {};
        S.tools++;
        tagStack(name, S.stack, 1);
        const writes = /^(Edit|Write|MultiEdit|NotebookEdit)$/.test(name);
        for (const k of ["file_path", "notebook_path", "path"]) if (typeof inp[k] === "string") touch(S, inp[k], writes ? 3 : 1, k !== "path");
        for (const k of ["command", "code", "script", "pattern"]) if (typeof inp[k] === "string") { for (const p of pathsIn(inp[k], 20)) touch(S, p, 1, false); tagStack(inp[k], S.stack, 0.3); }
      }
    });
    if (!S.title) S.title = fallback;
    return S;
  }

  /* Codex: ~/.codex/sessions/ГГГГ/ММ/ДД/rollout-…-<id>.jsonl */
  async function readCodex(file, titles) {
    const base = nodeApi().path.basename(file, ".jsonl");
    const idm = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.exec(base);
    const S = newSession("codex", idm ? idm[1] : base, file);
    let fallback = "", exec = false;
    await eachLine(file, (buf, s, e) => {
      const head = buf.toString("utf8", s, Math.min(e, s + 300));
      const ts = /"timestamp":"([^"]+)"/.exec(head);
      const tm = /"type":"([a-z_]+)"/.exec(head);
      const type = tm ? tm[1] : "";
      if (type === "session_meta") {
        const W = window_(buf, s, e, 2000000);
        const id = firstStr(W.text, "id"); if (id && !idm) S.id = id;
        const cwd = firstStr(W.text, "cwd"); if (cwd) { touch(S, cwd, 2, false); S.cwd = S.cwd || cwd; }   // у Codex папка работы задана явно
        if (/"originator":"codex_exec"/.test(W.text) && /\/tmp\/|\\Temp\\/.test(cwd || "")) exec = true;
        if (ts) stamp(S, ts[1]);
        return;
      }
      if (ts && (type === "response_item" || type === "event_msg")) stamp(S, ts[1]);
      if (type === "turn_context") { const W = window_(buf, s, e, 400000); const cwd = firstStr(W.text, "cwd"); if (cwd) touch(S, cwd, 0.5, false); return; }
      if (type !== "response_item") return;
      const W = window_(buf, s, e, 2000000);
      if (!W.whole) return;
      const pt = /"payload":\{"type":"([a-z_]+)"/.exec(W.text.slice(0, 600));
      const ptype = pt ? pt[1] : "";
      if (ptype === "message" && /"role":"user"/.test(W.text.slice(0, 800))) {
        let o; try { o = JSON.parse(W.text); } catch { return; }
        const c = (o.payload && o.payload.content) || [];
        // первый блок — служебный <environment_context>, сама просьба дальше
        for (const b of Array.isArray(c) ? c : []) {
          if (!b || (b.type !== "input_text" && b.type !== "text")) continue;
          const t = cleanTitle(b.text);
          if (t) { S.prompts++; if (!fallback) fallback = t; break; }
        }
        return;
      }
      if (ptype !== "custom_tool_call" && ptype !== "function_call" && ptype !== "local_shell_call") return;
      let o; try { o = JSON.parse(W.text); } catch { return; }
      const p = o.payload || {};
      const body = String(p.input || p.arguments || (p.action && JSON.stringify(p.action)) || "");
      S.tools++;
      tagStack(String(p.name || ""), S.stack, 1);
      for (const m of body.matchAll(/\*\*\* (?:Add|Update|Delete) File: ([^\n]+)/g)) touch(S, m[1].trim(), 3, true);
      for (const q of pathsIn(body, 20)) touch(S, q, 1, false);
      tagStack(body, S.stack, 0.3);
    });
    S.title = (titles && titles.get(S.id)) || fallback || S.title;
    if (exec) S.delegated = true;   // Codex, запущенный другим ИИ во временной папке
    return S;
  }
  async function codexTitles(f) {
    const map = new Map();
    for (const p of [f.history, f.index]) {
      try {
        await eachLine(p, (buf, s, e) => {
          if (e - s > 20000) return;
          try {
            const o = JSON.parse(buf.toString("utf8", s, e));
            if (o.thread_name && o.id) map.set(o.id, cleanTitle(o.thread_name));            // index: имя треда важнее
            else if (o.session_id && o.text && !map.has(o.session_id)) map.set(o.session_id, cleanTitle(o.text));
          } catch { /* битая строка */ }
        });
      } catch { /* файла нет */ }
    }
    return map;
  }

  /* память Claude: заметки с name / description и ссылками [[...]] */
  async function readMemory(file) {
    const n = nodeApi();
    let text = "";
    try { text = await n.fs.promises.readFile(file, "utf8"); } catch { return null; }
    const fm = /^---\n([\s\S]*?)\n---\n?/.exec(text);
    const get = (k) => { const m = fm && new RegExp("^" + k + ":\\s*(.*)$", "m").exec(fm[1]); return m ? m[1].trim().replace(/^["']|["']$/g, "") : ""; };
    const body = fm ? text.slice(fm[0].length) : text;
    const name = get("name") || n.path.basename(file, ".md");
    const M = { name, file, desc: get("description"), type: get("type"), roots: {}, names: {}, links: [], stack: {}, t: 0 };
    try { M.t = (await n.fs.promises.stat(file)).mtimeMs; } catch { /* нет даты */ }
    for (const m of body.matchAll(/\[\[([^\]|#]+)/g)) M.links.push(m[1].trim());
    const paths = [];
    for (const m of body.matchAll(/\x60([^\x60\n]{2,260})\x60/g)) if (/^(~\/|\/|[A-Za-z]:[\\\/])/.test(m[1].trim())) paths.push(m[1].trim());
    // путь Windows с пробелами в тексте: обрезаем там, где дальше уже пояснение
    for (const m of body.matchAll(/(?:^|[\s(])([A-Za-z]:\\[^\n\x60"'(),;]{2,200})/g)) paths.push(m[1].split(/\s[—–-]\s|:\s|\.\s|\s\(|\s(?:—|–)/)[0].trim());
    for (const p of paths.concat(pathsIn(body, 30))) {
      const r = rootOf(p.replace(/[.\s]+$/, ""), false);
      if (!r) continue;
      M.roots[r.key] = (M.roots[r.key] || 0) + 1;
      M.names[r.key] = M.names[r.key] || [r.name, r.path];
    }
    tagStack(M.desc + " " + body.slice(0, 3000), M.stack, 0.5);
    return M;
  }

  /* ---------- синхронизация ---------- */
  /**
   * opts: { ais: ["claude","codex"], extra: [{ai, dir}], cache: {files:{}} , onProgress(done,total,label), alive() }
   * Возвращает { sessions, memories, cache } — кэш по размеру и дате файла, чтобы повторная синхронизация была быстрой.
   */
  async function sync(opts) {
    const fs = nodeApi().fs;
    const want = new Set(opts.ais || Object.keys(AIS));
    const roots = defaultRoots().concat((opts.extra || []).map((x) => ({ ai: x.ai, dir: x.dir })));
    const jobs = [];
    for (const r of roots) {
      if (!want.has(r.ai) || !(await isDir(r.dir))) continue;
      const f = await filesOf(r);
      const titles = r.ai === "codex" ? await codexTitles(f) : null;
      for (const p of f.sessions) jobs.push({ kind: r.ai, p, titles });
      for (const p of f.memory) jobs.push({ kind: "memory", p });
    }
    const old = (opts.cache && opts.cache.files) || {}, files = {};
    const sessions = [], memories = [];
    let done = 0;
    const seen = new Set();
    for (const j of jobs) {
      if (opts.alive && !opts.alive()) return null;
      if (seen.has(j.p)) continue;
      seen.add(j.p);
      let st; try { st = await fs.promises.stat(j.p); } catch { continue; }
      const sig = st.size + ":" + Math.round(st.mtimeMs);
      let rec = old[j.p] && old[j.p].sig === sig ? old[j.p].rec : null;
      if (!rec) {
        try { rec = j.kind === "memory" ? await readMemory(j.p) : j.kind === "claude" ? await readClaude(j.p) : await readCodex(j.p, j.titles); }
        catch (e) { console.warn("Flora AI:", j.p, e); rec = null; }
      } else if (j.kind === "codex" && j.titles && j.titles.get(rec.id)) rec.title = j.titles.get(rec.id);
      if (rec) { files[j.p] = { sig, rec }; (j.kind === "memory" ? memories : sessions).push(rec); }
      done++;
      if (opts.onProgress && (done % 3 === 0 || done === jobs.length)) {
        opts.onProgress(done, jobs.length, j.kind);
        await new Promise((r) => window.setTimeout(r, 0));
      }
    }
    return { sessions, memories, cache: { files, at: Date.now() } };
  }

  /* ---------- проекты из сессий и памяти ---------- */
  function words(s) { return String(s).toLowerCase().match(/[\p{L}\p{N}]+/gu) || []; }
  const STOP = new Set(["project", "проект", "game", "игра", "the", "and", "new", "test", "for", "мод", "mod", "app", "site", "сайт"]);
  function build(data) {
    const projects = new Map();
    const ensure = (key, nm) => {
      let p = projects.get(key);
      if (!p) projects.set(key, (p = { key, name: nm[0], path: nm[1], ais: {}, sessions: [], memories: [], t0: 0, t1: 0, w: 0, stack: {}, days: {}, prompts: 0 }));
      return p;
    };
    const loose = [];
    for (const S of data.sessions) {
      if (S.delegated) { S.projects = []; continue; }
      const keys = Object.keys(S.roots);
      const tot = keys.reduce((a, k) => a + S.roots[k], 0);
      const best = keys.sort((a, b) => S.roots[b] - S.roots[a]);
      // проект сессии — папки, где шла заметная доля работы
      S.projects = best.filter((k, i) => (i === 0 && S.roots[k] >= 1.5) || (S.roots[k] / tot >= 0.2 && S.roots[k] >= 2));
      if (!S.projects.length) {
        // чат без папки проекта (временная папка, домашняя): если в нём шла настоящая работа — это отдельный проект
        if (S.title && (S.prompts >= 5 || S.tools >= 15)) {
          const k = "chat:" + S.ai + ":" + S.id;
          S.roots[k] = 1; S.names[k] = [S.title.length > 40 ? S.title.slice(0, 39) + "…" : S.title, ""];
          S.projects = [k];
        } else { loose.push(S); continue; }
      }
      const tot2 = keys.reduce((a, k) => a + S.roots[k], 0) || 1;
      for (const k of S.projects) {
        const p = ensure(k, S.names[k]);
        if (k.startsWith("chat:")) p.chat = true;
        p.sessions.push(S); p.ais[S.ai] = (p.ais[S.ai] || 0) + 1;
        p.w += S.roots[k] / tot2; p.prompts += S.prompts;
        if (S.t0 && (!p.t0 || S.t0 < p.t0)) p.t0 = S.t0;
        if (S.t1 > p.t1) p.t1 = S.t1;
        for (const s in S.stack) p.stack[s] = (p.stack[s] || 0) + S.stack[s] * (S.roots[k] / tot2);
        for (const d in S.days) p.days[d] = 1;
      }
    }
    // память: прикрепляем по путям, а если путей нет — по словам из названия проекта
    const byName = new Map();
    for (const M of data.memories) {
      byName.set(M.name, M);
      // новый проект из памяти заводим только по заметкам о проектах; остальные лишь прикрепляем к уже найденным
      const own = !M.type || M.type === "project";
      M.projects = Object.keys(M.roots).filter((k) => own || projects.has(k));
      for (const k of M.projects) { const p = ensure(k, M.names[k]); p.fromMemory = p.fromMemory || !p.sessions.length; }
    }
    const tokOf = (p) => new Set(words(p.name).filter((w) => w.length >= 4 && !STOP.has(w)));
    for (const M of data.memories) {
      if (M.projects.length) continue;
      const mw = new Set(words(M.name + " " + M.desc).filter((w) => w.length >= 4));
      let best = null, bs = 0;
      for (const p of projects.values()) { if (p.chat) continue; let s = 0; for (const t of tokOf(p)) if (mw.has(t)) s++; if (s > bs) { bs = s; best = p; } }
      if (best) M.projects = [best.key];
    }
    for (const M of data.memories) for (const k of M.projects) {
      const p = projects.get(k);
      p.memories.push(M);
      if (!p.sessions.length) { if (M.t && (!p.t0 || M.t < p.t0)) p.t0 = M.t; if (M.t > p.t1) p.t1 = M.t; }
      for (const s in M.stack) p.stack[s] = (p.stack[s] || 0) + M.stack[s] * 0.5;
    }
    for (const p of projects.values()) {
      const top = Object.keys(p.stack).sort((a, b) => p.stack[b] - p.stack[a]);
      p.tools = top.filter((s) => p.stack[s] >= Math.max(1, p.stack[top[0]] * 0.25)).slice(0, 4);
      p.main = p.tools[0] || "other";
      p.sessions.sort((a, b) => b.t1 - a.t1);
    }
    return { projects: [...projects.values()].sort((a, b) => b.t1 - a.t1), loose, byName, memories: data.memories };
  }

  /* ---------- связи между проектами: что находит паук ---------- */
  const KINDS = {
    memory: { color: "#f0a57c", name: () => L("Общая память", "Shared memory") },
    session: { color: "#7fd6ff", name: () => L("Одна сессия", "Same session") },
    name: { color: "#f2c56b", name: () => L("Похожие названия", "Similar names") },
    time: { color: "#9fe6dc", name: () => L("В одни дни", "Same days") },
    stack: { color: "#e59be0", name: () => L("Общий инструмент", "Shared tool") },
  };
  const RANK = { memory: 5, session: 4, name: 3, time: 2, stack: 1 };
  const fmtDay = (k) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString(FLORA_LANG === "ru" ? "ru-RU" : "en-US", { day: "numeric", month: "short" }); };
  function links(B) {
    const P = B.projects, out = new Map();
    const id = (p) => "p:" + p.key;
    const add = (a, b, kind, why, score, snippet) => {
      if (a === b) return;
      const k = a.key < b.key ? a.key + "\x00" + b.key : b.key + "\x00" + a.key;
      const e = out.get(k);
      if (!e) { out.set(k, { kind, a: id(a), b: id(b), why, score, snippet: snippet || "", kinds: [kind] }); return; }
      if (e.kinds.indexOf(kind) < 0) { e.kinds.push(kind); e.score += score * 0.5; }
      if (RANK[kind] > RANK[e.kind]) { e.kind = kind; e.why = why; e.snippet = snippet || e.snippet; }
    };
    const pk = new Map(P.map((p) => [p.key, p]));
    // 1. память: одна заметка про оба проекта или ссылка [[...]] между заметками разных проектов
    for (const M of B.memories) {
      const ps = M.projects.map((k) => pk.get(k)).filter(Boolean);
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) add(ps[i], ps[j], "memory", L("ИИ помнит их вместе: ", "The AI remembers them together: ") + M.name, 4, M.desc);
      for (const l of M.links) {
        const N2 = B.byName.get(l);
        if (!N2 || (M.type && M.type !== "project") || (N2.type && N2.type !== "project")) continue;
        for (const a of ps) for (const k of N2.projects) { const b = pk.get(k); if (b) add(a, b, "memory", M.name + " → " + N2.name, 3.5, M.desc); }
      }
    }
    // 2. одна сессия работала в обоих
    const seenS = new Set();
    for (const p of P) for (const S of p.sessions) {
      if (seenS.has(S) || S.projects.length < 2) continue;
      seenS.add(S);
      const ps = S.projects.map((k) => pk.get(k)).filter(Boolean);
      for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) add(ps[i], ps[j], "session", L("Работали в одной сессии", "Worked on in one session"), 3, S.title);
    }
    // 3. похожие названия (Flora Obs ↔ flora obsidian)
    const tk = P.map((p) => new Set(words(p.name).filter((w) => w.length >= 3 && !STOP.has(w) && !/^\d+$/.test(w))));
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      let c = 0, pre = false;
      for (const w of tk[i]) { if (tk[j].has(w)) c++; else for (const v of tk[j]) if (w.length >= 4 && v.length >= 4 && w.slice(0, 4) === v.slice(0, 4)) pre = true; }
      if (c || pre) add(P[i], P[j], "name", L("Похожие названия", "Similar names"), c ? 2.5 : 1.5);
    }
    // 4. одни и те же дни
    const dk = P.map((p) => Object.keys(p.days));
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
      const a = dk[i], b = P[j].days;
      if (!a.length || !dk[j].length) continue;
      const both = a.filter((x) => b[x]);
      const jac = both.length / (a.length + dk[j].length - both.length);
      if (both.length >= 2 && jac >= 0.34) add(P[i], P[j], "time", L("Работали в одни дни: ", "Worked on the same days: ") + both.slice(-3).map(fmtDay).join(", "), 1 + jac);
    }
    // 5. общий инструмент — только редкий (есть не больше чем у трети проектов), иначе всё со всем
    const by = {};
    for (const p of P) for (const t of p.tools) (by[t] = by[t] || []).push(p);
    for (const t in by) {
      const list = by[t];
      if (list.length < 2 || (P.length > 6 && list.length > Math.max(3, P.length / 3))) continue;
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) add(list[i], list[j], "stack", L("Оба сделаны в ", "Both made with ") + stackName(t), 1);
    }
    return [...out.values()].sort((a, b) => b.score - a.score).slice(0, 200);
  }

  /* ---------- граф для Нейрографа ---------- */
  function graph(B, saved) {
    const nodes = [], edges = [];
    const stacks = {};
    for (const p of B.projects) stacks[p.main] = (stacks[p.main] || 0) + 1;
    const order = Object.keys(stacks).sort((a, b) => (a === "other") - (b === "other") || stacks[b] - stacks[a]);
    const gcolor = {};
    order.forEach((g, i) => (gcolor[g] = g === "other" ? NG.ROOT_COLOR : NG.PALETTE[i % NG.PALETTE.length]));
    const gname = (g) => (g === "other" ? L("Другое", "Other") : stackName(g));
    const deg = {};
    const edge = (a, b, w) => { edges.push({ a, b, w: w || 1 }); deg[a] = (deg[a] || 0) + 1; deg[b] = (deg[b] || 0) + 1; };
    const sid = (S) => "s:" + S.ai + ":" + S.id;
    const placed = new Set();
    const month = (t) => { const x = new Date(t); return x.getFullYear() + "-" + (x.getMonth() + 1); };
    for (const p of B.projects) {
      const pid = "p:" + p.key, color = gcolor[p.main], group = gname(p.main);
      nodes.push({ id: pid, kind: "note", label: p.name, group, color, path: pid, born: p.t0 || p.t1 || 0, ai: { type: "project", p } });
      // сессии — листья; если их много, собираем по месяцам на общих отростках
      const own = p.sessions.filter((S) => !placed.has(sid(S)));
      const many = own.length > 12;
      const branches = {};
      for (const S of own) {
        placed.add(sid(S));
        const label = S.title ? (S.title.length > 34 ? S.title.slice(0, 33) + "…" : S.title) : AIS[S.ai].name;
        nodes.push({ id: sid(S), kind: "card", label, group, color, path: sid(S), parent: pid, born: S.t0 || p.t0, ai: { type: "session", S } });
        let hub = pid;
        if (many) {
          const bid = pid + "::" + month(S.t0 || S.t1);
          if (!branches[bid]) { branches[bid] = 1; nodes.push({ id: bid, kind: "branch", label: "", group, color, path: null, born: S.t0 || p.t0 }); edge(pid, bid, 2); }
          hub = bid;
        }
        edge(hub, sid(S), 1);
      }
      // сессия, которая была и в этом проекте, но уже висит на другом, — связь к ней
      for (const S of p.sessions) if (!own.includes(S)) edge(pid, sid(S), 1);
      for (const M of p.memories) {
        const mid = "m:" + M.name;
        if (!placed.has(mid)) { placed.add(mid); nodes.push({ id: mid, kind: "attachment", label: M.name, group, color, path: mid, born: M.t || p.t0, ai: { type: "memory", M } }); }
        edge(pid, mid, 1);
      }
    }
    // связи, которые сплёл паук
    const have = new Set(nodes.map((n) => n.id));
    for (const l of saved || []) if (have.has(l.a) && have.has(l.b)) edge(l.a, l.b, 2);
    let t0 = Infinity;
    for (const n of nodes) { n.deg = deg[n.id] || 0; if (n.born && n.born < t0) t0 = n.born; }
    for (const n of nodes) if (!n.born) n.born = t0 < Infinity ? t0 : 0;
    const groups = order.map((g) => ({ name: gname(g), color: gcolor[g], count: stacks[g] }));
    return { nodes, edges, groups };
  }

  function exists(p) { try { return !!p && nodeApi().fs.existsSync(p); } catch { return false; } }
  function expand(p) { p = String(p || "").trim().replace(/^["']|["']$/g, ""); return p[0] === "~" ? homeDir() + p.slice(1) : p; }

  return { available, AIS, KINDS, detect, sniff, sync, build, links, graph, rootOf, pathsIn, stackName, defaultRoots, exists, expand, homeDir };
})();


/* ------------------------------------------------------------------ */
/* Обёртка для Obsidian                                                */
/* ------------------------------------------------------------------ */
const VIEW_TYPE = "neural-graph";
const DEFAULTS = { lang: "auto", cards: true, orphans: true, unresolved: false, activity: 1, skinGraph: true, skinLocal: true, skinHud: true, skinCanvas: true, skinDaily: true, autoTasks: true, fullSkin: true, labScreen: true, accent: "blue", wall: "none", aiChats: true, aiFolder: "Flora AI" };

class NeuralGraphView extends obsidian.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.renderer = null;
    this._timer = null;
  }
  getViewType() { return VIEW_TYPE; }
  getDisplayText() { return L("Нейрограф", "Neurograph"); }
  getIcon() { return "brain"; }

  async onOpen() {
    const el = this.contentEl;
    el.empty();
    el.addClass("ng-view");
    const wrap = el.createDiv({ cls: "ng-wrap" });
    const canvas = wrap.createEl("canvas");
    // загрузочный экран: держится, пока ткань раскладывается, и не меньше, чем распускается цветок
    const loader = floraLoader(wrap);
    loader.set(L("Собираю заметки", "Gathering notes"));
    const shownAt = performance.now();
    let finished = false;
    const finish = () => {
      if (finished || !this.renderer) return;
      finished = true;
      window.setTimeout(() => { loader.done(); if (this.renderer) this.renderer.hold = false; }, Math.max(0, 1000 - (performance.now() - shownAt)));
    };
    this.renderer = new NG.NeuralRenderer(canvas, {
      activity: this.plugin.settings.activity,
      onOpen: (n, ev) => this.openNode(n, ev),
      onProgress: (p) => { if (!finished) loader.set(L("Выращиваю нейроны", "Growing neurons") + "  " + Math.round(p * 100) + "%", p); },
      onReady: finish,
      onTimeline: (tl) => this.updateTimeline(tl),
    });
    this.renderer.hold = true; // ткань проявляется вместе с уходом заставки
    this._loader = loader;
    this.buildControls(wrap);
    this.wrapEl = wrap;
    this.setWall(this.plugin.settings.wall);
    await this.refresh();
    if (this.renderer && !this.renderer.nodes.length) finish(); // пустое хранилище

    const later = () => { window.clearTimeout(this._timer); this._timer = window.setTimeout(() => this.refresh(), 1200); };
    this.registerEvent(this.app.metadataCache.on("resolved", later));
    this.registerEvent(this.app.vault.on("create", later));
    this.registerEvent(this.app.vault.on("delete", later));
    this.registerEvent(this.app.vault.on("rename", later));
    this.registerEvent(this.app.vault.on("modify", (f) => { if (f.extension === "canvas") later(); }));
  }

  async onClose() {
    window.clearTimeout(this._timer);
    if (this._loader) { this._loader.remove(); this._loader = null; }
    this.closeTimeline();
    if (this.web) { this.web.destroy(); this.web = null; }
    if (this.wall) { this.wall.destroy(); this.wall = null; }
    if (this.renderer) this.renderer.destroy();
    this.renderer = null;
  }

  onResize() { if (this.renderer) this.renderer.resize(); }
  setWall(id) { if (this.wrapEl) this.wall = FloraWalls.under(this.wrapEl, this.wall, id); }

  buildControls(wrap) {
    const s = this.plugin.settings;
    const bar = wrap.createDiv({ cls: "ng-ctl" });
    const ico = (el, name) => { if (typeof obsidian.setIcon === "function") obsidian.setIcon(el, name); };
    const btn = (parent, icon, label, title) => {
      const b = parent.createEl("button", { cls: "ng-ctl-btn", attr: { "aria-label": title } });
      if (icon) ico(b.createSpan({ cls: "ng-ctl-ico" }), icon);
      if (label) b.createSpan({ cls: "ng-ctl-text", text: label });
      else b.addClass("is-icon");
      return b;
    };
    // фильтры
    const filters = bar.createDiv({ cls: "ng-ctl-group" });
    const toggle = (key, icon, label, title) => {
      const b = btn(filters, icon, label, title);
      b.toggleClass("is-on", !!s[key]);
      b.onclick = async () => {
        s[key] = !s[key];
        b.toggleClass("is-on", s[key]);
        await this.plugin.saveSettings();
        this.refresh();
      };
    };
    toggle("cards", "sticky-note", L("Карточки", "Cards"), L("Карточки с холстов", "Cards from canvases"));
    toggle("orphans", "circle-dashed", L("Без связей", "Orphans"), L("Заметки, у которых нет ни одной связи", "Notes without any links"));
    toggle("unresolved", "link-2-off", L("Пустые ссылки", "Unresolved"), L("Ссылки на заметки, которых ещё нет", "Links to notes that don't exist yet"));
    // активность и вид
    const view = bar.createDiv({ cls: "ng-ctl-group" });
    const steps = [[0, L("Пауза", "Paused")], [0.5, L("Тихо", "Calm")], [1, L("Обычно", "Normal")], [2, L("Живо", "Lively")], [4, L("Буря", "Storm")]];
    const nameOf = (v) => (steps.find((x) => x[0] === v) || steps[2])[1];
    const act = btn(view, "zap", nameOf(s.activity), L("Как часто клетки сами вспыхивают", "How often cells fire on their own"));
    act.onclick = async () => {
      const i = steps.findIndex((x) => x[0] === s.activity);
      s.activity = steps[(i + 1) % steps.length][0];
      act.querySelector(".ng-ctl-text").setText(nameOf(s.activity));
      this.renderer.opts.activity = s.activity;
      await this.plugin.saveSettings();
    };
    const wl = btn(view, "image", "", L("Живые обои", "Live wallpaper"));
    wl.onclick = () => new FloraWallModal(this.app, this.plugin).open();
    const fit = btn(view, "scan", "", L("Показать всё (или двойной клик по фону)", "Fit all (or double-click the background)"));
    fit.onclick = () => this.renderer.fit(false);
    // таймлайн
    const tlBtn = btn(view, "history", L("Таймлайн", "Timeline"), L("Посмотреть, как росло хранилище", "Watch your vault grow note by note"));
    tlBtn.onclick = () => {
      const on = !this.tlBar;
      tlBtn.toggleClass("is-on", on);
      if (on) this.openTimeline(wrap); else this.closeTimeline();
    };
    this.tlBtn = tlBtn;
    // паук: проходит по графу и находит связи, которых ещё нет
    const spBtn = btn(view, "bug", L("Паук", "Spider"), L("Паук пройдёт по графу и найдёт связи, которых ещё нет", "The spider walks the graph and finds links that are missing"));
    spBtn.onclick = () => {
      if (this.web) { this.web.destroy(); this.web = null; spBtn.toggleClass("is-on", false); return; }
      spBtn.toggleClass("is-on", true);
      this.web = new FloraSpider.Web(this.renderer, wrap, {
        app: this.app, icon: ico,
        open: (path, ev) => this.openNode({ path }, ev),
        onClose: () => { this.web = null; spBtn.toggleClass("is-on", false); },
      });
    };
  }

  /* ---------- таймлайн ---------- */
  openTimeline(wrap) {
    const R = this.renderer;
    if (!R || this.tlBar) return;
    R.timeline(true);
    R.fit(false);
    const ico = (el, name) => { if (typeof obsidian.setIcon === "function") { el.empty(); obsidian.setIcon(el, name); } };
    const bar = wrap.createDiv({ cls: "ng-tl" });
    const play = bar.createEl("button", { cls: "ng-tl-btn ng-tl-play", attr: { "aria-label": L("Пауза", "Pause") } });
    const info = bar.createDiv({ cls: "ng-tl-info" });
    const date = info.createDiv({ cls: "ng-tl-date" });
    const count = info.createDiv({ cls: "ng-tl-count" });
    const track = bar.createDiv({ cls: "ng-tl-track" });
    const rail = track.createDiv({ cls: "ng-tl-rail" });
    const fill = rail.createDiv({ cls: "ng-tl-fill" });
    const ticks = track.createDiv({ cls: "ng-tl-ticks" });
    const thumb = track.createDiv({ cls: "ng-tl-thumb" });
    const speed = bar.createEl("button", { cls: "ng-tl-btn ng-tl-speed", text: "×1", attr: { "aria-label": L("Скорость", "Speed") } });
    const close = bar.createEl("button", { cls: "ng-tl-btn ng-tl-close", attr: { "aria-label": L("Закрыть таймлайн", "Close the timeline") } });
    ico(close, "x");
    track.setAttribute("role", "slider");
    track.setAttribute("aria-label", L("Время", "Time"));
    track.tabIndex = 0;

    // отметки лет (или месяцев, если история короче года)
    const B = R.tl.B, t0 = B[0], t1 = B[B.length - 1];
    if (B.length > 1 && t1 > t0) {
      const yearly = t1 - t0 > 400 * 864e5;
      const d = new Date(t0);
      let cur = yearly ? new Date(d.getFullYear() + 1, 0, 1) : new Date(d.getFullYear(), d.getMonth() + 1, 1);
      let lastPos = -1, guard = 0;
      while (cur.getTime() <= t1 && guard++ < 400) {
        const pos = R.tlPos(cur.getTime() - 1);
        const tick = ticks.createDiv({ cls: "ng-tl-tick" });
        tick.style.setProperty("--x", String(pos));
        if (pos - lastPos > 0.09 && pos < 0.94) {
          tick.addClass("has-label");
          tick.setAttribute("data-label", yearly ? String(cur.getFullYear()) : cur.toLocaleDateString(FLORA_LANG === "ru" ? "ru-RU" : "en-US", { month: "short" }));
          lastPos = pos;
        }
        cur = yearly ? new Date(cur.getFullYear() + 1, 0, 1) : new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
      }
    }

    const speeds = [1, 2, 4, 0.5];
    speed.onclick = () => {
      const i = speeds.indexOf(R.tl.speed);
      R.tl.speed = speeds[(i + 1) % speeds.length];
      speed.setText("×" + (R.tl.speed === 0.5 ? "½" : R.tl.speed));
    };
    play.onclick = () => {
      const tl = R.tl;
      if (!tl) return;
      if (!tl.playing && tl.p >= 1) R.tlSeek(0);
      tl.playing = !tl.playing;
      this.updateTimeline(tl, true);
    };
    close.onclick = () => { this.tlBtn && this.tlBtn.toggleClass("is-on", false); this.closeTimeline(); };
    // перемотка: тянем по шкале
    const seekAt = (ev) => {
      const rc = rail.getBoundingClientRect();
      R.tlSeek((ev.clientX - rc.left) / Math.max(1, rc.width));
      this.updateTimeline(R.tl, true);
    };
    track.addEventListener("pointerdown", (ev) => {
      track.setPointerCapture(ev.pointerId);
      this.tlWasPlaying = R.tl.playing;
      R.tl.playing = false;
      this.tlDrag = true;
      track.addClass("is-dragging");
      seekAt(ev);
    });
    track.addEventListener("pointermove", (ev) => { if (this.tlDrag) seekAt(ev); });
    const endDrag = () => { if (!this.tlDrag) return; this.tlDrag = false; track.removeClass("is-dragging"); if (this.tlWasPlaying && R.tl && R.tl.p < 1) R.tl.playing = true; };
    track.addEventListener("pointerup", endDrag);
    track.addEventListener("pointercancel", endDrag);
    track.addEventListener("keydown", (ev) => {
      const step = ev.shiftKey ? 0.1 : 0.02;
      if (ev.key === "ArrowRight") R.tlSeek(R.tl.p + step);
      else if (ev.key === "ArrowLeft") R.tlSeek(R.tl.p - step);
      else if (ev.key === " ") { play.click(); }
      else return;
      ev.preventDefault();
      this.updateTimeline(R.tl, true);
    });

    this.tlBar = bar;
    this.tlEls = { play, date, count, fill, thumb, track, ico, last: {} };
    this.updateTimeline(R.tl, true);
  }

  updateTimeline(tl, force) {
    const E = this.tlEls;
    if (!E || !tl) return;
    const last = E.last;
    const p = Math.round(tl.p * 1000) / 1000;
    if (force || p !== last.p) {
      last.p = p;
      E.fill.style.setProperty("--p", String(p));
      E.thumb.style.setProperty("--p", String(p));
      E.track.setAttribute("aria-valuenow", String(Math.round(p * 100)));
    }
    const t = this.renderer.tlTime(tl.p);
    const B = tl.B || [];
    const born = Math.round(tl.p * B.length);
    const dayKey = born ? new Date(t).toDateString() : "";
    if (force || dayKey !== last.day) {
      last.day = dayKey;
      E.date.setText(born ? new Date(t).toLocaleDateString(FLORA_LANG === "ru" ? "ru-RU" : "en-US", { day: "numeric", month: "long", year: "numeric" }) : L("Начало", "The beginning"));
    }
    if (force || born !== last.born) {
      last.born = born;
      E.count.setText(floraNum(born) + " " + plural(born, ["нейрон", "нейрона", "нейронов"], ["neuron", "neurons"]));
    }
    const state = tl.playing ? "pause" : tl.p >= 1 ? "rotate-ccw" : "play";
    if (force || state !== last.state) {
      last.state = state;
      E.ico(E.play, state);
      E.play.setAttribute("aria-label", tl.playing ? L("Пауза", "Pause") : tl.p >= 1 ? L("Сначала", "Replay") : L("Играть", "Play"));
    }
  }

  closeTimeline() {
    if (this.renderer) this.renderer.timeline(false);
    if (this.tlBar) this.tlBar.remove();
    this.tlBar = null; this.tlEls = null; this.tlDrag = false;
  }

  async collect() {
    const app = this.app;
    const all = app.vault.getFiles();
    const files = all.map((f) => f.path);
    const links = {};
    const rl = app.metadataCache.resolvedLinks || {};
    const ul = app.metadataCache.unresolvedLinks || {};
    for (const src in rl) links[src] = Object.assign({}, rl[src]);
    for (const src in ul) for (const d in ul[src]) (links[src] = links[src] || {})["?" + d] = ul[src][d];
    const canvases = {};
    for (const f of all) {
      if (f.extension !== "canvas") continue;
      try { canvases[f.path] = JSON.parse((await app.vault.cachedRead(f)) || "{}"); } catch { /* битый холст — пропускаем */ }
    }
    // когда появилась каждая заметка: самое раннее из даты создания, изменения и даты в имени файла
    const times = {};
    for (const f of all) {
      const t = floraBorn(f, f.extension === "md" ? app.metadataCache.getFileCache(f) : null);
      if (t) times[f.path] = t;
    }
    const s = this.plugin.settings;
    return NG.buildGraph({
      files, links, canvases, times,
      resolve: (l, from) => { const f = app.metadataCache.getFirstLinkpathDest(l, from); return f ? f.path : "?" + l; },
      cards: s.cards, orphans: s.orphans, unresolved: s.unresolved,
    });
  }

  async refresh() {
    if (!this.renderer) return;
    try {
      this.renderer.setData(await this.collect());
    } catch (e) {
      console.error(L("Нейрограф:", "Neurograph:"), e);
    }
  }

  async openNode(n, ev) {
    const f = this.app.vault.getAbstractFileByPath(n.path);
    if (!(f instanceof obsidian.TFile)) return;
    let target = null;
    if (!obsidian.Keymap.isModEvent(ev)) {
      this.app.workspace.iterateRootLeaves((l) => {
        if (!target && l !== this.leaf && l.view && ["markdown", "canvas", "image"].includes(l.view.getViewType())) target = l;
      });
    }
    if (!target) target = this.app.workspace.getLeaf("tab");
    await target.openFile(f);
    this.app.workspace.setActiveLeaf(target, { focus: true });
  }
}

class NeuralGraphSettingTab extends obsidian.PluginSettingTab {
  constructor(app, plugin) { super(app, plugin); this.plugin = plugin; }
  hide() { if (this.picker) { this.picker.destroy(); this.picker = null; } }
  display() {
    const { containerEl } = this;
    const s = this.plugin.settings;
    containerEl.empty();
    const save = async () => { await this.plugin.saveSettings(); this.plugin.syncSkins(true); };
    new obsidian.Setting(containerEl)
      .setName(L("Язык", "Language"))
      .setDesc(L("Язык интерфейса Flora. Применяется после перезапуска плагина.", "Language of the Flora interface. Applies after reloading the plugin."))
      .addDropdown((d) => {
        d.addOption("auto", L("Авто (язык Obsidian)", "Auto (Obsidian language)"));
        d.addOption("en", "English");
        d.addOption("ru", "Русский");
        d.setValue(s.lang || "auto").onChange(async (v) => { s.lang = v; await this.plugin.saveSettings(); });
      });
    new obsidian.Setting(containerEl).setName(L("Интерфейс", "Interface")).setHeading();
    new obsidian.Setting(containerEl)
      .setName(L("Дизайн Flora", "Flora design"))
      .setDesc(L("Новый вид всего Obsidian: стеклянные панели и вкладки, мягкий фон, карточка для текста, новые цвета. Светлая и тёмная тема, работает поверх любой темы оформления.", "A new look for all of Obsidian: glass panels and tabs, a soft background, a card for the text and new colors. Light and dark mode, works on top of any theme."))
      .addToggle((t) => t.setValue(s.fullSkin).onChange(async (v) => { s.fullSkin = v; await this.plugin.saveSettings(); this.plugin.applySkin(); }));
    new obsidian.Setting(containerEl)
      .setName(L("Акцентный цвет", "Accent color"))
      .setDesc(L("Цвет ссылок, выделения, кнопок и активных элементов.", "Color of links, selection, buttons and active elements."))
      .addDropdown((d) => {
        for (const [v, l] of [["blue", L("Синий", "Blue")], ["green", L("Зелёный", "Green")], ["orange", L("Оранжевый", "Orange")], ["pink", L("Розовый", "Pink")], ["graphite", L("Графит", "Graphite")]]) d.addOption(v, l);
        d.setValue(s.accent || "blue").onChange(async (v) => { s.accent = v; await this.plugin.saveSettings(); this.plugin.applySkin(); });
      });
    new obsidian.Setting(containerEl).setName(L("Живые обои", "Live wallpaper")).setHeading();
    new obsidian.Setting(containerEl)
      .setName(L("Фон из живых клеточек", "A background of living cells"))
      .setDesc(L("Фон под всем интерфейсом: картинка из клеточек-символов, которая всё время тихо движется. Работает вместе с дизайном Flora. Выбрать можно и командой «Выбрать обои».", "A background under the whole interface: a picture made of character cells that is always gently moving. Works together with the Flora design. You can also pick one with the \"Choose wallpaper\" command."));
    if (this.picker) this.picker.destroy();
    this.picker = floraWallPicker(this.plugin, containerEl);
    new obsidian.Setting(containerEl)
      .setName(L("Стартовый экран в пустой вкладке", "Start screen in empty tabs"))
      .setDesc(L("Вместо «Нет открытых файлов» — живая ткань, быстрые действия и недавние заметки.", "Shows living tissue, quick actions and recent notes instead of \"No file is open\"."))
      .addToggle((t) => t.setValue(s.labScreen).onChange(async (v) => { s.labScreen = v; await this.plugin.saveSettings(); this.plugin.syncDays(); }));
    new obsidian.Setting(containerEl).setName(L("Обычный граф", "Graph view")).setHeading();
    new obsidian.Setting(containerEl)
      .setName(L("Нейронный вид обычного графа", "Neural look for the graph view"))
      .setDesc(L("Граф Obsidian работает как раньше (фильтры, группы, поиск, перетаскивание), но рисуется живыми нейронами.", "The Obsidian graph works as before (filters, groups, search, dragging) but is drawn as living neurons."))
      .addToggle((t) => t.setValue(s.skinGraph).onChange(async (v) => { s.skinGraph = v; await save(); }));
    new obsidian.Setting(containerEl)
      .setName(L("Нейронный вид локального графа", "Neural look for the local graph"))
      .setDesc(L("То же для локального графа в боковой панели.", "The same for the local graph in the sidebar."))
      .addToggle((t) => t.setValue(s.skinLocal).onChange(async (v) => { s.skinLocal = v; await save(); }));
    new obsidian.Setting(containerEl)
      .setName(L("Шкала и счётчики", "Scale and counters"))
      .setDesc(L("Показывать счётчики и шкалу в углах обычного графа.", "Show counters and the scale in the corners of the graph view."))
      .addToggle((t) => t.setValue(s.skinHud).onChange(async (v) => { s.skinHud = v; await save(); }));
    new obsidian.Setting(containerEl).setName(L("Холсты", "Canvases")).setHeading();
    new obsidian.Setting(containerEl)
      .setName(L("Нейронный вид холстов", "Neural look for canvases"))
      .setDesc(L("Тёмные карточки, связи — живые отростки, по стрелкам бегут импульсы и передаются дальше по схеме.", "Dark cards, connections drawn as living neurites, and impulses that run along the arrows and pass on through the diagram."))
      .addToggle((t) => t.setValue(s.skinCanvas).onChange(async (v) => { s.skinCanvas = v; await save(); }));
    new obsidian.Setting(containerEl).setName(L("Ежедневные заметки", "Daily notes")).setHeading();
    new obsidian.Setting(containerEl)
      .setName(L("Журнал дня", "Today's journal"))
      .setDesc(L("Шапка ежедневной заметки: живая полоса с заметками этого дня, дата, переход между днями, точки месяца, заготовка журнала.", "A header for daily notes: a living strip with the notes of that day, the date, day navigation, month dots and a journal template."))
      .addToggle((t) => t.setValue(s.skinDaily).onChange(async (v) => { s.skinDaily = v; await this.plugin.saveSettings(); this.plugin.syncDays(); }));
    new obsidian.Setting(containerEl)
      .setName(L("Автозадачи", "Auto tasks"))
      .setDesc(L("В разделе «Задачи» ежедневной заметки каждая новая строка сама становится задачей с галочкой.", "In the Tasks section of a daily note, every new line becomes a checkbox task automatically."))
      .addToggle((t) => t.setValue(s.autoTasks).onChange(async (v) => { s.autoTasks = v; await this.plugin.saveSettings(); }));
    new obsidian.Setting(containerEl).setName(L("Живость", "Liveliness")).setHeading();
    new obsidian.Setting(containerEl)
      .setName(L("Активность нейронов", "Neuron activity"))
      .setDesc(L("Как часто клетки сами вспыхивают и посылают импульсы.", "How often cells fire on their own and send impulses."))
      .addDropdown((d) => {
        for (const v of ["0", "0.5", "1", "2", "4"]) d.addOption(v, v === "0" ? L("тишина", "Off") : "×" + v);
        d.setValue(String(s.activity)).onChange(async (v) => { s.activity = Number(v); await save(); });
      });
  }
}

// сетка с живыми миниатюрами обоев; возвращает { destroy }
function floraWallPicker(plugin, parent) {
  const grid = parent.createDiv({ cls: "fl-wall-grid" }), thumbs = [], cards = [];
  const dark = () => parent.ownerDocument.body.classList.contains("theme-dark");
  const sync = () => cards.forEach(([id, c]) => c.toggleClass("is-on", (plugin.settings.wall || "none") === id));
  const pick = async (id) => { plugin.settings.wall = id; sync(); await plugin.saveSettings(); plugin.applyWall(); };
  const none = grid.createEl("button", { cls: "fl-wall-card is-none" });
  none.createSpan({ text: L("Без обоев", "No wallpaper") });
  none.onclick = () => pick("none");
  cards.push(["none", none]);
  for (const w of FloraWalls.LIST) {
    const c = grid.createEl("button", { cls: "fl-wall-card", attr: { "aria-label": w.name() } });
    c.createSpan({ text: w.name() });
    thumbs.push(new FloraWalls.Wall(c, { id: w.id, cell: 6, fps: 8, dark }));
    c.onclick = () => pick(w.id);
    cards.push([w.id, c]);
  }
  // насколько плотные панели лежат над обоями
  const row = parent.createDiv({ cls: "fl-wall-glass" }), gl = [];
  row.createSpan({ cls: "fl-wall-glass-name", text: L("Панели над обоями:", "Panels over the wallpaper:") });
  for (const [v, name] of [["solid", L("Плотные", "Solid")], ["mid", L("Поровну", "Balanced")], ["clear", L("Обои впереди", "Wallpaper first")]]) {
    const b = row.createEl("button", { text: name });
    b.onclick = async () => { plugin.settings.wallGlass = v; gl.forEach(([x, e]) => e.toggleClass("is-on", x === v)); await plugin.saveSettings(); plugin.applyWall(); };
    b.toggleClass("is-on", (plugin.settings.wallGlass || "mid") === v);
    gl.push([v, b]);
  }
  sync();
  return { destroy() { for (const t of thumbs) t.destroy(); thumbs.length = 0; } };
}

class FloraWallModal extends obsidian.Modal {
  constructor(app, plugin) { super(app); this.plugin = plugin; }
  onOpen() {
    this.titleEl.setText(L("Живые обои", "Live wallpaper"));
    this.picker = floraWallPicker(this.plugin, this.contentEl);
  }
  onClose() { if (this.picker) this.picker.destroy(); this.contentEl.empty(); }
}

class NeuralGraphPlugin extends obsidian.Plugin {
  async onload() {
    this.settings = Object.assign({}, DEFAULTS, await this.loadData());
    // язык — до регистрации видов, команд и значков
    const lang = this.settings.lang;
    FLORA_LANG = lang === "ru" || lang === "en" ? lang : floraDetectLang();
    this.skins = new Map();
    this.registerView(VIEW_TYPE, (leaf) => new NeuralGraphView(leaf, this));
    this.addRibbonIcon("brain", L("Нейрограф", "Neurograph"), () => this.activate());
    this.addCommand({ id: "open", name: L("Открыть нейрограф", "Open Neurograph"), callback: () => this.activate() });
    this.addCommand({
      id: "toggle-core-skin", name: L("Вкл/выкл нейронный вид обычного графа", "Toggle the neural look of the graph view"),
      callback: async () => { this.settings.skinGraph = !this.settings.skinGraph; await this.saveSettings(); this.syncSkins(true); },
    });
    // Flora 3D: объёмный организм хранилища
    this.registerView(FLORA3D_VIEW, (leaf) => new Flora3DView(leaf, this));
    this.addRibbonIcon("atom", "Flora 3D", () => this.openFlora3D());
    this.addRibbonIcon("image", L("Живые обои Flora", "Flora live wallpaper"), () => new FloraWallModal(this.app, this).open());
    this.addCommand({ id: "open-3d", name: L("Открыть Flora 3D", "Open Flora 3D"), callback: () => this.openFlora3D() });
    this.registerView(SPACE_VIEW, (leaf) => new SpaceNeuronsView(leaf, this));
    this.registerView(NEURON_VIEW, (leaf) => new NeuronView(leaf, this));
    this.addRibbonIcon("brain-circuit", L("Нейрон", "Neuron"), () => this.openNeuron());
    this.addCommand({ id: "open-neuron", name: L("Открыть нейрон", "Open Neuron"), callback: () => this.openNeuron() });
    this.addRibbonIcon("orbit", "Space Neurons", () => this.openSpace());
    this.addCommand({ id: "open-space", name: L("Открыть Space Neurons", "Open Space Neurons"), callback: () => this.openSpace() });
    // проекты с ИИ: истории Claude Code и Codex с этого компьютера
    this.registerView(AI_VIEW, (leaf) => new FloraAIView(leaf, this));
    if (FloraAI.available()) {
      this.addRibbonIcon("sparkles", L("Проекты с ИИ", "AI projects"), () => this.openAI());
      this.addCommand({ id: "open-ai", name: L("Открыть проекты с ИИ", "Open AI projects"), callback: () => this.openAI() });
    }
    this.addSettingTab(new NeuralGraphSettingTab(this.app, this));
    // полный дизайн интерфейса
    this.applySkin();
    this.addCommand({ id: "choose-wallpaper", name: L("Выбрать обои", "Choose wallpaper"), callback: () => new FloraWallModal(this.app, this).open() });
    this.app.workspace.onLayoutReady(() => this.applyWall());
    // расследование
    this.cases = new CaseStore(this.app);
    this.registerView(CASE_VIEW, (leaf) => new CaseView(leaf, this));
    this.addRibbonIcon("fingerprint", L("Расследование", "Investigation"), () => this.openCaseBoard());
    this.addCommand({ id: "open-case", name: L("Открыть доску расследования", "Open the investigation board"), callback: () => this.openCaseBoard() });
    this.addCommand({ id: "new-case", name: L("Новое дело", "New case"), callback: async () => { const f = await this.cases.create(); this.openCaseBoard(f.path); } });
    this.registerMarkdownCodeBlockProcessor("ng-case", (src, el, ctx) => renderCaseBlock(this, src, el, ctx));
    // лаборатория в пустых вкладках
    this.labs = new Map();
    // журнал дня
    this.daily = new DailyTools(this.app, {
      get: () => (this.settings.renamedDays = this.settings.renamedDays || {}),
      save: () => { window.clearTimeout(this._saveT); this._saveT = window.setTimeout(() => this.saveSettings(), 400); },
    });
    this.registerEvent(this.app.vault.on("rename", (file, oldPath) => { this.daily.onRename(file, oldPath); this.syncDays(); }));
    this.registerEvent(this.app.vault.on("delete", (file) => this.daily.onDelete(file)));
    this.days = new Map();
    this.addCommand({ id: "open-today-journal", name: L("Журнал сегодняшнего дня", "Open today's journal"), callback: () => this.daily.openDay(new Date()) });
    this.registerEvent(this.app.workspace.on("file-open", () => this.syncDays()));
    this.registerEvent(this.app.workspace.on("editor-change", (editor, info) => {
      if (!this.settings.autoTasks || this._autoBusy) return;
      const file = info && info.file;
      if (!file || !this.daily.dayOf(file)) return;
      // Obsidian сообщает об изменении прямо посреди обновления редактора (CodeMirror),
      // а менять текст в этот момент нельзя — делаем правку сразу после него.
      window.clearTimeout(this._autoT);
      this._autoT = window.setTimeout(() => {
        if (this._autoBusy) return;
        this._autoBusy = true;
        try { autoTaskLine(editor); } catch (e) { console.error(L("Нейрограф: автозадачи", "Neurograph: auto tasks"), e); }
        finally { this._autoBusy = false; }
      }, 0);
    }));
    this.registerEvent(this.app.workspace.on("layout-change", () => this.syncDays()));
    this.registerEvent(this.app.vault.on("modify", () => { for (const h of this.days.values()) h.tick = 4; }));
    this.app.workspace.onLayoutReady(() => this.syncDays());
    this.registerInterval(window.setInterval(() => this.syncDays(), 1000));
    // обычный граф создаётся и пересоздаётся когда угодно — проверяем регулярно и на смену раскладки
    this.app.workspace.onLayoutReady(() => this.syncSkins());
    this.registerEvent(this.app.workspace.on("layout-change", () => this.syncSkins()));
    this.registerEvent(this.app.workspace.on("active-leaf-change", () => this.syncSkins()));
    this.registerInterval(window.setInterval(() => { this.syncSkins(); this.syncSceneWalls(); }, 1000));
    // всплывающее окно получает дизайн Flora сразу при открытии
    this.registerEvent(this.app.workspace.on("window-open", () => this.applySkin()));
  }

  /** все открытые окна Obsidian: главное и всплывающие */
  forEachDoc(fn) {
    const docs = new Set([window.document]);
    const ws = this.app.workspace;
    if (ws && typeof ws.iterateAllLeaves === "function") ws.iterateAllLeaves((l) => { const d = l.view && l.view.containerEl && l.view.containerEl.ownerDocument; if (d) docs.add(d); });
    for (const d of docs) fn(d);
  }

  onunload() {
    this.forEachDoc((d) => { d.body.classList.remove("ng-skin", "ng-wall"); delete d.body.dataset.floraAccent; delete d.body.dataset.floraWallGlass; });
    if (this.walls) { for (const w of this.walls.values()) w.destroy(); this.walls.clear(); }
    if (this.labs) { for (const l of this.labs.values()) l.destroy(); this.labs.clear(); }
    for (const leaf of [...this.skins.keys()]) this.dropSkin(leaf);
    for (const h of this.days.values()) h.destroy();
    this.days.clear();
  }

  applySkin() {
    const a = this.settings.accent || "blue";
    this.forEachDoc((d) => {
      const b = d.body;
      b.classList.toggle("ng-skin", !!this.settings.fullSkin);
      if (this.settings.fullSkin && a !== "blue") b.dataset.floraAccent = a; else delete b.dataset.floraAccent;
    });
    this.applyWall();
  }

  // обои под остальными сценами Flora: холсты, обычный граф, стартовый экран
  syncSceneWalls() {
    const id = this.settings.wall || "none";
    const one = (o, host) => {
      if (!host) return;
      const live = o.wall && o.wall.cv.isConnected;
      if (o.wallId !== id || (o.wall && !live)) { o.wall = FloraWalls.under(host, live ? o.wall : null, id); o.wallId = id; }
    };
    if (this.skins) for (const sk of this.skins.values()) one(sk, sk.kind === "canvas" ? sk.wrap : sk.container);
    if (this.labs) for (const l of this.labs.values()) one(l, l.el);
  }

  // живые обои: холст под интерфейсом в каждом окне Obsidian
  applyWall() {
    if (!this.walls) this.walls = new Map();
    const id = this.settings.fullSkin ? this.settings.wall : "none", on = !!FloraWalls.get(id), live = new Set();
    this.forEachDoc((d) => {
      d.body.classList.toggle("ng-wall", on);
      if (on) d.body.dataset.floraWallGlass = this.settings.wallGlass || "mid"; else delete d.body.dataset.floraWallGlass;
      const host = d.querySelector(".app-container");
      if (!on || !host) return;
      live.add(d);
      const w = this.walls.get(d);
      if (w && w.cv.isConnected) w.set(id);
      else this.walls.set(d, new FloraWalls.Wall(host, { id, dark: () => d.body.classList.contains("theme-dark") }));
    });
    for (const [d, w] of [...this.walls]) if (!live.has(d)) { w.destroy(); this.walls.delete(d); }
    // свои разделы Flora: те же обои под Нейрографом и Flora 3D
    for (const type of [VIEW_TYPE, FLORA3D_VIEW, AI_VIEW]) for (const leaf of this.app.workspace.getLeavesOfType(type)) if (leaf.view && typeof leaf.view.setWall === "function") leaf.view.setWall(this.settings.wall);
    this.syncSceneWalls();
  }

  async openCaseBoard(path) {
    let leaf = this.app.workspace.getLeavesOfType(CASE_VIEW)[0];
    if (!leaf) leaf = this.app.workspace.getLeaf("tab");
    await leaf.setViewState({ type: CASE_VIEW, active: true, state: path ? { file: path } : {} });
    if (path && leaf.view && leaf.view.openCase) { const f = this.app.vault.getAbstractFileByPath(path); if (f) await leaf.view.openCase(f); }
    this.app.workspace.revealLeaf(leaf);
  }

  syncLabs() {
    if (!this.labs) return;
    const live = new Set(this.app.workspace.getLeavesOfType("empty"));
    for (const [leaf, l] of [...this.labs]) if (!live.has(leaf)) { l.destroy(); this.labs.delete(leaf); }
    for (const leaf of live) {
      let l = this.labs.get(leaf);
      if (!l) { l = new LabScreen(this, leaf); this.labs.set(leaf, l); }
      try { l.update(); } catch (e) { console.error(L("Нейрограф: лаборатория", "Neurograph: start screen"), e); }
    }
  }

  syncDays() {
    this.syncLabs();
    const on = this.settings.skinDaily;
    const live = new Set(on ? this.app.workspace.getLeavesOfType("markdown") : []);
    for (const [leaf, h] of [...this.days]) if (!live.has(leaf)) { h.destroy(); this.days.delete(leaf); }
    for (const leaf of live) {
      let h = this.days.get(leaf);
      if (!h) { h = new DayHeader(this, leaf); this.days.set(leaf, h); }
      try { h.update(); } catch (e) { console.error(L("Нейрограф: журнал дня", "Neurograph: today's journal"), e); }
    }
  }

  syncSkins(rebuild) {
    const s = this.settings;
    if (rebuild) for (const leaf of [...this.skins.keys()]) this.dropSkin(leaf);
    for (const leaf of [...this.skins.keys()]) {
      const sk = this.skins.get(leaf);
      const cur = sk.kind === "canvas" ? leaf.view && leaf.view.canvas : leaf.view && leaf.view.renderer;
      if (!leaf.view || cur !== (sk.kind === "canvas" ? sk.cv : sk.r)) this.dropSkin(leaf);
    }
    for (const leaf of this.app.workspace.getLeavesOfType("canvas")) {
      const has = this.skins.get(leaf);
      const cv = leaf.view && leaf.view.canvas;
      if (!s.skinCanvas) { if (has) this.dropSkin(leaf); continue; }
      if (has) continue;
      if (!cv || !cv.wrapperEl || !(cv.nodes instanceof Map)) continue;
      try {
        this.skins.set(leaf, Object.assign(new NG.CanvasSkin(() => leaf.view && leaf.view.canvas, {
          activity: s.activity, onDead: () => this.dropSkin(leaf),
        }), { kind: "canvas" }));
      } catch (e) {
        console.error(L("Нейрограф: не удалось подключиться к холсту", "Neurograph: could not attach to the canvas"), e);
      }
    }
    for (const [type, on] of [["graph", s.skinGraph], ["localgraph", s.skinLocal]]) {
      for (const leaf of this.app.workspace.getLeavesOfType(type)) {
        if (!on) { if (this.skins.has(leaf)) this.dropSkin(leaf); continue; }
        if (this.skins.has(leaf)) continue;
        const r = leaf.view && leaf.view.renderer;
        if (!r || r.destroyed || !r.px || !r.containerEl || !Array.isArray(r.nodes)) continue; // граф ещё не запустился
        try {
          const skin = new NG.CoreSkin(() => leaf.view && leaf.view.renderer, {
            hud: type === "graph" && s.skinHud,
            activity: s.activity,
            onDead: () => this.dropSkin(leaf),
          });
          this.skins.set(leaf, skin);
          if (type === "graph") this.addSpiderButton(skin);
        } catch (e) {
          console.error(L("Нейрограф: не удалось подключиться к графу", "Neurograph: could not attach to the graph"), e);
        }
      }
    }
  }

  // кнопка паука в обычном графе Obsidian
  addSpiderButton(skin) {
    const host = skin.container, doc = host.ownerDocument, b = doc.createElement("button");
    const icon = (el, name) => { if (typeof obsidian.setIcon === "function") obsidian.setIcon(el, name); };
    b.className = "fsp-open ng-glass-dark"; b.type = "button";
    b.setAttribute("aria-label", L("Паук пройдёт по графу и найдёт связи, которых ещё нет", "The spider walks the graph and finds links that are missing"));
    icon(b.appendChild(doc.createElement("span")), "bug");
    b.appendChild(doc.createElement("span")).textContent = L("Паук", "Spider");
    host.appendChild(b);
    b.onclick = () => {
      if (skin.web) { skin.web.destroy(); skin.web = null; b.classList.remove("is-on"); return; }
      b.classList.add("is-on");
      skin.web = new FloraSpider.Web(skin.R, host, {
        app: this.app, icon,
        open: (path) => { const f = this.app.vault.getAbstractFileByPath(path); if (f instanceof obsidian.TFile) this.app.workspace.getLeaf("tab").openFile(f); },
        onClose: () => { skin.web = null; b.classList.remove("is-on"); },
      });
    };
    skin.spiderBtn = b;
  }

  dropSkin(leaf) {
    const sk = this.skins.get(leaf);
    if (!sk) return;
    this.skins.delete(leaf);
    if (sk.web) sk.web.destroy();
    if (sk.wall) { sk.wall.destroy(); const h = sk.kind === "canvas" ? sk.wrap : sk.container; if (h) h.classList.remove("fl-wall-on"); }
    if (sk.spiderBtn) sk.spiderBtn.remove();
    try { sk.destroy(); } catch (e) { console.error(e); }
  }

  async openFlora3D() {
    let leaf = this.app.workspace.getLeavesOfType(FLORA3D_VIEW)[0];
    if (!leaf) {
      leaf = this.app.workspace.getLeaf("tab");
      await leaf.setViewState({ type: FLORA3D_VIEW, active: true });
    }
    this.app.workspace.revealLeaf(leaf);
  }

  async openNeuron() {
    let leaf = this.app.workspace.getLeavesOfType(NEURON_VIEW)[0];
    if (!leaf) {
      leaf = this.app.workspace.getLeaf("tab");
      await leaf.setViewState({ type: NEURON_VIEW, active: true });
    }
    this.app.workspace.revealLeaf(leaf);
  }

  async openSpace() {
    let leaf = this.app.workspace.getLeavesOfType(SPACE_VIEW)[0];
    if (!leaf) {
      leaf = this.app.workspace.getLeaf("tab");
      await leaf.setViewState({ type: SPACE_VIEW, active: true });
    }
    this.app.workspace.revealLeaf(leaf);
  }

  async openAI() {
    let leaf = this.app.workspace.getLeavesOfType(AI_VIEW)[0];
    if (!leaf) {
      leaf = this.app.workspace.getLeaf("tab");
      await leaf.setViewState({ type: AI_VIEW, active: true });
    }
    this.app.workspace.revealLeaf(leaf);
  }
  // кэш проектов с ИИ лежит рядом с настройками плагина, отдельным файлом
  aiCachePath() { return ((this.manifest && this.manifest.dir) || this.app.vault.configDir + "/plugins/flora") + "/ai-cache.json"; }
  async aiLoad() {
    try { const a = this.app.vault.adapter, p = this.aiCachePath(); if (await a.exists(p)) return JSON.parse(await a.read(p)); }
    catch (e) { console.warn("Flora AI:", e); }
    return null;
  }
  async aiSave(cache) { await this.app.vault.adapter.write(this.aiCachePath(), JSON.stringify(cache)); }

  async saveSettings() { await this.saveData(this.settings); }
  async activate() {
    let leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE)[0];
    if (!leaf) {
      leaf = this.app.workspace.getLeaf("tab");
      await leaf.setViewState({ type: VIEW_TYPE, active: true });
    }
    this.app.workspace.revealLeaf(leaf);
  }
}

module.exports = NeuralGraphPlugin;
module.exports.default = NeuralGraphPlugin;

/* ------------------------------------------------------------------ */
/* Раздел «Проекты с ИИ»: стартовый экран с выбором ИИ, граф проектов,  */
/* карточка проекта, паук, который связывает проекты, и заметки.        */
/* ------------------------------------------------------------------ */
const AI_VIEW = "flora-ai";
const AI_LOOK = {
  claude: { from: "#ffc29e", to: "#d9663a", icon: "sparkles" },
  codex: { from: "#a9e6ff", to: "#2f6bff", icon: "terminal-square" },
};

class FloraAIView extends NeuralGraphView {
  getViewType() { return AI_VIEW; }
  getDisplayText() { return L("Проекты с ИИ", "AI projects"); }
  getIcon() { return "sparkles"; }

  async onOpen() {
    const el = this.contentEl;
    el.empty();
    el.addClass("ng-view"); el.addClass("fai-view");
    this.wrapEl = el.createDiv({ cls: "ng-wrap" });
    this.setWall(this.plugin.settings.wall);
    if (!FloraAI.available()) { this.showMessage(L("Проекты с ИИ работают только в Obsidian для компьютера: истории Claude и Codex лежат на диске компьютера.", "AI projects only work in Obsidian for desktop: Claude and Codex keep their histories on the computer's disk."), false); return; }
    this.cache = await this.plugin.aiLoad();
    if (this.cache && this.cache.files && Object.keys(this.cache.files).length) { this.useCache(); this.showGraph(false); }
    else await this.showStart();
  }

  async onClose() {
    this.scanning = null;
    this.closeStart(); this.closeCard(); this.closeMessage();
    await super.onClose();
  }

  ico(el, name) { if (typeof obsidian.setIcon === "function") obsidian.setIcon(el, name); }

  /* ---------- данные ---------- */
  useCache() {
    const recs = Object.values(this.cache.files || {}).map((x) => x && x.rec).filter(Boolean);
    this.B = FloraAI.build({ sessions: recs.filter((r) => r.ai), memories: recs.filter((r) => !r.ai) });
    this.links = this.cache.links || [];
  }
  visibleProjects() {
    if (!this.B) return [];
    return this.plugin.settings.aiChats === false ? this.B.projects.filter((p) => !p.chat) : this.B.projects;
  }
  async collect() { return FloraAI.graph(Object.assign({}, this.B, { projects: this.visibleProjects() }), this.links); }
  projectOf(key) { return this.B && this.B.projects.find((p) => p.key === key); }

  /* ---------- стартовый экран: какой ИИ синхронизировать ---------- */
  closeStart() {
    if (this.startR) { this.startR.destroy(); this.startR = null; }
    if (this.startEl) { this.startEl.remove(); this.startEl = null; }
  }
  async showStart() {
    this.closeCard(); this.closeMessage();
    if (this.web) { this.web.destroy(); this.web = null; if (this.spBtn) this.spBtn.toggleClass("is-on", false); }
    this.closeStart();
    const s = this.plugin.settings;
    const el = (this.startEl = this.wrapEl.createDiv({ cls: "ng-lab fai-start" }));
    const canvas = el.createEl("canvas", { cls: "ng-lab-canvas" });
    el.createDiv({ cls: "ng-lab-bloom" });
    const mark = el.createDiv({ cls: "ng-lab-mark" });
    mark.createSpan({ cls: "ng-lab-mark-flower" });
    mark.createSpan({ cls: "ng-lab-mark-word", text: "flora" });
    if (this.B) {
      const back = el.createEl("button", { cls: "fai-back ng-glass", attr: { "aria-label": L("Вернуться к графу", "Back to the graph") } });
      this.ico(back.createSpan({ cls: "fai-back-ico" }), "chevron-left");
      back.createSpan({ text: L("К графу", "Graph") });
      back.onclick = () => this.showGraph(false);
    }
    const inner = el.createDiv({ cls: "ng-lab-inner fai-inner" });
    inner.createDiv({ cls: "ng-lab-date", text: L("Синхронизация с ИИ", "Sync with AI") });
    inner.createEl("h1", { cls: "ng-lab-title fai-title", text: L("Проекты с ИИ", "AI projects") });
    inner.createDiv({ cls: "fai-lead", text: L("Выберите ИИ. Flora найдёт проекты, которые вы с ним делали, вырастит из них нейроны, а паук свяжет их между собой.", "Pick an AI. Flora finds the projects you made with it, grows them into neurons, and the spider links them together.") });
    const grid = inner.createDiv({ cls: "fai-ais" });
    const extraBox = inner.createDiv({ cls: "ng-lab-widget ng-glass fai-extra" });
    const go = inner.createEl("button", { cls: "fai-go" });
    this.ico(go.createSpan({ cls: "fai-go-ico" }), "refresh-cw");
    go.createSpan({ text: L("Синхронизировать", "Sync") });
    inner.createDiv({ cls: "fai-privacy", text: L("Всё читается только на этом компьютере и никуда не отправляется. Flora сохраняет лишь названия, даты и папки проектов.", "Everything is read on this computer only and never sent anywhere. Flora keeps only project names, dates and folders.") });

    this.startR = new NG.NeuralRenderer(canvas, { hud: false, labels: false, noWheel: true, activity: 2.6, maxFitZoom: 2.6, maxFps: 30, renderScale: 1 });
    this.startR.setData(labGraph());

    grid.createDiv({ cls: "fai-wait", text: L("Ищу истории ИИ на этом компьютере…", "Looking for AI histories on this computer…") });
    let found;
    try { found = await FloraAI.detect(s.aiExtra || []); } catch (e) { console.error("Flora AI:", e); found = {}; }
    if (this.startEl !== el) return;
    grid.empty();
    const chosen = new Set((s.aiAis || Object.keys(FloraAI.AIS)).filter((k) => found[k] && found[k].sessions));
    const syncGo = () => { go.disabled = !chosen.size; };
    for (const k in FloraAI.AIS) {
      const a = FloraAI.AIS[k], f = found[k] || { sessions: 0, memory: 0 }, look = AI_LOOK[k];
      const b = grid.createEl("button", { cls: "fai-ai ng-glass" });
      const icon = b.createSpan({ cls: "ng-lab-app-icon fai-ai-icon" });
      icon.style.setProperty("--from", look.from); icon.style.setProperty("--to", look.to);
      this.ico(icon, look.icon);
      const tx = b.createSpan({ cls: "fai-ai-text" });
      tx.createSpan({ cls: "fai-ai-name", text: a.name });
      const st = f.sessions
        ? floraNum(f.sessions) + " " + plural(f.sessions, ["сессия", "сессии", "сессий"], ["session", "sessions"]) + (f.memory ? " · " + floraNum(f.memory) + " " + plural(f.memory, ["заметка памяти", "заметки памяти", "заметок памяти"], ["memory note", "memory notes"]) : "")
        : L("Не найдено на этом компьютере", "Not found on this computer");
      tx.createSpan({ cls: "fai-ai-sub", text: st });
      const chk = b.createSpan({ cls: "fai-check" });
      this.ico(chk, "check");
      if (!f.sessions) { b.disabled = true; b.addClass("is-off"); continue; }
      b.toggleClass("is-on", chosen.has(k));
      b.onclick = async () => {
        if (chosen.has(k)) chosen.delete(k); else chosen.add(k);
        b.toggleClass("is-on", chosen.has(k));
        s.aiAis = [...chosen]; syncGo();
        await this.plugin.saveSettings();
      };
    }
    syncGo();
    go.onclick = () => { if (chosen.size) this.runSync(); };
    this.renderExtra(extraBox, found);
  }

  // папки с историей: свои по умолчанию и добавленные вручную (например, бэкап со старого компьютера)
  renderExtra(box, found) {
    const s = this.plugin.settings;
    box.empty();
    box.createDiv({ cls: "ng-lab-widget-title", text: L("Папки с историей", "History folders") });
    const list = box.createDiv({ cls: "fai-folders" });
    const home = FloraAI.homeDir();
    const short = (p) => (home && p.startsWith(home) ? "~" + p.slice(home.length) : p);
    for (const k in found) for (const src of found[k].sources) {
      const row = list.createDiv({ cls: "fai-folder" });
      const ic = row.createSpan({ cls: "ng-lab-row-icon" });
      ic.style.setProperty("--from", AI_LOOK[k].from); ic.style.setProperty("--to", AI_LOOK[k].to);
      this.ico(ic, "folder");
      const tx = row.createSpan({ cls: "ng-lab-row-text" });
      tx.createSpan({ cls: "ng-lab-row-name", text: short(src.dir) });
      tx.createSpan({ cls: "ng-lab-row-kind", text: FloraAI.AIS[k].name + " · " + floraNum(src.sessions) + " " + plural(src.sessions, ["сессия", "сессии", "сессий"], ["session", "sessions"]) });
      if (!src.own) {
        const x = row.createEl("button", { cls: "fai-folder-x", attr: { "aria-label": L("Убрать папку", "Remove the folder") } });
        this.ico(x, "x");
        x.onclick = async () => { s.aiExtra = (s.aiExtra || []).filter((e) => e.dir !== src.dir); await this.plugin.saveSettings(); this.showStart(); };
      }
    }
    const add = box.createDiv({ cls: "fai-add" });
    const input = add.createEl("input", { cls: "fai-add-input", attr: { type: "text", spellcheck: "false", placeholder: L("Ещё папка: .claude или .codex, например из бэкапа", "Another folder: .claude or .codex, for example from a backup") } });
    const btn = add.createEl("button", { cls: "fai-add-btn", text: L("Добавить", "Add") });
    const submit = async () => {
      const dir = FloraAI.expand(input.value);
      if (!dir) return;
      if (!FloraAI.exists(dir)) { new obsidian.Notice(L("Такой папки нет", "This folder does not exist")); return; }
      const ai = await FloraAI.sniff(dir);
      if (!ai) { new obsidian.Notice(L("Не похоже на историю Claude Code или Codex: внутри нет папок projects или sessions", "This does not look like a Claude Code or Codex history: there is no projects or sessions folder inside")); return; }
      s.aiExtra = (s.aiExtra || []).filter((e) => e.dir !== dir).concat([{ ai, dir }]);
      s.aiAis = [...new Set((s.aiAis || Object.keys(FloraAI.AIS)).concat([ai]))];
      await this.plugin.saveSettings();
      this.showStart();
    };
    btn.onclick = submit;
    input.addEventListener("keydown", (ev) => { if (ev.key === "Enter") submit(); });
  }

  /* ---------- синхронизация ---------- */
  async runSync() {
    const s = this.plugin.settings;
    const ais = s.aiAis && s.aiAis.length ? s.aiAis : Object.keys(FloraAI.AIS);
    this.closeStart(); this.closeCard(); this.closeMessage();
    if (this.web) { this.web.destroy(); this.web = null; if (this.spBtn) this.spBtn.toggleClass("is-on", false); }
    const loader = floraLoader(this.wrapEl);
    loader.set(L("Ищу истории ИИ", "Looking for AI histories"));
    const token = {}, t0 = performance.now();
    this.scanning = token;
    let res = null;
    try {
      res = await FloraAI.sync({
        ais, extra: s.aiExtra || [], cache: this.cache,
        onProgress: (d, n) => loader.set(L("Читаю историю  ", "Reading history  ") + floraNum(d) + " / " + floraNum(n), n ? d / n : 1),
        alive: () => this.scanning === token,
      });
    } catch (e) {
      console.error("Flora AI:", e);
      new obsidian.Notice(L("Не получилось прочитать историю ИИ: ", "Could not read the AI history: ") + (e && e.message ? e.message : e));
    }
    if (this.scanning !== token) { loader.remove(); return; }
    this.scanning = null;
    if (!res) { loader.remove(); this.showStart(); return; }
    this.cache = Object.assign({}, res.cache, { ais, links: (this.cache && this.cache.links) || [] });
    this.useCache();
    try { await this.plugin.aiSave(this.cache); } catch (e) { console.error("Flora AI:", e); }
    loader.set(L("Выращиваю нейроны", "Growing neurons"), 1);
    await new Promise((r) => window.setTimeout(r, Math.max(0, 1100 - (performance.now() - t0))));
    loader.done();
    if (!this.B.projects.length) {
      this.showMessage(L("Проектов пока не нашлось: в истории нет работы в папках проектов. Поработайте с ИИ в папке проекта и синхронизируйте снова.", "No projects found yet: the history has no work inside project folders. Work with the AI in a project folder and sync again."), true);
      return;
    }
    this.showGraph(true);
  }

  /* ---------- граф ---------- */
  showGraph(spider) {
    this.closeStart(); this.closeMessage();
    if (!this.B || !this.B.projects.length) { this.showStart(); return; }
    if (!this.renderer) {
      const s = this.plugin.settings;
      const canvas = this.wrapEl.createEl("canvas");
      this.renderer = new NG.NeuralRenderer(canvas, {
        activity: s.activity,
        onOpen: (n, ev) => this.openNode(n, ev),
        onTimeline: (tl) => this.updateTimeline(tl),
      });
      this.buildControls(this.wrapEl);
    }
    this.refresh().then(() => { if (spider && this.renderer) window.setTimeout(() => this.startSpider(), 900); });
  }

  buildControls(wrap) {
    const s = this.plugin.settings;
    const bar = wrap.createDiv({ cls: "ng-ctl" });
    const btn = (parent, icon, label, title) => {
      const b = parent.createEl("button", { cls: "ng-ctl-btn", attr: { "aria-label": title } });
      if (icon) this.ico(b.createSpan({ cls: "ng-ctl-ico" }), icon);
      if (label) b.createSpan({ cls: "ng-ctl-text", text: label });
      else b.addClass("is-icon");
      return b;
    };
    const g1 = bar.createDiv({ cls: "ng-ctl-group" });
    btn(g1, "sparkles", L("ИИ", "AI"), L("Выбрать ИИ и папки с историей", "Choose the AIs and history folders")).onclick = () => this.showStart();
    btn(g1, "refresh-cw", L("Синхронизировать", "Sync"), L("Найти новые проекты и сессии", "Find new projects and sessions")).onclick = () => this.runSync();
    const chats = btn(g1, "message-square", L("Чаты", "Chats"), L("Чаты без папки проекта", "Chats without a project folder"));
    chats.toggleClass("is-on", s.aiChats !== false);
    chats.onclick = async () => { s.aiChats = s.aiChats === false; chats.toggleClass("is-on", s.aiChats); await this.plugin.saveSettings(); this.closeCard(); this.refresh(); };
    const g2 = bar.createDiv({ cls: "ng-ctl-group" });
    const steps = [[0, L("Пауза", "Paused")], [0.5, L("Тихо", "Calm")], [1, L("Обычно", "Normal")], [2, L("Живо", "Lively")], [4, L("Буря", "Storm")]];
    const nameOf = (v) => (steps.find((x) => x[0] === v) || steps[2])[1];
    const act = btn(g2, "zap", nameOf(s.activity), L("Как часто клетки сами вспыхивают", "How often cells fire on their own"));
    act.onclick = async () => {
      const i = steps.findIndex((x) => x[0] === s.activity);
      s.activity = steps[(i + 1) % steps.length][0];
      act.querySelector(".ng-ctl-text").setText(nameOf(s.activity));
      this.renderer.opts.activity = s.activity;
      await this.plugin.saveSettings();
    };
    btn(g2, "image", "", L("Живые обои", "Live wallpaper")).onclick = () => new FloraWallModal(this.app, this.plugin).open();
    btn(g2, "scan", "", L("Показать всё (или двойной клик по фону)", "Fit all (or double-click the background)")).onclick = () => this.renderer.fit(false);
    const tlBtn = btn(g2, "history", L("Таймлайн", "Timeline"), L("Посмотреть, как появлялись проекты", "Watch your projects appear one by one"));
    tlBtn.onclick = () => { const on = !this.tlBar; tlBtn.toggleClass("is-on", on); if (on) { this.closeCard(); this.openTimeline(wrap); } else this.closeTimeline(); };
    this.tlBtn = tlBtn;
    this.spBtn = btn(g2, "bug", L("Паук", "Spider"), L("Паук пройдёт по проектам и свяжет их между собой", "The spider walks your projects and links them together"));
    this.spBtn.onclick = () => { if (this.web) { this.web.destroy(); this.web = null; this.spBtn.toggleClass("is-on", false); } else this.startSpider(); };
    btn(g2, "file-plus", L("В заметки", "To notes"), L("Сохранить проекты заметками в хранилище", "Save the projects as notes in the vault")).onclick = () => this.exportNotes();
  }

  /* ---------- паук связывает проекты ---------- */
  startSpider() {
    if (!this.renderer) return;
    if (this.web) this.web.destroy();
    this.closeCard();
    this.spBtn && this.spBtn.toggleClass("is-on", true);
    const B = this.B;
    this.web = new FloraSpider.Web(this.renderer, this.wrapEl, {
      app: this.app, icon: (el, n) => this.ico(el, n),
      kinds: FloraAI.KINDS,
      steps: [L("Читаю проекты", "Reading projects"), L("Сверяю память, папки и дни", "Comparing memory, folders and days"), L("Связываю проекты", "Linking projects")],
      note: L("Паук связывает проекты только в этом графе. Ваши файлы и истории ИИ он не трогает.", "The spider links projects only in this graph. It never touches your files or AI histories."),
      empty: L("Связей между проектами пока не нашёл.", "No links between projects yet."),
      name: (id) => { const n = this.renderer && this.renderer.byId.get(id); return n ? n.label : id; },
      scan: async (prog, alive) => {
        const P = this.visibleProjects();
        for (let i = 0; i < P.length; i++) {
          if (!alive()) return null;
          if (i % 3 === 0) { prog(i + 1, P.length, 0); await new Promise((r) => window.setTimeout(r, 30)); }
        }
        prog(P.length, P.length, 1);
        return FloraAI.links(Object.assign({}, B, { projects: P }));
      },
      open: (id, ev) => this.openNode({ id }, ev),
      onDone: (found) => this.keepLinks(found),
      onClose: () => { this.web = null; this.spBtn && this.spBtn.toggleClass("is-on", false); },
    });
  }
  async keepLinks(found) {
    this.links = (found || []).map((f) => ({ a: f.a, b: f.b, kind: f.kind, why: f.why, snippet: f.snippet || "" }));
    if (this.cache) { this.cache.links = this.links; try { await this.plugin.aiSave(this.cache); } catch (e) { console.error("Flora AI:", e); } }
    this.refresh();
  }

  /* ---------- карточка проекта, сессии или памяти ---------- */
  closeCard() { if (this.cardEl) { this.cardEl.remove(); this.cardEl = null; } }
  openNode(n) {
    const R = this.renderer;
    const node = R && R.byId.get(n.id || n.path);
    if (!node || !node.ai) return;
    try { R.fire(node, null, true); } catch { /* вспышка — украшение */ }
    this.showCard(node);
  }
  showCard(node) {
    this.closeCard();
    const c = (this.cardEl = this.wrapEl.createDiv({ cls: "fai-card" }));
    const head = c.createDiv({ cls: "fai-card-head" });
    const dot = head.createSpan({ cls: "fai-card-dot" });
    dot.style.setProperty("--c", node.color || "#fff");
    const kind = head.createSpan({ cls: "fai-card-kind" });
    const x = head.createEl("button", { cls: "fai-card-x", attr: { "aria-label": L("Закрыть", "Close") } });
    this.ico(x, "x");
    x.onclick = () => this.closeCard();
    const body = c.createDiv({ cls: "fai-card-body" });
    const t = node.ai.type;
    if (t === "project") { kind.setText(node.ai.p.chat ? L("Чат с ИИ", "AI chat") : L("Проект", "Project")); this.cardProject(body, node.ai.p, node); }
    else if (t === "session") { kind.setText(L("Сессия ", "Session · ") + FloraAI.AIS[node.ai.S.ai].name); this.cardSession(body, node.ai.S); }
    else { kind.setText(L("Память ИИ", "AI memory")); this.cardMemory(body, node.ai.M); }
    // карточка не должна закрывать саму клетку: сдвигаем вид, чтобы она оказалась справа от карточки
    const R = this.renderer;
    if (R && R.w > 700) {
      const right = c.offsetLeft + c.offsetWidth, sx = (node.x - R.cam.x) * R.cam.z + R.w / 2, sy = (node.y - R.cam.y) * R.cam.z + R.h / 2;
      if (sx < right + 60 || sx > R.w - 40 || sy < 60 || sy > R.h - 40) {
        const cx = (right + R.w) / 2;
        R.camTarget = { x: node.x - (cx - R.w / 2) / R.cam.z, y: sy < 60 || sy > R.h - 40 ? node.y : R.cam.y, z: R.cam.z };
      }
    }
  }
  fmtDate(t, year) { return t ? new Date(t).toLocaleDateString(FLORA_LANG === "ru" ? "ru-RU" : "en-US", year ? { day: "numeric", month: "short", year: "numeric" } : { day: "numeric", month: "short" }) : ""; }
  span(t0, t1) {
    if (!t0) return "";
    const y = new Date(t0).getFullYear() !== new Date(t1 || t0).getFullYear();
    const a = this.fmtDate(t0, y), b = this.fmtDate(t1 || t0, true);
    return a === b || new Date(t0).toDateString() === new Date(t1 || t0).toDateString() ? b : a + " — " + b;
  }
  section(body, title) { const s = body.createDiv({ cls: "fai-sec" }); s.createDiv({ cls: "fai-sec-title", text: title }); return s; }
  row(parent, color, name, sub, onClick) {
    const r = parent.createEl(onClick ? "button" : "div", { cls: "fai-row" });
    const d = r.createSpan({ cls: "fai-row-dot" }); d.style.setProperty("--c", color);
    const tx = r.createSpan({ cls: "fai-row-tx" });
    tx.createSpan({ cls: "fai-row-name", text: name });
    if (sub) tx.createSpan({ cls: "fai-row-sub", text: sub });
    if (onClick) r.onclick = onClick;
    return r;
  }
  actions(body) { return body.createDiv({ cls: "fai-actions" }); }
  action(parent, icon, text, fn, main) {
    const b = parent.createEl("button", { cls: "fai-act" + (main ? " is-main" : "") });
    this.ico(b.createSpan({ cls: "fai-act-ico" }), icon);
    b.createSpan({ text });
    b.onclick = fn;
    return b;
  }
  copy(text, what) {
    const done = () => new obsidian.Notice(what || L("Скопировано", "Copied"));
    try { navigator.clipboard.writeText(text).then(done, () => new obsidian.Notice(text)); } catch { new obsidian.Notice(text); }
  }
  openPath(p, reveal) {
    try {
      const sh = require("electron").shell;
      if (reveal) sh.showItemInFolder(p);
      else sh.openPath(p).then((err) => { if (err) new obsidian.Notice(err); });
    } catch { new obsidian.Notice(L("Не получилось открыть: ", "Could not open: ") + p); }
  }
  resumeCmd(S) {
    if (!S || !S.id) return "";
    const cd = S.cwd && FloraAI.exists(S.cwd) ? 'cd "' + S.cwd + '" && ' : "";
    if (!cd && S.cwd) return "";       // папки этой сессии на компьютере нет (например, история со старого ПК)
    return cd + (S.ai === "codex" ? "codex resume " + S.id : "claude --resume " + S.id);
  }

  cardProject(body, p, node) {
    body.createEl("h3", { cls: "fai-card-title", text: p.chat ? (p.sessions[0] && p.sessions[0].title) || p.name : p.name });
    if (p.path) {
      const pth = body.createEl("button", { cls: "fai-path", text: p.path, attr: { "aria-label": L("Скопировать путь", "Copy the path") } });
      pth.onclick = () => this.copy(p.path, L("Путь скопирован", "Path copied"));
    } else if (p.chat) body.createDiv({ cls: "fai-path is-muted", text: L("Чат без папки проекта", "A chat without a project folder") });
    const chips = body.createDiv({ cls: "fai-chips" });
    for (const k in p.ais) {
      const ch = chips.createSpan({ cls: "fai-chip" });
      ch.style.setProperty("--c", FloraAI.AIS[k].color);
      ch.createSpan({ cls: "fai-chip-dot" });
      ch.createSpan({ text: FloraAI.AIS[k].name + " · " + floraNum(p.ais[k]) });
    }
    for (const tl of p.tools) chips.createSpan({ cls: "fai-chip is-tool", text: FloraAI.stackName(tl) });
    if (p.fromMemory && !p.sessions.length) chips.createSpan({ cls: "fai-chip is-tool", text: L("Из памяти ИИ", "From AI memory") });
    const stats = body.createDiv({ cls: "fai-stats" });
    const stat = (n, l) => { const s = stats.createDiv({ cls: "fai-stat" }); s.createDiv({ cls: "fai-stat-n", text: n }); s.createDiv({ cls: "fai-stat-l", text: l }); };
    const days = Object.keys(p.days).length;
    stat(floraNum(p.sessions.length), plural(p.sessions.length, ["сессия", "сессии", "сессий"], ["session", "sessions"]));
    stat(floraNum(days), plural(days, ["день работы", "дня работы", "дней работы"], ["day of work", "days of work"]));
    stat(floraNum(p.prompts), plural(p.prompts, ["просьба", "просьбы", "просьб"], ["request", "requests"]));
    const when = this.span(p.t0, p.t1);
    if (when) body.createDiv({ cls: "fai-when", text: when });
    if (p.memories.length) {
      const sec = this.section(body, L("Что помнит ИИ", "What the AI remembers"));
      for (const M of p.memories.slice(0, 5)) this.row(sec, "#f0a57c", M.name, M.desc, () => this.openNode({ id: "m:" + M.name }));
    }
    if (p.sessions.length) {
      const sec = this.section(body, L("Сессии", "Sessions"));
      for (const S of p.sessions.slice(0, 8)) this.row(sec, FloraAI.AIS[S.ai].color, S.title || FloraAI.AIS[S.ai].name, this.fmtDate(S.t1 || S.t0, true) + " · " + FloraAI.AIS[S.ai].name, () => this.openNode({ id: "s:" + S.ai + ":" + S.id }));
      if (p.sessions.length > 8) sec.createDiv({ cls: "fai-more", text: L("и ещё ", "and ") + floraNum(p.sessions.length - 8) + L("", " more") });
    }
    const pid = "p:" + p.key;
    const mine = (this.links || []).filter((l) => l.a === pid || l.b === pid);
    if (mine.length) {
      const sec = this.section(body, L("Связи", "Links"));
      for (const l of mine.slice(0, 8)) {
        const other = l.a === pid ? l.b : l.a, n = this.renderer.byId.get(other);
        if (!n) continue;
        this.row(sec, (FloraAI.KINDS[l.kind] || {}).color || "#fff", n.label, l.why, () => this.openNode({ id: other }));
      }
    }
    const act = this.actions(body);
    if (p.path && FloraAI.exists(p.path)) this.action(act, "folder-open", L("Открыть папку", "Open folder"), () => this.openPath(p.path), true);
    const cmd = this.resumeCmd(p.sessions[0]);
    if (cmd) this.action(act, "terminal", L("Продолжить", "Continue"), () => this.copy(cmd, L("Команда скопирована: вставьте её в терминал", "Command copied: paste it into a terminal")));
    this.action(act, "file-plus", L("Заметка", "Note"), () => this.exportNotes([p]));
  }
  cardSession(body, S) {
    body.createEl("h3", { cls: "fai-card-title", text: S.title || FloraAI.AIS[S.ai].name });
    const when = this.span(S.t0, S.t1);
    if (when) body.createDiv({ cls: "fai-when", text: when });
    const stats = body.createDiv({ cls: "fai-stats" });
    const stat = (n, l) => { const s = stats.createDiv({ cls: "fai-stat" }); s.createDiv({ cls: "fai-stat-n", text: n }); s.createDiv({ cls: "fai-stat-l", text: l }); };
    stat(floraNum(S.prompts), plural(S.prompts, ["просьба", "просьбы", "просьб"], ["request", "requests"]));
    stat(floraNum(S.tools || 0), plural(S.tools || 0, ["действие", "действия", "действий"], ["action", "actions"]));
    stat(floraNum(Object.keys(S.days).length), plural(Object.keys(S.days).length, ["день", "дня", "дней"], ["day", "days"]));
    if (S.projects && S.projects.length) {
      const sec = this.section(body, L("Проекты", "Projects"));
      for (const k of S.projects) { const p = this.projectOf(k); if (p) this.row(sec, "#7fd6ff", p.chat ? L("Этот чат", "This chat") : p.name, p.path, () => this.openNode({ id: "p:" + k })); }
    }
    const act = this.actions(body);
    const cmd = this.resumeCmd(S);
    if (cmd) this.action(act, "terminal", L("Продолжить сессию", "Resume session"), () => this.copy(cmd, L("Команда скопирована: вставьте её в терминал", "Command copied: paste it into a terminal")), true);
    if (S.file && FloraAI.exists(S.file)) this.action(act, "folder-open", L("Файл истории", "History file"), () => this.openPath(S.file, true));
  }
  cardMemory(body, M) {
    body.createEl("h3", { cls: "fai-card-title", text: M.name });
    if (M.desc) body.createDiv({ cls: "fai-desc", text: M.desc });
    if (M.t) body.createDiv({ cls: "fai-when", text: L("Обновлено ", "Updated ") + this.fmtDate(M.t, true) });
    if (M.projects && M.projects.length) {
      const sec = this.section(body, L("Про проекты", "About the projects"));
      for (const k of M.projects) { const p = this.projectOf(k); if (p) this.row(sec, "#7fd6ff", p.name, p.path, () => this.openNode({ id: "p:" + k })); }
    }
    const act = this.actions(body);
    if (M.file && FloraAI.exists(M.file)) this.action(act, "file-text", L("Открыть заметку памяти", "Open the memory note"), () => this.openPath(M.file), true);
  }

  /* ---------- сообщения поверх пустого раздела ---------- */
  closeMessage() { if (this.msgEl) { this.msgEl.remove(); this.msgEl = null; } }
  showMessage(text, withBack) {
    this.closeMessage();
    const m = (this.msgEl = this.wrapEl.createDiv({ cls: "fai-msg ng-glass-dark" }));
    this.ico(m.createDiv({ cls: "fai-msg-ico" }), "sparkles");
    m.createDiv({ cls: "fai-msg-text", text });
    if (withBack) { const b = m.createEl("button", { cls: "fai-go", text: L("Выбрать ИИ", "Choose an AI") }); b.onclick = () => this.showStart(); }
  }

  /* ---------- проекты заметками: по одной на проект, со ссылками между связанными ---------- */
  async exportNotes(only) {
    const s = this.plugin.settings, vault = this.app.vault, mc = this.app.metadataCache;
    const folder = String(s.aiFolder || "Flora AI").replace(/^\/+|\/+$/g, "") || "Flora AI";
    const P = only || this.visibleProjects();
    if (!P.length) return;
    try {
      if (!vault.getAbstractFileByPath(folder)) await vault.createFolder(folder);
      // уже созданные Flora заметки узнаём по ключу проекта в свойствах
      const mine = new Map();
      for (const f of vault.getMarkdownFiles()) {
        if (!f.path.startsWith(folder + "/")) continue;
        const fm = (mc.getFileCache(f) || {}).frontmatter;
        if (fm && fm["flora-ai"]) mine.set(String(fm["flora-ai"]), f);
      }
      const safe = (t) => String(t).replace(/[\\/:*?"<>|#^[\]]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80) || "Project";
      const names = new Map(), taken = new Set([...mine.values()].map((f) => f.basename.toLowerCase()));
      for (const p of this.B.projects) {
        const f = mine.get(p.key);
        if (f) { names.set(p.key, f.basename); continue; }
        if (!P.includes(p)) continue;
        const base = safe(p.chat ? (p.sessions[0] && p.sessions[0].title) || p.name : p.name);
        let nm = base, i = 2;
        while (taken.has(nm.toLowerCase()) || vault.getAbstractFileByPath(folder + "/" + nm + ".md")) nm = base + " " + i++;
        taken.add(nm.toLowerCase());
        names.set(p.key, nm);
      }
      const day = (t) => { if (!t) return ""; const d = new Date(t); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
      let made = 0, updated = 0;
      for (const p of P) {
        const pid = "p:" + p.key;
        const lines = ["<!-- flora-ai:start -->"];
        lines.push("> [!info] " + L("Проект с ИИ", "AI project") + " · " + Object.keys(p.ais).map((k) => FloraAI.AIS[k].name).join(", "));
        if (p.path) lines.push("> " + L("Папка", "Folder") + ": \x60" + p.path + "\x60");
        const when = this.span(p.t0, p.t1);
        lines.push("> " + (when ? when + " · " : "") + floraNum(p.sessions.length) + " " + plural(p.sessions.length, ["сессия", "сессии", "сессий"], ["session", "sessions"]));
        if (p.memories.length) {
          lines.push("", "## " + L("Что помнит ИИ", "What the AI remembers"));
          for (const M of p.memories) lines.push("- **" + M.name + "**" + (M.desc ? " — " + M.desc : ""));
        }
        if (p.sessions.length) {
          lines.push("", "## " + L("Сессии", "Sessions"));
          for (const S of p.sessions) lines.push("- " + day(S.t1 || S.t0) + " · " + FloraAI.AIS[S.ai].name + " · " + (S.title || "…").replace(/\[\[|\]\]/g, ""));
        }
        const rel = (this.links || []).filter((l) => l.a === pid || l.b === pid);
        const linked = rel.map((l) => ({ k: (l.a === pid ? l.b : l.a).slice(2), why: l.why })).filter((x) => names.has(x.k));
        if (linked.length) {
          lines.push("", "## " + L("Связи", "Links"));
          for (const x of linked) lines.push("- [[" + names.get(x.k) + "]] — " + x.why);
        }
        lines.push("<!-- flora-ai:end -->");
        const block = lines.join("\n");
        const meta = (fm) => {
          fm["flora-ai"] = p.key;
          if (p.path) fm.folder = p.path;
          fm.ai = Object.keys(p.ais).map((k) => FloraAI.AIS[k].name);
          if (p.tools.length) fm.tools = p.tools.map((t) => FloraAI.stackName(t));
          fm.sessions = p.sessions.length;
          if (p.t0) fm.first = day(p.t0);
          if (p.t1) fm.last = day(p.t1);
          const tags = Array.isArray(fm.tags) ? fm.tags : fm.tags ? [fm.tags] : [];
          if (!tags.includes("flora-ai")) tags.push("flora-ai");
          fm.tags = tags;
        };
        let f = mine.get(p.key);
        if (f) {
          // своё у человека в заметке не трогаем: меняем только блок Flora
          await vault.process(f, (text) => /<!-- flora-ai:start -->[\s\S]*<!-- flora-ai:end -->/.test(text) ? text.replace(/<!-- flora-ai:start -->[\s\S]*<!-- flora-ai:end -->/, () => block) : text.replace(/\s*$/, "\n\n") + block + "\n");
          updated++;
        } else {
          f = await vault.create(folder + "/" + names.get(p.key) + ".md", block + "\n");
          made++;
        }
        await this.app.fileManager.processFrontMatter(f, meta);
      }
      new obsidian.Notice(L("Заметки в папке «", "Notes in the folder “") + folder + L("»: создано ", "”: created ") + made + L(", обновлено ", ", updated ") + updated);
      if (only && only.length === 1) { const f = mine.get(only[0].key) || vault.getAbstractFileByPath(folder + "/" + names.get(only[0].key) + ".md"); if (f instanceof obsidian.TFile) this.app.workspace.getLeaf("tab").openFile(f); }
    } catch (e) {
      console.error("Flora AI:", e);
      new obsidian.Notice(L("Не получилось сохранить заметки: ", "Could not save the notes: ") + (e && e.message ? e.message : e));
    }
  }
}

/* ------------------------------------------------------------------ */
/* Space Neurons — заметки хранилища как космос: чёрная дыра с          */
/* искривлённым светом или белая звезда, кометы, кольца, бусины света   */
/* по связям. Свой WebGL2-рендер с HDR-свечением, без зависимостей.     */
/* ------------------------------------------------------------------ */
const FSpace = (function () {
  "use strict";
  const GOLD = 2.399963229728653;
  const FOV = (44 * Math.PI) / 180;
  const THEMES = ["hole", "star"];
  const COLORS = [
    ["auto", null], ["white", "#ffffff"], ["green", "#5df2a0"], ["ice", "#9fdcff"],
    ["violet", "#b49bff"], ["amber", "#ffc46b"], ["rose", "#ff8fa8"],
  ];
  const DEFAULTS = {
    theme: "hole", color: "auto", glow: 1, glowSize: 0.6, nodeSize: 1.4, links: 0.5, rings: -1,
    beads: 500, beadSpeed: 1.5, spin: 0.4, comets: true, pulse: true, stars: true, names: true, sky: "auto", jets: true, debris: true,
    ai: false, saveGpu: true, quality: "high",
  };
  const GN = (function () { const v = [0.6, 0.8, -0.1], l = Math.hypot(v[0], v[1], v[2]); return v.map((x) => x / l); })();   // плоскость Млечного Пути
  const SKIES = ["auto", "nebula", "milky", "dark"];
  const QUALITY = { fast: { scale: 0.6, steps: 60, mips: 4, dust: 3000 }, high: { scale: 0.85, steps: 110, mips: 5, dust: 7000 }, max: { scale: 1, steps: 170, mips: 6, dust: 12000 } };
  const AIG = "\x01ai", ROOTG = "\x01root", OTHERG = "\x01other";
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lin = (hex) => NG.hexRgb(hex).map((c) => Math.pow(c / 255, 2.2));
  const links = (n) => floraNum(n) + " " + plural(n, ["связь", "связи", "связей"], ["link", "links"]);
  const notes = (n) => floraNum(n) + " " + plural(n, ["заметка", "заметки", "заметок"], ["note", "notes"]);

  /* ---------- матрицы (по столбцам) ---------- */
  function persp(o, fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    o.fill(0); o[0] = f / aspect; o[5] = f; o[10] = (far + near) * nf; o[11] = -1; o[14] = 2 * far * near * nf;
  }
  function lookAt(o, e, c) {
    let fx = c[0] - e[0], fy = c[1] - e[1], fz = c[2] - e[2];
    const fl = Math.hypot(fx, fy, fz) || 1; fx /= fl; fy /= fl; fz /= fl;
    let sx = -fz, sy = 0, sz = fx;
    const sl = Math.hypot(sx, sy, sz) || 1; sx /= sl; sy /= sl; sz /= sl;
    const ux = sy * fz - sz * fy, uy = sz * fx - sx * fz, uz = sx * fy - sy * fx;
    o[0] = sx; o[1] = ux; o[2] = -fx; o[3] = 0;
    o[4] = sy; o[5] = uy; o[6] = -fy; o[7] = 0;
    o[8] = sz; o[9] = uz; o[10] = -fz; o[11] = 0;
    o[12] = -(sx * e[0] + sy * e[1] + sz * e[2]); o[13] = -(ux * e[0] + uy * e[1] + uz * e[2]); o[14] = fx * e[0] + fy * e[1] + fz * e[2]; o[15] = 1;
    return { r: [sx, sy, sz], u: [ux, uy, uz], f: [fx, fy, fz] };
  }
  function mul(o, a, b) {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      let s = 0;
      for (let k = 0; k < 4; k++) s += a[k * 4 + j] * b[i * 4 + k];
      o[i * 4 + j] = s;
    }
  }
  function rotY(o, a) { o.fill(0); const c = Math.cos(a), s = Math.sin(a); o[0] = c; o[2] = -s; o[5] = 1; o[8] = s; o[10] = c; o[15] = 1; }

  /* ---------- раскладка: группы — облака вокруг центра ---------- */
  function gauss(rnd) { const u = Math.max(1e-6, rnd()), v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.283185307 * v); }
  function layout(m, theme) {
    const N = m.N, G = m.groups.length, P = new Float32Array(N * 3);
    const star = theme === "star";
    // чем больше хранилище, тем крупнее дыра, чтобы облако её не съело
    const hk = clamp(Math.pow(Math.max(1, N) / 500, 0.25), 1, 1.8);
    const Rg = (star ? 52 + 7 * Math.sqrt(G) : 104 + 9 * Math.sqrt(G)) * Math.sqrt(hk);
    const minR = (star ? 42 : 92) * hk;
    const C = m.groups.map((g, i) => {
      if (G === 1) return [0, 0, 0];
      const y = 1 - (2 * (i + 0.5)) / G, r = Math.sqrt(1 - y * y), th = i * GOLD + 0.7;
      return [Math.cos(th) * r * Rg, y * Rg * (star ? 0.95 : 0.62), Math.sin(th) * r * Rg];
    });
    for (let i = 0; i < N; i++) {
      const g = m.gi[i], rnd = NG.rand(m.nodes[i].id + "|" + theme);
      const n = m.groups[g].count;
      const sg = (G === 1 ? Rg * 0.7 : (star ? 7 : 10) + 2.3 * Math.sqrt(n)) * (0.55 + 0.45 * rnd());
      P[3 * i] = C[g][0] + gauss(rnd) * sg;
      P[3 * i + 1] = C[g][1] + gauss(rnd) * sg * (star ? 1 : 0.8);
      P[3 * i + 2] = C[g][2] + gauss(rnd) * sg;
    }
    // связанные заметки слегка тянутся друг к другу
    const Q = new Float32Array(N * 3);
    for (let it = 0; it < 3; it++) {
      Q.set(P);
      for (let i = 0; i < N; i++) {
        const a = m.adj[i], k = a.length;
        if (!k) continue;
        let x = 0, y = 0, z = 0;
        for (const j of a) { x += Q[3 * j]; y += Q[3 * j + 1]; z += Q[3 * j + 2]; }
        const w = Math.min(0.3, 0.06 * k);
        P[3 * i] += (x / k - Q[3 * i]) * w; P[3 * i + 1] += (y / k - Q[3 * i + 1]) * w; P[3 * i + 2] += (z / k - Q[3 * i + 2]) * w;
      }
    }
    // пустота вокруг дыры или звезды
    for (let i = 0; i < N; i++) {
      let x = P[3 * i], y = P[3 * i + 1], z = P[3 * i + 2];
      let r = Math.hypot(x, y, z);
      if (r < 1e-3) { const rnd = NG.rand(m.nodes[i].id); x = rnd() - 0.5; y = rnd() - 0.5; z = rnd() - 0.5; r = Math.hypot(x, y, z) || 1; }
      if (r < minR) { const k = (minR + (minR - r) * 0.35) / r; P[3 * i] = x * k; P[3 * i + 1] = y * k; P[3 * i + 2] = z * k; }
    }
    const rs = [];
    for (let i = 0; i < N; i++) rs.push(Math.hypot(P[3 * i], P[3 * i + 1], P[3 * i + 2]));
    rs.sort((a, b) => a - b);
    const R = rs.length ? rs[Math.min(rs.length - 1, Math.floor(rs.length * 0.95))] : 0;
    // у плоскости диска оставляем тонкий просвет, чтобы диск было видно с ребра
    if (!star) for (let i = 0; i < N; i++) {
      const y = P[3 * i + 1], rx = Math.hypot(P[3 * i], P[3 * i + 2]), gap = 14 * hk;
      if (Math.abs(y) < gap && rx < 200 * hk) P[3 * i + 1] = (y < 0 ? -1 : 1) * (gap + Math.abs(y) * 0.6);
    }
    return { P, R: Math.max(R, star ? 40 : 130), hs: 8 * hk };
  }

  /* ---------- шейдеры ---------- */
  const HEAD = "#version 300 es\nprecision highp float;\n";
  const NOISE = "float h3(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\n" +
    "float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}\n" +
    "float fbm(vec3 p){float a=0.5,s=0.0;for(int i=0;i<5;i++){s+=a*n3(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=0.5;}return s;}\n";
  const OCC = "float occ(vec3 w){vec3 tn=w-u_cam;float dn=length(tn);vec3 dir=tn/dn;float tc=dot(-u_cam,dir);float pr=length(-u_cam-dir*tc);return (u_occ>0.0&&dn>tc&&tc>0.0)?smoothstep(u_occ*0.85,u_occ*1.25,pr):1.0;}\n";
  // небо: звёзды трёх величин, Млечный Путь с пылью или туманность; то же небо дыра искривляет
  const SKY = "uniform vec3 u_tint,u_tint2,u_gn;uniform float u_neb,u_time,u_pix,u_stars;uniform int u_bg,u_oct;\n" +
    "vec3 h33(vec3 p){p=fract(p*vec3(0.1031,0.1030,0.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}\n" +
    "float fbs(vec3 p){float a=0.5,s=0.0;for(int i=0;i<6;i++){if(i>=u_oct)break;s+=a*n3(p);p=p*2.07+vec3(1.7,9.2,3.1);a*=0.5;}return s;}\n" +
    "vec3 starL(vec3 d,float sc,float pr,float br){vec3 id=floor(d*sc);vec3 h=h33(id);if(h.x>pr)return vec3(0.0);\n" +
    " vec3 sd=normalize(id+0.5+(h33(id+17.0)-0.5)*0.3);float a=length(d-sd);float mg=pow(h.y,7.0);float r=min(u_pix*(0.75+1.2*mg),0.28/sc);\n" +
    " float tw=0.82+0.18*sin(u_time*(1.3+h.z*3.0)+h.z*61.0);float I=exp(-a*a/(r*r))*(0.2+9.0*mg)*br*tw;\n" +
    " vec3 c=h.z<0.3?vec3(0.62,0.74,1.0):h.z<0.8?vec3(1.0,0.97,0.92):vec3(1.0,0.78,0.52);return mix(c,vec3(1.0),0.35)*I;}\n" +
    "vec3 sky(vec3 d){vec3 col=vec3(0.0);\n" +
    " float lat=dot(d,u_gn);float band=exp(-lat*lat*9.0);\n" +
    " if(u_stars>0.5){float k=u_bg==1?1.0+band*3.0:1.0;col+=starL(d,300.0,0.0022,1.0)+starL(d,640.0,0.0011*k,0.6)+starL(d,130.0,0.0045,1.5);}\n" +
    " if(u_bg==2)return col;\n" +
    " vec3 q=vec3(fbs(d*1.6),fbs(d*1.6+vec3(5.2,1.3,2.8)),fbs(d*1.6+vec3(1.7,9.2,4.1)));\n" +
    " float n=fbs(d*2.3+q*2.4+vec3(0.0,u_time*0.004,0.0));\n" +
    " if(u_bg==1){float core=exp(-lat*lat*42.0);float dust=smoothstep(0.40,0.74,fbs(d*5.5+q*1.6))*exp(-lat*lat*26.0);\n" +
    "  float grain=n3(d*90.0)*0.4+n3(d*260.0)*0.35+pow(n3(d*700.0),4.0)*1.2;\n" +
    "  vec3 glow=mix(u_tint2,u_tint,clamp(core*0.9+0.3*q.x,0.0,1.0))*(band*(0.45+0.55*n)*(0.75+0.5*grain)+core*0.7);\n" +
    "  glow*=1.0-0.9*dust;col*=1.0-0.6*dust;\n" +
    "  col+=glow*u_neb+vec3(0.85,0.38,0.62)*pow(smoothstep(0.55,0.95,n),2.0)*0.35*u_neb*band;\n" +
    " }else{float smoke=smoothstep(0.32,1.0,n);float dark=smoothstep(0.42,0.78,fbs(d*3.6+q*3.0));\n" +
    "  vec3 c=mix(u_tint2,u_tint,smoothstep(0.25,0.85,q.y))*smoke*(1.0-0.75*dark);\n" +
    "  c+=u_tint*pow(smoothstep(0.62,1.0,n),3.0)*0.9;col=col*(1.0-0.55*dark*smoke)+c*u_neb;}\n" +
    " return col;}\n";
  const SH = {
    full: HEAD + "out vec2 v_uv;void main(){vec2 p=vec2(gl_VertexID==1?3.0:-1.0,gl_VertexID==2?3.0:-1.0);v_uv=p*0.5+0.5;gl_Position=vec4(p,0.0,1.0);}",
    sky: HEAD + NOISE + SKY + "in vec2 v_uv;out vec4 o;uniform vec3 u_r,u_u,u_f;uniform vec2 u_tan;\n" +
      "void main(){vec2 q=v_uv*2.0-1.0;vec3 d=normalize(u_f+q.x*u_tan.x*u_r+q.y*u_tan.y*u_u);o=vec4(sky(d),1.0);}",
    // чёрная дыра: луч из камеры гнётся вокруг горизонта (rs = 1), диск в плоскости y = 0
    holeV: HEAD + "layout(location=0) in vec2 a_c;uniform mat4 u_vp;uniform vec3 u_r,u_u;uniform float u_size;out vec3 v_w;\n" +
      "void main(){vec3 w=(a_c.x*u_r+a_c.y*u_u)*u_size;v_w=w;gl_Position=u_vp*vec4(w,1.0);}",
    holeF: HEAD + NOISE + SKY + "in vec3 v_w;out vec4 o;uniform vec3 u_cam,u_hot,u_warm;uniform float u_bright,u_hs,u_bb;uniform int u_steps;\n" +
      "const float RB=28.0,RIN=2.6,ROUT=24.0;\n" +
      // цвет раскалённого газа по температуре (со смещением частоты)
      "vec3 bbc(float t){t=clamp(t,0.0,2.2);vec3 c=mix(vec3(0.85,0.16,0.03),vec3(1.0,0.46,0.14),smoothstep(0.2,0.75,t));c=mix(c,vec3(1.0,0.78,0.55),smoothstep(0.7,1.1,t));c=mix(c,vec3(1.0,0.96,0.9),smoothstep(1.05,1.45,t));return mix(c,vec3(0.74,0.85,1.0),smoothstep(1.5,2.1,t)*0.75);}\n" +
      "vec3 dcol(float t){return u_bb>0.5?bbc(t):mix(u_warm*0.55,u_hot,clamp(t*0.8,0.0,1.0));}\n" +
      "vec3 disk(vec3 p,vec3 v,out float a){float r=length(p.xz);float th=atan(p.z,p.x);float om=pow(r,-1.5);\n" +
      " float sw=th+u_time*om*1.5;vec2 cs=vec2(cos(sw),sin(sw));\n" +
      " float ring=n3(vec3(cs*0.9,r*6.0))*0.5+n3(vec3(cs*1.7,r*15.0))*0.3+n3(vec3(cs*3.2,r*38.0))*0.2;\n" +
      " float sp=sw+2.2*log(r);float clump=fbm(vec3(cos(sp)*1.8,sin(sp)*1.8,r*0.9));\n" +
      " float gaps=smoothstep(0.3,0.62,n3(vec3(cs*0.6,r*2.2+7.0)))*smoothstep(0.15,0.5,n3(vec3(cs*1.1,r*5.5+3.0)));\n" +
      " float dens=clamp((ring*1.15+clump*0.85-0.5)*(0.12+0.88*gaps)*1.8,0.0,1.7);\n" +
      " float x=clamp((r-RIN)/(ROUT-RIN),0.0,1.0);float edge=smoothstep(0.0,0.012,x)*pow(1.0-x,1.7);\n" +
      " float Tm=pow(RIN/r,0.75)*pow(max(0.0,1.0-sqrt(RIN*0.97/r)),0.25)*1.9;\n" +
      " vec3 vd=normalize(vec3(-p.z,0.0,p.x));float b=sqrt(0.5/r);float ct=dot(vd,-normalize(v));\n" +
      " float D=sqrt(1.0-b*b)/(1.0-b*ct);float g=sqrt(max(0.0,1.0-1.0/r))*D;\n" +
      " float I=(0.025+pow(Tm,2.6)*3.6)*pow(g,3.5);\n" +
      " a=clamp(edge*min(dens,1.0)*(0.15+0.85*smoothstep(0.35,0.9,1.0-x)),0.0,0.985);\n" +
      " return dcol(Tm*g)*I*dens*edge*u_bright;}\n" +
      "void main(){vec3 ro=u_cam/u_hs;vec3 rd=normalize(v_w-u_cam);float b=dot(ro,rd),c=dot(ro,ro)-RB*RB,h=b*b-c;if(h<0.0)discard;\n" +
      " float t0=max(0.0,-b-sqrt(h));vec3 p=ro+rd*t0,v=rd;vec3 hh=cross(p,v);float h2=dot(hh,hh);float b0=sqrt(h2);\n" +
      " vec3 acc=vec3(0.0);float al=0.0;float rmin=1e9;float gl=0.0;bool hit=false;float sc=100.0/float(u_steps);vec3 pm=p,vm=v;\n" +
      " for(int i=0;i<220;i++){if(i>=u_steps)break;float r=length(p);if(r<rmin){rmin=r;pm=p;vm=v;}if(r<1.0){hit=true;break;}\n" +
      "  if(r>RB+0.05&&dot(p,v)>0.0)break;float dt=clamp((r-0.95)*0.14,0.02,2.0)*sc;\n" +
      // светящийся газ над и под диском
      "  float rx=length(p.xz);float hg=0.06+0.075*rx;gl+=(1.0-al)*exp(-p.y*p.y/(hg*hg))*smoothstep(RIN*0.85,RIN*1.35,rx)*pow(RIN/max(rx,RIN),1.7)*(1.0-smoothstep(ROUT*0.5,ROUT,rx))*dt;\n" +
      "  v+=-0.75*h2*p/pow(r,5.0)*dt;vec3 np=p+v*dt;float r2=length(np);v+=-0.75*h2*np/pow(max(r2,0.5),5.0)*dt;\n" +
      "  if(p.y*np.y<0.0){float f=p.y/(p.y-np.y);vec3 q=mix(p,np,f);float rq=length(q.xz);\n" +
      "   if(rq>RIN&&rq<ROUT){float da;vec3 dc=disk(q,v,da);acc+=(1.0-al)*dc;al+=(1.0-al)*da;if(al>0.985)break;}}\n" +
      "  p=np;}\n" +
      " acc+=dcol(0.95)*gl*0.05*u_bright;\n" +
      // фотонное кольцо у края тени
      " float pr=(b0-2.598);float ra=1.0+0.75*dot(normalize(vec3(-pm.z,0.0,pm.x)+1e-5),-normalize(vm));acc+=(1.0-al)*dcol(1.15)*(exp(-pr*pr*1400.0)*1.15+exp(-pr*pr*40.0)*0.16)*ra*ra*u_bright;\n" +
      " if(hit)al=1.0;else{acc+=(1.0-al)*dcol(0.7)*0.35*u_bright*exp(-(rmin-1.45)*2.4);\n" +
      "  float w=1.0-smoothstep(RB*0.5,RB*0.98,b0);acc+=(1.0-al)*w*sky(normalize(v));al+=(1.0-al)*w;}\n" +
      " o=vec4(acc,al);}",
    // джеты из полюсов: лента, повёрнутая к камере
    jetV: HEAD + "uniform mat4 u_vp;uniform vec3 u_cam,u_r;uniform float u_hs,u_segs,u_len;out vec2 v_q;out vec3 v_w;\n" +
      "void main(){int ns=int(u_segs)*6;int id=gl_VertexID;int jet=id/ns;int rem=id-jet*ns;int sg=rem/6;int k=rem-sg*6;\n" +
      " float tt=(k==1||k==4||k==5)?1.0:0.0;float sd=(k==2||k==3||k==5)?1.0:-1.0;float t=(float(sg)+tt)/u_segs;float s=jet==0?1.0:-1.0;\n" +
      " vec3 p=vec3(0.0,s*u_hs*(3.0+t*u_len),0.0);vec3 tc=u_cam-p;vec3 sv=cross(vec3(0.0,1.0,0.0),tc);float sl=length(sv);sv=sl>1e-3?sv/sl:u_r;\n" +
      " float w=u_hs*(0.5+0.1*t*u_len);vec3 wp=p+sv*sd*w;v_q=vec2(sd,t);v_w=wp;gl_Position=u_vp*vec4(wp,1.0);}",
    jetF: HEAD + NOISE + "in vec2 v_q;in vec3 v_w;out vec4 o;uniform float u_time,u_jet,u_occ;uniform vec3 u_cam,u_tint;\n" + OCC +
      "void main(){float x=v_q.x,t=v_q.y;float n=n3(vec3(x*1.6,t*16.0-u_time*2.2,0.0))*0.6+n3(vec3(x*4.0,t*46.0-u_time*5.0,3.0))*0.4;\n" +
      " float core=exp(-x*x*30.0)*0.8;float sh=exp(-x*x*5.0)*0.4;float fall=pow(1.0-t,2.4)*smoothstep(0.0,0.05,t)*(1.0+exp(-t*18.0)*3.0);\n" +
      " float knots=0.35+1.1*pow(n3(vec3(0.0,t*9.0-u_time*1.3,7.0)),2.0);float I=(core*(0.4+0.9*n)*knots+sh*n*n)*fall*u_jet;o=vec4(u_tint*I*occ(v_w),0.0);}",
    // обломки на орбитах: внутренние летят быстрее внешних
    dustV: HEAD + "layout(location=0) in vec3 a_p;layout(location=1) in vec4 a_c;layout(location=2) in vec2 a_m;\n" +
      "uniform mat4 u_vp;uniform float u_time,u_hs,u_px,u_occ;uniform vec3 u_cam;out vec4 v_c;out float v_k;out float v_s;\n" + OCC +
      "void main(){float r=a_p.x;float th=a_p.y+u_time*pow(r,-1.5)*1.5;vec3 w=u_hs*vec3(r*cos(th),a_p.z*r,r*sin(th));\n" +
      " gl_Position=u_vp*vec4(w,1.0);float px=a_c.a*u_hs*u_px/max(gl_Position.w,0.5);float sz=clamp(px,0.8,6.0);gl_PointSize=sz*2.6;v_k=1.0/2.6;v_s=0.0;\n" +
      " float tw=0.75+0.25*sin(u_time*(0.7+a_m.x*2.0)+a_m.x*40.0);v_c=vec4(a_c.rgb,a_m.y*tw*occ(w)*min(1.0,px/0.8));}",
    // белая звезда в центре
    coreF: HEAD + "in vec3 v_w;out vec4 o;uniform vec3 u_tint;uniform float u_size,u_glow,u_gs,u_time;\n" +
      "void main(){vec2 q=v_w.xy;float r=length(v_w)/u_size;if(r>1.0)discard;float fl=1.0+0.04*sin(u_time*2.3)+0.03*sin(u_time*5.1);\n" +
      " float c=smoothstep(0.13,0.11,r)*7.0*fl+exp(-r*r*260.0)*1.2+exp(-r*(22.0-10.0*u_gs))*0.8*u_glow+exp(-r*5.0)*0.05*u_glow;c*=(1.0-r*r);\n" +
      " o=vec4(u_tint*c,0.0);}",
    pointV: HEAD + "layout(location=0) in vec3 a_p;layout(location=1) in vec4 a_c;layout(location=2) in vec2 a_m;\n" +
      "uniform mat4 u_vp,u_m;uniform float u_px,u_size,u_gs,u_time,u_pulse,u_dim,u_occ,u_min;uniform vec3 u_cam;out vec4 v_c;out float v_k;out float v_s;\n" + OCC +
      "void main(){vec4 w=u_m*vec4(a_p,1.0);gl_Position=u_vp*w;float px=a_c.a*u_size*u_px/max(gl_Position.w,0.5);\n" +
      " float sz=clamp(px,u_min,28.0);float sp=min(sz*(2.0+3.2*u_gs)+smoothstep(6.0,16.0,sz)*sz*1.5,160.0);gl_PointSize=sp;v_k=sz/sp;v_s=smoothstep(6.0,16.0,sz)*0.3;\n" +
      " float pulse=u_pulse*pow(max(0.0,sin(u_time*(0.25+a_m.x*0.5)+a_m.x*91.0)),80.0)*2.5;\n" +
      " float b=a_m.y>1.5?2.2:(a_m.y<0.5?u_dim:(a_m.y>1.2?1.5:1.0));\n" +
      " v_c=vec4(a_c.rgb,b*(1.0+pulse)*occ(w.xyz)*min(1.0,px/u_min));}",
    pointF: HEAD + "in vec4 v_c;in float v_k;in float v_s;out vec4 o;uniform float u_halo;\n" +
      "void main(){vec2 q=gl_PointCoord*2.0-1.0;float r2=dot(q,q);if(r2>1.0)discard;float k=max(v_k,0.02);float r=sqrt(r2);\n" +
      " float core=exp(-r2/(k*k)*2.2);float halo=exp(-r*(5.0+4.0*k))*(1.0-r2)*u_halo;\n" +
      " float spk=(exp(-abs(q.y)/k*6.0)+exp(-abs(q.x)/k*6.0))*pow(1.0-r,3.0)*v_s;\n" +
      " o=vec4(v_c.rgb*(core*1.3+halo+spk)*v_c.a,0.0);}",
    // сглаженные линии: каждая связь — лента из отрезков вдоль мягкой дуги
    ribV: HEAD + "layout(location=0) in vec3 a_a;layout(location=1) in vec3 a_b;layout(location=2) in vec4 a_c;layout(location=3) in vec2 a_x;\n" +
      "uniform mat4 u_vp,u_m;uniform vec2 u_res;uniform float u_segs,u_w,u_alpha,u_occ;uniform vec3 u_cam;out vec4 v_c;out float v_d;out float v_w;\n" + OCC +
      "void main(){int id=gl_VertexID;int sg=id/6;int k=id-sg*6;float tt=(k==1||k==4||k==5)?1.0:0.0;float sd=(k==2||k==3||k==5)?1.0:-1.0;\n" +
      " float t=(float(sg)+tt)/u_segs;vec3 mid=(a_a+a_b)*0.5;float len=length(a_b-a_a);float ml=length(mid);\n" +
      " vec3 c=mid+(ml>1e-3?mid/ml:vec3(0.0,1.0,0.0))*len*a_x.x;\n" +
      " vec3 p=mix(mix(a_a,c,t),mix(c,a_b,t),t);vec3 tg=2.0*(1.0-t)*(c-a_a)+2.0*t*(a_b-c);\n" +
      " vec4 w=u_m*vec4(p,1.0);vec4 c0=u_vp*w;vec4 c1=u_vp*(u_m*vec4(p+tg*0.01,1.0));\n" +
      " if(c0.w<0.5){gl_Position=vec4(2.0,2.0,2.0,1.0);v_c=vec4(0.0);v_d=0.0;v_w=1.0;return;}\n" +
      " vec2 s0=c0.xy/c0.w*u_res*0.5;vec2 s1=c1.xy/max(c1.w,0.01)*u_res*0.5;vec2 dr=s1-s0;float dl=length(dr);dr=dl>1e-6?dr/dl:vec2(1.0,0.0);\n" +
      " float wp=u_w*a_x.y;float wd=max(wp,1.0);float hf=wd*0.5+1.0;c0.xy+=vec2(-dr.y,dr.x)*sd*hf/(u_res*0.5)*c0.w;gl_Position=c0;\n" +
      " v_d=sd*hf;v_w=wd;float ends=0.65+0.35*abs(t*2.0-1.0);\n" +
      " v_c=vec4(a_c.rgb,a_c.a*u_alpha*occ(w.xyz)*ends*(wp/wd));}",
    ribF: HEAD + "in vec4 v_c;in float v_d;in float v_w;out vec4 o;void main(){float a=clamp(v_w*0.5+0.5-abs(v_d),0.0,1.0);o=vec4(v_c.rgb*v_c.a*a,0.0);}",
    beadV: HEAD + "layout(location=0) in vec3 a_a;layout(location=1) in vec3 a_b;layout(location=2) in vec4 a_s;\n" +
      "uniform mat4 u_vp,u_m;uniform float u_px,u_time,u_speed,u_size,u_occ,u_bend;uniform vec3 u_tint,u_cam;out vec4 v_c;out float v_k;out float v_s;\n" + OCC +
      "void main(){float f=fract(a_s.x+u_time*u_speed*a_s.y);vec3 mid=(a_a+a_b)*0.5;float ml=length(mid);vec3 c=mid+(ml>1e-3?mid/ml:vec3(0,1,0))*length(a_b-a_a)*u_bend;\n" +
      " vec4 w=u_m*vec4(mix(mix(a_a,c,f),mix(c,a_b,f),f),1.0);gl_Position=u_vp*w;\n" +
      " float px=clamp(a_s.z*u_size*u_px/max(gl_Position.w,0.5),1.0,16.0);gl_PointSize=px*3.0;v_k=1.0/3.0;v_s=0.0;\n" +
      " v_c=vec4(u_tint,sin(3.14159*f)*a_s.w*occ(w.xyz));}",
    // хвост кометы — сужающаяся лента
    tailV: HEAD + "layout(location=0) in vec4 a_o;layout(location=1) in vec3 a_n;\n" +
      "uniform mat4 u_vp;uniform vec2 u_res;uniform float u_time,u_segs,u_w,u_occ;uniform vec3 u_tint,u_cam;out vec4 v_c;out float v_d;out float v_w;\n" + OCC +
      "vec3 orb(float u){vec3 n=normalize(a_n);vec3 e1=normalize(cross(n,abs(n.y)<0.9?vec3(0,1,0):vec3(1,0,0)));vec3 e2=cross(n,e1);\n" +
      " float an=a_o.z+u_time*a_o.y-u*a_o.w*sign(a_o.y);float rr=a_o.x*(1.0+0.06*sin(an+a_o.z));return rr*(cos(an)*e1+sin(an)*e2);}\n" +
      "void main(){int id=gl_VertexID;int sg=id/6;int k=id-sg*6;float tt=(k==1||k==4||k==5)?1.0:0.0;float sd=(k==2||k==3||k==5)?1.0:-1.0;\n" +
      " float u=(float(sg)+tt)/u_segs;vec3 p=orb(u);vec4 c0=u_vp*vec4(p,1.0);vec4 c1=u_vp*vec4(orb(u+0.004),1.0);\n" +
      " if(c0.w<0.5){gl_Position=vec4(2.0,2.0,2.0,1.0);v_c=vec4(0.0);v_d=0.0;v_w=1.0;return;}\n" +
      " vec2 s0=c0.xy/c0.w*u_res*0.5;vec2 s1=c1.xy/max(c1.w,0.01)*u_res*0.5;vec2 dr=s1-s0;float dl=length(dr);dr=dl>1e-6?dr/dl:vec2(1.0,0.0);\n" +
      " float wp=u_w*(pow(1.0-u,1.4)*1.6+0.25);float wd=max(wp,1.0);float hf=wd*0.5+1.0;c0.xy+=vec2(-dr.y,dr.x)*sd*hf/(u_res*0.5)*c0.w;gl_Position=c0;\n" +
      " v_d=sd*hf;v_w=wd;v_c=vec4(u_tint,pow(1.0-u,1.8)*0.95*occ(p)*(wp/wd));}",
    cometV: HEAD + "layout(location=0) in vec4 a_o;layout(location=1) in vec3 a_n;layout(location=2) in float a_u;\n" +
      "uniform mat4 u_vp;uniform float u_time,u_px,u_occ;uniform vec3 u_tint,u_cam;out vec4 v_c;out float v_k;out float v_s;\n" + OCC +
      "void main(){vec3 n=normalize(a_n);vec3 e1=normalize(cross(n,abs(n.y)<0.9?vec3(0,1,0):vec3(1,0,0)));vec3 e2=cross(n,e1);\n" +
      " float an=a_o.z+u_time*a_o.y;float rr=a_o.x*(1.0+0.06*sin(an+a_o.z));vec3 w=rr*(cos(an)*e1+sin(an)*e2);\n" +
      " gl_Position=u_vp*vec4(w,1.0);gl_PointSize=clamp(2.2*u_px/gl_Position.w,2.5,18.0)*3.0;v_k=1.0/3.0;v_s=0.3;\n" +
      " v_c=vec4(u_tint,1.5*occ(w));}",
    bright: HEAD + "in vec2 v_uv;out vec4 o;uniform sampler2D u_t;void main(){vec3 c=texture(u_t,v_uv).rgb;float b=max(c.r,max(c.g,c.b));o=vec4(c*max(0.0,b-0.9)/max(b,1e-4),1.0);}",
    down: HEAD + "in vec2 v_uv;out vec4 o;uniform sampler2D u_t;uniform vec2 u_px;\n" +
      "void main(){vec3 c=texture(u_t,v_uv+u_px*vec2(-1,-1)).rgb+texture(u_t,v_uv+u_px*vec2(1,-1)).rgb+texture(u_t,v_uv+u_px*vec2(-1,1)).rgb+texture(u_t,v_uv+u_px*vec2(1,1)).rgb;o=vec4(c*0.25,1.0);}",
    up: HEAD + "in vec2 v_uv;out vec4 o;uniform sampler2D u_t;uniform vec2 u_px;\n" +
      "void main(){vec3 c=texture(u_t,v_uv).rgb*4.0;c+=(texture(u_t,v_uv+vec2(u_px.x,0)).rgb+texture(u_t,v_uv-vec2(u_px.x,0)).rgb+texture(u_t,v_uv+vec2(0,u_px.y)).rgb+texture(u_t,v_uv-vec2(0,u_px.y)).rgb)*2.0;\n" +
      " c+=texture(u_t,v_uv+u_px).rgb+texture(u_t,v_uv-u_px).rgb+texture(u_t,v_uv+vec2(u_px.x,-u_px.y)).rgb+texture(u_t,v_uv+vec2(-u_px.x,u_px.y)).rgb;o=vec4(c/16.0,1.0);}",
    comp: HEAD + "in vec2 v_uv;out vec4 o;uniform sampler2D u_s,u_b;uniform float u_bk;\n" +
      "vec3 aces(vec3 x){return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0);}\n" +
      "void main(){vec3 c=texture(u_s,v_uv).rgb+texture(u_b,v_uv).rgb*u_bk;c=aces(c*1.1);vec2 q=v_uv-0.5;c*=1.0-dot(q,q)*0.55;\n" +
      " c=pow(c,vec3(1.0/2.2));float d=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)/255.0;o=vec4(c+d,1.0);}",
  };

  /* ------------------------------------------------------------------ */
  class Scene {
    constructor(host, opts) {
      this.host = host; this.opts = opts || {};
      this.doc = host.ownerDocument; this.win = this.doc.defaultView || window;
      this.s = Object.assign({}, DEFAULTS, this.opts.settings || {});
      if (THEMES.indexOf(this.s.theme) < 0) this.s.theme = DEFAULTS.theme;
      if (!QUALITY[this.s.quality]) this.s.quality = DEFAULTS.quality;
      if (SKIES.indexOf(this.s.sky) < 0) this.s.sky = "auto";
      this.reduced = !!(this.win.matchMedia && this.win.matchMedia("(prefers-reduced-motion: reduce)").matches);
      this.motionOn = !this.reduced;
      this.time = 0; this.spinA = 0; this.spinK = 1; this.ease = 6;
      this.cam = { yaw: 0.35, pitch: 0.1, dist: 340, x: 0, y: 0, z: 0 };
      this.camTo = Object.assign({}, this.cam);
      this.m = null; this.sel = -1; this.hover = -1; this.focusG = -1; this.mixT = 1;
      this.V = new Float32Array(16); this.Pm = new Float32Array(16); this.VP = new Float32Array(16); this.M = new Float32Array(16);
      this.I = new Float32Array(16); this.I[0] = this.I[5] = this.I[10] = this.I[15] = 1;
      this.pointers = new Map(); this.labelPool = [];
      this.fps = 60; this._fpsN = 0; this._fpsT = 0;
      this._build();
      try { this._initGL(); } catch (e) { this._fail(e); return; }
      this._bind();
      this.resize();
      this._tick = (now) => this._frame(now);
      this.raf = this.win.requestAnimationFrame(this._tick);
    }

    /* ---------- DOM ---------- */
    _el(tag, cls, parent, text) {
      const e = this.doc.createElement(tag);
      if (cls) e.className = cls;
      if (text != null) e.textContent = text;
      if (parent) parent.appendChild(e);
      return e;
    }
    _ico(el, name) { if (el && this.opts.icon) { el.textContent = ""; this.opts.icon(el, name); } return el; }
    _btn(parent, icon, label, title) {
      const b = this._el("button", "ng-ctl-btn", parent);
      b.type = "button";
      b.setAttribute("aria-label", title || label);
      if (title) b.title = title;
      if (icon) this._ico(this._el("span", "ng-ctl-ico", b), icon);
      if (label) this._el("span", "ng-ctl-text", b, label); else b.classList.add("is-icon");
      return b;
    }
    _save() { if (this.opts.onSave) this.opts.onSave(Object.assign({}, this.s)); }

    _build() {
      const host = this.host;
      host.classList.add("fsn");
      host.tabIndex = 0;
      this.c = this._el("canvas", "fsn-canvas", host);
      this.labels = this._el("div", "fsn-labels", host);
      this.tip = this._el("div", "fsn-tip", host);

      const head = this._el("div", "fsn-head", host);
      this._el("div", "fsn-brand", head, "Space Neurons");
      this.meta = this._el("div", "fsn-meta", head);
      this.hello = this._el("div", "fsn-hello", head);
      this.card = this._el("div", "fsn-card ng-glass-dark", head);
      this.card.hidden = true;

      const top = this._el("div", "ng-ctl fsn-themes", host);
      const tg = this._el("div", "ng-ctl-group", top);
      this.themeBtns = [["hole", L("Чёрная дыра", "Black hole")], ["star", L("Звезда", "Star")]].map(([id, label]) => {
        const b = this._btn(tg, id === "hole" ? "circle-dot" : "sun", label, label);
        b.onclick = () => this.setTheme(id);
        return [id, b];
      });

      const bar = this._el("div", "ng-ctl fsn-ctl", host);
      const g1 = this._el("div", "ng-ctl-group", bar);
      this.bOver = this._btn(g1, "layout-dashboard", L("Обзор", "Overview"), L("Обзор хранилища: цифры, группы, недавние", "Vault overview: numbers, groups, recent"));
      this.bOver.onclick = () => this.toggleOverview();
      this.bPanel = this._btn(g1, "sliders-horizontal", L("Настроить", "Customize"), L("Цвет, свечение, кометы и качество", "Colour, glow, comets and quality"));
      this.bPanel.onclick = () => this._togglePanel();
      this.panel = this._el("div", "fsn-panel ng-glass-dark", host);
      this.panel.hidden = true;

      const dock = this._el("div", "ng-ctl fsn-dock", host);
      const dg = this._el("div", "ng-ctl-group", dock);
      this._btn(dg, "minus", "", L("Отдалить (−)", "Zoom out (−)")).onclick = () => this.zoom(1.35);
      this._btn(dg, "plus", "", L("Приблизить (+)", "Zoom in (+)")).onclick = () => this.zoom(1 / 1.35);
      this._btn(dg, "rotate-ccw", "", L("Сбросить вид (F)", "Reset view (F)")).onclick = () => this.fit();
      this.bPlay = this._btn(dg, "pause", "", L("Пауза (пробел)", "Pause (Space)"));
      this.bPlay.onclick = () => this.setMotion(!this.motionOn);
      this.bFull = this._btn(dg, "maximize", "", L("Во весь экран", "Full screen"));
      this.bFull.onclick = () => this.toggleFull();

      this.count = this._el("div", "fsn-count", host);
      this._el("div", "fsn-hint", host, L("Левая кнопка — вращать · правая — двигать · колесо — масштаб · двойной клик по нейрону открывает заметку",
        "Left drag to spin · right drag to move · scroll to zoom · double-click a neuron to open the note"));
      this.over = this._el("div", "fsn-over", host);
      this.over.hidden = true;
      this._buildPanel();
      this._syncTop();
    }

    _syncTop() {
      for (const [id, b] of this.themeBtns) { b.classList.toggle("is-on", this.s.theme === id); b.setAttribute("aria-pressed", String(this.s.theme === id)); }
      this._ico(this.bPlay.querySelector(".ng-ctl-ico"), this.motionOn ? "pause" : "play");
      this.bPanel.classList.toggle("is-on", !this.panel.hidden);
      this.bOver.classList.toggle("is-on", !this.over.hidden);
    }

    _buildPanel() {
      const p = this.panel, s = this.s;
      p.textContent = "";
      this._el("div", "fsn-panel-title", p, L("Настроить", "Customize"));
      const row = (label) => { const r = this._el("div", "fsn-row", p); this._el("span", "fsn-row-name", r, label); return r; };
      const sw = this._el("div", "fsn-sw", row(L("Цвет", "Colour")));
      const swb = COLORS.map(([id, hex]) => {
        const b = this._el("button", "fsn-sw-btn" + (hex ? "" : " is-auto"), sw);
        b.type = "button";
        b.title = id === "auto" ? L("Как в картине", "As in the scene") : hex;
        b.setAttribute("aria-label", b.title);
        if (hex) b.style.setProperty("--fsn-sw", hex);
        b.onclick = () => { s.color = id; syncSw(); this._save(); this._recolor(); this._buildDust(); };
        return [id, b];
      });
      const syncSw = () => swb.forEach(([id, b]) => b.classList.toggle("is-on", s.color === id));
      syncSw();
      const slider = (label, key, min, max, step, fmt, after) => {
        const r = row(label);
        const inp = this._el("input", "fsn-range", r);
        inp.type = "range"; inp.min = min; inp.max = max; inp.step = step;
        const val = this._el("span", "fsn-row-val", r);
        const get = () => (key === "rings" ? this._rings() : s[key]);
        inp.value = get(); val.textContent = fmt(get());
        inp.oninput = () => { s[key] = Number(inp.value); val.textContent = fmt(s[key]); this.dirty = true; if (after) after(false); };
        inp.onchange = () => { this._save(); if (after) after(true); };
      };
      const f2 = (v) => Number(v).toFixed(2);
      slider(L("Свечение", "Glow"), "glow", 0, 2, 0.05, f2);
      slider(L("Размер свечения", "Glow size"), "glowSize", 0, 1, 0.05, f2);
      slider(L("Размер нейронов", "Node size"), "nodeSize", 0.4, 3, 0.05, f2);
      slider(L("Связи", "Links"), "links", 0, 1.5, 0.05, f2);
      slider(L("Кольца", "Rings"), "rings", 0, 1, 0.05, f2);
      slider(L("Бусины света", "Light beads"), "beads", 0, 2000, 50, (v) => String(Math.round(v)), (done) => { if (done) this._buildBeads(); });
      slider(L("Скорость бусин", "Bead speed"), "beadSpeed", 0, 4, 0.1, f2);
      slider(L("Вращение", "Spin"), "spin", 0, 2, 0.05, f2);
      const toggle = (label, key, after) => {
        const b = this._el("button", "fsn-tg", row(label));
        b.type = "button";
        const sync = () => { b.textContent = s[key] ? L("Вкл", "On") : L("Выкл", "Off"); b.classList.toggle("is-on", !!s[key]); b.setAttribute("aria-pressed", String(!!s[key])); };
        b.onclick = () => { s[key] = !s[key]; sync(); this._save(); this.dirty = true; if (after) after(); };
        sync();
      };
      toggle(L("Кометы", "Comets"), "comets");
      toggle(L("Пульс нейронов", "Pulse"), "pulse");
      toggle(L("Звёзды", "Stars"), "stars");
      toggle(L("Названия групп", "Group names"), "names");
      if (s.theme === "hole") {
        toggle(L("Джеты", "Jets"), "jets");
        toggle(L("Обломки на орбитах", "Orbiting debris"), "debris");
      }
      if (this.opts.aiAvailable) toggle(L("Проекты с ИИ", "AI projects"), "ai", () => { if (this.opts.onAI) this.opts.onAI(s.ai); });
      toggle(L("Беречь видеокарту в фоне", "Save GPU in background"), "saveGpu");
      const sky = this._el("div", "fsn-seg is-wrap", row(L("Фон", "Background")));
      const skb = [["auto", L("Авто", "Auto")], ["nebula", L("Туманность", "Nebula")], ["milky", L("Млечный Путь", "Milky Way")], ["dark", L("Тьма", "Dark")]].map(([id, label]) => {
        const b = this._el("button", "fsn-seg-btn", sky, label);
        b.type = "button";
        b.onclick = () => { s.sky = id; syncS(); this._save(); this.dirty = true; };
        return [id, b];
      });
      const syncS = () => skb.forEach(([id, b]) => b.classList.toggle("is-on", s.sky === id));
      syncS();
      const seg = this._el("div", "fsn-seg", row(L("Качество", "Quality")));
      const qb = [["fast", L("Быстро", "Fast")], ["high", L("Высокое", "High")], ["max", L("Макс", "Max")]].map(([id, label]) => {
        const b = this._el("button", "fsn-seg-btn", seg, label);
        b.type = "button";
        b.onclick = () => { s.quality = id; syncQ(); this._save(); this._buildDust(); this.resize(); };
        return [id, b];
      });
      const syncQ = () => qb.forEach(([id, b]) => b.classList.toggle("is-on", s.quality === id));
      syncQ();
      const reset = this._el("button", "fsn-reset", p, L("Вернуть как было", "Reset to default"));
      reset.type = "button";
      reset.onclick = () => {
        const keep = { theme: s.theme, ai: s.ai };
        Object.assign(s, DEFAULTS, keep);
        this._save(); this._buildPanel(); this._recolor(); this.resize();
      };
    }
    _togglePanel(force) {
      const on = force != null ? force : this.panel.hidden;
      this.panel.hidden = !on;
      if (on) this.over.hidden = true;
      this._syncTop();
    }
    _skyMode() { const k = this.s.sky; return k === "nebula" ? 0 : k === "milky" ? 1 : k === "dark" ? 2 : this.s.theme === "star" ? 1 : 0; }
    _rings() { return this.s.rings >= 0 ? this.s.rings : this.s.theme === "star" ? 0.25 : 0.06; }

    _fail(e) {
      console.error("Space Neurons:", e);
      this.failed = true;
      const n = this._el("div", "fsn-fail ng-glass-dark", this.host);
      this._el("div", "fsn-fail-title", n, L("Не удалось включить WebGL 2", "Could not start WebGL 2"));
      this._el("div", "fsn-fail-text", n, L("Space Neurons рисует космос видеокартой. Проверьте, что в Obsidian включено аппаратное ускорение.", "Space Neurons draws with the GPU. Check that hardware acceleration is on in Obsidian."));
      if (this.opts.onReady) this.opts.onReady();
    }

    /* ---------- WebGL ---------- */
    _prog(vs, fs) {
      const gl = this.gl;
      const sh = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
        return s;
      };
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
      return { p, u };
    }
    _initGL() {
      const gl = this.c.getContext("webgl2", { antialias: false, alpha: false, depth: false, premultipliedAlpha: false, powerPreference: "high-performance" });
      if (!gl) throw new Error("no webgl2");
      this.gl = gl;
      this.hdr = !!gl.getExtension("EXT_color_buffer_float");
      gl.getExtension("OES_texture_float_linear");
      this.P = {
        sky: this._prog(SH.full, SH.sky), hole: this._prog(SH.holeV, SH.holeF), core: this._prog(SH.holeV, SH.coreF),
        point: this._prog(SH.pointV, SH.pointF), rib: this._prog(SH.ribV, SH.ribF), bead: this._prog(SH.beadV, SH.pointF),
        comet: this._prog(SH.cometV, SH.pointF), tail: this._prog(SH.tailV, SH.ribF),
        jet: this._prog(SH.jetV, SH.jetF), dust: this._prog(SH.dustV, SH.pointF),
        bright: this._prog(SH.full, SH.bright), down: this._prog(SH.full, SH.down), up: this._prog(SH.full, SH.up), comp: this._prog(SH.full, SH.comp),
      };
      this.vEmpty = gl.createVertexArray();
      const quad = (this.vQuad = gl.createVertexArray());
      gl.bindVertexArray(quad);
      this.qBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.qBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      this.B = {};
      this._buildComets();
      this._buildDust();
    }
    _vao(name, layout, data, inst) {
      const gl = this.gl;
      let o = this.B[name];
      if (!o) { o = this.B[name] = { vao: gl.createVertexArray(), buf: gl.createBuffer(), n: 0, cap: -1 }; }
      gl.bindVertexArray(o.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, o.buf);
      if (o.cap === data.length) gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
      else { gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); o.cap = data.length; }
      const stride = layout.reduce((a, b) => a + b, 0) * 4;
      let off = 0;
      layout.forEach((sz, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, sz, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(i, inst ? 1 : 0); off += sz * 4; });
      gl.bindVertexArray(null);
      o.n = data.length / (stride / 4);
      return o;
    }
    _target(w, h, hdr) {
      const gl = this.gl, tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (hdr && this.hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { tex, fb, w, h };
    }
    _freeTargets() {
      const gl = this.gl;
      for (const t of this.T || []) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }
      this.T = null;
    }
    resize() {
      if (!this.gl) return;
      const r = this.host.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
      const Q = QUALITY[this.s.quality];
      const dpr = Math.min(this.win.devicePixelRatio || 1, this.s.quality === "max" ? 2 : 1.5);
      const k = dpr * Q.scale * (this.slow ? 0.75 : 1);
      const W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k));
      if (this.T && this.T[0].w === W && this.T[0].h === H && this.w === w && this.h === h) return;
      this.w = w; this.h = h;
      this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr);
      this._freeTargets();
      const T = [this._target(W, H, true)];
      let bw = W >> 1, bh = H >> 1;
      for (let i = 0; i < Q.mips && bw > 2 && bh > 2; i++) { T.push(this._target(bw, bh, true)); bw >>= 1; bh >>= 1; }
      this.T = T;
      this.dirty = true;
    }

    /* ---------- декорации: звёзды, кометы, кольца ---------- */
    _buildComets() {
      const rnd = NG.rand("fsn-comets"), C = 11, H = new Float32Array(C * 8);
      for (let c = 0; c < C; c++) {
        let nx = rnd() - 0.5, ny = rnd() * 0.9 + 0.4, nz = rnd() - 0.5;
        const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
        const o = [1.15 + rnd() * 1.25, (0.05 + rnd() * 0.09) * (rnd() < 0.5 ? -1 : 1), rnd() * 6.283, 0.5 + rnd() * 0.9];
        H.set([o[0], o[1], o[2], o[3], nx, ny, nz, 0], c * 8);
      }
      this._vao("cometH", [4, 3, 1], H);
      const I = new Float32Array(C * 7);
      for (let c = 0; c < C; c++) I.set(H.subarray(c * 8, c * 8 + 7), c * 7);
      this._vao("cometI", [4, 3], I, true);
    }
    // обломки и газ на орбитах вокруг дыры; радиусы в радиусах горизонта
    _buildDust() {
      if (!this.gl) return;
      const n = QUALITY[this.s.quality].dust, rnd = NG.rand("fsn-dust"), D = new Float32Array(n * 9), tint = this._tint();
      for (let i = 0; i < n; i++) {
        const belt = rnd() < 0.3;
        const r = belt ? 13 + gauss(rnd) * 2.2 : 3.4 + Math.pow(rnd(), 0.9) * 32;
        const th = rnd() * 6.2832, yk = gauss(rnd) * (rnd() < 0.12 ? 0.05 : 0.012);
        const t = Math.min(1.4, Math.pow(2.6 / Math.max(r, 2.6), 0.75) * 1.7);
        let col = t > 1 ? [1, 0.95, 0.86] : [1, 0.3 + 0.62 * t, 0.1 + 0.6 * t * t];
        if (tint) col = tint.map((c, k) => c * 0.7 + col[k] * 0.3);
        const b = (0.2 + 0.8 * rnd()) * Math.pow(Math.min(1, 7 / r), 0.7) * (belt ? 1.1 : 0.85);
        D.set([Math.max(3.1, r), th, yk, col[0], col[1], col[2], 0.04 + 0.12 * Math.pow(rnd(), 3), rnd(), b], i * 9);
      }
      this._vao("dust", [3, 4, 2], D);
    }
    _buildRings() {
      const R = this.lay ? this.lay.R : 100, rnd = NG.rand("fsn-rings|" + this.s.theme), N = 20, S = 160;
      const D = new Float32Array(N * S * 12);
      let q = 0;
      for (let i = 0; i < N; i++) {
        const rr = R * (0.55 + rnd() * 0.9);
        let nx = (rnd() - 0.5) * 1.1, ny = 1, nz = (rnd() - 0.5) * 1.1;
        const nl = Math.hypot(nx, ny, nz); nx /= nl; ny /= nl; nz /= nl;
        // два вектора в плоскости кольца
        let ax = nz, ay = 0, az = -nx;
        const al = Math.hypot(ax, ay, az) || 1; ax /= al; ay /= al; az /= al;
        if (al < 1e-3) { ax = 1; ay = 0; az = 0; }
        const bx = ny * az - nz * ay, by = nz * ax - nx * az, bz = nx * ay - ny * ax;
        const a0 = 0.25 + rnd() * 0.5, ph = rnd() * 6.28;
        const at = (t) => { const an = t * 6.2832, c = Math.cos(an) * rr, s = Math.sin(an) * rr; return [ax * c + bx * s, ay * c + by * s, az * c + bz * s]; };
        for (let k = 0; k < S; k++) {
          const p0 = at(k / S), p1 = at((k + 1) / S), an = ((k + 0.5) / S) * 6.2832;
          D.set([p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], 1, 1, 1, a0 * (0.3 + 0.7 * Math.abs(Math.sin(an * 1.5 + ph))), 0, 0.9], q); q += 12;
        }
      }
      this._vao("rings", [3, 3, 4, 2], D, true);
    }

    /* ---------- данные ---------- */
    // g: { nodes: [{ id, title, folder, tags, mtime, ctime, ai? }], edges: [{ a, b }] }
    setData(g) {
      if (this.failed) return;
      const nodes = g.nodes, N = nodes.length, index = new Map(nodes.map((n, i) => [n.id, i]));
      const adj = nodes.map(() => []), adjE = nodes.map(() => []), edges = [], seen = new Set();
      for (const e of g.edges) {
        const a = index.get(e.a), b = index.get(e.b);
        if (a == null || b == null || a === b) continue;
        const k = a < b ? a + ":" + b : b + ":" + a;
        if (seen.has(k)) continue;
        seen.add(k);
        adjE[a].push(edges.length); adjE[b].push(edges.length);
        edges.push([a, b]); adj[a].push(b); adj[b].push(a);
      }
      // группы — верхние папки: самые крупные отдельно, остальные вместе
      const top = (n) => (n.ai ? AIG : n.folder ? n.folder.split("/")[0] : ROOTG);
      const cnt = new Map();
      for (const n of nodes) { const k = top(n); cnt.set(k, (cnt.get(k) || 0) + 1); }
      const keys = [...cnt.keys()].filter((k) => k !== AIG).sort((a, b) => cnt.get(b) - cnt.get(a));
      const MAXG = 14, main = new Set(keys.slice(0, keys.length > MAXG ? MAXG - 1 : MAXG));
      if (cnt.has(AIG)) main.add(AIG);
      const gname = (k) => (k === AIG ? L("Проекты с ИИ", "AI projects") : k === ROOTG ? L("Корень хранилища", "Vault root") : k === OTHERG ? L("Другое", "Other") : k);
      const gk = nodes.map((n) => (main.has(top(n)) ? top(n) : OTHERG));
      const gc = new Map();
      for (const k of gk) gc.set(k, (gc.get(k) || 0) + 1);
      const order = [...gc.keys()].sort((a, b) => (a === OTHERG) - (b === OTHERG) || gc.get(b) - gc.get(a));
      const gix = new Map(order.map((k, i) => [k, i]));
      const groups = order.map((k) => ({ key: k, name: gname(k), count: gc.get(k), links: 0, c: [0, 0, 0] }));
      const gi = new Int32Array(N);
      for (let i = 0; i < N; i++) gi[i] = gix.get(gk[i]);
      for (const [a, b] of edges) { groups[gi[a]].links++; if (gi[b] !== gi[a]) groups[gi[b]].links++; }
      const deg = adj.map((a) => a.length);
      const old = this.m && this.sel >= 0 ? this.m.nodes[this.sel].id : null;
      this.m = { nodes, N, edges, adj, adjE, deg, groups, gi, index };
      this.sel = old != null && index.has(old) ? index.get(old) : -1;
      this.hover = -1; this.focusG = -1;
      this._place(!this._readyOnce);
      if (this.sel < 0) this._showCard(-1); else this._fillCard(this.sel);
      this.count.textContent = notes(N) + " · " + floraNum(groups.length) + " " + plural(groups.length, ["группа", "группы", "групп"], ["group", "groups"]) + " · " + links(edges.length);
      if (!this._readyOnce) {
        this._readyOnce = true;
        if (!this.reduced && this.s.theme === "hole") {
          // открытие: камера издалека и сверху медленно подлетает к дыре
          Object.assign(this.cam, { dist: this.camTo.dist * 2.3, pitch: 0.62, yaw: this.camTo.yaw - 1.1 });
          this.ease = 0.55;
        }
        if (this.opts.onReady) this.win.setTimeout(() => this.opts.onReady(), 60);
      }
      if (!this.over.hidden) this._fillOverview();
    }

    // раскладка под текущую картину; при смене картины нейроны перелетают
    _place(instant) {
      const m = this.m;
      if (!m) return;
      const lay = layout(m, this.s.theme);
      const cur = this.Pcur && this.Pcur.length === lay.P.length && !instant ? this.Pcur : null;
      this.lay = lay;
      this.Pto = lay.P;
      this.Pfrom = cur ? new Float32Array(cur) : null;
      this.mixT = cur ? 0 : 1;
      this.Pcur = new Float32Array(cur || lay.P);
      for (const g of m.groups) g.c = [0, 0, 0];
      for (let i = 0; i < m.N; i++) { const g = m.groups[m.gi[i]]; g.c[0] += lay.P[3 * i] / g.count; g.c[1] += lay.P[3 * i + 1] / g.count; g.c[2] += lay.P[3 * i + 2] / g.count; }
      this._recolor();
      this._buildRings();
      if (instant) this.fit(true);
    }

    _tint() {
      const c = COLORS.find((x) => x[0] === this.s.color);
      return c && c[1] ? lin(c[1]) : null;
    }
    _recolor() {
      const m = this.m;
      if (!m || !this.gl) return;
      const tint = this._tint(), star = this.s.theme === "star";
      const base = tint || (star ? [1, 1, 1] : lin("#f6efe4"));
      const P = this.Pcur, N = m.N, D = new Float32Array(N * 9);
      const hl = this.sel >= 0 ? new Set([this.sel, ...m.adj[this.sel]]) : null;
      const fg = this.focusG, dens = clamp(Math.sqrt(900 / Math.max(1, N)), 0.55, 1);
      for (let i = 0; i < N; i++) {
        const n = m.nodes[i], rnd = NG.rand(n.id + "#c");
        const k = (0.5 + 0.5 * rnd()) * dens;
        const tw = rnd(), col = n.ai && n.color && !tint ? lin(n.color) : tint ? base : [base[0] * (tw < 0.2 ? 0.82 : 1), base[1] * (tw < 0.2 ? 0.9 : tw > 0.85 ? 0.92 : 1), base[2] * (tw > 0.85 ? 0.8 : 1)];
        const size = (1 + 0.85 * Math.log2(1 + m.deg[i])) * (n.ai ? 1.5 : 1);
        const h = hl ? (i === this.sel ? 2 : hl.has(i) ? 1.3 : 0) : fg >= 0 ? (m.gi[i] === fg ? 1.3 : 0) : 1;
        D.set([P[3 * i], P[3 * i + 1], P[3 * i + 2], col[0] * k, col[1] * k, col[2] * k, size, rnd(), h], i * 9);
      }
      this._vao("nodes", [3, 4, 2], D);
      const E = m.edges.length, LD = new Float32Array(Math.max(1, E) * 12), bend = star ? 0.08 : 0.16;
      const lc = tint || (star ? [1, 1, 1] : lin("#eadfcc"));
      for (let e = 0; e < E; e++) {
        const [a, b] = m.edges[e];
        const al = hl ? (a === this.sel || b === this.sel ? 1.6 : 0.12) : fg >= 0 ? (m.gi[a] === fg || m.gi[b] === fg ? 0.8 : 0.1) : 0.5;
        LD.set([P[3 * a], P[3 * a + 1], P[3 * a + 2], P[3 * b], P[3 * b + 1], P[3 * b + 2], lc[0], lc[1], lc[2], al, bend, al > 1 ? 1.7 : 1], e * 12);
      }
      this._vao("links", [3, 3, 4, 2], E ? LD : new Float32Array(0), true);
      this._buildBeads();
      this.dirty = true;
    }
    _buildBeads() {
      const m = this.m;
      if (!m || !this.gl) return;
      const E = m.edges.length, nb = E ? Math.round(this.s.beads) : 0, P = this.Pcur;
      const D = new Float32Array(Math.max(1, nb) * 10), rnd = NG.rand("fsn-beads");
      const own = this.sel >= 0 ? m.adjE[this.sel] : this.focusG >= 0 ? null : null;
      let q = 0;
      for (let k = 0; k < nb; k++) {
        let e = (rnd() * E) | 0;
        if (own && own.length && rnd() < 0.7) e = own[(rnd() * own.length) | 0];
        let [a, b] = m.edges[e];
        if (rnd() < 0.5) { const t = a; a = b; b = t; }
        const len = Math.hypot(P[3 * a] - P[3 * b], P[3 * a + 1] - P[3 * b + 1], P[3 * a + 2] - P[3 * b + 2]) || 1;
        D.set([P[3 * a], P[3 * a + 1], P[3 * a + 2], P[3 * b], P[3 * b + 1], P[3 * b + 2], rnd(), 6 / len, 0.7 + rnd() * 0.6, 0.6 + rnd() * 0.6], q); q += 10;
      }
      this._vao("beads", [3, 3, 4], nb ? D : new Float32Array(0));
    }

    /* ---------- картины ---------- */
    setTheme(id) {
      if (THEMES.indexOf(id) < 0 || id === this.s.theme) return;
      this.s.theme = id;
      this._save();
      this._syncTop();
      this._buildPanel();
      this._place(false);
      this.fit();
    }

    /* ---------- камера ---------- */
    fit(instant) {
      const R = this.lay ? this.lay.R : 120, star = this.s.theme === "star";
      const narrow = this.w && this.h && this.w < this.h * 1.2 ? (this.h * 1.2) / this.w : 1;
      const hs = this.lay ? this.lay.hs : 8;
      const d = ((star ? R * 1.25 : Math.max(R * 1.02, hs * 19)) / Math.tan(FOV / 2)) * narrow;
      Object.assign(this.camTo, { x: 0, y: 0, z: 0, dist: clamp(d, 60, 2400), pitch: star ? 0.32 : 0.16 });
      if (instant) Object.assign(this.cam, this.camTo);
      this.focusG = -1;
      if (this.sel >= 0) this.select(-1); else this._recolor();
    }
    zoom(k) { this.camTo.dist = clamp(this.camTo.dist * k, this._minDist(), 3000); this.dirty = true; }
    _minDist() { return this.s.theme === "star" || this.focusG >= 0 || this.sel >= 0 ? 25 : 9 * (this.lay ? this.lay.hs : 8); }
    _rot(p) { const a = this.spinA, c = Math.cos(a), s = Math.sin(a); return [c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]]; }
    _world(i) { const P = this.Pcur; return this._rot([P[3 * i], P[3 * i + 1], P[3 * i + 2]]); }
    focusGroup(g) {
      const m = this.m;
      if (!m || !m.groups[g]) return;
      this.sel = -1; this._showCard(-1);
      this.focusG = g;
      const G = m.groups[g], w = this._rot(G.c);
      Object.assign(this.camTo, { x: w[0], y: w[1], z: w[2], dist: clamp(80 + 30 * Math.sqrt(G.count), 110, 700) });
      this._recolor();
    }
    select(i, fly) {
      const m = this.m;
      if (!m) return;
      this.sel = i;
      if (i >= 0) {
        this.focusG = -1;
        if (fly) { const w = this._world(i); Object.assign(this.camTo, { x: w[0], y: w[1], z: w[2], dist: Math.min(this.camTo.dist, 160) }); }
        this._fillCard(i);
      } else this._showCard(-1);
      this._recolor();
    }
    _showCard(i) { this.card.hidden = i < 0; this.hello.hidden = i >= 0; }
    _fillCard(i) {
      const m = this.m, n = m.nodes[i], c = this.card;
      c.textContent = "";
      this._showCard(i);
      const close = this._el("button", "fsn-card-x", c);
      close.type = "button"; close.setAttribute("aria-label", L("Закрыть", "Close"));
      this._ico(close, "x");
      close.onclick = () => this.select(-1);
      this._el("div", "fsn-card-kicker", c, n.ai ? L("Проект с ИИ", "AI project") + (n.aiName ? " · " + n.aiName : "") : m.groups[m.gi[i]].name);
      this._el("div", "fsn-card-title", c, n.title);
      const path = n.ai ? n.path : n.folder;
      if (path && path !== m.groups[m.gi[i]].name) this._el("div", "fsn-card-path", c, path);
      const meta = [links(m.deg[i])];
      if (n.ai && n.sessions) meta.push(floraNum(n.sessions) + " " + plural(n.sessions, ["сессия", "сессии", "сессий"], ["session", "sessions"]));
      if (n.mtime) meta.push((n.ai ? L("работа ", "worked on ") : L("изменена ", "edited ")) + ago(n.mtime));
      this._el("div", "fsn-card-meta", c, meta.join(" · "));
      if (n.tags && n.tags.length) {
        const t = this._el("div", "fsn-card-tags", c);
        for (const tag of n.tags.slice(0, 6)) this._el("span", "fsn-chip", t, "#" + tag);
      }
      const nb = m.adj[i].slice().sort((a, b) => m.deg[b] - m.deg[a]).slice(0, 7);
      if (nb.length) {
        this._el("div", "fsn-card-h", c, L("Связана с", "Linked to"));
        const list = this._el("div", "fsn-card-list", c);
        for (const j of nb) {
          const b = this._el("button", "fsn-card-link", list, m.nodes[j].title);
          b.type = "button";
          b.onclick = () => this.select(j, true);
        }
      }
      const act = this._el("div", "fsn-card-actions", c);
      const open = this._el("button", "fsn-card-btn is-main", act, n.ai ? L("Открыть в «Проектах с ИИ»", "Open in AI projects") : L("Открыть заметку", "Open note"));
      open.type = "button";
      open.onclick = (ev) => { if (this.opts.onOpen) this.opts.onOpen(n, ev); };
      const fly = this._el("button", "fsn-card-btn", act, L("Показать", "Fly to"));
      fly.type = "button";
      fly.onclick = () => this.select(i, true);
    }

    setMotion(on) {
      this.motionOn = !!on;
      this._syncTop();
      this.dirty = true;
    }
    toggleFull() {
      const d = this.doc;
      if (d.fullscreenElement) d.exitFullscreen().catch(() => {});
      else if (this.host.requestFullscreen) this.host.requestFullscreen().catch(() => {});
    }

    /* ---------- ввод ---------- */
    _bind() {
      const c = this.c, off = (this._off = []);
      const on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); off.push(() => el.removeEventListener(ev, fn, o)); };
      on(c, "contextmenu", (e) => e.preventDefault());
      on(c, "pointerdown", (e) => {
        try { c.setPointerCapture(e.pointerId); } catch (err) { /* ничего */ }
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button, shift: e.shiftKey });
        this._moved = 0; this.ease = 6;
        this.host.focus({ preventScroll: true });
      });
      on(c, "pointermove", (e) => {
        const p = this.pointers.get(e.pointerId);
        if (!p) { this._hoverAt(e); return; }
        const dx = e.clientX - p.x, dy = e.clientY - p.y;
        p.x = e.clientX; p.y = e.clientY;
        this._moved += Math.abs(dx) + Math.abs(dy);
        const T = this.camTo;
        if (this.pointers.size >= 2) {
          const pts = [...this.pointers.values()];
          const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (this._pinch) T.dist = clamp(T.dist * (this._pinch / Math.max(1, d)), this._minDist(), 3000);
          this._pinch = d;
          return;
        }
        if (p.b === 2 || p.b === 1 || p.shift) {
          const k = T.dist * 0.0016, B = this.basis;
          if (B) { T.x += (-dx * B.r[0] + dy * B.u[0]) * k; T.y += (-dx * B.r[1] + dy * B.u[1]) * k; T.z += (-dx * B.r[2] + dy * B.u[2]) * k; }
        } else {
          T.yaw -= dx * 0.006;
          T.pitch = clamp(T.pitch + dy * 0.005, -1.5, 1.5);
        }
        this.dirty = true;
      });
      const up = (e) => {
        const p = this.pointers.get(e.pointerId);
        this.pointers.delete(e.pointerId);
        if (this.pointers.size < 2) this._pinch = 0;
        if (!p || this._moved >= 5 || p.b !== 0 || e.type === "pointercancel") return;
        const i = this._pick(e), now = performance.now(), lc = this._lastClick;
        if (lc && lc.i === i && now - lc.t < 380) {
          this._lastClick = null;
          if (i >= 0) { if (this.opts.onOpen) this.opts.onOpen(this.m.nodes[i], e); } else this.fit();
          return;
        }
        this._lastClick = { i, t: now };
        if (i >= 0) this.select(i); else if (this.sel >= 0) this.select(-1);
      };
      on(c, "pointerup", up); on(c, "pointercancel", up);
      on(c, "pointerleave", () => { this.hover = -1; this.tip.classList.remove("is-on"); });
      on(c, "wheel", (e) => { e.preventDefault(); this.ease = 6; this.zoom(Math.exp(clamp(e.deltaY, -120, 120) * 0.0022)); }, { passive: false });
      on(this.host, "keydown", (e) => {
        const tag = e.target && e.target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA") { if (e.key === "Escape") this.toggleOverview(false); return; }
        if (e.key === " ") { e.preventDefault(); this.setMotion(!this.motionOn); }
        else if (e.key === "f" || e.key === "F" || e.key === "а" || e.key === "А") { if (this.sel >= 0) this.select(this.sel, true); else this.fit(); }
        else if (e.key === "+" || e.key === "=") this.zoom(1 / 1.25);
        else if (e.key === "-") this.zoom(1.25);
        else if (e.key === "Escape") {
          if (!this.over.hidden) this.toggleOverview(false);
          else if (!this.panel.hidden) this._togglePanel(false);
          else if (this.sel >= 0) this.select(-1);
          else if (this.focusG >= 0) this.fit();
        }
      });
      if (typeof ResizeObserver !== "undefined") { this._ro = new ResizeObserver(() => this.resize()); this._ro.observe(this.host); }
      on(this.doc, "fullscreenchange", () => this._ico(this.bFull.querySelector(".ng-ctl-ico"), this.doc.fullscreenElement ? "minimize" : "maximize"));
    }
    _proj(w) {
      const M = this.VP, x = w[0], y = w[1], z = w[2];
      const cw = M[3] * x + M[7] * y + M[11] * z + M[15];
      if (cw <= 0.5) return null;
      return [((M[0] * x + M[4] * y + M[8] * z + M[12]) / cw * 0.5 + 0.5) * this.w, (0.5 - ((M[1] * x + M[5] * y + M[9] * z + M[13]) / cw) * 0.5) * this.h, cw];
    }
    _pick(e) {
      const m = this.m;
      if (!m || !this.basis) return -1;
      const r = this.c.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      const px = this.h / (2 * Math.tan(FOV / 2));
      let best = -1, bd = 1e9;
      for (let i = 0; i < m.N; i++) {
        const p = this._proj(this._world(i));
        if (!p) continue;
        const size = (1 + 0.85 * Math.log2(1 + m.deg[i])) * this.s.nodeSize * (this.s.theme === "star" ? 0.4 : 0.55) * px / p[2];
        const lim = Math.max(7, size * 0.9), d = Math.hypot(p[0] - mx, p[1] - my);
        if (d < lim) { const sc = d / lim + p[2] * 1e-4; if (sc < bd) { bd = sc; best = i; } }
      }
      return best;
    }
    _hoverAt(e) {
      this._hoverE = e;
      if (this._hoverT) return;
      this._hoverT = this.win.requestAnimationFrame(() => {
        this._hoverT = 0;
        const ev = this._hoverE, i = this._pick(ev), t = this.tip;
        this.c.classList.toggle("is-hot", i >= 0);
        this.hover = i;
        if (i < 0) { t.classList.remove("is-on"); return; }
        const n = this.m.nodes[i];
        t.textContent = "";
        this._el("div", "fsn-tip-title", t, n.title);
        this._el("div", "fsn-tip-meta", t, (n.ai ? L("Проект с ИИ", "AI project") : n.folder || L("Корень хранилища", "Vault root")) + " · " + links(this.m.deg[i]));
        const r = this.host.getBoundingClientRect();
        t.style.setProperty("--x", Math.min(ev.clientX - r.left + 14, this.w - 250) + "px");
        t.style.setProperty("--y", ev.clientY - r.top + 14 + "px");
        t.classList.add("is-on");
      });
    }

    /* ---------- подписи групп ---------- */
    _labels() {
      const m = this.m, pool = this.labelPool;
      let used = 0;
      const put = (x, y, cls, title, sub, fn, o) => {
        let l = pool[used];
        if (!l) {
          l = pool[used] = this._el("button", "fsn-label", this.labels);
          l.type = "button";
          l._t = this._el("span", "fsn-label-t", l); l._s = this._el("span", "fsn-label-s", l);
          l.onclick = () => l._fn && l._fn();
        }
        used++;
        const k = "fsn-label " + cls;
        if (l.className !== k) l.className = k;
        if (l._t.textContent !== title) l._t.textContent = title;
        if (l._s.textContent !== (sub || "")) l._s.textContent = sub || "";
        l._fn = fn;
        l.style.setProperty("--x", x.toFixed(1) + "px"); l.style.setProperty("--y", y.toFixed(1) + "px"); l.style.setProperty("--o", String(o == null ? 1 : o));
        l.hidden = false;
      };
      if (m && this.mixT >= 1) {
        const star = this.s.theme === "star";
        if (this.opts.vaultName) {
          const c = this._proj([0, 0, 0]), dz = this.cam.dist;
          if (c) put(c[0], c[1] + (star ? 16 : 2.6 * (this.lay ? this.lay.hs : 7) * 1.9) * (this.h / (2 * Math.tan(FOV / 2))) / dz, "is-center", this.opts.vaultName, "", () => this.fit(), 0.9);
        }
        if (this.s.names && this.sel < 0) m.groups.forEach((g, gi) => {
          const p = this._proj(this._rot(g.c));
          if (!p || p[0] < -60 || p[0] > this.w + 60 || p[1] < -30 || p[1] > this.h + 30) return;
          put(p[0], p[1], "is-group", g.name, notes(g.count), () => this.focusGroup(gi), this.focusG >= 0 && this.focusG !== gi ? 0.35 : 1);
        });
        if (this.sel >= 0) {
          const p = this._proj(this._world(this.sel));
          if (p) put(p[0], p[1] - 24, "is-sel", m.nodes[this.sel].title, "", () => this.select(this.sel, true));
          for (const j of m.adj[this.sel].slice().sort((a, b) => m.deg[b] - m.deg[a]).slice(0, 6)) { const q = this._proj(this._world(j)); if (q) put(q[0], q[1] - 16, "is-nb", m.nodes[j].title, "", () => this.select(j, true), 0.85); }
        }
      }
      for (let i = used; i < pool.length; i++) if (!pool[i].hidden) pool[i].hidden = true;
    }

    /* ---------- обзор ---------- */
    toggleOverview(force) {
      const on = force != null ? force : this.over.hidden;
      this.over.hidden = !on;
      if (on) { this.panel.hidden = true; this._fillOverview(); }
      this._syncTop();
      if (on) { const q = this.over.querySelector("input"); if (q) q.focus(); } else this.host.focus({ preventScroll: true });
    }
    _fillOverview() {
      const m = this.m, o = this.over;
      o.textContent = "";
      o.onclick = (e) => { if (e.target === o) this.toggleOverview(false); };
      const box = this._el("div", "fsn-ov ng-glass-dark", o);
      if (!m) return;
      const loc = FLORA_LANG === "ru" ? "ru-RU" : "en-US";
      const now = Date.now(), DAY = 864e5, nodes = m.nodes.filter((n) => !n.ai), N = nodes.length || 1;
      const root = L("Корень хранилища", "Vault root");
      const head = this._el("div", "fsn-ov-head", box);
      this._el("div", "fsn-ov-title", head, L("Обзор", "Overview"));
      this._el("div", "fsn-ov-date", head, new Date(now).toLocaleDateString(loc, { day: "numeric", month: "short", year: "numeric" }));
      const x = this._el("button", "fsn-ov-x", head);
      x.type = "button"; x.setAttribute("aria-label", L("Закрыть", "Close"));
      this._ico(x, "x");
      x.onclick = () => this.toggleOverview(false);
      // поиск
      const sb = this._el("div", "fsn-ov-search", box);
      this._ico(this._el("span", "fsn-ov-search-ico", sb), "search");
      const q = this._el("input", "fsn-ov-q", sb);
      q.type = "text"; q.spellcheck = false; q.placeholder = L("Найти заметку", "Search every note");
      q.setAttribute("aria-label", q.placeholder);
      const res = this._el("div", "fsn-ov-res", box);
      res.hidden = true;
      q.oninput = () => {
        const t = q.value.trim().toLowerCase();
        res.textContent = ""; res.hidden = !t;
        if (!t) return;
        const hits = [];
        for (let i = 0; i < m.N && hits.length < 8; i++) if (m.nodes[i].title.toLowerCase().includes(t)) hits.push(i);
        if (!hits.length) this._el("div", "fsn-ov-none", res, L("Ничего не нашлось", "Nothing found"));
        for (const i of hits) {
          const b = this._el("button", "fsn-ov-hit", res);
          b.type = "button";
          this._el("span", "fsn-ov-hit-t", b, m.nodes[i].title);
          this._el("span", "fsn-ov-hit-s", b, m.groups[m.gi[i]].name);
          b.onclick = () => { this.toggleOverview(false); this.select(i, true); };
        }
      };
      q.onkeydown = (e) => { if (e.key === "Enter") { const b = res.querySelector("button"); if (b) b.click(); } };
      // плитки
      const day0 = new Date(now); day0.setHours(0, 0, 0, 0);
      const days = (nD) => { const a = new Array(nD).fill(0); for (const n of nodes) { if (!n.mtime) continue; const d = Math.floor((day0.getTime() + DAY - n.mtime) / DAY); if (d >= 0 && d < nD) a[nD - 1 - d]++; } return a; };
      const weeks = (nW) => { const a = new Array(nW).fill(0); for (const n of nodes) { if (!n.ctime) continue; const w = Math.floor((now - n.ctime) / (7 * DAY)); if (w >= 0 && w < nW) a[nW - 1 - w]++; } return a; };
      const newW = nodes.filter((n) => n.ctime && now - n.ctime < 7 * DAY).length;
      const edW = nodes.filter((n) => n.mtime && now - n.mtime < 7 * DAY).length;
      let orph = 0;
      const hist = [0, 0, 0, 0, 0, 0];
      for (let i = 0; i < m.N; i++) { if (m.nodes[i].ai) continue; const d = m.deg[i]; if (!d) orph++; hist[d === 0 ? 0 : d === 1 ? 1 : d === 2 ? 2 : d <= 4 ? 3 : d <= 8 ? 4 : 5]++; }
      const tiles = this._el("div", "fsn-ov-tiles", box);
      const tile = (cls, num, name, sub, badge, bars) => {
        const t = this._el("div", "fsn-tile " + cls, tiles);
        const top = this._el("div", "fsn-tile-top", t);
        this._el("div", "fsn-tile-num", top, floraNum(num));
        if (badge) this._el("div", "fsn-tile-badge", top, badge);
        this._el("div", "fsn-tile-name", t, name);
        this._el("div", "fsn-tile-sub", t, sub);
        const sp = this._el("div", "fsn-spark", t), mx = Math.max(1, ...bars);
        bars.forEach((v, i) => { const b = this._el("span", "fsn-spark-bar" + (i === bars.length - 1 ? " is-last" : ""), sp); b.style.setProperty("--h", Math.max(6, (v / mx) * 100) + "%"); });
      };
      tile("is-a", nodes.length, L("Заметки", "Notes"), L("создано по неделям", "created per week"), newW ? "+" + floraNum(newW) + " " + L("за неделю", "this week") : "", weeks(8));
      tile("is-b", m.edges.length, L("Связи", "Links"), L("между заметками", "between notes"), (m.edges.length / N).toFixed(1) + " " + L("на заметку", "per note"), m.groups.map((g) => g.links).sort((a, b) => a - b).slice(-8));
      tile("is-c", orph, L("Без связей", "Unlinked"), L("заметки по числу связей", "notes by number of links"), Math.round((orph / N) * 100) + "%", hist);
      tile("is-d", edW, L("Изменено за неделю", "Edited this week"), L("по дням", "per day"), Math.round((edW / N) * 100) + "%", days(7));
      // график и списки
      const mid = this._el("div", "fsn-ov-mid", box);
      const chart = this._el("div", "fsn-ov-card is-chart", mid);
      this._el("div", "fsn-ov-h", chart, L("Правки по дням", "Edits per day"));
      this._el("div", "fsn-ov-sub", chart, L("по последнему изменению, 30 дней", "by last edit, last 30 days"));
      const d30 = days(30), mx = Math.max(1, ...d30);
      const plot = this._el("div", "fsn-plot", chart);
      const ax = this._el("div", "fsn-plot-y", plot);
      for (const v of [mx, Math.round(mx / 2), 0]) this._el("span", "", ax, String(v));
      const bars = this._el("div", "fsn-plot-bars", plot);
      d30.forEach((v, i) => { const b = this._el("span", "fsn-plot-bar", bars); b.style.setProperty("--h", (v / mx) * 100 + "%"); b.title = new Date(now - (29 - i) * DAY).toLocaleDateString(loc) + ": " + v; });
      const xs = this._el("div", "fsn-plot-x", chart);
      for (const t of [now - 29 * DAY, now - 15 * DAY, now]) this._el("span", "", xs, new Date(t).toLocaleDateString(loc, { day: "numeric", month: "short" }));
      const list = (cls, title, sub, rows) => {
        const c = this._el("div", "fsn-ov-card " + cls, mid);
        this._el("div", "fsn-ov-h", c, title);
        this._el("div", "fsn-ov-sub", c, sub);
        const mx2 = Math.max(1, ...rows.map((r) => r[1]));
        for (const [name, v, fn] of rows) {
          const b = this._el("button", "fsn-bar-row", c);
          b.type = "button";
          const t = this._el("div", "fsn-bar-top", b);
          this._el("span", "fsn-bar-name", t, name);
          this._el("span", "fsn-bar-val", t, floraNum(v));
          this._el("div", "fsn-bar-fill", this._el("div", "fsn-bar-track", b)).style.setProperty("--w", (v / mx2) * 100 + "%");
          b.onclick = fn;
        }
      };
      list("is-groups", L("Группы", "Groups"), L("заметок в группе · клик — полететь туда", "notes per group · click to fly there"),
        m.groups.slice(0, 7).map((g, i) => [g.name, g.count, () => { this.toggleOverview(false); this.focusGroup(i); }]));
      list("is-hubs", L("Самые связанные", "Most linked"), L("связей с другими · клик — показать", "links to other notes · click to show"),
        m.deg.map((d, i) => [d, i]).sort((a, b) => b[0] - a[0]).slice(0, 7).filter((r) => r[0] > 0).map(([d, i]) => [m.nodes[i].title, d, () => { this.toggleOverview(false); this.select(i, true); }]));
      // недавние
      const low = this._el("div", "fsn-ov-low", box);
      const recent = (title, key, pre) => {
        const c = this._el("div", "fsn-ov-card", low);
        this._el("div", "fsn-ov-k", c, title);
        nodes.filter((n) => n[key]).sort((a, b) => b[key] - a[key]).slice(0, 5).forEach((n) => {
          const b = this._el("button", "fsn-rec", c);
          b.type = "button";
          this._el("div", "fsn-rec-t", b, n.title);
          this._el("div", "fsn-rec-s", b, (n.folder || root) + " · " + pre + ago(n[key]));
          b.onclick = () => { this.toggleOverview(false); this.select(m.index.get(n.id), true); };
        });
      };
      recent(L("Недавно изменены", "Recently edited"), "mtime", L("изменена ", "edited "));
      recent(L("Новые заметки", "Newest notes"), "ctime", L("создана ", "created "));
    }

    /* ---------- кадр ---------- */
    _frame(now) {
      if (this.destroyed) return;
      this.raf = this.win.requestAnimationFrame(this._tick);
      const bg = this.s.saveGpu && (this.doc.hidden || (this.doc.hasFocus && !this.doc.hasFocus()));
      if (bg && this._last && now - this._last < 95) return;
      const dt = this._last ? Math.min(0.1, (now - this._last) / 1000) : 0.016;
      this._last = now;
      if (!this.m || !this.T) return;
      // камера
      const C = this.cam, T = this.camTo, k = 1 - Math.exp(-dt * this.ease);
      this.ease = Math.min(6, this.ease + dt * (this.ease < 6 ? 0.45 : 0));
      let moving = false;
      for (const key of ["yaw", "pitch", "dist", "x", "y", "z"]) {
        const d = T[key] - C[key];
        if (Math.abs(d) > (key === "dist" ? 0.05 : 1e-4)) { C[key] += d * k; moving = true; } else C[key] = T[key];
      }
      // перелёт нейронов при смене картины
      if (this.mixT < 1) {
        this.mixT = Math.min(1, this.mixT + dt / 1.4);
        const t = this.mixT, e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        const A = this.Pfrom, B = this.Pto, P = this.Pcur;
        for (let i = 0; i < P.length; i++) P[i] = A[i] + (B[i] - A[i]) * e;
        if (t >= 1) { P.set(B); this.Pfrom = null; }
        this._recolor();
      }
      const live = this.motionOn;
      if (live) {
        this.time += dt;
        const hold = this.sel >= 0 || this.focusG >= 0 || this.pointers.size ? 0 : 1;
        this.spinK += (hold - this.spinK) * Math.min(1, dt * 2);
        this.spinA += dt * this.s.spin * 0.07 * this.spinK;
      }
      if (!live && !moving && !this.dirty) return;
      this.dirty = false;
      this._fpsN++;
      if (now - this._fpsT > 1000) { this.fps = Math.round((this._fpsN * 1000) / (now - this._fpsT)); this._fpsN = 0; this._fpsT = now; this._meta(); if (!bg) this._adapt(); }
      this._draw();
      this._labels();
    }
    _meta() {
      const t = (this.opts.vaultName ? this.opts.vaultName + " · " : "") + this.fps + L(" к/с", " fps");
      if (this.meta.textContent !== t) this.meta.textContent = t;
    }
    // если кадры не успевают, временно уменьшаем разрешение
    _adapt() {
      if (this.s.quality === "max" || !this.motionOn) return;
      const was = !!this.slow;
      this.slowN = this.fps < 28 ? (this.slowN || 0) + 1 : this.fps > 50 ? 0 : this.slowN || 0;
      const now = was ? this.slowN > 0 || this.fps < 50 : this.slowN >= 2;
      if (now !== was) { this.slow = now; this.resize(); }
    }

    _draw() {
      const gl = this.gl, s = this.s, C = this.cam, T = this.T, P = this.P;
      const star = s.theme === "star";
      const W = T[0].w, H = T[0].h;
      const cp = Math.cos(C.pitch), eye = [C.x + C.dist * cp * Math.sin(C.yaw), C.y + C.dist * Math.sin(C.pitch), C.z + C.dist * cp * Math.cos(C.yaw)];
      const B = (this.basis = lookAt(this.V, eye, [C.x, C.y, C.z]));
      persp(this.Pm, FOV, this.w / this.h, 0.5, 8000);
      mul(this.VP, this.Pm, this.V);
      rotY(this.M, this.spinA);
      const tint = this._tint(), t = this.time;
      const px = H / (2 * Math.tan(FOV / 2)), pxCss = this.h / (2 * Math.tan(FOV / 2));
      const hs = this.lay ? this.lay.hs : 7;
      const occ = star ? 0 : 2.6 * hs * 1.02;
      const R = this.lay ? this.lay.R : 100;

      gl.bindFramebuffer(gl.FRAMEBUFFER, T[0].fb);
      gl.viewport(0, 0, W, H);
      gl.disable(gl.BLEND);
      // небо: звёзды, Млечный Путь или туманность
      const th = Math.tan(FOV / 2), sk = this._skyMode();
      const T1 = tint || (sk === 1 ? [1, 0.88, 0.72] : [0.95, 0.8, 0.62]);
      const T2 = tint ? tint.map((c) => c * 0.35 + 0.08) : sk === 1 ? [0.42, 0.52, 0.8] : [0.26, 0.31, 0.43];
      const setSky = (v) => {
        gl.uniform1i(v.u_bg, sk); gl.uniform1i(v.u_oct, s.quality === "fast" ? 3 : s.quality === "max" ? 6 : 5);
        gl.uniform1f(v.u_neb, sk === 1 ? 0.085 : 0.095); gl.uniform3fv(v.u_tint, T1); gl.uniform3fv(v.u_tint2, T2);
        gl.uniform3fv(v.u_gn, GN); gl.uniform1f(v.u_time, t); gl.uniform1f(v.u_pix, (2 * th) / H); gl.uniform1f(v.u_stars, s.stars ? 1 : 0);
      };
      let u = P.sky.u;
      gl.useProgram(P.sky.p);
      gl.bindVertexArray(this.vEmpty);
      gl.uniform3fv(u.u_r, B.r); gl.uniform3fv(u.u_u, B.u); gl.uniform3fv(u.u_f, B.f);
      gl.uniform2f(u.u_tan, th * (this.w / this.h), th);
      setSky(u);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      const usePoint = (prog, M) => {
        gl.useProgram(prog.p);
        const v = prog.u;
        gl.uniformMatrix4fv(v.u_vp, false, this.VP); gl.uniformMatrix4fv(v.u_m, false, M);
        gl.uniform1f(v.u_px, px); gl.uniform1f(v.u_time, t); gl.uniform3fv(v.u_cam, eye);
        return v;
      };
      gl.bindVertexArray(this.vQuad);
      if (!star) {
        // чёрная дыра поверх неба: тень закрывает то, что за ней, а звёзды вокруг искривлены
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        u = P.hole.u;
        gl.useProgram(P.hole.p);
        gl.uniformMatrix4fv(u.u_vp, false, this.VP);
        gl.uniform3fv(u.u_r, B.r); gl.uniform3fv(u.u_u, B.u);
        gl.uniform1f(u.u_size, 28 * hs * 1.45);
        gl.uniform3fv(u.u_cam, eye); gl.uniform1f(u.u_hs, hs); gl.uniform1f(u.u_bb, tint ? 0 : 1);
        setSky(u);
        gl.uniform1f(u.u_bright, 0.55 + 0.45 * s.glow);
        gl.uniform1i(u.u_steps, QUALITY[s.quality].steps);
        gl.uniform3fv(u.u_hot, tint ? tint.map((c) => 0.6 + 0.4 * c) : [1, 0.93, 0.82]);
        gl.uniform3fv(u.u_warm, tint ? tint.map((c) => c * 0.8) : [0.95, 0.5, 0.2]);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        gl.blendFunc(gl.ONE, gl.ONE);
      } else {
        u = P.core.u;
        gl.useProgram(P.core.p);
        gl.uniformMatrix4fv(u.u_vp, false, this.VP);
        gl.uniform3fv(u.u_r, B.r); gl.uniform3fv(u.u_u, B.u);
        gl.uniform1f(u.u_size, 70);
        gl.uniform3fv(u.u_tint, tint ? tint.map((x) => 0.5 + 0.5 * x) : [1, 1, 1]);
        gl.uniform1f(u.u_glow, s.glow); gl.uniform1f(u.u_gs, s.glowSize); gl.uniform1f(u.u_time, t);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      if (!star && s.debris && this.B.dust) {
        u = P.dust.u;
        gl.useProgram(P.dust.p);
        gl.uniformMatrix4fv(u.u_vp, false, this.VP); gl.uniform1f(u.u_time, t); gl.uniform1f(u.u_hs, hs); gl.uniform1f(u.u_px, px);
        gl.uniform3fv(u.u_cam, eye); gl.uniform1f(u.u_occ, occ); gl.uniform1f(u.u_halo, 0.35);
        gl.bindVertexArray(this.B.dust.vao); gl.drawArrays(gl.POINTS, 0, this.B.dust.n);
      }
      if (!star && s.jets) {
        u = P.jet.u;
        gl.useProgram(P.jet.p);
        gl.uniformMatrix4fv(u.u_vp, false, this.VP); gl.uniform3fv(u.u_cam, eye); gl.uniform3fv(u.u_r, B.r);
        gl.uniform1f(u.u_hs, hs); gl.uniform1f(u.u_segs, 40); gl.uniform1f(u.u_len, 34); gl.uniform1f(u.u_time, t);
        gl.uniform1f(u.u_jet, 0.24 * (0.5 + 0.5 * s.glow)); gl.uniform1f(u.u_occ, occ);
        gl.uniform3fv(u.u_tint, tint ? tint.map((c) => 0.4 + 0.6 * c) : [0.55, 0.72, 1.0]);
        gl.bindVertexArray(this.vEmpty); gl.drawArrays(gl.TRIANGLES, 0, 2 * 40 * 6);
      }
      // сглаженные ленты: связи и кольца
      const lw = Math.max(0.7, (H / 1000) * 1.15);
      const rib = (buf, M, alpha, segs, width) => {
        u = P.rib.u;
        gl.useProgram(P.rib.p);
        gl.uniformMatrix4fv(u.u_vp, false, this.VP); gl.uniformMatrix4fv(u.u_m, false, M);
        gl.uniform3fv(u.u_cam, eye); gl.uniform1f(u.u_occ, occ); gl.uniform1f(u.u_alpha, alpha);
        gl.uniform2f(u.u_res, W, H); gl.uniform1f(u.u_segs, segs); gl.uniform1f(u.u_w, width);
        gl.bindVertexArray(buf.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, segs * 6, buf.n);
      };
      const ra = this._rings();
      if (ra > 0 && this.B.rings) rib(this.B.rings, this.M, ra * 0.4, 1, lw * 0.9);
      // кометы на дальних орбитах: сужающийся хвост и яркая голова
      if (s.comets) {
        const S = new Float32Array(16); S[0] = S[5] = S[10] = R; S[15] = 1;
        const VPs = new Float32Array(16);
        mul(VPs, this.VP, S);
        const ct = tint ? tint.map((c) => 0.5 + 0.5 * c) : [1, 0.97, 0.92];
        u = P.tail.u;
        gl.useProgram(P.tail.p);
        gl.uniformMatrix4fv(u.u_vp, false, VPs);
        gl.uniform2f(u.u_res, W, H); gl.uniform1f(u.u_time, t); gl.uniform1f(u.u_segs, 48); gl.uniform1f(u.u_w, lw * 1.5);
        gl.uniform3fv(u.u_tint, ct); gl.uniform3fv(u.u_cam, eye.map((x) => x / R)); gl.uniform1f(u.u_occ, occ / R);
        gl.bindVertexArray(this.B.cometI.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 48 * 6, this.B.cometI.n);
        u = P.comet.u;
        gl.useProgram(P.comet.p);
        gl.uniformMatrix4fv(u.u_vp, false, VPs);
        gl.uniform1f(u.u_time, t); gl.uniform1f(u.u_px, px); gl.uniform3fv(u.u_tint, ct);
        gl.uniform3fv(u.u_cam, eye.map((x) => x / R)); gl.uniform1f(u.u_occ, occ / R); gl.uniform1f(u.u_halo, 0.8);
        gl.bindVertexArray(this.B.cometH.vao); gl.drawArrays(gl.POINTS, 0, this.B.cometH.n);
      }
      // связи
      if (s.links > 0 && this.B.links && this.B.links.n) rib(this.B.links, this.M, s.links * (star ? 0.3 : 0.22) * (this.m.N > 2000 ? 0.6 : 1), this.m.edges.length > 6000 ? 6 : 12, lw);
      // бусины света
      if (this.B.beads && this.B.beads.n) {
        u = usePoint(P.bead, this.M);
        gl.uniform1f(u.u_speed, s.beadSpeed * 0.25); gl.uniform1f(u.u_size, 0.9 * s.nodeSize); gl.uniform1f(u.u_occ, occ);
        gl.uniform1f(u.u_bend, star ? 0.08 : 0.16);
        gl.uniform3fv(u.u_tint, tint ? tint.map((c) => 0.6 + 0.4 * c) : star ? [1, 1, 1] : [1, 0.92, 0.8]);
        gl.uniform1f(u.u_halo, 0.6);
        gl.bindVertexArray(this.B.beads.vao); gl.drawArrays(gl.POINTS, 0, this.B.beads.n);
      }
      // нейроны
      if (this.B.nodes) {
        u = usePoint(P.point, this.M);
        gl.uniform1f(u.u_size, s.nodeSize * (star ? 0.4 : 0.55)); gl.uniform1f(u.u_min, 1.2);
        gl.uniform1f(u.u_gs, s.glowSize); gl.uniform1f(u.u_pulse, s.pulse ? 1 : 0);
        gl.uniform1f(u.u_dim, 0.18); gl.uniform1f(u.u_occ, occ); gl.uniform1f(u.u_halo, 0.12 + 0.28 * s.glow);
        gl.bindVertexArray(this.B.nodes.vao); gl.drawArrays(gl.POINTS, 0, this.B.nodes.n);
      }

      // свечение: яркое → вниз по уровням → обратно
      gl.disable(gl.BLEND);
      gl.bindVertexArray(this.vEmpty);
      const full = (prog, src, dst, pw, ph) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
        gl.viewport(0, 0, dst.w, dst.h);
        gl.useProgram(prog.p);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex);
        gl.uniform1i(prog.u.u_t, 0);
        if (prog.u.u_px) gl.uniform2f(prog.u.u_px, pw, ph);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      if (T.length > 1) {
        full(P.bright, T[0], T[1], 0, 0);
        for (let i = 2; i < T.length; i++) full(P.down, T[i - 1], T[i], 1 / T[i - 1].w, 1 / T[i - 1].h);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        for (let i = T.length - 1; i > 1; i--) full(P.up, T[i], T[i - 1], 1 / T[i].w, 1 / T[i].h);
        gl.disable(gl.BLEND);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.c.width, this.c.height);
      u = P.comp.u;
      gl.useProgram(P.comp.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T[0].tex); gl.uniform1i(u.u_s, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, (T[1] || T[0]).tex); gl.uniform1i(u.u_b, 1);
      gl.uniform1f(u.u_bk, T.length > 1 ? 0.32 * (0.4 + s.glow) : 0);
      const TS = T[Math.min(3, T.length - 1)];
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, TS.tex); gl.uniform1i(u.u_b2, 2);
      gl.uniform1f(u.u_sk, !star && T.length > 3 ? 0.05 * s.glow : 0); gl.uniform1f(u.u_ax, 1.6 / TS.w);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindVertexArray(null);
      this.pxCss = pxCss;
    }

    destroy() {
      this.destroyed = true;
      this.win.cancelAnimationFrame(this.raf);
      if (this._hoverT) this.win.cancelAnimationFrame(this._hoverT);
      if (this._ro) this._ro.disconnect();
      for (const off of this._off || []) off();
      if (this.gl) {
        this._freeTargets();
        const ext = this.gl.getExtension("WEBGL_lose_context");
        if (ext) ext.loseContext();
      }
      this.host.textContent = "";
      this.host.classList.remove("fsn");
    }
  }

  function ago(t) {
    if (!t) return "";
    const s = Math.max(0, (Date.now() - t) / 1000);
    if (s < 60) return L("только что", "just now");
    const u = s < 3600 ? [Math.round(s / 60), ["минуту", "минуты", "минут"], ["minute", "minutes"]]
      : s < 86400 ? [Math.round(s / 3600), ["час", "часа", "часов"], ["hour", "hours"]]
      : s < 86400 * 60 ? [Math.round(s / 86400), ["день", "дня", "дней"], ["day", "days"]]
      : [Math.round(s / (86400 * 30)), ["месяц", "месяца", "месяцев"], ["month", "months"]];
    return L(u[0] + " " + plural(u[0], u[1]) + " назад", u[0] + " " + plural(u[0], u[1], u[2]) + " ago");
  }

  return { Scene, DEFAULTS, ago, layout, util: { persp, lookAt, mul, gauss, clamp, lin, SH, HEAD, NOISE } };
})();

/* ------------------------------------------------------------------ */
/* Вкладка Obsidian                                                    */
/* ------------------------------------------------------------------ */
const SPACE_VIEW = "flora-space";

class SpaceNeuronsView extends obsidian.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.scene = null;
    this._timer = null;
  }
  getViewType() { return SPACE_VIEW; }
  getDisplayText() { return "Space Neurons"; }
  getIcon() { return "orbit"; }

  async onOpen() {
    const el = this.contentEl;
    el.empty();
    el.addClass("ng-view"); el.addClass("fsn-view");
    const wrap = el.createDiv({ cls: "ng-wrap" });
    const stage = wrap.createDiv({ cls: "fsn-stage" });
    const loader = floraLoader(wrap);
    loader.set(L("Собираю созвездия", "Gathering the constellations"));
    this._loader = loader;
    const shownAt = performance.now();
    const st = this.plugin.settings;
    this.prevVisit = st.spaceVisit || 0;
    st.spaceVisit = Date.now();
    this.plugin.saveSettings();
    this.scene = new FSpace.Scene(stage, {
      settings: st.space,
      icon: (e, name) => { if (typeof obsidian.setIcon === "function") obsidian.setIcon(e, name); },
      vaultName: typeof this.app.vault.getName === "function" ? this.app.vault.getName() : "",
      aiAvailable: typeof FloraAI !== "undefined" && FloraAI.available(),
      onOpen: (n, ev) => this.openNode(n, ev),
      onAI: () => this.refresh(true),
      onSave: (s) => {
        this.plugin.settings.space = Object.assign({}, s);
        window.clearTimeout(this._saveT);
        this._saveT = window.setTimeout(() => this.plugin.saveSettings(), 400);
      },
      onReady: () => window.setTimeout(() => { loader.done(); stage.addClass("is-ready"); }, Math.max(0, 900 - (performance.now() - shownAt))),
    });
    await this.refresh(true);
    this.greet();

    const later = () => { window.clearTimeout(this._timer); this._timer = window.setTimeout(() => this.refresh(false), 1500); };
    this.registerEvent(this.app.metadataCache.on("resolved", later));
    this.registerEvent(this.app.vault.on("create", later));
    this.registerEvent(this.app.vault.on("delete", later));
    this.registerEvent(this.app.vault.on("rename", later));
  }

  async onClose() {
    window.clearTimeout(this._timer);
    window.clearTimeout(this._saveT);
    if (this._loader) { this._loader.remove(); this._loader = null; }
    if (this.scene) this.scene.destroy();
    this.scene = null;
  }
  onResize() { if (this.scene) this.scene.resize(); }

  // приветствие: что изменилось с прошлого раза
  greet() {
    const sc = this.scene;
    if (!sc || !sc.hello || !this.g) return;
    const el = sc.hello, doc = el.ownerDocument;
    const add = (cls, text) => { const d = doc.createElement("div"); d.className = cls; d.textContent = text; el.appendChild(d); };
    const h = new Date().getHours();
    el.textContent = "";
    add("fsn-hello-t", h < 5 ? L("Доброй ночи.", "Good night.") : h < 12 ? L("Доброе утро.", "Good morning.") : h < 17 ? L("Добрый день.", "Good afternoon.") : L("Добрый вечер.", "Good evening."));
    const last = this.prevVisit;
    if (!last) { add("fsn-hello-p", L("Это ваше хранилище в виде космоса: каждая заметка — нейрон, каждая ссылка — нить света.", "This is your vault as space: every note is a neuron, every link a thread of light.")); return; }
    add("fsn-hello-s", L("С прошлого раза прошло ", "Since you were last here · ") + FSpace.ago(last).replace(L(" назад", " ago"), ""));
    const list = this.g.nodes.filter((n) => !n.ai);
    const born = list.filter((n) => n.ctime > last).length, edited = list.filter((n) => n.mtime > last && !(n.ctime > last)).length;
    if (!born && !edited) { add("fsn-hello-p", L("Всё на своих местах, нового ничего не появилось.", "Everything is where you left it; nothing new came in.")); return; }
    const parts = [];
    if (born) parts.push(floraNum(born) + " " + plural(born, ["новая заметка", "новые заметки", "новых заметок"], ["new note", "new notes"]));
    if (edited) parts.push(floraNum(edited) + " " + plural(edited, ["заметка изменена", "заметки изменены", "заметок изменено"], ["note edited", "notes edited"]));
    add("fsn-hello-p", parts.join(", ") + ".");
  }

  collect() {
    const g = Flora3DView.prototype.collect.call(this);
    for (const n of g.nodes) {
      const f = this.app.vault.getAbstractFileByPath(n.id);
      if (f && f.stat) { n.mtime = f.stat.mtime; n.ctime = floraBorn(f, this.app.metadataCache.getFileCache(f)) || f.stat.ctime; }
    }
    return g;
  }

  // проекты с ИИ — по желанию, из кэша последней синхронизации
  async collectAI(g) {
    if (typeof FloraAI === "undefined" || !FloraAI.available()) return;
    const cache = await this.plugin.aiLoad();
    if (!cache || !cache.files || !Object.keys(cache.files).length) {
      if (!this._aiWarned) { this._aiWarned = true; new obsidian.Notice(L("Проектов с ИИ пока нет: откройте «Проекты с ИИ» и нажмите «Синхронизировать».", "No AI projects yet: open AI projects and press Sync.")); }
      return;
    }
    const recs = Object.values(cache.files).map((x) => x && x.rec).filter(Boolean);
    const B = FloraAI.build({ sessions: recs.filter((r) => r.ai), memories: recs.filter((r) => !r.ai) });
    const shown = this.plugin.settings.aiChats === false ? B.projects.filter((p) => !p.chat) : B.projects;
    const folder = this.plugin.settings.aiFolder || "Flora AI";
    const have = new Set(g.nodes.map((n) => n.id));
    for (const p of shown) {
      const ais = [...new Set(p.sessions.map((S) => S.ai))];
      const look = typeof AI_LOOK !== "undefined" ? AI_LOOK[ais[0]] : null;
      const id = "p:" + p.key;
      g.nodes.push({ id, title: p.name, folder: "", tags: [], ai: true, color: look ? look.from : "#ffc29e",
        aiName: ais.map((a) => (FloraAI.AIS[a] ? FloraAI.AIS[a].name : a)).join(", "), path: p.path || "", sessions: p.sessions.length, mtime: p.t1 || 0, ctime: p.t0 || 0 });
      // проект, уже выгруженный в заметку, связан с ней
      const note = obsidian.normalizePath(folder + "/" + p.name + ".md");
      if (have.has(note)) g.edges.push({ a: id, b: note, w: 1 });
    }
    for (const l of cache.links || []) if (l && l.a && l.b && l.a.startsWith("p:") && l.b.startsWith("p:")) g.edges.push({ a: l.a, b: l.b, w: 1 });
  }

  async refresh(force) {
    if (!this.scene || this.scene.failed) return;
    try {
      const g = this.collect();
      const s = this.plugin.settings.space || {};
      if (s.ai) await this.collectAI(g);
      if (!this.scene) return;
      const sig = g.nodes.length + "|" + g.edges.length + "|" + g.nodes.map((n) => n.id + "#" + n.folder).join("\n") + "|" + g.edges.map((e) => e.a + ">" + e.b).join("\n");
      if (!force && sig === this._sig) return;
      this._sig = sig;
      this.g = g;
      this.scene.setData(g);
    } catch (e) {
      console.error("Space Neurons:", e);
    }
  }

  async openNode(n, ev) {
    if (n.ai) { this.plugin.openAI(); return; }
    const f = this.app.vault.getAbstractFileByPath(n.id);
    if (!(f instanceof obsidian.TFile)) return;
    let target = null;
    if (!obsidian.Keymap.isModEvent(ev)) {
      this.app.workspace.iterateRootLeaves((l) => {
        if (!target && l !== this.leaf && l.view && l.view.getViewType() === "markdown") target = l;
      });
    }
    if (!target) target = this.app.workspace.getLeaf("tab");
    await target.openFile(f);
    this.app.workspace.setActiveLeaf(target, { focus: true });
  }
}

/* ------------------------------------------------------------------ */
/* Нейрон — хранилище как одна живая нервная клетка. Заметка — шипик на   */
/* дендрите, тема — ветка, незакрытое дело — огонёк на окончании аксона.   */
/* Линзы: нейрон, синапс (дела переходят в сделанные), время, связи.       */
/* ------------------------------------------------------------------ */
const FNeuron = (function () {
  "use strict";
  const U = FSpace.util, persp = U.persp, lookAt = U.lookAt, mul = U.mul, gauss = U.gauss, clamp = U.clamp, lin = U.lin, SSH = U.SH, HEAD = U.HEAD, NOISE = U.NOISE;
  const DAY = 864e5;
  const PRESETS = [
    { id: "aurora", name: () => L("Аврора", "Aurora"), dend: null, spine: "#ffffff", axon: "#ffbf5e", soma: "#ffffff" },
    { id: "ice", name: () => L("Лёд", "Ice"), dend: "#8cc2ff", spine: "#eaf4ff", axon: "#ffc46b", soma: "#cfe6ff" },
    { id: "rose", name: () => L("Роза", "Rose"), dend: "#ff6fb4", spine: "#ffe3f1", axon: "#ffd36b", soma: "#ff9fd2" },
    { id: "ember", name: () => L("Угли", "Ember"), dend: "#ff9442", spine: "#fff0dc", axon: "#86d8ff", soma: "#ffc27c" },
    { id: "fluo", name: () => L("Флуоресценция", "Fluorescence"), dend: "#48f59a", spine: "#dcffe9", axon: "#ffe36b", soma: "#9dffc8" },
    { id: "mono", name: () => L("Моно", "Mono"), dend: "#d6dbe4", spine: "#ffffff", axon: "#ffffff", soma: "#ffffff" },
  ];
  const TOPIC_COLORS = ["#7ab8ff", "#ff7ab8", "#ffb45e", "#6fe3a8", "#c49bff", "#ff8a70", "#5fd7e6", "#e6d45f", "#9fb7ff", "#ff9fe0", "#8fe36f", "#ffcf9f", "#b0b8c8", "#7fffd4"];
  const LENSES = ["neuron", "synapse", "time", "links"];
  const DEFAULTS = {
    lens: "neuron", branch: "folder", preset: "aurora", dendW: 1, spine: 1, axon: 0.75, persp: 0.5, fade: 0.55,
    rotate: true, anim: true, labelSize: 12, fresh: 24, minNotes: 1, panel: true,
  };
  const v3 = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sc: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    len: (a) => Math.hypot(a[0], a[1], a[2]),
    norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  };
  const notesN = (n) => floraNum(n) + " " + plural(n, ["заметка", "заметки", "заметок"], ["note", "notes"]);
  const tasksN = (n) => floraNum(n) + " " + plural(n, ["дело", "дела", "дел"], ["task", "tasks"]);
  const fmtDay = (t) => new Date(t).toLocaleDateString(FLORA_LANG === "ru" ? "ru-RU" : "en-US", { day: "numeric", month: "short" });
  const fmtTime = (t) => { const d = new Date(t); return (d.getHours() < 10 ? "0" : "") + d.getHours() + ":" + (d.getMinutes() < 10 ? "0" : "") + d.getMinutes(); };
  const dayKey = (t) => { const d = new Date(t); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };

  /* ---------- модель: темы, заметки, дела, связи ---------- */
  // g: { nodes: [{ id, title, folder, tags, mtime, ctime }], edges: [{ a, b }], tasks: [{ id, path, line, text, done, due, doneAt }] }
  function buildModel(g, s) {
    const notes = g.nodes.map((n) => Object.assign({}, n)), index = new Map(notes.map((n, i) => [n.id, i]));
    const keyOf = (n) => {
      if (s.branch === "tag" && n.tags && n.tags.length) return "#" + n.tags[0].split("/")[0];
      return n.folder ? n.folder.split("/")[0] : "\x01root";
    };
    const cnt = new Map();
    for (const n of notes) { const k = keyOf(n); cnt.set(k, (cnt.get(k) || 0) + 1); }
    const keys = [...cnt.keys()].filter((k) => cnt.get(k) >= Math.max(1, s.minNotes)).sort((a, b) => cnt.get(b) - cnt.get(a));
    const MAX = 13, main = new Set(keys.slice(0, keys.length > MAX ? MAX - 1 : MAX));
    const topics = [], tix = new Map();
    const topicOf = (k) => {
      const kk = main.has(k) ? k : "\x01other";
      if (!tix.has(kk)) {
        tix.set(kk, topics.length);
        topics.push({ key: kk, name: kk === "\x01root" ? L("Корень", "Root") : kk === "\x01other" ? L("Другое", "Other") : kk, notes: [], tasks: [], last: 0 });
      }
      return tix.get(kk);
    };
    for (let i = 0; i < notes.length; i++) { const t = topicOf(keyOf(notes[i])); notes[i].topic = t; topics[t].notes.push(i); topics[t].last = Math.max(topics[t].last, notes[i].mtime || 0, notes[i].ctime || 0); }
    topics.sort((a, b) => (a.key === "\x01other") - (b.key === "\x01other") || b.notes.length - a.notes.length);
    topics.forEach((t, i) => { t.color = TOPIC_COLORS[i % TOPIC_COLORS.length]; for (const n of t.notes) notes[n].topic = i; });
    for (const t of topics) t.notes.sort((a, b) => (notes[a].ctime || 0) - (notes[b].ctime || 0));
    const deg = new Array(notes.length).fill(0), edges = [], seen = new Set();
    for (const e of g.edges) {
      const a = index.get(e.a), b = index.get(e.b);
      if (a == null || b == null || a === b) continue;
      const k = a < b ? a + ":" + b : b + ":" + a;
      if (seen.has(k)) continue;
      seen.add(k); edges.push([a, b]); deg[a]++; deg[b]++;
    }
    const tasks = (g.tasks || []).map((t) => Object.assign({}, t));
    for (const t of tasks) { const ni = index.get(t.path); t.note = ni == null ? -1 : ni; t.topic = ni == null ? -1 : notes[ni].topic; if (t.topic >= 0) topics[t.topic].tasks.push(t); }
    return { notes, index, topics, edges, deg, tasks, open: tasks.filter((t) => !t.done) };
  }

  /* ---------- рост клетки ---------- */
  function rotAround(v, axis, ang) {
    const c = Math.cos(ang), s = Math.sin(ang), d = axis[0] * v[0] + axis[1] * v[1] + axis[2] * v[2], cr = v3.cross(axis, v);
    return [v[0] * c + cr[0] * s + axis[0] * d * (1 - c), v[1] * c + cr[1] * s + axis[1] * d * (1 - c), v[2] * c + cr[2] * s + axis[2] * d * (1 - c)];
  }
  function perpOf(d, rnd) { const r = v3.norm([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]); return v3.norm(v3.cross(d, r)); }
  function catmull(p0, p1, p2, p3, t) {
    const t2 = t * t, t3 = t2 * t, o = [0, 0, 0];
    for (let k = 0; k < 3; k++) o[k] = 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3);
    return o;
  }
  // ветка: опорные точки со случайным изгибом, сглаженные кривой; боковые отростки растут из опорных точек
  function branch(o, rnd, start, dir, len, w0, depth, dist, topic, pB, maxD, kind) {
    const step = 5, K = Math.max(2, Math.round(len / step));
    const ctl = [start], ds = [dir], ws = [w0], kids = [];
    let p = start, d = dir;
    for (let k = 0; k < K; k++) {
      d = v3.norm(v3.add(d, v3.sc([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], 0.22)));
      const np = v3.add(p, v3.sc(d, step));
      ctl.push(np); ds.push(d); ws.push(w0 * (1 - ((k + 1) / K) * 0.74));
      if (depth < maxD && k > 0 && k < K - 1 && rnd() < pB) kids.push([k + 1, d]);
      p = np;
    }
    const sub = o.smooth ? (depth <= 1 ? 3 : 2) : 1;
    for (let i = 0; i < K; i++) {
      const p0 = ctl[Math.max(0, i - 1)], p1 = ctl[i], p2 = ctl[i + 1], p3 = ctl[Math.min(K, i + 2)];
      let prev = p1, mid = -1;
      for (let j = 1; j <= sub; j++) {
        const t = j / sub, q = j === sub ? p2 : catmull(p0, p1, p2, p3, t);
        const wa = ws[i] + (ws[i + 1] - ws[i]) * ((j - 1) / sub), wb = ws[i] + (ws[i + 1] - ws[i]) * t;
        o.segs.push({ a: prev, b: q, wa, wb, topic, kind: kind || 0, depth, d0: dist + (i + (j - 1) / sub) * step, d1: dist + (i + t) * step });
        if (j === Math.ceil(sub / 2)) mid = o.segs.length - 1;
        prev = q;
      }
      if (!kind) o.slots.push({ p: catmull(p0, p1, p2, p3, 0.5), d: ds[i + 1], dist: dist + (i + 0.5) * step, topic, w: (ws[i] + ws[i + 1]) / 2, seg: mid, depth });
    }
    for (const [ci, cd0] of kids) {
      const ax = perpOf(cd0, rnd), cd = v3.norm(rotAround(cd0, ax, (0.5 + rnd() * 0.6) * (rnd() < 0.5 ? -1 : 1)));
      branch(o, rnd, ctl[ci], cd, (K - ci) * step * (0.5 + rnd() * 0.35) + 10, ws[ci] * 0.75, depth + 1, dist + ci * step, topic, pB * 0.8, maxD, kind);
    }
    if (!kind) o.tips.push({ p, topic, dist: dist + K * step });
  }
  // тонкие веточки без заметок: густота живой ткани
  function twigs(o, rnd, slots, topic, budget) {
    let made = 0;
    for (const sl of slots) {
      if (made >= budget) break;
      if (rnd() > 0.42) continue;
      const pd = perpOf(sl.d, rnd), dd = v3.norm(v3.add(v3.sc(sl.d, 0.55 + rnd() * 0.4), v3.sc(pd, 0.8)));
      let p = v3.add(sl.p, v3.sc(pd, sl.w * 0.3)), d = dd;
      const L = 5 + rnd() * 13, n = 3, w = Math.max(0.16, sl.w * 0.32);
      for (let k = 0; k < n; k++) {
        d = v3.norm(v3.add(d, v3.sc([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], 0.5)));
        const np = v3.add(p, v3.sc(d, L / n));
        o.segs.push({ a: p, b: np, wa: w * (1 - k / n * 0.7), wb: w * (1 - (k + 1) / n * 0.7), topic, kind: 2, depth: 4, d0: sl.dist + (k * L) / n, d1: sl.dist + ((k + 1) * L) / n });
        p = np;
      }
      made++;
    }
    return made;
  }
  // аксон вниз и ветвление окончаний: по окончанию на дело; ствол покрыт миелином
  function arbor(o, rnd, p, d, len, w, level, need, dist) {
    const K = Math.max(1, Math.round(len / 4));
    let q = p, dd = d;
    for (let k = 0; k < K; k++) {
      dd = v3.norm(v3.add(dd, v3.sc([rnd() - 0.5, rnd() * 0.2 - 0.1, rnd() - 0.5], 0.12)));
      const nq = v3.add(q, v3.sc(dd, len / K));
      const hill = level === 0 ? 1 + 1.6 * Math.exp(-k * 0.55) : 1;
      o.segs.push({ a: q, b: nq, wa: w * hill, wb: w * 0.95 * (level === 0 ? 1 + 1.6 * Math.exp(-(k + 1) * 0.55) : 1), topic: -1, kind: 1, depth: level, d0: dist + (k * len) / K, d1: dist + ((k + 1) * len) / K, my: level <= 1 && (level > 0 || k > 2) ? 1 : 0 });
      q = nq;
    }
    dist += len;
    if (need <= 1 || level > 11) { o.terms.push(q); o.termSeg.push(o.segs.length - 1); o.termD.push(dist); return; }
    const left = Math.ceil(need / 2), right = need - left;
    const ax = perpOf(d, rnd);
    const spread = 0.32 + rnd() * 0.25;
    const d1 = v3.norm(v3.add(rotAround(d, ax, spread), [0, -0.25, 0])), d2 = v3.norm(v3.add(rotAround(d, ax, -spread), [0, -0.25, 0]));
    const k1 = level === 0 ? 0.42 : 0.68;
    arbor(o, rnd, q, d1, len * (k1 + rnd() * 0.1), w * 0.8, level + 1, left, dist);
    if (right > 0) arbor(o, rnd, q, d2, len * (k1 + rnd() * 0.1), w * 0.8, level + 1, right, dist);
  }
  // соседние клетки вдалеке: только силуэт, без данных
  // соседние клетки вдалеке: только силуэт, без данных. type: 0 — пирамидная, 1 — звёздчатая, 2 — глия
  function ghostCell(rnd, center, scale, rot, type) {
    const g = { segs: [], slots: [], tips: [], terms: [], termSeg: [], termD: [], smooth: true };
    if (type === 2) {
      // астроцит: много коротких ветвистых отростков во все стороны
      const nd = 9 + ((rnd() * 6) | 0);
      for (let i = 0; i < nd; i++) {
        const y = rnd() * 2 - 1, a = rnd() * 6.283, rr = Math.sqrt(1 - y * y), dir = v3.norm([Math.cos(a) * rr, y, Math.sin(a) * rr]);
        branch(g, rnd, v3.sc(dir, 5), dir, 28 + rnd() * 34, 0.9, 0, 0, -2, 0.42, 2, 3);
      }
    } else {
      const nd = type === 1 ? 6 + ((rnd() * 4) | 0) : 4 + ((rnd() * 4) | 0);
      for (let i = 0; i < nd; i++) {
        const a = rnd() * 6.283, y = type === 1 ? rnd() * 2 - 1 : i === 0 ? 1 : rnd() * 1.4 - 0.4;
        const dir = v3.norm(type !== 1 && i === 0 ? [0.1, 1, 0.05] : [Math.cos(a), y, Math.sin(a)]);
        branch(g, rnd, v3.sc(dir, 8), dir, (type !== 1 && i === 0 ? 150 : 55) + rnd() * (type === 1 ? 60 : 90), 1.4, 0, 0, -2, 0.24, 2, 3);
      }
      const ad = v3.norm([rnd() - 0.5, -1, rnd() - 0.5]);
      arbor(g, rnd, v3.sc(ad, 7), ad, 70 + rnd() * 60, 1.2, 0, 5 + ((rnd() * 9) | 0), 0);
    }
    const seen = new Set(), c = Math.cos(rot), s = Math.sin(rot), tilt = (rnd() - 0.5) * 0.7, ct = Math.cos(tilt), st = Math.sin(tilt);
    const tf = (p) => { if (seen.has(p)) return; seen.add(p); let x = p[0] * scale, y = p[1] * scale, z = p[2] * scale; const y2 = y * ct - z * st, z2 = y * st + z * ct; y = y2; z = z2; p[0] = center[0] + c * x + s * z; p[1] = center[1] + y; p[2] = center[2] - s * x + c * z; };
    for (const sg of g.segs) { tf(sg.a); tf(sg.b); sg.kind = 3; sg.wa *= scale; sg.wb *= scale; sg.d0 *= scale; sg.d1 *= scale; sg.my = 0; }
    return { segs: g.segs, soma: center.slice(), r: (type === 2 ? 5 : 9) * scale, type };
  }
  // длинный пучок волокон через всю ткань
  function tract(rnd, S, C) {
    const pts = [], y0 = (rnd() - 0.5) * 2.2 * S, z0 = -(0.9 + rnd() * 1.6) * S, a = rnd() * 6.283;
    for (let i = 0; i <= 6; i++) {
      const u = i / 6 - 0.5;
      pts.push([C[0] + Math.cos(a) * u * 5 * S + (rnd() - 0.5) * 0.4 * S, C[1] + y0 + Math.sin(a) * u * 2 * S + (rnd() - 0.5) * 0.4 * S, C[2] + z0 + (rnd() - 0.5) * 0.6 * S]);
    }
    const segs = [], n = 6 * 10;
    let prev = pts[0];
    for (let k = 1; k <= n; k++) {
      const f = (k / n) * 6, i = Math.min(5, Math.floor(f)), t = f - i;
      const q = catmull(pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(6, i + 2)], t);
      segs.push({ a: prev, b: q, wa: 1.6 + rnd() * 1.4, wb: 1.6 + rnd() * 1.4, topic: -2, kind: 3, depth: 0, d0: 0, d1: 0, my: 0 });
      prev = q;
    }
    return { segs, soma: null, r: 0, type: 3 };
  }
  function grow(m, seed) {
    const big = m.notes.length > 1500;
    const o = { segs: [], slots: [], tips: [], terms: [], termSeg: [], termD: [], spines: new Array(m.notes.length), anchors: [], bouts: [], smooth: !big };
    const T = m.topics.length, RS = 11;
    let twigBudget = clamp(9000 - m.notes.length * 2, 1500, 9000);
    m.topics.forEach((t, i) => {
      const rnd = NG.rand("dend|" + t.key);
      const n = t.notes.length;
      // самая большая тема — верхушечный дендрит, остальные — вокруг тела
      let dir;
      if (i === 0) dir = [0.05, 1, 0.08];
      else { const a = i * 2.399963 + 0.4, y = 0.7 - ((i - 1) / Math.max(1, T - 1)) * 1.05; dir = [Math.cos(a), y, Math.sin(a)]; }
      dir = v3.norm(dir);
      const len = (55 + 21 * Math.sqrt(n)) * (i === 0 ? 1.3 : 1);
      const start = v3.sc(dir, RS * 0.8);
      const before = o.slots.length, segBefore = o.segs.length;
      branch(o, rnd, start, dir, len, 1.7 + Math.min(1.4, Math.sqrt(n) * 0.1), 0, 0, i, clamp(0.09 + n / 520, 0.1, 0.3), n > 50 ? 3 : 2);
      const slots = o.slots.slice(before).sort((a, b) => a.dist - b.dist);
      twigBudget -= twigs(o, NG.rand("twig|" + t.key), slots, i, Math.max(0, Math.round(twigBudget / Math.max(1, T - i))));
      // старые заметки ближе к телу, новые — у кончиков
      for (let k = 0; k < n; k++) {
        const sl = slots[Math.min(slots.length - 1, Math.floor(((k + 0.5) / n) * slots.length))];
        const ni = t.notes[k], r2 = NG.rand(m.notes[ni].id + "#sp");
        const along = v3.add(sl.p, v3.sc(sl.d, (r2() - 0.5) * 3.6));
        const pd = perpOf(sl.d, r2), L2 = 2.2 + r2() * 2.6 + 0.45 * Math.log2(1 + m.deg[ni]);
        const base = v3.add(along, v3.sc(pd, sl.w * 0.35)), head = v3.add(base, v3.sc(pd, L2));
        o.spines[ni] = { base, head, topic: i, seg: sl.seg, dist: sl.dist };
      }
      // подпись — у дальнего конца главного ствола
      const trunk = o.segs.slice(segBefore).filter((sg) => sg.depth === 0 && sg.kind === 0);
      const tip = trunk.length ? trunk[Math.floor(trunk.length * 0.92)].b : v3.sc(dir, len);
      o.anchors.push(v3.add(tip, v3.sc(dir, 8)));
    });
    // аксон
    const nT = Math.min(480, m.open.length + Math.min(120, m.tasks.length - m.open.length));
    const rnd = NG.rand("axon|" + seed);
    const axLen = 60 + Math.sqrt(Math.max(1, nT)) * 4;
    arbor(o, rnd, [0, -RS * 0.75, 0], [0.04, -1, 0.02], axLen, 1.7, 0, Math.max(6, nT), 0);
    // дела — на окончаниях, сначала открытые
    const list = m.open.concat(m.tasks.filter((t) => t.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0))).slice(0, o.terms.length);
    list.forEach((t, i) => { o.bouts.push({ p: o.terms[i], task: t, dist: o.termD[i] }); });
    for (let i = list.length; i < o.terms.length; i++) o.bouts.push({ p: o.terms[i], task: null, dist: o.termD[i] });
    // рамка для камеры
    let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9], maxD = 0;
    for (const sg of o.segs) { maxD = Math.max(maxD, sg.d1); for (const q of [sg.a, sg.b]) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], q[k]); hi[k] = Math.max(hi[k], q[k]); } }
    if (!o.segs.length) { lo = [-40, -40, -40]; hi = [40, 40, 40]; }
    o.center = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
    o.size = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], 60);
    o.height = hi[1] - lo[1];
    o.rs = RS;
    o.maxD = maxD + 20;
    // родитель каждого отрезка: тот, чей конец совпадает с началом
    const byEnd = new Map();
    o.segs.forEach((sg, i) => byEnd.set(sg.b, i));
    o.parent = o.segs.map((sg) => (byEnd.has(sg.a) ? byEnd.get(sg.a) : -1));
    // фон: соседние клетки позади и по сторонам, частицы в толще ткани
    const S = o.size, gr = NG.rand("ghost|" + seed);
    o.ghosts = [];
    // ткань мозга вокруг: клетки на разной глубине, ближние — сильнее размыты
    const nG = o.segs.length > 120000 ? 10 : o.segs.length > 50000 ? 22 : 40;
    for (let i = 0; i < nG; i++) {
      const y = 1 - (2 * (i + 0.5)) / nG, rr = Math.sqrt(1 - y * y), th = i * 2.399963 + gr() * 0.6;
      const dist = 0.85 + Math.pow(gr(), 0.7) * 1.9;
      const pos = [o.center[0] + Math.cos(th) * rr * dist * S, o.center[1] + y * dist * S * 0.7, o.center[2] + Math.sin(th) * rr * dist * S];
      const type = gr() < 0.28 ? 2 : gr() < 0.35 ? 1 : 0;
      const cell = ghostCell(gr, pos, (S / 420) * (0.55 + gr() * 0.6) * (type === 2 ? 1.3 : 1), gr() * 6.28, type);
      cell.blur = Math.min(1.6, Math.max(0, (dist - 1.1) * 0.9) + gr() * 0.25);
      cell.hue = gr();
      o.ghosts.push(cell);
    }
    for (let i = 0; i < 7; i++) { const t = tract(gr, S, o.center); t.blur = 1.1 + gr() * 0.6; t.hue = gr(); o.ghosts.push(t); }
    for (const g of o.ghosts) {
      if (!g.soma) continue;
      const be = new Map(), st = new Set();
      g.segs.forEach((sg, i) => { be.set(sg.b, i); st.add(sg.a); });
      g.parent = g.segs.map((sg) => (be.has(sg.a) ? be.get(sg.a) : -1));
      g.leaves = g.segs.map((sg, i) => (st.has(sg.b) ? -1 : i)).filter((i) => i >= 0 && g.segs[i].kind === 3);
    }
    o.dust = [];
    for (let i = 0; i < 1400; i++) {
      const r = S * (0.25 + Math.pow(gr(), 0.6) * 0.95), th = gr() * 6.283, y = gr() * 2 - 1, rr = Math.sqrt(1 - y * y);
      o.dust.push([o.center[0] + Math.cos(th) * rr * r, o.center[1] + y * r * 0.8, o.center[2] + Math.sin(th) * rr * r, gr(), gr()]);
    }
    return o;
  }

  /* ---------- шейдеры клетки ---------- */
  // ветки медленно покачиваются в «жидкости»: чем дальше от тела клетки, тем сильнее
  const SWAY = "vec3 sway(vec3 p,float d){float k=smoothstep(8.0,u_reach,d)*u_amp;return p+k*vec3(sin(u_time*0.55+p.y*0.035+p.z*0.02),0.55*sin(u_time*0.47+p.x*0.03+1.7),cos(u_time*0.5+p.y*0.03+p.x*0.015));}\n";
  const SH = {
    // a_w: толщина в начале и в конце, вид начала и конца (0 — стык с соседним отрезком, 1 — круглый конец, 2 — плавно выходит из тела клетки)
    dendV: HEAD + "layout(location=0) in vec3 a_a;layout(location=1) in vec3 a_b;layout(location=2) in vec4 a_c;layout(location=3) in vec4 a_w;layout(location=4) in vec4 a_s;\n" +
      "uniform mat4 u_vp,u_m;uniform vec2 u_res;uniform float u_px,u_wk,u_alpha,u_fade,u_fd,u_fr,u_grow,u_time,u_amp,u_reach,u_dof;out vec4 v_c;out float v_d;out float v_w;out float v_s;out float v_my;out vec4 v_l;out float v_kd;\n" + SWAY +
      "void main(){v_kd=a_s.z;int k=gl_VertexID;float tt=(k==1||k==4||k==5)?1.0:0.0;float sd=(k==2||k==3||k==5)?1.0:-1.0;\n" +
      " float vis=clamp((u_grow-a_s.x)/max(a_s.y-a_s.x,1e-3),0.0,1.0);\n" +
      " if(vis<=0.0){gl_Position=vec4(2.0,2.0,2.0,1.0);v_c=vec4(0.0);v_d=0.0;v_w=1.0;v_s=0.0;v_my=0.0;v_l=vec4(0.0);return;}\n" +
      " vec3 bb=sway(mix(a_a,a_b,vis),mix(a_s.x,a_s.y,vis));vec4 ca=u_vp*(u_m*vec4(sway(a_a,a_s.x),1.0));vec4 cb=u_vp*(u_m*vec4(bb,1.0));vec4 c0=mix(ca,cb,tt);\n" +
      " if(c0.w<0.5){gl_Position=vec4(2.0,2.0,2.0,1.0);v_c=vec4(0.0);v_d=0.0;v_w=1.0;v_s=0.0;v_my=0.0;v_l=vec4(0.0);return;}\n" +
      " vec2 sa=ca.xy/max(ca.w,0.01)*u_res*0.5;vec2 sb=cb.xy/max(cb.w,0.01)*u_res*0.5;vec2 dr=sb-sa;float dl=length(dr);dr=dl>1e-6?dr/dl:vec2(1.0,0.0);\n" +
      " float my=a_s.z==3.0?0.0:a_s.w;float gh=a_s.z==3.0?a_s.w:u_dof*0.75*smoothstep(u_fr*0.7,u_fr*2.0,abs(c0.w-u_fd));float ww=min(mix(a_w.x,a_w.y,tt)*u_wk*(1.0+my*1.1)*(1.0+gh*2.2)*u_px/c0.w,14.0+gh*26.0);float wd=max(ww,1.0);float hf=wd*0.5+1.0;\n" +
      " float capS=a_w.z==1.0?1.0:0.0;float capE=(a_w.w==1.0||vis<1.0)?1.0:0.0;float ext=tt<0.5?capS*hf:capE*hf;\n" +
      " c0.xy+=(vec2(-dr.y,dr.x)*sd*hf+dr*(tt*2.0-1.0)*ext)/(u_res*0.5)*c0.w;gl_Position=c0;v_d=sd*hf;v_w=wd;v_s=mix(a_s.x,a_s.x+(a_s.y-a_s.x)*vis,tt);v_my=my*step(3.0,ww);\n" +
      " v_l=vec4(mix(-capS*hf,dl+capE*hf,tt),dl,a_w.z==2.0?1.0:0.0,gh);\n" +
      " float fog=1.0-u_fade*smoothstep(-u_fr,u_fr,c0.w-u_fd);v_c=vec4(a_c.rgb,a_c.a*u_alpha*fog*(ww/wd));}",
    // объём ветки: светлая середина, мягкий край, круглые концы, миелин с перехватами, огонёк на растущем кончике
    dendF: HEAD + "in vec4 v_c;in float v_d;in float v_w;in float v_s;in float v_my;in vec4 v_l;in float v_kd;out vec4 o;uniform float u_grow;\n" +
      "void main(){float hw=v_w*0.5;float lim=hw;float br=1.0;float sh=1.0;\n" +
      " if((v_kd==0.0||v_kd==2.0)&&hw<3.2){float bead=pow(0.5+0.5*sin(v_s*1.15+v_kd),12.0);lim*=1.0+0.55*bead;br*=1.0+0.35*bead;}\n" +
      " if(v_my>0.5){float m=fract(v_s/10.0);sh=smoothstep(0.0,0.07,m)*(1.0-smoothstep(0.88,0.95,m));lim=hw*mix(0.34,1.0,sh);br=mix(2.2,1.0,sh);}\n" +
      " float dx=max(max(-v_l.x,v_l.x-v_l.y),0.0);float r=length(vec2(dx,v_d));\n" +
      " float a=clamp(lim+0.5-r,0.0,1.0);float x=clamp(r/max(lim,0.5),0.0,1.0);\n" +
      " if(v_l.z>0.5)a*=smoothstep(0.0,max(v_l.y*0.9,2.0),v_l.x);\n" +
      " if(v_l.w>0.0){a=exp(-r*r/max(lim*lim,0.3)*2.2)*step(r,lim+1.0);}\n" +
      " float tube=v_l.w>0.0?1.0:hw>1.1?(0.42+0.85*pow(1.0-x*x,1.3)+(v_my>0.5?0.55*pow(x,5.0)*sh:0.0)):1.0;\n" +
      " float front=u_grow<1e8?exp(-max(0.0,u_grow-v_s)*0.16)*3.0:0.0;\n" +
      " o=vec4(v_c.rgb*v_c.a*a*tube*br*(1.0+front),0.0);}",
    npV: HEAD + "layout(location=0) in vec3 a_p;layout(location=1) in vec4 a_c;layout(location=2) in vec4 a_m;layout(location=3) in float a_g;\n" +
      "uniform mat4 u_vp,u_m;uniform float u_px,u_size,u_time,u_min,u_fade,u_fd,u_fr,u_dim,u_grow,u_amp,u_reach;out vec4 v_c;out float v_k;out float v_s;\n" + SWAY +
      "void main(){float ap=u_grow>1e8?1.0:clamp((u_grow-a_g)/10.0,0.0,1.0);if(ap<=0.0){gl_Position=vec4(2.0,2.0,2.0,1.0);gl_PointSize=0.0;v_c=vec4(0.0);v_k=1.0;v_s=0.0;return;}\n" +
      " vec4 w=u_m*vec4(sway(a_p,a_g),1.0);gl_Position=u_vp*w;float pop=ap*(1.0+1.4*(1.0-ap));float px=a_c.a*u_size*pop*u_px/max(gl_Position.w,0.5);float sz=clamp(px,u_min,90.0);\n" +
      " float sp=min(sz*(1.9+a_m.z*2.4),240.0);gl_PointSize=sp;v_k=sz/sp;v_s=a_m.w;\n" +
      " float pulse=1.0+a_m.z*0.55*sin(u_time*3.0+a_m.x*20.0);float b=a_m.y>1.5?2.4:(a_m.y<0.5?u_dim:(a_m.y>1.2?1.5:1.0));\n" +
      " float fog=1.0-u_fade*smoothstep(-u_fr,u_fr,gl_Position.w-u_fd);v_c=vec4(a_c.rgb,b*pulse*fog*ap*min(1.0,px/u_min));}",
    comp: HEAD + "in vec2 v_uv;out vec4 o;uniform sampler2D u_s,u_b;uniform float u_bk,u_time;\n" +
      "vec3 aces(vec3 x){return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0);}\n" +
      "float hsh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}\n" +
      "void main(){vec2 q=v_uv-0.5;vec2 ab=q*0.0016*dot(q,q)*4.0;\n" +
      " vec3 c=vec3(texture(u_s,v_uv+ab).r,texture(u_s,v_uv).g,texture(u_s,v_uv-ab).b)+texture(u_b,v_uv).rgb*u_bk;\n" +
      " c=aces(c*1.12);c*=1.0-dot(q,q)*0.6;c=pow(c,vec3(1.0/2.2));\n" +
      " float g=hsh(gl_FragCoord.xy+fract(u_time*7.13)*917.0)-0.5;float l=dot(c,vec3(0.3,0.59,0.11));c+=g*0.035*(0.35+l);\n" +
      " o=vec4(c,1.0);}",
    // тело клетки: объёмная мембрана, ядро, ядрышко, вспышка от пришедших сигналов
    somaV: HEAD + "layout(location=0) in vec2 a_c;uniform mat4 u_vp;uniform vec3 u_r,u_u;uniform float u_size;out vec2 v_q;\n" +
      "void main(){vec3 w=(a_c.x*u_r+a_c.y*u_u)*u_size;v_q=a_c;gl_Position=u_vp*vec4(w,1.0);}",
    somaF: HEAD + NOISE + "in vec2 v_q;out vec4 o;uniform vec3 u_col,u_rim;uniform float u_time,u_flash,u_grow;\n" +
      "void main(){float r=length(v_q);float an=atan(v_q.y,v_q.x);float gk=clamp(u_grow/18.0,0.0,1.0);\n" +
      " float R=0.36*gk*(1.0+0.07*sin(an*3.0+1.3)+0.05*sin(an*5.0-u_time*0.3)+0.05*(n3(vec3(cos(an)*1.6,sin(an)*1.6,u_time*0.12))-0.5));\n" +
      " float ins=smoothstep(R+0.012,R-0.012,r);float x=clamp(r/max(R,1e-3),0.0,1.0);float z=sqrt(max(0.0,1.0-x*x));\n" +
      " vec3 n=vec3(v_q/max(R,1e-3),z);vec3 Ld=normalize(vec3(-0.45,0.6,0.66));float dif=max(0.0,dot(n,Ld));float fres=pow(1.0-z,2.6);\n" +
      " float tex=fbm(vec3(v_q*8.0,u_time*0.04));vec2 nc=v_q-vec2(0.045,0.035)*gk;float rn=length(nc)/max(gk,1e-3);\n" +
      " float nuc=smoothstep(0.17,0.12,rn);float nl=smoothstep(0.055,0.02,length(nc-vec2(0.025,0.02)*gk)/max(gk,1e-3));\n" +
      " vec3 body=u_col*(0.035+0.3*dif*(0.55+0.9*tex))+u_rim*(fres*0.75+pow(fres,3.0)*0.6);body=mix(body,u_col*0.015+u_rim*0.05*fres,nuc*0.85)+u_rim*nl*0.55;\n" +
      " float fl=u_flash;float halo=exp(-max(0.0,r-R)*12.0)*(1.0-ins)*0.3*gk+fl*exp(-r*5.0)*0.45;\n" +
      " vec3 c=body*ins*(1.0+fl*0.8)+u_rim*halo;o=vec4(c,ins*0.94);}",
    // фон: дымка и свет вокруг клетки
    bgF: HEAD + NOISE + "in vec2 v_uv;out vec4 o;uniform vec2 u_sp,u_asp;uniform vec3 u_glow,u_haze,u_haze2;uniform float u_time,u_sr;\n" +
      "float rid(vec3 p){return 1.0-abs(2.0*n3(p)-1.0);}\n" +
      "void main(){vec2 q=(v_uv-u_sp)*u_asp;float d=length(q);vec2 uv=v_uv*u_asp;vec3 c=vec3(0.004,0.004,0.009);\n" +
      " float tt=u_time*0.012;vec3 P=vec3(uv*1.6,tt);float w=fbm(P+vec3(0.0,0.0,0.0));float w2=fbm(P*1.9+vec3(w*1.4,3.1,tt));\n" +
      " float cloud=smoothstep(0.35,1.05,w*0.75+w2*0.5);float mixk=smoothstep(0.3,0.8,fbm(P*0.7+vec3(7.0,1.0,tt)));\n" +
      " c+=mix(u_haze,u_haze2,mixk)*cloud*0.055;\n" +
      " float v=pow(rid(vec3(uv*3.2+w*0.8,tt*2.0)),9.0)*0.6+pow(rid(vec3(uv*7.5+w2,5.0+tt)),14.0)*0.4;\n" +
      " c+=mix(u_haze2,u_haze,0.5)*v*0.045*(0.4+cloud);\n" +
      " c+=u_glow*exp(-d/u_sr)*0.05+u_glow*exp(-d*d/(u_sr*u_sr*18.0))*0.016;\n" +
      " vec2 vq=v_uv-0.5;c*=1.0-dot(vq,vq)*1.1;o=vec4(c,1.0);}",
    // частицы в толще ткани: вне фокуса расплываются в мягкие круги
    dustV: HEAD + "layout(location=0) in vec3 a_p;layout(location=1) in vec4 a_c;layout(location=2) in vec2 a_m;\n" +
      "uniform mat4 u_vp,u_m;uniform float u_px,u_time,u_fd,u_bok;out vec4 v_c;out float v_r;\n" +
      "void main(){vec3 p=a_p+vec3(sin(u_time*0.13+a_m.x*40.0),cos(u_time*0.11+a_m.x*23.0),sin(u_time*0.09+a_m.x*61.0))*(2.0+a_m.y*6.0);\n" +
      " vec4 w=u_m*vec4(p,1.0);gl_Position=u_vp*w;float px=a_c.a*u_px/max(gl_Position.w,1.0);\n" +
      " float coc=abs(gl_Position.w-u_fd)/max(u_fd,1.0)*u_bok;float sz=clamp(max(px,coc),1.0,70.0);gl_PointSize=sz;\n" +
      " float spark=a_m.y>0.86?(0.4+3.2*pow(max(0.0,sin(u_time*(0.6+a_m.x*1.7)+a_m.x*60.0)),14.0)):1.0;\n" +
      " v_c=vec4(a_c.rgb*spark,clamp((px*px)/(sz*sz),0.004,1.0)*smoothstep(2.0,0.2,coc/max(px,1.0)*0.1+0.0));v_r=sz;}",
    dustF: HEAD + "in vec4 v_c;in float v_r;out vec4 o;\n" +
      "void main(){vec2 q=gl_PointCoord*2.0-1.0;float r=length(q);if(r>1.0)discard;\n" +
      " float disc=smoothstep(1.0,0.82,r)*(0.7+0.3*smoothstep(0.55,0.95,r));float core=v_r<3.0?exp(-r*r*3.0):disc;o=vec4(v_c.rgb*v_c.a*core,0.0);}",
  };

  /* ------------------------------------------------------------------ */
  class Scene {
    constructor(host, opts) {
      this.host = host; this.opts = opts || {};
      this.doc = host.ownerDocument; this.win = this.doc.defaultView || window;
      this.s = Object.assign({}, DEFAULTS, this.opts.settings || {});
      if (LENSES.indexOf(this.s.lens) < 0) this.s.lens = "neuron";
      if (!PRESETS.some((p) => p.id === this.s.preset)) this.s.preset = DEFAULTS.preset;
      this.reduced = !!(this.win.matchMedia && this.win.matchMedia("(prefers-reduced-motion: reduce)").matches);
      this.time = 0; this.ease = 6;
      this.cam = { yaw: 0.5, pitch: 0.08, dist: 300, x: 0, y: 0, z: 0 };
      this.camTo = Object.assign({}, this.cam);
      this.m = null; this.geo = null; this.sel = -1; this.focusT = -1; this.hover = null;
      this.V = new Float32Array(16); this.Pm = new Float32Array(16); this.VP = new Float32Array(16); this.M = new Float32Array(16);
      this.M[0] = this.M[5] = this.M[10] = this.M[15] = 1;
      this.pointers = new Map(); this.labelPool = []; this.flights = [];
      this.fps = 60; this._fpsN = 0; this._fpsT = 0;
      this._build();
      try { this._initGL(); } catch (e) { console.error("Neuron:", e); this.glFailed = true; }
      this._bind();
      this.resize();
      this._tick = (now) => this._frame(now);
      this.raf = this.win.requestAnimationFrame(this._tick);
    }

    _el(tag, cls, parent, text) {
      const e = this.doc.createElement(tag);
      if (cls) e.className = cls;
      if (text != null) e.textContent = text;
      if (parent) parent.appendChild(e);
      return e;
    }
    _ico(el, name) { if (el && this.opts.icon) { el.textContent = ""; this.opts.icon(el, name); } return el; }
    _btn(parent, icon, label, title, cls) {
      const b = this._el("button", "ng-ctl-btn" + (cls ? " " + cls : ""), parent);
      b.type = "button";
      b.setAttribute("aria-label", title || label);
      if (title) b.title = title;
      if (icon) this._ico(this._el("span", "ng-ctl-ico", b), icon);
      if (label) this._el("span", "ng-ctl-text", b, label); else b.classList.add("is-icon");
      return b;
    }
    _save() { if (this.opts.onSave) this.opts.onSave(Object.assign({}, this.s)); }
    preset() { return PRESETS.find((p) => p.id === this.s.preset) || PRESETS[0]; }

    _build() {
      const host = this.host;
      host.classList.add("fnr");
      host.tabIndex = 0;
      const main = (this.main = this._el("div", "fnr-main", host));
      this.c = this._el("canvas", "fnr-gl", main);
      this.c2 = this._el("canvas", "fnr-2d", main);
      this.timeEl = this._el("div", "fnr-time", main);
      this.linksEl = this._el("div", "fnr-links", main);
      this.labels = this._el("div", "fnr-labels", main);
      this.tip = this._el("div", "fnr-tip", main);
      const head = this._el("div", "fnr-head", main);
      this.title = this._el("div", "fnr-title", head);
      this.counts = this._el("div", "fnr-counts", head);
      this.guide = this._el("div", "fnr-guide ng-glass-dark", main);
      const lens = this._el("div", "ng-ctl fnr-lenses", main);
      const lg = this._el("div", "ng-ctl-group", lens);
      this.lensBtns = [["neuron", "brain-circuit", L("Нейрон", "Neuron")], ["synapse", "git-merge", L("Синапс", "Synapse")], ["time", "calendar-days", L("Время", "Time")], ["links", "circle-dot", L("Связи", "Links")]].map(([id, ic, label]) => {
        const b = this._btn(lg, ic, label, label);
        b.onclick = () => this.setLens(id);
        return [id, b];
      });
      const ctl = this._el("div", "ng-ctl fnr-ctl", main);
      const cg = this._el("div", "ng-ctl-group", ctl);
      this.bHelp = this._btn(cg, "info", "", L("Что здесь показано", "What am I looking at"));
      this.bHelp.onclick = () => { const hg = (this.s.hideGuide = Object.assign({}, this.s.hideGuide)); hg[this.s.lens] = !hg[this.s.lens]; this._save(); this._renderGuide(); };
      this.bFit = this._btn(cg, "scan", "", L("Показать всё (F)", "Fit all (F)"));
      this.bFit.onclick = () => this.fit();
      this.bPanel = this._btn(cg, "panel-right", "", L("Панель «Сегодня»", "Today panel"));
      this.bPanel.onclick = () => { this.s.panel = !this.s.panel; this._save(); this._syncPanel(); };
      this.left = this._el("div", "fnr-left ng-glass-dark", main);
      this.left.hidden = true;
      this.foot = this._el("div", "fnr-foot", main);
      this.legend = this._el("div", "fnr-legend", main);
      const quick = this._el("div", "fnr-quick", main);
      this.qIn = this._el("input", "fnr-quick-in", quick);
      this.qIn.type = "text"; this.qIn.spellcheck = true;
      this.qIn.placeholder = L("Записать мысль в журнал дня…", "Write a thought into today's journal…");
      this.qIn.setAttribute("aria-label", this.qIn.placeholder);
      this.qBtn = this._el("button", "fnr-quick-btn", quick, L("Сохранить", "Save"));
      this.qBtn.type = "button";
      this.qMsg = this._el("div", "fnr-quick-msg", quick);
      const send = async () => {
        const t = this.qIn.value.trim();
        if (!t || !this.opts.onQuick) return;
        this.qBtn.disabled = true;
        try { const where = await this.opts.onQuick(t); this.qIn.value = ""; this._flash(this.qMsg, L("сохранено", "saved") + (where ? " · " + where : "")); }
        catch (e) { console.error(e); this._flash(this.qMsg, L("не удалось сохранить", "could not save")); }
        this.qBtn.disabled = false;
      };
      this.qBtn.onclick = send;
      this.qIn.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); send(); } e.stopPropagation(); };
      this.side = this._el("div", "fnr-side", host);
      this._buildSide();
      this._syncPanel();
      this._syncLens();
    }
    _flash(el, text) { el.textContent = text; el.classList.add("is-on"); this.win.clearTimeout(el._t); el._t = this.win.setTimeout(() => el.classList.remove("is-on"), 2600); }
    _syncPanel() { this.host.classList.toggle("has-side", !!this.s.panel); this.bPanel.classList.toggle("is-on", !!this.s.panel); this.win.setTimeout(() => this.resize(), 0); }
    setLens(id) {
      if (LENSES.indexOf(id) < 0) return;
      this.s.lens = id; this._save(); this._syncLens();
    }
    _syncLens() {
      const id = this.s.lens;
      for (const [k, b] of this.lensBtns) { b.classList.toggle("is-on", k === id); b.setAttribute("aria-pressed", String(k === id)); }
      this.host.dataset.lens = id;
      this.host.classList.toggle("no-guide", !!(this.s.hideGuide || {})[id]);
      this.c.hidden = id !== "neuron"; this.c2.hidden = id !== "synapse";
      this.timeEl.hidden = id !== "time"; this.linksEl.hidden = id !== "links";
      this.bFit.hidden = id !== "neuron";
      this.labels.hidden = id !== "neuron";
      this.tip.classList.remove("is-on");
      this._renderGuide();
      if (id === "time") this._renderTime();
      if (id === "links") this._renderLinks();
      this._caption();
      this.dirty = true;
      this.resize();
    }

    /* ---------- WebGL ---------- */
    _prog(vs, fs) {
      const gl = this.gl;
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader"); return s; };
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "link");
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
      return { p, u };
    }
    _initGL() {
      const gl = this.c.getContext("webgl2", { antialias: false, alpha: false, depth: false, premultipliedAlpha: false, powerPreference: "high-performance" });
      if (!gl) throw new Error("no webgl2");
      this.gl = gl;
      this.hdr = !!gl.getExtension("EXT_color_buffer_float");
      gl.getExtension("OES_texture_float_linear");
      this.P = {
        dend: this._prog(SH.dendV, SH.dendF), pt: this._prog(SH.npV, SSH.pointF), soma: this._prog(SH.somaV, SH.somaF),
        bg: this._prog(SSH.full, SH.bgF), dust: this._prog(SH.dustV, SH.dustF),
        bright: this._prog(SSH.full, SSH.bright), down: this._prog(SSH.full, SSH.down), up: this._prog(SSH.full, SSH.up), comp: this._prog(SSH.full, SH.comp),
      };
      this.vEmpty = gl.createVertexArray();
      this.vQuad = gl.createVertexArray();
      gl.bindVertexArray(this.vQuad);
      const qb = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, qb);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
      this.B = {};
    }
    _vao(name, layout, data, inst) {
      const gl = this.gl;
      let o = this.B[name];
      if (!o) o = this.B[name] = { vao: gl.createVertexArray(), buf: gl.createBuffer(), n: 0, cap: -1 };
      gl.bindVertexArray(o.vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, o.buf);
      if (o.cap === data.length) gl.bufferSubData(gl.ARRAY_BUFFER, 0, data); else { gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); o.cap = data.length; }
      const stride = layout.reduce((a, b) => a + b, 0) * 4;
      let off = 0;
      layout.forEach((sz, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, sz, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(i, inst ? 1 : 0); off += sz * 4; });
      gl.bindVertexArray(null);
      o.n = data.length / (stride / 4);
      return o;
    }
    _target(w, h) {
      const gl = this.gl, tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      if (this.hdr) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fb = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { tex, fb, w, h };
    }
    _freeTargets() { const gl = this.gl; for (const t of this.T || []) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); } this.T = null; }
    resize() {
      const r = this.main.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
      const dpr = Math.min(this.win.devicePixelRatio || 1, 2);
      this.w = w; this.h = h; this.dpr = dpr;
      if (this.c2.width !== Math.round(w * dpr) || this.c2.height !== Math.round(h * dpr)) { this.c2.width = Math.round(w * dpr); this.c2.height = Math.round(h * dpr); }
      this.dirty = true;
      if (!this.gl) return;
      const k = Math.min(dpr, 1.5) * (this.slow ? 0.7 : 1);
      const W = Math.max(1, Math.round(w * k)), H = Math.max(1, Math.round(h * k));
      if (this.T && this.T[0].w === W && this.T[0].h === H) return;
      this.c.width = Math.round(w * Math.min(dpr, 1.5)); this.c.height = Math.round(h * Math.min(dpr, 1.5));
      this._freeTargets();
      const T = [this._target(W, H)];
      let bw = W >> 1, bh = H >> 1;
      for (let i = 0; i < 5 && bw > 2 && bh > 2; i++) { T.push(this._target(bw, bh)); bw >>= 1; bh >>= 1; }
      this.T = T;
    }

    /* ---------- данные ---------- */
    setData(g) {
      const oldSel = this.m && this.sel >= 0 ? this.m.notes[this.sel].id : null;
      const oldTopic = this.m && this.focusT >= 0 ? this.m.topics[this.focusT].key : null;
      this.g = g;
      this.m = buildModel(g, this.s);
      this.geo = grow(this.m, this.opts.vaultName || "");
      this.sel = oldSel != null && this.m.index.has(oldSel) ? this.m.index.get(oldSel) : -1;
      this.focusT = oldTopic != null ? this.m.topics.findIndex((t) => t.key === oldTopic) : -1;
      this._upload();
      const first = !this._ready;
      if (first) {
        this.fit(true);
        if (!this.reduced) { this.cam.dist *= 1.7; this.cam.yaw -= 0.8; this.cam.pitch = 0.4; this.ease = 0.6; }
        this.growT = this.reduced || !this.s.anim ? null : -1.0;   // ждём, пока уйдёт заставка
      }
      this._counts();
      this._renderGuide();
      this._caption();
      this._renderSide();
      if (this.s.lens === "time") this._renderTime();
      if (this.s.lens === "links") this._renderLinks();
      if (this.leftKind === "topic" && this.focusT >= 0) this.showTopic(this.focusT, false); else if (this.sel >= 0) this._noteCard(this.sel);
      if (first) { this._ready = true; if (this.opts.onReady) this.win.setTimeout(() => this.opts.onReady(), 60); }
      this.dirty = true;
    }
    fresh(n) { const lim = Date.now() - this.s.fresh * 3600e3; return Math.max(n.ctime || 0, n.mtime || 0) > lim; }
    _counts() {
      const m = this.m;
      if (!m) return;
      this.title.textContent = "";
      this.counts.textContent = notesN(m.notes.length) + " · " + floraNum(m.topics.length) + " " + plural(m.topics.length, ["ветка", "ветки", "веток"], ["branch", "branches"]) + " · " + tasksN(m.open.length) + " " + L("открыто", "open");
    }
    // короткая подсказка: что показано в этой линзе и как читать
    _renderGuide() {
      const g = this.guide, lens = this.s.lens, hide = (this.s.hideGuide || {})[lens];
      if (this.bHelp) this.bHelp.classList.toggle("is-on", !hide);
      g.hidden = !!hide;
      this.host.classList.toggle("no-guide", !!hide);
      g.classList.toggle("is-inline", lens === "time" || lens === "links");
      this.syn = null;
      if (hide) { this.main.style.setProperty("--guide-h", "0px"); return; }
      g.textContent = "";
      const p = this.preset(), dc = p.dend || "#7ab8ff";
      const sw = (cls, style) => { const e = this._el("span", "fnr-sw " + cls); if (style) e.setAttribute("style", style); return e; };
      const G = {
        neuron: [L("Ваше хранилище — одна живая клетка", "Your vault as one living cell"), [
          [sw("is-line", "--a:#7ab8ff;--b:#ff7ab8"), L("Ветки — ваши папки. Чем больше в папке заметок, тем длиннее ветка.", "Branches are your folders. The more notes, the longer the branch.")],
          [sw("is-dot", "--c:#ffffff"), L("Точки на ветках — заметки. Старые ближе к центру, новые на концах.", "Dots on the branches are notes: older ones near the centre, new ones at the tips.")],
          [sw("is-dot is-glow", "--c:#ffffff"), L("Яркие точки — заметки за последние сутки.", "Bright dots are notes from the last day.")],
          [sw("is-dot is-glow", "--c:" + p.axon), L("Огоньки внизу, на корнях, — ваши открытые дела.", "The lights on the roots below are your open tasks.")],
        ], L("Нажмите на название ветки, чтобы увидеть её заметки. Двойной клик по точке открывает заметку.", "Click a branch name to see its notes. Double-click a dot to open the note.")],
        synapse: [L("Дела: осталось и сделано", "Tasks: to do and done"), [
          [sw("is-dot", "--c:#ff6b6b"), L("просрочено", "overdue")],
          [sw("is-dot", "--c:#ffc34d"), L("срок сегодня или завтра", "due today or tomorrow")],
          [sw("is-dot", "--c:" + p.axon), L("открыто, без срочности", "open, not urgent")],
          [sw("is-dot", "--c:#e8ecf4"), L("сделано за последние 45 дней", "done in the last 45 days")],
        ], L("Слева — дела из ваших заметок (строки «- [ ]»), справа — сделанные. Нажмите «Готово» в списке справа: дело перелетит направо, а в заметке появится галочка.", "Left: tasks from your notes (lines like “- [ ]”); right: done. Press Done in the list on the right and the task crosses over, and the note gets its tick.")],
        time: [L("Когда вы пишете", "When you write"), [
          [sw("is-cell", "--c:" + dc), L("Чем ярче клетка календаря, тем больше заметок в тот день.", "The brighter a calendar cell, the more notes that day.")],
        ], L("Ниже — в какое время суток вы пишете чаще и какие папки давно не пополнялись. Клик по дню показывает его заметки.", "Below: what time of day you write most and which folders have gone quiet. Click a day to see its notes.")],
        links: [L("Как связаны папки", "How your folders connect"), [
          [sw("is-arc", "--c:" + "#7ab8ff"), L("Дуга по кругу — папка.", "Each arc around the circle is a folder.")],
          [sw("is-band", "--c:" + "#ff7ab8"), L("Лента между дугами — ссылки между заметками этих папок. Чем шире, тем больше ссылок.", "A band between arcs is links between their notes: the wider, the more links.")],
        ], L("Наведите на папку, чтобы оставить только её связи. Клик переносит к ней в нейроне.", "Hover a folder to see only its links; click to jump to it in the neuron.")],
      }[lens];
      if (!G) { g.hidden = true; return; }
      const x = this._el("button", "fnr-guide-x", g); x.type = "button"; x.setAttribute("aria-label", L("Скрыть", "Hide")); this._ico(x, "x");
      x.onclick = () => { this.s.hideGuide = Object.assign({}, this.s.hideGuide, { [lens]: true }); this._save(); this._renderGuide(); };
      this._el("div", "fnr-guide-t", g, G[0]);
      for (const [s0, text] of G[1]) { const r = this._el("div", "fnr-guide-row", g); r.appendChild(s0); this._el("span", "", r, text); }
      this._el("div", "fnr-guide-hint", g, G[2]);
      this.win.requestAnimationFrame(() => { this.main.style.setProperty("--guide-h", (g.classList.contains("is-inline") ? g.offsetHeight + 12 : 0) + "px"); if (this.s.lens === "links") this._drawChord(); });
    }
    _caption() {
      const m = this.m;
      this.foot.textContent = "";
      this.legend.textContent = "";
      if (!m) return;
      const lens = this.s.lens;
      if (lens === "neuron") {
        let best = -1;
        for (let i = 0; i < m.notes.length; i++) if (best < 0 || (m.notes[i].ctime || 0) > (m.notes[best].ctime || 0)) best = i;
        if (best >= 0) {
          const n = m.notes[best];
          this._el("div", "fnr-foot-k", this.foot, L("последняя заметка · ", "latest note · ") + fmtDay(n.ctime || n.mtime) + ", " + fmtTime(n.ctime || n.mtime));
          this._el("div", "fnr-foot-t", this.foot, n.title);
        }
        this.legend.textContent = L("Тяните мышью — повернуть · колесо — приблизить · F — показать всё", "Drag to turn · scroll to zoom · F to fit");
      } else if (lens === "synapse") this.legend.textContent = L("Наведите на точку — увидите дело · клик — открыть карточку", "Hover a dot to see the task · click for its card");
    }

    /* ---------- буферы клетки ---------- */
    _upload() {
      if (!this.gl || !this.m) return;
      const m = this.m, o = this.geo, p = this.preset(), s = this.s;
      const tc = m.topics.map((t) => lin(p.dend || t.color)), ax = lin(p.axon), sp = lin(p.spine), so = lin(p.soma);
      const ft = this.focusT, selT = this.sel >= 0 ? m.notes[this.sel].topic : -1;
      const segA = (topic) => (ft >= 0 ? (topic === ft ? 1 : 0.14) : selT >= 0 ? (topic === selT ? 1 : 0.3) : 1);
      const ghostC = lin(p.dend || "#8fa8d8");
      let gn = 0;
      for (const g of o.ghosts) gn += g.segs.length;
      const segs = o.segs, ns = segs.length + m.notes.length + gn;
      const D = new Float32Array(Math.max(1, ns) * 18);
      let q = 0;
      const put = (a, b, c, al, wa, wb, d0, d1, kind, my, cs, ce) => { D.set([a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], al, wa, wb, cs || 0, ce || 0, d0, d1, kind, my], q); q += 18; };
      // у каких отрезков есть продолжение: там стык, на свободных концах — скругление
      const ends = (list) => {
        const starts = new Set(), finishes = new Set();
        for (const sg of list) { starts.add(sg.a); finishes.add(sg.b); }
        return list.map((sg) => [finishes.has(sg.a) ? 0 : 1, starts.has(sg.b) ? 0 : 1]);
      };
      if (!o._ends) o._ends = ends(segs);
      const nearSoma = (p) => Math.hypot(p[0], p[1], p[2]) < o.rs * 1.2;
      for (let si = 0; si < segs.length; si++) {
        const sg = segs[si];
        let c, al;
        if (sg.kind === 1) { c = ax; al = s.axon * 0.55 * (ft >= 0 || selT >= 0 ? 0.4 : 1); }
        else {
          // у тела клетки ветки светлее и переходят в цвет темы
          const base = tc[sg.topic] || sp, k = Math.min(1, sg.d0 / 45), w = 0.35 * (1 - k);
          c = [base[0] * (1 - w) + so[0] * w, base[1] * (1 - w) + so[1] * w, base[2] * (1 - w) + so[2] * w];
          al = (sg.kind === 2 ? 0.28 : 0.52 - sg.depth * 0.07) * segA(sg.topic);
        }
        const [cs, ce] = o._ends[si];
        put(sg.a, sg.b, c, al, sg.wa, sg.wb, sg.d0, sg.d1, sg.kind, sg.my || 0, cs && nearSoma(sg.a) ? 2 : cs, ce);
      }
      for (let i = 0; i < m.notes.length; i++) {
        const spn = o.spines[i];
        if (!spn) continue;
        put(spn.base, spn.head, tc[spn.topic] || sp, 0.34 * segA(spn.topic), 0.32, 0.2, spn.dist, spn.dist + 4, 4, 0, 1, 1);
      }
      const pal = p.dend ? [lin(p.dend), lin(p.soma)] : ["#8fa8ff", "#c49bff", "#ff8fc8", "#6fd6e0", "#ffb47a"].map(lin);
      for (const g of o.ghosts) {
        if (!g._ends) g._ends = ends(g.segs);
        const gc = pal[Math.floor(g.hue * pal.length) % pal.length], mixc = [gc[0] * 0.7 + ghostC[0] * 0.3, gc[1] * 0.7 + ghostC[1] * 0.3, gc[2] * 0.7 + ghostC[2] * 0.3];
        g.col = gc;
        const ga = (g.type === 3 ? 0.06 : g.type === 2 ? 0.1 : 0.13) / (1 + g.blur * 1.4);
        g.segs.forEach((sg, gi) => { const [cs, ce] = g._ends[gi]; put(sg.a, sg.b, mixc, ga * (1 - Math.min(0.5, sg.depth * 0.12)), sg.wa, sg.wb, sg.d0, sg.d1, 3, g.blur, cs ? 2 : 0, ce); });
      }
      this._vao("dend", [3, 3, 4, 4, 4], D.subarray(0, q), true);
      // точки: головки шипиков, окончания аксона с делами, тела дальних клеток
      const P = [];
      const hl = this.sel >= 0 ? new Set([this.sel].concat(m.edges.filter((e) => e[0] === this.sel || e[1] === this.sel).map((e) => (e[0] === this.sel ? e[1] : e[0])))) : null;
      const now = Date.now();
      for (let i = 0; i < m.notes.length; i++) {
        const spn = o.spines[i];
        if (!spn) continue;
        const n = m.notes[i], c = tc[spn.topic] || sp, mix = p.dend ? 0.3 : 0.45;
        const col = [sp[0] * (1 - mix) + c[0] * mix, sp[1] * (1 - mix) + c[1] * mix, sp[2] * (1 - mix) + c[2] * mix];
        const fr = this.fresh(n) ? 1 : 0;
        const h = hl ? (i === this.sel ? 2 : hl.has(i) ? 1.3 : 0) : ft >= 0 ? (spn.topic === ft ? 1 : 0) : 1;
        const r = NG.rand(n.id + "#c")();
        P.push(spn.head[0], spn.head[1], spn.head[2], col[0], col[1], col[2], (1.0 + 0.32 * Math.log2(1 + m.deg[i])) * (0.75 + 0.5 * r) * s.spine, r, h, fr, 0, spn.dist + 3);
      }
      for (const b of o.bouts) {
        const t = b.task, open = t && !t.done, soon = open && t.due && t.due - now < 2 * DAY;
        const col = open ? ax : t ? [0.75, 0.78, 0.85] : [0.4, 0.42, 0.5];
        const k = open ? 1 : t ? 0.4 : 0.16;
        const h = ft >= 0 && t ? (t.topic === ft ? 1.3 : 0) : 1;
        P.push(b.p[0], b.p[1], b.p[2], col[0] * k, col[1] * k, col[2] * k, open ? 1.7 : t ? 1.05 : 0.7, NG.rand((t && t.id) || String(b.p[0]))(), h, soon ? 1 : 0, 0, b.dist || 0);
      }
      for (const g of o.ghosts) if (g.soma) { const gc = pal[Math.floor(g.hue * pal.length) % pal.length], k = 0.32 / (1 + g.blur); P.push(g.soma[0], g.soma[1], g.soma[2], gc[0] * k + so[0] * 0.05, gc[1] * k + so[1] * 0.05, gc[2] * k + so[2] * 0.05, g.r * (1.4 + g.blur * 0.8), g.hue, 1, 0.7, 0, 0); }
      this._vao("pts", [3, 4, 4, 1], new Float32Array(P));
      // частицы в толще ткани
      const dc = lin(p.dend || "#9fb8ff"), DD = new Float32Array(o.dust.length * 9);
      o.dust.forEach((d, i) => { const k = 0.05 + d[3] * 0.12, w = d[4]; DD.set([d[0], d[1], d[2], (dc[0] * 0.6 + 0.4) * k, (dc[1] * 0.6 + 0.4) * k, (dc[2] * 0.6 + 0.4) * k, 0.6 + w * 1.8, d[3], w], i * 9); });
      this._vao("dust", [3, 4, 2], DD);
      this.dirty = true;
    }

    // сигнал: от шипика по ветке к телу и дальше по аксону к окончанию
    _spawnSignal() {
      const m = this.m, o = this.geo;
      if (!m || !o || !m.notes.length) return;
      const rnd = Math.random;
      let ni = -1;
      const fresh = [];
      for (let i = 0; i < m.notes.length && fresh.length < 40; i++) if (this.fresh(m.notes[i])) fresh.push(i);
      if (fresh.length && rnd() < 0.35) ni = fresh[(rnd() * fresh.length) | 0];
      else ni = (rnd() * m.notes.length) | 0;
      if (this.focusT >= 0 && rnd() < 0.8) { const tn = m.topics[this.focusT].notes; ni = tn[(rnd() * tn.length) | 0]; }
      const spn = o.spines[ni];
      if (!spn) return;
      const pts = [spn.head, spn.base], dd = [spn.dist + 3, spn.dist];
      let sgi = spn.seg;
      while (sgi >= 0) { pts.push(o.segs[sgi].a); dd.push(o.segs[sgi].d0); sgi = o.parent[sgi]; }
      const somaIdx = pts.length;
      pts.push([0, 0, 0]); dd.push(0);
      if (o.termSeg.length) {
        const ti = (rnd() * o.termSeg.length) | 0, chain = [];
        let a = o.termSeg[ti];
        while (a >= 0) { chain.push(o.segs[a]); a = o.parent[a]; }
        chain.reverse();
        for (const sg of chain) { pts.push(sg.b); dd.push(sg.d1); }
      }
      const L = [0];
      for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + v3.len(v3.add(pts[i], v3.sc(pts[i - 1], -1))));
      const tcol = lin(this.preset().dend || (this.m.topics[spn.topic] || {}).color || "#ffffff");
      this.flights.push({ pts, dd, L, x: 0, v: 70 + rnd() * 40, topic: spn.topic, somaL: L[somaIdx], hitSoma: false, col: tcol });
    }
    // сигнал в соседней клетке: от кончика ветки к её телу
    _spawnGhostSignal() {
      const o = this.geo;
      if (!o || !o.ghosts) return;
      const cells = o.ghosts.filter((g) => g.soma && g.leaves && g.leaves.length);
      if (!cells.length) return;
      const g = cells[(Math.random() * cells.length) | 0];
      let si = g.leaves[(Math.random() * g.leaves.length) | 0];
      const pts = [g.segs[si].b], dd = [g.segs[si].d1];
      while (si >= 0) { pts.push(g.segs[si].a); dd.push(g.segs[si].d0); si = g.parent[si]; }
      pts.push(g.soma); dd.push(0);
      const L = [0];
      for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + v3.len(v3.add(pts[i], v3.sc(pts[i - 1], -1))));
      if (L[L.length - 1] < 5) return;
      this.flights.push({ pts, dd, L, x: 0, v: 45 + Math.random() * 35, ghost: true, k: 0.55 / (1 + (g.blur || 0)), somaL: 1e9, hitSoma: true, col: g.col || [0.7, 0.75, 1] });
    }
    _sigPoints(dt) {
      const out = [], p = this.preset(), ax = lin(p.axon);
      for (const f of this.flights) {
        f.x += f.v * dt;
        if (!f.hitSoma && f.x >= f.somaL) { f.hitSoma = true; this.somaGlow = Math.min(2.5, (this.somaGlow || 0) + 0.5); }
        const N = f.ghost ? 10 : 16;
        for (let k = 0; k < N; k++) {
          const x = f.x - k * 1.15;
          if (x < 0 || x > f.L[f.L.length - 1]) continue;
          let i = 1;
          while (i < f.L.length - 1 && f.L[i] < x) i++;
          const a = f.pts[i - 1], b = f.pts[i], seg = f.L[i] - f.L[i - 1] || 1, t = (x - f.L[i - 1]) / seg, d = f.dd[i - 1] + (f.dd[i] - f.dd[i - 1]) * t;
          const tail = x > f.somaL ? ax : f.col, h = k / N, al = (k ? Math.pow(1 - h, 1.6) * 0.75 : 1.6) * (f.ghost ? f.k : 1);
          const c = [1 - (1 - tail[0]) * Math.min(1, h * 3), 1 - (1 - tail[1]) * Math.min(1, h * 3), 1 - (1 - tail[2]) * Math.min(1, h * 3)];
          out.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, c[0] * al, c[1] * al, c[2] * al, (k ? 0.6 * (1 - h * 0.5) : 1.15) * (f.ghost ? 0.8 : 1), 0, 1, 0, 0, d);
        }
      }
      this.flights = this.flights.filter((f) => f.x - 20 < f.L[f.L.length - 1]);
      return out;
    }
    // время от времени — вспышка активности: много сигналов сразу
    _burst() {
      for (let i = 0; i < 9; i++) this._spawnSignal();
      for (let i = 0; i < 6; i++) this._spawnGhostSignal();
      this.somaGlow = Math.min(2.5, (this.somaGlow || 0) + 0.8);
    }

    /* ---------- камера ---------- */
    fov() { return ((24 + 36 * this.s.persp) * Math.PI) / 180; }
    fit(instant) {
      const o = this.geo;
      if (!o) return;
      const fv = this.fov(), asp = this.w / this.h;
      const need = Math.max(o.height * 0.55, (o.size * 0.5) / Math.max(0.6, Math.min(asp, 1.6)));
      const dist = clamp((need / Math.tan(fv / 2)) * 1.18, 40, 5000);
      // центр чуть ниже середины: сверху линзы, снизу строка для мыслей
      Object.assign(this.camTo, { x: o.center[0] * 0.3, y: o.center[1] - dist * Math.tan(fv / 2) * 0.05, z: o.center[2] * 0.3, dist, pitch: 0.08 });
      if (instant) Object.assign(this.cam, this.camTo);
      this.ease = 6;
      if (this.focusT >= 0 || this.sel >= 0) { this.focusT = -1; this.sel = -1; this.left.hidden = true; this.leftKind = null; this._upload(); }
    }
    _rot(p) { const a = this.spinA || 0, c = Math.cos(a), s = Math.sin(a); return [c * p[0] + s * p[2], p[1], -s * p[0] + c * p[2]]; }
    _proj(w) {
      const M = this.VP, x = w[0], y = w[1], z = w[2];
      const cw = M[3] * x + M[7] * y + M[11] * z + M[15];
      if (cw <= 0.5) return null;
      return [((M[0] * x + M[4] * y + M[8] * z + M[12]) / cw * 0.5 + 0.5) * this.w, (0.5 - ((M[1] * x + M[5] * y + M[9] * z + M[13]) / cw) * 0.5) * this.h, cw];
    }
    // полёт к точке; если слева открыта карточка, точка встаёт правее середины
    flyTo(w, dist, keep) {
      const d = keep ? dist : Math.min(this.camTo.dist, dist), B = this.basis;
      const sh = B && this.w > 760 ? d * Math.tan(this.fov() / 2) * (this.w / this.h) * 0.22 : 0;
      Object.assign(this.camTo, { x: w[0] - (B ? B.r[0] : 0) * sh, y: w[1] - (B ? B.r[1] : 0) * sh, z: w[2] - (B ? B.r[2] : 0) * sh, dist: d });
      this.ease = 4;
    }
    _topicFrame(ti) {
      const o = this.geo, pts = [];
      for (const sg of o.segs) if (sg.topic === ti && sg.kind === 0) pts.push(sg.b);
      if (!pts.length) return null;
      const c = [0, 0, 0];
      for (const p of pts) { c[0] += p[0] / pts.length; c[1] += p[1] / pts.length; c[2] += p[2] / pts.length; }
      let r = 10;
      for (const p of pts) r = Math.max(r, Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]));
      return { c, r };
    }

    /* ---------- выбор ---------- */
    _pick(e) {
      const m = this.m, o = this.geo;
      if (!m || !o || !this.basis) return null;
      const r = this.c.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      let best = null, bd = 1e9;
      const test = (w, size, hit) => {
        const p = this._proj(this._rot(w));
        if (!p) return;
        const px = size * this.pxCss / p[2], lim = Math.max(7, px), d = Math.hypot(p[0] - mx, p[1] - my);
        if (d < lim) { const sc = d / lim + p[2] * 1e-5; if (sc < bd) { bd = sc; best = hit; } }
      };
      for (let i = 0; i < m.notes.length; i++) if (o.spines[i] && (this.focusT < 0 || o.spines[i].topic === this.focusT)) test(o.spines[i].head, 1.2 * this.s.spine, { kind: "note", i });
      for (const b of o.bouts) if (b.task) test(b.p, 1.6, { kind: "task", t: b.task });
      return best;
    }
    selectNote(i, fly) {
      const m = this.m;
      this.sel = i;
      if (i >= 0) { this.focusT = -1; this._noteCard(i); if (fly && this.geo.spines[i]) this.flyTo(this._rot(this.geo.spines[i].head), 150); }
      else if (this.leftKind === "note") { this.left.hidden = true; this.leftKind = null; }
      this._upload();
      void m;
    }
    showTopic(ti, fly) {
      const m = this.m, t = m.topics[ti];
      if (!t) return;
      this.focusT = ti; this.sel = -1;
      const fr = this._topicFrame(ti);
      if (fly !== false && fr) this.flyTo(this._rot(fr.c), (fr.r / Math.tan(this.fov() / 2)) * 1.05, true);
      const c = this._leftOpen("topic");
      this._el("div", "fnr-card-kicker", c, L("ветка", "branch") + " · " + notesN(t.notes.length) + (t.tasks.length ? " · " + tasksN(t.tasks.filter((x) => !x.done).length) + " " + L("открыто", "open") : ""));
      this._el("div", "fnr-card-title", c, t.name);
      const list = this._el("div", "fnr-list", c);
      t.notes.slice().reverse().slice(0, 80).forEach((ni) => {
        const n = m.notes[ni];
        const b = this._el("button", "fnr-row", list);
        b.type = "button";
        this._el("span", "fnr-row-d", b, fmtDay(n.ctime || n.mtime));
        this._el("span", "fnr-row-t", b, n.title);
        b.onclick = () => this.selectNote(ni, true);
        b.ondblclick = (ev) => this.opts.onOpen && this.opts.onOpen(n, ev);
      });
      if (t.notes.length > 80) this._el("div", "fnr-more", c, L("и ещё ", "and ") + floraNum(t.notes.length - 80));
      this._upload();
    }
    _leftOpen(kind) {
      const c = this.left;
      c.textContent = ""; c.hidden = false; this.leftKind = kind;
      const x = this._el("button", "fnr-x", c);
      x.type = "button"; x.setAttribute("aria-label", L("Закрыть", "Close"));
      this._ico(x, "x");
      x.onclick = () => { c.hidden = true; this.leftKind = null; if (this.focusT >= 0 || this.sel >= 0) { this.focusT = -1; this.sel = -1; this._upload(); } };
      return c;
    }
    _noteCard(i) {
      const m = this.m, n = m.notes[i], c = this._leftOpen("note");
      const t = m.topics[n.topic];
      this._el("div", "fnr-card-kicker", c, (t ? t.name : "") + (this.fresh(n) ? " · " + L("новый шипик", "new spine") : ""));
      this._el("div", "fnr-card-title", c, n.title);
      if (n.folder) this._el("div", "fnr-card-path", c, n.folder);
      this._el("div", "fnr-card-meta", c, L("создана ", "created ") + fmtDay(n.ctime || n.mtime) + " · " + floraNum(m.deg[i]) + " " + plural(m.deg[i], ["связь", "связи", "связей"], ["link", "links"]));
      const own = m.tasks.filter((x) => x.note === i && !x.done);
      if (own.length) {
        this._el("div", "fnr-card-h", c, L("дела в заметке", "tasks in this note"));
        for (const tk of own.slice(0, 6)) this._taskRow(c, tk, true);
      }
      const nb = m.edges.filter((e) => e[0] === i || e[1] === i).map((e) => (e[0] === i ? e[1] : e[0])).slice(0, 8);
      if (nb.length) {
        this._el("div", "fnr-card-h", c, L("связана с", "linked to"));
        const list = this._el("div", "fnr-list", c);
        for (const j of nb) { const b = this._el("button", "fnr-row", list); b.type = "button"; this._el("span", "fnr-row-t", b, m.notes[j].title); b.onclick = () => this.selectNote(j, true); }
      }
      const act = this._el("div", "fnr-actions", c);
      const open = this._el("button", "fnr-btn is-main", act, L("Открыть заметку", "Open note"));
      open.type = "button";
      open.onclick = (ev) => this.opts.onOpen && this.opts.onOpen(n, ev);
    }

    /* ---------- ввод ---------- */
    _bind() {
      const off = (this._off = []);
      const on = (el, ev, fn, o) => { el.addEventListener(ev, fn, o); off.push(() => el.removeEventListener(ev, fn, o)); };
      const c = this.c;
      on(c, "contextmenu", (e) => e.preventDefault());
      on(c, "pointerdown", (e) => {
        try { c.setPointerCapture(e.pointerId); } catch (err) { /* ничего */ }
        this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button, shift: e.shiftKey });
        this._moved = 0; this.ease = 6; this._touch = performance.now();
        this.host.focus({ preventScroll: true });
      });
      on(c, "pointermove", (e) => {
        const p = this.pointers.get(e.pointerId);
        if (!p) { this._hoverAt(e); return; }
        const dx = e.clientX - p.x, dy = e.clientY - p.y;
        p.x = e.clientX; p.y = e.clientY;
        this._moved += Math.abs(dx) + Math.abs(dy);
        const T = this.camTo;
        if (this.pointers.size >= 2) {
          const pts = [...this.pointers.values()], d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (this._pinch) T.dist = clamp(T.dist * (this._pinch / Math.max(1, d)), 20, 5000);
          this._pinch = d; return;
        }
        if (p.b === 2 || p.b === 1 || p.shift) {
          const k = T.dist * 0.0016, B = this.basis;
          if (B) { T.x += (-dx * B.r[0] + dy * B.u[0]) * k; T.y += (-dx * B.r[1] + dy * B.u[1]) * k; T.z += (-dx * B.r[2] + dy * B.u[2]) * k; }
        } else { T.yaw -= dx * 0.006; T.pitch = clamp(T.pitch + dy * 0.005, -1.45, 1.45); }
        this._touch = performance.now(); this.dirty = true;
      });
      const up = (e) => {
        const p = this.pointers.get(e.pointerId);
        this.pointers.delete(e.pointerId);
        if (this.pointers.size < 2) this._pinch = 0;
        if (!p || this._moved >= 5 || p.b !== 0 || e.type === "pointercancel") return;
        const hit = this._pick(e), now = performance.now(), lc = this._lastClick;
        const same = lc && now - lc.t < 380 && ((!hit && !lc.hit) || (hit && lc.hit && hit.kind === lc.hit.kind && (hit.i === lc.hit.i && hit.t === lc.hit.t)));
        if (same) {
          this._lastClick = null;
          if (hit && hit.kind === "note") this.opts.onOpen && this.opts.onOpen(this.m.notes[hit.i], e);
          else if (hit && hit.kind === "task") this.opts.onOpenTask && this.opts.onOpenTask(hit.t);
          else if (!hit) this.fit();
          return;
        }
        this._lastClick = { hit, t: now };
        if (!hit) { if (this.sel >= 0) this.selectNote(-1); return; }
        if (hit.kind === "note") this.selectNote(hit.i);
        else this._taskCard(hit.t);
      };
      on(c, "pointerup", up); on(c, "pointercancel", up);
      on(c, "pointerleave", () => { this.tip.classList.remove("is-on"); });
      on(c, "wheel", (e) => { e.preventDefault(); this.ease = 6; this.camTo.dist = clamp(this.camTo.dist * Math.exp(clamp(e.deltaY, -120, 120) * 0.0022), 20, 5000); this._touch = performance.now(); }, { passive: false });
      on(this.host, "keydown", (e) => {
        const tag = e.target && e.target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        if ((e.key === "f" || e.key === "F" || e.key === "а" || e.key === "А") && this.s.lens === "neuron") this.fit();
        else if (e.key === "Escape") { if (!this.left.hidden) { this.left.hidden = true; this.leftKind = null; this.focusT = -1; this.sel = -1; this._upload(); } }
        else if (e.key === "1" || e.key === "2" || e.key === "3" || e.key === "4") this.setLens(LENSES[+e.key - 1]);
      });
      this._bind2d(on);
      if (typeof ResizeObserver !== "undefined") { this._ro = new ResizeObserver(() => { this.resize(); if (this.s.lens === "time" || this.s.lens === "links") { this.win.clearTimeout(this._rt); this._rt = this.win.setTimeout(() => this.s.lens === "time" ? this._renderTime() : this._renderLinks(), 120); } }); this._ro.observe(this.main); }
    }
    _hoverAt(e) {
      this._hoverE = e;
      if (this._hoverT) return;
      this._hoverT = this.win.requestAnimationFrame(() => {
        this._hoverT = 0;
        const ev = this._hoverE, hit = this._pick(ev), t = this.tip;
        this.c.classList.toggle("is-hot", !!hit);
        if (!hit) { t.classList.remove("is-on"); return; }
        t.textContent = "";
        if (hit.kind === "note") {
          const n = this.m.notes[hit.i], tp = this.m.topics[n.topic];
          this._el("div", "fnr-tip-t", t, n.title);
          this._el("div", "fnr-tip-m", t, (tp ? tp.name : "") + " · " + fmtDay(n.ctime || n.mtime));
        } else {
          this._el("div", "fnr-tip-t", t, hit.t.text);
          this._el("div", "fnr-tip-m", t, (hit.t.done ? L("сделано", "done") : L("открыто", "open")) + (hit.t.due ? " · " + fmtDay(hit.t.due) : ""));
        }
        this._tipAt(ev);
      });
    }
    _tipAt(ev) {
      const r = this.main.getBoundingClientRect(), t = this.tip;
      t.style.setProperty("--x", Math.min(ev.clientX - r.left + 14, this.w - 260) + "px");
      t.style.setProperty("--y", ev.clientY - r.top + 14 + "px");
      t.classList.add("is-on");
    }

    _labels() {
      const m = this.m, o = this.geo, pool = this.labelPool;
      let used = 0;
      const put = (x, y, cls, text, sub, fn, color) => {
        let l = pool[used];
        if (!l) { l = pool[used] = this._el("button", "fnr-label", this.labels); l.type = "button"; l._t = this._el("span", "fnr-label-t", l); l._s = this._el("span", "fnr-label-s", l); l.onclick = () => l._fn && l._fn(); }
        used++;
        const k = "fnr-label " + cls;
        if (l.className !== k) l.className = k;
        if (l._t.textContent !== text) l._t.textContent = text;
        if (l._s.textContent !== (sub || "")) l._s.textContent = sub || "";
        l._fn = fn;
        l.style.setProperty("--x", x.toFixed(1) + "px"); l.style.setProperty("--y", y.toFixed(1) + "px");
        if (color) l.style.setProperty("--c", color);
        l.hidden = false;
      };
      if (m && o && this.growT == null) {
        const now = Date.now(), p = this.preset();
        // крупные ветки первыми; подпись, которая налезает на уже поставленную, пропускаем
        const boxes = [], fs = this.s.labelSize;
        m.topics.map((t, i) => i).sort((a, b) => m.topics[b].notes.length - m.topics[a].notes.length).forEach((i) => {
          const t = m.topics[i];
          if (this.focusT >= 0 && this.focusT !== i) return;
          if (this.sel >= 0) return;
          const a = o.anchors[i];
          if (!a) return;
          const q = this._proj(this._rot(a));
          if (!q || q[0] < 40 || q[0] > this.w - 40 || q[1] < 70 || q[1] > this.h - 110) return;
          const w = (t.name.length + String(t.notes.length).length) * fs * 0.6 + 44, h = fs + 16;
          const bx = [q[0] - w / 2, q[1] - h / 2, q[0] + w / 2, q[1] + h / 2];
          if (boxes.some((b) => bx[0] < b[2] + 6 && bx[2] > b[0] - 6 && bx[1] < b[3] + 4 && bx[3] > b[1] - 4)) return;
          boxes.push(bx);
          put(q[0], q[1], "is-topic", t.name, floraNum(t.notes.length), () => this.showTopic(i), p.dend || t.color);
        });
        void now;
        if (this.sel >= 0 && o.spines[this.sel]) {
          const q = this._proj(this._rot(o.spines[this.sel].head));
          if (q) put(q[0], q[1] - 20, "is-sel", m.notes[this.sel].title, "", () => this.selectNote(this.sel, true));
        }
      }
      for (let i = used; i < pool.length; i++) if (!pool[i].hidden) pool[i].hidden = true;
      this.labels.style.setProperty("--fs", this.s.labelSize + "px");
      this.guide.classList.toggle("is-under", !this.left.hidden);
    }

    /* ---------- кадр ---------- */
    _frame(now) {
      if (this.destroyed) return;
      this.raf = this.win.requestAnimationFrame(this._tick);
      const bg = this.doc.hidden || (this.doc.hasFocus && !this.doc.hasFocus());
      if (bg && this._last && now - this._last < 95) return;
      const dt = this._last ? Math.min(0.1, (now - this._last) / 1000) : 0.016;
      this._last = now;
      if (!this.m) return;
      const live = !this.reduced && this.s.anim;
      if (live) this.time += dt;
      this._fpsN++;
      if (now - this._fpsT > 1000) { this.fps = Math.round((this._fpsN * 1000) / (now - this._fpsT)); this._fpsN = 0; this._fpsT = now; }
      if (this.s.lens === "neuron" && this.gl && this.T) {
        const C = this.cam, T = this.camTo, k = 1 - Math.exp(-dt * this.ease);
        this.ease = Math.min(6, this.ease + dt * (this.ease < 6 ? 0.5 : 0));
        for (const key of ["yaw", "pitch", "dist", "x", "y", "z"]) { const d = T[key] - C[key]; if (Math.abs(d) > (key === "dist" ? 0.05 : 1e-4)) C[key] += d * k; else C[key] = T[key]; }
        const idle = !this.pointers.size && performance.now() - (this._touch || 0) > 2500 && this.focusT < 0 && this.sel < 0;
        if (this.s.rotate && !this.reduced && idle) this.spinA = (this.spinA || 0) + dt * 0.07;
        if (this.growT != null) { this.growT += dt; if (this.growT > 3.4) this.growT = null; }
        if (live && this.growT == null) {
          this._sigClock = (this._sigClock || 0) - dt;
          if (this._sigClock <= 0 && this.flights.filter((f) => !f.ghost).length < 30) { this._spawnSignal(); this._sigClock = 0.1 + Math.random() * 0.22; }
          this._ghClock = (this._ghClock || 0) - dt;
          if (this._ghClock <= 0 && this.flights.filter((f) => f.ghost).length < 18) { this._spawnGhostSignal(); this._ghClock = 0.12 + Math.random() * 0.3; }
          this._burstClock = (this._burstClock == null ? 5 : this._burstClock) - dt;
          if (this._burstClock <= 0) { this._burst(); this._burstClock = 7 + Math.random() * 6; }
        }
        this.somaGlow = Math.max(0, (this.somaGlow || 0) - dt * 1.6);
        this._drawNeuron(live ? dt : 0);
        this._labels();
      } else if (this.s.lens === "synapse") this._drawSynapse(dt, live);
    }

    _drawNeuron(dt) {
      const gl = this.gl, T = this.T, P = this.P, s = this.s, C = this.cam, o = this.geo;
      const W = T[0].w, H = T[0].h, fv = this.fov();
      const cp = Math.cos(C.pitch), eye = [C.x + C.dist * cp * Math.sin(C.yaw), C.y + C.dist * Math.sin(C.pitch), C.z + C.dist * cp * Math.cos(C.yaw)];
      const B = (this.basis = lookAt(this.V, eye, [C.x, C.y, C.z]));
      persp(this.Pm, fv, this.w / this.h, 0.5, 12000);
      mul(this.VP, this.Pm, this.V);
      const a = this.spinA || 0, ca = Math.cos(a), sa = Math.sin(a), M = this.M;
      M.fill(0); M[0] = ca; M[2] = -sa; M[5] = 1; M[8] = sa; M[10] = ca; M[15] = 1;
      const px = H / (2 * Math.tan(fv / 2));
      this.pxCss = this.h / (2 * Math.tan(fv / 2));
      const fd = C.dist, fr = Math.max(40, o.size * 0.45), grow = this.growT != null ? this._growD() : 1e9;
      const p = this.preset(), so = lin(p.soma), dc = lin(p.dend || "#7ab8ff");
      gl.bindFramebuffer(gl.FRAMEBUFFER, T[0].fb);
      gl.viewport(0, 0, W, H);
      gl.disable(gl.BLEND);
      // фон: дымка и свет вокруг тела клетки
      let u = P.bg.u;
      gl.useProgram(P.bg.p);
      gl.bindVertexArray(this.vEmpty);
      const sp = this._proj([0, 0, 0]);
      gl.uniform2f(u.u_sp, sp ? sp[0] / this.w : 0.5, sp ? 1 - sp[1] / this.h : 0.5);
      gl.uniform2f(u.u_asp, this.w / this.h, 1);
      gl.uniform1f(u.u_sr, clamp((o.rs * 9) / Math.max(1, C.dist), 0.05, 0.6));
      gl.uniform3fv(u.u_glow, so.map((x, i) => x * 0.6 + dc[i] * 0.4)); gl.uniform3fv(u.u_haze, dc); gl.uniform3fv(u.u_haze2, p.dend ? lin(p.soma) : lin("#c06cff")); gl.uniform1f(u.u_time, this.time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      // частицы ткани
      if (this.B.dust) {
        u = P.dust.u;
        gl.useProgram(P.dust.p);
        gl.uniformMatrix4fv(u.u_vp, false, this.VP); gl.uniformMatrix4fv(u.u_m, false, M);
        gl.uniform1f(u.u_px, px); gl.uniform1f(u.u_time, this.time); gl.uniform1f(u.u_fd, fd); gl.uniform1f(u.u_bok, H * 0.045);
        gl.bindVertexArray(this.B.dust.vao); gl.drawArrays(gl.POINTS, 0, this.B.dust.n);
      }
      // тело клетки — под ветками, чтобы они выходили из него
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      u = P.soma.u;
      gl.useProgram(P.soma.p);
      gl.uniformMatrix4fv(u.u_vp, false, this.VP); gl.uniform3fv(u.u_r, B.r); gl.uniform3fv(u.u_u, B.u);
      gl.uniform1f(u.u_size, o.rs * 3.0); gl.uniform1f(u.u_time, this.time); gl.uniform1f(u.u_flash, Math.min(1, (this.somaGlow || 0) * 0.45)); gl.uniform1f(u.u_grow, grow);
      gl.uniform3fv(u.u_col, so.map((x, i) => x * 0.75 + dc[i] * 0.25)); gl.uniform3fv(u.u_rim, so.map((x, i) => x * 0.55 + dc[i] * 0.45));
      gl.bindVertexArray(this.vQuad); gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.blendFunc(gl.ONE, gl.ONE);
      // дендриты, аксон, ножки шипиков, дальние клетки
      u = P.dend.u;
      gl.useProgram(P.dend.p);
      gl.uniformMatrix4fv(u.u_vp, false, this.VP); gl.uniformMatrix4fv(u.u_m, false, M);
      gl.uniform2f(u.u_res, W, H); gl.uniform1f(u.u_px, px); gl.uniform1f(u.u_wk, s.dendW); gl.uniform1f(u.u_alpha, 1);
      gl.uniform1f(u.u_fade, s.fade); gl.uniform1f(u.u_fd, fd); gl.uniform1f(u.u_fr, fr); gl.uniform1f(u.u_grow, grow);
      const amp = s.anim && !this.reduced ? 1.5 : 0;
      gl.uniform1f(u.u_time, this.time); gl.uniform1f(u.u_amp, amp); gl.uniform1f(u.u_reach, o.maxD * 0.7); gl.uniform1f(u.u_dof, 1);
      if (this.B.dend) { gl.bindVertexArray(this.B.dend.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, this.B.dend.n); }
      const pts = (buf, size, min, halo, dim, g) => {
        u = P.pt.u;
        gl.useProgram(P.pt.p);
        gl.uniformMatrix4fv(u.u_vp, false, this.VP); gl.uniformMatrix4fv(u.u_m, false, M);
        gl.uniform1f(u.u_px, px); gl.uniform1f(u.u_size, size); gl.uniform1f(u.u_time, this.time); gl.uniform1f(u.u_min, min);
        gl.uniform1f(u.u_fade, s.fade); gl.uniform1f(u.u_fd, fd); gl.uniform1f(u.u_fr, fr); gl.uniform1f(u.u_dim, dim); gl.uniform1f(u.u_halo, halo); gl.uniform1f(u.u_grow, g); gl.uniform1f(u.u_amp, amp); gl.uniform1f(u.u_reach, o.maxD * 0.7);
        gl.bindVertexArray(buf.vao); gl.drawArrays(gl.POINTS, 0, buf.n);
      };
      if (this.B.pts) pts(this.B.pts, 1.6, 1.6, 0.45, 0.16, grow);
      // сигналы
      const sig = this._sigPoints(dt);
      if (sig.length) { const b = this._vao("sig", [3, 4, 4, 1], new Float32Array(sig)); pts(b, 1, 1.3, 0.7, 1, 1e9); }
      // свечение
      gl.disable(gl.BLEND);
      gl.bindVertexArray(this.vEmpty);
      const full = (prog, src, dst, pw, ph) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, dst.w, dst.h);
        gl.useProgram(prog.p);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex); gl.uniform1i(prog.u.u_t, 0);
        if (prog.u.u_px) gl.uniform2f(prog.u.u_px, pw, ph);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      if (T.length > 1) {
        full(P.bright, T[0], T[1], 0, 0);
        for (let i = 2; i < T.length; i++) full(P.down, T[i - 1], T[i], 1 / T[i - 1].w, 1 / T[i - 1].h);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
        for (let i = T.length - 1; i > 1; i--) full(P.up, T[i], T[i - 1], 1 / T[i].w, 1 / T[i].h);
        gl.disable(gl.BLEND);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.c.width, this.c.height);
      u = P.comp.u;
      gl.useProgram(P.comp.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T[0].tex); gl.uniform1i(u.u_s, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, (T[1] || T[0]).tex); gl.uniform1i(u.u_b, 1);
      gl.uniform1f(u.u_bk, T.length > 1 ? 0.5 : 0); gl.uniform1f(u.u_time, this.time);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindVertexArray(null);
    }
    // рост при открытии: фронт идёт от тела клетки к кончикам
    _growD() { const t = clamp(this.growT / 3.2, 0, 1), e = 1 - Math.pow(1 - t, 2.2); return e * (this.geo ? this.geo.maxD : 400); }

    /* ---------- синапс: открытые дела слева, сделанные справа ---------- */
    _synLayout() {
      const m = this.m, W = this.w, H = this.h, now = Date.now();
      const gOn = this.guide && !this.guide.hidden, shift = gOn ? Math.min(170, Math.max(0, 370 - (W * 0.5 - Math.min(W * 0.3, 500)))) : 0;
      const cx = W * 0.5 + shift, cy = H * 0.46, bw = Math.min(W * (gOn ? 0.28 : 0.33), 500), bh = Math.min(H * 0.27, 250);
      const L0 = cx - bw - 10, R0 = cx + 10;
      const open = m.open.slice(0, 220), done = m.tasks.filter((t) => t.done && (!t.doneAt || now - t.doneAt < 45 * DAY)).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)).slice(0, 220);
      const place = (t, left) => {
        const r = NG.rand(t.id);
        // точка внутри «колбы»: по x от узкого края к широкому, по y в пределах огибающей
        const u = 0.12 + 0.8 * r(), env = Math.pow(Math.sin(Math.PI * u), 0.85) * 0.82;
        const x = left ? L0 + u * bw : R0 + (1 - u) * bw, y = cy + (r() * 2 - 1) * bh * env;
        return { t, x, y, ph: r() * 6.28, sp: 0.4 + r() * 0.8 };
      };
      this.syn = { cx, cy, bw, bh, L0, R0, open: open.map((t) => place(t, true)), done: done.map((t) => place(t, false)) };
    }
    _drawSynapse(dt, live) {
      const c = this.c2, g = c.getContext("2d"), m = this.m;
      if (!m) return;
      if (!this.syn || this.syn.w !== this.w || this.syn.h !== this.h || this.syn.v !== this.m) { this._synLayout(); this.syn.w = this.w; this.syn.h = this.h; this.syn.v = this.m; }
      const S = this.syn, p = this.preset(), dpr = this.dpr, t = this.time;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.globalCompositeOperation = "source-over";
      g.fillStyle = "#020306"; g.fillRect(0, 0, this.w, this.h);
      g.globalCompositeOperation = "lighter";
      const colL = p.dend || "#6f9dff", colR = "#e8ecf4", warm = p.axon;
      // волокна колб
      const bulb = (x0, flip, col) => {
        for (let k = 0; k < 34; k++) {
          const f = (k / 33) * 2 - 1, wob = Math.sin(t * 0.6 + k * 1.7) * 0.03;
          g.beginPath();
          for (let i = 0; i <= 60; i++) {
            const u = i / 60, env = Math.pow(Math.sin(Math.PI * u), 0.85) * (0.82 + wob), x = flip ? x0 + (1 - u) * S.bw : x0 + u * S.bw;
            const y = S.cy + f * S.bh * env + Math.sin(u * 9 + k + t * 0.8) * 1.5;
            if (i) g.lineTo(x, y); else g.moveTo(x, y);
          }
          g.strokeStyle = col; g.globalAlpha = Math.abs(f) > 0.92 ? 0.5 : 0.07 + 0.05 * (1 - Math.abs(f)); g.lineWidth = Math.abs(f) > 0.92 ? 1.4 : 0.8; g.stroke();
        }
        // хвост-аксон наружу
        g.globalAlpha = 0.5; g.strokeStyle = col; g.lineWidth = 1.2;
        g.beginPath(); const xe = flip ? x0 + S.bw : x0; g.moveTo(xe, S.cy); g.lineTo(flip ? xe + 80 : xe - 80, S.cy); g.stroke();
      };
      bulb(S.L0, false, colL); bulb(S.R0, true, colR);
      // вспышка в щели
      const flash = (this.synFlash || 0);
      const grd = g.createRadialGradient(S.cx, S.cy, 0, S.cx, S.cy, 60 + flash * 80);
      grd.addColorStop(0, "rgba(255,255,255," + (0.55 + flash * 0.45).toFixed(3) + ")"); grd.addColorStop(1, "rgba(255,255,255,0)");
      g.globalAlpha = 1; g.fillStyle = grd; g.beginPath(); g.arc(S.cx, S.cy, 60 + flash * 80, 0, 6.29); g.fill();
      this.synFlash = Math.max(0, flash - dt * 1.5);
      // частицы-дела
      const dot = (q, col, r) => {
        const x = q.x + Math.sin(t * q.sp + q.ph) * 3, y = q.y + Math.cos(t * q.sp * 0.8 + q.ph) * 3;
        q.sx = x; q.sy = y;
        const gr = g.createRadialGradient(x, y, 0, x, y, r * 3.2);
        gr.addColorStop(0, col); gr.addColorStop(0.25, col); gr.addColorStop(1, "rgba(0,0,0,0)");
        g.globalAlpha = q === this.synHover ? 1 : 0.85; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 3.2, 0, 6.29); g.fill();
      };
      const d0 = new Date(); d0.setHours(0, 0, 0, 0);
      const urg = (t) => (!t.due ? 0 : t.due < d0.getTime() ? 2 : t.due < d0.getTime() + 2 * DAY ? 1 : 0);
      for (const q of S.open) { const u = urg(q.t); dot(q, u === 2 ? "#ff6b6b" : u === 1 ? "#ffc34d" : warm, u ? 3.3 : 2.4); }
      for (const q of S.done) dot(q, colR, 2);
      // перелёты через синапс
      for (const f of this.crossing || []) {
        f.k = Math.min(1, f.k + dt * 0.7);
        const e = f.k < 0.5 ? 2 * f.k * f.k : 1 - Math.pow(-2 * f.k + 2, 2) / 2;
        const x = f.k < 0.5 ? f.x0 + (S.cx - f.x0) * (e * 2) : S.cx + (f.x1 - S.cx) * ((e - 0.5) * 2);
        const y = f.k < 0.5 ? f.y0 + (S.cy - f.y0) * (e * 2) : S.cy + (f.y1 - S.cy) * ((e - 0.5) * 2);
        if (!f.flashed && f.k >= 0.5) { f.flashed = true; this.synFlash = 1; }
        const gr = g.createRadialGradient(x, y, 0, x, y, 16);
        gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.3, warm); gr.addColorStop(1, "rgba(0,0,0,0)");
        g.globalAlpha = 1; g.fillStyle = gr; g.beginPath(); g.arc(x, y, 16, 0, 6.29); g.fill();
      }
      this.crossing = (this.crossing || []).filter((f) => f.k < 1);
      // подписи
      g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
      g.textAlign = "center";
      const head = (x, n, label) => {
        g.fillStyle = "#fff"; g.font = "700 40px " + this._ff(); g.fillText(floraNum(n), x, S.cy - S.bh - 44);
        g.fillStyle = "rgba(235,235,245,0.62)"; g.font = "500 14px " + this._ff(); g.fillText(label, x, S.cy - S.bh - 20);
      };
      head(S.L0 + S.bw / 2, m.open.length, L("осталось сделать", "still to do"));
      head(S.R0 + S.bw / 2, S.done.length, L("сделано за 45 дней", "done in 45 days"));
      // по три дела под каждой половиной
      const list = (x, items, col) => {
        g.font = "500 13px " + this._ff();
        items.slice(0, 3).forEach((t, i) => {
          const s = t.text.length > 42 ? t.text.slice(0, 41) + "…" : t.text;
          g.fillStyle = col; g.globalAlpha = 1 - i * 0.22; g.fillText(s, x, S.cy + S.bh + 34 + i * 20);
        });
        g.globalAlpha = 1;
      };
      const openSorted = m.open.slice().sort((a, b) => (a.due || 9e15) - (b.due || 9e15));
      list(S.L0 + S.bw / 2, openSorted, "rgba(255,226,190,0.9)");
      list(S.R0 + S.bw / 2, S.done.map((q) => q.t), "rgba(235,235,245,0.7)");
      if (this.synLast) {
        g.fillStyle = "rgba(235,235,245,0.5)"; g.font = "500 11px " + this._ff();
        g.fillText(L("только что сделано", "just done"), S.cx, S.cy + S.bh + 112);
        g.fillStyle = "#fff"; g.font = "600 13px " + this._ff();
        g.fillText(this.synLast.length > 70 ? this.synLast.slice(0, 69) + "…" : this.synLast, S.cx, S.cy + S.bh + 131);
      }
      if (!m.tasks.length) { g.fillStyle = "rgba(235,235,245,0.6)"; g.font = "500 13px " + this._ff(); g.fillText(L("Дел пока нет. Напишите в заметке строку вида  - [ ] купить билеты", "No tasks yet. Write a line like  - [ ] buy tickets  in a note"), S.cx, S.cy - S.bh - 30); }
      void live;
    }
    _bind2d(on) {
      const c = this.c2;
      const near = (e) => {
        const S = this.syn;
        if (!S) return null;
        const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
        let best = null, bd = 12;
        for (const q of S.open.concat(S.done)) { const d = Math.hypot((q.sx || q.x) - x, (q.sy || q.y) - y); if (d < bd) { bd = d; best = q; } }
        return best;
      };
      on(c, "pointermove", (e) => {
        const q = near(e);
        this.synHover = q;
        c.classList.toggle("is-hot", !!q);
        if (!q) { this.tip.classList.remove("is-on"); return; }
        this.tip.textContent = "";
        this._el("div", "fnr-tip-t", this.tip, q.t.text);
        const tp = this.m.topics[q.t.topic];
        this._el("div", "fnr-tip-m", this.tip, (q.t.done ? L("сделано", "done") : L("открыто", "open")) + (tp ? " · " + tp.name : "") + (q.t.due ? " · " + fmtDay(q.t.due) : ""));
        this._tipAt(e);
      });
      on(c, "pointerleave", () => { this.synHover = null; this.tip.classList.remove("is-on"); });
      on(c, "click", (e) => { const q = near(e); if (q) this._taskCard(q.t); });
    }
    // дело только что сделано: частица летит через щель
    crossOver(task) {
      this.synLast = task.text;
      const S = this.syn;
      if (!S) return;
      const q = S.open.find((x) => x.t.id === task.id);
      const r = NG.rand(task.id + "#done"), u = 0.15 + 0.7 * r(), env = Math.pow(Math.sin(Math.PI * u), 0.85) * 0.8;
      const x1 = S.R0 + (1 - u) * S.bw, y1 = S.cy + (r() * 2 - 1) * S.bh * env;
      (this.crossing = this.crossing || []).push({ x0: q ? q.sx || q.x : S.L0 + S.bw * 0.5, y0: q ? q.sy || q.y : S.cy, x1, y1, k: 0 });
    }

    _ff() { if (!this._ffv) this._ffv = getComputedStyle(this.host).fontFamily || "sans-serif"; return this._ffv; }
    _col(hex, a) { const c = NG.hexRgb(hex); return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }

    /* ---------- время: календарь, часы суток, живые и затихшие ветки ---------- */
    _renderTime() {
      const el = this.timeEl, m = this.m;
      el.textContent = "";
      if (!m) return;
      const p = this.preset(), base = p.dend || "#8cc2ff", now = Date.now();
      const notes = m.notes.filter((n) => n.ctime || n.mtime), when = (n) => n.ctime || n.mtime;
      const card = (cls, title, sub, parent) => { const c = this._el("div", "fnr-tcard " + cls, parent || el); const h = this._el("div", "fnr-th", c); this._el("div", "fnr-th-t", h, title); if (sub) this._el("div", "fnr-th-s", h, sub); return c; };
      // календарь
      const today = new Date(now); today.setHours(0, 0, 0, 0);
      const wd = (today.getDay() + 6) % 7, weeks = clamp(Math.floor((this.w - 110) / 30), 8, 26);
      const start = today.getTime() - (wd + (weeks - 1) * 7) * DAY;
      const byDay = new Map();
      for (const n of notes) { if (when(n) < start) continue; const k = dayKey(when(n)); byDay.set(k, (byDay.get(k) || []).concat([n])); }
      let mx = 1, best = null, tot = 0;
      for (const [k, v] of byDay) { tot += v.length; if (v.length > mx) { mx = v.length; best = v[0]; } }
      const cal = card("is-cal", L("Сколько заметок вы писали по дням", "Notes you wrote each day"),
        L("За " + weeks + " недель — ", "Last " + weeks + " weeks: ") + notesN(tot) + (best ? L(". Самый активный день — ", ". Busiest day: ") + fmtDay(when(best)) + " (" + mx + ")" : ""));
      const grid = this._el("div", "fnr-cal", cal);
      grid.style.setProperty("--weeks", String(weeks));
      const days = [L("Пн", "Mon"), L("Вт", "Tue"), L("Ср", "Wed"), L("Чт", "Thu"), L("Пт", "Fri"), L("Сб", "Sat"), L("Вс", "Sun")];
      this._el("span", "fnr-cal-corner", grid);
      let lastM = -1;
      for (let w = 0; w < weeks; w++) {
        const d = new Date(start + w * 7 * DAY), mo = d.getMonth();
        this._el("span", "fnr-cal-mon", grid, mo !== lastM ? d.toLocaleDateString(FLORA_LANG === "ru" ? "ru-RU" : "en-US", { month: "short" }) : "");
        lastM = mo;
      }
      for (let r = 0; r < 7; r++) {
        this._el("span", "fnr-cal-day", grid, r % 2 === 0 ? days[r] : "");
        for (let w = 0; w < weeks; w++) {
          const t = start + (w * 7 + r) * DAY, list = byDay.get(dayKey(t)) || [];
          const b = this._el("button", "fnr-cal-cell" + (t > now ? " is-future" : ""), grid);
          b.type = "button";
          b.style.setProperty("--bg", list.length ? this._col(base, (0.18 + 0.82 * Math.sqrt(list.length / mx)).toFixed(3)) : "rgba(255,255,255,0.04)");
          b.title = new Date(t).toLocaleDateString() + " — " + notesN(list.length);
          if (list.length) b.onclick = () => this._dayList(t, list);
          if (dayKey(t) === dayKey(now)) b.classList.add("is-today");
        }
      }
      const lg = this._el("div", "fnr-scale", cal);
      this._el("span", "", lg, L("меньше", "less"));
      for (const a of [0.04, 0.3, 0.55, 0.8, 1]) this._el("i", "", lg).style.setProperty("--bg", a < 0.1 ? "rgba(255,255,255,0.05)" : this._col(base, a));
      this._el("span", "", lg, L("больше", "more"));
      const row = this._el("div", "fnr-trow", el);
      // часы суток
      const H = new Array(24).fill(0);
      for (const n of notes) { const d = new Date(n.mtime && new Date(n.mtime).getHours() + new Date(n.mtime).getMinutes() ? n.mtime : when(n)); if (d.getHours() + d.getMinutes() + d.getSeconds() === 0) continue; H[d.getHours()]++; }
      const hm = Math.max(1, ...H);
      const parts = [[L("ночью", "at night"), 0, 6, L("ночь", "night")], [L("утром", "in the morning"), 6, 12, L("утро", "morning")], [L("днём", "in the afternoon"), 12, 18, L("день", "afternoon")], [L("вечером", "in the evening"), 18, 24, L("вечер", "evening")]];
      const sums = parts.map(([, a, b]) => H.slice(a, b).reduce((x, y) => x + y, 0)), top = sums.indexOf(Math.max(...sums));
      const peak = H.indexOf(hm);
      const hc = card("is-hours", L("В какое время вы пишете", "What time you write"), H.some((x) => x) ? L("Чаще всего — ", "Mostly ") + parts[top][0] + L(", пик около ", ", peaking around ") + String(peak).padStart(2, "0") + ":00" : "", row);
      const bars = this._el("div", "fnr-hbars", hc);
      for (let h = 0; h < 24; h++) {
        const b = this._el("div", "fnr-hbar" + (h === peak ? " is-peak" : ""), bars);
        b.style.setProperty("--h", Math.max(3, (H[h] / hm) * 100) + "%");
        b.style.setProperty("--bg", base);
        b.title = String(h).padStart(2, "0") + ":00 — " + notesN(H[h]);
      }
      const ax = this._el("div", "fnr-haxis", hc);
      for (const [, a, , short] of parts) { const s0 = this._el("span", "", ax); this._el("b", "", s0, String(a).padStart(2, "0") + ":00"); this._el("em", "", s0, short); }
      // ветки: где жизнь, а где тишина
      const bc = card("is-branches", L("Какие папки живые, а какие затихли", "Which folders are alive and which went quiet"), L("Столбики — заметки по неделям за последние 3 месяца", "Bars: notes per week over the last 3 months"), row);
      const W12 = 13, wk0 = today.getTime() + DAY - W12 * 7 * DAY;
      const rows = m.topics.map((t, i) => {
        const wk = new Array(W12).fill(0); let last = 0;
        for (const ni of t.notes) { const tt = when(m.notes[ni]) || 0; last = Math.max(last, tt); const k = Math.floor((tt - wk0) / (7 * DAY)); if (k >= 0 && k < W12) wk[k]++; }
        return { t, i, wk, last };
      }).sort((a, b) => b.last - a.last);
      const wmx = Math.max(1, ...rows.flatMap((r) => r.wk));
      for (const r of rows) {
        const b = this._el("button", "fnr-brow", bc);
        b.type = "button";
        const ago = now - r.last, alive = ago < 7 * DAY;
        const dot = this._el("i", "fnr-brow-dot", b); dot.style.setProperty("--c", p.dend || r.t.color);
        this._el("span", "fnr-brow-n", b, r.t.name);
        const sp = this._el("span", "fnr-brow-sp", b);
        for (const v of r.wk) { const e = this._el("i", "", sp); e.style.setProperty("--h", Math.max(8, (v / wmx) * 100) + "%"); e.style.setProperty("--c", v ? (p.dend || r.t.color) : "rgba(255,255,255,0.12)"); }
        this._el("span", "fnr-brow-a", b, !r.last ? "—" : ago < DAY ? L("сегодня", "today") : FSpace.ago(r.last));
        this._el("span", "fnr-brow-s " + (alive ? "is-live" : "is-quiet"), b, alive ? L("живая", "active") : L("затихла", "quiet"));
        b.onclick = () => { this.setLens("neuron"); this.showTopic(r.i); };
      }
    }
    _dayList(t, list) {
      const c = this._leftOpen("day");
      this._el("div", "fnr-card-kicker", c, notesN(list.length));
      this._el("div", "fnr-card-title", c, new Date(t).toLocaleDateString(FLORA_LANG === "ru" ? "ru-RU" : "en-US", { weekday: "long", day: "numeric", month: "long" }));
      const box = this._el("div", "fnr-list", c);
      for (const n of list) {
        const b = this._el("button", "fnr-row", box);
        b.type = "button";
        this._el("span", "fnr-row-d", b, fmtTime(n.ctime || n.mtime));
        this._el("span", "fnr-row-t", b, n.title);
        b.onclick = (ev) => this.opts.onOpen && this.opts.onOpen(n, ev);
      }
    }

    /* ---------- связи: хорды между темами и матрица ---------- */
    _cross() {
      const m = this.m, T = m.topics.length, X = Array.from({ length: T }, () => new Array(T).fill(0));
      for (const [a, b] of m.edges) { const ta = m.notes[a].topic, tb = m.notes[b].topic; if (ta !== tb) { X[ta][tb]++; X[tb][ta]++; } else X[ta][ta]++; }
      return X;
    }
    _renderLinks() {
      const el = this.linksEl, m = this.m;
      el.textContent = "";
      if (!m) return;
      this.cross = this._cross();
      const X = this.cross, pairs = [];
      for (let i = 0; i < X.length; i++) for (let j = i + 1; j < X.length; j++) if (X[i][j]) pairs.push([i, j, X[i][j]]);
      pairs.sort((a, b) => b[2] - a[2]);
      const linksN = (n) => floraNum(n) + " " + plural(n, ["ссылка", "ссылки", "ссылок"], ["link", "links"]);
      const card = this._el("div", "fnr-tcard is-chord", el);
      const ch = this._el("div", "fnr-th", card);
      this._el("div", "fnr-th-t", ch, L("Ссылки между папками", "Links between folders"));
      this._el("div", "fnr-th-s", ch, pairs.length ? L("Сильнее всего связаны ", "Most connected: ") + m.topics[pairs[0][0]].name + L(" и ", " and ") + m.topics[pairs[0][1]].name + " — " + linksN(pairs[0][2]) : L("Пока заметки из разных папок не ссылаются друг на друга", "No links between folders yet"));
      const cv = (this.chordCv = this._el("canvas", "fnr-chord", card));
      cv.onmousemove = (e) => { const i = this._chordHit(e); if (i !== this.chordHi) { this.chordHi = i; this._drawChord(); this._pairHi(); } cv.classList.toggle("is-hot", i >= 0); };
      cv.onmouseleave = () => { this.chordHi = -1; this._drawChord(); this._pairHi(); };
      cv.onclick = (e) => { const i = this._chordHit(e); if (i >= 0) { this.setLens("neuron"); this.showTopic(i); } };
      const side = this._el("div", "fnr-tcard is-pairs", el);
      const sh = this._el("div", "fnr-th", side);
      this._el("div", "fnr-th-t", sh, L("Какие пары связаны сильнее", "Strongest pairs"));
      this._el("div", "fnr-th-s", sh, L("Сколько ссылок идёт из заметок одной папки в другую", "How many links go from one folder's notes to another's"));
      if (!pairs.length) this._el("div", "fnr-empty", side, L("Связи появятся, когда заметки из разных папок начнут ссылаться друг на друга.", "Links appear once notes in different folders link to each other."));
      const mx = pairs.length ? pairs[0][2] : 1, p = this.preset();
      this.pairRows = [];
      for (const [i, j, v] of pairs.slice(0, 12)) {
        const r = this._el("div", "fnr-pair", side);
        const t = this._el("div", "fnr-pair-t", r);
        const a = this._el("span", "fnr-pair-n", t); this._el("i", "", a).style.setProperty("--c", p.dend || m.topics[i].color); a.appendChild(this.doc.createTextNode(m.topics[i].name));
        this._el("span", "fnr-pair-x", t, "⟷");
        const b = this._el("span", "fnr-pair-n", t); this._el("i", "", b).style.setProperty("--c", p.dend || m.topics[j].color); b.appendChild(this.doc.createTextNode(m.topics[j].name));
        this._el("span", "fnr-pair-v", t, linksN(v));
        this._el("div", "fnr-pair-fill", this._el("div", "fnr-pair-track", r)).style.setProperty("--w", (v / mx) * 100 + "%");
        this.pairRows.push([r, i, j]);
      }
      this.chordHi = -1;
      this.win.requestAnimationFrame(() => this._drawChord());
    }
    _pairHi() { for (const [r, i, j] of this.pairRows || []) r.classList.toggle("is-dim", this.chordHi >= 0 && this.chordHi !== i && this.chordHi !== j); }
    _chordGeo() {
      const m = this.m, X = this.cross, T = m.topics.length;
      const tot = X.map((row, i) => row.reduce((a, b, j) => a + (i === j ? 0 : b), 0) + m.topics[i].notes.length * 0.15 + 1);
      const sum = tot.reduce((a, b) => a + b, 0), gapA = 0.035, avail = Math.PI * 2 - gapA * T;
      const arcs = [];
      let a = -Math.PI / 2;
      for (let i = 0; i < T; i++) { const w = (tot[i] / sum) * avail; arcs.push([a, a + w]); a += w + gapA; }
      return arcs;
    }
    _chordHit(e) {
      const cv = this.chordCv, r = cv.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      const R = Math.max(40, Math.min(r.width / 2 - 110, r.height / 2 - 46)), d = Math.hypot(x, y);
      if (d < R * 0.9 || d > R * 1.25) return -1;
      let an = Math.atan2(y, x);
      const arcs = this._chordGeo();
      for (let i = 0; i < arcs.length; i++) { for (const k of [0, 1, -1]) { const t = an + k * Math.PI * 2; if (t >= arcs[i][0] && t <= arcs[i][1]) return i; } }
      return -1;
    }
    _drawChord() {
      const cv = this.chordCv, m = this.m;
      if (!cv || !cv.isConnected || !m) return;
      const r = cv.getBoundingClientRect(), dpr = this.dpr || 1, W = Math.max(10, r.width), H = Math.max(10, r.height);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const g = cv.getContext("2d");
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      const cx = W / 2, cy = H / 2, R = Math.max(40, Math.min(W / 2 - 110, H / 2 - 46)), X = this.cross, arcs = this._chordGeo(), T = arcs.length, hi = this.chordHi;
      const used = arcs.map((a) => a[0]);
      const per = arcs.map((a, i) => { const tot = X[i].reduce((s, v, j) => s + (i === j ? 0 : v), 0) || 1; return (a[1] - a[0]) / tot; });
      g.globalCompositeOperation = "lighter";
      for (let i = 0; i < T; i++) for (let j = i + 1; j < T; j++) {
        const v = X[i][j];
        if (!v) continue;
        const a0 = used[i], a1 = a0 + v * per[i]; used[i] = a1;
        const b0 = used[j], b1 = b0 + v * per[j]; used[j] = b1;
        const on = hi < 0 || hi === i || hi === j;
        const col = this.preset().dend || m.topics[hi === j ? j : i].color;
        g.fillStyle = this._col(col, hi < 0 ? 0.26 : on ? 0.5 : 0.04);
        g.beginPath();
        g.arc(cx, cy, R, a0, a1);
        g.quadraticCurveTo(cx, cy, cx + Math.cos(b0) * R, cy + Math.sin(b0) * R);
        g.arc(cx, cy, R, b0, b1);
        g.quadraticCurveTo(cx, cy, cx + Math.cos(a0) * R, cy + Math.sin(a0) * R);
        g.fill();
      }
      g.globalCompositeOperation = "source-over";
      g.textAlign = "center";
      if (hi >= 0) {
        const tot = X[hi].reduce((s0, v, j) => s0 + (j === hi ? 0 : v), 0);
        g.fillStyle = "#fff"; g.font = "700 22px " + this._ff(); g.fillText(m.topics[hi].name, cx, cy - 4);
        g.fillStyle = "rgba(235,235,245,0.7)"; g.font = "500 13px " + this._ff(); g.fillText(floraNum(tot) + " " + plural(tot, ["ссылка", "ссылки", "ссылок"], ["link", "links"]) + L(" в другие папки", " to other folders"), cx, cy + 18);
      }
      g.font = "500 12px " + this._ff();
      for (let i = 0; i < T; i++) {
        const [a0, a1] = arcs[i], tp = m.topics[i];
        g.strokeStyle = tp.color; g.lineWidth = hi === i ? 6 : 4; g.globalAlpha = hi < 0 || hi === i ? 1 : 0.4;
        g.beginPath(); g.arc(cx, cy, R * 1.05, a0, a1); g.stroke();
        const am = (a0 + a1) / 2, lx = cx + Math.cos(am) * R * 1.13, ly = cy + Math.sin(am) * R * 1.13;
        if (a1 - a0 > 0.07 || hi === i) { g.fillStyle = "rgba(235,235,245,0.85)"; g.textAlign = Math.cos(am) > 0.15 ? "left" : Math.cos(am) < -0.15 ? "right" : "center"; g.fillText(tp.name + " " + tp.notes.length, lx, ly + 4); }
      }
      g.globalAlpha = 1;
    }

    /* ---------- панель справа: «Сегодня» и «Вид» ---------- */
    _buildSide() {
      const s = this.side;
      s.textContent = "";
      const tabs = this._el("div", "fnr-tabs", s);
      this.sideTab = this.sideTab || "today";
      const mk = (id, label) => { const b = this._el("button", "fnr-tab", tabs, label); b.type = "button"; b.onclick = () => { this.sideTab = id; this._renderSide(); }; return [id, b]; };
      this.tabBtns = [mk("today", L("Сегодня", "Today")), mk("look", L("Вид", "Look"))];
      this.sideBody = this._el("div", "fnr-side-body", s);
    }
    _renderSide() {
      for (const [id, b] of this.tabBtns) b.classList.toggle("is-on", id === this.sideTab);
      const box = this.sideBody;
      box.textContent = "";
      if (this.sideTab === "look") { this._renderLook(box); return; }
      const m = this.m;
      if (!m) return;
      const now = Date.now();
      const fan = this._el("canvas", "fnr-fan", box);
      const dated = m.open.filter((t) => t.due), weekDone = m.tasks.filter((t) => t.done && t.doneAt && now - t.doneAt < 7 * DAY).length + (this.sessionDone || []).filter((t) => t.done && !t.doneAt).length;
      this._el("div", "fnr-fan-t", box, m.open.length ? L(tasksN(m.open.length) + " открыто, " + floraNum(dated.length) + " с датой. Сделаем?", floraNum(m.open.length) + " things you meant to do, " + floraNum(dated.length) + " with a date. Done?") : L("Открытых дел нет.", "Nothing open."));
      this._el("div", "fnr-fan-s", box, L("за неделю сделано: ", "done this week: ") + floraNum(weekDone));
      this.win.requestAnimationFrame(() => this._drawFan(fan));
      const sess = (this.sessionDone || []).filter((t) => t.done);
      if (sess.length) {
        this._el("div", "fnr-sh", box, L("Только что сделано", "Just done"));
        for (const t of sess.slice(-4).reverse()) this._taskRow(box, t, false);
      }
      const soon = dated.slice().sort((a, b) => a.due - b.due).slice(0, 12);
      if (soon.length) {
        this._el("div", "fnr-sh", box, L("Скоро срок", "Coming up"));
        for (const t of soon) this._taskRow(box, t, false);
      }
      const rest = m.open.filter((t) => !t.due).sort((a, b) => (m.notes[b.note] ? m.notes[b.note].mtime || 0 : 0) - (m.notes[a.note] ? m.notes[a.note].mtime || 0 : 0));
      if (rest.length) {
        this._el("div", "fnr-sh", box, L("Без срока", "No date"));
        const lim = this.showAll ? 80 : 10;
        for (const t of rest.slice(0, lim)) this._taskRow(box, t, false);
        if (rest.length > lim) { const b = this._el("button", "fnr-more-btn", box, L("ещё ", "more: ") + floraNum(rest.length - lim)); b.type = "button"; b.onclick = () => { this.showAll = true; this._renderSide(); }; }
      }
      if (!m.tasks.length) this._el("div", "fnr-empty", box, L("Дела берутся из заметок: строки вида «- [ ] позвонить врачу». Дату можно добавить так: 📅 2026-11-20.", "Tasks come from your notes: lines like “- [ ] call the doctor”. Add a date like 📅 2026-11-20."));
    }
    _drawFan(cv) {
      const m = this.m, r = cv.getBoundingClientRect(), dpr = this.dpr || 1, W = Math.max(10, r.width), H = Math.max(10, r.height);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const g = cv.getContext("2d");
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const ox = W / 2, oy = H - 8, R = Math.min(W * 0.46, H - 16), now = Date.now();
      const open = m.open.slice(0, 140), done = m.tasks.filter((t) => t.done && t.doneAt && now - t.doneAt < 7 * DAY).slice(0, 40).concat((this.sessionDone || []).filter((t) => t.done));
      const all = open.map((t) => [t, false]).concat(done.map((t) => [t, true]));
      g.globalCompositeOperation = "lighter";
      all.forEach(([t, isDone], i) => {
        const a = Math.PI + (Math.PI * (i + 0.5)) / Math.max(1, all.length), rr = NG.rand(t.id)();
        const len = R * (isDone ? 0.55 : 0.7 + 0.3 * rr);
        const tp = m.topics[t.topic], col = isDone ? "#ffffff" : this.preset().dend || (tp ? tp.color : "#8cc2ff");
        const x = ox + Math.cos(a) * len, y = oy + Math.sin(a) * len;
        const gr = g.createLinearGradient(ox, oy, x, y);
        gr.addColorStop(0, this._col(col, 0.05)); gr.addColorStop(1, this._col(col, isDone ? 0.5 : 0.75));
        g.strokeStyle = gr; g.lineWidth = 1; g.beginPath(); g.moveTo(ox, oy); g.lineTo(x, y); g.stroke();
        g.fillStyle = this._col(col, 0.95); g.beginPath(); g.arc(x, y, t.due && !isDone ? 2.4 : 1.6, 0, 6.29); g.fill();
      });
      const gr = g.createRadialGradient(ox, oy, 0, ox, oy, 14);
      gr.addColorStop(0, "rgba(255,255,255,0.95)"); gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(ox, oy, 14, 0, 6.29); g.fill();
    }
    _dueText(t) {
      if (!t.due) return "";
      const d0 = new Date(); d0.setHours(0, 0, 0, 0);
      const days = Math.round((t.due - d0.getTime()) / DAY);
      if (days < 0) return L("просрочено · ", "overdue · ") + fmtDay(t.due);
      if (days === 0) return L("сегодня", "today");
      if (days === 1) return L("завтра", "tomorrow");
      return fmtDay(t.due);
    }
    _taskRow(parent, t, compact) {
      const m = this.m, row = this._el("div", "fnr-task" + (t.done ? " is-done" : ""), parent);
      const ck = this._el("button", "fnr-check", row);
      ck.type = "button";
      ck.setAttribute("aria-label", t.done ? L("Вернуть в открытые", "Mark as not done") : L("Отметить сделанным", "Mark as done"));
      ck.title = ck.getAttribute("aria-label");
      this._ico(ck, "check");
      ck.onclick = () => this.toggleTask(t, !t.done);
      const body = this._el("div", "fnr-task-body", row);
      const tx = this._el("button", "fnr-task-text", body, t.text);
      tx.type = "button";
      tx.title = L("Открыть заметку на этой строке", "Open the note at this line");
      tx.onclick = () => this.opts.onOpenTask && this.opts.onOpenTask(t);
      const due = this._dueText(t), tp = m.topics[t.topic], note = m.notes[t.note];
      const meta = this._el("div", "fnr-task-meta", body);
      if (due) this._el("span", "fnr-task-when" + (due.indexOf(L("просрочено", "overdue")) === 0 ? " is-late" : due === L("сегодня", "today") || due === L("завтра", "tomorrow") ? " is-soon" : ""), meta, due);
      if (note && !compact) this._el("span", "fnr-task-note", meta, note.title);
      else if (tp && !compact) this._el("span", "fnr-task-note", meta, tp.name);
    }
    _taskCard(t) {
      const m = this.m, c = this._leftOpen("task");
      const tp = m.topics[t.topic], note = m.notes[t.note];
      this._el("div", "fnr-card-kicker", c, (t.done ? L("сделано", "done") : L("открытое дело", "open task")) + (tp ? " · " + tp.name : ""));
      this._el("div", "fnr-card-title", c, t.text);
      if (note) this._el("div", "fnr-card-path", c, note.title);
      if (t.due) this._el("div", "fnr-card-meta", c, this._dueText(t));
      const act = this._el("div", "fnr-actions", c);
      const b = this._el("button", "fnr-btn is-main", act, t.done ? L("Отменить", "Undo") : L("Готово", "Done"));
      b.type = "button";
      b.onclick = async () => { await this.toggleTask(t, !t.done); this._taskCard(t); };
      const o = this._el("button", "fnr-btn", act, L("Открыть заметку", "Open note"));
      o.type = "button";
      o.onclick = () => this.opts.onOpenTask && this.opts.onOpenTask(t);
    }
    async toggleTask(t, done) {
      if (!this.opts.onDone || t._busy) return;
      t._busy = true;
      let ok = false;
      try { ok = await this.opts.onDone(t, done); } catch (e) { console.error("Neuron:", e); }
      t._busy = false;
      if (!ok) return;
      t.done = done;
      t.doneAt = done ? Date.now() : 0;
      // дело живёт и в модели, и в списке сделанного за сеанс
      if (this.m) {
        const mt = this.m.tasks.find((x) => x.id === t.id);
        if (mt && mt !== t) { mt.done = done; mt.doneAt = t.doneAt; }
        this.m.open = this.m.tasks.filter((x) => !x.done);
      }
      this.sessionDone = (this.sessionDone || []).filter((x) => x.id !== t.id);
      if (done) { this.sessionDone.push(t); this.crossOver(t); }
      this.syn = null;
      if (done && this.s.lens === "synapse") this._synPending = t;
      this._counts();
      this._renderSide();
      this._upload();
    }
    _renderLook(box) {
      const s = this.s;
      const sec = (t) => this._el("div", "fnr-sh", box, t);
      const seg = (key, items, after) => {
        const r = this._el("div", "fnr-seg", box);
        const bs = items.map(([v, label]) => { const b = this._el("button", "fnr-seg-btn", r, label); b.type = "button"; b.onclick = () => { s[key] = v; sync(); this._save(); after(); }; return [v, b]; });
        const sync = () => bs.forEach(([v, b]) => b.classList.toggle("is-on", s[key] === v));
        sync();
      };
      const slider = (label, key, min, max, step, fmt, after) => {
        const r = this._el("label", "fnr-srow", box);
        this._el("span", "fnr-srow-n", r, label);
        const inp = this._el("input", "fnr-range", r);
        inp.type = "range"; inp.min = min; inp.max = max; inp.step = step; inp.value = s[key];
        const v = this._el("span", "fnr-srow-v", r, fmt(s[key]));
        inp.oninput = () => { s[key] = Number(inp.value); v.textContent = fmt(s[key]); this.dirty = true; if (after) after(false); };
        inp.onchange = () => { this._save(); if (after) after(true); };
      };
      const toggle = (label, key, after) => {
        const r = this._el("div", "fnr-srow", box);
        this._el("span", "fnr-srow-n", r, label);
        const b = this._el("button", "fnr-tg", r);
        b.type = "button";
        const sync = () => { b.textContent = s[key] ? L("Вкл", "On") : L("Выкл", "Off"); b.classList.toggle("is-on", !!s[key]); };
        b.onclick = () => { s[key] = !s[key]; sync(); this._save(); if (after) after(); };
        sync();
      };
      const rebuild = () => { if (this.g) this.setData(this.g); };
      sec(L("ветки", "branches"));
      seg("branch", [["folder", L("Папки", "Folders")], ["tag", L("Теги", "Tags")]], rebuild);
      sec(L("цвет", "colour"));
      const pr = this._el("div", "fnr-presets", box);
      for (const P of PRESETS) {
        const b = this._el("button", "fnr-preset" + (s.preset === P.id ? " is-on" : ""), pr);
        b.type = "button";
        const sw = this._el("span", "fnr-preset-sw", b);
        sw.style.setProperty("--a", P.dend || "#7ab8ff"); sw.style.setProperty("--b", P.dend ? P.axon : "#ff7ab8");
        this._el("span", "", b, P.name());
        b.onclick = () => { s.preset = P.id; this._save(); this._upload(); this._renderSide(); if (s.lens === "time") this._renderTime(); if (s.lens === "links") this._renderLinks(); };
      }
      sec(L("форма", "geometry"));
      const f2 = (v) => Number(v).toFixed(2);
      slider(L("Толщина дендритов", "Dendrite width"), "dendW", 0.3, 2.5, 0.05, f2);
      slider(L("Размер шипиков", "Spine size"), "spine", 0.4, 2.5, 0.05, f2, (done) => { if (done) this._upload(); });
      slider(L("Яркость аксона", "Axon opacity"), "axon", 0, 1.5, 0.05, f2, (done) => { if (done) this._upload(); });
      sec(L("камера", "camera"));
      slider(L("Перспектива", "Perspective"), "persp", 0, 1, 0.05, f2);
      slider(L("Туман глубины", "Depth fade"), "fade", 0, 1, 0.05, f2);
      toggle(L("Автоповорот", "Auto rotate"), "rotate");
      toggle(L("Сигналы по веткам", "Signals"), "anim");
      sec(L("подписи и время", "labels and time"));
      slider(L("Размер подписей", "Label size"), "labelSize", 9, 16, 1, (v) => String(v));
      slider(L("Новые — за последние часы", "New = last hours"), "fresh", 1, 168, 1, (v) => String(v), (done) => { if (done) this._upload(); });
      slider(L("Мин. заметок в ветке", "Min notes per branch"), "minNotes", 1, 20, 1, (v) => String(v), (done) => { if (done) rebuild(); });
      const reset = this._el("button", "fnr-reset", box, L("Вернуть как было", "Reset to default"));
      reset.type = "button";
      reset.onclick = () => { const keep = { lens: s.lens, panel: s.panel }; Object.assign(s, DEFAULTS, keep); this._save(); rebuild(); this._renderSide(); };
    }

    destroy() {
      this.destroyed = true;
      this.win.cancelAnimationFrame(this.raf);
      if (this._hoverT) this.win.cancelAnimationFrame(this._hoverT);
      if (this._ro) this._ro.disconnect();
      for (const off of this._off || []) off();
      if (this.gl) { this._freeTargets(); const ext = this.gl.getExtension("WEBGL_lose_context"); if (ext) ext.loseContext(); }
      this.host.textContent = "";
      this.host.classList.remove("fnr");
    }
  }

  // строка дела: текст без служебных значков, срок и дата выполнения
  const DUE_RE = /(?:📅|🗓️?|⏳)\s*(\d{4}-\d{2}-\d{2})|\[(?:due|scheduled)::\s*(\d{4}-\d{2}-\d{2})\]|(?:^|\s)due:\s*(\d{4}-\d{2}-\d{2})/u;
  const DONE_RE = /✅\s*(\d{4}-\d{2}-\d{2})|\[completion::\s*(\d{4}-\d{2}-\d{2})\]/u;
  function parseTask(line) {
    const mm = /^\s*(?:[-*+]|\d+[.)])\s+\[(.)\]\s*(.*)$/.exec(line);
    if (!mm) return null;
    const raw = mm[2];
    const dm = DUE_RE.exec(raw), cm = DONE_RE.exec(raw);
    const d = dm ? dm[1] || dm[2] || dm[3] : null, c = cm ? cm[1] || cm[2] : null;
    const toT = (s) => { const p = s.split("-").map(Number); return new Date(p[0], p[1] - 1, p[2]).getTime(); };
    const text = raw.replace(/(?:📅|🗓️?|⏳|✅|🛫|➕|🔁)\s*\d{4}-\d{2}-\d{2}/gu, "").replace(/\[(?:due|scheduled|completion|created)::[^\]]*\]/g, "").replace(/(?:^|\s)due:\s*\d{4}-\d{2}-\d{2}/, "").replace(/[⏫🔼🔽⏬🔺]/gu, "").replace(/\s+/g, " ").trim();
    return { mark: mm[1], done: /[xX-]/.test(mm[1]), text: text || raw.trim(), due: d ? toT(d) : 0, doneAt: c ? toT(c) : 0 };
  }

  return { Scene, DEFAULTS, parseTask };
})();

/* ------------------------------------------------------------------ */
/* Вкладка Obsidian                                                    */
/* ------------------------------------------------------------------ */
const NEURON_VIEW = "flora-neuron";

class NeuronView extends obsidian.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.scene = null;
  }
  getViewType() { return NEURON_VIEW; }
  getDisplayText() { return L("Нейрон", "Neuron"); }
  getIcon() { return "brain-circuit"; }

  async onOpen() {
    const el = this.contentEl;
    el.empty();
    el.addClass("ng-view"); el.addClass("fnr-view");
    const wrap = el.createDiv({ cls: "ng-wrap" });
    const stage = wrap.createDiv({ cls: "fnr-stage" });
    const loader = floraLoader(wrap);
    loader.set(L("Выращиваю нейрон", "Growing the neuron"));
    this._loader = loader;
    const shownAt = performance.now();
    this.scene = new FNeuron.Scene(stage, {
      settings: this.plugin.settings.neuron,
      icon: (e, name) => { if (typeof obsidian.setIcon === "function") obsidian.setIcon(e, name); },
      vaultName: typeof this.app.vault.getName === "function" ? this.app.vault.getName() : "",
      onSave: (s) => {
        this.plugin.settings.neuron = Object.assign({}, s);
        window.clearTimeout(this._saveT);
        this._saveT = window.setTimeout(() => this.plugin.saveSettings(), 400);
      },
      onOpen: (n, ev) => this.openNote(n, ev),
      onOpenTask: (t) => this.openTask(t),
      onDone: (t, done) => this.setTaskDone(t, done),
      onQuick: (text) => this.quickNote(text),
      onReady: () => window.setTimeout(() => { loader.done(); stage.addClass("is-ready"); }, Math.max(0, 900 - (performance.now() - shownAt))),
    });
    await this.refresh(true);
    const later = () => { window.clearTimeout(this._timer); this._timer = window.setTimeout(() => this.refresh(false), 1200); };
    this.registerEvent(this.app.metadataCache.on("resolved", later));
    this.registerEvent(this.app.metadataCache.on("changed", later));
    this.registerEvent(this.app.vault.on("create", later));
    this.registerEvent(this.app.vault.on("delete", later));
    this.registerEvent(this.app.vault.on("rename", later));
  }
  async onClose() {
    window.clearTimeout(this._timer); window.clearTimeout(this._saveT);
    if (this._loader) { this._loader.remove(); this._loader = null; }
    if (this.scene) this.scene.destroy();
    this.scene = null;
  }
  onResize() { if (this.scene) this.scene.resize(); }

  // дела из заметок: строки «- [ ]» и «- [x]», найденные кэшем Obsidian
  async collectTasks() {
    const app = this.app, out = [];
    const files = app.vault.getMarkdownFiles().filter((f) => { const c = app.metadataCache.getFileCache(f); return c && c.listItems && c.listItems.some((li) => li.task !== undefined); });
    for (let i = 0; i < files.length; i += 40) {
      await Promise.all(files.slice(i, i + 40).map(async (f) => {
        const c = app.metadataCache.getFileCache(f);
        let text = "";
        try { text = await app.vault.cachedRead(f); } catch (e) { return; }
        const lines = text.split("\n"), seen = new Map();
        for (const li of c.listItems) {
          if (li.task === undefined || !li.position) continue;
          const ln = li.position.start.line, t = FNeuron.parseTask(lines[ln] || "");
          if (!t) continue;
          const k = t.text, n = (seen.get(k) || 0) + 1;
          seen.set(k, n);
          out.push({ id: f.path + "::" + k + "::" + n, path: f.path, line: ln, text: t.text, done: t.done, due: t.due, doneAt: t.doneAt || (t.done ? f.stat.mtime : 0) });
        }
      }));
    }
    return out;
  }
  async refresh(force) {
    if (!this.scene) return;
    try {
      const g = SpaceNeuronsView.prototype.collect.call(this);
      g.tasks = await this.collectTasks();
      if (!this.scene) return;
      const sig = g.nodes.length + "|" + g.edges.length + "|" + g.nodes.map((n) => n.id + "#" + n.folder + "#" + (n.tags || []).join(",")).join("\n") + "|" + g.edges.map((e) => e.a + ">" + e.b).join("\n") + "|" + g.tasks.map((t) => t.id + (t.done ? "x" : "o") + t.due).join("\n");
      if (!force && sig === this._sig) return;
      this._sig = sig;
      this.scene.setData(g);
    } catch (e) { console.error("Neuron:", e); }
  }
  // «Готово»: меняем только квадратные скобки этой строки
  async setTaskDone(t, done) {
    const f = this.app.vault.getAbstractFileByPath(t.path);
    if (!(f instanceof obsidian.TFile)) { new obsidian.Notice(L("Заметка с этим делом не найдена.", "The note with this task is gone.")); return false; }
    let found = false;
    await this.app.vault.process(f, (data) => {
      const lines = data.split("\n");
      const ok = (i) => { const p = FNeuron.parseTask(lines[i] || ""); return p && p.text === t.text && p.done !== done; };
      let idx = ok(t.line) ? t.line : -1;
      if (idx < 0) for (let i = 0; i < lines.length; i++) if (ok(i)) { idx = i; break; }
      if (idx < 0) return data;
      found = true;
      lines[idx] = lines[idx].replace(/\[(.)\]/, done ? "[x]" : "[ ]");
      return lines.join("\n");
    });
    if (!found) new obsidian.Notice(L("Не нашёл это дело в заметке: похоже, строку уже изменили.", "Could not find this task in the note; the line seems to have changed."));
    return found;
  }
  // быстрая мысль — строкой в журнал сегодняшнего дня
  async quickNote(text) {
    const daily = this.plugin.daily;
    const f = daily && typeof daily.ensureDay === "function" ? await daily.ensureDay(new Date()) : null;
    if (!(f instanceof obsidian.TFile)) throw new Error("no daily note");
    const d = new Date(), hm = (d.getHours() < 10 ? "0" : "") + d.getHours() + ":" + (d.getMinutes() < 10 ? "0" : "") + d.getMinutes();
    await this.app.vault.process(f, (data) => data.replace(/\s*$/, "") + (data.trim() ? "\n" : "") + "- " + hm + " " + text + "\n");
    return f.basename;
  }
  async openNote(n, ev) { return SpaceNeuronsView.prototype.openNode.call(this, n, ev); }
  async openTask(t) {
    const f = this.app.vault.getAbstractFileByPath(t.path);
    if (!(f instanceof obsidian.TFile)) return;
    let target = null;
    this.app.workspace.iterateRootLeaves((l) => { if (!target && l !== this.leaf && l.view && l.view.getViewType() === "markdown") target = l; });
    if (!target) target = this.app.workspace.getLeaf("tab");
    await target.openFile(f, { eState: { line: t.line } });
    this.app.workspace.setActiveLeaf(target, { focus: true });
  }
}

/* nosourcemap */