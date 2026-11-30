import type { rutinas_modelo } from "@prisma/client";
import type { Paginacion } from "../../../shared/utils/esquemas-paginacion.js";
import type { ContenidoRutina } from "../rutina/rutina.schemas.js";

export interface FiltroRutinasModelo extends Paginacion {
  busqueda?: string;
}

// El contenido es JSONB en la base; lo validó el schema al guardarlo.
export type RutinaModelo = Omit<rutinas_modelo, "contenido"> & { contenido: ContenidoRutina };
