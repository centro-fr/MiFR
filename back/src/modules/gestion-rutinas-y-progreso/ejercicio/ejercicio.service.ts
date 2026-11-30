import { ConflictError, NotFoundError } from "../../../shared/errors/app-error.js";
import type { EjercicioRepository } from "./ejercicio.repository.js";
import type { ActualizarEjercicioInput, CrearEjercicioInput } from "./ejercicio.schemas.js";
import type { Ejercicio, EjercicioMasUsado, FiltroEjercicios } from "./ejercicio.types.js";

// Componente Ejercicio de GestionRutinasYProgreso: los ejercicios propios del centro. Son de todo el
// centro, así que cualquiera con RUTINAS_EDITAR (propietaria y profesoras) los administra.
export class EjercicioService {
  constructor(private readonly repositorio: EjercicioRepository) {}

  listar(filtro: FiltroEjercicios): Promise<Ejercicio[]> {
    return this.repositorio.listar(filtro);
  }

  listarMasUsados(limite: number): Promise<EjercicioMasUsado[]> {
    return this.repositorio.masUsados(limite);
  }

  async crear(input: CrearEjercicioInput): Promise<Ejercicio> {
    await this.verificarNombreLibre(input.nombre);
    return this.repositorio.crear(input);
  }

  async actualizar(idEjercicio: number, input: ActualizarEjercicioInput): Promise<Ejercicio> {
    await this.obtener(idEjercicio);
    if (input.nombre !== undefined) await this.verificarNombreLibre(input.nombre, idEjercicio);
    return this.repositorio.actualizar(idEjercicio, input);
  }

  // Las rutinas guardan el nombre del ejercicio: borrarlo no cambia las que ya lo usan.
  async eliminar(idEjercicio: number): Promise<void> {
    await this.obtener(idEjercicio);
    await this.repositorio.eliminar(idEjercicio);
  }

  private async obtener(idEjercicio: number): Promise<Ejercicio> {
    const ejercicio = await this.repositorio.buscarPorId(idEjercicio);
    if (!ejercicio) throw new NotFoundError("Ejercicio no encontrado");
    return ejercicio;
  }

  // UK_ejercicios_nombre distingue mayúsculas; esto evita "Plancha" y "plancha" como dos ejercicios.
  private async verificarNombreLibre(nombre: string, idPropio?: number): Promise<void> {
    const existente = await this.repositorio.buscarPorNombre(nombre);
    if (existente && existente.id_ejercicio !== idPropio) {
      throw new ConflictError(`Ya existe un ejercicio con el nombre "${existente.nombre}"`);
    }
  }
}
