import { useMemo } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { mensajeDeErrorApi } from "@/api/errores";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  BotonModalPrincipal,
  BotonModalSecundario,
  ModalCabecera,
  ModalContenido,
  ModalCuerpo,
  ModalFormulario,
  ModalPie,
} from "@/components/ui/estructura-modal";
import { CAMPO_MODAL } from "@/components/ui/estilos-modal";
import { EditorDiasRutina } from "@/features/rutinas/components/editor-dias-rutina";
import { useGuardarRutinaModelo } from "@/features/rutinas/hooks/use-ejercicios";
import {
  aGuardarRutinaModeloBody,
  crearRutinaFormSchema,
  valoresDeModelo,
  type RutinaFormValues,
} from "@/features/rutinas/schemas/rutina-form";
import type { RutinaModelo } from "@/types/rutinas";
import { fechaActualArgentina } from "@/utils/fecha";

const ETIQUETA = "text-sm font-bold text-slate-800 dark:text-slate-200";

interface Props {
  /** null para crear uno nuevo. */
  modelo: RutinaModelo | null;
  nombresOcupados: string[];
  onClose: () => void;
}

export function DialogoRutinaModelo({ modelo, nombresOcupados, onClose }: Props) {
  const guardar = useGuardarRutinaModelo();
  const schema = useMemo(
    () => crearRutinaFormSchema(nombresOcupados, "Ya hay una rutina modelo con este nombre."),
    [nombresOcupados],
  );
  const formulario = useForm<RutinaFormValues>({
    resolver: zodResolver(schema),
    defaultValues: valoresDeModelo(modelo, fechaActualArgentina()),
  });
  const { register, formState: { errors } } = formulario;

  const enviar = formulario.handleSubmit(async (valores) => {
    try {
      await guardar.mutateAsync({ id: modelo?.id ?? null, cuerpo: aGuardarRutinaModeloBody(valores) });
      toast.success(modelo ? "Rutina modelo actualizada." : "Rutina modelo creada.");
      onClose();
    } catch (error) {
      toast.error(mensajeDeErrorApi(error, "No se pudo guardar la rutina modelo."));
    }
  });

  return (
    <Dialog open onOpenChange={(abierto) => !abierto && !guardar.isPending && onClose()}>
      <ModalContenido className="max-w-2xl">
        <ModalCabecera
          titulo={modelo ? "Editar rutina modelo" : "Nueva rutina modelo"}
          descripcion="Al cargar la rutina de un alumno se copian sus días y ejercicios. Cambiar el modelo no cambia las rutinas ya cargadas."
        />
        <ModalFormulario onSubmit={(e) => void enviar(e)}>
          <ModalCuerpo>
            <div className={CAMPO_MODAL}>
              <label htmlFor="modelo-nombre" className={ETIQUETA}>
                Nombre <span className="text-primary">*</span>
              </label>
              <Input
                id="modelo-nombre"
                placeholder="Ej: Movilidad"
                aria-invalid={Boolean(errors.nombre)}
                {...register("nombre")}
                className="h-11 rounded-xl border-slate-200 bg-white text-sm dark:border-slate-800 dark:bg-slate-900"
              />
              {errors.nombre && <p className="text-xs font-semibold text-rose-600">{errors.nombre.message}</p>}
            </div>

            <EditorDiasRutina formulario={formulario} />

            <div className={CAMPO_MODAL}>
              <label htmlFor="modelo-observaciones" className={ETIQUETA}>
                Observaciones <span className="font-normal text-slate-400">(opcional)</span>
              </label>
              <Textarea
                id="modelo-observaciones"
                rows={2}
                placeholder="Ej: Para la entrada en calor o los días de descarga."
                {...register("observaciones")}
                className="rounded-xl border-slate-200 bg-white text-sm dark:border-slate-800 dark:bg-slate-900"
              />
              {errors.observaciones && (
                <p className="text-xs font-semibold text-rose-600">{errors.observaciones.message}</p>
              )}
            </div>
          </ModalCuerpo>
          <ModalPie>
            <BotonModalSecundario disabled={guardar.isPending} onClick={onClose}>
              Cancelar
            </BotonModalSecundario>
            <BotonModalPrincipal type="submit" disabled={guardar.isPending}>
              {guardar.isPending ? "Guardando..." : modelo ? "Guardar cambios" : "Crear rutina modelo"}
            </BotonModalPrincipal>
          </ModalPie>
        </ModalFormulario>
      </ModalContenido>
    </Dialog>
  );
}
