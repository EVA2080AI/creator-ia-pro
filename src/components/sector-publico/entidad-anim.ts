// Motor de la animación «Creator IA dentro de su entidad» (pedido de Sebastián, 2026-11-30:
// publicarla en la página oficial y que funcione bien en celular). Nació como página suelta para
// la charla con Función Pública; aquí vive en /sector-publico#en-su-entidad.
//
// Dos composiciones del MISMO guion de 48 s:
//   - "tv"   (1920×1080): la original, pensada para pantallas grandes y pantalla completa.
//   - "tall" (840×1440): vertical para celular, con letra más grande y los bloques apilados.
// El grafo se genera una sola vez en coordenadas de la versión TV y en la vertical solo se
// reproyecta: así los tiempos (qué nodo aparece y cuándo se enciende) son idénticos en las dos,
// y la música y la narración (mp3 sincronizados con esos tiempos) sirven para ambas.
//
// Es un EJEMPLO ILUSTRATIVO de una arquitectura propuesta: hoy Creator IA corre en la nube.

export const T = 48;
export const STEPS = [
  ["01", "Ingesta", 0, 10],
  ["02", "Pregunta", 10, 16],
  ["03", "Recuperación", 16, 25],
  ["04", "Generación", 25, 32],
  ["05", "Respuesta", 32, 40],
  ["06", "Perímetro", 40, 48],
] as const;
export const CAPTIONS = [
  "Los documentos se indexan dentro: cada fragmento es un nodo.",
  "Una abogada pregunta en lenguaje natural.",
  "El RAG encuentra los fragmentos relevantes, con su fuente.",
  "El modelo local redacta solo con esas fuentes.",
  "La respuesta llega con citas y queda en la bitácora.",
  "Nada sale de la entidad: ni documentos, ni preguntas, ni respuestas.",
];
export const stepAt = (t: number) => STEPS.findIndex((s) => t >= s[2] && t < s[3]);

export type LayoutName = "tv" | "tall";
export type Box = { x: number; y: number; w: number; h: number };
type Pt = [number, number];

export interface Layout {
  name: LayoutName;
  W: number;
  H: number;
  P: Box; // perímetro (servidores de la entidad)
  SRC: Box;
  CRE: Box;
  LLM: Box;
  LOG: Box;
  G: { cx: number; cy: number; rx: number; ry: number };
  users: Box[];
  /** factor para radios de nodos, partículas y etiquetas del grafo */
  k: number;
}

export const LAYOUTS: Record<LayoutName, Layout> = {
  tv: {
    name: "tv", W: 1920, H: 1080,
    P: { x: 400, y: 232, w: 1200, h: 670 },
    SRC: { x: 440, y: 282, w: 320, h: 158 },
    CRE: { x: 440, y: 462, w: 320, h: 222 },
    LLM: { x: 440, y: 706, w: 320, h: 170 },
    LOG: { x: 800, y: 770, w: 770, h: 106 },
    G: { cx: 1185, cy: 520, rx: 345, ry: 215 },
    users: [330, 490, 650].map((y) => ({ x: 96, y, w: 268, h: 124 })),
    k: 1,
  },
  tall: {
    name: "tall", W: 840, H: 1440,
    P: { x: 36, y: 290, w: 768, h: 810 },
    CRE: { x: 60, y: 326, w: 392, h: 220 },
    LLM: { x: 484, y: 326, w: 296, h: 220 },
    G: { cx: 420, cy: 760, rx: 334, ry: 158 },
    SRC: { x: 60, y: 942, w: 330, h: 140 },
    LOG: { x: 414, y: 942, w: 366, h: 140 },
    users: [36, 297.5, 559].map((x) => ({ x, y: 122, w: 245, h: 124 })),
    k: 1.25,
  },
};

const FS = 'Outfit, "Avenir Next", "Segoe UI", system-ui, -apple-system, sans-serif';
const FM = '"JetBrains Mono", ui-monospace, Menlo, Consolas, "Liberation Mono", monospace';
/** Las fuentes del sitio que usa el lienzo: se esperan antes del primer cuadro. */
export const CANVAS_FONTS = ['600 20px "JetBrains Mono"', '400 20px "JetBrains Mono"', "900 20px Outfit", "700 20px Outfit", "600 20px Outfit", "500 20px Outfit"];

const C = {
  green: "#2bd68a", teal: "#14b8a6", blue: "#4c8dff", white: "#f8fafc", text: "#e6edf5",
  muted: "#9aa8bc", card: "#0b1220", line: "#273449", red: "#ff7a7a", purple: "#a855f7", amber: "#fbbf24",
};
const USERS = [["Abogada", "área jurídica"], ["Comité evaluador", "contratación"], ["Servidor público", "atención ciudadana"]];
const QUESTION = "¿Qué semanas exige la pensión de vejez a una mujer en 2026?";

