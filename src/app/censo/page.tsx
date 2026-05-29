"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Plus, Trash2, Save, Loader2, 
  MapPin, Calendar, Users, 
  GraduationCap, ClipboardCheck, ArrowRight, ArrowLeft 
} from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

export default function CensoPage() {
  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Catalogs
  const [regiones, setRegiones] = useState<any[]>([]);
  const [paises, setPaises] = useState<any[]>([]);
  const [departamentos, setDepartamentos] = useState<any[]>([]);
  const [municipios, setMunicipios] = useState<any[]>([]);
  const [comunidades, setComunidades] = useState<any[]>([]);
  const [periodos, setPeriodos] = useState<any[]>([]);
  const [escolaridades, setEscolaridades] = useState<any[]>([]);

  // Selection states for cascading
  const [selRegion, setSelRegion] = useState("");
  const [selPais, setSelPais] = useState("");
  const [selDepto, setSelDepto] = useState("");
  const [selMunicipio, setSelMunicipio] = useState("");

  // Hoja state
  const [hoja, setHoja] = useState({
    id_comunidad: "",
    id_periodo: "",
    codigo_hoja: "",
    fecha_censo: new Date().toISOString().split('T')[0],
    observaciones: "",
  });

  // Habitantes state
  const [habitantes, setHabitantes] = useState<any[]>([]);
  const [nuevoHabitante, setNuevoHabitante] = useState({
    id_escolaridad: "",
    edad: "",
    sexo: "",
    trabaja: "false",
    sabe_leer: "false",
  });

  // Load initial static catalogs (Periodos, Escolaridades, Regiones)
  useEffect(() => {
    api.get('/catalogos/periodos').then(res => {
      const list = res.data || [];
      setPeriodos(list);
      if (list.length > 0) {
        setHoja(h => ({ ...h, id_periodo: list[0].id_periodo.toString() }));
      }
    }).catch(() => {});

    api.get('/catalogos/escolaridades').then(res => {
      const list = res.data || [];
      setEscolaridades(list);
      if (list.length > 0) {
        setNuevoHabitante(nh => ({ ...nh, id_escolaridad: list[0].id_escolaridad.toString() }));
      }
    }).catch(() => {});

    api.get('/catalogos/regiones').then(res => {
      const list = res.data || [];
      setRegiones(list);
      if (list.length > 0) {
        setSelRegion(list[0].id_region.toString());
      }
    }).catch(() => {});
  }, []);

  // Cascading loaders with automatic first-item selection
  useEffect(() => {
    if (selRegion) {
      api.get(`/catalogos/paises/${selRegion}`).then(res => {
        const list = res.data || [];
        setPaises(list);
        if (list.length > 0) {
          setSelPais(list[0].id_pais.toString());
        } else {
          setSelPais("");
          setSelDepto("");
          setSelMunicipio("");
          setComunidades([]);
          setHoja(h => ({ ...h, id_comunidad: "" }));
        }
      }).catch(() => setPaises([]));
    } else {
      setPaises([]);
      setSelPais("");
    }
  }, [selRegion]);

  useEffect(() => {
    if (selPais) {
      api.get(`/catalogos/departamentos/${selPais}`).then(res => {
        const list = res.data || [];
        setDepartamentos(list);
        if (list.length > 0) {
          setSelDepto(list[0].id_departamento.toString());
        } else {
          setSelDepto("");
          setSelMunicipio("");
          setComunidades([]);
          setHoja(h => ({ ...h, id_comunidad: "" }));
        }
      }).catch(() => setDepartamentos([]));
    } else {
      setDepartamentos([]);
      setSelDepto("");
    }
  }, [selPais]);

  useEffect(() => {
    if (selDepto) {
      api.get(`/catalogos/municipios/${selDepto}`).then(res => {
        const list = res.data || [];
        setMunicipios(list);
        if (list.length > 0) {
          setSelMunicipio(list[0].id_municipio.toString());
        } else {
          setSelMunicipio("");
          setComunidades([]);
          setHoja(h => ({ ...h, id_comunidad: "" }));
        }
      }).catch(() => setMunicipios([]));
    } else {
      setMunicipios([]);
      setSelMunicipio("");
    }
  }, [selDepto]);

  useEffect(() => {
    if (selMunicipio) {
      api.get(`/catalogos/comunidades/${selMunicipio}`).then(res => {
        const list = res.data || [];
        setComunidades(list);
        if (list.length > 0) {
          setHoja(h => ({ ...h, id_comunidad: list[0].id_comunidad.toString() }));
        } else {
          setHoja(h => ({ ...h, id_comunidad: "" }));
        }
      }).catch(() => setComunidades([]));
    } else {
      setComunidades([]);
      setHoja(h => ({ ...h, id_comunidad: "" }));
    }
  }, [selMunicipio]);

  const addHabitante = () => {
    if (!nuevoHabitante.id_escolaridad || !nuevoHabitante.edad || !nuevoHabitante.sexo) {
      toast.error("Por favor completa todos los campos del habitante.");
      return;
    }
    const age = parseInt(nuevoHabitante.edad);
    if (isNaN(age) || age < 0 || age > 130) {
      toast.error("Ingresa una edad válida.");
      return;
    }

    setHabitantes([...habitantes, {
      ...nuevoHabitante,
      edad: age,
      trabaja: nuevoHabitante.trabaja === "true",
      sabe_leer: nuevoHabitante.sabe_leer === "true",
      id_escolaridad: parseInt(nuevoHabitante.id_escolaridad)
    }]);

    // Reset habitant form
    setNuevoHabitante({ id_escolaridad: "", edad: "", sexo: "", trabaja: "false", sabe_leer: "false" });
    toast.success("Habitante agregado a la lista temporal.");
  };

  const removeHabitante = (index: number) => {
    setHabitantes(habitantes.filter((_, i) => i !== index));
    toast.info("Habitante removido.");
  };

  const handleSubmit = async () => {
    if (!hoja.id_comunidad || !hoja.id_periodo || !hoja.codigo_hoja || habitantes.length === 0) {
      toast.error("Por favor completa los datos de la hoja y agrega al menos un habitante.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        hojaData: {
          ...hoja,
          id_comunidad: parseInt(hoja.id_comunidad),
          id_periodo: parseInt(hoja.id_periodo),
          cantidad_habitantes: habitantes.length
        },
        habitantes
      };
      await api.post('/censos', payload);
      toast.success("¡Censo completo guardado exitosamente!");
      
      // Reset all states
      setHoja({
        id_comunidad: "",
        id_periodo: "",
        codigo_hoja: "",
        fecha_censo: new Date().toISOString().split('T')[0],
        observaciones: "",
      });
      setHabitantes([]);
      setSelRegion("");
      setSelPais("");
      setSelDepto("");
      setSelMunicipio("");
      setCurrentStep(1);
    } catch (error) {
      toast.error("Hubo un error al guardar el censo en la base de datos.");
    } finally {
      setLoading(false);
    }
  };

  // Realtime aggregations for Step 3
  const totalHab = habitantes.length;
  const promEdad = totalHab > 0 ? Math.round(habitantes.reduce((sum, h) => sum + h.edad, 0) / totalHab) : 0;
  const hombresCount = habitantes.filter(h => h.sexo === "Masculino").length;
  const pctHombres = totalHab > 0 ? Math.round((hombresCount / totalHab) * 100) : 0;
  const pctMujeres = totalHab > 0 ? 100 - pctHombres : 0;
  const sabenLeerCount = habitantes.filter(h => h.sabe_leer).length;
  const pctAlfabetismo = totalHab > 0 ? Math.round((sabenLeerCount / totalHab) * 100) : 0;

  const nextStep = () => {
    if (currentStep === 1) {
      if (!hoja.codigo_hoja || !hoja.codigo_hoja.trim()) {
        toast.warning("Por favor, ingresa el Código de la Hoja.");
        return;
      }
      if (!hoja.id_periodo || hoja.id_periodo === "none") {
        toast.warning("Por favor, selecciona el Periodo del Censo.");
        return;
      }
      if (!hoja.id_comunidad || hoja.id_comunidad === "none") {
        toast.warning("Por favor, selecciona la Comunidad de Destino (debes completar la jerarquía Región -> País -> Departamento -> Municipio -> Comunidad).");
        return;
      }
    }
    if (currentStep === 2) {
      if (habitantes.length === 0) {
        toast.warning("Agrega al menos un habitante antes de ver el resumen.");
        return;
      }
    }
    setCurrentStep(prev => Math.min(prev + 1, 3));
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  // Animation variants for stepping
  const stepVariants = {
    initial: { opacity: 0, x: 20 },
    animate: { opacity: 1, x: 0, transition: { duration: 0.25 } },
    exit: { opacity: 0, x: -20, transition: { duration: 0.2 } }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 pb-12">
      <div>
        <h1 className="text-2xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-zinc-400 bg-clip-text text-transparent tracking-tight">
          Ingreso de Censo
        </h1>
        <p className="text-xs md:text-sm text-slate-500 dark:text-zinc-400 mt-1">
          Flujo guiado para registrar la hoja del censo y detallar sus habitantes.
        </p>
      </div>

      {/* Stepper Progress Bar */}
      <div className="relative flex items-center justify-between w-full px-4 md:px-8 py-2">
        <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-slate-200 dark:bg-zinc-800 -translate-y-1/2 z-0" />
        <div 
          className="absolute top-1/2 left-0 h-0.5 bg-primary -translate-y-1/2 z-0 transition-all duration-300"
          style={{ width: `${(currentStep - 1) * 50}%` }}
        />

        {/* Step 1 Bubble */}
        <div className="flex flex-col items-center z-10">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shadow-sm transition-all duration-300 ${
            currentStep >= 1 ? 'bg-primary text-white scale-110 shadow-primary/20' : 'bg-slate-200 dark:bg-zinc-800 text-slate-500'
          }`}>
            1
          </div>
          <span className="text-[10px] font-bold text-slate-500 dark:text-zinc-400 mt-2 hidden sm:block">Datos de Hoja</span>
        </div>

        {/* Step 2 Bubble */}
        <div className="flex flex-col items-center z-10">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shadow-sm transition-all duration-300 ${
            currentStep >= 2 ? 'bg-primary text-white scale-110 shadow-primary/20' : 'bg-slate-200 dark:bg-zinc-800 text-slate-500'
          }`}>
            2
          </div>
          <span className="text-[10px] font-bold text-slate-500 dark:text-zinc-400 mt-2 hidden sm:block">Habitantes</span>
        </div>

        {/* Step 3 Bubble */}
        <div className="flex flex-col items-center z-10">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shadow-sm transition-all duration-300 ${
            currentStep === 3 ? 'bg-primary text-white scale-110 shadow-primary/20' : 'bg-slate-200 dark:bg-zinc-800 text-slate-500'
          }`}>
            3
          </div>
          <span className="text-[10px] font-bold text-slate-500 dark:text-zinc-400 mt-2 hidden sm:block">Confirmación</span>
        </div>
      </div>

      {/* Forms Area */}
      <AnimatePresence mode="wait">
        {currentStep === 1 && (
          <motion.div
            key="step1"
            variants={stepVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="space-y-6"
          >
            <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-md">
              <CardHeader>
                <div className="flex items-center gap-2 text-primary">
                  <ClipboardCheck className="w-5 h-5" />
                  <CardTitle className="text-base font-bold text-slate-900 dark:text-zinc-100">Información de Control</CardTitle>
                </div>
                <CardDescription className="text-xs">Establece el código identificador de la hoja, fecha y periodo correspondiente.</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold">Código de la Hoja</Label>
                  <Input 
                    value={hoja.codigo_hoja} 
                    onChange={e => setHoja({...hoja, codigo_hoja: e.target.value})} 
                    placeholder="Ej. CEN-2026-001" 
                    className="h-10 rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-xs font-semibold">Fecha del Levantamiento</Label>
                  <Input 
                    type="date" 
                    value={hoja.fecha_censo} 
                    onChange={e => setHoja({...hoja, fecha_censo: e.target.value})} 
                    className="h-10 rounded-xl"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label className="text-xs font-semibold">Periodo del Censo</Label>
                  <Select value={hoja.id_periodo} onValueChange={v => setHoja({...hoja, id_periodo: v || ""})}>
                    <SelectTrigger className="h-10 rounded-xl"><SelectValue placeholder="Selecciona el periodo fiscal" /></SelectTrigger>
                    <SelectContent>
                      {periodos.length === 0 ? (
                        <SelectItem value="none" disabled>No hay periodos creados. Ve a Catálogos.</SelectItem>
                      ) : (
                        periodos.map(p => <SelectItem key={p.id_periodo} value={p.id_periodo.toString()}>{p.nombre} ({p.anio_inicio} - {p.anio_fin})</SelectItem>)
                      )}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-md">
              <CardHeader>
                <div className="flex items-center gap-2 text-primary">
                  <MapPin className="w-5 h-5" />
                  <CardTitle className="text-base font-bold text-slate-900 dark:text-zinc-100">Ubicación Geográfica</CardTitle>
                </div>
                <CardDescription className="text-xs">Selecciona la jerarquía territorial de manera secuencial.</CardDescription>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                
                {/* Region */}
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-slate-500 dark:text-zinc-400">Región</Label>
                  <Select value={selRegion} onValueChange={v => setSelRegion(v || "")}>
                    <SelectTrigger className="h-10 rounded-xl"><SelectValue placeholder="Selecciona..." /></SelectTrigger>
                    <SelectContent>
                      {regiones.map(r => <SelectItem key={r.id_region} value={r.id_region.toString()}>{r.nombre}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>

                {/* Pais */}
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-slate-500 dark:text-zinc-400">País</Label>
                  <Select value={selPais} onValueChange={v => setSelPais(v || "")} disabled={!selRegion}>
                    <SelectTrigger className="h-10 rounded-xl"><SelectValue placeholder="Selecciona..." /></SelectTrigger>
                    <SelectContent>
                      {paises.length === 0 ? (
                        <SelectItem value="none" disabled>Sin datos</SelectItem>
                      ) : (
                        paises.map(p => <SelectItem key={p.id_pais} value={p.id_pais.toString()}>{p.nombre}</SelectItem>)
                      )}
                    </SelectContent>
                  </Select>
                </div>

                {/* Departamento */}
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-slate-500 dark:text-zinc-400">Departamento</Label>
                  <Select value={selDepto} onValueChange={v => setSelDepto(v || "")} disabled={!selPais}>
                    <SelectTrigger className="h-10 rounded-xl"><SelectValue placeholder="Selecciona..." /></SelectTrigger>
                    <SelectContent>
                      {departamentos.length === 0 ? (
                        <SelectItem value="none" disabled>Sin datos</SelectItem>
                      ) : (
                        departamentos.map(d => <SelectItem key={d.id_departamento} value={d.id_departamento.toString()}>{d.nombre}</SelectItem>)
                      )}
                    </SelectContent>
                  </Select>
                </div>

                {/* Municipio */}
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-slate-500 dark:text-zinc-400">Municipio</Label>
                  <Select value={selMunicipio} onValueChange={v => setSelMunicipio(v || "")} disabled={!selDepto}>
                    <SelectTrigger className="h-10 rounded-xl"><SelectValue placeholder="Selecciona..." /></SelectTrigger>
                    <SelectContent>
                      {municipios.length === 0 ? (
                        <SelectItem value="none" disabled>Sin datos</SelectItem>
                      ) : (
                        municipios.map(m => <SelectItem key={m.id_municipio} value={m.id_municipio.toString()}>{m.nombre}</SelectItem>)
                      )}
                    </SelectContent>
                  </Select>
                </div>

                {/* Comunidad */}
                <div className="space-y-2 sm:col-span-2">
                  <Label className="text-xs font-semibold text-primary">Comunidad de Destino</Label>
                  <Select value={hoja.id_comunidad} onValueChange={v => setHoja({...hoja, id_comunidad: v || ""})} disabled={!selMunicipio}>
                    <SelectTrigger className="h-10 rounded-xl border-primary/45"><SelectValue placeholder="Selecciona Comunidad Final..." /></SelectTrigger>
                    <SelectContent>
                      {comunidades.length === 0 ? (
                        <SelectItem value="none" disabled>Sin datos</SelectItem>
                      ) : (
                        comunidades.map(c => <SelectItem key={c.id_comunidad} value={c.id_comunidad.toString()}>{c.nombre}</SelectItem>)
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2 sm:col-span-3">
                  <Label className="text-xs font-semibold">Observaciones de la Hoja</Label>
                  <Input 
                    value={hoja.observaciones} 
                    onChange={e => setHoja({...hoja, observaciones: e.target.value})} 
                    placeholder="Opcionales... ej. Condiciones climáticas o del terreno" 
                    className="h-10 rounded-xl"
                  />
                </div>

              </CardContent>
            </Card>

            <div className="flex justify-end">
              <Button onClick={nextStep} className="gap-2 bg-primary hover:bg-primary/90 text-white rounded-xl px-5 h-10 shadow-lg shadow-primary/10 cursor-pointer">
                Siguiente paso <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </motion.div>
        )}

        {currentStep === 2 && (
          <motion.div
            key="step2"
            variants={stepVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="space-y-6"
          >
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              
              {/* Add form */}
              <Card className="md:col-span-5 border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-md h-fit">
                <CardHeader>
                  <div className="flex items-center gap-2 text-primary">
                    <Users className="w-5 h-5" />
                    <CardTitle className="text-base font-bold text-slate-900 dark:text-zinc-100">Agregar Habitante</CardTitle>
                  </div>
                  <CardDescription className="text-xs">Suma miembros a la lista provisional de esta hoja.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Edad</Label>
                    <Input 
                      type="number" 
                      min="0" 
                      max="125"
                      value={nuevoHabitante.edad} 
                      onChange={e => setNuevoHabitante({...nuevoHabitante, edad: e.target.value})} 
                      placeholder="Años"
                      className="rounded-xl h-10"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Sexo</Label>
                    <Select value={nuevoHabitante.sexo} onValueChange={v => setNuevoHabitante({...nuevoHabitante, sexo: v || ""})}>
                      <SelectTrigger className="rounded-xl h-10"><SelectValue placeholder="Selecciona" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Masculino">Masculino</SelectItem>
                        <SelectItem value="Femenino">Femenino</SelectItem>
                        <SelectItem value="Otro">Otro</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs">Nivel de Escolaridad</Label>
                    <Select value={nuevoHabitante.id_escolaridad} onValueChange={v => setNuevoHabitante({...nuevoHabitante, id_escolaridad: v || ""})}>
                      <SelectTrigger className="rounded-xl h-10"><SelectValue placeholder="Selecciona" /></SelectTrigger>
                      <SelectContent>
                        {escolaridades.map(e => <SelectItem key={e.id_escolaridad} value={e.id_escolaridad.toString()}>{e.nombre}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs">¿Sabe Leer/Escribir?</Label>
                      <Select value={nuevoHabitante.sabe_leer} onValueChange={v => setNuevoHabitante({...nuevoHabitante, sabe_leer: v || ""})}>
                        <SelectTrigger className="rounded-xl h-10"><SelectValue placeholder="-" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="true">Sí</SelectItem>
                          <SelectItem value="false">No</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs">¿Trabaja Actualmente?</Label>
                      <Select value={nuevoHabitante.trabaja} onValueChange={v => setNuevoHabitante({...nuevoHabitante, trabaja: v || ""})}>
                        <SelectTrigger className="rounded-xl h-10"><SelectValue placeholder="-" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="true">Sí</SelectItem>
                          <SelectItem value="false">No</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <Button onClick={addHabitante} className="w-full gap-2 rounded-xl bg-slate-900 dark:bg-zinc-800 dark:hover:bg-zinc-700/80 hover:bg-slate-800 text-white h-10 font-bold transition-all shadow cursor-pointer mt-2">
                    <Plus className="w-4 h-4" /> Agregar a Lista
                  </Button>
                </CardContent>
              </Card>

              {/* Temporary List */}
              <Card className="md:col-span-7 border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-md flex flex-col min-h-[400px]">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base font-bold text-slate-900 dark:text-zinc-100">Habitantes Agregados</CardTitle>
                      <CardDescription className="text-xs">Listado temporal ({habitantes.length} registrados)</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto max-h-[360px] space-y-3.5 pr-2 scrollbar-thin">
                  <AnimatePresence mode="popLayout">
                    {habitantes.length === 0 ? (
                      <div className="h-full flex flex-col items-center justify-center text-center py-12 text-slate-400 dark:text-zinc-500">
                        <Users className="w-8 h-8 opacity-40 mb-2" />
                        <p className="text-xs font-medium">No se han sumado habitantes a esta hoja aún.</p>
                      </div>
                    ) : (
                      habitantes.map((h, i) => {
                        const escName = escolaridades.find(e => e.id_escolaridad === h.id_escolaridad)?.nombre || `Nivel ID: ${h.id_escolaridad}`;
                        return (
                          <motion.div
                            key={i}
                            initial={{ opacity: 0, y: 10, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, x: -100, transition: { duration: 0.2 } }}
                            layout
                            className="p-3 bg-slate-50 dark:bg-zinc-950/40 border border-slate-200/60 dark:border-zinc-800/60 rounded-xl flex items-center justify-between group hover:border-slate-300 dark:hover:border-zinc-700 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
                                {h.sexo.substring(0, 1)}
                              </div>
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="text-xs font-bold text-slate-800 dark:text-zinc-200">{h.edad} años</p>
                                  <span className="text-[10px] bg-slate-200/60 dark:bg-zinc-800 px-1.5 py-0.5 rounded font-medium text-slate-500 dark:text-zinc-400">{h.sexo}</span>
                                </div>
                                <div className="flex items-center gap-3 text-[10px] text-slate-500 dark:text-zinc-400 mt-1">
                                  <span className="flex items-center gap-1"><GraduationCap className="w-3.5 h-3.5 text-slate-400" /> {escName}</span>
                                  <span>•</span>
                                  <span>{h.sabe_leer ? "Sabe Leer" : "No sabe leer"}</span>
                                  <span>•</span>
                                  <span>{h.trabaja ? "Trabaja" : "No trabaja"}</span>
                                </div>
                              </div>
                            </div>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              onClick={() => removeHabitante(i)}
                              className="h-8 w-8 text-slate-400 hover:text-destructive hover:bg-destructive/5 rounded-lg shrink-0 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </motion.div>
                        );
                      })
                    )}
                  </AnimatePresence>
                </CardContent>
              </Card>

            </div>

            <div className="flex justify-between">
              <Button onClick={prevStep} variant="outline" className="gap-2 rounded-xl border-slate-200/60 dark:border-zinc-800/60 text-slate-700 dark:text-zinc-300 cursor-pointer h-10 px-4">
                <ArrowLeft className="w-4 h-4" /> Atrás
              </Button>
              <Button onClick={nextStep} className="gap-2 bg-primary hover:bg-primary/90 text-white rounded-xl px-5 h-10 shadow-lg shadow-primary/10 cursor-pointer">
                Siguiente paso <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </motion.div>
        )}

        {currentStep === 3 && (
          <motion.div
            key="step3"
            variants={stepVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="space-y-6"
          >
            {/* Summary card */}
            <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-md">
              <CardHeader>
                <div className="flex items-center gap-2 text-primary">
                  <ClipboardCheck className="w-5 h-5" />
                  <CardTitle className="text-base font-bold text-slate-900 dark:text-zinc-100">Resumen y Verificación</CardTitle>
                </div>
                <CardDescription className="text-xs">Comprueba las agregaciones calculadas en tiempo real antes de registrar.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                
                {/* Meta details */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-slate-50 dark:bg-zinc-950/40 border border-slate-200/50 dark:border-zinc-800/50 rounded-2xl">
                  <div>
                    <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-semibold uppercase tracking-wider block">Código Hoja</span>
                    <span className="text-xs font-bold text-slate-800 dark:text-zinc-100 mt-0.5 block">{hoja.codigo_hoja}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-semibold uppercase tracking-wider block">Fecha Censo</span>
                    <span className="text-xs font-bold text-slate-800 dark:text-zinc-100 mt-0.5 block">{hoja.fecha_censo}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-semibold uppercase tracking-wider block">Periodo</span>
                    <span className="text-xs font-bold text-slate-800 dark:text-zinc-100 mt-0.5 block">
                      {periodos.find(p => p.id_periodo.toString() === hoja.id_periodo)?.nombre || "Cargando..."}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-semibold uppercase tracking-wider block">Comunidad</span>
                    <span className="text-xs font-bold text-primary mt-0.5 block">
                      {comunidades.find(c => c.id_comunidad.toString() === hoja.id_comunidad)?.nombre || "Cargando..."}
                    </span>
                  </div>
                </div>

                {/* Aggregate stats */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  
                  {/* Metric 1 */}
                  <div className="p-4 bg-slate-50 dark:bg-zinc-950/40 border border-slate-200/50 dark:border-zinc-800/50 rounded-2xl text-center">
                    <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-bold uppercase tracking-wider">Total Habitantes</span>
                    <h4 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1.5">{totalHab}</h4>
                    <p className="text-[10px] text-slate-400 dark:text-zinc-500 mt-1">Registrados en esta hoja</p>
                  </div>

                  {/* Metric 2 */}
                  <div className="p-4 bg-slate-50 dark:bg-zinc-950/40 border border-slate-200/50 dark:border-zinc-800/50 rounded-2xl text-center">
                    <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-bold uppercase tracking-wider">Promedio de Edad</span>
                    <h4 className="text-2xl font-extrabold text-slate-900 dark:text-white mt-1.5">{promEdad} <span className="text-xs font-normal">años</span></h4>
                    <p className="text-[10px] text-slate-400 dark:text-zinc-500 mt-1">Edad media calculada</p>
                  </div>

                  {/* Metric 3 */}
                  <div className="p-4 bg-slate-50 dark:bg-zinc-950/40 border border-slate-200/50 dark:border-zinc-800/50 rounded-2xl text-center">
                    <span className="text-[10px] text-slate-500 dark:text-zinc-400 font-bold uppercase tracking-wider">Alfabetización</span>
                    <h4 className="text-2xl font-extrabold text-emerald-500 dark:text-emerald-400 mt-1.5">{pctAlfabetismo}%</h4>
                    <p className="text-[10px] text-slate-400 dark:text-zinc-500 mt-1">Tasa de lectura en la hoja</p>
                  </div>

                </div>

                {/* Gender indicator bar */}
                <div className="space-y-2 p-4 bg-slate-50 dark:bg-zinc-950/40 border border-slate-200/50 dark:border-zinc-800/50 rounded-2xl">
                  <div className="flex justify-between text-[11px] font-bold text-slate-500 dark:text-zinc-400">
                    <span>Masculino ({pctHombres}%)</span>
                    <span>Femenino ({pctMujeres}%)</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-zinc-800 h-3 rounded-full overflow-hidden flex">
                    <div className="bg-primary h-full transition-all duration-500" style={{ width: `${pctHombres}%` }} />
                    <div className="bg-secondary h-full transition-all duration-500" style={{ width: `${pctMujeres}%` }} />
                  </div>
                </div>

                {/* Observations summary */}
                {hoja.observaciones && (
                  <div className="p-3.5 bg-slate-50 dark:bg-zinc-950/20 border border-slate-200/50 dark:border-zinc-800/50 rounded-2xl text-xs">
                    <span className="font-bold text-slate-700 dark:text-zinc-300">Observaciones añadidas:</span>
                    <p className="text-slate-500 dark:text-zinc-400 mt-0.5">{hoja.observaciones}</p>
                  </div>
                )}

              </CardContent>
            </Card>

            <div className="flex justify-between">
              <Button onClick={prevStep} variant="outline" className="gap-2 rounded-xl border-slate-200/60 dark:border-zinc-800/60 text-slate-700 dark:text-zinc-300 cursor-pointer h-10 px-4">
                <ArrowLeft className="w-4 h-4" /> Atrás
              </Button>
              <Button 
                onClick={handleSubmit} 
                disabled={loading} 
                className="gap-2 bg-gradient-to-r from-primary to-amber-500 hover:from-primary/95 hover:to-amber-500/95 text-white rounded-xl px-6 h-10 font-bold shadow-lg shadow-primary/25 cursor-pointer"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Guardar Censo Completo
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
