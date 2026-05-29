"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ResponsiveContainer, ComposedChart, BarChart, PieChart, LineChart, AreaChart, RadarChart, FunnelChart, Treemap,
  XAxis, YAxis, Tooltip, Legend, CartesianGrid, Bar, Line, Area, Pie, Cell, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Funnel
} from "recharts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Loader2, Filter, FileDown, Activity, Users,
  Map, GraduationCap, BarChart4, Network, HelpCircle, TrendingUp
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

export default function GraficosPage() {
  const [data, setData] = useState<any[]>([]);
  const [periodos, setPeriodos] = useState<any[]>([]);
  const [escolaridades, setEscolaridades] = useState<any[]>([]);
  const [regiones, setRegiones] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  // Filters
  const [selPeriodo, setSelPeriodo] = useState("all");

  useEffect(() => {
    setMounted(true);
    Promise.all([
      api.get("/censos/reporte"),
      api.get("/catalogos/periodos"),
      api.get("/catalogos/escolaridades"),
      api.get("/catalogos/regiones")
    ])
      .then(([resRep, resPer, resEsc, resReg]) => {
        setData(resRep.data || []);
        setPeriodos(resPer.data || []);
        setEscolaridades(resEsc.data || []);
        setRegiones(resReg.data || []);
        setLoading(false);
      })
      .catch(() => {
        toast.error("Error al cargar datos para gráficas.");
        setLoading(false);
      });
  }, []);

  if (loading || !mounted) {
    return (
      <div className="h-[calc(100vh-8rem)] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-xs text-slate-500 dark:text-zinc-500 font-mono">Generando analíticas avanzadas...</p>
      </div>
    );
  }

  // 1. Filter raw censo dataset by Lustro
  const filteredData = data.filter(item => {
    if (selPeriodo === "all") return true;
    return item.hojas_censo?.id_periodo?.toString() === selPeriodo;
  });

  const CHART_COLORS = ['var(--primary)', 'var(--secondary)', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4'];

  // --- CHART 1: Composed Chart (PowerBI Style) ---
  // XAxis: País, Bars: total habitantes, Line: edad promedio
  const getComposedData = () => {
    const sums: Record<string, { sumAge: number; count: number }> = {};
    filteredData.forEach(item => {
      const name = item.hojas_censo?.comunidades?.municipios?.departamentos?.paises?.nombre || "No Asignado";
      if (!sums[name]) {
        sums[name] = { sumAge: 0, count: 0 };
      }
      sums[name].sumAge += item.edad;
      sums[name].count += 1;
    });
    return Object.keys(sums).map(k => ({
      name: k,
      "Habitantes": sums[k].count,
      "Edad Promedio": sums[k].count > 0 ? Math.round(sums[k].sumAge / sums[k].count) : 0
    })).sort((a, b) => b["Habitantes"] - a["Habitantes"]);
  };
  const dataComposed = getComposedData();

  // --- CHART 2: Radar Chart (Comparación de Regiones) ---
  // Subject: Región, Población, % Empleo, % Alfabetismo
  const getRadarData = () => {
    return regiones.map(r => {
      const regFiltered = filteredData.filter(d => d.hojas_censo?.comunidades?.municipios?.departamentos?.paises?.id_region === r.id_region);
      const total = regFiltered.length;
      const trabajaCount = regFiltered.filter(d => d.trabaja).length;
      const sabeLeerCount = regFiltered.filter(d => d.sabe_leer).length;
      return {
        subject: r.nombre,
        "Población": total * 10, // Scaled for visual comparison
        "Tasa Empleo (%)": total > 0 ? Math.round((trabajaCount / total) * 100) : 0,
        "Tasa Alfabetización (%)": total > 0 ? Math.round((sabeLeerCount / total) * 100) : 0
      };
    }).filter(d => d["Población"] > 0);
  };
  const dataRadar = getRadarData();

  // --- CHART 3: Funnel Chart (Embudo de Filtros) ---
  const getFunnelData = () => {
    const total = filteredData.length;
    const leer = filteredData.filter(d => d.sabe_leer).length;
    const trabaja = filteredData.filter(d => d.trabaja).length;
    const universitaria = filteredData.filter(d => {
      const escName = escolaridades.find(e => e.id_escolaridad === d.id_escolaridad)?.nombre || "";
      const lower = escName.toLowerCase();
      return lower.includes("universidad") || lower.includes("superior") || lower.includes("licenciatura");
    }).length;

    return [
      { value: total, name: "Total Habitantes", fill: "var(--primary)" },
      { value: leer, name: "Saben Leer/Escribir", fill: "var(--secondary)" },
      { value: trabaja, name: "Población Activa", fill: "#10B981" },
      { value: universitaria, name: "Educación Superior", fill: "#F59E0B" }
    ];
  };
  const dataFunnel = getFunnelData();

  // --- CHART 4: Doughnut Chart (Escolaridad) ---
  const getDoughnutData = () => {
    const counts: Record<string, number> = {};
    filteredData.forEach(item => {
      const name = escolaridades.find(e => e.id_escolaridad === item.id_escolaridad)?.nombre || "Sin escolaridad";
      counts[name] = (counts[name] || 0) + 1;
    });
    return Object.keys(counts).map(k => ({ name: k, value: counts[k] }));
  };
  const dataDoughnut = getDoughnutData();

  // --- CHART 5: Treemap (Jerárquico) ---
  const getTreemapData = () => {
    return regiones.map(r => {
      const regFiltered = filteredData.filter(d => d.hojas_censo?.comunidades?.municipios?.departamentos?.paises?.id_region === r.id_region);
      return {
        name: r.nombre,
        size: regFiltered.length
      };
    }).filter(d => d.size > 0);
  };
  const dataTreemap = getTreemapData();

  // --- CHART 6: Stacked Bar Chart (Hombres vs Mujeres por País) ---
  const getStackedData = () => {
    const countries: Record<string, { Hombres: number; Mujeres: number }> = {};
    filteredData.forEach(item => {
      const name = item.hojas_censo?.comunidades?.municipios?.departamentos?.paises?.nombre || "No Asignado";
      if (!countries[name]) {
        countries[name] = { Hombres: 0, Mujeres: 0 };
      }
      if (item.sexo === "Masculino") {
        countries[name].Hombres += 1;
      } else if (item.sexo === "Femenino") {
        countries[name].Mujeres += 1;
      }
    });
    return Object.keys(countries).map(k => ({
      name: k,
      "Hombres": countries[k].Hombres,
      "Mujeres": countries[k].Mujeres
    }));
  };
  const dataStacked = getStackedData();

  // --- CHART 7: Area Chart (Crecimiento Poblacional por Lustro) ---
  const getAreaGrowthData = () => {
    const counts: Record<string, number> = {};
    filteredData.forEach(item => {
      const name = periodos.find(p => p.id_periodo === item.hojas_censo?.id_periodo)?.nombre || "S/N";
      counts[name] = (counts[name] || 0) + 1;
    });
    // Order by period ID
    return periodos.map(p => ({
      name: p.nombre,
      "Población": counts[p.nombre] || 0
    })).filter(p => p["Población"] > 0);
  };
  const dataArea = getAreaGrowthData();

  // --- CHART 8: Line Chart (Edad Promedio por Lustro) ---
  const getLineAgeData = () => {
    const sums: Record<string, { sum: number; count: number }> = {};
    filteredData.forEach(item => {
      const name = periodos.find(p => p.id_periodo === item.hojas_censo?.id_periodo)?.nombre || "S/N";
      if (!sums[name]) {
        sums[name] = { sum: 0, count: 0 };
      }
      sums[name].sum += item.edad;
      sums[name].count += 1;
    });
    return periodos.map(p => ({
      name: p.nombre,
      "Edad Promedio": sums[p.nombre]?.count > 0 ? Math.round(sums[p.nombre].sum / sums[p.nombre].count) : 0
    })).filter(p => p["Edad Promedio"] > 0);
  };
  const dataLineAge = getLineAgeData();

  // --- CHART 9: Heatmap (Alfabetización por Municipio) ---
  const getHeatmapData = () => {
    const muniGroups: Record<string, { total: number; sabeLeer: number; depto: string }> = {};
    filteredData.forEach(item => {
      const muniName = item.hojas_censo?.comunidades?.municipios?.nombre || "No Asignado";
      const deptoName = item.hojas_censo?.comunidades?.municipios?.departamentos?.nombre || "";
      if (!muniGroups[muniName]) {
        muniGroups[muniName] = { total: 0, sabeLeer: 0, depto: deptoName };
      }
      muniGroups[muniName].total += 1;
      if (item.sabe_leer) {
        muniGroups[muniName].sabeLeer += 1;
      }
    });

    return Object.keys(muniGroups).map(k => {
      const g = muniGroups[k];
      const rate = g.total > 0 ? Math.round((g.sabeLeer / g.total) * 100) : 0;
      return {
        municipio: k,
        departamento: g.depto,
        total: g.total,
        sabeLeer: g.sabeLeer,
        rate
      };
    }).sort((a, b) => b.rate - a.rate);
  };
  const dataHeatmap = getHeatmapData();


  const handlePrintPDF = () => {
    toast.info("Abriendo panel de impresión...");
    setTimeout(() => {
      window.print();
    }, 150);
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12 print:p-0">

      {/* Top action header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-zinc-400 bg-clip-text text-transparent tracking-tight">
            Visualización de Gráficas
          </h1>
          <p className="text-xs md:text-sm text-slate-500 dark:text-zinc-400 mt-1">
            Gráficos estadísticos dinámicos cruzando variables del censo nacional.
          </p>
        </div>

        {/* Global Controls */}
        <div className="flex flex-wrap items-center gap-3">

          {/* Lustro Filter */}
          <div className="flex items-center gap-2 bg-white dark:bg-zinc-900/60 p-2 rounded-2xl border border-slate-200/50 dark:border-zinc-800/60 shadow-sm shrink-0">
            <Filter className="w-4 h-4 text-primary ml-1" />
            <span className="text-xs font-bold text-slate-500 dark:text-zinc-400 mr-2 uppercase tracking-wide">Lustro:</span>
            <Select value={selPeriodo} onValueChange={v => setSelPeriodo(v || "all")}>
              <SelectTrigger className="w-40 h-8 rounded-xl text-xs bg-slate-50 dark:bg-zinc-950 border-none font-semibold">
                <SelectValue placeholder="Todos los lustros" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los lustros</SelectItem>
                {periodos.map(p => (
                  <SelectItem key={p.id_periodo} value={p.id_periodo.toString()}>
                    {p.nombre} ({p.anio_inicio} - {p.anio_fin})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* PDF button */}
          <button
            onClick={handlePrintPDF}
            className="h-9 px-4 rounded-xl bg-gradient-to-r from-primary to-amber-500 hover:from-primary/95 hover:to-amber-500/95 text-xs font-bold text-white flex items-center gap-2 shadow-md shadow-primary/10 hover:shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer print-btn"
          >
            <FileDown className="w-4 h-4" /> Exportar PDF
          </button>
        </div>
      </div>

      {/* Tabs Layout */}
      <Tabs defaultValue="overview" className="w-full space-y-6">

        {/* Sliding Pill Tabs Bar */}
        <TabsList className="w-full flex flex-wrap h-auto bg-slate-100 dark:bg-zinc-900/60 border border-slate-200/50 dark:border-zinc-800/60 p-1.5 rounded-2xl gap-1 overflow-x-auto justify-start no-print">
          <TabsTrigger value="overview" className="px-4 py-2 rounded-xl text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-white transition-all duration-200 cursor-pointer">
            Resumen General
          </TabsTrigger>
          <TabsTrigger value="demographics" className="px-4 py-2 rounded-xl text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-white transition-all duration-200 cursor-pointer">
            Educación y Embudo
          </TabsTrigger>
          <TabsTrigger value="hierarchies" className="px-4 py-2 rounded-xl text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-white transition-all duration-200 cursor-pointer">
            Jerarquías
          </TabsTrigger>
          <TabsTrigger value="trends" className="px-4 py-2 rounded-xl text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-white transition-all duration-200 cursor-pointer">
            Evolución y Crecimiento
          </TabsTrigger>
        </TabsList>

        {/* Tab content wrappers */}
        <div className="mt-4">

          {/* TAB 1: OVERVIEW */}
          <TabsContent value="overview" className="space-y-6 focus-visible:outline-none">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:grid-cols-1">

              {/* Composed Chart */}
              <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-md p-4 print-full-width">
                <CardHeader className="p-2 pb-4">
                  <div className="flex items-center gap-2 text-primary">
                    <Activity className="w-4 h-4" />
                    <CardTitle className="text-base font-bold text-slate-800 dark:text-zinc-100">Gráfico Compuesto de Población y Edad</CardTitle>
                  </div>
                  <CardDescription className="text-xs">Barra: total habitantes. Línea: promedio de edad por país.</CardDescription>
                </CardHeader>
                <CardContent className="min-h-[300px] p-0">
                  {dataComposed.length === 0 ? (
                    <div className="text-center py-10 text-xs text-slate-400">Sin datos</div>
                  ) : (
                    <ResponsiveContainer width="100%" height={300}>
                      <ComposedChart data={dataComposed} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                        <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                        <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                        <Tooltip content={({ active, payload }: any) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="glass-panel p-2.5 rounded-xl border border-slate-200/50 dark:border-zinc-800 text-xs font-bold text-slate-800 dark:text-zinc-200 space-y-1">
                                <p className="font-bold border-b border-zinc-800 pb-1 mb-1">{payload[0]?.payload?.name || "País"}</p>
                                {payload[0] && <p className="text-primary">{payload[0].name}: {payload[0].value} hab.</p>}
                                {payload[1] && <p className="text-secondary">{payload[1].name}: {payload[1].value} años</p>}
                              </div>
                            );
                          }
                          return null;
                        }} />
                        <Legend wrapperStyle={{ fontSize: 10 }} />
                        <Bar dataKey="Habitantes" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={35} />
                        <Line type="monotone" dataKey="Edad Promedio" stroke="var(--secondary)" strokeWidth={3} />
                      </ComposedChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              {/* Radar Chart */}
              <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-md p-4 print-full-width">
                <CardHeader className="p-2 pb-4">
                  <div className="flex items-center gap-2 text-primary">
                    <Network className="w-4 h-4" />
                    <CardTitle className="text-base font-bold text-slate-800 dark:text-zinc-100">Radar Comparativo de Regiones</CardTitle>
                  </div>
                  <CardDescription className="text-xs">Muestra población (escalada), empleo y alfabetismo por región.</CardDescription>
                </CardHeader>
                <CardContent className="min-h-[300px] p-0 flex items-center justify-center">
                  {dataRadar.length === 0 ? (
                    <div className="text-center py-10 text-xs text-slate-400">Sin datos regionales en el censo</div>
                  ) : (
                    <ResponsiveContainer width="100%" height={300}>
                      <RadarChart cx="50%" cy="50%" outerRadius="75%" data={dataRadar}>
                        <PolarGrid stroke="rgba(var(--muted-foreground), 0.15)" />
                        <PolarAngleAxis dataKey="subject" stroke="var(--muted-foreground)" fontSize={11} />
                        <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="var(--muted-foreground)" fontSize={9} />
                        <Radar name="Población (x10)" dataKey="Población" stroke="var(--primary)" fill="var(--primary)" fillOpacity={0.2} />
                        <Radar name="Tasa Empleo (%)" dataKey="Tasa Empleo (%)" stroke="var(--secondary)" fill="var(--secondary)" fillOpacity={0.2} />
                        <Radar name="Alfabetización (%)" dataKey="Tasa Alfabetización (%)" stroke="#10B981" fill="#10B981" fillOpacity={0.2} />
                        <Legend wrapperStyle={{ fontSize: 10 }} />
                      </RadarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

            </div>
          </TabsContent>

          {/* TAB 2: DEMOGRAPHICS */}
          <TabsContent value="demographics" className="space-y-6 focus-visible:outline-none">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:grid-cols-1">

              {/* Funnel Chart */}
              <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-md p-4 print-full-width">
                <CardHeader className="p-2 pb-4">
                  <div className="flex items-center gap-2 text-primary">
                    <BarChart4 className="w-4 h-4" />
                    <CardTitle className="text-base font-bold text-slate-800 dark:text-zinc-100">Embudo de Nivel de Vida y Educación</CardTitle>
                  </div>
                  <CardDescription className="text-xs">Embudo desde habitantes totales hasta universitarios activos.</CardDescription>
                </CardHeader>
                <CardContent className="min-h-[300px] p-0 flex items-center justify-center">
                  {filteredData.length === 0 ? (
                    <div className="text-center py-10 text-xs text-slate-400">Sin datos</div>
                  ) : (
                    <ResponsiveContainer width="100%" height={260}>
                      <FunnelChart>
                        <Tooltip content={({ active, payload }: any) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="glass-panel p-2 rounded-lg border border-slate-200/50 dark:border-zinc-800 text-xs font-bold text-slate-800 dark:text-zinc-200">
                                {payload[0].name}: {payload[0].value} habitantes
                              </div>
                            );
                          }
                          return null;
                        }} />
                        <Funnel
                          data={dataFunnel}
                          dataKey="value"
                          nameKey="name"
                          isAnimationActive
                        >
                          {dataFunnel.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                          ))}
                        </Funnel>
                        <Legend wrapperStyle={{ fontSize: 10 }} />
                      </FunnelChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              {/* Doughnut Chart */}
              <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-md p-4 print-full-width">
                <CardHeader className="p-2 pb-4">
                  <div className="flex items-center gap-2 text-primary">
                    <GraduationCap className="w-4 h-4" />
                    <CardTitle className="text-base font-bold text-slate-800 dark:text-zinc-100">Distribución de Escolaridad (Dona)</CardTitle>
                  </div>
                  <CardDescription className="text-xs">Proporción por nivel de escolaridad obtenido.</CardDescription>
                </CardHeader>
                <CardContent className="min-h-[300px] p-0 flex flex-col justify-center">
                  {dataDoughnut.length === 0 ? (
                    <div className="text-center py-10 text-xs text-slate-400">Sin datos</div>
                  ) : (
                    <div className="flex flex-col sm:flex-row items-center justify-around gap-4">
                      <div className="w-full max-w-[200px]">
                        <ResponsiveContainer width="100%" height={180}>
                          <PieChart>
                            <Pie
                              data={dataDoughnut}
                              cx="50%"
                              cy="50%"
                              innerRadius={45}
                              outerRadius={70}
                              paddingAngle={3}
                              dataKey="value"
                            >
                              {dataDoughnut.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip content={({ active, payload }: any) => {
                              if (active && payload && payload.length) {
                                return (
                                  <div className="glass-panel p-2 rounded-lg border border-slate-200/50 dark:border-zinc-800 text-xs font-bold text-slate-800 dark:text-zinc-200">
                                    {payload[0].name}: {payload[0].value} hab.
                                  </div>
                                );
                              }
                              return null;
                            }} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="space-y-1.5 text-[11px] w-full max-w-[170px] p-2 bg-slate-50 dark:bg-zinc-950/20 border border-slate-100 dark:border-zinc-800/40 rounded-xl overflow-y-auto max-h-[160px] scrollbar-thin">
                        {dataDoughnut.map((item, idx) => (
                          <div key={item.name} className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 truncate">
                              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                              <span className="font-medium text-slate-500 dark:text-zinc-400 truncate">{item.name}</span>
                            </div>
                            <span className="font-extrabold text-slate-800 dark:text-zinc-200">{item.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

            </div>
          </TabsContent>

          {/* TAB 3: HIERARCHIES */}
          <TabsContent value="hierarchies" className="space-y-6 focus-visible:outline-none">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 print:grid-cols-1">

              {/* Treemap */}
              <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-md p-4 lg:col-span-7 print-full-width">
                <CardHeader className="p-2 pb-4">
                  <div className="flex items-center gap-2 text-primary">
                    <Map className="w-4 h-4" />
                    <CardTitle className="text-base font-bold text-slate-800 dark:text-zinc-100">Distribución de Población (Treemap)</CardTitle>
                  </div>
                  <CardDescription className="text-xs">Representación jerárquica de volumen poblacional por región.</CardDescription>
                </CardHeader>
                <CardContent className="min-h-[300px] p-0 flex items-center justify-center">
                  {dataTreemap.length === 0 ? (
                    <div className="text-center py-10 text-xs text-slate-400">Sin datos</div>
                  ) : (
                    <ResponsiveContainer width="100%" height={280}>
                      <Treemap
                        data={dataTreemap}
                        dataKey="size"
                        stroke="#222"
                        fill="var(--primary)"
                        content={({ root, depth, x, y, width, height, index, name }: any) => {
                          return (
                            <g>
                              <rect
                                x={x}
                                y={y}
                                width={width}
                                height={height}
                                style={{
                                  fill: CHART_COLORS[index % CHART_COLORS.length],
                                  stroke: "rgba(255,255,255,0.08)",
                                  strokeWidth: 1,
                                }}
                              />
                              {width > 40 && height > 30 && (
                                <text
                                  x={x + width / 2}
                                  y={y + height / 2}
                                  textAnchor="middle"
                                  fill="#fff"
                                  fontSize={11}
                                  fontWeight="bold"
                                >
                                  {name}
                                </text>
                              )}
                            </g>
                          );
                        }}
                      />
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              {/* Stacked Bar Chart */}
              <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-md p-4 lg:col-span-5 print-full-width">
                <CardHeader className="p-2 pb-4">
                  <div className="flex items-center gap-2 text-primary">
                    <Users className="w-4 h-4" />
                    <CardTitle className="text-base font-bold text-slate-800 dark:text-zinc-100">Hombres vs Mujeres por País</CardTitle>
                  </div>
                  <CardDescription className="text-xs">Comparativa de distribución sexual apilada.</CardDescription>
                </CardHeader>
                <CardContent className="min-h-[300px] p-0">
                  {dataStacked.length === 0 ? (
                    <div className="text-center py-10 text-xs text-slate-400">Sin datos</div>
                  ) : (
                    <ResponsiveContainer width="100%" height={280}>
                      <BarChart data={dataStacked} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                        <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                        <Tooltip cursor={{ fill: 'rgba(255, 255, 255, 0.03)' }} content={({ active, payload }: any) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="glass-panel p-2 rounded-lg border border-slate-200/50 dark:border-zinc-800 text-xs font-bold text-slate-800 dark:text-zinc-200">
                                <p className="font-bold mb-1 border-b border-zinc-800 pb-1">{payload[0]?.payload?.name || "País"}</p>
                                {payload[0] && <p className="text-primary">{payload[0].name}: {payload[0].value} hab.</p>}
                                {payload[1] && <p className="text-secondary">{payload[1].name}: {payload[1].value} hab.</p>}
                              </div>
                            );
                          }
                          return null;
                        }} />
                        <Legend wrapperStyle={{ fontSize: 10 }} />
                        <Bar dataKey="Hombres" stackId="a" fill="var(--primary)" />
                        <Bar dataKey="Mujeres" stackId="a" fill="var(--secondary)" />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

            </div>
          </TabsContent>

          {/* TAB 4: TRENDS */}
          <TabsContent value="trends" className="space-y-6 focus-visible:outline-none">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:grid-cols-1">

              {/* Area Chart */}
              <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-md p-4 print-full-width">
                <CardHeader className="p-2 pb-4">
                  <div className="flex items-center gap-2 text-primary">
                    <Activity className="w-4 h-4" />
                    <CardTitle className="text-base font-bold text-slate-800 dark:text-zinc-100">Tendencia de Crecimiento (Área)</CardTitle>
                  </div>
                  <CardDescription className="text-xs">Crecimiento de habitantes registrados a lo largo de los periodos.</CardDescription>
                </CardHeader>
                <CardContent className="min-h-[300px] p-0">
                  {dataArea.length === 0 ? (
                    <div className="text-center py-10 text-xs text-slate-400">Registra censos en distintos lustros para ver la curva</div>
                  ) : (
                    <ResponsiveContainer width="100%" height={280}>
                      <AreaChart data={dataArea} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                        <defs>
                          <linearGradient id="areaGrowGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.4} />
                            <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                        <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                        <Tooltip content={({ active, payload }: any) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="glass-panel p-2 rounded-lg border border-slate-200/50 dark:border-zinc-800 text-xs font-bold text-slate-800 dark:text-zinc-200">
                                {payload[0].name}: {payload[0].value} habitantes
                              </div>
                            );
                          }
                          return null;
                        }} />
                        <Area type="monotone" dataKey="Población" stroke="var(--primary)" strokeWidth={2.5} fillOpacity={1} fill="url(#areaGrowGrad)" />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              {/* Line Chart */}
              <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-md p-4 print-full-width">
                <CardHeader className="p-2 pb-4">
                  <div className="flex items-center gap-2 text-primary">
                    <TrendingUp className="w-4 h-4" />
                    <CardTitle className="text-base font-bold text-slate-800 dark:text-zinc-100">Edad Promedio por Lustro (Línea)</CardTitle>
                  </div>
                  <CardDescription className="text-xs">Evolución del promedio de edad entre periodos de levantamiento.</CardDescription>
                </CardHeader>
                <CardContent className="min-h-[300px] p-0">
                  {dataLineAge.length === 0 ? (
                    <div className="text-center py-10 text-xs text-slate-400">Sin datos</div>
                  ) : (
                    <ResponsiveContainer width="100%" height={280}>
                      <LineChart data={dataLineAge} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                        <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                        <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                        <Tooltip content={({ active, payload }: any) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="glass-panel p-2 rounded-lg border border-slate-200/50 dark:border-zinc-800 text-xs font-bold text-slate-800 dark:text-zinc-200">
                                {payload[0].name}: {payload[0].value} años promedio
                              </div>
                            );
                          }
                          return null;
                        }} />
                        <Line type="monotone" dataKey="Edad Promedio" stroke="var(--secondary)" strokeWidth={3} activeDot={{ r: 5 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

            </div>
          </TabsContent>

        </div>
      </Tabs>

    </div>
  );
}
