import { useDeferredValue, useState } from "react";
import { toast } from "sonner";
import { mensajeDeErrorApi } from "@/api/errores";
import { ConfirmarAccion } from "@/components/ui/confirmar-accion";
import { DialogoEjercicio } from "@/features/rutinas/components/dialogo-ejercicio";
import {
  BotonesDeLaFila,
  PantallaDeCatalogo,
  type ColumnaDeCatalogo,
} from "@/features/rutinas/components/pantalla-de-catalogo";
import { useEjerciciosDelCentro, useEliminarEjercicio } from "@/features/rutinas/hooks/use-ejercicios";
import type { EjercicioDelCentro } from "@/types/rutinas";

// Los ejercicios propios del centro: los administran la propietaria (Centro) y las profesoras (RUTINAS_EDITAR).
// El catálogo público no se edita acá: estos se suman a él en el buscador de la rutina.

type Edicion = { ejercicio: EjercicioDelCentro | null } | null;

const COLUMNAS: ColumnaDeCatalogo<EjercicioDelCentro>[] = [
  { encabezado: "Grupo muscular", celda: (ejercicio) => ejercicio.grupoMuscular },
  { encabezado: "Equipamiento", celda: (ejercicio) => ejercicio.equipamiento },
];

export function EjerciciosPage() {
  const [busqueda, setBusqueda] = useState("");
  const busquedaDiferida = useDeferredValue(busqueda);
  const consulta = useEjerciciosDelCentro(busquedaDiferida);
  const eliminar = useEliminarEjercicio();
  const [edicion, setEdicion] = useState<Edicion>(null);
  const [aBorrar, setABorrar] = useState<EjercicioDelCentro | null>(null);
  const ejercicios = consulta.data ?? [];

  async function borrar(ejercicio: EjercicioDelCentro) {
    try {
      await eliminar.mutateAsync(ejercicio.id);
      toast.success("Ejercicio borrado.");
      setABorrar(null);
    } catch (error) {
      toast.error(mensajeDeErrorApi(error, "No se pudo borrar el ejercicio."));
    }
  }

  return (
    <PantallaDeCatalogo
      titulo="Ejercicios"
      descripcion="Los ejercicios propios del centro. Al armar una rutina aparecen en el buscador junto con el catálogo."
      textoNuevo="+ Nuevo ejercicio"
      onNuevo={() => setEdicion({ ejercicio: null })}
      etiquetaBusqueda="Buscar ejercicio"
      busqueda={busqueda}
      onBuscar={setBusqueda}
      cargando={consulta.isPending}
      error={consulta.isError ? mensajeDeErrorApi(consulta.error, "No se pudieron cargar los ejercicios.") : null}
      onReintentar={() => void consulta.refetch()}
      vacio={
        busqueda.trim()
          ? "Ningún ejercicio del centro coincide con la búsqueda."
          : "Todavía no hay ejercicios propios. Creá el primero con “Nuevo ejercicio”."
      }
      placeholderBusqueda="Buscar por nombre, grupo muscular o equipamiento..."
      items={ejercicios}
      clave={(item) => item.id}
      nombre={(item) => item.nombre}
      columnas={COLUMNAS}
      acciones={(item) => (
        <BotonesDeLaFila nombre={item.nombre} onEditar={() => setEdicion({ ejercicio: item })} onBorrar={() => setABorrar(item)} />
      )}
      onAbrir={(item) => setEdicion({ ejercicio: item })}
      etiquetaLista="Ejercicios del centro"
      dialogos={
        <>
          {edicion && (
            <DialogoEjercicio
              ejercicio={edicion.ejercicio}
              nombresOcupados={ejercicios.filter((e) => e.id !== edicion.ejercicio?.id).map((e) => e.nombre)}
              onClose={() => setEdicion(null)}
            />
          )}
          {aBorrar && (
            <ConfirmarAccion
              titulo={`¿Borrar “${aBorrar.nombre}”?`}
              descripcion="Deja de aparecer en el buscador. Las rutinas que ya lo tienen no cambian."
              textoConfirmar="Borrar ejercicio"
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
