import { Router } from "express";
import type { ControlDeAcceso } from "../../../shared/middlewares/auth.js";
import { validate } from "../../../shared/middlewares/validate.js";
import type { ILogicaEjercicios } from "../interface/i-logica-rutinas-y-progreso.js";
import { createEjercicioController } from "./ejercicio.controller.js";
import {
  actualizarEjercicioSchema,
  crearEjercicioSchema,
  ejercicioIdParamsSchema,
  ejerciciosMasUsadosQuerySchema,
  listarEjerciciosQuerySchema,
} from "./ejercicio.schemas.js";

// Leer pide RUTINAS_VER y administrar, RUTINAS_EDITAR: los mismos permisos con los que se arma una rutina.
export function createEjercicioRoutes(logica: ILogicaEjercicios, acceso: ControlDeAcceso): Router {
  const router = Router();
  const controller = createEjercicioController(logica);
  const ver = acceso.permiso("RUTINAS_VER");
  const editar = acceso.permiso("RUTINAS_EDITAR");

  router.get(
    "/ejercicios",
    acceso.sesion,
    ver,
    validate({ query: listarEjerciciosQuerySchema }),
    controller.listar,
  );
  router.get(
    "/ejercicios/mas-usados",
    acceso.sesion,
    ver,
    validate({ query: ejerciciosMasUsadosQuerySchema }),
    controller.masUsados,
  );
  router.post(
    "/ejercicios",
    acceso.sesion,
    editar,
    validate({ body: crearEjercicioSchema }),
    controller.crear,
  );
  router.patch(
    "/ejercicios/:id",
    acceso.sesion,
    editar,
    validate({ params: ejercicioIdParamsSchema, body: actualizarEjercicioSchema }),
    controller.actualizar,
  );
  router.delete(
    "/ejercicios/:id",
    acceso.sesion,
    editar,
    validate({ params: ejercicioIdParamsSchema }),
    controller.eliminar,
  );

  return router;
}
