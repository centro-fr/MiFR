import { z } from "../../../shared/utils/zod.js";
import { paginacionSchema } from "../../../shared/utils/esquemas-paginacion.js";
import { idDesdeTextoSchema } from "../../../shared/utils/esquemas-id.js";
import {
  textoBusquedaSchema,
  textoOpcionalSchema,
  textoSchema,
} from "../../../shared/utils/esquemas-texto.js";

const nombre = textoSchema(80);
const grupoMuscular = textoOpcionalSchema(40);
const equipamiento = textoOpcionalSchema(40);
const descripcion = textoOpcionalSchema(500, { multilinea: true });

export const crearEjercicioSchema = z.object({
  nombre,
  grupo_muscular: grupoMuscular.optional().transform((valor) => valor ?? null),
  equipamiento: equipamiento.optional().transform((valor) => valor ?? null),
  descripcion: descripcion.optional().transform((valor) => valor ?? null),
});

// Edición parcial: un campo que no viene no se toca; "" o null lo borra.
export const actualizarEjercicioSchema = z
  .object({
    nombre: nombre.optional(),
    grupo_muscular: grupoMuscular.optional(),
    equipamiento: equipamiento.optional(),
    descripcion: descripcion.optional(),
  })
  .refine((cambios) => Object.keys(cambios).length > 0, {
    message: "Debe enviar al menos un campo para actualizar",
  });

export const ejercicioIdParamsSchema = z.object({ id: idDesdeTextoSchema });

export const listarEjerciciosQuerySchema = z.object({
  busqueda: textoBusquedaSchema(80).optional(),
  ...paginacionSchema(50),
});

export const ejerciciosMasUsadosQuerySchema = z.object({
  limit: paginacionSchema(10).limit,
});

export type CrearEjercicioInput = z.infer<typeof crearEjercicioSchema>;
export type ActualizarEjercicioInput = z.infer<typeof actualizarEjercicioSchema>;
export type ListarEjerciciosQuery = z.infer<typeof listarEjerciciosQuerySchema>;
export type EjerciciosMasUsadosQuery = z.infer<typeof ejerciciosMasUsadosQuerySchema>;
