import { useEffect, useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { mensajeDeErrorApi } from "@/api/errores";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CampoFecha } from "@/components/formulario/campo-fecha";
import { useActualizarRutina, useCrearRutina, useEliminarRutina } from "@/features/rutinas/hooks/use-rutinas";
import {
  aActualizarRutinaBody,
  aCrearRutinaBody,
  crearRutinaFormSchema,
  valoresDeRutina,
  valoresIniciales,
  type RutinaFormValues,
} from "@/features/rutinas/schemas/rutina-form";
import { EditorDiasRutina } from "@/features/rutinas/components/editor-dias-rutina";
import { SelectorDeRutinaModelo } from "@/features/rutinas/components/selector-rutina-modelo";

import type { Rutina } from "@/types/rutinas";
import { cn } from "@/utils/cn";
import { fechaActualArgentina } from "@/utils/fecha";
import { CABECERA_MODAL, CAMPO_MODAL, CONTENIDO_MODAL, CUERPO_MODAL, DESCRIPCION_MODAL, FILA_DE_CAMPOS_MODAL, PIE_MODAL, TITULO_MODAL } from "@/components/ui/estilos-modal";

interface PropsDialogoRutina {
  abierto: boolean;
  idAlumno: number;
  nombreAlumno: string;
  rutinaAEditar?: Rutina | null;
  rutinasExistentes?: Rutina[];
  vigente?: Rutina | null;
  onClose: () => void;
}

