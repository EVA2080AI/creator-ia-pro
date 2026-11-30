// Aplica SOLO la migración 0010 (tabla `lead`, CRM interno). Aditiva e idempotente.
//   node --env-file=.env.local scripts/apply-0010-leads.mjs
import { neon } from "@neondatabase/serverless";
const sql = neon(process.env.DATABASE_URL);
await sql`DO $$ BEGIN CREATE TYPE "public"."lead_estado" AS ENUM('nuevo','contactado','en_conversacion','ganado','perdido'); EXCEPTION WHEN duplicate_object THEN NULL; END $$`;
await sql`CREATE TABLE IF NOT EXISTS "lead" ("id" text PRIMARY KEY NOT NULL,"nombre" text NOT NULL,"email" text NOT NULL,"telefono" text,"entidad" text,"cargo" text,"origen" text DEFAULT 'contact' NOT NULL,"plan" text,"asunto" text,"mensaje" text,"estado" "lead_estado" DEFAULT 'nuevo' NOT NULL,"notas" text,"created_at" timestamp DEFAULT now() NOT NULL,"updated_at" timestamp DEFAULT now() NOT NULL)`;
await sql`CREATE INDEX IF NOT EXISTS "lead_created_idx" ON "lead" USING btree ("created_at")`;
const [{ n }] = await sql`SELECT count(*)::int AS n FROM information_schema.columns WHERE table_name='lead'`;
console.log(n === 14 ? "tabla lead lista" : `columnas: ${n}`);
