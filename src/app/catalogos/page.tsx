"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CatalogManager } from "@/components/catalogos/CatalogManager";

export default function CatalogosPage() {
  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-12">
      <div>
        <h1 className="text-2xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-zinc-400 bg-clip-text text-transparent tracking-tight">
          Gestión de Catálogos
        </h1>
        <p className="text-xs md:text-sm text-slate-500 dark:text-zinc-400 mt-1">
          Administra las tablas maestras jerárquicas y los periodos del sistema.
        </p>
      </div>

      <Tabs defaultValue="regiones" className="w-full space-y-6">
        {/* Sliding Pill Tabs Bar */}
        <TabsList className="w-full flex flex-wrap h-auto bg-slate-100 dark:bg-zinc-900/60 border border-slate-200/50 dark:border-zinc-800/60 p-1.5 rounded-2xl gap-1 overflow-x-auto justify-start">
          <TabsTrigger value="regiones" className="px-3.5 py-2 rounded-xl text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-white transition-all duration-200 cursor-pointer">
            Regiones
          </TabsTrigger>
          <TabsTrigger value="paises" className="px-3.5 py-2 rounded-xl text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-white transition-all duration-200 cursor-pointer">
            Países
          </TabsTrigger>
          <TabsTrigger value="departamentos" className="px-3.5 py-2 rounded-xl text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-white transition-all duration-200 cursor-pointer">
            Departamentos
          </TabsTrigger>
          <TabsTrigger value="municipios" className="px-3.5 py-2 rounded-xl text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-white transition-all duration-200 cursor-pointer">
            Municipios
          </TabsTrigger>
          <TabsTrigger value="comunidades" className="px-3.5 py-2 rounded-xl text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-white transition-all duration-200 cursor-pointer">
            Comunidades
          </TabsTrigger>
          <TabsTrigger value="escolaridades" className="px-3.5 py-2 rounded-xl text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-white transition-all duration-200 cursor-pointer">
            Escolaridades
          </TabsTrigger>
          <TabsTrigger value="periodos" className="px-3.5 py-2 rounded-xl text-xs font-semibold data-[state=active]:bg-primary data-[state=active]:text-white transition-all duration-200 cursor-pointer">
            Periodos
          </TabsTrigger>
        </TabsList>

        {/* Tabs Contents */}
        <div className="mt-4">
          
          <TabsContent value="regiones" className="focus-visible:outline-none">
            <CatalogManager
              title="Regiones"
              entityType="regiones"
              idKey="id_region"
              columns={[
                { key: "codigo_region", label: "Código de Región" },
                { key: "nombre", label: "Nombre" }
              ]}
              formFields={[
                { name: "codigo_region", label: "Código de Región" },
                { name: "nombre", label: "Nombre de Región" }
              ]}
            />
          </TabsContent>

          <TabsContent value="paises" className="focus-visible:outline-none">
            <CatalogManager
              title="Países"
              entityType="paises"
              idKey="id_pais"
              columns={[
                { key: "codigo_pais", label: "Código de País" },
                { key: "nombre", label: "Nombre" }
              ]}
              formFields={[
                { name: "codigo_pais", label: "Código de País" },
                { name: "nombre", label: "Nombre de País" }
              ]}
            />
          </TabsContent>

          <TabsContent value="departamentos" className="focus-visible:outline-none">
            <CatalogManager
              title="Departamentos"
              entityType="departamentos"
              idKey="id_departamento"
              columns={[
                { key: "codigo_departamento", label: "Código de Depto." },
                { key: "nombre", label: "Nombre" }
              ]}
              formFields={[
                { name: "codigo_departamento", label: "Código de Departamento" },
                { name: "nombre", label: "Nombre de Departamento" }
              ]}
            />
          </TabsContent>

          <TabsContent value="municipios" className="focus-visible:outline-none">
            <CatalogManager
              title="Municipios"
              entityType="municipios"
              idKey="id_municipio"
              columns={[
                { key: "codigo_municipio", label: "Código de Municipio" },
                { key: "nombre", label: "Nombre" }
              ]}
              formFields={[
                { name: "codigo_municipio", label: "Código de Municipio" },
                { name: "nombre", label: "Nombre de Municipio" }
              ]}
            />
          </TabsContent>

          <TabsContent value="comunidades" className="focus-visible:outline-none">
            <CatalogManager
              title="Comunidades"
              entityType="comunidades"
              idKey="id_comunidad"
              columns={[
                { key: "nombre", label: "Nombre de Comunidad" }
              ]}
              formFields={[
                { name: "nombre", label: "Nombre de Comunidad" }
              ]}
            />
          </TabsContent>

          <TabsContent value="escolaridades" className="focus-visible:outline-none">
            <CatalogManager
              title="Escolaridades"
              entityType="escolaridades"
              idKey="id_escolaridad"
              columns={[
                { key: "nombre", label: "Grado de Escolaridad" },
                { key: "descripcion", label: "Descripción" }
              ]}
              formFields={[
                { name: "nombre", label: "Nombre del Grado" },
                { name: "descripcion", label: "Descripción del Grado", required: false }
              ]}
            />
          </TabsContent>

          <TabsContent value="periodos" className="focus-visible:outline-none">
            <CatalogManager
              title="Periodos de Censo"
              entityType="periodos"
              idKey="id_periodo"
              columns={[
                { key: "nombre", label: "Nombre de Periodo" },
                { key: "anio_inicio", label: "Año de Inicio" },
                { key: "anio_fin", label: "Año de Fin" }
              ]}
              formFields={[
                { name: "nombre", label: "Nombre del Periodo" },
                { name: "anio_inicio", label: "Año de Inicio", type: "number" },
                { name: "anio_fin", label: "Año de Fin", type: "number" }
              ]}
            />
          </TabsContent>

        </div>
      </Tabs>
    </div>
  );
}
