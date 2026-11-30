import { useMemo, useState } from "react";
import { useFieldArray, type UseFormReturn } from "react-hook-form";
import { EditorDiaRutina, type FuentesDeEjercicios } from "@/features/rutinas/components/editor-dia-rutina";
import { sugerenciaDelCentro } from "@/features/rutinas/data/catalogo-ejercicios";
import {
  useCatalogoDeEjercicios,
  useEjerciciosDelCentro,
  useEjerciciosMasUsados,
} from "@/features/rutinas/hooks/use-ejercicios";
import { MAXIMO_DIAS, diaVacio, type RutinaFormValues } from "@/features/rutinas/schemas/rutina-form";
import { cn } from "@/utils/cn";

/**
 * Lo que ofrece el buscador al armar una rutina o un modelo: el catálogo público, los ejercicios del centro y
 * los más usados. Si falla alguno de los dos últimos, el buscador sigue andando con lo demás.
 */
function useFuentesDeEjercicios(): FuentesDeEjercicios {
  const catalogo = useCatalogoDeEjercicios();
  const delCentro = useEjerciciosDelCentro();
  const masUsados = useEjerciciosMasUsados();

  const sugerenciasDelCentro = useMemo(() => (delCentro.data ?? []).map(sugerenciaDelCentro), [delCentro.data]);
  const nombresMasUsados = useMemo(() => (masUsados.data ?? []).map((ejercicio) => ejercicio.nombre), [masUsados.data]);

  return {
    catalogo: catalogo.data ?? null,
    cargandoCatalogo: catalogo.isPending,
    errorCatalogo: catalogo.isError,
    onReintentarCatalogo: () => void catalogo.refetch(),
    delCentro: sugerenciasDelCentro,
    masUsados: nombresMasUsados,
  };
}

/** Las pestañas de los días y el editor del día elegido. Lo comparten la rutina de un alumno y los modelos. */
export function EditorDiasRutina({ formulario }: { formulario: UseFormReturn<RutinaFormValues> }) {
  const dias = useFieldArray({ control: formulario.control, name: "dias" });
  const [diaActivo, setDiaActivo] = useState(0);
  const fuentes = useFuentesDeEjercicios();

  const indiceValido = Math.min(Math.max(diaActivo, 0), Math.max(dias.fields.length - 1, 0));
  const diaSeleccionado = dias.fields[indiceValido];

  return (
    <div className="space-y-3 pt-1">
      <h3 className="text-sm font-bold text-slate-900 dark:text-white">Días y ejercicios</h3>

      <div className="flex flex-wrap items-center gap-2">
        {dias.fields.map((campo, idx) => (
          <button
            key={campo.id}
            type="button"
            aria-pressed={idx === indiceValido}
            onClick={() => setDiaActivo(idx)}
            className={cn(
              "min-h-9 rounded-full px-3.5 py-1 text-xs transition-all cursor-pointer",
              idx === indiceValido
                ? "bg-slate-900 font-bold text-white shadow-2xs dark:bg-slate-100 dark:text-slate-900"
                : "border border-slate-200 bg-white font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200",
            )}
          >
            Día {idx + 1}
          </button>
        ))}

        {dias.fields.length < MAXIMO_DIAS && (
          <button
            type="button"
            onClick={() => {
              const nuevoIndice = dias.fields.length;
              dias.append(diaVacio(nuevoIndice + 1));
              setDiaActivo(nuevoIndice);
            }}
            className="min-h-9 rounded-full border border-dashed border-slate-300 px-3 py-1 text-xs font-medium text-slate-600 hover:border-slate-400 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
          >
            + Día
          </button>
        )}
      </div>

      {diaSeleccionado && (
        <EditorDiaRutina
          key={diaSeleccionado.id}
          formulario={formulario}
          indiceDia={indiceValido}
          puedeQuitar={dias.fields.length > 1}
          onQuitar={() => {
            dias.remove(indiceValido);
            setDiaActivo(Math.max(0, indiceValido - 1));
          }}
          fuentes={fuentes}
        />
      )}
    </div>
  );
}
