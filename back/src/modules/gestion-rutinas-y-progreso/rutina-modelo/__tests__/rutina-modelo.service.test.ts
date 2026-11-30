import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConflictError, NotFoundError } from "../../../../shared/errors/app-error.js";
import type { RutinaModeloRepository } from "../rutina-modelo.repository.js";
import { RutinaModeloService } from "../rutina-modelo.service.js";

const CONTENIDO = {
  dias: [
    { nombre: "Día 1", ejercicios: [{ nombre: "Gato-camello", series: 2, repeticiones: "10", notas: null }] },
  ],
};
const MOVILIDAD = { id_rutina_modelo: 4, nombre: "Movilidad", contenido: CONTENIDO, observaciones: null };
const ALTA = { nombre: "Movilidad", contenido: CONTENIDO, observaciones: null };

function crearRepositorioMock() {
  return {
    listar: vi.fn(),
    buscarPorId: vi.fn(),
    buscarPorNombre: vi.fn(),
    crear: vi.fn(),
    actualizar: vi.fn(),
    eliminar: vi.fn(),
  };
}

describe("RutinaModeloService", () => {
  let repositorio: ReturnType<typeof crearRepositorioMock>;
  let service: RutinaModeloService;

  beforeEach(() => {
    repositorio = crearRepositorioMock();
    service = new RutinaModeloService(repositorio as unknown as RutinaModeloRepository);
  });

  it("listar devuelve los modelos del repositorio con el filtro recibido", async () => {
    repositorio.listar.mockResolvedValue([MOVILIDAD]);

    expect(await service.listar({ limit: 50, offset: 0 })).toEqual([MOVILIDAD]);
    expect(repositorio.listar).toHaveBeenCalledWith({ limit: 50, offset: 0 });
  });

  it("crear guarda el modelo si el nombre está libre", async () => {
    repositorio.buscarPorNombre.mockResolvedValue(null);
    repositorio.crear.mockResolvedValue(MOVILIDAD);

    expect(await service.crear(ALTA)).toEqual(MOVILIDAD);
    expect(repositorio.crear).toHaveBeenCalledWith(ALTA);
  });

  it("crear lanza ConflictError si ya hay un modelo con ese nombre", async () => {
    repositorio.buscarPorNombre.mockResolvedValue(MOVILIDAD);

    await expect(service.crear({ ...ALTA, nombre: "movilidad" })).rejects.toThrow(
      new ConflictError('Ya existe una rutina modelo con el nombre "Movilidad"'),
    );
    expect(repositorio.crear).not.toHaveBeenCalled();
  });

  it("actualizar guarda los cambios y no revisa el nombre si no cambia", async () => {
    repositorio.buscarPorId.mockResolvedValue(MOVILIDAD);
    repositorio.actualizar.mockResolvedValue(MOVILIDAD);

    expect(await service.actualizar(4, { contenido: CONTENIDO })).toEqual(MOVILIDAD);
    expect(repositorio.buscarPorNombre).not.toHaveBeenCalled();
    expect(repositorio.actualizar).toHaveBeenCalledWith(4, { contenido: CONTENIDO });
  });

  it("actualizar deja conservar el nombre propio y rechaza el de otro modelo", async () => {
    repositorio.buscarPorId.mockResolvedValue(MOVILIDAD);
    repositorio.buscarPorNombre.mockResolvedValueOnce(MOVILIDAD);
    repositorio.actualizar.mockResolvedValue(MOVILIDAD);

    expect(await service.actualizar(4, { nombre: "Movilidad" })).toEqual(MOVILIDAD);

    repositorio.buscarPorNombre.mockResolvedValueOnce({
      ...MOVILIDAD,
      id_rutina_modelo: 8,
      nombre: "Fuerza",
    });
    await expect(service.actualizar(4, { nombre: "Fuerza" })).rejects.toBeInstanceOf(ConflictError);
  });

  it("actualizar y eliminar lanzan NotFoundError si el modelo no existe", async () => {
    repositorio.buscarPorId.mockResolvedValue(null);

    await expect(service.actualizar(4, { nombre: "Movilidad" })).rejects.toThrow(
      new NotFoundError("Rutina modelo no encontrada"),
    );
    await expect(service.eliminar(4)).rejects.toBeInstanceOf(NotFoundError);
    expect(repositorio.actualizar).not.toHaveBeenCalled();
    expect(repositorio.eliminar).not.toHaveBeenCalled();
  });

  it("eliminar borra un modelo que existe", async () => {
    repositorio.buscarPorId.mockResolvedValue(MOVILIDAD);

    await service.eliminar(4);

    expect(repositorio.eliminar).toHaveBeenCalledWith(4);
  });
});
