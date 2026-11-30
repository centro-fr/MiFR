import { z } from "zod";
import { apiClient } from "@/api/client";
import {
  ejercicioDelCentroApiSchema,
  ejercicioMasUsadoApiSchema,
  rutinaModeloApiSchema,
  type EjercicioDelCentroApi,
  type GuardarEjercicioBody,
  type GuardarRutinaModeloBody,
  type RutinaModeloApi,
} from "@/features/rutinas/schemas/rutinas";
import type { EjercicioDelCentro, EjercicioMasUsado, RutinaModelo } from "@/types/rutinas";

// Ejercicios del centro y rutinas modelo. Leer pide RUTINAS_VER; administrar, RUTINAS_EDITAR (propietaria y
// profesoras). Los nombres no se repiten, sin distinguir mayúsculas: el back responde 409.

/** El back no devuelve más de 100 por pedido. */
export const TOPE_POR_PEDIDO = 100;

function aEjercicio(api: EjercicioDelCentroApi): EjercicioDelCentro {
  return {
    id: api.id_ejercicio,
    nombre: api.nombre,
    grupoMuscular: api.grupo_muscular,
    equipamiento: api.equipamiento,
    descripcion: api.descripcion,
  };
}

function aRutinaModelo(api: RutinaModeloApi): RutinaModelo {
  return { id: api.id_rutina_modelo, nombre: api.nombre, dias: api.contenido.dias, observaciones: api.observaciones };
}

export async function listarEjerciciosDelCentro(busqueda = ""): Promise<EjercicioDelCentro[]> {
  const { data } = await apiClient.get("/ejercicios", {
    params: { ...(busqueda.trim() ? { busqueda: busqueda.trim() } : {}), limit: TOPE_POR_PEDIDO },
  });
  return z.array(ejercicioDelCentroApiSchema).parse(data).map(aEjercicio);
}

export async function listarEjerciciosMasUsados(limite: number): Promise<EjercicioMasUsado[]> {
  const { data } = await apiClient.get("/ejercicios/mas-usados", { params: { limit: limite } });
  return z.array(ejercicioMasUsadoApiSchema).parse(data);
}

export async function crearEjercicio(cuerpo: GuardarEjercicioBody): Promise<EjercicioDelCentro> {
  const { data } = await apiClient.post("/ejercicios", cuerpo);
  return aEjercicio(ejercicioDelCentroApiSchema.parse(data));
}

export async function actualizarEjercicio(id: number, cuerpo: Partial<GuardarEjercicioBody>): Promise<EjercicioDelCentro> {
  const { data } = await apiClient.patch(`/ejercicios/${encodeURIComponent(id)}`, cuerpo);
  return aEjercicio(ejercicioDelCentroApiSchema.parse(data));
}

/** Las rutinas guardan el nombre: borrarlo no cambia las que ya lo usan. */
export async function eliminarEjercicio(id: number): Promise<void> {
  await apiClient.delete(`/ejercicios/${encodeURIComponent(id)}`);
}

export async function listarRutinasModelo(busqueda = ""): Promise<RutinaModelo[]> {
  const { data } = await apiClient.get("/rutinas-modelo", {
    params: { ...(busqueda.trim() ? { busqueda: busqueda.trim() } : {}), limit: TOPE_POR_PEDIDO },
  });
  return z.array(rutinaModeloApiSchema).parse(data).map(aRutinaModelo);
}

export async function crearRutinaModelo(cuerpo: GuardarRutinaModeloBody): Promise<RutinaModelo> {
  const { data } = await apiClient.post("/rutinas-modelo", cuerpo);
  return aRutinaModelo(rutinaModeloApiSchema.parse(data));
}

export async function actualizarRutinaModelo(id: number, cuerpo: Partial<GuardarRutinaModeloBody>): Promise<RutinaModelo> {
  const { data } = await apiClient.patch(`/rutinas-modelo/${encodeURIComponent(id)}`, cuerpo);
  return aRutinaModelo(rutinaModeloApiSchema.parse(data));
}

/** Las rutinas cargadas desde un modelo son copias: borrarlo no las cambia. */
export async function eliminarRutinaModelo(id: number): Promise<void> {
  await apiClient.delete(`/rutinas-modelo/${encodeURIComponent(id)}`);
}
