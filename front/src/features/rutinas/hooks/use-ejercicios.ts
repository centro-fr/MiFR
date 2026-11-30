import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  actualizarEjercicio,
  actualizarRutinaModelo,
  crearEjercicio,
  crearRutinaModelo,
  eliminarEjercicio,
  eliminarRutinaModelo,
  listarEjerciciosDelCentro,
  listarEjerciciosMasUsados,
  listarRutinasModelo,
} from "@/features/rutinas/api/ejercicios-api";
import { cargarEjerciciosDataset } from "@/features/rutinas/data/catalogo-ejercicios";
import type { GuardarEjercicioBody, GuardarRutinaModeloBody } from "@/features/rutinas/schemas/rutinas";

const EJERCICIOS_KEY = ["ejercicios"] as const;
/** Cambia cada vez que se guarda una rutina: use-rutinas la invalida. */
export const MAS_USADOS_KEY = [...EJERCICIOS_KEY, "mas-usados"] as const;
const RUTINAS_MODELO_KEY = ["rutinas-modelo"] as const;

// Cambian solo cuando alguien del centro los administra, y eso invalida la consulta.
const CINCO_MINUTOS = 5 * 60_000;

/**
 * El catálogo público (un JSON estático del front): no cambia mientras dura la sesión. Va con su propia clave
 * para que administrar los ejercicios del centro no lo vuelva a descargar.
 */
export function useCatalogoDeEjercicios(enabled = true) {
  return useQuery({
    queryKey: ["catalogo-publico-ejercicios"],
    queryFn: cargarEjerciciosDataset,
    staleTime: Number.POSITIVE_INFINITY,
    enabled,
  });
}

export function useEjerciciosDelCentro(busqueda = "", enabled = true) {
  return useQuery({
    queryKey: [...EJERCICIOS_KEY, "listado", busqueda.trim()],
    queryFn: () => listarEjerciciosDelCentro(busqueda),
    staleTime: CINCO_MINUTOS,
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** Se usa al armar una rutina: muestra primero lo que el centro más carga. */
export function useEjerciciosMasUsados(limite = 8, enabled = true) {
  return useQuery({
    queryKey: [...MAS_USADOS_KEY, limite],
    queryFn: () => listarEjerciciosMasUsados(limite),
    staleTime: CINCO_MINUTOS,
    enabled,
  });
}

export function useGuardarEjercicio() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, cuerpo }: { id: number | null; cuerpo: GuardarEjercicioBody }) =>
      id === null ? crearEjercicio(cuerpo) : actualizarEjercicio(id, cuerpo),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: EJERCICIOS_KEY }),
  });
}

export function useEliminarEjercicio() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => eliminarEjercicio(id),
    // Si otra persona ya lo borró, el 404 igual tiene que sacarlo de la lista.
    onSettled: () => queryClient.invalidateQueries({ queryKey: EJERCICIOS_KEY }),
  });
}

export function useRutinasModelo(busqueda = "", enabled = true) {
  return useQuery({
    queryKey: [...RUTINAS_MODELO_KEY, busqueda.trim()],
    queryFn: () => listarRutinasModelo(busqueda),
    staleTime: CINCO_MINUTOS,
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useGuardarRutinaModelo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, cuerpo }: { id: number | null; cuerpo: GuardarRutinaModeloBody }) =>
      id === null ? crearRutinaModelo(cuerpo) : actualizarRutinaModelo(id, cuerpo),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: RUTINAS_MODELO_KEY }),
  });
}

export function useEliminarRutinaModelo() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => eliminarRutinaModelo(id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: RUTINAS_MODELO_KEY }),
  });
}
