import { Router } from "express";
import type { ControlDeAcceso } from "../../../shared/middlewares/auth.js";
import { validate } from "../../../shared/middlewares/validate.js";
import type { ILogicaRutinasModelo } from "../interface/i-logica-rutinas-y-progreso.js";
import { createRutinaModeloController } from "./rutina-modelo.controller.js";
import {
  actualizarRutinaModeloSchema,
  crearRutinaModeloSchema,
  listarRutinasModeloQuerySchema,
  rutinaModeloIdParamsSchema,
} from "./rutina-modelo.schemas.js";

// Leer pide RUTINAS_VER y administrar, RUTINAS_EDITAR: los mismos permisos con los que se arma una rutina.
export function createRutinaModeloRoutes(logica: ILogicaRutinasModelo, acceso: ControlDeAcceso): Router {
  const router = Router();
  const controller = createRutinaModeloController(logica);
  const ver = acceso.permiso("RUTINAS_VER");
  const editar = acceso.permiso("RUTINAS_EDITAR");

  router.get(
    "/rutinas-modelo",
    acceso.sesion,
    ver,
    validate({ query: listarRutinasModeloQuerySchema }),
    controller.listar,
  );
  router.post(
    "/rutinas-modelo",
    acceso.sesion,
    editar,
    validate({ body: crearRutinaModeloSchema }),
    controller.crear,
  );
  router.patch(
    "/rutinas-modelo/:id",
    acceso.sesion,
    editar,
    validate({ params: rutinaModeloIdParamsSchema, body: actualizarRutinaModeloSchema }),
    controller.actualizar,
  );
  router.delete(
    "/rutinas-modelo/:id",
    acceso.sesion,
    editar,
    validate({ params: rutinaModeloIdParamsSchema }),
    controller.eliminar,
  );

  return router;
}
