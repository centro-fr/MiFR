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
import { CAMPO_MODAL, FILA_DE_CAMPOS_MODAL } from "@/components/ui/estilos-modal";
import { useGuardarEjercicio } from "@/features/rutinas/hooks/use-ejercicios";
import {
  aGuardarEjercicioBody,
  crearEjercicioFormSchema,
  valoresDeEjercicio,
  type EjercicioFormValues,
} from "@/features/rutinas/schemas/ejercicio-form";
import type { EjercicioDelCentro } from "@/types/rutinas";

const ETIQUETA = "text-sm font-bold text-slate-800 dark:text-slate-200";
const CAMPO = "h-11 rounded-xl border-slate-200 bg-white text-sm dark:border-slate-800 dark:bg-slate-900";
const ERROR = "text-xs font-semibold text-rose-600";

interface Props {
  /** null para crear uno nuevo. */
  ejercicio: EjercicioDelCentro | null;
  /** Los nombres de los otros ejercicios del centro, para avisar del repetido antes de guardar. */
  nombresOcupados: string[];
  onClose: () => void;
}

export function DialogoEjercicio({ ejercicio, nombresOcupados, onClose }: Props) {
  const guardar = useGuardarEjercicio();
  const schema = useMemo(() => crearEjercicioFormSchema(nombresOcupados), [nombresOcupados]);
  const formulario = useForm<EjercicioFormValues>({
    resolver: zodResolver(schema),
    defaultValues: valoresDeEjercicio(ejercicio),
  });
  const { register, formState: { errors } } = formulario;

  const enviar = formulario.handleSubmit(async (valores) => {
    try {
      await guardar.mutateAsync({ id: ejercicio?.id ?? null, cuerpo: aGuardarEjercicioBody(valores) });
      toast.success(ejercicio ? "Ejercicio actualizado." : "Ejercicio creado.");
      onClose();
    } catch (error) {
      toast.error(mensajeDeErrorApi(error, "No se pudo guardar el ejercicio."));
    }
  });

  return (
    <Dialog open onOpenChange={(abierto) => !abierto && !guardar.isPending && onClose()}>
      <ModalContenido>
        <ModalCabecera
          titulo={ejercicio ? "Editar ejercicio" : "Nuevo ejercicio"}
          descripcion="Aparece en el buscador al armar una rutina, junto con el catálogo."
        />
        <ModalFormulario onSubmit={(e) => void enviar(e)}>
          <ModalCuerpo>
            <div className={CAMPO_MODAL}>
              <label htmlFor="ejercicio-nombre" className={ETIQUETA}>
                Nombre <span className="text-primary">*</span>
              </label>
              <Input
                id="ejercicio-nombre"
                placeholder="Ej: Puente de glúteos con banda"
                aria-invalid={Boolean(errors.nombre)}
                {...register("nombre")}
                className={CAMPO}
              />
              {errors.nombre && <p className={ERROR}>{errors.nombre.message}</p>}
            </div>

            <div className={FILA_DE_CAMPOS_MODAL}>
              <div className={CAMPO_MODAL}>
                <label htmlFor="ejercicio-grupo" className={ETIQUETA}>
                  Grupo muscular <span className="font-normal text-slate-400">(opcional)</span>
                </label>
                <Input id="ejercicio-grupo" placeholder="Ej: Glúteos" {...register("grupoMuscular")} className={CAMPO} />
                {errors.grupoMuscular && <p className={ERROR}>{errors.grupoMuscular.message}</p>}
              </div>
              <div className={CAMPO_MODAL}>
                <label htmlFor="ejercicio-equipamiento" className={ETIQUETA}>
                  Equipamiento <span className="font-normal text-slate-400">(opcional)</span>
                </label>
                <Input id="ejercicio-equipamiento" placeholder="Ej: Banda" {...register("equipamiento")} className={CAMPO} />
                {errors.equipamiento && <p className={ERROR}>{errors.equipamiento.message}</p>}
              </div>
            </div>

            <div className={CAMPO_MODAL}>
              <label htmlFor="ejercicio-descripcion" className={ETIQUETA}>
                Cómo se hace <span className="font-normal text-slate-400">(opcional)</span>
              </label>
              <Textarea
                id="ejercicio-descripcion"
                rows={3}
                placeholder="Ej: Acostada boca arriba, subir la cadera apretando los glúteos."
                {...register("descripcion")}
                className="rounded-xl border-slate-200 bg-white text-sm dark:border-slate-800 dark:bg-slate-900"
              />
              {errors.descripcion && <p className={ERROR}>{errors.descripcion.message}</p>}
            </div>
          </ModalCuerpo>
          <ModalPie>
            <BotonModalSecundario disabled={guardar.isPending} onClick={onClose}>
              Cancelar
            </BotonModalSecundario>
            <BotonModalPrincipal type="submit" disabled={guardar.isPending}>
              {guardar.isPending ? "Guardando..." : ejercicio ? "Guardar cambios" : "Crear ejercicio"}
            </BotonModalPrincipal>
          </ModalPie>
        </ModalFormulario>
      </ModalContenido>
    </Dialog>
  );
}
