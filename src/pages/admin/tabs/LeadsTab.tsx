// CRM interno: los leads que llegan por /sector-publico, los botones "Empezar ahora" de los
// planes y /contact. Estado y notas se editan aquí; la API es /api/admin/leads.
import { useEffect, useMemo, useState } from "react";
import { Loader2, Inbox, Mail, Phone, Building2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Estado = "nuevo" | "contactado" | "en_conversacion" | "ganado" | "perdido";
interface Lead {
  id: string; nombre: string; email: string; telefono: string | null; entidad: string | null; cargo: string | null;
  origen: string; plan: string | null; asunto: string | null; mensaje: string | null; estado: Estado; notas: string | null; createdAt: string;
}

const ESTADO_LABEL: Record<Estado, string> = { nuevo: "Nuevo", contactado: "Contactado", en_conversacion: "En conversación", ganado: "Ganado", perdido: "Perdido" };
const ESTADO_STYLE: Record<Estado, string> = {
  nuevo: "bg-red-50 text-red-600 border-red-100 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/30",
  contactado: "bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/30",
  en_conversacion: "bg-blue-50 text-blue-600 border-blue-100 dark:bg-blue-500/10 dark:text-blue-400 dark:border-blue-500/30",
  ganado: "bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/30",
  perdido: "bg-zinc-100 text-zinc-500 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700",
};
const ORDEN: Record<Estado, number> = { nuevo: 0, contactado: 1, en_conversacion: 2, ganado: 3, perdido: 4 };

export function LeadsTab() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filtro, setFiltro] = useState<"todos" | Estado>("todos");
  const [guardando, setGuardando] = useState<string | null>(null);
  const [borradores, setBorradores] = useState<Record<string, string>>({});

  const load = async () => {
    setLoading(true); setLoadError(null);
    try {
      const res = await fetch("/api/admin/leads", { credentials: "include" });
      const body = await res.json().catch(() => null);
      if (res.ok && body?.ok) setLeads(body.leads);
      else setLoadError(body?.error ?? "No se pudo cargar.");
    } catch { setLoadError("No se pudo cargar. Revisa tu conexión."); }
    finally { setLoading(false); }
  };
  useEffect(() => { void load(); }, []);

  const patch = async (id: string, cambios: { estado?: Estado; notas?: string }) => {
    setGuardando(id);
    try {
      const res = await fetch("/api/admin/leads", { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, ...cambios }) });
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.ok) throw new Error(body?.error ?? "");
      setLeads((p) => p.map((l) => (l.id === id ? { ...l, ...body.lead } : l)));
      if (cambios.notas !== undefined) { setBorradores((b) => { const n = { ...b }; delete n[id]; return n; }); toast.success("Nota guardada."); }
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : "No se pudo guardar.");
    } finally { setGuardando(null); }
  };

  const counts = useMemo(() => {
    const c: Record<"todos" | Estado, number> = { todos: leads.length, nuevo: 0, contactado: 0, en_conversacion: 0, ganado: 0, perdido: 0 };
    for (const l of leads) c[l.estado]++;
    return c;
  }, [leads]);
  const visibles = useMemo(
    () => leads.filter((l) => filtro === "todos" || l.estado === filtro).sort((a, b) => ORDEN[a.estado] - ORDEN[b.estado] || +new Date(b.createdAt) - +new Date(a.createdAt)),
    [leads, filtro],
  );

  if (loading) return <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>;
  if (loadError) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-border bg-card py-20 text-center">
        <p className="text-sm text-muted-foreground">No se pudieron cargar los leads: <span className="text-foreground">{loadError}</span></p>
        <button onClick={() => void load()} className="rounded-xl bg-muted px-4 py-2 text-xs font-bold text-foreground hover:bg-accent transition-all">Reintentar</button>
      </div>
    );
  }
  if (!leads.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-border bg-card py-20 text-center">
        <Inbox className="h-8 w-8 text-muted-foreground" />
        <p className="text-[13px] font-bold text-muted-foreground">Sin leads todavía. Llegan aquí desde /sector-publico y los botones «Empezar ahora».</p>
      </div>
    );
  }

  const chip = (active: boolean) => cn("rounded-full border px-3 py-1.5 text-[12px] font-bold", active ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:text-foreground");

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar leads">
        {(["todos", "nuevo", "contactado", "en_conversacion", "ganado", "perdido"] as const).map((s) => (
          <button key={s} onClick={() => setFiltro(s)} aria-pressed={filtro === s} className={chip(filtro === s)}>
            {s === "todos" ? "Todos" : ESTADO_LABEL[s]} · {counts[s]}
          </button>
        ))}
      </div>
      {!visibles.length && <p className="py-10 text-center text-[13px] font-bold text-muted-foreground">Ningún lead con ese filtro.</p>}
      {visibles.map((l) => {
        const nota = borradores[l.id] ?? l.notas ?? "";
        return (
          <div key={l.id} className="rounded-2xl border border-border bg-card p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-foreground">{l.nombre}{l.cargo ? <span className="font-medium text-muted-foreground"> · {l.cargo}</span> : null}</p>
                <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted-foreground">
                  {l.entidad && <span className="inline-flex items-center gap-1"><Building2 className="h-3 w-3" aria-hidden />{l.entidad}</span>}
                  <a href={`mailto:${l.email}`} className="inline-flex items-center gap-1 hover:text-foreground"><Mail className="h-3 w-3" aria-hidden />{l.email}</a>
                  {l.telefono && <a href={`tel:${l.telefono}`} className="inline-flex items-center gap-1 hover:text-foreground"><Phone className="h-3 w-3" aria-hidden />{l.telefono}</a>}
                </p>
                <p className="mt-1 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                  {l.origen}{l.plan ? ` · plan ${l.plan}` : ""} · {new Date(l.createdAt).toLocaleString("es-CO")}
                </p>
              </div>
              <select
                value={l.estado}
                disabled={guardando === l.id}
                onChange={(e) => void patch(l.id, { estado: e.target.value as Estado })}
                aria-label={`Estado de ${l.nombre}`}
                className={cn("shrink-0 rounded-lg border px-2 py-1 text-[11px] font-bold outline-none", ESTADO_STYLE[l.estado])}
              >
                {(Object.keys(ESTADO_LABEL) as Estado[]).map((s) => <option key={s} value={s}>{ESTADO_LABEL[s]}</option>)}
              </select>
            </div>
            {l.mensaje && <p className="whitespace-pre-wrap rounded-xl bg-muted/50 p-3 text-[12px] text-foreground/80">{l.mensaje}</p>}
            <div className="flex items-start gap-2">
              <textarea
                value={nota}
                onChange={(e) => setBorradores((b) => ({ ...b, [l.id]: e.target.value }))}
                placeholder="Notas internas (el lead no las ve)"
                aria-label={`Notas de ${l.nombre}`}
                rows={2}
                maxLength={4000}
                className="min-h-[44px] flex-1 resize-y rounded-xl border border-border bg-background px-3 py-2 text-[12px] outline-none focus:border-primary"
              />
              <button
                onClick={() => void patch(l.id, { notas: nota })}
                disabled={guardando === l.id || nota === (l.notas ?? "")}
                className="rounded-xl bg-primary px-3 py-2 text-[12px] font-bold text-primary-foreground disabled:opacity-40"
              >
                Guardar
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
