import { z } from "../../../shared/utils/zod.js";
import { paginacionSchema } from "../../../shared/utils/esquemas-paginacion.js";
import { idDesdeTextoSchema } from "../../../shared/utils/esquemas-id.js";
import {
  textoBusquedaSchema,
  textoOpcionalSchema,
  textoSchema,
} from "../../../shared/utils/esquemas-texto.js";
import { contenidoRutinaSchema } from "../rutina/rutina.schemas.js";

const nombre = textoSchema(100);
const observaciones = textoOpcionalSchema(500, { multilinea: true });

// El contenido tiene la misma forma que el de una rutina: al cargar una se copia tal cual.
export const crearRutinaModeloSchema = z.object({
  nombre,
  contenido: contenidoRutinaSchema,
  observaciones: observaciones.optional().transform((valor) => valor ?? null),
});

export const actualizarRutinaModeloSchema = z
  .object({
    nombre: nombre.optional(),
    contenido: contenidoRutinaSchema.optional(),
    observaciones: observaciones.optional(),
  })
  .refine((cambios) => Object.keys(cambios).length > 0, {
    message: "Debe enviar al menos un campo para actualizar",
  });

export const rutinaModeloIdParamsSchema = z.object({ id: idDesdeTextoSchema });

export const listarRutinasModeloQuerySchema = z.object({
  busqueda: textoBusquedaSchema(100).optional(),
  ...paginacionSchema(50),
});

export type CrearRutinaModeloInput = z.infer<typeof crearRutinaModeloSchema>;
export type ActualizarRutinaModeloInput = z.infer<typeof actualizarRutinaModeloSchema>;
export type ListarRutinasModeloQuery = z.infer<typeof listarRutinasModeloQuerySchema>;
