"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  PieChart, Pie,
  AreaChart, Area,
  LineChart, Line,
  ComposedChart, Legend, CartesianGrid
} from "recharts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Label } from "@/components/ui/label";
import { 
  Loader2, Filter, ChevronRight, RefreshCw, BarChart4, 
  MapPin, UserSquare2, BookOpen, Briefcase, HelpCircle,
  SlidersHorizontal, Activity, TrendingUp, GraduationCap, Users
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";

export default function ReportesPage() {
  const [data, setData] = useState<any[]>([]);
  const [periodos, setPeriodos] = useState<any[]>([]);
  const [escolaridades, setEscolaridades] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Dynamic cascading lists for the filter panel
  const [regiones, setRegiones] = useState<any[]>([]);
  const [paisesList, setPaisesList] = useState<any[]>([]);
  const [deptosList, setDeptosList] = useState<any[]>([]);
  const [municipiosList, setMunicipiosList] = useState<any[]>([]);
  const [comunidadesList, setComunidadesList] = useState<any[]>([]);

  // Filter Selection States
  const [selRegion, setSelRegion] = useState("all");
  const [selPais, setSelPais] = useState("all");
  const [selDepto, setSelDepto] = useState("all");
  const [selMunicipio, setSelMunicipio] = useState("all");
  const [selComunidad, setSelComunidad] = useState("all");
  const [selPeriodo, setSelPeriodo] = useState("all");
  const [dataType, setDataType] = useState<"edad" | "sexo" | "escolaridad" | "habitantes" | "familias">("habitantes");

  // Chart switchers
  const [pieQuality, setPieQuality] = useState<"sexo" | "escolaridad">("sexo");
  const [barDimension, setBarDimension] = useState<"pais" | "depto" | "escolaridad-muni">("pais");

  // Drill-down Chart state
  const [chartType, setChartType] = useState<"bar" | "pie" | "area" | "line">("bar");
  const [drillLevel, setDrillLevel] = useState<"region" | "pais" | "departamento" | "municipio" | "comunidad">("region");
  const [activeRegion, setActiveRegion] = useState<{ id: number; name: string } | null>(null);
  const [activePais, setActivePais] = useState<{ id: number; name: string } | null>(null);
  const [activeDepto, setActiveDepto] = useState<{ id: number; name: string } | null>(null);
  const [activeMunicipio, setActiveMunicipio] = useState<{ id: number; name: string } | null>(null);

  // Fetch report data and static catalogs
  const loadAll = () => {
    setLoading(true);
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
        toast.error("Error al cargar los datos de reporte.");
        setLoading(false);
      });
  };

  useEffect(() => {
    loadAll();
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

  // 1. FILTER CENSUS DATA BY SELECTED CONTROLS
  const getFilteredData = () => {
    return data.filter(item => {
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
  };

  const filteredCensoData = getFilteredData();

  // Helper: Get geographic values
  const getGeoDetails = (item: any, level: string) => {
    const hoja = item.hojas_censo;
    if (!hoja) return { id: null, name: "Sin Hoja" };

    const comunidad = hoja.comunidades;
    if (!comunidad) return { id: null, name: "Sin Comunidad" };

    const municipio = comunidad.municipios;
    if (!municipio) return { id: null, name: "Sin Municipio" };

    const depto = municipio.departamentos;
    if (!depto) return { id: null, name: "Sin Depto" };

    const pais = depto.paises;
    if (!pais) return { id: null, name: "Sin País" };

    const region = pais.regiones;
    if (!region) return { id: null, name: "Sin Región" };

    switch (level) {
      case "region":
        return { id: region.id_region, name: region.nombre };
      case "pais":
        return { id: pais.id_pais, name: pais.nombre };
      case "departamento":
        return { id: depto.id_departamento, name: depto.nombre };
      case "municipio":
        return { id: municipio.id_municipio, name: municipio.nombre };
      case "comunidad":
        return { id: comunidad.id_comunidad, name: comunidad.nombre };
      default:
        return { id: null, name: "Desconocido" };
    }
  };

  // 2. TABULAR REPORT CALCULATION
  const getTabularRows = () => {
    const groups: Record<string, {
      region: string;
      pais: string;
      depto: string;
      muni: string;
      comunidad: string;
      habitantes: number;
      hombres: number;
      mujeres: number;
      familias: Set<number>;
      edades: number[];
      escolaridadesList: number[];
    }> = {};

    filteredCensoData.forEach(item => {
      const hoj = item.hojas_censo;
      if (!hoj) return;
      const com = hoj.comunidades;
      const mun = com?.municipios;
      const dep = mun?.departamentos;
      const pai = dep?.paises;
      const reg = pai?.regiones;

      const regName = reg?.nombre || "No Asignada";
      const paiName = pai?.nombre || "No Asignado";
      const depName = dep?.nombre || "No Asignado";
      const munName = mun?.nombre || "No Asignado";
      const comName = com?.nombre || "No Asignada";

      // Group key is determined by how far the user has selected geography
      let key = "";
      if (selRegion === "all") {
        key = `${regName} - ${paiName}`;
      } else if (selPais === "all") {
        key = `${paiName} - ${depName}`;
      } else if (selDepto === "all") {
        key = `${depName} - ${munName}`;
      } else if (selMunicipio === "all") {
        key = `${munName} - ${comName}`;
      } else {
        key = comName;
      }

      if (!groups[key]) {
        groups[key] = {
          region: regName,
          pais: paiName,
          depto: depName,
          muni: munName,
          comunidad: comName,
          habitantes: 0,
          hombres: 0,
          mujeres: 0,
          familias: new Set<number>(),
          edades: [],
          escolaridadesList: []
        };
      }

      const g = groups[key];
      g.habitantes++;
      if (item.sexo === "Masculino") g.hombres++;
      if (item.sexo === "Femenino") g.mujeres++;
      if (item.id_hoja_censo) g.familias.add(item.id_hoja_censo);
      if (typeof item.edad === "number") g.edades.push(item.edad);
      if (item.id_escolaridad) g.escolaridadesList.push(item.id_escolaridad);
    });

    return Object.keys(groups).map(key => {
      const g = groups[key];
      const avgAge = g.edades.length > 0 ? Math.round(g.edades.reduce((a, b) => a + b, 0) / g.edades.length) : 0;
      
      // Schooling Mode
      const escCount: Record<number, number> = {};
      g.escolaridadesList.forEach(id => {
        escCount[id] = (escCount[id] || 0) + 1;
      });
      let maxId = 0;
      let maxC = 0;
      Object.keys(escCount).forEach(idStr => {
        const id = parseInt(idStr);
        if (escCount[id] > maxC) {
          maxC = escCount[id];
          maxId = id;
        }
      });
      const escName = escolaridades.find(e => e.id_escolaridad === maxId)?.nombre || "Ninguno";

      return {
        key,
        region: g.region,
        pais: g.pais,
        depto: g.depto,
        muni: g.muni,
        comunidad: g.comunidad,
        habitantes: g.habitantes,
        hombres: g.hombres,
        mujeres: g.mujeres,
        familias: g.familias.size,
        escolaridadPromedio: escName,
        edadPromedio: avgAge
      };
    }).sort((a, b) => b.habitantes - a.habitantes);
  };

  const tabularRows = getTabularRows();

  // 3. DRILL-DOWN CHART CALCULATION
  const getChartData = () => {
    let drillFiltered = filteredCensoData;

    // Apply drill-down chart navigation states
    if (drillLevel === "pais" && activeRegion) {
      drillFiltered = filteredCensoData.filter(d => getGeoDetails(d, "region").id === activeRegion.id);
    } else if (drillLevel === "departamento" && activePais) {
      drillFiltered = filteredCensoData.filter(d => getGeoDetails(d, "pais").id === activePais.id);
    } else if (drillLevel === "municipio" && activeDepto) {
      drillFiltered = filteredCensoData.filter(d => getGeoDetails(d, "departamento").id === activeDepto.id);
    } else if (drillLevel === "comunidad" && activeMunicipio) {
      drillFiltered = filteredCensoData.filter(d => getGeoDetails(d, "municipio").id === activeMunicipio.id);
    }

    const counts: Record<string, { id: number; name: string; count: number }> = {};
    drillFiltered.forEach(item => {
      const geo = getGeoDetails(item, drillLevel);
      if (!geo.id) return;
      if (!counts[geo.name]) {
        counts[geo.name] = { id: geo.id, name: geo.name, count: 0 };
      }
      counts[geo.name].count++;
    });

    return Object.values(counts).sort((a, b) => b.count - a.count);
  };

  const chartData = getChartData();
  const COLORS = ['var(--primary)', 'var(--secondary)', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4'];

  const handleChartClick = (entry: any) => {
    if (!entry) return;
    const clickedItem = entry.activePayload?.[0]?.payload || entry;
    if (!clickedItem || !clickedItem.id) return;

    if (drillLevel === "region") {
      setActiveRegion({ id: clickedItem.id, name: clickedItem.name });
      setDrillLevel("pais");
    } else if (drillLevel === "pais") {
      setActivePais({ id: clickedItem.id, name: clickedItem.name });
      setDrillLevel("departamento");
    } else if (drillLevel === "departamento") {
      setActiveDepto({ id: clickedItem.id, name: clickedItem.name });
      setDrillLevel("municipio");
    } else if (drillLevel === "municipio") {
      setActiveMunicipio({ id: clickedItem.id, name: clickedItem.name });
      setDrillLevel("comunidad");
    }
  };

  const resetDrillTo = (target: "region" | "pais" | "departamento" | "municipio") => {
    if (target === "region") {
      setActiveRegion(null);
      setActivePais(null);
      setActiveDepto(null);
      setActiveMunicipio(null);
      setDrillLevel("region");
    } else if (target === "pais") {
      setActivePais(null);
      setActiveDepto(null);
      setActiveMunicipio(null);
      setDrillLevel("pais");
    } else if (target === "departamento") {
      setActiveDepto(null);
      setActiveMunicipio(null);
      setDrillLevel("departamento");
    } else if (target === "municipio") {
      setActiveMunicipio(null);
      setDrillLevel("municipio");
    }
  };

  // 4. COMPLEMENTARY QUALITY CHARTS CALCULATIONS
  // A. Pie Chart (Sexo vs Escolaridad)
  const getPieData = () => {
    if (pieQuality === "sexo") {
      const counts = { Masculino: 0, Femenino: 0, Otro: 0 };
      filteredCensoData.forEach(item => {
        if (item.sexo === "Masculino") counts.Masculino++;
        else if (item.sexo === "Femenino") counts.Femenino++;
        else if (item.sexo === "Otro") counts.Otro++;
      });
      return Object.keys(counts).map(k => ({
        name: k,
        value: counts[k as keyof typeof counts]
      })).filter(d => d.value > 0);
    } else {
      const counts: Record<string, number> = {};
      filteredCensoData.forEach(item => {
        const name = escolaridades.find(e => e.id_escolaridad === item.id_escolaridad)?.nombre || "Sin escolaridad";
        counts[name] = (counts[name] || 0) + 1;
      });
      return Object.keys(counts).map(k => ({
        name: k,
        value: counts[k]
      }));
    }
  };
  const dataPie = getPieData();

  // B. Bar Chart (Habitantes por país vs depto vs Escolaridad por municipio)
  const getBarData = () => {
    if (barDimension === "pais") {
      const sums: Record<string, number> = {};
      filteredCensoData.forEach(item => {
        const name = item.hojas_censo?.comunidades?.municipios?.departamentos?.paises?.nombre || "No Asignado";
        sums[name] = (sums[name] || 0) + 1;
      });
      return Object.keys(sums).map(k => ({ name: k, value: sums[k] }));
    } else if (barDimension === "depto") {
      const sums: Record<string, number> = {};
      filteredCensoData.forEach(item => {
        const name = item.hojas_censo?.comunidades?.municipios?.departamentos?.nombre || "No Asignado";
        sums[name] = (sums[name] || 0) + 1;
      });
      return Object.keys(sums).map(k => ({ name: k, value: sums[k] }));
    } else {
      // Escolaridad por municipio (Habitantes escolarizados)
      const sums: Record<string, number> = {};
      filteredCensoData.forEach(item => {
        const esc = escolaridades.find(e => e.id_escolaridad === item.id_escolaridad);
        const hasEsc = esc && esc.nombre && !esc.nombre.toLowerCase().includes("ningun") && !esc.nombre.toLowerCase().includes("sin");
        if (hasEsc) {
          const name = item.hojas_censo?.comunidades?.municipios?.nombre || "No Asignado";
          sums[name] = (sums[name] || 0) + 1;
        }
      });
      return Object.keys(sums).map(k => ({ name: k, value: sums[k] }));
    }
  };
  const dataBar = getBarData();

  // C. Line Chart (Evolución por lustro)
  const getLineData = () => {
    const counts: Record<string, number> = {};
    filteredCensoData.forEach(item => {
      const name = periodos.find(p => p.id_periodo === item.hojas_censo?.id_periodo)?.nombre || "S/N";
      counts[name] = (counts[name] || 0) + 1;
    });
    return periodos.map(p => ({
      name: p.nombre,
      "Habitantes": counts[p.nombre] || 0
    })).filter(p => p["Habitantes"] > 0);
  };
  const dataLine = getLineData();

  // D. Composed Chart (Población y Alfabetismo por País)
  const getAlfabetismoPaisData = () => {
    const countryMap: Record<string, { total: number; sabeLeer: number }> = {};
    filteredCensoData.forEach(item => {
      const paisName = item.hojas_censo?.comunidades?.municipios?.departamentos?.paises?.nombre || "No Asignado";
      if (!countryMap[paisName]) {
        countryMap[paisName] = { total: 0, sabeLeer: 0 };
      }
      countryMap[paisName].total++;
      if (item.sabe_leer) {
        countryMap[paisName].sabeLeer++;
      }
    });
    return Object.keys(countryMap).map(k => ({
      name: k,
      "Población": countryMap[k].total,
      "Tasa Alfabetización (%)": countryMap[k].total > 0 ? Math.round((countryMap[k].sabeLeer / countryMap[k].total) * 100) : 0
    })).sort((a, b) => b["Población"] - a["Población"]);
  };

  const dataAlfabetismo = getAlfabetismoPaisData();
  const CHART_COLORS = ['var(--primary)', 'var(--secondary)', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4'];

  if (loading) {
    return (
      <div className="h-[calc(100vh-8rem)] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-xs text-slate-500 dark:text-zinc-500 font-mono">Compilando reportes y censos...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Top Title Banner */}
      <div>
        <h1 className="text-2xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-zinc-400 bg-clip-text text-transparent tracking-tight">
          Emisión de Reportes Avanzados
        </h1>
        <p className="text-xs md:text-sm text-slate-500 dark:text-zinc-400 mt-1">
          Filtra jerárquicamente por ubicaciones y cualidades del censo nacional para emitir reportes tabulares y gráficos interactivos.
        </p>
      </div>

      {/* 1. PANEL DE FILTROS DE CONSULTA */}
      <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-md">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2 text-primary">
            <Filter className="w-5 h-5" />
            <CardTitle className="text-base font-bold text-slate-800 dark:text-zinc-100">Filtros de Consulta del Censo</CardTitle>
          </div>
          <CardDescription className="text-xs">
            Selecciona la jerarquía territorial, el periodo y la métrica de interés para filtrar los reportes en tiempo real.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-4">
            
            {/* Región */}
            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wide">Región</Label>
              <Select value={selRegion} onValueChange={v => setSelRegion(v || "all")}>
                <SelectTrigger className="w-full h-9 rounded-xl text-xs bg-slate-50 dark:bg-zinc-950 border-slate-200/50 dark:border-zinc-800">
                  <SelectValue placeholder="Todas las regiones" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las regiones</SelectItem>
                  {regiones.map(r => <SelectItem key={r.id_region} value={r.id_region.toString()}>{r.nombre}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {/* País */}
            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wide">País</Label>
              <Select value={selPais} onValueChange={v => setSelPais(v || "all")} disabled={selRegion === "all" || paisesList.length === 0}>
                <SelectTrigger className="w-full h-9 rounded-xl text-xs bg-slate-50 dark:bg-zinc-950 border-slate-200/50 dark:border-zinc-800">
                  <SelectValue placeholder="Todos los países" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los países</SelectItem>
                  {paisesList.map(p => <SelectItem key={p.id_pais} value={p.id_pais.toString()}>{p.nombre}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {/* Departamento */}
            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wide">Departamento</Label>
              <Select value={selDepto} onValueChange={v => setSelDepto(v || "all")} disabled={selPais === "all" || deptosList.length === 0}>
                <SelectTrigger className="w-full h-9 rounded-xl text-xs bg-slate-50 dark:bg-zinc-950 border-slate-200/50 dark:border-zinc-800">
                  <SelectValue placeholder="Todos los deptos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los deptos</SelectItem>
                  {deptosList.map(d => <SelectItem key={d.id_departamento} value={d.id_departamento.toString()}>{d.nombre}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {/* Municipio */}
            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wide">Municipio</Label>
              <Select value={selMunicipio} onValueChange={v => setSelMunicipio(v || "all")} disabled={selDepto === "all" || municipiosList.length === 0}>
                <SelectTrigger className="w-full h-9 rounded-xl text-xs bg-slate-50 dark:bg-zinc-950 border-slate-200/50 dark:border-zinc-800">
                  <SelectValue placeholder="Todos los municipios" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los municipios</SelectItem>
                  {municipiosList.map(m => <SelectItem key={m.id_municipio} value={m.id_municipio.toString()}>{m.nombre}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {/* Comunidad */}
            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wide">Comunidad</Label>
              <Select value={selComunidad} onValueChange={v => setSelComunidad(v || "all")} disabled={selMunicipio === "all" || comunidadesList.length === 0}>
                <SelectTrigger className="w-full h-9 rounded-xl text-xs bg-slate-50 dark:bg-zinc-950 border-slate-200/50 dark:border-zinc-800">
                  <SelectValue placeholder="Todas las comunidades" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las comunidades</SelectItem>
                  {comunidadesList.map(c => <SelectItem key={c.id_comunidad} value={c.id_comunidad.toString()}>{c.nombre}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {/* Lustro / Año */}
            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wide">Lustro (Año)</Label>
              <Select value={selPeriodo} onValueChange={v => setSelPeriodo(v || "all")}>
                <SelectTrigger className="w-full h-9 rounded-xl text-xs bg-slate-50 dark:bg-zinc-950 border-none font-semibold">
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

            {/* Tipo de Dato */}
            <div className="space-y-1.5">
              <Label className="text-[10px] font-bold text-primary uppercase tracking-wide">Tipo de Dato</Label>
              <Select value={dataType} onValueChange={(v: any) => setDataType(v || "habitantes")}>
                <SelectTrigger className="w-full h-9 rounded-xl text-xs bg-slate-50 dark:bg-zinc-950 border border-primary/20 font-bold text-primary">
                  <SelectValue placeholder="Tipo de dato" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="habitantes">Número de habitantes</SelectItem>
                  <SelectItem value="familias">Cantidad de familias</SelectItem>
                  <SelectItem value="sexo">Sexo (M vs F)</SelectItem>
                  <SelectItem value="escolaridad">Escolaridad</SelectItem>
                  <SelectItem value="edad">Edad Promedio</SelectItem>
                </SelectContent>
              </Select>
            </div>

          </div>
        </CardContent>
      </Card>

      {/* SECTION B: JERARQUIA DRILL-DOWN GRAPH (technical requirement D) */}
      <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-md">
        <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4">
          <div>
            <div className="flex items-center gap-2 text-primary">
              <BarChart4 className="w-5 h-5" />
              <CardTitle className="text-base font-bold text-slate-900 dark:text-zinc-100">Gráfico de Jerarquía Poblacional (Drill-Down)</CardTitle>
            </div>
            <CardDescription className="text-xs">Haz clic en las barras o secciones para sumergirte en la estructura. Usa la barra para volver.</CardDescription>
          </div>

          {/* Chart Controls */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Estilo:</span>
            <Select value={chartType} onValueChange={(v: any) => setChartType(v || "bar")}>
              <SelectTrigger className="h-8 w-28 rounded-xl text-xs bg-slate-50 dark:bg-zinc-900 border-slate-200/50 dark:border-zinc-800">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="bar">Barras</SelectItem>
                <SelectItem value="pie">Pastel</SelectItem>
                <SelectItem value="area">Área</SelectItem>
                <SelectItem value="line">Líneas</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          
          {/* Breadcrumbs for Hierarchy level navigation */}
          <div className="flex items-center flex-wrap gap-1 px-3 py-2 bg-slate-50 dark:bg-zinc-950/40 border border-slate-200/40 dark:border-zinc-800/50 rounded-xl text-xs select-none">
            <span 
              onClick={() => resetDrillTo("region")}
              className={`cursor-pointer font-bold transition-colors ${drillLevel === "region" ? "text-primary" : "text-slate-500 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-200"}`}
            >
              Regiones
            </span>

            {activeRegion && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span 
                  onClick={() => resetDrillTo("pais")}
                  className={`cursor-pointer font-bold transition-colors ${drillLevel === "pais" ? "text-primary" : "text-slate-500 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-200"}`}
                >
                  {activeRegion.name}
                </span>
              </>
            )}

            {activePais && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span 
                  onClick={() => resetDrillTo("departamento")}
                  className={`cursor-pointer font-bold transition-colors ${drillLevel === "departamento" ? "text-primary" : "text-slate-500 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-200"}`}
                >
                  {activePais.name}
                </span>
              </>
            )}

            {activeDepto && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span 
                  onClick={() => resetDrillTo("municipio")}
                  className={`cursor-pointer font-bold transition-colors ${drillLevel === "municipio" ? "text-primary" : "text-slate-500 hover:text-slate-700 dark:text-zinc-400 dark:hover:text-zinc-200"}`}
                >
                  {activeDepto.name}
                </span>
              </>
            )}

            {activeMunicipio && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                <span className="font-bold text-primary">{activeMunicipio.name}</span>
              </>
            )}
          </div>

          {/* Chart Rendering Container */}
          <div className="h-[300px] w-full relative flex items-center justify-center">
            {chartData.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-400 dark:text-zinc-500">
                No hay habitantes registrados en esta jerarquía para el lustro seleccionado.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                {chartType === "bar" ? (
                  <BarChart data={chartData} onClick={handleChartClick} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="drillOrange" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--primary)" />
                        <stop offset="100%" stopColor="#F59E0B" />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} dy={8} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} dx={-8} />
                    <Tooltip cursor={{ fill: 'rgba(255, 255, 255, 0.03)' }} content={({ active, payload }: any) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="glass-panel p-2.5 rounded-xl border border-slate-200/50 dark:border-zinc-800 text-xs shadow-xl text-slate-800 dark:text-zinc-200 font-bold">
                            {payload[0].name}: {payload[0].value} hab.
                            {drillLevel !== "comunidad" && <p className="text-[9px] font-normal text-slate-400 mt-0.5">Haz clic para profundizar</p>}
                          </div>
                        );
                      }
                      return null;
                    }} />
                    <Bar dataKey="count" fill="url(#drillOrange)" radius={[6, 6, 0, 0]} maxBarSize={50} style={{ cursor: drillLevel !== "comunidad" ? "pointer" : "default" }}>
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                ) : chartType === "pie" ? (
                  <PieChart>
                    <Pie 
                      data={chartData} 
                      cx="50%" 
                      cy="50%" 
                      innerRadius={60} 
                      outerRadius={95} 
                      paddingAngle={3} 
                      dataKey="count"
                      nameKey="name"
                      onClick={handleChartClick}
                      style={{ cursor: drillLevel !== "comunidad" ? "pointer" : "default" }}
                    >
                      {chartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip content={({ active, payload }: any) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="glass-panel p-2.5 rounded-xl border border-slate-200/50 dark:border-zinc-800 text-xs shadow-xl text-slate-800 dark:text-zinc-200 font-bold">
                            {payload[0].name}: {payload[0].value} hab.
                            {drillLevel !== "comunidad" && <p className="text-[9px] font-normal text-slate-400 mt-0.5">Haz clic para profundizar</p>}
                          </div>
                        );
                      }
                      return null;
                    }} />
                  </PieChart>
                ) : chartType === "area" ? (
                  <AreaChart data={chartData} onClick={handleChartClick} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="areaColor" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.4} />
                        <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} dy={8} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} dx={-8} />
                    <Tooltip content={({ active, payload }: any) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="glass-panel p-2.5 rounded-xl border border-slate-200/50 dark:border-zinc-800 text-xs shadow-xl text-slate-800 dark:text-zinc-200 font-bold">
                            {payload[0].name}: {payload[0].value} hab.
                          </div>
                        );
                      }
                      return null;
                    }} />
                    <Area type="monotone" dataKey="count" stroke="var(--primary)" strokeWidth={2.5} fillOpacity={1} fill="url(#areaColor)" />
                  </AreaChart>
                ) : (
                  <LineChart data={chartData} onClick={handleChartClick} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} dy={8} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} dx={-8} />
                    <Tooltip content={({ active, payload }: any) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="glass-panel p-2.5 rounded-xl border border-slate-200/50 dark:border-zinc-800 text-xs shadow-xl text-slate-800 dark:text-zinc-200 font-bold">
                            {payload[0].name}: {payload[0].value} hab.
                          </div>
                        );
                      }
                      return null;
                    }} />
                    <Line type="monotone" dataKey="count" stroke="var(--secondary)" strokeWidth={3} activeDot={{ r: 6 }} />
                  </LineChart>
                )}
              </ResponsiveContainer>
            )}
          </div>

        </CardContent>
      </Card>

      {/* SECTION C: COMPLEMENTARY QUALITY DASHBOARD CHARTS (A, B, C) */}
      <div className="space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-800 dark:text-zinc-100 flex items-center gap-2">
            <SlidersHorizontal className="w-4.5 h-4.5 text-primary" />
            Análisis de Cualidades y Distribución del Censo
          </h2>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Gráficos requeridos comparativos de cualidades geográficas, sexo, escolaridad y crecimiento poblacional.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Chart A: Pie Chart (Sexo vs Escolaridad) */}
          <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-sm p-4">
            <CardHeader className="p-2 pb-4 flex flex-row items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-primary">
                  <GraduationCap className="w-4 h-4" />
                  <CardTitle className="text-sm font-bold text-slate-800 dark:text-zinc-100">Distribución porcentual (Pastel)</CardTitle>
                </div>
                <CardDescription className="text-[11px]">Proporción según la cualidad seleccionada.</CardDescription>
              </div>

              {/* Local Quality Switcher */}
              <div className="flex items-center bg-slate-100 dark:bg-zinc-950 p-1 rounded-xl gap-1 border border-slate-200/40 dark:border-zinc-800/40 shrink-0">
                <button
                  onClick={() => setPieQuality("sexo")}
                  className={`px-2 py-1 rounded-lg text-[9px] font-bold transition-all cursor-pointer ${pieQuality === "sexo" ? "bg-primary text-white" : "text-slate-500 dark:text-zinc-400 hover:text-slate-700"}`}
                >
                  Sexo
                </button>
                <button
                  onClick={() => setPieQuality("escolaridad")}
                  className={`px-2 py-1 rounded-lg text-[9px] font-bold transition-all cursor-pointer ${pieQuality === "escolaridad" ? "bg-primary text-white" : "text-slate-500 dark:text-zinc-400 hover:text-slate-700"}`}
                >
                  Escolaridad
                </button>
              </div>
            </CardHeader>
            <CardContent className="min-h-[220px] p-0 flex flex-col justify-center">
              {dataPie.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-400">Sin datos</div>
              ) : (
                <div className="flex flex-col sm:flex-row items-center justify-around gap-4">
                  <div className="w-full max-w-[140px]">
                    <ResponsiveContainer width="100%" height={140}>
                      <PieChart>
                        <Pie 
                          data={dataPie} 
                          cx="50%" 
                          cy="50%" 
                          innerRadius={35} 
                          outerRadius={55} 
                          paddingAngle={3} 
                          dataKey="value"
                        >
                          {dataPie.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip content={({ active, payload }: any) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="glass-panel p-2 rounded-lg border border-slate-200/50 dark:border-zinc-800 text-[10px] font-bold text-slate-800 dark:text-zinc-200">
                                {payload[0].name}: {payload[0].value} hab.
                              </div>
                            );
                          }
                          return null;
                        }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="space-y-1.5 text-[10px] w-full max-w-[170px] p-2 bg-slate-50 dark:bg-zinc-950/20 border border-slate-100 dark:border-zinc-800/40 rounded-xl overflow-y-auto max-h-[130px] scrollbar-thin">
                    {dataPie.map((item, idx) => {
                      const total = dataPie.reduce((s, d) => s + d.value, 0);
                      const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
                      return (
                        <div key={item.name} className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1 truncate">
                            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }} />
                            <span className="font-medium text-slate-500 dark:text-zinc-400 truncate">{item.name}</span>
                          </div>
                          <span className="font-bold text-slate-800 dark:text-zinc-200">{item.value} <span className="font-normal text-[9px] text-slate-400">({pct}%)</span></span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Chart B: Bar Chart (Habitantes por País / Departamento / Escolaridad Municipio) */}
          <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-sm p-4">
            <CardHeader className="p-2 pb-4 flex flex-row items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-primary">
                  <Briefcase className="w-4 h-4" />
                  <CardTitle className="text-sm font-bold text-slate-800 dark:text-zinc-100">Comparativa cuantitativa (Barras)</CardTitle>
                </div>
                <CardDescription className="text-[11px]">Comparar cantidades por división regional.</CardDescription>
              </div>

              {/* Local Dimension Switcher */}
              <div className="flex items-center bg-slate-100 dark:bg-zinc-950 p-1 rounded-xl gap-1 border border-slate-200/40 dark:border-zinc-800/40 shrink-0">
                <button
                  onClick={() => setBarDimension("pais")}
                  className={`px-2 py-0.5 rounded-lg text-[9px] font-bold transition-all cursor-pointer ${barDimension === "pais" ? "bg-primary text-white" : "text-slate-500 dark:text-zinc-400 hover:text-slate-700"}`}
                >
                  País
                </button>
                <button
                  onClick={() => setBarDimension("depto")}
                  className={`px-2 py-0.5 rounded-lg text-[9px] font-bold transition-all cursor-pointer ${barDimension === "depto" ? "bg-primary text-white" : "text-slate-500 dark:text-zinc-400 hover:text-slate-700"}`}
                >
                  Depto
                </button>
                <button
                  onClick={() => setBarDimension("escolaridad-muni")}
                  className={`px-2 py-0.5 rounded-lg text-[9px] font-bold transition-all cursor-pointer ${barDimension === "escolaridad-muni" ? "bg-primary text-white" : "text-slate-500 dark:text-zinc-400 hover:text-slate-700"}`}
                >
                  Muni Escolaridad
                </button>
              </div>
            </CardHeader>
            <CardContent className="min-h-[220px] p-0 flex items-center justify-center">
              {dataBar.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-400">Sin datos</div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={dataBar} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={10} tickLine={false} axisLine={false} />
                    <Tooltip cursor={{ fill: 'rgba(255, 255, 255, 0.03)' }} content={({ active, payload }: any) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="glass-panel p-2 rounded-lg border border-slate-200/50 dark:border-zinc-800 text-[10px] font-bold text-slate-800 dark:text-zinc-200">
                            <p className="font-bold border-b border-zinc-800 pb-1 mb-1">{payload[0].payload.name}</p>
                            <p className="text-primary">{barDimension === "escolaridad-muni" ? "Escolarizados" : "Habitantes"}: {payload[0].value} hab.</p>
                          </div>
                        );
                      }
                      return null;
                    }} />
                    <Bar dataKey="value" fill="var(--primary)" radius={[4, 4, 0, 0]} maxBarSize={30} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Chart C: Line Chart (Evolución Poblacional por Lustro) */}
          <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-sm p-4">
            <CardHeader className="p-2 pb-4">
              <div className="flex items-center gap-2 text-primary">
                <TrendingUp className="w-4 h-4" />
                <CardTitle className="text-sm font-bold text-slate-800 dark:text-zinc-100">Evolución Poblacional por Lustro (Línea)</CardTitle>
              </div>
              <CardDescription className="text-[11px]">Crecimiento y tendencia de habitantes censados por lustro.</CardDescription>
            </CardHeader>
            <CardContent className="min-h-[220px] p-0">
              {dataLine.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-400 font-medium">
                  Registra censos en distintos lustros para ver la curva de crecimiento
                </div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <LineChart data={dataLine} margin={{ top: 10, right: 15, left: -25, bottom: 0 }}>
                    <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--muted-foreground)" fontSize={10} tickLine={false} axisLine={false} />
                    <Tooltip content={({ active, payload }: any) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="glass-panel p-2 rounded-lg border border-slate-200/50 dark:border-zinc-800 text-[10px] font-bold text-slate-800 dark:text-zinc-200">
                            {payload[0].name}: {payload[0].value} hab.
                          </div>
                        );
                      }
                      return null;
                    }} />
                    <Line type="monotone" dataKey="Habitantes" stroke="var(--primary)" strokeWidth={3} activeDot={{ r: 5 }} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Chart D: Composed Chart (Población y Alfabetismo por País) */}
          <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-sm p-4">
            <CardHeader className="p-2 pb-4">
              <div className="flex items-center gap-2 text-primary">
                <BookOpen className="w-4 h-4" />
                <CardTitle className="text-sm font-bold text-slate-800 dark:text-zinc-100">Población y Alfabetismo por País (Compuesto)</CardTitle>
              </div>
              <CardDescription className="text-[11px]">Barras: Población. Línea: Tasa de Alfabetización (%).</CardDescription>
            </CardHeader>
            <CardContent className="min-h-[220px] p-0">
              {dataAlfabetismo.length === 0 ? (
                <div className="text-center py-6 text-xs text-slate-400">Sin datos</div>
              ) : (
                <ResponsiveContainer width="100%" height={200}>
                  <ComposedChart data={dataAlfabetismo} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" />
                    <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis yAxisId="left" stroke="var(--muted-foreground)" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis yAxisId="right" orientation="right" stroke="var(--muted-foreground)" fontSize={10} tickLine={false} axisLine={false} domain={[0, 100]} />
                    <Tooltip content={({ active, payload }: any) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="glass-panel p-2.5 rounded-xl border border-slate-200/50 dark:border-zinc-800 text-[10px] font-bold text-slate-800 dark:text-zinc-200 space-y-1">
                            <p className="font-bold border-b border-zinc-800 pb-1 mb-1">{payload[0]?.payload?.name || "País"}</p>
                            {payload[0] && <p className="text-primary">{payload[0].name}: {payload[0].value} hab.</p>}
                            {payload[1] && <p className="text-secondary">{payload[1].name}: {payload[1].value}%</p>}
                          </div>
                        );
                      }
                      return null;
                    }} />
                    <Legend wrapperStyle={{ fontSize: 9 }} />
                    <Bar yAxisId="left" dataKey="Población" fill="var(--primary)" radius={[3, 3, 0, 0]} maxBarSize={20} />
                    <Line yAxisId="right" type="monotone" dataKey="Tasa Alfabetización (%)" stroke="var(--secondary)" strokeWidth={2} />
                  </ComposedChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

        </div>
      </div>

      {/* 2. REPORTES TABULARES CON RESALTADO (Highlight) */}
      <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-md">
        <CardHeader className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4">
          <div>
            <div className="flex items-center gap-2 text-primary">
              <MapPin className="w-5 h-5" />
              <CardTitle className="text-base font-bold text-slate-900 dark:text-zinc-100">Reporte Tabular Resumido</CardTitle>
            </div>
            <CardDescription className="text-xs">
              Muestra los datos sumados por cualidad geográfica según la consulta. Las columnas se resaltan en base al Tipo de Dato activo.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <div className="rounded-2xl border border-slate-200/50 dark:border-zinc-800/50 overflow-hidden bg-slate-50/20 dark:bg-zinc-950/10">
            <Table>
              <TableHeader className="bg-slate-50/80 dark:bg-zinc-900/50">
                <TableRow className="border-slate-200/50 dark:border-zinc-800/50">
                  <TableHead className="text-xs font-bold text-slate-500 dark:text-zinc-400 h-11">Ubicación / Nivel</TableHead>
                  <TableHead className={`text-xs font-bold text-right h-11 ${dataType === "habitantes" ? "text-primary font-extrabold" : "text-slate-500 dark:text-zinc-400"}`}>Habitantes</TableHead>
                  <TableHead className={`text-xs font-bold text-right h-11 ${dataType === "sexo" ? "text-primary font-extrabold" : "text-slate-500 dark:text-zinc-400"}`}>Hombres</TableHead>
                  <TableHead className={`text-xs font-bold text-right h-11 ${dataType === "sexo" ? "text-primary font-extrabold" : "text-slate-500 dark:text-zinc-400"}`}>Mujeres</TableHead>
                  <TableHead className={`text-xs font-bold h-11 ${dataType === "escolaridad" ? "text-primary font-extrabold" : "text-slate-500 dark:text-zinc-400"}`}>Escolaridad Promedio</TableHead>
                  <TableHead className={`text-xs font-bold text-right h-11 ${dataType === "familias" ? "text-primary font-extrabold" : "text-slate-500 dark:text-zinc-400"}`}>Familias</TableHead>
                  <TableHead className={`text-xs font-bold text-right pr-6 h-11 ${dataType === "edad" ? "text-primary font-extrabold" : "text-slate-500 dark:text-zinc-400"}`}>Edad Promedio</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tabularRows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-xs text-slate-400 dark:text-zinc-500 font-medium">
                      No hay datos registrados en esta jerarquía para los filtros seleccionados.
                    </TableCell>
                  </TableRow>
                ) : (
                  tabularRows.map((row, idx) => (
                    <TableRow key={idx} className="border-slate-100 dark:border-zinc-900/50 hover:bg-slate-50/50 dark:hover:bg-zinc-800/10 transition-colors">
                      <TableCell className="text-xs font-bold text-slate-800 dark:text-zinc-200 py-3.5">
                        <div className="flex flex-col">
                          <span>{row.key}</span>
                          <span className="text-[9px] text-slate-400 dark:text-zinc-500 font-normal">
                            {row.region && `Región: ${row.region}`} {row.pais && `• País: ${row.pais}`} {row.depto && `• Depto: ${row.depto}`}
                          </span>
                        </div>
                      </TableCell>
                      
                      {/* Habitantes */}
                      <TableCell className={`text-xs font-bold text-right py-3.5 ${dataType === "habitantes" ? "text-primary bg-primary/5 font-extrabold border-x border-primary/10" : "text-slate-700 dark:text-zinc-300"}`}>
                        {row.habitantes.toLocaleString()}
                      </TableCell>
                      
                      {/* Hombres */}
                      <TableCell className={`text-xs font-bold text-right py-3.5 ${dataType === "sexo" ? "text-primary bg-primary/5 font-extrabold border-l border-primary/10" : "text-slate-700 dark:text-zinc-300"}`}>
                        {row.hombres.toLocaleString()}
                      </TableCell>
                      
                      {/* Mujeres */}
                      <TableCell className={`text-xs font-bold text-right py-3.5 ${dataType === "sexo" ? "text-primary bg-primary/5 font-extrabold border-r border-primary/10" : "text-slate-700 dark:text-zinc-300"}`}>
                        {row.mujeres.toLocaleString()}
                      </TableCell>
                      
                      {/* Escolaridad Promedio */}
                      <TableCell className={`text-xs font-medium py-3.5 ${dataType === "escolaridad" ? "text-primary bg-primary/5 font-extrabold border-x border-primary/10" : "text-slate-700 dark:text-zinc-300"}`}>
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold ${dataType === "escolaridad" ? "bg-primary/20 text-primary" : "bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300"}`}>
                          {row.escolaridadPromedio}
                        </span>
                      </TableCell>
                      
                      {/* Familias */}
                      <TableCell className={`text-xs font-bold text-right py-3.5 ${dataType === "familias" ? "text-primary bg-primary/5 font-extrabold border-x border-primary/10" : "text-slate-700 dark:text-zinc-300"}`}>
                        {row.familias.toLocaleString()}
                      </TableCell>
                      
                      {/* Edad Promedio */}
                      <TableCell className={`text-xs font-bold text-right pr-6 py-3.5 ${dataType === "edad" ? "text-primary bg-primary/5 font-extrabold border-x border-primary/10" : "text-slate-700 dark:text-zinc-300"}`}>
                        {row.edadPromedio} años
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
