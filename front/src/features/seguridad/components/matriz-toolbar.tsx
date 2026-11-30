import { LeyendaEstados } from "@/features/seguridad/components/leyenda-estados";
import { SUBTITULO_PANTALLA } from "@/components/ui/estilos-pantalla";

// Encabezado: título, descripción y leyenda. La confirmación de
// cambios (guardar/descartar) vive en el dock flotante inferior,
// mismo patrón que /app/horarios.
export function MatrizToolbar() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
          Definición de Permisos por Rol
        </h1>
        <p className={`max-w-xl ${SUBTITULO_PANTALLA}`}>
          Configurá qué puede ver o modificar cada rol.
        </p>
      </div>
      <LeyendaEstados />
    </div>
  );
}
