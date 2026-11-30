// Animación «Creator IA dentro de su entidad» (/sector-publico#en-su-entidad).
// Lo que no debe romperse al tocar las cifras de una composición:
//  1. ninguna tarjeta se sale del lienzo ni se pisa con otra, y lo de adentro queda dentro del perímetro;
//  2. el guion es el mismo en las dos composiciones: los mp3 de música y narración están sincronizados
//     con estos tiempos (si cambian, hay que volver a generar el audio).
import { describe, expect, it } from "vitest";
import { GRAPH, LAYOUTS, STEPS, T, stepAt, type Box } from "@/components/sector-publico/entidad-anim";

const inside = (a: Box, b: Box) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe.each(Object.values(LAYOUTS))("composición $name", (L) => {
  const canvas = { x: 0, y: 0, w: L.W, h: L.H };
  const cards = { SRC: L.SRC, CRE: L.CRE, LLM: L.LLM, LOG: L.LOG };

  it("las tarjetas caben en el lienzo y no se pisan", () => {
    const all = [...Object.values(cards), ...L.users, L.P];
    all.forEach((b) => expect(inside(b, canvas)).toBe(true));
    const flat = [...Object.values(cards), ...L.users];
    flat.forEach((a, i) => flat.slice(i + 1).forEach((b) => expect(overlap(a, b)).toBe(false)));
  });

  it("fuentes, Creator, modelo, bitácora y el grafo quedan dentro del perímetro; los usuarios, afuera", () => {
    Object.values(cards).forEach((b) => expect(inside(b, L.P)).toBe(true));
    const g = { x: L.G.cx - L.G.rx, y: L.G.cy - L.G.ry, w: 2 * L.G.rx, h: 2 * L.G.ry };
    expect(inside(g, L.P)).toBe(true);
    Object.values(cards).forEach((b) => expect(overlap(b, g)).toBe(false));
    L.users.forEach((u) => expect(overlap(u, L.P)).toBe(false));
  });
});

describe("guion compartido", () => {
  it("dura 48 s y los pasos lo cubren sin huecos", () => {
    expect(T).toBe(48);
    expect(STEPS[0][2]).toBe(0);
    expect(STEPS[STEPS.length - 1][3]).toBe(T);
    STEPS.slice(1).forEach((s, i) => expect(s[2]).toBe(STEPS[i][3]));
    expect(stepAt(21)).toBe(2);
  });

  it("el grafo sale igual que en el video (88 fragmentos, ingesta entre 0,8 y 9,2 s, recuperación desde 16,8 s)", () => {
    expect(GRAPH.nodes).toHaveLength(88);
    const t0 = GRAPH.nodes.map((n) => n.t0);
    expect(Math.min(...t0)).toBeCloseTo(0.8, 5);
    expect(Math.max(...t0)).toBeLessThan(9.2);
    const lit = GRAPH.litT.filter((v) => v < Infinity);
    expect(Math.min(...lit)).toBeCloseTo(16.8, 5);
    expect(GRAPH.nodes.filter((n) => n.label)).toHaveLength(8);
    GRAPH.nodes.forEach((n) => expect(n.nx ** 2 + n.ny ** 2).toBeLessThanOrEqual(1.0001));
  });
});
