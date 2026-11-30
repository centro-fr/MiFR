import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConflictError, NotFoundError } from "../../../../shared/errors/app-error.js";
import type { EjercicioRepository } from "../ejercicio.repository.js";
import { EjercicioService } from "../ejercicio.service.js";

const PLANCHA = {
  id_ejercicio: 3,
  nombre: "Plancha",
  grupo_muscular: null,
  equipamiento: null,
  descripcion: null,
};
const ALTA = { nombre: "Plancha", grupo_muscular: null, equipamiento: null, descripcion: null };

function crearRepositorioMock() {
  return {
    listar: vi.fn(),
    masUsados: vi.fn(),
    buscarPorId: vi.fn(),
    buscarPorNombre: vi.fn(),
    crear: vi.fn(),
    actualizar: vi.fn(),
    eliminar: vi.fn(),
  };
}

describe("EjercicioService", () => {
  let repositorio: ReturnType<typeof crearRepositorioMock>;
  let service: EjercicioService;

  beforeEach(() => {
    repositorio = crearRepositorioMock();
    service = new EjercicioService(repositorio as unknown as EjercicioRepository);
  });

  it("listar devuelve los ejercicios del repositorio con el filtro recibido", async () => {
    repositorio.listar.mockResolvedValue([PLANCHA]);

    expect(await service.listar({ busqueda: "pla", limit: 50, offset: 0 })).toEqual([PLANCHA]);
    expect(repositorio.listar).toHaveBeenCalledWith({ busqueda: "pla", limit: 50, offset: 0 });
  });

  it("listarMasUsados pide al repositorio el límite recibido", async () => {
    repositorio.masUsados.mockResolvedValue([{ nombre: "Sentadilla", usos: 3 }]);

    expect(await service.listarMasUsados(10)).toEqual([{ nombre: "Sentadilla", usos: 3 }]);
    expect(repositorio.masUsados).toHaveBeenCalledWith(10);
  });

  it("crear guarda el ejercicio si el nombre está libre", async () => {
    repositorio.buscarPorNombre.mockResolvedValue(null);
    repositorio.crear.mockResolvedValue(PLANCHA);

    expect(await service.crear(ALTA)).toEqual(PLANCHA);
    expect(repositorio.crear).toHaveBeenCalledWith(ALTA);
  });

  it("crear lanza ConflictError si ya hay un ejercicio con ese nombre, aunque cambien las mayúsculas", async () => {
    repositorio.buscarPorNombre.mockResolvedValue(PLANCHA);

    await expect(service.crear({ ...ALTA, nombre: "PLANCHA" })).rejects.toThrow(
      new ConflictError('Ya existe un ejercicio con el nombre "Plancha"'),
    );
    expect(repositorio.crear).not.toHaveBeenCalled();
  });

  it("actualizar guarda los cambios de un ejercicio que existe", async () => {
    repositorio.buscarPorId.mockResolvedValue(PLANCHA);
    repositorio.actualizar.mockResolvedValue({ ...PLANCHA, equipamiento: "Colchoneta" });

    expect(await service.actualizar(3, { equipamiento: "Colchoneta" })).toEqual({
      ...PLANCHA,
      equipamiento: "Colchoneta",
    });
    expect(repositorio.buscarPorNombre).not.toHaveBeenCalled();
  });

  it("actualizar deja cambiar solo las mayúsculas del nombre propio", async () => {
    repositorio.buscarPorId.mockResolvedValue(PLANCHA);
    repositorio.buscarPorNombre.mockResolvedValue(PLANCHA);
    repositorio.actualizar.mockResolvedValue({ ...PLANCHA, nombre: "PLANCHA" });

    expect(await service.actualizar(3, { nombre: "PLANCHA" })).toEqual({ ...PLANCHA, nombre: "PLANCHA" });
  });

  it("actualizar lanza ConflictError si el nombre nuevo es de otro ejercicio", async () => {
    repositorio.buscarPorId.mockResolvedValue(PLANCHA);
    repositorio.buscarPorNombre.mockResolvedValue({ ...PLANCHA, id_ejercicio: 9, nombre: "Sentadilla" });

    await expect(service.actualizar(3, { nombre: "sentadilla" })).rejects.toBeInstanceOf(ConflictError);
    expect(repositorio.actualizar).not.toHaveBeenCalled();
  });

  it("actualizar lanza NotFoundError si el ejercicio no existe", async () => {
    repositorio.buscarPorId.mockResolvedValue(null);

    await expect(service.actualizar(3, { nombre: "Plancha" })).rejects.toThrow(
      new NotFoundError("Ejercicio no encontrado"),
    );
  });

  it("eliminar borra un ejercicio que existe", async () => {
    repositorio.buscarPorId.mockResolvedValue(PLANCHA);

    await service.eliminar(3);

    expect(repositorio.eliminar).toHaveBeenCalledWith(3);
  });

  it("eliminar lanza NotFoundError si el ejercicio no existe", async () => {
    repositorio.buscarPorId.mockResolvedValue(null);

    await expect(service.eliminar(3)).rejects.toBeInstanceOf(NotFoundError);
    expect(repositorio.eliminar).not.toHaveBeenCalled();
  });
});
