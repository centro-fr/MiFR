import { useDeferredValue, useState } from "react";
import { toast } from "sonner";
import { mensajeDeErrorApi } from "@/api/errores";
import { ConfirmarAccion } from "@/components/ui/confirmar-accion";
import { DialogoRutinaModelo } from "@/features/rutinas/components/dialogo-rutina-modelo";
import {
  BotonesDeLaFila,
  PantallaDeCatalogo,
  type ColumnaDeCatalogo,
} from "@/features/rutinas/components/pantalla-de-catalogo";
import { useEliminarRutinaModelo, useRutinasModelo } from "@/features/rutinas/hooks/use-ejercicios";
import type { RutinaModelo } from "@/types/rutinas";

// Rutinas armadas sin alumno (ej. Movilidad). Al cargar la rutina de un alumno se elige una y se copian sus
// días; las administran la propietaria (Centro) y las profesoras (RUTINAS_EDITAR).

type Edicion = { modelo: RutinaModelo | null } | null;

function plural(cantidad: number, singular: string, plural: string): string {
  return `${cantidad} ${cantidad === 1 ? singular : plural}`;
}

function contarEjercicios(modelo: RutinaModelo): number {
  return modelo.dias.reduce((total, dia) => total + dia.ejercicios.length, 0);
}

const COLUMNAS: ColumnaDeCatalogo<RutinaModelo>[] = [
  { encabezado: "Días", celda: (modelo) => plural(modelo.dias.length, "día", "días") },
  { encabezado: "Ejercicios", celda: (modelo) => plural(contarEjercicios(modelo), "ejercicio", "ejercicios") },
];

export function RutinasModeloPage() {
  const [busqueda, setBusqueda] = useState("");
  const busquedaDiferida = useDeferredValue(busqueda);
  const consulta = useRutinasModelo(busquedaDiferida);
  const eliminar = useEliminarRutinaModelo();
  const [edicion, setEdicion] = useState<Edicion>(null);
  const [aBorrar, setABorrar] = useState<RutinaModelo | null>(null);
  const modelos = consulta.data ?? [];

  async function borrar(modelo: RutinaModelo) {
    try {
      await eliminar.mutateAsync(modelo.id);
      toast.success("Rutina modelo borrada.");
      setABorrar(null);
    } catch (error) {
      toast.error(mensajeDeErrorApi(error, "No se pudo borrar la rutina modelo."));
    }
  }

  return (
    <PantallaDeCatalogo
      titulo="Rutinas modelo"
      descripcion="Rutinas ya armadas, como una de movilidad. Al cargar la rutina de un alumno se elige una y se ajusta."
      textoNuevo="+ Nueva rutina modelo"
      onNuevo={() => setEdicion({ modelo: null })}
      etiquetaBusqueda="Buscar rutina modelo"
      busqueda={busqueda}
      onBuscar={setBusqueda}
      cargando={consulta.isPending}
      error={consulta.isError ? mensajeDeErrorApi(consulta.error, "No se pudieron cargar las rutinas modelo.") : null}
      onReintentar={() => void consulta.refetch()}
      vacio={
        busqueda.trim()
          ? "Ninguna rutina modelo coincide con la búsqueda."
          : "Todavía no hay rutinas modelo. Creá la primera con “Nueva rutina modelo”."
      }
      placeholderBusqueda="Buscar por nombre..."
      items={modelos}
      clave={(item) => item.id}
      nombre={(item) => item.nombre}
      columnas={COLUMNAS}
      acciones={(item) => (
        <BotonesDeLaFila nombre={item.nombre} onEditar={() => setEdicion({ modelo: item })} onBorrar={() => setABorrar(item)} />
      )}
      onAbrir={(item) => setEdicion({ modelo: item })}
      etiquetaLista="Rutinas modelo"
      dialogos={
        <>
          {edicion && (
            <DialogoRutinaModelo
              modelo={edicion.modelo}
              nombresOcupados={modelos.filter((m) => m.id !== edicion.modelo?.id).map((m) => m.nombre)}
              onClose={() => setEdicion(null)}
            />
          )}
          {aBorrar && (
            <ConfirmarAccion
              titulo={`¿Borrar “${aBorrar.nombre}”?`}
              descripcion="Ya no se va a poder elegir al cargar una rutina. Las rutinas que se armaron con ella no cambian."
              textoConfirmar="Borrar rutina modelo"
              textoConfirmando="Borrando..."
              confirmando={eliminar.isPending}
              onConfirmar={() => void borrar(aBorrar)}
              onCancelar={() => setABorrar(null)}
            />
          )}
        </>
      }
    />
  );
}
