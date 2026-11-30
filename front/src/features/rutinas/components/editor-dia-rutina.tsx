import { useMemo, useState } from "react";
import { useFieldArray, type UseFormReturn } from "react-hook-form";
import { Plus, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  buscarEjerciciosDelCatalogo,
  detalleDelEjercicio,
  resolverGifUrl,
  type EjercicioSugerido,
} from "@/features/rutinas/data/catalogo-ejercicios";
import type { EjercicioFormValues, RutinaFormValues } from "@/features/rutinas/schemas/rutina-form";
import { MiniaturaEjercicio } from "@/features/rutinas/components/miniatura-ejercicio";
import { registroFiltrado, soloDigitos } from "@/utils/entrada-numerica";

// Las repeticiones pueden ser un rango ("8-10"): dígitos y un guion entre ellos.
function soloRepeticiones(valor: string): string {
  const [desde, ...hasta] = valor.replace(/[^\d-]/g, "").split("-");
  return hasta.length === 0 ? desde : `${desde}-${hasta.join("")}`;
}

/** De dónde salen los ejercicios que ofrece el buscador. */
export interface FuentesDeEjercicios {
  /** El catálogo público completo; null mientras se descarga. */
  catalogo: EjercicioSugerido[] | null;
  cargandoCatalogo: boolean;
  errorCatalogo: boolean;
  onReintentarCatalogo: () => void;
  /** Los propios del centro, con la forma de los del catálogo. */
  delCentro: EjercicioSugerido[];
  /** Los nombres más cargados en las rutinas, de más a menos. */
  masUsados: string[];
}

const ID_CENTRO = "centro-";

function valoresDelSugerido(ejercicio: EjercicioSugerido): EjercicioFormValues {
  return {
    nombre: ejercicio.nombre,
    series: "3",
    repeticiones: "10-12",
    notas: detalleDelEjercicio(ejercicio),
    gif_url: ejercicio.gif_url,
  };
}

interface PropsOpcion {
  ejercicio: EjercicioSugerido;
  onElegir: () => void;
}

// onMouseDown evita que el campo de búsqueda pierda el foco: si no, el panel se cierra antes del clic.
function OpcionDeEjercicio({ ejercicio, onElegir }: PropsOpcion) {
  const detalle = detalleDelEjercicio(ejercicio);
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onElegir}
      className="flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/50 cursor-pointer"
    >
      <MiniaturaEjercicio nombre={ejercicio.nombre} gifUrl={ejercicio.gif_url} className="size-20" />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2 text-sm font-bold text-slate-900 dark:text-white">
          {ejercicio.nombre}
          {ejercicio.id.startsWith(ID_CENTRO) && (
            <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">Del centro</span>
          )}
        </span>
        {detalle && <span className="block text-xs text-slate-500 dark:text-slate-400">{detalle}</span>}
        {ejercicio.instrucciones?.[0] && (
          <span className="line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{ejercicio.instrucciones[0]}</span>
        )}
      </span>
    </button>
  );
}

interface PropsBuscador extends FuentesDeEjercicios {
  onAgregar: (ejercicio: EjercicioFormValues) => void;
}

