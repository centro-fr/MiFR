import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { OwnerLayout } from "@/components/layout/owner-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EstadoErrorCarga, TablaSkeleton } from "@/components/ui/estados-pantalla";
import { BOTON_FILA, BOTON_FILA_PELIGRO, LISTA_MOVIL_EN_TARJETA } from "@/components/ui/estilos-lista";
import { FilaMovil } from "@/components/ui/fila-movil";
import { SUBTITULO_PANTALLA } from "@/components/ui/estilos-pantalla";
import { cn } from "@/utils/cn";

export interface ColumnaDeCatalogo<T> {
  encabezado: string;
  celda: (item: T) => ReactNode;
}

interface Props<T> {
  titulo: string;
  descripcion: string;
  textoNuevo: string;
  onNuevo: () => void;
  etiquetaBusqueda: string;
  placeholderBusqueda: string;
  busqueda: string;
  onBuscar: (valor: string) => void;
  cargando: boolean;
  /** El mensaje de error ya armado; null si la carga anduvo. */
  error: string | null;
  onReintentar: () => void;
  /** Lo que se ve sin resultados: distinto si es por la búsqueda o porque todavía no hay nada. */
  vacio: ReactNode;
  etiquetaLista: string;
  items: T[];
  clave: (item: T) => number;
  nombre: (item: T) => string;
  /** La primera columna es el nombre; estas son las demás, que en el celular van como píldoras. */
  columnas: ColumnaDeCatalogo<T>[];
  acciones: (item: T) => ReactNode;
  onAbrir: (item: T) => void;
  /** Los diálogos de alta, edición y baja. */
  dialogos?: ReactNode;
}

const TARJETA = "overflow-hidden rounded-lg border border-slate-200/80 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900";

/**
 * Estructura de las pantallas de Ejercicios y Rutinas modelo, la misma que Actividades: título con el alta,
 * buscador y la lista en una tarjeta: tabla desde lg y filas debajo, como Planes y Alumnos.
 */
export function PantallaDeCatalogo<T>(props: Props<T>) {
  const { titulo, descripcion, textoNuevo, onNuevo, etiquetaBusqueda, placeholderBusqueda, busqueda, onBuscar, dialogos } = props;

  return (
    <OwnerLayout>
      <div className="space-y-6 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">{titulo}</h1>
            <p className={SUBTITULO_PANTALLA}>{descripcion}</p>
          </div>
          <Button
            type="button"
            onClick={onNuevo}
            className="min-h-[40px] rounded-lg bg-primary px-5 text-sm font-extrabold text-white shadow-md shadow-primary/25 transition-transform hover:bg-primary-dark active:scale-95 shrink-0"
          >
            {textoNuevo}
          </Button>
        </div>

        <section aria-label={`Filtros de ${titulo.toLocaleLowerCase("es")}`} className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[280px] max-w-sm">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
              />
              <Input
                type="search"
                aria-label={etiquetaBusqueda}
                placeholder={placeholderBusqueda}
                value={busqueda}
                onChange={(e) => onBuscar(e.target.value)}
                className="h-10 w-full rounded-lg border-slate-200 bg-white pl-9 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition-colors focus:border-primary dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
              />
            </div>
          </div>
        </section>

        <Contenido {...props} />
      </div>
      {dialogos}
    </OwnerLayout>
  );
}

function Contenido<T>({ titulo, cargando, error, onReintentar, vacio, etiquetaLista, items, clave, nombre, columnas, acciones, onAbrir }: Props<T>) {
  if (cargando) return <TablaSkeleton ariaLabel={`Cargando ${titulo.toLocaleLowerCase("es")}`} cantidadPestanas={0} filas={5} />;
  if (error) return <EstadoErrorCarga mensaje={error} onReintentar={onReintentar} />;
  if (items.length === 0) {
    return (
      <div className={TARJETA}>
        <p className="px-5 py-12 text-center text-sm font-medium text-slate-600 dark:text-slate-300">{vacio}</p>
      </div>
    );
  }

  // Como Planes y Alumnos: una sola tarjeta, con la tabla desde lg y la lista de filas debajo.
  return (
    <div className={TARJETA}>
      <div className="hidden overflow-x-auto lg:block">
        <table aria-label={etiquetaLista} className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-white text-xs font-semibold text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
            <tr>
              <th scope="col" className="px-6 py-3.5">
                Nombre
              </th>
              {columnas.map((columna) => (
                <th key={columna.encabezado} scope="col" className="px-4 py-3.5">
                  {columna.encabezado}
                </th>
              ))}
              <th scope="col" className="px-6 py-3.5 text-right">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
            {items.map((item) => (
              <tr
                key={clave(item)}
                onClick={() => onAbrir(item)}
                className="cursor-pointer transition-colors hover:bg-pink-50/40 dark:hover:bg-slate-800/60"
              >
                <td className="px-6 py-3.5 text-sm font-bold text-slate-900 dark:text-white">{nombre(item)}</td>
                {columnas.map((columna) => (
                  <td key={columna.encabezado} className="px-4 py-3.5 text-sm font-semibold text-slate-700 dark:text-slate-200">
                    {columna.celda(item) ?? <span className="text-slate-500 italic">—</span>}
                  </td>
                ))}
                <td className="px-6 py-3.5 text-right font-semibold" onClick={(evento) => evento.stopPropagation()}>
                  <div className="flex items-center justify-end gap-2">{acciones(item)}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul aria-label={etiquetaLista} className={cn(LISTA_MOVIL_EN_TARJETA, "lg:hidden")}>
        {items.map((item) => (
          <FilaMovil
            key={clave(item)}
            titulo={nombre(item)}
            detalle={columnas.map((columna) => columna.celda(item))}
            onAbrir={() => onAbrir(item)}
            acciones={<div className="flex items-center justify-end gap-2">{acciones(item)}</div>}
          />
        ))}
      </ul>
    </div>
  );
}

interface PropsBotones {
  nombre: string;
  onEditar: () => void;
  onBorrar: () => void;
}

export function BotonesDeLaFila({ nombre, onEditar, onBorrar }: PropsBotones) {
  return (
    <>
      <Button type="button" variant="outline" onClick={onEditar} className={BOTON_FILA}>
        Editar<span className="sr-only"> {nombre}</span>
      </Button>
      <Button type="button" variant="outline" onClick={onBorrar} className={BOTON_FILA_PELIGRO}>
        Borrar<span className="sr-only"> {nombre}</span>
      </Button>
    </>
  );
}
