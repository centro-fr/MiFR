import { ConflictError, NotFoundError } from "../../../shared/errors/app-error.js";
import type { RutinaModeloRepository } from "./rutina-modelo.repository.js";
import type { ActualizarRutinaModeloInput, CrearRutinaModeloInput } from "./rutina-modelo.schemas.js";
import type { FiltroRutinasModelo, RutinaModelo } from "./rutina-modelo.types.js";

// Componente RutinaModelo de GestionRutinasYProgreso: rutinas armadas sin alumno (ej. Movilidad). El front
// copia su contenido al cargar la rutina de un alumno, así que editar o borrar un modelo no cambia las
// rutinas ya cargadas. Son de todo el centro: las administra cualquiera con RUTINAS_EDITAR.
export class RutinaModeloService {
  constructor(private readonly repositorio: RutinaModeloRepository) {}

  listar(filtro: FiltroRutinasModelo): Promise<RutinaModelo[]> {
    return this.repositorio.listar(filtro);
  }

  async crear(input: CrearRutinaModeloInput): Promise<RutinaModelo> {
    await this.verificarNombreLibre(input.nombre);
    return this.repositorio.crear(input);
  }

  async actualizar(idRutinaModelo: number, input: ActualizarRutinaModeloInput): Promise<RutinaModelo> {
    await this.obtener(idRutinaModelo);
    if (input.nombre !== undefined) await this.verificarNombreLibre(input.nombre, idRutinaModelo);
    return this.repositorio.actualizar(idRutinaModelo, input);
  }

  async eliminar(idRutinaModelo: number): Promise<void> {
    await this.obtener(idRutinaModelo);
    await this.repositorio.eliminar(idRutinaModelo);
  }

  private async obtener(idRutinaModelo: number): Promise<RutinaModelo> {
    const modelo = await this.repositorio.buscarPorId(idRutinaModelo);
    if (!modelo) throw new NotFoundError("Rutina modelo no encontrada");
    return modelo;
  }

  private async verificarNombreLibre(nombre: string, idPropio?: number): Promise<void> {
    const existente = await this.repositorio.buscarPorNombre(nombre);
    if (existente && existente.id_rutina_modelo !== idPropio) {
      throw new ConflictError(`Ya existe una rutina modelo con el nombre "${existente.nombre}"`);
    }
  }
}
