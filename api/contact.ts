// El formulario de /contact — que durante meses "Simuló envío" y tiraba el
// mensaje a la basura con un toast de éxito. Ahora manda un correo real a
// hola@creator-ia.com por Resend (la misma pieza que ya envía el reset de
// contraseña). Público a propósito: quien pregunta por los planes no tiene
// cuenta todavía. Guardas anti-bot sin base de datos: campo señuelo (website)
// que un humano no ve — si viene lleno se responde "ok" sin enviar — y los
// topes de validarContacto. Además del correo, cada solicitud queda como `lead` en la base
// (CRM interno: Admin → Leads). El lead se guarda PRIMERO: si Resend falla, no se pierde.
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { Resend } from "resend";
import { validarContacto } from "../src/lib/contact.js";
import { getDb, schema } from "../db/index.js";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
const DESTINO = "hola@creator-ia.com";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, code: "METHOD_NOT_ALLOWED", error: "Método no permitido" });
    return;
  }
  const body = (req.body ?? {}) as Record<string, unknown>;

  // Señuelo: los humanos no ven este campo; un bot que lo llena recibe un
  // "éxito" vacío y no gasta ni una llamada a Resend.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    res.status(200).json({ ok: true });
    return;
  }

  const datos = {
    name: String(body.name ?? ""),
    email: String(body.email ?? ""),
    subject: String(body.subject ?? ""),
    message: String(body.message ?? ""),
  };
  const corto = (v: unknown, max: number) => {
    const t = typeof v === "string" ? v.trim().slice(0, max) : "";
    return t || null;
  };
  const extra = {
    telefono: corto(body.telefono, 40),
    entidad: corto(body.entidad, 120),
    cargo: corto(body.cargo, 80),
    origen: corto(body.origen, 40) ?? "contact",
    plan: corto(body.plan, 40),
  };
  const problema = validarContacto(datos);
  if (problema) {
    res.status(400).json({ ok: false, code: "INVALID", error: problema });
    return;
  }

  // CRM: el lead se guarda aunque el correo falle. Si la base falla, el correo sigue siendo el respaldo.
  let guardado = false;
  try {
    await getDb().insert(schema.lead).values({
      id: crypto.randomUUID(),
      nombre: datos.name.trim(),
      email: datos.email.trim().toLowerCase(),
      asunto: datos.subject.trim(),
      mensaje: datos.message.trim(),
      ...extra,
    });
    guardado = true;
  } catch (err) {
    console.error("[contact] no se pudo guardar el lead:", err);
  }

  if (!resend) {
    if (guardado) {
      res.status(200).json({ ok: true });
      return;
    }
    // Sin RESEND_API_KEY ni base no se promete nada: la página ofrece el mailto.
    res.status(503).json({ ok: false, code: "CONTACT_DISABLED", error: "El formulario no está disponible ahora mismo." });
    return;
  }

  try {
    const { error } = await resend.emails.send({
      from: process.env.RESEND_FROM || "Creator IA Pro <onboarding@resend.dev>",
      to: DESTINO,
      replyTo: datos.email.trim(),
      subject: `[Lead] ${datos.subject.trim().slice(0, 150)}`,
      text: [
        `De: ${datos.name.trim()} <${datos.email.trim()}>`,
        extra.telefono && `Teléfono: ${extra.telefono}`,
        extra.entidad && `Entidad/empresa: ${extra.entidad}`,
        extra.plan && `Plan de interés: ${extra.plan}`,
        `Origen: ${extra.origen}`,
        "",
        datos.message.trim(),
      ].filter((l) => l !== null && l !== false && l !== undefined).join("\n"),
    });
    if (error) {
      console.error("[contact] Resend rechazó el envío:", error);
      if (guardado) { res.status(200).json({ ok: true }); return; }
      res.status(502).json({ ok: false, code: "SEND_FAILED", error: "No se pudo enviar el mensaje." });
      return;
    }
    res.status(200).json({ ok: true });
  } catch (err) {
    console.error("[contact] error al enviar:", err);
    if (guardado) { res.status(200).json({ ok: true }); return; }
    res.status(502).json({ ok: false, code: "SEND_FAILED", error: "No se pudo enviar el mensaje." });
  }
}
