// Reproductor de «Creator IA dentro de su entidad» (/sector-publico#en-su-entidad).
// El dibujo vive en entidad-anim.ts; aquí van los controles, el audio y el responsive:
//   - escenario de menos de 820 px de ancho → composición vertical (celular, tablet en vertical);
//   - pantalla completa → horizontal o vertical según la forma de la pantalla. En iPhone, Safari
//     no deja poner un <div> en pantalla completa: se simula con una capa fija.
// Música y narración son dos mp3 de 48 s sincronizados con el guion; suena uno a la vez y el
// reloj de la animación sigue al audio mientras suena. Solo se descargan al pedirlos.
import { useCallback, useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { Maximize2, Mic, Minimize2, Pause, Play, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import { CANVAS_FONTS, LAYOUTS, STEPS, createEntidadAnim, type EntidadAnim, type LayoutName } from "./entidad-anim";

type Mode = "off" | "sound" | "narr";
type Full = "off" | "native" | "pseudo";
const AUDIO = { sound: "/sector-publico/creator-en-su-entidad.mp3", narr: "/sector-publico/creator-narracion.mp3" };
/** Ancho del escenario (px CSS) por debajo del cual se usa la composición vertical. */
export const TALL_BELOW = 820;

const fsElement = () => document.fullscreenElement ?? (document as Document & { webkitFullscreenElement?: Element }).webkitFullscreenElement ?? null;

function CtrlButton({ icon: Icon, pressed, onClick, children, className }: { icon: LucideIcon; pressed?: boolean; onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2bd68a]",
        pressed ? "border-[#2bd68a] bg-[#2bd68a] text-[#04110a]" : "border-white/15 bg-white/[0.04] text-zinc-100 hover:border-[#2bd68a]/70",
        className,
      )}
    >
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      {children}
    </button>
  );
}

