import type { PrismaClient } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RutinaModeloRepository } from "../rutina-modelo.repository.js";

const prisma = {
  rutinas_modelo: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
};

const CONTENIDO = {
  dias: [
    { nombre: "Día 1", ejercicios: [{ nombre: "Gato-camello", series: 2, repeticiones: "10", notas: null }] },
  ],
};
const MOVILIDAD = { id_rutina_modelo: 4, nombre: "Movilidad", contenido: CONTENIDO, observaciones: null };

describe("RutinaModeloRepository", () => {
  let repositorio: RutinaModeloRepository;

  beforeEach(() => {
    vi.clearAllMocks();
    repositorio = new RutinaModeloRepository(prisma as unknown as PrismaClient);
  });

  it("listar ordena por nombre, pagina y filtra por nombre si hay búsqueda", async () => {
    prisma.rutinas_modelo.findMany.mockResolvedValue([MOVILIDAD]);

    expect(await repositorio.listar({ limit: 50, offset: 0 })).toEqual([MOVILIDAD]);
    await repositorio.listar({ busqueda: "movi", limit: 10, offset: 5 });

    expect(prisma.rutinas_modelo.findMany).toHaveBeenNthCalledWith(1, {
      where: {},
      orderBy: { nombre: "asc" },
      take: 50,
      skip: 0,
    });
    expect(prisma.rutinas_modelo.findMany).toHaveBeenNthCalledWith(2, {
      where: { nombre: { contains: "movi", mode: "insensitive" } },
      orderBy: { nombre: "asc" },
      take: 10,
      skip: 5,
    });
  });

  it("buscarPorId y buscarPorNombre devuelven null si no hay fila", async () => {
    prisma.rutinas_modelo.findUnique.mockResolvedValue(null);
    prisma.rutinas_modelo.findFirst.mockResolvedValue(null);

    expect(await repositorio.buscarPorId(4)).toBeNull();
    expect(await repositorio.buscarPorNombre("movilidad")).toBeNull();
    expect(prisma.rutinas_modelo.findUnique).toHaveBeenCalledWith({ where: { id_rutina_modelo: 4 } });
    expect(prisma.rutinas_modelo.findFirst).toHaveBeenCalledWith({
      where: { nombre: { equals: "movilidad", mode: "insensitive" } },
    });
  });

  it("buscarPorId y buscarPorNombre devuelven el modelo encontrado", async () => {
    prisma.rutinas_modelo.findUnique.mockResolvedValue(MOVILIDAD);
    prisma.rutinas_modelo.findFirst.mockResolvedValue(MOVILIDAD);

    expect(await repositorio.buscarPorId(4)).toEqual(MOVILIDAD);
    expect(await repositorio.buscarPorNombre("Movilidad")).toEqual(MOVILIDAD);
  });

  it("crear guarda el contenido como JSON", async () => {
    prisma.rutinas_modelo.create.mockResolvedValue(MOVILIDAD);

    expect(
      await repositorio.crear({ nombre: "Movilidad", contenido: CONTENIDO, observaciones: null }),
    ).toEqual(MOVILIDAD);
    expect(prisma.rutinas_modelo.create).toHaveBeenCalledWith({
      data: { nombre: "Movilidad", contenido: CONTENIDO, observaciones: null },
    });
  });

  it("actualizar cambia solo los campos que vienen, el contenido incluido", async () => {
    prisma.rutinas_modelo.update.mockResolvedValue(MOVILIDAD);

    await repositorio.actualizar(4, { nombre: "Movilidad 2" });
    await repositorio.actualizar(4, { contenido: CONTENIDO });

    expect(prisma.rutinas_modelo.update).toHaveBeenNthCalledWith(1, {
      where: { id_rutina_modelo: 4 },
      data: { nombre: "Movilidad 2" },
    });
    expect(prisma.rutinas_modelo.update).toHaveBeenNthCalledWith(2, {
      where: { id_rutina_modelo: 4 },
      data: { contenido: CONTENIDO },
    });
  });

  it("eliminar borra por la clave", async () => {
    await repositorio.eliminar(4);

    expect(prisma.rutinas_modelo.delete).toHaveBeenCalledWith({ where: { id_rutina_modelo: 4 } });
  });
});
