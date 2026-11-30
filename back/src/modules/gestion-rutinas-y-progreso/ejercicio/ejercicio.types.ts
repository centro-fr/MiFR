import type { ejercicios } from "@prisma/client";
import type { Paginacion } from "../../../shared/utils/esquemas-paginacion.js";

export type Ejercicio = ejercicios;

export interface FiltroEjercicios extends Paginacion {
  busqueda?: string;
}

// Cuántas veces aparece un nombre de ejercicio en las rutinas cargadas, sea del centro o del catálogo
// público: las rutinas guardan el nombre, no el id.
export interface EjercicioMasUsado {
  nombre: string;
  usos: number;
}
