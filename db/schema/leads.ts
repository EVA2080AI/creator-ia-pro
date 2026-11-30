// CRM interno mínimo: cada persona que pide hablar con un representante (formulario de
// /sector-publico, botones "Empezar ahora" de los planes, /contact y /empresas) queda aquí,
// además del correo a hola@. Se ve y se gestiona en Admin → Leads.
import { pgTable, text, timestamp, pgEnum, index } from "drizzle-orm/pg-core";

export const leadEstado = pgEnum("lead_estado", ["nuevo", "contactado", "en_conversacion", "ganado", "perdido"]);

export const lead = pgTable("lead", {
  id: text("id").primaryKey(),
  nombre: text("nombre").notNull(),
  email: text("email").notNull(),
  telefono: text("telefono"),
  entidad: text("entidad"),
  cargo: text("cargo"),
  // De dónde llegó: "sector-publico", "pricing", "contact", "empresas"…
  origen: text("origen").notNull().default("contact"),
  // Plan por el que preguntó (clave: "sector-publico", "pro", "empresarial"…), si vino de un botón.
  plan: text("plan"),
  asunto: text("asunto"),
  mensaje: text("mensaje"),
  estado: leadEstado("estado").notNull().default("nuevo"),
  // Notas internas del equipo comercial (nunca se muestran al lead).
  notas: text("notas"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (t) => [index("lead_created_idx").on(t.createdAt)]);
