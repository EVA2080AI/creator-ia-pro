// CRM interno: lista de leads (GET) y cambio de estado / notas (PATCH). Solo admin.
// Los leads los crea /api/contact (formulario de /sector-publico, botones "Empezar ahora"…).
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "../../db/index.js";
import { requireAdmin } from "../_lib/require-admin.js";

const PATCH_SCHEMA = z.object({
  id: z.string().min(1),
  estado: z.enum(["nuevo", "contactado", "en_conversacion", "ganado", "perdido"]).optional(),
  notas: z.string().trim().max(4000).nullish(),
}).refine((v) => v.estado !== undefined || v.notas !== undefined, { message: "Nada que actualizar." });

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const admin = await requireAdmin(req, res);
  if (!admin) return;
  const db = getDb();

  if (req.method === "GET") {
    const leads = await db.select().from(schema.lead).orderBy(desc(schema.lead.createdAt)).limit(500);
    res.status(200).json({ ok: true, leads });
    return;
  }

  if (req.method === "PATCH") {
    const parsed = PATCH_SCHEMA.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ ok: false, code: "BAD_REQUEST", error: parsed.error.issues[0]?.message ?? "Datos inválidos." });
      return;
    }
    const { id, estado, notas } = parsed.data;
    const [row] = await db.update(schema.lead)
      .set({ ...(estado ? { estado } : {}), ...(notas !== undefined ? { notas: notas || null } : {}), updatedAt: new Date() })
      .where(eq(schema.lead.id, id))
      .returning();
    if (!row) {
      res.status(404).json({ ok: false, code: "NOT_FOUND", error: "Lead no encontrado." });
      return;
    }
    res.status(200).json({ ok: true, lead: row });
    return;
  }

  res.status(405).json({ ok: false, code: "METHOD_NOT_ALLOWED", error: "Método no permitido" });
}
