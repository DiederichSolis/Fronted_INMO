"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { Sun, Moon, Bell, Search, RefreshCw } from "lucide-react";
import { motion } from "framer-motion";

export function Header() {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // Avoid hydration mismatch by waiting for client mounting
  useEffect(() => {
    setMounted(true);
  }, []);

  const getPageTitle = () => {
    switch (pathname) {
      case "/":
        return "Panel de Control";
      case "/reportes":
        return "Emisión de Reportes";
      case "/graficos":
        return "Visualización de Gráficas";
      case "/catalogos":
        return "Gestión de Catálogos";
      case "/censo":
        return "Registro de Censo";
      default:
        return "CensoControl";
    }
  };

  return (
    <header className="h-16 w-full bg-white/70 dark:bg-zinc-950/70 border-b border-slate-200/50 dark:border-zinc-800/50 flex items-center justify-between px-6 shrink-0 backdrop-blur-md sticky top-0 z-10">
      {/* Route Title & Breadcrumbs */}
      <div className="flex items-center gap-3">
        <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 tracking-tight">
          {getPageTitle()}
        </h2>
        <span className="h-4 w-px bg-slate-200 dark:bg-zinc-800" />
        <span className="text-[11px] text-slate-400 dark:text-zinc-500 font-medium font-mono hidden sm:inline-block">
          {pathname === "/" ? "/dashboard" : pathname}
        </span>
      </div>

      {/* Action Tray */}
      <div className="flex items-center gap-4">
        {/* Sync Status / Activity */}
        <button 
          onClick={() => window.location.reload()}
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
        </button>

        {/* Dynamic Light/Dark Mode Switcher */}
        {mounted && (
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors cursor-pointer"
          >
            {theme === "dark" ? <Sun className="w-4 h-4 text-amber-500" /> : <Moon className="w-4 h-4" />}
          </motion.button>
        )}

        {/* Divider */}
        <span className="h-5 w-px bg-slate-200 dark:bg-zinc-800" />

        {/* Profile Avatar */}
        <div className="flex items-center gap-2 cursor-pointer select-none group">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-primary to-amber-500 flex items-center justify-center text-white font-bold text-xs shadow-md shadow-primary/10">
            DS
          </div>
        </div>
      </div>
    </header>
  );
}
