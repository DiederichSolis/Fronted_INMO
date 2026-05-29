"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  Database, 
  FilePlus, 
  ChevronLeft, 
  ChevronRight, 
  DatabaseBackup,
  UserCheck,
  BarChart3,
  PieChart
} from "lucide-react";
import { motion } from "framer-motion";

const navItems = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Censos", href: "/censo", icon: FilePlus },
  { name: "Reportes", href: "/reportes", icon: BarChart3 },
  { name: "Gráficas", href: "/graficos", icon: PieChart },
  { name: "Catálogos", href: "/catalogos", icon: Database },
];


export function Sidebar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <motion.aside
      animate={{ width: isCollapsed ? 76 : 260 }}
      transition={{ duration: 0.3, ease: [0.25, 0.1, 0.25, 1] }}
      className="hidden md:flex flex-shrink-0 flex-col h-full bg-slate-900 text-slate-100 border-r border-slate-800 dark:bg-zinc-950 dark:border-zinc-800 relative z-20 shadow-xl"
    >
      {/* Collapse Toggle Button */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className="absolute top-8 -right-3 w-6 h-6 rounded-full bg-primary text-white flex items-center justify-center border border-slate-700 hover:scale-110 active:scale-95 transition-transform z-30 shadow-md cursor-pointer"
      >
        {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
      </button>

      {/* Brand Header */}
      <div className="h-16 flex items-center px-5 border-b border-slate-800/60 dark:border-zinc-800/60 overflow-hidden shrink-0">
        <Link href="/" className="flex items-center gap-3 select-none">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-primary to-amber-500 flex items-center justify-center shadow-lg shadow-primary/20 shrink-0">
            <DatabaseBackup className="w-5 h-5 text-white" />
          </div>
          {!isCollapsed && (
            <motion.h1
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-lg font-bold bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent tracking-tight whitespace-nowrap"
            >
              Censo<span className="text-primary font-black">Control</span>
            </motion.h1>
          )}
        </Link>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto py-6 px-3 space-y-1.5 scrollbar-thin">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.name}
              href={item.href}
              className="relative flex items-center h-11 px-3.5 rounded-xl text-sm font-medium transition-colors select-none group cursor-pointer"
            >
              {/* Active Tab Indicator Backplate */}
              {isActive && (
                <motion.div
                  layoutId="sidebar-active"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  className="absolute inset-0 bg-gradient-to-r from-primary to-amber-500 rounded-xl shadow-lg shadow-primary/10 z-0"
                />
              )}

              {/* Icon & Label */}
              <div className="flex items-center gap-3 z-10 w-full">
                <item.icon 
                  className={cn(
                    "w-5 h-5 shrink-0 transition-transform duration-200 group-hover:scale-105", 
                    isActive ? "text-white" : "text-slate-400 group-hover:text-white"
                  )} 
                />
                {!isCollapsed && (
                  <motion.span
                    initial={{ opacity: 0, x: -5 }}
                    animate={{ opacity: 1, x: 0 }}
                    className={cn(
                      "font-medium whitespace-nowrap",
                      isActive ? "text-white" : "text-slate-400 group-hover:text-white"
                    )}
                  >
                    {item.name}
                  </motion.span>
                )}
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Footer Profile & Status */}
      <div className="p-4 border-t border-slate-800/60 dark:border-zinc-800/60 flex flex-col gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-800 dark:bg-zinc-800 flex items-center justify-center text-primary font-bold shadow-inner shrink-0 relative">
            <UserCheck className="w-5 h-5 text-primary" />
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-slate-900 animate-pulse" />
          </div>
          {!isCollapsed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="overflow-hidden"
            >
              <p className="text-xs font-semibold text-white whitespace-nowrap">Diederich Solís</p>
              <p className="text-[10px] text-slate-500 font-mono tracking-wider uppercase">ADMINISTRADOR</p>
            </motion.div>
          )}
        </div>
      </div>
    </motion.aside>
  );
}
