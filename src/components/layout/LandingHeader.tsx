import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Menu, X, Sparkles, Code2, Building2,
  CreditCard, BookOpen, ArrowRight, Layers, Landmark, type LucideIcon
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { cn } from "@/lib/utils";

interface NavLink {
  name: string;
  path: string;
  icon: LucideIcon;
  external?: boolean;
  badge?: string;
}

/**
 * `themed`: seguir el tema de la app (claro/oscuro). Por defecto NO, porque las páginas
 * públicas (landing, legales, ayuda) son claras siempre y una barra oscura encima de
 * una página blanca se ve rota. Lo activa /pricing, que sí es la misma página en claro
 * y en oscuro — es a donde el chat manda al usuario cuando se le acaban los créditos.
 * `cta`: reemplaza el botón "Ver Planes" por una acción propia de la página (p. ej. el
 * formulario de /sector-publico: quien compra para una entidad no busca un plan personal).
 */
export function LandingHeader({ themed = false, cta }: { themed?: boolean; cta?: { label: string; href: string } } = {}): React.ReactElement {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const NAV_LINKS: NavLink[] = [
    { name: "Basalt IA", path: "/a/basalt", icon: Code2 },
    { name: "Planes", path: "/pricing", icon: CreditCard },
    { name: "Empresas", path: "/empresas", icon: Building2 },
    // /sector-publico existía sin un solo enlace en el sitio: solo se llegaba con la URL (2026-11-30)
    { name: "Sector público", path: "/sector-publico", icon: Landmark },
    { name: "Ayuda", path: "/help", icon: BookOpen },
  ];

  const ctaClass = cn(
                "flex items-center gap-3 whitespace-nowrap px-6 py-2.5 rounded-xl bg-zinc-950 text-white text-[11px] font-black uppercase tracking-[0.2em] shadow-2xl hover:bg-black transition-all active:scale-95 group-cta italic",
                themed && "dark:border dark:border-zinc-700",
              );

  return (
    <>
      <header 
        className={cn(
          "fixed top-0 left-0 w-full z-50 transition-all duration-700 panorama-transition px-6 md:px-12",
          isScrolled 
            ? cn(
                "py-4 bg-white bg-opacity-80 backdrop-blur-xl border-b border-black border-opacity-5 shadow-[0_8px_32px_-8px_rgba(0,0,0,0.05)]",
                themed && "dark:bg-zinc-950 dark:bg-opacity-80 dark:border-white dark:border-opacity-10",
              )
            : "py-8 bg-transparent"
        )}
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3 group relative">
            <Logo className="h-8 w-auto group-hover:scale-105 transition-transform duration-500" />
            <div className="absolute -inset-x-4 -inset-y-2 bg-primary bg-opacity-5 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
          </Link>

          <nav className="hidden lg:flex items-center gap-5 xl:gap-8">
            {NAV_LINKS.map((link) => {
              const Icon = link.icon;
              if (link.external) {
                return (
                  <a
                    key={link.name}
                    href={link.path}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="whitespace-nowrap text-[13px] font-bold text-zinc-500 hover:text-primary transition-colors flex items-center gap-2 group-link"
                  >
                    <Icon className="h-4 w-4 opacity-40 group-hover-link:opacity-100 group-hover-link:animate-pulse" />
                    {link.name}
                    {link.badge && (
                      <span className="px-1.5 py-0.5 rounded-full bg-primary/10 text-primary text-[9px] font-black uppercase">
                        {link.badge}
                      </span>
                    )}
                  </a>
                );
              }
              return (
                <Link
                  key={link.name}
                  to={link.path}
                  className="whitespace-nowrap text-[13px] font-bold text-zinc-500 hover:text-primary transition-colors flex items-center gap-2 group-link"
                >
                  <Icon className="h-4 w-4 opacity-40 group-hover-link:opacity-100 group-hover-link:animate-pulse" />
                  {link.name}
                  {link.badge && (
                    <span className="px-1.5 py-0.5 rounded-full bg-primary/10 text-primary text-[9px] font-black uppercase">
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-4">
            <button 
              onClick={() => navigate("/auth")}
              className={cn(
                "hidden sm:flex items-center gap-2 text-[13px] font-black text-zinc-900 px-6 py-2.5 rounded-xl hover:bg-zinc-100 transition-all active:scale-95 italic tracking-tighter",
                themed && "dark:text-zinc-100 dark:hover:bg-zinc-900",
              )}
            >
              INGRESAR
            </button>
            {cta ? (
              <a href={cta.href} className={ctaClass}>
                {cta.label}
                <ArrowRight className="h-4 w-4 group-hover-cta:translate-x-1 transition-transform" />
              </a>
            ) : (
              <button onClick={() => navigate("/pricing")} className={ctaClass}>
                <Sparkles className="h-4 w-4 text-primary animate-pulse" />
                Ver Planes
                <ArrowRight className="h-4 w-4 group-hover-cta:translate-x-1 transition-transform" />
              </button>
            )}

            <button 
              className={cn(
                "lg:hidden p-2 text-zinc-900 border border-black border-opacity-5 rounded-xl bg-white bg-opacity-50 backdrop-blur-md",
                themed && "dark:text-zinc-100 dark:border-white dark:border-opacity-10 dark:bg-zinc-900 dark:bg-opacity-60",
              )}
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className={cn(
                "lg:hidden absolute top-full left-0 w-full bg-white border-b border-zinc-100 p-8 flex flex-col gap-6 shadow-2xl",
                themed && "dark:bg-zinc-950 dark:border-zinc-800",
              )}
            >
              {NAV_LINKS.map((link) => {
                const Icon = link.icon;
                return (
                  <Link 
                    key={link.name}
                    to={link.path}
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={cn(
                      "text-lg font-black text-zinc-900 flex items-center justify-between group",
                      themed && "dark:text-zinc-100",
                    )}
                  >
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-xl bg-zinc-950 flex items-center justify-center text-white shadow-xl">
                        <Icon className="h-5 w-5" />
                      </div>
                      {link.name}
                    </div>
                    <ArrowRight className="h-5 w-5 opacity-0 group-hover:opacity-100 transition-all text-primary" />
                  </Link>
                );
              })}
              <hr className={cn("border-zinc-100", themed && "dark:border-zinc-800")} />
              <button
                onClick={() => navigate("/auth?mode=signup")}
                className="w-full py-4 bg-zinc-950 text-white rounded-2xl font-black uppercase tracking-widest italic"
              >
                Comenzar Ahora
              </button>
              <button
                onClick={() => navigate("/auth")}
                className="w-full py-3 text-center text-[13px] font-bold text-zinc-500"
              >
                ¿Ya tienes cuenta? Ingresar
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
