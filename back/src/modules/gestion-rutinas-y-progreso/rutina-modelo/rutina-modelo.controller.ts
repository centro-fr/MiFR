import type { Request, Response } from "express";
import type { ILogicaRutinasModelo } from "../interface/i-logica-rutinas-y-progreso.js";
import type {
  ActualizarRutinaModeloInput,
  CrearRutinaModeloInput,
  ListarRutinasModeloQuery,
} from "./rutina-modelo.schemas.js";

export function createRutinaModeloController(logica: ILogicaRutinasModelo) {
  return {
    async listar(req: Request, res: Response): Promise<void> {
      res.json(await logica.listarRutinasModelo(req.query as unknown as ListarRutinasModeloQuery));
    },

    async crear(req: Request, res: Response): Promise<void> {
      res.status(201).json(await logica.crearRutinaModelo(req.body as CrearRutinaModeloInput));
    },

    async actualizar(req: Request, res: Response): Promise<void> {
      res.json(
        await logica.actualizarRutinaModelo(Number(req.params.id), req.body as ActualizarRutinaModeloInput),
      );
    },

    async eliminar(req: Request, res: Response): Promise<void> {
      await logica.eliminarRutinaModelo(Number(req.params.id));
      res.status(204).send();
    },
  };
}