function BuscadorDeEjercicios({ onAgregar, ...fuentes }: PropsBuscador) {
  const { catalogo, cargandoCatalogo, errorCatalogo, onReintentarCatalogo, delCentro, masUsados } = fuentes;
  const [busqueda, setBusqueda] = useState("");
  const [abierto, setAbierto] = useState(false);
  const termino = busqueda.trim();

  const resultados = useMemo(
    () => buscarEjerciciosDelCatalogo(busqueda, catalogo ?? [], { delCentro, masUsados }),
    [busqueda, catalogo, delCentro, masUsados],
  );
  // Sin escribir nada se ofrecen los que el centro más carga, con el GIF que se les encuentre.
  const sugerenciasPorUso = useMemo<EjercicioSugerido[]>(() => {
    const conocidos = [...delCentro, ...(catalogo ?? [])];
    return masUsados.map((nombre) => {
      const conocido = conocidos.find((e) => e.nombre.toLocaleLowerCase("es") === nombre.toLocaleLowerCase("es"));
      return conocido ?? { id: `uso-${nombre}`, nombre, grupo_muscular: "", equipamiento: "", gif_url: resolverGifUrl(nombre) };
    });
  }, [masUsados, delCentro, catalogo]);

  function agregar(ejercicio: EjercicioFormValues) {
    onAgregar(ejercicio);
    setBusqueda("");
    setAbierto(false);
  }

  const mostrarMasUsados = abierto && termino === "" && sugerenciasPorUso.length > 0;
  const mostrarResultados = abierto && termino !== "";

  return (
    <div
      className="relative pt-1"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setAbierto(false);
      }}
    >
      <div className="relative">
        <Search aria-hidden="true" className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-pink-500" />
        <Input
          value={busqueda}
          aria-label="Buscar ejercicio"
          onChange={(e) => {
            setBusqueda(e.target.value);
            setAbierto(true);
          }}
          onFocus={() => setAbierto(true)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setAbierto(false);
          }}
          placeholder="Buscar ejercicio en el catálogo (ej: sentadilla, press, remo)..."
          className="h-11 rounded-xl border-slate-200 bg-white pl-9 text-sm shadow-2xs placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-800"
        />
      </div>

      {(mostrarMasUsados || mostrarResultados) && (
        <div className="absolute left-0 right-0 z-30 mt-1 max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl dark:divide-slate-700/60 dark:border-slate-700 dark:bg-slate-800">
          {mostrarMasUsados && (
            <>
              <p className="px-2.5 pt-1.5 pb-1 text-xs font-bold text-slate-500 dark:text-slate-400">Los más usados</p>
              {sugerenciasPorUso.map((ej) => (
                <OpcionDeEjercicio key={ej.id} ejercicio={ej} onElegir={() => agregar(valoresDelSugerido(ej))} />
              ))}
            </>
          )}

          {mostrarResultados && (
            <>
              {cargandoCatalogo && (
                <p role="status" className="p-2.5 text-xs text-slate-500 dark:text-slate-400">
                  Cargando catálogo completo...
                </p>
              )}
              {errorCatalogo && (
                <div role="alert" className="flex items-center justify-between gap-3 p-2.5 text-xs text-rose-700 dark:text-rose-300">
                  <span>No se pudo cargar el catálogo completo.</span>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={onReintentarCatalogo}
                    className="shrink-0 font-bold underline"
                  >
                    Reintentar
                  </button>
                </div>
              )}
              {resultados.map((ej) => (
                <OpcionDeEjercicio key={ej.id} ejercicio={ej} onElegir={() => agregar(valoresDelSugerido(ej))} />
              ))}

              {!cargandoCatalogo && resultados.length === 0 && (
                <p className="p-2.5 text-center text-xs text-slate-500 dark:text-slate-400">
                  No encontramos coincidencias en el catálogo.
                </p>
              )}

              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => agregar({ nombre: termino, series: "3", repeticiones: "10", notas: "" })}
                className="flex w-full items-center gap-2 rounded-xl p-2.5 text-left text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-700/50 cursor-pointer"
              >
                <Plus aria-hidden="true" className="size-3.5 shrink-0 text-slate-400" />
                <span>Agregar uno: &quot;{termino}&quot;</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

interface PropsFilaEjercicio {
  formulario: UseFormReturn<RutinaFormValues>;
  indiceDia: number;
  indice: number;
  catalogo: EjercicioSugerido[] | null;
  onQuitar: () => void;
}

const CAMPO_EJERCICIO =
  "h-10 rounded-lg border-slate-200 bg-white text-sm font-normal shadow-2xs dark:border-slate-700 dark:bg-slate-900";
const ETIQUETA_EJERCICIO = "grid gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400";

// El GIF va arriba a todo el ancho, como una tarjeta: en miniatura no se llegaba a ver el movimiento.
function FilaEjercicio({ formulario, indiceDia, indice, catalogo, onQuitar }: PropsFilaEjercicio) {
  const ruta = `dias.${indiceDia}.ejercicios.${indice}` as const;
  const nombre = formulario.watch(`${ruta}.nombre`);
  const gifUrl = resolverGifUrl(nombre, formulario.watch(`${ruta}.gif_url`), catalogo ?? []);
  const errores = formulario.formState.errors.dias?.[indiceDia]?.ejercicios?.[indice];
  const mensajes = [errores?.nombre, errores?.series, errores?.repeticiones, errores?.notas]
    .map((error) => error?.message)
    .filter((mensaje): mensaje is string => Boolean(mensaje));

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs dark:border-slate-700/80 dark:bg-slate-800">
      {gifUrl && (
        <MiniaturaEjercicio
          nombre={nombre || "Ejercicio"}
          gifUrl={gifUrl}
          className="block h-56 w-full rounded-none border-0 border-b sm:h-64"
        />
      )}
      <div className="p-2.5 sm:p-3">
        <div className="flex items-center gap-2">
          <Input
            aria-label="Nombre del ejercicio"
            {...formulario.register(`${ruta}.nombre`)}
            className={`${CAMPO_EJERCICIO} min-w-0 flex-1 font-bold`}
          />
          <button
            type="button"
            onClick={onQuitar}
            className="flex size-11 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 sm:size-9 dark:hover:bg-slate-700 dark:hover:text-slate-300 cursor-pointer"
            aria-label="Quitar ejercicio"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>

        <DatosDelEjercicio formulario={formulario} ruta={ruta} />

        {mensajes.length > 0 && (
          <p role="alert" className="mt-1.5 text-xs font-semibold text-rose-600">
            {mensajes.join(" ")}
          </p>
        )}
      </div>
    </div>
  );
}

function DatosDelEjercicio({
  formulario,
  ruta,
}: {
  formulario: UseFormReturn<RutinaFormValues>;
  ruta: `dias.${number}.ejercicios.${number}`;
}) {
  return (
    <div className="mt-2 grid grid-cols-[4.5rem_5rem_minmax(0,1fr)] gap-2">
      <label className={ETIQUETA_EJERCICIO}>
        Series
        <Input
          inputMode="numeric"
          {...registroFiltrado(formulario.register(`${ruta}.series`), (valor) => soloDigitos(valor, 2))}
          className={`${CAMPO_EJERCICIO} px-2 text-center`}
        />
      </label>
      <label className={ETIQUETA_EJERCICIO}>
        Reps
        <Input
          inputMode="numeric"
          {...registroFiltrado(formulario.register(`${ruta}.repeticiones`), soloRepeticiones)}
          className={`${CAMPO_EJERCICIO} px-2 text-center`}
        />
      </label>
      <label className={ETIQUETA_EJERCICIO}>
        Peso o nota
        <Input placeholder="Ej: 10 kg" {...formulario.register(`${ruta}.notas`)} className={`${CAMPO_EJERCICIO} px-2.5`} />
      </label>
    </div>
  );
}

interface PropsEditorDiaRutina {
  formulario: UseFormReturn<RutinaFormValues>;
  indiceDia: number;
  puedeQuitar: boolean;
  onQuitar: () => void;
  fuentes: FuentesDeEjercicios;
}

// Edita un solo día. Quien lo usa le pone como key el id del día: al cambiar de pestaña se monta de
// nuevo, con su propio useFieldArray y sus propios inputs. Un useFieldArray al que se le cambia el
// nombre conserva los ejercicios del día anterior y termina escribiéndolos sobre el día nuevo.
export function EditorDiaRutina({ formulario, indiceDia, puedeQuitar, onQuitar, fuentes }: PropsEditorDiaRutina) {
  const ejercicios = useFieldArray({ control: formulario.control, name: `dias.${indiceDia}.ejercicios` });
  const errorEjercicios = formulario.formState.errors.dias?.[indiceDia]?.ejercicios;
  const mensajeDelDia = errorEjercicios?.message ?? errorEjercicios?.root?.message;

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/50 p-3 sm:p-4 dark:border-slate-800 dark:bg-slate-900/40">
      <div className="flex items-center justify-between gap-3">
        <Input
          {...formulario.register(`dias.${indiceDia}.nombre`)}
          defaultValue={formulario.getValues(`dias.${indiceDia}.nombre`)}
          aria-label="Nombre del día"
          placeholder={`Día ${indiceDia + 1}`}
          className="h-10 w-44 rounded-lg border-slate-200 bg-white text-sm font-bold shadow-2xs dark:border-slate-700 dark:bg-slate-800"
        />
        {puedeQuitar && (
          <button
            type="button"
            onClick={onQuitar}
            className="min-h-11 px-1 text-xs font-semibold text-pink-600 hover:underline dark:text-pink-400 cursor-pointer"
          >
            Quitar día
          </button>
        )}
      </div>

      {ejercicios.fields.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white/50 p-6 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
          Todavía no hay ejercicios en este día. Buscá o agregá uno abajo.
        </div>
      )}

      {mensajeDelDia && <p className="px-1 text-xs font-semibold text-rose-600">{mensajeDelDia}</p>}

      <div className="space-y-3">
        {ejercicios.fields.map((campo, indice) => (
          <FilaEjercicio
            key={campo.id}
            formulario={formulario}
            indiceDia={indiceDia}
            indice={indice}
            catalogo={fuentes.catalogo}
            onQuitar={() => ejercicios.remove(indice)}
          />
        ))}
      </div>

      <BuscadorDeEjercicios {...fuentes} onAgregar={(ejercicio) => ejercicios.append(ejercicio)} />
    </div>
  );
}
