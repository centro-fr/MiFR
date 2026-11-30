import type { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { z } from "../../../shared/utils/zod.js";
import {
  cuerpoJson,
  respuestaJson,
  respuestasDeError,
  SEGURIDAD_BEARER,
} from "../../../shared/openapi/registro.js";
import {
  actualizarEjercicioSchema,
  crearEjercicioSchema,
  ejercicioIdParamsSchema,
  ejerciciosMasUsadosQuerySchema,
  listarEjerciciosQuerySchema,
} from "./ejercicio.schemas.js";

const ejercicioSchema = z
  .object({
    id_ejercicio: z.number().int(),
    nombre: z.string(),
    grupo_muscular: z.string().nullable(),
    equipamiento: z.string().nullable(),
    descripcion: z.string().nullable(),
  })
  .openapi("Ejercicio");

const ejercicioMasUsadoSchema = z
  .object({
    nombre: z.string(),
    usos: z.number().int().openapi({ description: "Veces que aparece en las rutinas cargadas" }),
  })
  .openapi("EjercicioMasUsado");

const quienAdministra =
  "Requiere RUTINAS_EDITAR (propietaria y profesoras). Los ejercicios son de todo el centro: cualquiera con el " +
  "permiso administra todos. Las rutinas guardan el nombre del ejercicio, así que editarlo o borrarlo no " +
  "cambia las rutinas ya cargadas.";

export function registrarDocumentacionEjercicio(registro: OpenAPIRegistry): void {
  const tags = ["Ejercicios"];
  const security = SEGURIDAD_BEARER;

  registro.registerPath({
    method: "get",
    path: "/ejercicios",
    tags,
    security,
    summary: "Listar los ejercicios del centro",
    description:
      "Requiere RUTINAS_VER. Ordenados por nombre; la búsqueda mira el nombre, el grupo muscular y el equipamiento.",
    request: { query: listarEjerciciosQuerySchema },
    responses: {
      200: respuestaJson("Ejercicios del centro", z.array(ejercicioSchema)),
      ...respuestasDeError(400, 401, 403),
    },
  });

  registro.registerPath({
    method: "get",
    path: "/ejercicios/mas-usados",
    tags,
    security,
    summary: "Los ejercicios más usados en las rutinas",
    description:
      "Requiere RUTINAS_VER. Cuenta por nombre los ejercicios de todas las rutinas cargadas (también las del " +
      "historial), sean del centro o del catálogo público, sin distinguir mayúsculas. De más a menos usado.",
    request: { query: ejerciciosMasUsadosQuerySchema },
    responses: {
      200: respuestaJson("Ejercicios más usados", z.array(ejercicioMasUsadoSchema)),
      ...respuestasDeError(400, 401, 403),
    },
  });

  registro.registerPath({
    method: "post",
    path: "/ejercicios",
    tags,
    security,
    summary: "Crear un ejercicio del centro",
    description: `${quienAdministra} El nombre no se puede repetir, sin distinguir mayúsculas (409).`,
    request: {
      body: cuerpoJson(
        crearEjercicioSchema.openapi("CrearEjercicio", {
          example: {
            nombre: "Puente de glúteos con banda",
            grupo_muscular: "Glúteos",
            equipamiento: "Banda",
          },
        }),
      ),
    },
    responses: {
      201: respuestaJson("Ejercicio creado", ejercicioSchema),
      ...respuestasDeError(400, 401, 403, 409),
    },
  });

  registro.registerPath({
    method: "patch",
    path: "/ejercicios/{id}",
    tags,
    security,
    summary: "Editar un ejercicio del centro",
    description: `${quienAdministra} Edición parcial: "" o null borra un campo opcional.`,
    request: {
      params: ejercicioIdParamsSchema,
      body: cuerpoJson(actualizarEjercicioSchema.openapi("ActualizarEjercicio")),
    },
    responses: {
      200: respuestaJson("Ejercicio editado", ejercicioSchema),
      ...respuestasDeError(400, 401, 403, 404, 409),
    },
  });

  registro.registerPath({
    method: "delete",
    path: "/ejercicios/{id}",
    tags,
    security,
    summary: "Borrar un ejercicio del centro",
    description: quienAdministra,
    request: { params: ejercicioIdParamsSchema },
    responses: {
      204: { description: "Ejercicio borrado" },
      ...respuestasDeError(400, 401, 403, 404),
    },
  });
}
