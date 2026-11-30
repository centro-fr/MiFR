import type { Solicitante } from "../../../shared/utils/solicitante.types.js";
import type { ActualizarProgresoInput, RegistrarProgresoInput } from "../progreso/progreso.schemas.js";
import type { RegistroDeProgreso } from "../progreso/progreso.types.js";
import type { ActualizarRutinaInput, CrearRutinaInput } from "../rutina/rutina.schemas.js";
import type { Rutina } from "../rutina/rutina.types.js";
import type { ActualizarEjercicioInput, CrearEjercicioInput } from "../ejercicio/ejercicio.schemas.js";
import type { Ejercicio, EjercicioMasUsado, FiltroEjercicios } from "../ejercicio/ejercicio.types.js";
import type {
  ActualizarRutinaModeloInput,
  CrearRutinaModeloInput,
} from "../rutina-modelo/rutina-modelo.schemas.js";
import type { FiltroRutinasModelo, RutinaModelo } from "../rutina-modelo/rutina-modelo.types.js";

// Las partes de ILogicaRutinasYProgreso que usan los controllers de Rutina y de Progreso. La interfaz que
// provee el subsistema es la unión.
export interface ILogicaRutinas {
  crearRutina(input: CrearRutinaInput, solicitante: Solicitante): Promise<Rutina>;
  actualizarRutina(idRutina: number, input: ActualizarRutinaInput, solicitante: Solicitante): Promise<Rutina>;
  eliminarRutina(idRutina: number, solicitante: Solicitante): Promise<void>;
  listarRutinasDeAlumno(idAlumno: number, solicitante: Solicitante): Promise<Rutina[]>;
  // null: el alumno todav��a no tiene rutina.
  obtenerRutinaVigente(idAlumno: number, solicitante: Solicitante): Promise<Rutina | null>;
  obtenerMiRutina(solicitante: Solicitante): Promise<Rutina | null>;
  listarMiRutinas(solicitante: Solicitante): Promise<Rutina[]>;
}

export interface ILogicaProgreso {
  registrarProgreso(input: RegistrarProgresoInput, solicitante: Solicitante): Promise<RegistroDeProgreso>;
  listarProgresoDeAlumno(idAlumno: number, solicitante: Solicitante): Promise<RegistroDeProgreso[]>;
  actualizarProgreso(
    idRegistro: number,
    input: ActualizarProgresoInput,
    solicitante: Solicitante,
  ): Promise<RegistroDeProgreso>;
  eliminarProgreso(idRegistro: number, solicitante: Solicitante): Promise<void>;
  listarMiProgreso(solicitante: Solicitante): Promise<RegistroDeProgreso[]>;
}

export interface ILogicaEjercicios {
  listarEjercicios(filtro: FiltroEjercicios): Promise<Ejercicio[]>;
  listarEjerciciosMasUsados(limite: number): Promise<EjercicioMasUsado[]>;
  crearEjercicio(input: CrearEjercicioInput): Promise<Ejercicio>;
  actualizarEjercicio(idEjercicio: number, input: ActualizarEjercicioInput): Promise<Ejercicio>;
  eliminarEjercicio(idEjercicio: number): Promise<void>;
}

export interface ILogicaRutinasModelo {
  listarRutinasModelo(filtro: FiltroRutinasModelo): Promise<RutinaModelo[]>;
  crearRutinaModelo(input: CrearRutinaModeloInput): Promise<RutinaModelo>;
  actualizarRutinaModelo(idRutinaModelo: number, input: ActualizarRutinaModeloInput): Promise<RutinaModelo>;
  eliminarRutinaModelo(idRutinaModelo: number): Promise<void>;
}

// Interfaz del subsistema GestionRutinasYProgreso en la vista arquitect��nica (US-27 y US-28).
export interface ILogicaRutinasYProgreso
  extends ILogicaRutinas, ILogicaProgreso, ILogicaEjercicios, ILogicaRutinasModelo {}
