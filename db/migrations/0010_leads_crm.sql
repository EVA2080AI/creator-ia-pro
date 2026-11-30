CREATE TYPE "public"."lead_estado" AS ENUM('nuevo', 'contactado', 'en_conversacion', 'ganado', 'perdido');--> statement-breakpoint
CREATE TABLE "lead" (
	"id" text PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"email" text NOT NULL,
	"telefono" text,
	"entidad" text,
	"cargo" text,
	"origen" text DEFAULT 'contact' NOT NULL,
	"plan" text,
	"asunto" text,
	"mensaje" text,
	"estado" "lead_estado" DEFAULT 'nuevo' NOT NULL,
	"notas" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "lead_created_idx" ON "lead" USING btree ("created_at");