// ---------- utilidades puras ----------
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const prog = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, x: number) => { const A = hex(a), B = hex(b); return A.map((v, i) => Math.round(v + (B[i] - v) * x)); };
const rgba = (c: number[], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const grad = (x: number) => { x = clamp(x); return x < 0.5 ? mix(C.green, C.teal, x / 0.5) : mix(C.teal, C.blue, (x - 0.5) / 0.5); };
function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function bez(p0: Pt, p1: Pt, p2: Pt, u: number): Pt {
  const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u;
  return [a * p0[0] + b * p1[0] + c * p2[0], a * p0[1] + b * p1[1] + c * p2[1]];
}

// ---------- grafo (una vez, en coordenadas TV; nx/ny normalizados a la elipse) ----------
type GNode = { nx: number; ny: number; r: number; ph: number; label: string | null; t0: number };
export const GRAPH = (() => {
  const G = LAYOUTS.tv.G;
  const R = rng(20261130);
  const pts: { x: number; y: number; r: number; ph: number; label: string | null }[] = [];
  for (let guard = 0; pts.length < 96 && guard < 60000; guard++) {
    const x = G.cx + (R() * 2 - 1) * G.rx, y = G.cy + (R() * 2 - 1) * G.ry;
    if (((x - G.cx) / G.rx) ** 2 + ((y - G.cy) / G.ry) ** 2 > 1) continue;
    if (pts.some((n) => Math.hypot(n.x - x, n.y - y) < 44)) continue;
    pts.push({ x, y, r: 4 + R() * 3.5, ph: R() * 6.283, label: null });
  }
  const anchors: [string, number, number][] = [
    ["Ley 100 de 1993", 930, 360], ["Ley 797 de 2003", 1095, 455], ["Sentencia C-197/2023", 1230, 345],
    ["Ley 2381 de 2024", 1460, 405], ["Historia laboral", 1000, 580], ["Tutelas", 1250, 665], ["PQRS", 1465, 630], ["Pliegos", 965, 665],
  ];
  const labeled = anchors.map(([l, ax, ay]) => {
    let best = -1, bd = 1e9;
    pts.forEach((n, i) => { if (!n.label) { const d = Math.hypot(n.x - ax, n.y - ay); if (d < bd) { bd = d; best = i; } } });
    pts[best].label = l; pts[best].r = 9; return best;
  });
  const adj = pts.map(() => new Set<number>()), edges: [number, number][] = [];
  pts.forEach((n, i) => {
    pts.map((m, j) => [j, Math.hypot(m.x - n.x, m.y - n.y)] as [number, number]).filter(([j]) => j !== i).sort((a, b) => a[1] - b[1]).slice(0, 3)
      .forEach(([j]) => { if (!adj[i].has(j)) { adj[i].add(j); adj[j].add(i); edges.push([Math.min(i, j), Math.max(i, j)]); } });
  });
  const t0 = new Array<number>(pts.length);
  pts.map((n, i) => [i, Math.hypot(n.x - 850, n.y - 330)] as [number, number]).sort((a, b) => a[1] - b[1])
    .forEach(([i], k) => { t0[i] = 0.8 + 8.4 * k / pts.length; });
  const entry = pts.map((n, i) => [i, Math.hypot(n.x - 860, n.y - 575)] as [number, number]).sort((a, b) => a[1] - b[1])[0][0];
  const relevant = [labeled[1], labeled[2], labeled[0], labeled[4]];
  const prev = new Array<number>(pts.length).fill(-1), depth = new Array<number>(pts.length).fill(Infinity);
  depth[entry] = 0; const q = [entry];
  while (q.length) { const u = q.shift()!; for (const v of adj[u]) if (depth[v] === Infinity) { depth[v] = depth[u] + 1; prev[v] = u; q.push(v); } }
  const litT = new Array<number>(pts.length).fill(Infinity), litEdge = new Map<string, number>();
  relevant.forEach((r) => {
    let v = r;
    while (v !== -1 && v !== undefined) {
      const tt = 16.8 + depth[v] * 0.42; litT[v] = Math.min(litT[v], tt);
      const p = prev[v]; if (p !== -1) litEdge.set(Math.min(p, v) + "-" + Math.max(p, v), tt); v = p;
    }
  });
  const nodes: GNode[] = pts.map((p, i) => ({ nx: (p.x - G.cx) / G.rx, ny: (p.y - G.cy) / G.ry, r: p.r, ph: p.ph, label: p.label, t0: t0[i] }));
  return {
    nodes, edges, entry, relevant, relSet: new Set(relevant), litT, litEdge,
    scores: [[labeled[1], "0,93"], [labeled[2], "0,89"], [labeled[0], "0,84"]] as [number, string][],
  };
})();

type Rect = { x: number; y: number; w: number; h: number };
type LabelSpot = { ax: number; ay: number; align: CanvasTextAlign; pill?: Rect };

// ---------- motor ----------
export interface EntidadAnim {
  setLayout(name: LayoutName, cssWidth: number): void;
  resize(cssWidth: number): void;
  play(): void;
  pause(): void;
  isPlaying(): boolean;
  seek(t: number): void;
  time(): number;
  /** Reloj externo (el audio): si devuelve un número, manda sobre el reloj propio. */
  setClock(fn: (() => number | null) | null): void;
  /** Fuera de pantalla no se dibuja (la reproducción sigue contando). */
  setVisible(v: boolean): void;
  destroy(): void;
}

export function createEntidadAnim(canvas: HTMLCanvasElement, opts: { onStep?: (step: number) => void; startAt?: number } = {}): EntidadAnim {
  const ctx = canvas.getContext("2d")!;
  let L = LAYOUTS.tv;
  let S = 1;
  let bg: HTMLCanvasElement | null = null;
  let t = opts.startAt ?? 0;
  let playing = false, visible = true, raf = 0, last = 0, lastStep = -2;
  let clock: (() => number | null) | null = null;

  // --- dibujo básico ---
  function rr(x: number, y: number, w: number, h: number, r: number) {
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function card(b: Box, glow = 0, glowColor = C.green) {
    ctx.save();
    if (glow > 0) { ctx.shadowColor = rgba(hex(glowColor), 0.6 * glow); ctx.shadowBlur = 40 * glow * S; }
    rr(b.x, b.y, b.w, b.h, 18); ctx.fillStyle = C.card; ctx.fill(); ctx.shadowBlur = 0;
    ctx.lineWidth = 2; ctx.strokeStyle = glow > 0 ? rgba(mix(C.line, glowColor, glow), 1) : C.line; ctx.stroke();
    ctx.restore();
  }
  function txt(s: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = "left") {
    ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(s, x, y);
  }
  /** Fuente que cabe en maxW (baja de a 1 px, nunca menos de 70 %). */
  function fit(s: string, maxW: number, weight: number, size: number, fam = FS) {
    let px = size;
    for (; px > size * 0.7; px--) { ctx.font = `${weight} ${px}px ${fam}`; if (ctx.measureText(s).width <= maxW) break; }
    return `${weight} ${px}px ${fam}`;
  }
  function wrap(s: string, maxW: number, font: string) {
    ctx.font = font; const out: string[] = []; let line = "";
    for (const w of s.split(" ")) { const tryL = line ? line + " " + w : w; if (ctx.measureText(tryL).width > maxW && line) { out.push(line); line = w; } else line = tryL; }
    if (line) out.push(line); return out;
  }
  function mark(x: number, y: number, s: number) {
    ctx.save(); ctx.translate(x, y); ctx.scale(s / 24, s / 24);
    ctx.beginPath(); ctx.lineWidth = 5; ctx.lineCap = "butt"; ctx.strokeStyle = C.white;
    ctx.arc(12, 12, 8, (40.35 * Math.PI) / 180, ((40.35 + 279.3) * Math.PI) / 180); ctx.stroke();
    rr(17.85, 8.9, 4.8, 6.2, 1); ctx.fillStyle = C.purple; ctx.fill(); ctx.restore();
  }
  function person(x: number, y: number, c: string) {
    ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(x, y - 10, 9, 0, 6.283); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y + 19, 17, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); ctx.restore();
  }
  function doc(x: number, y: number, c: string, a = 1) {
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = c; ctx.lineWidth = 2.5; ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + 11, y); ctx.lineTo(x + 17, y + 6); ctx.lineTo(x + 17, y + 22); ctx.lineTo(x, y + 22); ctx.closePath(); ctx.stroke(); ctx.restore();
  }
  function chip(x: number, y: number, c: string) {
    ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 3; rr(x, y, 38, 38, 7); ctx.stroke(); rr(x + 11, y + 11, 16, 16, 2); ctx.fillStyle = c; ctx.fill();
    for (let i = 0; i < 3; i++) {
      const o = 9 + i * 10; ctx.beginPath();
      ctx.moveTo(x + o, y - 7); ctx.lineTo(x + o, y); ctx.moveTo(x + o, y + 38); ctx.lineTo(x + o, y + 45);
      ctx.moveTo(x - 7, y + o); ctx.lineTo(x, y + o); ctx.moveTo(x + 38, y + o); ctx.lineTo(x + 45, y + o); ctx.stroke();
    }
    ctx.restore();
  }
  function lock(x: number, y: number, c: string) {
    ctx.save(); ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + 11, y + 10, 7, Math.PI, 0); ctx.stroke(); rr(x, y + 10, 22, 17, 3); ctx.fill(); ctx.restore();
  }
  function cloud(x: number, y: number, c: string) {
    ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = 3.5; ctx.beginPath();
    ctx.arc(x - 36, y + 8, 25, Math.PI * 0.5, Math.PI * 1.5); ctx.arc(x - 6, y - 15, 32, Math.PI * 1.05, Math.PI * 1.85); ctx.arc(x + 32, y + 2, 27, Math.PI * 1.35, Math.PI * 0.5);
    ctx.closePath(); ctx.stroke(); ctx.restore();
  }
  function xMark(x: number, y: number, r: number, blk: number) {
    ctx.beginPath(); ctx.arc(x, y, r + 5 * blk, 0, 6.283); ctx.fillStyle = "#1a0b10"; ctx.fill(); ctx.strokeStyle = C.red; ctx.lineWidth = 3; ctx.stroke();
    txt("✕", x, y + r * 0.45, `700 ${Math.round(r * 1.1)}px ${FM}`, C.red, "center");
  }

  // --- fondo (se rehace al cambiar escala o composición) ---
  function makeBg() {
    const { W, H } = L;
    bg = document.createElement("canvas"); bg.width = Math.round(W * S); bg.height = Math.round(H * S);
    const g = bg.getContext("2d")!; g.scale(S, S);
    const lin = g.createLinearGradient(0, 0, W, H); lin.addColorStop(0, "#03060e"); lin.addColorStop(1, "#05121c");
    g.fillStyle = lin; g.fillRect(0, 0, W, H);
    const glow = (x: number, y: number, r: number, c: string, a: number) => {
      const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, rgba(hex(c), a)); rg.addColorStop(1, rgba(hex(c), 0)); g.fillStyle = rg; g.fillRect(0, 0, W, H);
    };
    glow(-40, H + 60, 0.4 * Math.max(W, H), "#00ba6b", 0.3); glow(W + 40, -80, 0.38 * Math.max(W, H), "#004c9a", 0.45); glow(L.G.cx, L.G.cy, 1.5 * L.G.rx, "#0e7490", 0.1);
    g.fillStyle = "rgba(255,255,255,0.05)";
    for (let y = 18; y < H; y += 36) for (let x = 18; x < W; x += 36) { g.beginPath(); g.arc(x, y, 1.4, 0, 6.283); g.fill(); }
  }

  // --- puntos de conexión según la composición ---
  function geo() {
    const { P, SRC, CRE, LLM, users } = L;
    const tv = L.name === "tv";
    const u0 = users[0];
    return {
      // usuario → Creator
      userOut: (u: Box): Pt => (tv ? [u.x + u.w, u.y + u.h / 2] : [u.x + u.w / 2, u.y + u.h]),
      userIn: (k: number): Pt => (tv ? [CRE.x, CRE.y + 76] : [CRE.x + 70 + k * 120, CRE.y]),
      userCtrl: (a: Pt, b: Pt, u: Box): Pt => (tv ? [405, u.y + u.h / 2] : [a[0], (a[1] + b[1]) / 2 + 10]),
      u0,
      // fuentes → grafo
      srcOut: (tv ? [SRC.x + SRC.w, SRC.y + 80] : [SRC.x + SRC.w / 2, SRC.y]) as Pt,
      srcLineEnd: (tv ? [860, SRC.y + 80] : [SRC.x + SRC.w / 2, SRC.y - 22]) as Pt,
      ingestCtrl: (p0: Pt, p2: Pt): Pt => (tv ? [(p0[0] + p2[0]) / 2, Math.min(p0[1], p2[1]) - 60] : [(p0[0] + p2[0]) / 2 - 40, (p0[1] + p2[1]) / 2 + 50]),
      // Creator ↔ grafo
      creOut: (tv ? [CRE.x + CRE.w, CRE.y + 112] : [CRE.x + CRE.w / 2, CRE.y + CRE.h]) as Pt,
      creLineEnd: (tv ? [860, CRE.y + 112] : [CRE.x + CRE.w / 2, CRE.y + CRE.h + 30]) as Pt,
      // Creator → modelo
      llmFrom: (tv ? [CRE.x + CRE.w / 2, CRE.y + CRE.h] : [CRE.x + CRE.w, CRE.y + CRE.h / 2]) as Pt,
      llmTo: (tv ? [CRE.x + CRE.w / 2, LLM.y] : [LLM.x, LLM.y + LLM.h / 2]) as Pt,
      P,
    };
  }
  const basePos = (n: GNode): Pt => [L.G.cx + n.nx * L.G.rx, L.G.cy + n.ny * L.G.ry];
  /** Dónde va cada etiqueta del grafo (y la cifra de relevancia). En TV, la regla original; en vertical
   *  se prueba derecha, izquierda, abajo y arriba hasta no chocar con otra etiqueta ni salir del área. */
  let labels = new Map<number, LabelSpot>();
  function planLabels() {
    const { G, P, SRC, k } = L, tv = L.name === "tv";
    const { nodes, scores, relevant } = GRAPH;
    const labF = tv ? 22 : 25, off = 16 * k, pw = 60 * k, ph = 28 * k;
    const placed: Rect[] = [], plan = new Map<number, LabelSpot>();
    const hit = (r: Rect) => placed.some((p) => r.x < p.x + p.w + 8 && p.x < r.x + r.w + 8 && r.y < p.y + p.h + 4 && p.y < r.y + r.h + 4);
    const inside = (r: Rect) => tv || (r.x >= P.x + 14 && r.x + r.w <= P.x + P.w - 14 && r.y >= G.cy - G.ry - 14 && r.y + r.h <= SRC.y - 8);
    const scored = new Map(scores);
    const order = [...scores.map(([i]) => i), ...relevant, ...nodes.map((_, i) => i)].filter((i, j, a) => nodes[i].label && a.indexOf(i) === j);
    for (const i of order) {
      const n = nodes[i], [x, y] = basePos(n);
      ctx.font = `700 ${labF}px ${FS}`; const w = ctx.measureText(n.label!).width, top = labF * 0.78;
      const right: LabelSpot & { r: Rect } = { ax: x + off, ay: y + 7 * k, align: "left", r: { x: x + off, y: y + 7 * k - top, w, h: labF } };
      const left: LabelSpot & { r: Rect } = { ax: x - off, ay: y + 7 * k, align: "right", r: { x: x - off - w, y: y + 7 * k - top, w, h: labF } };
      const below: LabelSpot & { r: Rect } = { ax: x, ay: y + 14 * k + top, align: "center", r: { x: x - w / 2, y: y + 14 * k, w, h: labF } };
      const above: LabelSpot & { r: Rect } = { ax: x, ay: y - 14 * k, align: "center", r: { x: x - w / 2, y: y - 14 * k - top, w, h: labF } };
      const first = n.nx > 0.565 ? left : right;
      const cands = tv ? [first] : [first, first === left ? right : left, below, above];
      const spot = cands.find((c) => inside(c.r) && !hit(c.r)) ?? first;
      placed.push(spot.r);
      let pill: Rect | undefined;
      if (scored.has(i)) {
        if (tv) pill = { x: x - pw - 10 * k, y: y - ph - 16 * k, w: pw, h: ph };
        else {
          const opts: Rect[] = [
            spot === left ? { x: x + off, y: y - ph / 2, w: pw, h: ph } : { x: x - off - pw, y: y - ph / 2, w: pw, h: ph },
            { x: x - pw / 2, y: y - 14 * k - ph, w: pw, h: ph },
            { x: x - pw / 2, y: y + 14 * k, w: pw, h: ph },
          ];
          pill = opts.find((r) => inside(r) && !hit(r)) ?? opts[0];
        }
        placed.push(pill);
      }
      plan.set(i, { ax: spot.ax, ay: spot.ay, align: spot.align, pill });
    }
    labels = plan;
  }
  const nodePos = (n: GNode, tt: number): Pt => [
    L.G.cx + n.nx * L.G.rx + Math.sin(tt * 0.6 + n.ph) * 2.5,
    L.G.cy + n.ny * L.G.ry + Math.cos(tt * 0.5 + n.ph) * 2.5,
  ];

  // --- un instante ---
  function draw(tt: number) {
    if (!bg) return;
    const { W, H, P, SRC, CRE, LLM, LOG, G, users, k } = L;
    const tv = L.name === "tv";
    const g = geo();
    const { nodes, edges, entry, relevant, relSet, litT, litEdge, scores } = GRAPH;
    ctx.setTransform(S, 0, 0, S, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(bg, 0, 0, W, H);
    const step = stepAt(tt);
    const pillText = "ARQUITECTURA PROPUESTA · EJEMPLO ILUSTRATIVO";

    // cabecera
    if (tv) {
      const M = 96;
      txt("// CREATOR IA · DESPLIEGUE PRIVADO", M, 104, `600 22px ${FM}`, C.green);
      const title = "Creator IA dentro de su entidad";
      txt(title, M - 2, 178, `900 64px ${FS}`, C.white);
      ctx.font = `900 64px ${FS}`; const tw = ctx.measureText(title).width;
      ctx.fillStyle = rgba(hex(C.green), Math.floor(tt * 2) % 2 ? 0.25 : 1); ctx.fillRect(M + tw + 12, 130, 24, 52);
      ctx.font = `600 18px ${FM}`; const pw = ctx.measureText(pillText).width + 40;
      rr(W - M - pw, 80, pw, 44, 22); ctx.fillStyle = "rgba(15,23,42,.9)"; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.stroke();
      txt(pillText, W - M - pw / 2, 108, `600 18px ${FM}`, C.amber, "center");
    } else {
      ctx.font = `600 20px ${FM}`; const pw = ctx.measureText(pillText).width + 40;
      rr(W / 2 - pw / 2, 26, pw, 44, 22); ctx.fillStyle = "rgba(15,23,42,.9)"; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.stroke();
      txt(pillText, W / 2, 55, `600 20px ${FM}`, C.amber, "center");
    }

    // perímetro
    const pg = step === 5 ? ease(prog(tt, 40, 41)) * (1 - prog(tt, 47, 48)) : 0;
    ctx.save(); ctx.setLineDash([16, 11]); ctx.lineWidth = 3 + pg * 2;
    if (pg > 0) { ctx.shadowColor = rgba(hex(C.green), 0.85 * pg); ctx.shadowBlur = 46 * pg * S; }
    ctx.strokeStyle = rgba(hex(C.green), 0.55 + 0.45 * pg); rr(P.x, P.y, P.w, P.h, 30); ctx.stroke(); ctx.restore();
    if (pg > 0) { ctx.save(); rr(P.x, P.y, P.w, P.h, 30); ctx.fillStyle = rgba(hex(C.green), 0.04 * pg); ctx.fill(); ctx.restore(); }
    const pl = "SERVIDORES DE LA ENTIDAD · RED INTERNA", plf = `600 ${tv ? 20 : 21}px ${FM}`;
    ctx.save(); ctx.font = plf; const plw = ctx.measureText(pl).width;
    ctx.fillStyle = "#04080f"; ctx.fillRect(P.x + 24, P.y - 18, plw + 66, 36); ctx.restore();
    lock(P.x + 34, P.y - 15, C.green);
    txt(pl, P.x + 70, P.y + 7, plf, C.green);

    // conexiones fijas
    ctx.save(); ctx.strokeStyle = "rgba(154,168,188,.28)"; ctx.lineWidth = 2.5; ctx.setLineDash([5, 9]);
    users.forEach((u, i) => {
      const a = g.userOut(u), b = g.userIn(i); ctx.beginPath(); ctx.moveTo(a[0], a[1]);
      if (tv) ctx.bezierCurveTo(400, a[1], 405, b[1], b[0], b[1]);
      else ctx.bezierCurveTo(a[0], (a[1] + b[1]) / 2, b[0], (a[1] + b[1]) / 2, b[0], b[1]);
      ctx.stroke();
    });
    ctx.beginPath(); ctx.moveTo(...g.srcOut); ctx.lineTo(...g.srcLineEnd); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(...g.creOut); ctx.lineTo(...g.creLineEnd); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(...g.llmFrom); ctx.lineTo(...g.llmTo); ctx.stroke();
    ctx.restore();

    // usuarios
    if (tv) txt("USUARIOS", users[0].x, users[0].y - 22, `600 18px ${FM}`, C.muted);
    else txt("USUARIOS", users[0].x, users[0].y - 14, `600 20px ${FM}`, C.muted);
    users.forEach((u, i) => {
      const [name, role] = USERS[i];
      const active = i === 0 ? Math.max(prog(tt, 10, 10.4) * (1 - prog(tt, 12.2, 12.8)), prog(tt, 33.4, 33.8) * (1 - prog(tt, 39.4, 40))) : 0;
      card(u, active);
      if (tv) {
        person(u.x + 36, u.y + 60, active ? C.green : C.muted);
        txt(name, u.x + 66, u.y + 58, `600 22px ${FS}`, C.white);
        txt(role, u.x + 66, u.y + 90, `400 16px ${FM}`, C.muted);
      } else {
        const cx = u.x + u.w / 2;
        person(cx, u.y + 38, active ? C.green : C.muted);
        txt(name, cx, u.y + 88, fit(name, u.w - 24, 600, 27), C.white, "center");
        txt(role, cx, u.y + 113, fit(role, u.w - 20, 400, 19, FM), C.muted, "center");
      }
      if (i === 0 && tt >= 33.4 && tt < 47.5) {
        const a = prog(tt, 33.4, 33.9); ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(u.x + u.w - 24, u.y + 24, 15, 0, 6.283); ctx.fillStyle = C.green; ctx.fill();
        txt("✓", u.x + u.w - 24, u.y + 31, `700 19px ${FM}`, "#04110a", "center"); ctx.restore();
      }
    });

    // fuentes internas
    card(SRC, step === 0 ? 0.6 * (1 - prog(tt, 9, 10)) : 0);
    const srcLines = ["gestión documental", "expedientes y PQRS", "normas y sentencias"];
    if (tv) {
      txt("Fuentes internas", SRC.x + 24, SRC.y + 44, `600 26px ${FS}`, C.white);
      srcLines.forEach((s, i) => { doc(SRC.x + 26, SRC.y + 62 + i * 31, C.teal); txt(s, SRC.x + 56, SRC.y + 80 + i * 31, `400 18px ${FM}`, C.text); });
    } else {
      txt("Fuentes internas", SRC.x + 22, SRC.y + 40, `600 28px ${FS}`, C.white);
      srcLines.forEach((s, i) => { doc(SRC.x + 22, SRC.y + 54 + i * 27, C.teal); txt(s, SRC.x + 50, SRC.y + 72 + i * 27, fit(s, SRC.w - 64, 400, 20, FM), C.text); });
    }

    // Creator IA
    const creG = Math.max(prog(tt, 11.8, 12.2) * (1 - prog(tt, 15, 15.6)), prog(tt, 27.4, 27.8) * (1 - prog(tt, 28.6, 29)), prog(tt, 32, 32.4) * (1 - prog(tt, 33.4, 33.8)));
    card(CRE, creG);
    const ms = tv ? 40 : 44, lf = tv ? 18 : 21, lh = tv ? 28 : 31, l0 = tv ? 100 : 104;
    mark(CRE.x + 22, CRE.y + 22, ms);
    txt("Creator IA", CRE.x + 22 + ms + 14, CRE.y + (tv ? 52 : 56), `700 ${tv ? 28 : 32}px ${FS}`, C.white);
    if (tt >= 12 && tt < 32.4) {
      const n = Math.floor(prog(tt, 12, 14.6) * QUESTION.length); const shown = "> " + QUESTION.slice(0, n);
      ctx.save(); ctx.globalAlpha = 1 - prog(tt, 32, 32.4);
      wrap(shown, CRE.w - 44, `400 ${lf}px ${FM}`).forEach((l, i) => txt(l, CRE.x + 22, CRE.y + l0 + i * lh, `400 ${lf}px ${FM}`, C.text));
      ctx.restore();
    } else if (tt >= 32.4) {
      ctx.save(); ctx.globalAlpha = prog(tt, 32.4, 33) * (1 - prog(tt, 47.2, 47.8));
      txt("✓ 3 fuentes citadas", CRE.x + 22, CRE.y + l0, `600 ${lf}px ${FM}`, C.green);
      ["Ley 797/2003, art. 9", "Sentencia C-197/2023", "Ley 100 de 1993"].forEach((s, i) => txt("· " + s, CRE.x + 22, CRE.y + l0 + (tv ? 32 : 36) + i * lh, `400 ${lf}px ${FM}`, C.text));
      ctx.restore();
    } else {
      txt("agentes · permisos", CRE.x + 22, CRE.y + l0, `400 ${lf}px ${FM}`, C.muted);
      txt("bitácora", CRE.x + 22, CRE.y + l0 + lh, `400 ${lf}px ${FM}`, C.muted);
    }

    // modelo local
    const genOn = tt >= 27.4 && tt < 32.6;
    const llmG = genOn ? 0.5 + 0.5 * Math.sin(tt * 8) ** 2 : 0;
    card(LLM, llmG * 0.9, C.blue);
    if (tv) {
      chip(LLM.x + 28, LLM.y + 34, genOn ? C.blue : C.teal);
      txt("Modelo de", LLM.x + 92, LLM.y + 50, `600 26px ${FS}`, C.white);
      txt("lenguaje local", LLM.x + 92, LLM.y + 82, `600 26px ${FS}`, C.white);
      if (genOn) {
        txt("generando" + (Math.floor(tt * 3) % 2 ? " ▍" : ""), LLM.x + 28, LLM.y + 128, `400 18px ${FM}`, C.text);
        rr(LLM.x + 28, LLM.y + 144, LLM.w - 56, 10, 5); ctx.fillStyle = C.line; ctx.fill();
        rr(LLM.x + 28, LLM.y + 144, (LLM.w - 56) * prog(tt, 27.6, 32), 10, 5); ctx.fillStyle = C.blue; ctx.fill();
      } else txt("modelo abierto · GPU propia", LLM.x + 28, LLM.y + 134, `400 17px ${FM}`, C.muted);
    } else {
      chip(LLM.x + 26, LLM.y + 32, genOn ? C.blue : C.teal);
      const tf = fit("lenguaje local", LLM.w - 104, 600, 28);
      txt("Modelo de", LLM.x + 88, LLM.y + 54, tf, C.white);
      txt("lenguaje local", LLM.x + 88, LLM.y + 88, tf, C.white);
      if (genOn) {
        txt("generando" + (Math.floor(tt * 3) % 2 ? " ▍" : ""), LLM.x + 24, LLM.y + 158, `400 21px ${FM}`, C.text);
        rr(LLM.x + 24, LLM.y + 180, LLM.w - 48, 12, 6); ctx.fillStyle = C.line; ctx.fill();
        rr(LLM.x + 24, LLM.y + 180, (LLM.w - 48) * prog(tt, 27.6, 32), 12, 6); ctx.fillStyle = C.blue; ctx.fill();
      } else {
        txt("modelo abierto", LLM.x + 24, LLM.y + 158, `400 20px ${FM}`, C.muted);
        txt("GPU propia", LLM.x + 24, LLM.y + 188, `400 20px ${FM}`, C.muted);
      }
    }

    // grafo
    const glY = tv ? 286 : G.cy - G.ry - 26;
    const glX0 = tv ? 810 : CRE.x, glX1 = tv ? 1570 : LLM.x + LLM.w;
    txt("BASE DE CONOCIMIENTO · RAG", glX0, glY, `600 ${tv ? 20 : 20}px ${FM}`, C.muted);
    const visibleCount = nodes.filter((n) => tt >= n.t0).length;
    txt(`fragmentos: ${visibleCount}`, glX1, glY, `400 ${tv ? 18 : 20}px ${FM}`, C.muted, "right");
    const retrieving = tt >= 16.8 && tt < 40;
    const dimF = 1 - 0.62 * prog(tt, 16.8, 17.8) * (1 - prog(tt, 39, 40));
    const fadeAll = 1 - prog(tt, 47, 47.8);
    const pos = nodes.map((n) => nodePos(n, tt));
    const gx0 = G.cx - G.rx, gw = 2 * G.rx;
    ctx.save(); ctx.globalAlpha = fadeAll;
    edges.forEach(([i, j]) => {
      const tm = Math.max(nodes[i].t0, nodes[j].t0), a0 = prog(tt, tm, tm + 0.4); if (a0 <= 0) return;
      const lt = litEdge.get(i + "-" + j), lit = lt !== undefined && retrieving ? prog(tt, lt - 0.3, lt) : 0;
      const c = grad((pos[i][0] - gx0) / gw);
      ctx.beginPath(); ctx.moveTo(pos[i][0], pos[i][1]); ctx.lineTo(pos[j][0], pos[j][1]);
      ctx.strokeStyle = lit > 0 ? rgba(mix(C.green, "#ffffff", 0.3), 0.4 + 0.6 * lit) : rgba(c, 0.42 * a0 * dimF);
      ctx.lineWidth = lit > 0 ? 3 + 2.5 * lit : 2.2; ctx.stroke();
    });
    if (tt >= 16 && tt < 17.4) {
      const u = prog(tt, 16, 17.4); ctx.beginPath(); ctx.arc(pos[entry][0], pos[entry][1], 24 + u * (tv ? 600 : 460), 0, 6.283);
      ctx.strokeStyle = rgba(hex(C.green), 0.55 * (1 - u)); ctx.lineWidth = 4; ctx.stroke();
    }
    const labF = tv ? 22 : 25;
    const labelDraws: { s: string; x: number; y: number; font: string; color: string; align: CanvasTextAlign; a: number }[] = [];
    nodes.forEach((n, i) => {
      const s = easeOut(prog(tt, n.t0, n.t0 + 0.35)); if (s <= 0) return;
      const [x, y] = pos[i]; const c = grad((x - gx0) / gw);
      const lit = retrieving && tt >= litT[i] ? prog(tt, litT[i], litT[i] + 0.3) : 0;
      const a = lit > 0 ? 1 : dimF;
      if (lit > 0 || n.label) {
        const gr = (relSet.has(i) && lit > 0 ? 40 : 24) * s * k; const rg = ctx.createRadialGradient(x, y, 0, x, y, gr);
        rg.addColorStop(0, lit > 0 ? rgba(hex(C.green), 0.6 * lit) : rgba(c, 0.38 * a)); rg.addColorStop(1, rgba(c, 0));
        ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, gr, 0, 6.283); ctx.fill();
      }
      ctx.beginPath(); ctx.arc(x, y, n.r * k * s * (lit > 0 && relSet.has(i) ? 1.35 : 1), 0, 6.283);
      ctx.fillStyle = lit > 0 ? rgba(mix(C.green, "#ffffff", 0.35 * lit), 1) : rgba(c, 0.95 * a); ctx.fill();
      const spot = labels.get(i);
      if (n.label && spot) {
        const hot = relSet.has(i) && lit > 0, [bx, by] = basePos(n);
        labelDraws.push({ s: n.label, x: spot.ax + x - bx, y: spot.ay + y - by, font: `${hot ? 700 : 500} ${labF}px ${FS}`, color: lit > 0 ? C.white : C.text, align: spot.align, a: s * (lit > 0 ? 1 : retrieving ? 0.55 : 0.95) });
      }
    });
    // etiquetas encima de todos los nodos, con un borde oscuro para que se lean sobre las líneas
    labelDraws.forEach((d) => {
      ctx.save(); ctx.globalAlpha = fadeAll * d.a; ctx.font = d.font; ctx.textAlign = d.align;
      ctx.lineJoin = "round"; ctx.lineWidth = 6; ctx.strokeStyle = "rgba(4,8,15,.82)"; ctx.strokeText(d.s, d.x, d.y);
      ctx.fillStyle = d.color; ctx.fillText(d.s, d.x, d.y); ctx.restore();
    });
    if (tt >= 20 && tt < 40) scores.forEach(([i, s], kk) => {
      const pill = labels.get(i)?.pill; if (!pill) return;
      const a = prog(tt, 20 + kk * 0.3, 20.4 + kk * 0.3) * (1 - prog(tt, 39.4, 40)); const [x, y] = pos[i], [bx, by] = basePos(nodes[i]);
      const px = pill.x + x - bx, py = pill.y + y - by;
      ctx.save(); ctx.globalAlpha = a * fadeAll; rr(px, py, pill.w, pill.h, pill.h / 2); ctx.fillStyle = C.green; ctx.fill();
      txt(s, px + pill.w / 2, py + pill.h * 0.75, `700 ${Math.round(17 * k)}px ${FM}`, "#04110a", "center"); ctx.restore();
    });
    ctx.restore();

    // partículas: ingesta
    nodes.forEach((n, i) => {
      const u = prog(tt, n.t0 - 0.7, n.t0); if (u <= 0 || u >= 1) return;
      const p0 = g.srcOut, p2 = pos[i];
      const [x, y] = bez(p0, g.ingestCtrl(p0, p2), p2, easeOut(u)); doc(x - 8, y - 11, C.teal, 0.95);
    });
    function packet(t0: number, t1: number, from: Pt, to: Pt, ctrl: Pt) {
      if (tt < t0 || tt > t1 + 0.2) return;
      for (let m = 0; m < 10; m++) {
        const u = clamp(prog(tt, t0, t1) - m * 0.022); if (u <= 0) continue;
        const [x, y] = bez(from, ctrl, to, ease(u)); ctx.beginPath(); ctx.arc(x, y, (11 - m * 0.9) * k, 0, 6.283);
        ctx.fillStyle = rgba(hex(C.green), (1 - m / 10) * (1 - prog(tt, t1, t1 + 0.2))); ctx.fill();
      }
    }
    const uOut = g.userOut(g.u0), cIn = g.userIn(0), uc = g.userCtrl(uOut, cIn, g.u0);
    packet(10.4, 12, uOut, cIn, uc);
    packet(32.2, 33.6, cIn, uOut, uc);
    const eP = pos[entry];
    packet(15.8, 16.6, g.creOut, eP, tv ? [830, CRE.y + 112] : [g.creOut[0], (g.creOut[1] + eP[1]) / 2]);
    relevant.forEach((ri, kk) => {
      for (let m = 0; m < 6; m++) {
        const t0 = 25 + kk * 0.3 + m * 0.36, u = prog(tt, t0, t0 + 1.1); if (u <= 0 || u >= 1) continue;
        const p2 = g.creOut, a = pos[ri];
        const ctrl: Pt = tv ? [(a[0] + p2[0]) / 2, a[1] + 70] : [(a[0] + p2[0]) / 2, (a[1] + p2[1]) / 2 - 30];
        const [x, y] = bez(a, ctrl, p2, ease(u));
        ctx.beginPath(); ctx.arc(x, y, 6.5 * k, 0, 6.283); ctx.fillStyle = rgba(mix(C.green, "#ffffff", 0.4), 0.95); ctx.fill();
      }
    });
    for (let m = 0; m < 9; m++) {
      const t0 = 27.2 + m * 0.24, u = prog(tt, t0, t0 + 0.6); if (u <= 0 || u >= 1) continue;
      const e = ease(u), x = g.llmFrom[0] + (g.llmTo[0] - g.llmFrom[0]) * e, y = g.llmFrom[1] + (g.llmTo[1] - g.llmFrom[1]) * e;
      ctx.beginPath(); ctx.arc(x, y, 6.5 * k, 0, 6.283); ctx.fillStyle = C.blue; ctx.fill();
    }

    // bitácora
    card(LOG);
    const logLines: [number, string][] = tv
      ? [[9.4, "ingesta · " + nodes.length + " fragmentos indexados"], [34, "10:42 · consulta · abogada · 3 fuentes ✓"]]
      : [[9.4, "ingesta · " + nodes.length + " fragmentos"], [34, "consulta · 3 fuentes ✓"]];
    txt("BITÁCORA", LOG.x + (tv ? 24 : 22), LOG.y + (tv ? 42 : 40), `600 ${tv ? 18 : 20}px ${FM}`, C.muted);
    logLines.forEach(([t0, s], kk) => {
      const a = prog(tt, t0, t0 + 0.4) * (1 - prog(tt, 47, 47.8)); if (a <= 0) return;
      ctx.save(); ctx.globalAlpha = a;
      const shown = s.slice(0, Math.floor(s.length * prog(tt, t0, t0 + 1)));
      if (tv) txt(shown, LOG.x + 160, LOG.y + 42 + kk * 36, `400 19px ${FM}`, kk ? C.green : C.text);
      else txt(shown, LOG.x + 22, LOG.y + 80 + kk * 34, fit(s, LOG.w - 44, 400, 20, FM), kk ? C.green : C.text);
      ctx.restore();
    });

    // internet, afuera
    const blk = step === 5 ? 0.5 + 0.5 * Math.sin((tt - 40) * 6) ** 2 : 0;
    if (tv) {
      cloud(1748, 540, "rgba(154,168,188,.65)");
      txt("Internet", 1748, 628, `600 24px ${FS}`, C.muted, "center");
      txt("nube pública", 1748, 656, `400 17px ${FM}`, C.muted, "center");
      ctx.save(); ctx.setLineDash([7, 9]); ctx.strokeStyle = rgba(hex(C.red), 0.4 + 0.5 * blk); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(P.x + P.w, 540); ctx.lineTo(1688, 540); ctx.stroke(); ctx.restore();
      xMark(1636, 540, 20, blk);
      txt("sin salida", 1748, 706, `600 17px ${FM}`, C.red, "center");
      txt("de datos", 1748, 728, `600 17px ${FM}`, C.red, "center");
    } else {
      const ix = 700, py2 = P.y + P.h;
      ctx.save(); ctx.setLineDash([7, 9]); ctx.strokeStyle = rgba(hex(C.red), 0.4 + 0.5 * blk); ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(ix, py2); ctx.lineTo(ix, py2 + 52); ctx.stroke(); ctx.restore();
      xMark(ix, py2 + 26, 18, blk);
      cloud(ix, py2 + 100, "rgba(154,168,188,.65)");
      txt("Internet · nube pública", ix - 90, py2 + 92, `600 26px ${FS}`, C.muted, "right");
      txt("sin salida de datos", ix - 90, py2 + 124, `600 20px ${FM}`, C.red, "right");
    }

    // pasos, leyenda y firma
    if (tv) {
      let sx = P.x;
      STEPS.forEach(([n, name], kk) => {
        ctx.font = `600 19px ${FM}`; const label = `${n} ${name}`; const w = ctx.measureText(label).width + 34;
        rr(sx, 926, w, 42, 21);
        if (kk === step) { ctx.fillStyle = C.green; ctx.fill(); txt(label, sx + w / 2, 954, `600 19px ${FM}`, "#04110a", "center"); }
        else { ctx.strokeStyle = kk < step ? rgba(hex(C.green), 0.75) : C.line; ctx.lineWidth = 2; ctx.stroke(); txt(label, sx + w / 2, 954, `600 19px ${FM}`, kk < step ? C.green : C.muted, "center"); }
        sx += w + 12;
      });
      if (step >= 0) { const a = prog(tt, STEPS[step][2], STEPS[step][2] + 0.4); ctx.save(); ctx.globalAlpha = a; txt(CAPTIONS[step], P.x, 1018, `600 38px ${FS}`, C.white); ctx.restore(); }
      mark(96, 982, 34); txt("creator-ia.com", 96 + 44, 1006, `400 18px ${FM}`, C.muted);
    } else {
      const py2 = P.y + P.h;
      mark(36, py2 + 76, 38); txt("creator-ia.com", 36 + 48, py2 + 102, `400 21px ${FM}`, C.muted);
      const by = py2 + 172, gap = 8, sw = (P.w - gap * 5) / 6;
      STEPS.forEach(([, , a, b], kk) => {
        const x = P.x + kk * (sw + gap);
        rr(x, by, sw, 8, 4); ctx.fillStyle = C.line; ctx.fill();
        const f = kk < step ? 1 : kk === step ? prog(tt, a, b) : 0;
        if (f > 0) { rr(x, by, Math.max(8, sw * f), 8, 4); ctx.fillStyle = kk < step ? rgba(hex(C.green), 0.6) : C.green; ctx.fill(); }
      });
      if (step >= 0) {
        const a = prog(tt, STEPS[step][2], STEPS[step][2] + 0.4);
        ctx.save(); ctx.globalAlpha = a;
        txt(`${STEPS[step][0]} / 06 · ${STEPS[step][1].toUpperCase()}`, P.x, by + 50, `600 22px ${FM}`, C.green);
        wrap(CAPTIONS[step], P.w, `600 40px ${FS}`).slice(0, 2).forEach((l, i) => txt(l, P.x, by + 108 + i * 50, `600 40px ${FS}`, C.white));
        ctx.restore();
      }
    }

    const f = Math.max(prog(tt, 47.4, 48), 1 - prog(tt, 0, 0.5));
    if (f > 0) { ctx.fillStyle = `rgba(4,8,15,${0.88 * f})`; ctx.fillRect(0, 0, W, H); }
  }

  // --- escala del lienzo ---
  function rescale(cssWidth: number) {
    const dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1;
    const want = ((cssWidth || L.W) * dpr) / L.W;
    const s = clamp(Math.ceil(want * 4 - 0.05) / 4, 0.5, 2);
    if (s !== S || !bg || canvas.width !== Math.round(L.W * s) || canvas.height !== Math.round(L.H * s)) {
      S = s; canvas.width = Math.round(L.W * S); canvas.height = Math.round(L.H * S); makeBg();
    }
    planLabels(); // las fuentes pudieron terminar de cargar: se vuelve a medir
  }

  function emitStep() {
    const s = stepAt(t);
    if (s !== lastStep) { lastStep = s; opts.onStep?.(s); }
  }
  function frame(now: number) {
    raf = 0;
    if (!playing) return;
    const c = clock?.();
    if (c != null && isFinite(c)) t = c % T; else t = (t + Math.min(0.1, (now - last) / 1000)) % T;
    last = now;
    if (visible) draw(t);
    emitStep();
    raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (playing && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  emitStep(); // el paso inicial (con movimiento reducido se arranca en la respuesta, no en el 01)

  return {
    setLayout(name, cssWidth) { L = LAYOUTS[name]; bg = null; rescale(cssWidth); draw(t); },
    resize(cssWidth) { rescale(cssWidth); draw(t); },
    play() { playing = true; kick(); },
    pause() { playing = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
    isPlaying: () => playing,
    seek(x) { t = ((x % T) + T) % T; draw(t); emitStep(); },
    time: () => t,
    setClock(fn) { clock = fn; },
    setVisible(v) { visible = v; if (v) draw(t); },
    destroy() { playing = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
  };
}