export function EntidadAnimacion() {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animRef = useRef<EntidadAnim | null>(null);
  const audio = { sound: useRef<HTMLAudioElement>(null), narr: useRef<HTMLAudioElement>(null) };
  const modeRef = useRef<Mode>("off");
  const syncedRef = useRef(false); // el audio activo ya arrancó en el punto correcto
  const fullRef = useRef<Full>("off");
  const layoutRef = useRef<LayoutName | null>(null);
  const [mode, setModeState] = useState<Mode>("off");
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(0);
  const [layout, setLayout] = useState<LayoutName>("tv");
  const [full, setFullState] = useState<Full>("off");
  // en pantalla completa «Salir» se ve al entrar y al tocar o mover el puntero; luego se oculta para no tapar el aviso
  const [chrome, setChrome] = useState(true);
  const chromeTimer = useRef(0);
  const showChrome = useCallback(() => {
    setChrome(true);
    window.clearTimeout(chromeTimer.current);
    chromeTimer.current = window.setTimeout(() => setChrome(false), 2800);
  }, []);
  useEffect(() => () => window.clearTimeout(chromeTimer.current), []);

  const activeAudio = () => (modeRef.current === "off" ? null : audio[modeRef.current].current);

  const relayout = useCallback(() => {
    const st = stageRef.current, anim = animRef.current;
    if (!st || !anim) return;
    const fs = fullRef.current !== "off";
    const name: LayoutName = fs ? (window.innerWidth / window.innerHeight >= 1.15 ? "tv" : "tall") : st.clientWidth < TALL_BELOW ? "tall" : "tv";
    const L = LAYOUTS[name];
    // la vertical nunca más alta que la pantalla (tablet en vertical): mismo tope que el estilo del lienzo
    const cssW = fs || name === "tall" ? Math.min(fs ? window.innerWidth : st.clientWidth, (window.innerHeight * L.W) / L.H) : st.clientWidth;
    if (name !== layoutRef.current) { layoutRef.current = name; setLayout(name); anim.setLayout(name, cssW); }
    else anim.resize(cssW);
  }, []);

  const setFull = useCallback((f: Full) => {
    fullRef.current = f; setFullState(f);
    if (f !== "off") showChrome();
    document.body.style.overflow = f === "pseudo" ? "hidden" : "";
    requestAnimationFrame(relayout);
  }, [relayout, showChrome]);

  // montaje: motor, fuentes, visibilidad y tamaño
  useEffect(() => {
    const cv = canvasRef.current!, st = stageRef.current!;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const anim = createEntidadAnim(cv, { onStep: setStep, startAt: reduce ? 36 : 0 });
    animRef.current = anim;
    if (import.meta.env.DEV) (window as Window & { __entidad?: EntidadAnim }).__entidad = anim; // capturas de QA
    anim.setClock(() => {
      const a = activeAudio();
      return a && syncedRef.current && !a.paused && isFinite(a.currentTime) ? a.currentTime : null;
    });
    let cancelled = false, started = false;
    const fonts = document.fonts;
    (fonts ? Promise.all(CANVAS_FONTS.map((f) => fonts.load(f).catch(() => null))) : Promise.resolve()).then(() => { if (!cancelled) relayout(); });
    relayout();
    // arranca desde el principio la primera vez que se ve; fuera de pantalla no se dibuja
    const io = new IntersectionObserver(([e]) => {
      anim.setVisible(e.isIntersecting);
      if (e.isIntersecting && !started && !reduce) { started = true; anim.seek(0); anim.play(); setPlaying(true); }
    }, { threshold: 0.2 });
    io.observe(st);
    const ro = new ResizeObserver(() => relayout());
    ro.observe(st);
    const onResize = () => { if (fullRef.current !== "off") relayout(); };
    window.addEventListener("resize", onResize);
    return () => {
      cancelled = true; io.disconnect(); ro.disconnect(); window.removeEventListener("resize", onResize);
      anim.destroy(); animRef.current = null;
      Object.values(audio).forEach((r) => r.current?.pause());
      document.body.style.overflow = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [relayout]);

  // pantalla completa nativa: entrar, salir (Esc) y la capa simulada con Esc
  useEffect(() => {
    const onChange = () => {
      const native = fsElement() === stageRef.current;
      if (native) setFull("native");
      else if (fullRef.current === "native") setFull("off");
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && fullRef.current === "pseudo") setFull("off"); };
    document.addEventListener("fullscreenchange", onChange);
    document.addEventListener("webkitfullscreenchange", onChange);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      document.removeEventListener("webkitfullscreenchange", onChange);
      document.removeEventListener("keydown", onKey);
    };
  }, [setFull]);

  function seekAudio(a: HTMLAudioElement, t: number) {
    const go = () => { try { a.currentTime = t; } catch { /* aún sin datos */ } };
    if (a.readyState >= 1) go(); else a.addEventListener("loadedmetadata", go, { once: true });
  }
  function startAudio(a: HTMLAudioElement, t: number) {
    syncedRef.current = false;
    a.addEventListener("playing", () => { syncedRef.current = true; }, { once: true });
    seekAudio(a, t);
    return a.play();
  }

  const setMode = (next: Mode, fromStart: boolean) => {
    const anim = animRef.current; if (!anim) return;
    Object.values(audio).forEach((r) => r.current?.pause());
    modeRef.current = next; setModeState(next);
    const a = activeAudio();
    if (!a) return;
    if (fromStart) anim.seek(0);
    startAudio(a, anim.time()).catch(() => { modeRef.current = "off"; setModeState("off"); });
    if (!anim.isPlaying()) { anim.play(); setPlaying(true); }
  };

  const togglePlay = () => {
    const anim = animRef.current; if (!anim) return;
    const a = activeAudio();
    if (anim.isPlaying()) { anim.pause(); a?.pause(); setPlaying(false); }
    else { if (a) startAudio(a, anim.time()).catch(() => {}); anim.play(); setPlaying(true); }
  };

  const goStep = (t0: number) => {
    const anim = animRef.current; if (!anim) return;
    anim.seek(t0 + 0.01);
    const a = activeAudio();
    if (a) { syncedRef.current = false; seekAudio(a, t0 + 0.01); a.addEventListener("seeked", () => { syncedRef.current = true; }, { once: true }); }
  };

  const enterFull = () => {
    const st = stageRef.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
    if (!st) return;
    const req = st.requestFullscreen ? () => st.requestFullscreen() : st.webkitRequestFullscreen ? () => st.webkitRequestFullscreen!() : null;
    if (!req) return setFull("pseudo");
    try { Promise.resolve(req()).catch(() => setFull("pseudo")); } catch { return setFull("pseudo"); }
    // Safari en iPhone a veces acepta la llamada y no hace nada: si no entró, capa simulada
    window.setTimeout(() => { if (!fsElement() && fullRef.current === "off") setFull("pseudo"); }, 450);
  };
  const exitFull = () => {
    const d = document as Document & { webkitExitFullscreen?: () => void };
    if (fsElement()) { if (d.exitFullscreen) d.exitFullscreen().catch(() => {}); else d.webkitExitFullscreen?.(); }
    setFull("off");
  };

  const L = LAYOUTS[layout];
  const isFull = full !== "off";

  return (
    <div>
      <div
        ref={stageRef}
        className={cn(
          "relative overflow-hidden bg-[#04080f]",
          isFull
            ? "fixed inset-0 z-[100] grid place-items-center bg-black"
            : "-mx-6 border-y border-white/10 sm:mx-0 sm:rounded-2xl sm:border shadow-2xl shadow-black/40",
          // vertical en tablet: el marco abraza la animación en vez de dejar franjas a los lados
          !isFull && layout === "tall" && "sm:mx-auto sm:max-w-[var(--tall-max)]",
        )}
        style={{ "--tall-max": `${((100 * LAYOUTS.tall.W) / LAYOUTS.tall.H).toFixed(3)}svh` } as React.CSSProperties}
        onPointerMove={isFull ? showChrome : undefined}
        onPointerDown={isFull ? showChrome : undefined}
      >
        <canvas
          ref={canvasRef}
          role="img"
          aria-label="Animación ilustrativa: los documentos de la entidad se indexan en un grafo de conocimiento dentro de sus servidores; una abogada pregunta, el RAG enciende los fragmentos relevantes, el modelo local redacta la respuesta con citas, la consulta queda en la bitácora y nada sale hacia internet."
          className="block"
          style={{
            aspectRatio: `${L.W} / ${L.H}`,
            width: isFull ? `min(100vw, ${((100 * L.W) / L.H).toFixed(3)}dvh)` : layout === "tall" ? `min(100%, ${((100 * L.W) / L.H).toFixed(3)}svh)` : "100%",
            height: "auto",
            marginInline: "auto",
          }}
        />
        {isFull && (
          <button
            type="button"
            onClick={exitFull}
            className={cn(
              "absolute right-3 top-3 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-black/70 px-4 text-sm font-semibold text-zinc-100 backdrop-blur transition-opacity duration-300 hover:border-[#2bd68a] focus-visible:opacity-100",
              chrome ? "opacity-100" : "pointer-events-none opacity-0",
            )}
            style={{ top: "max(0.75rem, env(safe-area-inset-top))", right: "max(0.75rem, env(safe-area-inset-right))" }}
          >
            <Minimize2 className="h-4 w-4" aria-hidden="true" /> Salir
          </button>
        )}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
        <CtrlButton icon={playing ? Pause : Play} onClick={togglePlay}>{playing ? "Pausar" : "Reproducir"}</CtrlButton>
        <CtrlButton icon={Mic} pressed={mode === "narr"} onClick={() => setMode(mode === "narr" ? "off" : "narr", true)}>
          {mode === "narr" ? "Detener narración" : "Narración"}
        </CtrlButton>
        <CtrlButton icon={mode === "sound" ? VolumeX : Volume2} pressed={mode === "sound"} onClick={() => setMode(mode === "sound" ? "off" : "sound", false)}>
          {mode === "sound" ? "Silenciar" : "Sonido"}
        </CtrlButton>
        <CtrlButton icon={Maximize2} onClick={enterFull}>Pantalla completa</CtrlButton>
      </div>
      <div role="group" aria-label="Ir a un paso" className="-mx-6 mt-3 flex gap-2 overflow-x-auto px-6 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {STEPS.map(([n, name, t0], i) => (
          <button
            key={n}
            type="button"
            onClick={() => goStep(t0)}
            aria-pressed={i === step}
            className={cn(
              "min-h-10 shrink-0 rounded-full border px-3.5 font-mono text-xs font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2bd68a]",
              i === step ? "border-[#2bd68a] bg-[#2bd68a]/15 text-[#5be9a0]" : "border-white/10 text-zinc-400 hover:text-zinc-100",
            )}
          >
            {n} {name}
          </button>
        ))}
      </div>
      <audio ref={audio.sound} src={AUDIO.sound} preload="none" loop />
      <audio ref={audio.narr} src={AUDIO.narr} preload="none" loop />
    </div>
  );
}
