import type { Request, Response } from "express";
import type { ILogicaEjercicios } from "../interface/i-logica-rutinas-y-progreso.js";
import type {
  ActualizarEjercicioInput,
  CrearEjercicioInput,
  EjerciciosMasUsadosQuery,
  ListarEjerciciosQuery,
} from "./ejercicio.schemas.js";

export function createEjercicioController(logica: ILogicaEjercicios) {
  return {
    async listar(req: Request, res: Response): Promise<void> {
      res.json(await logica.listarEjercicios(req.query as unknown as ListarEjerciciosQuery));
    },

    async masUsados(req: Request, res: Response): Promise<void> {
      const { limit } = req.query as unknown as EjerciciosMasUsadosQuery;
      res.json(await logica.listarEjerciciosMasUsados(limit));
    },

    async crear(req: Request, res: Response): Promise<void> {
      res.status(201).json(await logica.crearEjercicio(req.body as CrearEjercicioInput));
    },

    async actualizar(req: Request, res: Response): Promise<void> {
      res.json(await logica.actualizarEjercicio(Number(req.params.id), req.body as ActualizarEjercicioInput));
    },

    async eliminar(req: Request, res: Response): Promise<void> {
      await logica.eliminarEjercicio(Number(req.params.id));
      res.status(204).send();
    },
  };
}