export function DialogoRutina({
  abierto,
  idAlumno,
  nombreAlumno,
  rutinaAEditar,
  rutinasExistentes,
  onClose,
}: PropsDialogoRutina) {
  const rutinaTarget = rutinaAEditar ?? null;
  const esEdicion = Boolean(rutinaTarget);

  const crear = useCrearRutina(idAlumno);
  const actualizar = useActualizarRutina(idAlumno);
  const eliminar = useEliminarRutina(idAlumno);
  const enviando = crear.isPending || actualizar.isPending || eliminar.isPending;
  const [confirmandoEliminar, setConfirmandoEliminar] = useState(false);

  const nombresOcupados = useMemo(
    () =>
      (rutinasExistentes ?? [])
        .filter((r) => (esEdicion ? r.id !== rutinaTarget?.id : true))
        .map((r) => r.nombre),
    [rutinasExistentes, esEdicion, rutinaTarget],
  );

  const schema = useMemo(() => crearRutinaFormSchema(nombresOcupados), [nombresOcupados]);

  const formulario = useForm<RutinaFormValues>({
    resolver: zodResolver(schema),
    defaultValues: rutinaTarget ? valoresDeRutina(rutinaTarget) : valoresIniciales(fechaActualArgentina()),
  });

  const { register, handleSubmit, formState: { errors } } = formulario;

  useEffect(() => {
    if (abierto) {
      formulario.reset(rutinaTarget ? valoresDeRutina(rutinaTarget) : valoresIniciales(fechaActualArgentina()));
    }
  }, [abierto, rutinaTarget, formulario]);

  const guardar = handleSubmit(async (valores) => {
    try {
      if (esEdicion && rutinaTarget) {
        await actualizar.mutateAsync({ idRutina: rutinaTarget.id, cuerpo: aActualizarRutinaBody(valores) });
        toast.success("Rutina actualizada.");
      } else {
        await crear.mutateAsync(aCrearRutinaBody(idAlumno, valores));
        toast.success("Rutina creada.");
      }
      onClose();
    } catch (error) {
      toast.error(mensajeDeErrorApi(error, "No se pudo guardar la rutina."));
    }
  });

  return (
    <>
      <Dialog open={abierto} onOpenChange={(abrir) => !abrir && onClose()}>
        <DialogContent className={cn(CONTENIDO_MODAL, "max-w-2xl")}>
        <DialogHeader className={CABECERA_MODAL}>
          <DialogTitle className={TITULO_MODAL}>
            {esEdicion ? "Editar rutina" : "Nueva rutina"}
          </DialogTitle>
          <DialogDescription className={DESCRIPCION_MODAL}>
            {esEdicion
              ? `Para ${nombreAlumno}. Modificá los ejercicios o días de la rutina.`
              : `Para ${nombreAlumno}. Creá una nueva rutina distribuyendo los ejercicios por día.`}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={(e) => void guardar(e)} noValidate className={cn(CUERPO_MODAL, "flex flex-col gap-5 space-y-0")}>
          {/* Al crearla, la rutina modelo de la que parte (opcional) */}
          {!esEdicion && <SelectorDeRutinaModelo formulario={formulario} />}

          {/* Nombre de la rutina */}
          <div className={CAMPO_MODAL}>
            <label htmlFor="nombre-rutina" className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Nombre <span className="text-primary">*</span>
            </label>
            <Input
              id="nombre-rutina"
              placeholder="Ej: Movilidad y core"
              {...register("nombre")}
              className="h-10 rounded-xl border-slate-200 bg-white font-medium dark:border-slate-800 dark:bg-slate-900"
            />
            {errors.nombre && <p className="text-xs font-semibold text-rose-600">{errors.nombre.message}</p>}
          </div>

          {/* Fechas: Desde y Hasta */}
          <div className={FILA_DE_CAMPOS_MODAL}>
            <div className={CAMPO_MODAL}>
              <label htmlFor="desde-rutina" className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Desde <span className="text-primary">*</span>
              </label>
              <CampoFecha
                id="desde-rutina"
                name="desde"
                value={formulario.watch("desde") ?? ""}
                onChange={(v) => formulario.setValue("desde", v, { shouldValidate: true })}
                className="h-10 rounded-xl border-slate-200 bg-white font-medium dark:border-slate-800 dark:bg-slate-900"
              />
              {errors.desde && <p className="text-xs font-semibold text-rose-600">{errors.desde.message}</p>}
            </div>

            <div className={CAMPO_MODAL}>
              <label htmlFor="hasta-rutina" className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Hasta <span className="font-normal text-slate-400">(opcional)</span>
              </label>
              <CampoFecha
                id="hasta-rutina"
                name="hasta"
                value={formulario.watch("hasta") ?? ""}
                onChange={(v) => formulario.setValue("hasta", v, { shouldValidate: true })}
                className="h-10 rounded-xl border-slate-200 bg-white font-medium dark:border-slate-800 dark:bg-slate-900"
              />
              {errors.hasta && <p className="text-xs font-semibold text-rose-600">{errors.hasta.message}</p>}
            </div>
          </div>

          <EditorDiasRutina formulario={formulario} />

          {/* Observaciones */}
          <div className={cn(CAMPO_MODAL, "pt-1")}>
            <label htmlFor="observaciones-rutina" className="text-xs font-bold text-slate-800 dark:text-slate-200">
              Observaciones <span className="font-normal text-slate-400">(opcional)</span>
            </label>
            <textarea
              id="observaciones-rutina"
              rows={2}
              placeholder="Ej: Ojo: cuidar la rodilla izquierda, sin saltos."
              {...register("observaciones")}
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
            />
          </div>

          {/* Footer de acciones estilo Cobrar en Alumnos-Lista */}
          <div className={cn(PIE_MODAL, "-mx-6 -mb-5 mt-2")}>
            {esEdicion && rutinaTarget && (
              <Button
                type="button"
                variant="ghost"
                disabled={enviando}
                onClick={() => setConfirmandoEliminar(true)}
                className="mr-auto rounded-xl px-3 font-bold text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/30 cursor-pointer"
              >
                <Trash2 className="size-4 mr-1.5" />
                Eliminar rutina
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              disabled={enviando}
              onClick={onClose}
              className="rounded-xl border-slate-200 bg-white px-4 font-bold text-slate-600 dark:border-white/15 dark:bg-transparent dark:text-slate-200 dark:hover:bg-white/10"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={enviando}
              className="rounded-xl bg-primary px-4 font-bold text-white shadow-md hover:bg-primary-dark"
            >
              {enviando ? "Guardando..." : esEdicion ? "Guardar cambios" : "Crear rutina"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>

    {/* Diálogo de confirmación para eliminar */}
    {confirmandoEliminar && rutinaTarget && (
      <AlertDialog open={confirmandoEliminar} onOpenChange={setConfirmandoEliminar}>
        <AlertDialogContent className={cn(CONTENIDO_MODAL, "max-w-md")}>
          <AlertDialogHeader className={CABECERA_MODAL}>
            <AlertDialogTitle className={TITULO_MODAL}>
              ¿Seguro que desea eliminar?
            </AlertDialogTitle>
            <AlertDialogDescription className={DESCRIPCION_MODAL}>
              Se eliminará la rutina <strong className="text-slate-900 dark:text-white">&quot;{rutinaTarget.nombre}&quot;</strong> del alumno {nombreAlumno}. Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className={PIE_MODAL}>
            <AlertDialogCancel
              disabled={eliminar.isPending}
              className="rounded-xl border-slate-200 bg-white px-4 font-bold text-slate-600 dark:border-white/15 dark:bg-transparent dark:text-slate-200 dark:hover:bg-white/10"
            >
              Cancelar
            </AlertDialogCancel>
            <Button
              type="button"
              disabled={eliminar.isPending}
              onClick={async () => {
                try {
                  await eliminar.mutateAsync(rutinaTarget.id);
                  toast.success("Rutina eliminada.");
                  setConfirmandoEliminar(false);
                  onClose();
                } catch (err) {
                  toast.error(mensajeDeErrorApi(err, "No se pudo eliminar la rutina."));
                }
              }}
              className="rounded-xl bg-rose-600 px-4 font-bold text-white shadow-md hover:bg-rose-700 dark:bg-rose-600 dark:hover:bg-rose-700"
            >
              {eliminar.isPending ? "Eliminando..." : "Eliminar rutina"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    )}
  </>
);
}
