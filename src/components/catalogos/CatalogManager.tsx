"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Edit2, Trash2, Loader2, Search, SlidersHorizontal } from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

interface CatalogManagerProps {
  title: string;
  entityType: "regiones" | "paises" | "departamentos" | "municipios" | "comunidades" | "escolaridades" | "periodos";
  columns: { key: string; label: string }[];
  formFields: { name: string; label: string; type?: string; required?: boolean }[];
  idKey: string;
}

export function CatalogManager({ title, entityType, columns, formFields, idKey }: CatalogManagerProps) {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState<any>({});
  const [searchQuery, setSearchQuery] = useState("");

  // Hierarchy loading lists
  const [regiones, setRegiones] = useState<any[]>([]);
  const [paises, setPaises] = useState<any[]>([]);
  const [departamentos, setDepartamentos] = useState<any[]>([]);
  const [municipios, setMunicipios] = useState<any[]>([]);

  // Selection states
  const [selRegion, setSelRegion] = useState("");
  const [selPais, setSelPais] = useState("");
  const [selDepto, setSelDepto] = useState("");
  const [selMunicipio, setSelMunicipio] = useState("");

  // Load regions if any parent filtering is required
  const needsRegion = ["paises", "departamentos", "municipios", "comunidades"].includes(entityType);
  useEffect(() => {
    if (needsRegion) {
      api.get("/catalogos/regiones")
        .then(res => {
          const list = res.data || [];
          setRegiones(list);
          if (list.length > 0) {
            setSelRegion(list[0].id_region.toString());
          }
        })
        .catch(() => toast.error("Error al cargar regiones de filtro"));
    }
  }, [needsRegion]);

  // Load countries when region changes
  const needsPais = ["departamentos", "municipios", "comunidades"].includes(entityType);
  useEffect(() => {
    if (selRegion && (entityType === "paises" || needsPais)) {
      api.get(`/catalogos/paises/${selRegion}`)
        .then(res => {
          const list = res.data || [];
          setPaises(list);
          if (list.length > 0 && needsPais) {
            setSelPais(list[0].id_pais.toString());
          } else if (list.length === 0) {
            setSelPais("");
            setSelDepto("");
            setSelMunicipio("");
          }
        })
        .catch(() => setPaises([]));
    }
  }, [selRegion, entityType, needsPais]);

  // Load departments when country changes
  const needsDepto = ["municipios", "comunidades"].includes(entityType);
  useEffect(() => {
    if (selPais && (entityType === "departamentos" || needsDepto)) {
      api.get(`/catalogos/departamentos/${selPais}`)
        .then(res => {
          const list = res.data || [];
          setDepartamentos(list);
          if (list.length > 0 && needsDepto) {
            setSelDepto(list[0].id_departamento.toString());
          } else if (list.length === 0) {
            setSelDepto("");
            setSelMunicipio("");
          }
        })
        .catch(() => setDepartamentos([]));
    }
  }, [selPais, entityType, needsDepto]);

  // Load municipalities when department changes
  const needsMunicipio = ["comunidades"].includes(entityType);
  useEffect(() => {
    if (selDepto && (entityType === "municipios" || needsMunicipio)) {
      api.get(`/catalogos/municipios/${selDepto}`)
        .then(res => {
          const list = res.data || [];
          setMunicipios(list);
          if (list.length > 0 && needsMunicipio) {
            setSelMunicipio(list[0].id_municipio.toString());
          } else if (list.length === 0) {
            setSelMunicipio("");
          }
        })
        .catch(() => setMunicipios([]));
    }
  }, [selDepto, entityType, needsMunicipio]);

  // Fetch active list data
  const fetchData = async () => {
    setLoading(true);
    try {
      let url = "";
      let skip = false;

      switch (entityType) {
        case "regiones":
          url = "/catalogos/regiones";
          break;
        case "escolaridades":
          url = "/catalogos/escolaridades";
          break;
        case "periodos":
          url = "/catalogos/periodos";
          break;
        case "paises":
          if (!selRegion) { skip = true; break; }
          url = `/catalogos/paises/${selRegion}`;
          break;
        case "departamentos":
          if (!selPais) { skip = true; break; }
          url = `/catalogos/departamentos/${selPais}`;
          break;
        case "municipios":
          if (!selDepto) { skip = true; break; }
          url = `/catalogos/municipios/${selDepto}`;
          break;
        case "comunidades":
          if (!selMunicipio) { skip = true; break; }
          url = `/catalogos/comunidades/${selMunicipio}`;
          break;
      }

      if (skip) {
        setData([]);
        setLoading(false);
        return;
      }

      const res = await api.get(url);
      setData(res.data || []);
    } catch (error) {
      toast.error(`Error cargando registros de ${title}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [entityType, selRegion, selPais, selDepto, selMunicipio]);

  const handleOpenCreate = () => {
    // Inject active parent ID into payload
    const initialData: any = {};
    if (entityType === "paises" && selRegion) {
      initialData.id_region = parseInt(selRegion);
    } else if (entityType === "departamentos" && selPais) {
      initialData.id_pais = parseInt(selPais);
    } else if (entityType === "municipios" && selDepto) {
      initialData.id_departamento = parseInt(selDepto);
    } else if (entityType === "comunidades" && selMunicipio) {
      initialData.id_municipio = parseInt(selMunicipio);
    }

    setFormData(initialData);
    setEditingId(null);
    setIsOpen(true);
  };

  const handleOpenEdit = (item: any) => {
    setFormData(item);
    setEditingId(item[idKey]);
    setIsOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("¿Seguro que deseas eliminar este registro permanentemente?")) return;
    try {
      // Build delete URL based on entityType
      const url = `/catalogos/${entityType}/${id}`;
      await api.delete(url);
      toast.success("Registro eliminado exitosamente.");
      fetchData();
    } catch (error) {
      toast.error("Error al eliminar el registro.");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = { ...formData };
      
      // Parse numeric fields
      formFields.forEach(field => {
        if (field.type === "number" && payload[field.name]) {
          payload[field.name] = parseInt(payload[field.name]);
        }
      });

      const baseUrl = `/catalogos/${entityType}`;
      if (editingId) {
        await api.put(`${baseUrl}/${editingId}`, payload);
        toast.success("Registro actualizado correctamente.");
      } else {
        await api.post(baseUrl, payload);
        toast.success("Registro creado correctamente.");
      }
      setIsOpen(false);
      fetchData();
    } catch (error) {
      toast.error("Hubo un error al intentar guardar en la base de datos.");
    }
  };

  // Memory search filter
  const filteredData = data.filter(item => {
    return columns.some(col => {
      const value = item[col.key];
      return value && value.toString().toLowerCase().includes(searchQuery.toLowerCase());
    });
  });

  return (
    <Card className="border-slate-200/50 dark:border-zinc-800/50 bg-white dark:bg-zinc-900/40 shadow-md">
      <CardHeader className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-4">
        <div>
          <CardTitle className="text-lg font-bold text-slate-800 dark:text-zinc-100">{title}</CardTitle>
          <CardDescription className="text-xs">Mantenimiento de registros de {title.toLowerCase()}</CardDescription>
        </div>

        {/* Dynamic Cascading Filters in the Header */}
        <div className="flex flex-wrap items-center gap-3">
          
          {/* Region Select */}
          {needsRegion && (
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">Región:</span>
              <Select value={selRegion} onValueChange={v => setSelRegion(v || "")}>
                <SelectTrigger className="w-36 h-9 rounded-xl text-xs bg-slate-50 dark:bg-zinc-900 border-slate-200/50 dark:border-zinc-800">
                  <SelectValue placeholder="Región..." />
                </SelectTrigger>
                <SelectContent>
                  {regiones.map(r => <SelectItem key={r.id_region} value={r.id_region.toString()}>{r.nombre}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Pais Select */}
          {needsPais && (
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">País:</span>
              <Select value={selPais} onValueChange={v => setSelPais(v || "")} disabled={!selRegion || paises.length === 0}>
                <SelectTrigger className="w-36 h-9 rounded-xl text-xs bg-slate-50 dark:bg-zinc-900 border-slate-200/50 dark:border-zinc-800">
                  <SelectValue placeholder="País..." />
                </SelectTrigger>
                <SelectContent>
                  {paises.map(p => <SelectItem key={p.id_pais} value={p.id_pais.toString()}>{p.nombre}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Departamento Select */}
          {needsDepto && (
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">Depto:</span>
              <Select value={selDepto} onValueChange={v => setSelDepto(v || "")} disabled={!selPais || departamentos.length === 0}>
                <SelectTrigger className="w-36 h-9 rounded-xl text-xs bg-slate-50 dark:bg-zinc-900 border-slate-200/50 dark:border-zinc-800">
                  <SelectValue placeholder="Depto..." />
                </SelectTrigger>
                <SelectContent>
                  {departamentos.map(d => <SelectItem key={d.id_departamento} value={d.id_departamento.toString()}>{d.nombre}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Municipio Select */}
          {needsMunicipio && (
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">Municipio:</span>
              <Select value={selMunicipio} onValueChange={v => setSelMunicipio(v || "")} disabled={!selDepto || municipios.length === 0}>
                <SelectTrigger className="w-36 h-9 rounded-xl text-xs bg-slate-50 dark:bg-zinc-900 border-slate-200/50 dark:border-zinc-800">
                  <SelectValue placeholder="Municipio..." />
                </SelectTrigger>
                <SelectContent>
                  {municipios.map(m => <SelectItem key={m.id_municipio} value={m.id_municipio.toString()}>{m.nombre}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Action Trigger to Add */}
          <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger render={
              <Button 
                onClick={handleOpenCreate} 
                disabled={
                  (entityType === "paises" && !selRegion) ||
                  (entityType === "departamentos" && !selPais) ||
                  (entityType === "municipios" && !selDepto) ||
                  (entityType === "comunidades" && !selMunicipio)
                }
                className="gap-2 h-9 px-4 bg-gradient-to-r from-primary to-amber-500 hover:from-primary/95 hover:to-amber-500/95 text-xs text-white rounded-xl shadow shadow-primary/10 hover:shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer font-bold shrink-0 disabled:opacity-40 disabled:pointer-events-none"
              >
                <Plus className="w-3.5 h-3.5" /> Nuevo
              </Button>
            } />
            <DialogContent className="rounded-2xl border-slate-200/50 dark:border-zinc-800/80 bg-white dark:bg-zinc-900">
              <DialogHeader>
                <DialogTitle className="text-base font-bold text-slate-900 dark:text-zinc-100">
                  {editingId ? "Modificar" : "Registrar"} {title}
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4 py-4">
                
                {/* Form fields rendering */}
                {formFields.map((field) => (
                  <div key={field.name} className="space-y-1.5">
                    <Label htmlFor={field.name} className="text-xs font-semibold">{field.label}</Label>
                    <Input
                      id={field.name}
                      type={field.type || "text"}
                      required={field.required !== false}
                      value={formData[field.name] || ""}
                      onChange={(e) => setFormData({ ...formData, [field.name]: e.target.value })}
                      placeholder={`Ingresa el/la ${field.label.toLowerCase()}`}
                      className="rounded-xl h-10 border-slate-200/60 dark:border-zinc-800"
                    />
                  </div>
                ))}
                
                <DialogFooter className="pt-2">
                  <Button type="submit" className="bg-primary hover:bg-primary/95 text-white rounded-xl h-10 font-bold px-6 shadow shadow-primary/10 cursor-pointer">
                    Guardar Cambios
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

        </div>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Local Search input */}
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
          <Input
            type="text"
            placeholder={`Buscar por columnas en tabla de ${title.toLowerCase()}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-10 rounded-xl bg-slate-50/50 dark:bg-zinc-950/20 border-slate-200/60 dark:border-zinc-800/60 text-xs placeholder-slate-400"
          />
        </div>

        {/* Search Results Table */}
        {loading ? (
          <div className="flex flex-col items-center justify-center p-12 gap-3">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono">Buscando registros...</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200/50 dark:border-zinc-800/50 overflow-hidden bg-slate-50/20 dark:bg-zinc-950/10">
            <Table>
              <TableHeader className="bg-slate-50/80 dark:bg-zinc-900/50">
                <TableRow className="border-slate-200/50 dark:border-zinc-800/50">
                  {columns.map((col) => (
                    <TableHead key={col.key} className="text-xs font-bold text-slate-500 dark:text-zinc-400 h-11">{col.label}</TableHead>
                  ))}
                  <TableHead className="text-right text-xs font-bold text-slate-500 dark:text-zinc-400 h-11 pr-6">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredData.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={columns.length + 1} className="text-center text-slate-400 dark:text-zinc-500 text-xs py-10 font-medium">
                      No se encontraron registros de {title.toLowerCase()}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredData.map((item) => (
                    <TableRow 
                      key={item[idKey]} 
                      className="border-slate-100 dark:border-zinc-900/50 hover:bg-slate-50/50 dark:hover:bg-zinc-800/10 transition-colors"
                    >
                      {columns.map((col) => (
                        <TableCell key={col.key} className="text-xs font-medium text-slate-700 dark:text-zinc-300 py-3.5">{item[col.key]}</TableCell>
                      ))}
                      <TableCell className="text-right py-3.5 pr-6">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => handleOpenEdit(item)}
                            className="h-8 w-8 text-blue-500 hover:bg-blue-500/5 dark:hover:bg-blue-500/10 rounded-lg cursor-pointer"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            onClick={() => handleDelete(item[idKey])}
                            className="h-8 w-8 text-destructive hover:bg-destructive/5 dark:hover:bg-destructive/10 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
