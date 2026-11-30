import type { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { z } from "../../../shared/utils/zod.js";
import {
  cuerpoJson,
  respuestaJson,
  respuestasDeError,
  SEGURIDAD_BEARER,
} from "../../../shared/openapi/registro.js";
import {
  actualizarRutinaModeloSchema,
  crearRutinaModeloSchema,
  listarRutinasModeloQuerySchema,
  rutinaModeloIdParamsSchema,
} from "./rutina-modelo.schemas.js";

const rutinaModeloSchema = z
  .object({
    id_rutina_modelo: z.number().int(),
    nombre: z.string(),
    contenido: z.object({
      dias: z.array(
        z.object({
          nombre: z.string(),
          ejercicios: z.array(
            z.object({
              nombre: z.string(),
              series: z.number().int(),
              repeticiones: z.string(),
              notas: z.string().nullable(),
            }),
          ),
        }),
      ),
    }),
    observaciones: z.string().nullable(),
  })
  .openapi("RutinaModelo");

const quienAdministra =
  "Requiere RUTINAS_EDITAR (propietaria y profesoras). Los modelos son de todo el centro: cualquiera con el " +
  "permiso administra todos. Al cargar la rutina de un alumno se copia el contenido, así que editar o borrar " +
  "un modelo no cambia las rutinas ya cargadas.";

export function registrarDocumentacionRutinaModelo(registro: OpenAPIRegistry): void {
  const tags = ["Rutinas modelo"];
  const security = SEGURIDAD_BEARER;

  registro.registerPath({
    method: "get",
    path: "/rutinas-modelo",
    tags,
    security,
    summary: "Listar las rutinas modelo",
    description: "Requiere RUTINAS_VER. Ordenadas por nombre, con su contenido para copiarlo a una rutina.",
    request: { query: listarRutinasModeloQuerySchema },
    responses: {
      200: respuestaJson("Rutinas modelo", z.array(rutinaModeloSchema)),
      ...respuestasDeError(400, 401, 403),
    },
  });

  registro.registerPath({
    method: "post",
    path: "/rutinas-modelo",
    tags,
    security,
    summary: "Crear una rutina modelo",
    description: `${quienAdministra} El nombre no se puede repetir, sin distinguir mayúsculas (409).`,
    request: {
      body: cuerpoJson(
        crearRutinaModeloSchema.openapi("CrearRutinaModelo", {
          example: {
            nombre: "Movilidad",
            contenido: {
              dias: [
                {
                  nombre: "Día 1",
                  ejercicios: [{ nombre: "Gato-camello", series: 2, repeticiones: "10", notas: null }],
                },
              ],
            },
          },
        }),
      ),
    },
    responses: {
      201: respuestaJson("Rutina modelo creada", rutinaModeloSchema),
      ...respuestasDeError(400, 401, 403, 409),
    },
  });

  registro.registerPath({
    method: "patch",
    path: "/rutinas-modelo/{id}",
    tags,
    security,
    summary: "Editar una rutina modelo",
    description: `${quienAdministra} Edición parcial: el contenido, si viene, reemplaza al anterior entero.`,
    request: {
      params: rutinaModeloIdParamsSchema,
      body: cuerpoJson(actualizarRutinaModeloSchema.openapi("ActualizarRutinaModelo")),
    },
    responses: {
      200: respuestaJson("Rutina modelo editada", rutinaModeloSchema),
      ...respuestasDeError(400, 401, 403, 404, 409),
    },
  });

  registro.registerPath({
    method: "delete",
    path: "/rutinas-modelo/{id}",
    tags,
    security,
    summary: "Borrar una rutina modelo",
    description: quienAdministra,
    request: { params: rutinaModeloIdParamsSchema },
    responses: {
      204: { description: "Rutina modelo borrada" },
      ...respuestasDeError(400, 401, 403, 404),
    },
  });
}
