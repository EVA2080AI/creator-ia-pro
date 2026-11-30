// El chat ofrece las herramientas de SECOP SOLO al Experto Licitaciones, y las ejecuta de verdad.
// Sin red ni base: sesión, créditos y OpenRouter simulados (mismo molde que chat-free-fallback).
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LICITACIONES_PROMPT } from "../../api/_lib/system-assistants";

vi.mock("../../api/_lib/session.js", () => ({
  getSessionUser: async () => ({ userId: "u1", email: "persona@example.com" }),
  getProfile: async () => ({ subscriptionTier: "free", creditsBalance: 0 }),
}));
vi.mock("../../api/_lib/credits.js", () => ({
  spendCredits: vi.fn().mockResolvedValue(10), refundCredits: vi.fn(), consumeFreeMessage: vi.fn().mockResolvedValue(1), logSpend: vi.fn(),
  FREE_DAILY_MESSAGE_LIMIT: 30, PAID_PLAN_DAILY_MESSAGE_LIMIT: 150, FREE_LIMIT_EXEMPT_EMAILS: new Set<string>(),
}));
vi.mock("../../db/index.js", () => ({ getDb: () => { throw new Error("la prueba no debe tocar la base"); }, schema: {} }));
vi.mock("../../api/_lib/userData.js", () => ({ getUserProjects: vi.fn(), getUserAssets: vi.fn(), getUserUsage: vi.fn() }));

import handler from "../../api/ai/chat";

const FREE = "nvidia/nemotron-3.5-super-vl:free";
const sse = (...deltas: unknown[]) => new Response(deltas.map((d) => `data: ${JSON.stringify({ choices: [d] })}\n\n`).join("") + "data: [DONE]\n\n", { status: 200, headers: { "Content-Type": "text/event-stream" } });

async function send(body: Record<string, unknown>) {
  const out = { text: "" };
  const res = { writableEnded: false, status() { return res; }, setHeader() {}, json() { res.writableEnded = true; }, write(c: string) { out.text += c; return true; }, end() { res.writableEnded = true; } };
  await handler({ method: "POST", body: { model: FREE, messages: [{ role: "user", content: "busca vigilancia" }], ...body }, on: () => {} } as never, res as never);
  return out;
}

describe("chat: herramientas de SECOP", () => {
  const modeloVio: { tools: string[]; system: string }[] = [];
  let secopLlamado = 0;

  beforeEach(() => {
    process.env.OPENROUTER_API_KEY = "sk-prueba";
    delete process.env.TAVILY_API_KEY;
    modeloVio.length = 0;
    secopLlamado = 0;
    vi.stubGlobal("fetch", vi.fn(async (url: string, init: { body: string }) => {
      if (String(url).includes("datos.gov.co")) {
        secopLlamado++;
        return new Response(JSON.stringify([{ id_del_proceso: "CO1.REQ.1", id_del_portafolio: "CO1.BDOS.2", entidad: "MUNICIPIO X", nombre_del_procedimiento: "VIGILANCIA", precio_base: "100", estado_de_apertura_del_proceso: "Abierto" }]), { status: 200 });
      }
      const b = JSON.parse(init.body) as { tools?: { function: { name: string } }[]; messages: { role: string; content: string }[] };
      modeloVio.push({ tools: (b.tools ?? []).map((t) => t.function.name), system: b.messages[0]?.content ?? "" });
      // Primera vuelta con herramientas: el modelo pide buscar. Después: responde.
      const pidioHerramienta = b.messages.some((m) => m.role === "tool");
      if (!pidioHerramienta && b.tools?.some((t) => t.function.name === "buscar_procesos_secop")) {
        return sse({ index: 0, delta: { tool_calls: [{ index: 0, id: "c1", type: "function", function: { name: "buscar_procesos_secop", arguments: '{"texto":"vigilancia"}' } }] } }, { index: 0, delta: {}, finish_reason: "tool_calls" });
      }
      return sse({ index: 0, delta: { content: "listo" } }, { index: 0, delta: {}, finish_reason: "stop" });
    }));
  });

  it("el Experto Licitaciones recibe las herramientas, la nota del servidor, y la búsqueda se ejecuta", async () => {
    const r = await send({ systemPrompt: LICITACIONES_PROMPT });
    expect(modeloVio[0].tools).toEqual(expect.arrayContaining(["buscar_procesos_secop", "listar_documentos_proceso"]));
    expect(modeloVio[0].system).toContain("BÚSQUEDA EN SECOP");
    expect(secopLlamado).toBe(1);
    expect(r.text).toContain("buscar_procesos_secop"); // evento de actividad para la interfaz
    expect(r.text).toContain("listo");
  });

  it("cualquier otro chat NO recibe las herramientas de SECOP", async () => {
    await send({ systemPrompt: "Eres un asistente de marketing." });
    expect(modeloVio[0].tools.some((t) => t.includes("secop") || t === "listar_documentos_proceso")).toBe(false);
    expect(modeloVio[0].system).not.toContain("BÚSQUEDA EN SECOP");
    expect(secopLlamado).toBe(0);
  });
});
