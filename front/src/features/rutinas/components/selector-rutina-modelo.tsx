import { useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { useRutinasModelo } from "@/features/rutinas/hooks/use-ejercicios";
import { sinModelo, valoresDesdeModelo, type RutinaFormValues } from "@/features/rutinas/schemas/rutina-form";
import { CAMPO_MODAL } from "@/components/ui/estilos-modal";

/**
 * Al cargar una rutina se puede partir de una rutina modelo (ej. Movilidad): se copian sus días y ejercicios al
 * editor, para ajustarlos al alumno sin tocar el modelo. Volver a "Ninguna" vacía lo que se había copiado.
 */
export function SelectorDeRutinaModelo({ formulario }: { formulario: UseFormReturn<RutinaFormValues> }) {
  const consulta = useRutinasModelo();
  const [elegido, setElegido] = useState("");
  const modelos = consulta.data ?? [];
  const sinModelos = !consulta.isPending && modelos.length === 0;

  function elegir(id: string) {
    const anterior = modelos.find((m) => String(m.id) === elegido);
    const modelo = modelos.find((m) => String(m.id) === id);
    setElegido(id);
    // Al pasar de un modelo a otro, primero se saca lo del anterior (su nombre incluido).
    const base = anterior ? sinModelo(formulario.getValues(), anterior) : formulario.getValues();
    formulario.reset(modelo ? valoresDesdeModelo(base, modelo) : base);
  }

  return (
    <div className={CAMPO_MODAL}>
      <label htmlFor="rutina-modelo" className="text-xs font-bold text-slate-800 dark:text-slate-200">
        Rutina modelo <span className="font-normal text-slate-400">(opcional)</span>
      </label>
      <select
        id="rutina-modelo"
        value={elegido}
        disabled={consulta.isPending || consulta.isError || sinModelos}
        onChange={(e) => elegir(e.target.value)}
        className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
      >
        <option value="">
          {consulta.isPending
            ? "Cargando..."
            : consulta.isError
              ? "No se pudieron cargar"
              : sinModelos
                ? "No hay rutinas modelo"
                : "Ninguna"}
        </option>
        {modelos.map((modelo) => (
          <option key={modelo.id} value={String(modelo.id)}>
            {modelo.nombre}
          </option>
        ))}
      </select>
    </div>
  );
}
