import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Paso1DatosPersonales } from "@/features/alumnos/components/preinscripcion/Paso1DatosPersonales";
import { useActualizarAlumno } from "@/features/alumnos/hooks/use-alumnos";
import {
  cuerpoDeEdicion,
  datosDeEdicion,
  erroresDeEdicion,
  esMenorDeEdad,
  type AlumnoDetalle,
} from "@/features/alumnos/schemas/alumno";
import type { AlumnoFormData } from "@/features/alumnos/schemas/alumno.schema";
import { calcularEdad } from "@/features/alumnos/utils/edad";
import { mensajeDeErrorApi } from "@/api/errores";

interface AlumnoEdicionFormProps {
  alumno: AlumnoDetalle;
  /** La propietaria edita todo; la profesora, solo contacto y observaciones (como el back). */
  esPropietaria: boolean;
  onCancelar: () => void;
  onGuardado: () => void;
}

// US-09: los mismos campos y el mismo orden que el alta del alumno (Paso1DatosPersonales), con las reglas
// de la edición. El plan y los horarios se cambian desde la pestaña "Plan y horarios" de la ficha.
export function AlumnoEdicionForm({ alumno, esPropietaria, onCancelar, onGuardado }: AlumnoEdicionFormProps) {
  const actualizacion = useActualizarAlumno(alumno.id_alumno);
  const tieneTutor = alumno.tutor !== null;
  const [datos, setDatos] = useState<AlumnoFormData>(() => datosDeEdicion(alumno));
  const [errores, setErrores] = useState<Record<string, string>>({});
  const menorDeEdad = esMenorDeEdad(datos.fecha_nacimiento);

  // Como en el alta: un error marcado se va apenas se corrige, pero no aparecen errores nuevos mientras se escribe.
  function cambiar(nuevos: AlumnoFormData) {
    setDatos(nuevos);
    setErrores((previos) => {
      if (Object.keys(previos).length === 0) return previos;
      const actuales = erroresDeEdicion(nuevos, { tieneTutor });
      return Object.fromEntries(Object.keys(previos).flatMap((campo) => (actuales[campo] ? [[campo, actuales[campo]]] : [])));
    });
  }

  function revisarCampo(campo: string) {
    const error = erroresDeEdicion(datos, { tieneTutor })[campo];
    if (error) setErrores((previos) => ({ ...previos, [campo]: error }));
  }

  function guardar(evento: FormEvent) {
    evento.preventDefault();
    const encontrados = erroresDeEdicion(datos, { tieneTutor });
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) return;

    const cambios = cuerpoDeEdicion(alumno, datos, { soloContacto: !esPropietaria });
    if (Object.keys(cambios).length === 0) {
      toast.info("No hay cambios para guardar.");
      onCancelar();
      return;
    }
    actualizacion.mutate(cambios, { onSuccess: onGuardado });
  }

  const primerError = Object.values(errores)[0];

  return (
    <form onSubmit={guardar} noValidate className="space-y-5 pb-24 lg:pb-0">
      <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 dark:border-slate-600 dark:bg-slate-800">
        <h2 className="text-base font-extrabold text-[#181C26] dark:text-white">Datos del alumno</h2>
        {!esPropietaria && (
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Podés cambiar el contacto y, si presentó el apto médico, las observaciones. Los datos personales y
            el apto los cambia la propietaria.
          </p>
        )}
        <div className="mt-4">
          <Paso1DatosPersonales
            modo="edicion"
            datos={datos}
            onChange={cambiar}
            errores={errores}
            onRevisarCampo={revisarCampo}
            edadCalculada={calcularEdad(datos.fecha_nacimiento)}
            menorDeEdad={menorDeEdad}
            tutorExistente={esPropietaria ? alumno.tutor : null}
            soloContacto={!esPropietaria}
          />
        </div>
      </section>

      {(primerError || actualizacion.isError) && (
        <p
          role="alert"
          className="rounded-lg bg-rose-50 p-3 text-sm font-semibold text-rose-800 dark:bg-rose-950/70 dark:text-rose-200"
        >
          {primerError ?? mensajeDeErrorApi(actualizacion.error, "No se pudieron guardar los cambios.")}
        </p>
      )}

      <div className="fixed inset-x-0 bottom-0 z-20 flex gap-2 border-t border-slate-300 bg-white/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur dark:border-slate-600 dark:bg-slate-900/95 lg:static lg:justify-end lg:rounded-xl lg:border lg:bg-transparent lg:p-4 lg:shadow-none lg:dark:bg-slate-800">
        <Button
          type="button"
          variant="outline"
          onClick={onCancelar}
          disabled={actualizacion.isPending}
          className="min-h-[48px] flex-1 lg:flex-none"
        >
          Cancelar
        </Button>
        <Button
          type="submit"
          disabled={actualizacion.isPending}
          className="min-h-[48px] flex-1 bg-[#BC1266] text-white hover:bg-[#9D1055] lg:flex-none"
        >
          {actualizacion.isPending ? <Loader2 aria-hidden="true" className="mr-2 h-4 w-4 animate-spin" /> : null}
          {actualizacion.isPending ? "Guardando…" : "Guardar cambios"}
        </Button>
      </div>
    </form>
  );
}
