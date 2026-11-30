import type { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { registrarDocumentacionProgreso } from "./progreso/progreso.openapi.js";
import { registrarDocumentacionRutina } from "./rutina/rutina.openapi.js";
import { registrarDocumentacionEjercicio } from "./ejercicio/ejercicio.openapi.js";
import { registrarDocumentacionRutinaModelo } from "./rutina-modelo/rutina-modelo.openapi.js";

export function registrarDocumentacionGestionRutinasYProgreso(registro: OpenAPIRegistry): void {
  registrarDocumentacionRutina(registro);
  registrarDocumentacionProgreso(registro);
  registrarDocumentacionEjercicio(registro);
  registrarDocumentacionRutinaModelo(registro);
}
