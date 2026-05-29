"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  PieChart, Pie, Cell, 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer 
} from "recharts";
import { 
  Loader2, Users, Home as HomeIcon, MapPin, 
  User, UserCheck, GraduationCap, ArrowUpRight,
  Calendar, FileText, Plus, ListFilter, Eye, ChevronRight
} from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, 
  DialogDescription, DialogFooter 
} from "@/components/ui/dialog";
import { motion } from "framer-motion";
import Link from "next/link";

export default function HomePage() {
  const [data, setData] = useState<any[]>([]);
  const [escolaridades, setEscolaridades] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Dynamic cascading lists for the filter panel
  const [regiones, setRegiones] = useState<any[]>([]);
  const [paisesList, setPaisesList] = useState<any[]>([]);
  const [deptosList, setDeptosList] = useState<any[]>([]);
  const [municipiosList, setMunicipiosList] = useState<any[]>([]);
  const [comunidadesList, setComunidadesList] = useState<any[]>([]);
  const [periodos, setPeriodos] = useState<any[]>([]);

  // Filter Selection States
  const [selRegion, setSelRegion] = useState("all");
  const [selPais, setSelPais] = useState("all");
  const [selDepto, setSelDepto] = useState("all");
  const [selMunicipio, setSelMunicipio] = useState("all");
  const [selComunidad, setSelComunidad] = useState("all");
  const [selPeriodo, setSelPeriodo] = useState("all");

  // Selected sheet for details view
  const [selectedHoja, setSelectedHoja] = useState<any | null>(null);

  useEffect(() => {
    Promise.all([
      api.get("/censos/reporte"),
      api.get("/catalogos/escolaridades"),
      api.get("/catalogos/periodos"),
      api.get("/catalogos/regiones")
    ])
      .then(([resRep, resEsc, resPer, resReg]) => {
        setData(resRep.data || []);
        setEscolaridades(resEsc.data || []);
        setPeriodos(resPer.data || []);
        setRegiones(resReg.data || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  // Cascading select list effects
  useEffect(() => {
    if (selRegion && selRegion !== "all") {
      api.get(`/catalogos/paises/${selRegion}`).then(res => {
        setPaisesList(res.data || []);
        setSelPais("all");
        setSelDepto("all");
        setSelMunicipio("all");
        setSelComunidad("all");
      }).catch(() => setPaisesList([]));
    } else {
      setPaisesList([]);
      setSelPais("all");
      setSelDepto("all");
      setSelMunicipio("all");
      setSelComunidad("all");
    }
  }, [selRegion]);

  useEffect(() => {
    if (selPais && selPais !== "all") {
      api.get(`/catalogos/departamentos/${selPais}`).then(res => {
        setDeptosList(res.data || []);
        setSelDepto("all");
        setSelMunicipio("all");
        setSelComunidad("all");
      }).catch(() => setDeptosList([]));
    } else {
      setDeptosList([]);
      setSelDepto("all");
      setSelMunicipio("all");
      setSelComunidad("all");
    }
  }, [selPais]);

  useEffect(() => {
    if (selDepto && selDepto !== "all") {
      api.get(`/catalogos/municipios/${selDepto}`).then(res => {
        setMunicipiosList(res.data || []);
        setSelMunicipio("all");
        setSelComunidad("all");
      }).catch(() => setMunicipiosList([]));
    } else {
      setMunicipiosList([]);
      setSelMunicipio("all");
      setSelComunidad("all");
    }
  }, [selDepto]);

  useEffect(() => {
    if (selMunicipio && selMunicipio !== "all") {
      api.get(`/catalogos/comunidades/${selMunicipio}`).then(res => {
        setComunidadesList(res.data || []);
        setSelComunidad("all");
      }).catch(() => setComunidadesList([]));
    } else {
      setComunidadesList([]);
      setSelComunidad("all");
    }
  }, [selMunicipio]);

  if (loading) {
    return (
      <div className="h-[calc(100vh-8rem)] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-xs text-slate-500 dark:text-zinc-500 font-mono">Cargando métricas de censo...</p>
      </div>
    );
  }

  // KPIs Calculations
  const totalHabitantes = data.length;

  const uniqueHojas = new Map();
  data.forEach(d => {
    if (d.id_hoja_censo && d.hojas_censo) {
      uniqueHojas.set(d.id_hoja_censo, d.hojas_censo);
    }
  });
  const totalFamilias = uniqueHojas.size;

  const totalComunidades = new Set(
    data.map(d => d.hojas_censo?.id_comunidad).filter(Boolean)
  ).size;

  const promedioEdad = totalHabitantes > 0 
    ? Math.round(data.reduce((sum, d) => sum + d.edad, 0) / totalHabitantes) 
    : 0;

  const hombresCount = data.filter(d => d.sexo === "Masculino").length;
  const mujeresCount = data.filter(d => d.sexo === "Femenino").length;
  const pctHombres = totalHabitantes > 0 ? Math.round((hombresCount / totalHabitantes) * 100) : 0;
  const pctMujeres = totalHabitantes > 0 ? Math.round((mujeresCount / totalHabitantes) * 100) : 0;

  // Average schooling (Mode)
  const escCounts = data.reduce((acc, curr) => {
    const escName = escolaridades.find(e => e.id_escolaridad === curr.id_escolaridad)?.nombre || "Sin escolaridad";
    acc[escName] = (acc[escName] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  let escolaridadPromedio = "Ninguno";
  let maxCount = 0;
  Object.keys(escCounts).forEach(k => {
    if (escCounts[k] > maxCount) {
      maxCount = escCounts[k];
      escolaridadPromedio = k;
    }
  });

  // Recharts regions data
  const regionMap = data.reduce((acc, curr) => {
    const reg = curr.hojas_censo?.comunidades?.municipios?.departamentos?.paises?.regiones?.nombre || "No Asignada"; 
    acc[reg] = (acc[reg] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  const dataRegion = Object.keys(regionMap).map(k => ({ name: k, total: regionMap[k] }));

  // Recharts sex data
  const generoMap = data.reduce((acc, curr) => {
    acc[curr.sexo] = (acc[curr.sexo] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  const dataGenero = Object.keys(generoMap).map(k => ({ name: k, value: generoMap[k] }));
  const COLORS_SEXO = ['var(--primary)', 'var(--secondary)', '#10B981'];

  // Filtered sheets feed based on cascading selectors
  const getFilteredHojas = () => {
    const filtered = data.filter(item => {
      if (selPeriodo !== "all" && item.hojas_censo?.id_periodo?.toString() !== selPeriodo) {
        return false;
      }
      if (selRegion !== "all" && item.hojas_censo?.comunidades?.municipios?.departamentos?.paises?.id_region?.toString() !== selRegion) {
        return false;
      }
      if (selPais !== "all" && item.hojas_censo?.comunidades?.municipios?.departamentos?.id_pais?.toString() !== selPais) {
        return false;
      }
      if (selDepto !== "all" && item.hojas_censo?.comunidades?.municipios?.id_departamento?.toString() !== selDepto) {
        return false;
      }
      if (selMunicipio !== "all" && item.hojas_censo?.comunidades?.id_municipio?.toString() !== selMunicipio) {
        return false;
      }
      if (selComunidad !== "all" && item.hojas_censo?.id_comunidad?.toString() !== selComunidad) {
        return false;
      }
      return true;
    });

    const uniqueHojasMap = new Map();
    filtered.forEach(d => {
      if (d.id_hoja_censo && d.hojas_censo) {
        uniqueHojasMap.set(d.id_hoja_censo, d.hojas_censo);
      }
    });

    return Array.from(uniqueHojasMap.values()).map(h => ({
      id_hoja_censo: h.id_hoja_censo,
      codigo: h.codigo_hoja || "CENSO-S/N",
      comunidad: h.comunidades?.nombre || "Comunidad Central",
      fecha: h.fecha_censo || new Date().toISOString().split('T')[0],
      habitantes: h.cantidad_habitantes || 0,
      observaciones: h.observaciones || "",
      hojaOriginal: h
    }));
  };

  const filteredHojas = getFilteredHojas();

  // Calculations for selected sheet detailed modal
  const inhabitantsOfHoja = selectedHoja ? data.filter(d => d.id_hoja_censo === selectedHoja.id_hoja_censo) : [];
  const sheetTotalHab = inhabitantsOfHoja.length;
  const sheetPromEdad = sheetTotalHab > 0 
    ? Math.round(inhabitantsOfHoja.reduce((sum, h) => sum + h.edad, 0) / sheetTotalHab) 
    : 0;
  const sheetHombresCount = inhabitantsOfHoja.filter(h => h.sexo === "Masculino").length;
  const sheetPctHombres = sheetTotalHab > 0 
    ? Math.round((sheetHombresCount / sheetTotalHab) * 100) 
    : 0;
  const sheetPctMujeres = sheetTotalHab > 0 ? 100 - sheetPctHombres : 0;
  const sheetSabenLeerCount = inhabitantsOfHoja.filter(h => h.sabe_leer).length;
  const sheetPctAlfabetismo = sheetTotalHab > 0 
    ? Math.round((sheetSabenLeerCount / sheetTotalHab) * 100) 
    : 0;

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.05 }
    }
  } as const;

  const itemVariants = {
    hidden: { opacity: 0, y: 12 },
    show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 120, damping: 15 } }
  } as const;

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-8 max-w-7xl mx-auto pb-12"
    >
      {/* Welcome Banner */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-zinc-400 bg-clip-text text-transparent tracking-tight">
            ¡Hola de nuevo, Diederich! 👋
          </h1>
          <p className="text-xs md:text-sm text-slate-500 dark:text-zinc-400 mt-1">
            Aquí tienes un resumen de la información recolectada del censo actual.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/censo" className="h-9 px-4 rounded-xl bg-gradient-to-r from-primary to-amber-500 hover:from-primary/95 hover:to-amber-500/95 text-xs font-semibold text-white flex items-center gap-2 shadow-md shadow-primary/10 hover:shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer">
            <Plus className="w-3.5 h-3.5" />
            Nuevo Registro
          </Link>
        </div>
      </motion.div>

      {/* Grid de KPIs - 7 Columns on Large Screens */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-4">
        
        {/* Total habitantes */}
        <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-sm relative overflow-hidden glow-card group hover:border-slate-300 dark:hover:border-zinc-700 transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 pt-4 px-4">
            <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wide">Población</span>
            <Users className="w-3.5 h-3.5 text-blue-500" />
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">{totalHabitantes}</h3>
            <p className="text-[9px] text-slate-400 dark:text-zinc-500 mt-1">Habitantes totales</p>
          </CardContent>
        </Card>

        {/* Total familias */}
        <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-sm relative overflow-hidden glow-card group hover:border-slate-300 dark:hover:border-zinc-700 transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 pt-4 px-4">
            <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wide">Familias</span>
            <HomeIcon className="w-3.5 h-3.5 text-primary" />
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">{totalFamilias}</h3>
            <p className="text-[9px] text-slate-400 dark:text-zinc-500 mt-1">Hojas de censo</p>
          </CardContent>
        </Card>

        {/* Total comunidades */}
        <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-sm relative overflow-hidden glow-card group hover:border-slate-300 dark:hover:border-zinc-700 transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 pt-4 px-4">
            <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wide">Comunidades</span>
            <MapPin className="w-3.5 h-3.5 text-emerald-500" />
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">{totalComunidades}</h3>
            <p className="text-[9px] text-slate-400 dark:text-zinc-500 mt-1">Sectores censados</p>
          </CardContent>
        </Card>

        {/* Promedio edad */}
        <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-sm relative overflow-hidden glow-card group hover:border-slate-300 dark:hover:border-zinc-700 transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 pt-4 px-4">
            <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wide">Prom. Edad</span>
            <UserCheck className="w-3.5 h-3.5 text-indigo-500" />
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">{promedioEdad} <span className="text-[10px] font-normal">años</span></h3>
            <p className="text-[9px] text-slate-400 dark:text-zinc-500 mt-1">Edad media</p>
          </CardContent>
        </Card>

        {/* % Hombres */}
        <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-sm relative overflow-hidden glow-card group hover:border-slate-300 dark:hover:border-zinc-700 transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 pt-4 px-4">
            <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wide">% Hombres</span>
            <User className="w-3.5 h-3.5 text-amber-500" />
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">{pctHombres}%</h3>
            <p className="text-[9px] text-slate-400 dark:text-zinc-500 mt-1">Población masculina</p>
          </CardContent>
        </Card>

        {/* % Mujeres */}
        <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-sm relative overflow-hidden glow-card group hover:border-slate-300 dark:hover:border-zinc-700 transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 pt-4 px-4">
            <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wide">% Mujeres</span>
            <User className="w-3.5 h-3.5 text-pink-500" />
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <h3 className="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">{pctMujeres}%</h3>
            <p className="text-[9px] text-slate-400 dark:text-zinc-500 mt-1">Población femenina</p>
          </CardContent>
        </Card>

        {/* Escolaridad promedio */}
        <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-sm relative overflow-hidden glow-card group hover:border-slate-300 dark:hover:border-zinc-700 transition-all duration-300">
          <CardHeader className="flex flex-row items-center justify-between pb-1.5 pt-4 px-4">
            <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wide">Escolaridad</span>
            <GraduationCap className="w-3.5 h-3.5 text-violet-500" />
          </CardHeader>
          <CardContent className="px-4 pb-4">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white tracking-tight truncate mt-1">{escolaridadPromedio}</h3>
            <p className="text-[9px] text-slate-400 dark:text-zinc-500 mt-1">Nivel predominante</p>
          </CardContent>
        </Card>

      </motion.div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Region Bar Chart */}
        <motion.div variants={itemVariants} className="lg:col-span-8">
          <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-sm h-full">
            <CardHeader className="pb-4">
              <div>
                <CardTitle className="text-base font-bold text-slate-800 dark:text-zinc-100">Distribución por Región</CardTitle>
                <CardDescription className="text-[11px]">Número total de habitantes censados agrupados por región geográfica</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="min-h-[300px]">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={dataRegion} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="barOrange" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--primary)" stopOpacity={1} />
                      <stop offset="100%" stopColor="var(--primary)" stopOpacity={0.6} />
                    </linearGradient>
                  </defs>
                  <XAxis 
                    dataKey="name" 
                    stroke="var(--muted-foreground)" 
                    fontSize={11} 
                    tickLine={false} 
                    axisLine={false} 
                    dy={10}
                  />
                  <YAxis 
                    stroke="var(--muted-foreground)" 
                    fontSize={11} 
                    tickLine={false} 
                    axisLine={false} 
                    dx={-10}
                  />
                  <Tooltip cursor={{ fill: 'rgba(var(--primary-foreground), 0.04)' }} content={({ active, payload }: any) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="glass-panel p-2.5 rounded-xl border border-slate-200/50 dark:border-zinc-800 text-xs shadow-xl text-slate-800 dark:text-zinc-200 font-bold">
                          {payload[0].name}: {payload[0].value} hab.
                        </div>
                      );
                    }
                    return null;
                  }} />
                  <Bar 
                    dataKey="total" 
                    fill="url(#barOrange)" 
                    radius={[6, 6, 0, 0]} 
                    maxBarSize={45}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* Sex Pie Chart */}
        <motion.div variants={itemVariants} className="lg:col-span-4">
          <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-sm h-full flex flex-col justify-between">
            <CardHeader className="pb-2">
              <CardTitle className="text-base font-bold text-slate-800 dark:text-zinc-100">Distribución por Sexo</CardTitle>
              <CardDescription className="text-[11px]">Desglose porcentual de sexo en habitantes censados</CardDescription>
            </CardHeader>
            <CardContent className="flex-1 flex flex-col justify-center min-h-[250px]">
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie 
                    data={dataGenero} 
                    cx="50%" 
                    cy="50%" 
                    innerRadius={55} 
                    outerRadius={75} 
                    paddingAngle={4} 
                    dataKey="value"
                  >
                    {dataGenero.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS_SEXO[index % COLORS_SEXO.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    content={({ active, payload }: any) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="glass-panel p-2 text-xs border border-slate-200/50 dark:border-zinc-800/80 rounded-lg shadow-md text-slate-800 dark:text-zinc-100 font-bold">
                            {payload[0].name}: {payload[0].value} hab.
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>

              {/* Legends */}
              <div className="grid grid-cols-2 gap-3 mt-4 px-2">
                {dataGenero.map((item, idx) => {
                  const percentage = totalHabitantes > 0 ? Math.round((item.value / totalHabitantes) * 100) : 0;
                  return (
                    <div key={item.name} className="flex flex-col p-2 bg-slate-50 dark:bg-zinc-800/30 rounded-xl border border-slate-100 dark:border-zinc-800/40">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: idx === 0 ? 'var(--primary)' : 'var(--secondary)' }} />
                        <span className="text-[10px] font-semibold text-slate-500 dark:text-zinc-400">{item.name}</span>
                      </div>
                      <span className="text-xs font-extrabold mt-1 text-slate-900 dark:text-white">{item.value} <span className="text-[9px] text-slate-400 font-normal">({percentage}%)</span></span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </motion.div>

      </div>

      {/* Recent Registrations List (Full 12 columns) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        <motion.div variants={itemVariants} className="lg:col-span-12">
          <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-bold text-slate-800 dark:text-zinc-100">Registros Recientes</CardTitle>
              <CardDescription className="text-[11px]">Lista de hojas de censo ingresadas al sistema filtradas por jerarquía territorial</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              
              {/* Filter Panel inside CardContent */}
              <div className="p-4 bg-slate-50/50 dark:bg-zinc-950/20 border border-slate-200/50 dark:border-zinc-800/60 rounded-xl space-y-3">
                <div className="flex items-center gap-2 text-primary text-xs font-bold">
                  <ListFilter className="w-4 h-4" />
                  <span>Filtrar registros por ubicación y lustro</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                  
                  {/* Región */}
                  <Select value={selRegion} onValueChange={v => setSelRegion(v || "all")}>
                    <SelectTrigger className="h-8 rounded-lg text-[10px] bg-white dark:bg-zinc-950 border-slate-200/50 dark:border-zinc-800/80 font-medium">
                      <SelectValue placeholder="Región" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas las regiones</SelectItem>
                      {regiones.map(r => <SelectItem key={r.id_region} value={r.id_region.toString()}>{r.nombre}</SelectItem>)}
                    </SelectContent>
                  </Select>

                  {/* País */}
                  <Select value={selPais} onValueChange={v => setSelPais(v || "all")} disabled={selRegion === "all" || paisesList.length === 0}>
                    <SelectTrigger className="h-8 rounded-lg text-[10px] bg-white dark:bg-zinc-950 border-slate-200/50 dark:border-zinc-800/80 font-medium">
                      <SelectValue placeholder="País" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos los países</SelectItem>
                      {paisesList.map(p => <SelectItem key={p.id_pais} value={p.id_pais.toString()}>{p.nombre}</SelectItem>)}
                    </SelectContent>
                  </Select>

                  {/* Departamento */}
                  <Select value={selDepto} onValueChange={v => setSelDepto(v || "all")} disabled={selPais === "all" || deptosList.length === 0}>
                    <SelectTrigger className="h-8 rounded-lg text-[10px] bg-white dark:bg-zinc-950 border-slate-200/50 dark:border-zinc-800/80 font-medium">
                      <SelectValue placeholder="Departamento" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos los deptos</SelectItem>
                      {deptosList.map(d => <SelectItem key={d.id_departamento} value={d.id_departamento.toString()}>{d.nombre}</SelectItem>)}
                    </SelectContent>
                  </Select>

                  {/* Municipio */}
                  <Select value={selMunicipio} onValueChange={v => setSelMunicipio(v || "all")} disabled={selDepto === "all" || municipiosList.length === 0}>
                    <SelectTrigger className="h-8 rounded-lg text-[10px] bg-white dark:bg-zinc-950 border-slate-200/50 dark:border-zinc-800/80 font-medium">
                      <SelectValue placeholder="Municipio" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos los munis</SelectItem>
                      {municipiosList.map(m => <SelectItem key={m.id_municipio} value={m.id_municipio.toString()}>{m.nombre}</SelectItem>)}
                    </SelectContent>
                  </Select>

                  {/* Comunidad */}
                  <Select value={selComunidad} onValueChange={v => setSelComunidad(v || "all")} disabled={selMunicipio === "all" || comunidadesList.length === 0}>
                    <SelectTrigger className="h-8 rounded-lg text-[10px] bg-white dark:bg-zinc-950 border-slate-200/50 dark:border-zinc-800/80 font-medium">
                      <SelectValue placeholder="Comunidad" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas las comunidades</SelectItem>
                      {comunidadesList.map(c => <SelectItem key={c.id_comunidad} value={c.id_comunidad.toString()}>{c.nombre}</SelectItem>)}
                    </SelectContent>
                  </Select>

                  {/* Lustro */}
                  <Select value={selPeriodo} onValueChange={v => setSelPeriodo(v || "all")}>
                    <SelectTrigger className="h-8 rounded-lg text-[10px] bg-white dark:bg-zinc-950 border-slate-200/50 dark:border-zinc-800/80 font-medium">
                      <SelectValue placeholder="Lustro" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos los lustros</SelectItem>
                      {periodos.map(p => (
                        <SelectItem key={p.id_periodo} value={p.id_periodo.toString()}>
                          {p.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                </div>
              </div>

              <div className="divide-y divide-slate-100 dark:divide-zinc-800/50 max-h-[380px] overflow-y-auto pr-2 scrollbar-thin">
                {filteredHojas.length === 0 ? (
                  <div className="text-center py-10 text-xs text-slate-400 dark:text-zinc-500 font-medium">
                    No hay hojas de censo que coincidan con los filtros aplicados.
                  </div>
                ) : (
                  filteredHojas.map((reg, i) => (
                    <div key={i} className="flex items-center justify-between py-3 hover:bg-slate-50/50 dark:hover:bg-zinc-800/20 px-2 rounded-xl transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-primary/10 dark:bg-primary/5 text-primary flex items-center justify-center font-bold text-xs select-none">
                          {reg.codigo.substring(0, 3)}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-slate-800 dark:text-zinc-200">{reg.codigo}</p>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-zinc-400 mt-0.5">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            <span>{reg.comunidad}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-6">
                        <div className="text-right hidden sm:block">
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-500 dark:text-zinc-400">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            <span>{reg.fecha}</span>
                          </div>
                        </div>
                        <div className="px-3 py-1 rounded-full bg-slate-100 dark:bg-zinc-800 text-[10px] font-bold text-slate-700 dark:text-zinc-300">
                          {reg.habitantes} hab.
                        </div>

                        <button
                          onClick={() => setSelectedHoja(reg)}
                          className="h-8 px-3 rounded-lg bg-slate-100 hover:bg-primary hover:text-white dark:bg-zinc-800 dark:hover:bg-primary text-slate-600 dark:text-zinc-300 font-bold text-[10px] flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Ver</span>
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Dialog for Sheet Inhabitants Detail */}
      {selectedHoja && (
        <Dialog open={!!selectedHoja} onOpenChange={(open) => { if (!open) setSelectedHoja(null); }}>
          <DialogContent className="sm:max-w-2xl bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 rounded-2xl shadow-2xl p-6">
            <DialogHeader className="pb-3 border-b border-slate-100 dark:border-zinc-800/50">
              <div className="flex items-center gap-2 text-primary">
                <FileText className="w-5 h-5" />
                <DialogTitle className="text-base font-extrabold text-slate-900 dark:text-zinc-100">
                  Detalle de la Hoja de Censo: {selectedHoja.codigo}
                </DialogTitle>
              </div>
              <DialogDescription className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                Información registrada de ubicación, métricas consolidadas y miembros censados.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-5 mt-2">
              {/* Geographic Breadcrumbs and Info */}
              <div className="p-3 bg-slate-50 dark:bg-zinc-950/40 border border-slate-100 dark:border-zinc-800/40 rounded-xl space-y-2">
                <div className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                  Ubicación Geográfica
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-700 dark:text-zinc-300 font-semibold">
                  <span>{selectedHoja.hojaOriginal?.comunidades?.municipios?.departamentos?.paises?.regiones?.nombre || "N/A"}</span>
                  <ChevronRight className="w-3 h-3 text-slate-400" />
                  <span>{selectedHoja.hojaOriginal?.comunidades?.municipios?.departamentos?.paises?.nombre || "N/A"}</span>
                  <ChevronRight className="w-3 h-3 text-slate-400" />
                  <span>{selectedHoja.hojaOriginal?.comunidades?.municipios?.departamentos?.nombre || "N/A"}</span>
                  <ChevronRight className="w-3 h-3 text-slate-400" />
                  <span>{selectedHoja.hojaOriginal?.comunidades?.municipios?.nombre || "N/A"}</span>
                  <ChevronRight className="w-3 h-3 text-slate-400" />
                  <span className="text-primary">{selectedHoja.comunidad}</span>
                </div>
              </div>

              {/* Census Metadata */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-slate-50 dark:bg-zinc-950/20 border border-slate-100 dark:border-zinc-800/40 rounded-xl">
                  <span className="text-[9px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider block">Periodo / Lustro</span>
                  <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 mt-1 block">
                    {periodos.find(p => p.id_periodo === selectedHoja.hojaOriginal?.id_periodo)?.nombre || "N/A"}
                  </span>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-zinc-950/20 border border-slate-100 dark:border-zinc-800/40 rounded-xl">
                  <span className="text-[9px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider block">Fecha del Censo</span>
                  <span className="text-xs font-bold text-slate-800 dark:text-zinc-200 mt-1 block">
                    {selectedHoja.fecha}
                  </span>
                </div>
              </div>

              {/* aggregate stats */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-slate-50 dark:bg-zinc-950/30 border border-slate-100 dark:border-zinc-800/40 rounded-xl text-center">
                  <span className="text-[9px] text-slate-400 dark:text-zinc-500 font-bold uppercase tracking-wider">Habitantes</span>
                  <h4 className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">{sheetTotalHab}</h4>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-zinc-950/30 border border-slate-100 dark:border-zinc-800/40 rounded-xl text-center">
                  <span className="text-[9px] text-slate-400 dark:text-zinc-500 font-bold uppercase tracking-wider">Prom. Edad</span>
                  <h4 className="text-lg font-extrabold text-slate-900 dark:text-white mt-0.5">{sheetPromEdad} años</h4>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-zinc-950/30 border border-slate-100 dark:border-zinc-800/40 rounded-xl text-center">
                  <span className="text-[9px] text-slate-400 dark:text-zinc-500 font-bold uppercase tracking-wider">Alfabetismo</span>
                  <h4 className="text-lg font-extrabold text-emerald-500 dark:text-emerald-400 mt-0.5">{sheetPctAlfabetismo}%</h4>
                </div>
              </div>

              {/* Gender ratio bar */}
              <div className="space-y-1.5 p-3 bg-slate-50 dark:bg-zinc-950/20 border border-slate-100 dark:border-zinc-800/40 rounded-xl">
                <div className="flex justify-between text-[10px] font-bold text-slate-500 dark:text-zinc-400">
                  <span>Hombres: {sheetHombresCount} ({sheetPctHombres}%)</span>
                  <span>Mujeres: {sheetTotalHab - sheetHombresCount} ({sheetPctMujeres}%)</span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-zinc-850 h-2.5 rounded-full overflow-hidden flex">
                  <div className="bg-primary h-full transition-all duration-300" style={{ width: `${sheetPctHombres}%` }} />
                  <div className="bg-secondary h-full transition-all duration-300" style={{ width: `${sheetPctMujeres}%` }} />
                </div>
              </div>

              {/* Inhabitants List */}
              <div className="space-y-2">
                <div className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">
                  Habitantes en la Hoja
                </div>
                <div className="rounded-xl border border-slate-200/50 dark:border-zinc-800/80 overflow-hidden bg-slate-50/10 dark:bg-zinc-950/10 max-h-[180px] overflow-y-auto scrollbar-thin">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-zinc-900 border-b border-slate-200/50 dark:border-zinc-800 font-bold text-slate-500 dark:text-zinc-400">
                        <th className="py-2 px-3">#</th>
                        <th className="py-2 px-3">Edad</th>
                        <th className="py-2 px-3">Sexo</th>
                        <th className="py-2 px-3">Escolaridad</th>
                        <th className="py-2 px-3 text-center">Alfabeto</th>
                        <th className="py-2 px-3 text-center">Trabaja</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/50 text-slate-700 dark:text-zinc-300">
                      {inhabitantsOfHoja.map((hab, idx) => {
                        const escName = escolaridades.find(e => e.id_escolaridad === hab.id_escolaridad)?.nombre || "Ninguna";
                        return (
                          <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/10">
                            <td className="py-2 px-3 text-slate-400 font-mono">{idx + 1}</td>
                            <td className="py-2 px-3 font-bold text-slate-800 dark:text-zinc-200">{hab.edad} años</td>
                            <td className="py-2 px-3">{hab.sexo}</td>
                            <td className="py-2 px-3">{escName}</td>
                            <td className="py-2 px-3 text-center">
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${hab.sabe_leer ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400" : "bg-red-100 text-red-750 dark:bg-red-950/30 dark:text-red-400"}`}>
                                {hab.sabe_leer ? "Sí" : "No"}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-center">
                              <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${hab.trabaja ? "bg-blue-100 text-blue-750 dark:bg-blue-950/30 dark:text-blue-400" : "bg-amber-100 text-amber-700 dark:bg-amber-950/30 dark:text-amber-400"}`}>
                                {hab.trabaja ? "Sí" : "No"}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Observaciones */}
              {selectedHoja.observaciones && (
                <div className="p-3 bg-amber-500/5 border border-amber-500/10 rounded-xl text-xs">
                  <span className="font-bold text-amber-600 dark:text-amber-400">Observaciones:</span>
                  <p className="text-slate-650 dark:text-zinc-400 mt-0.5 font-medium">{selectedHoja.observaciones}</p>
                </div>
              )}
            </div>

            <DialogFooter className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800/40">
              <button
                onClick={() => setSelectedHoja(null)}
                className="w-full sm:w-auto h-9 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-white font-bold text-xs transition-all cursor-pointer"
              >
                Cerrar Detalle
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

    </motion.div>
  );
}
