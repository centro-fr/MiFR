import type { PrismaClient } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EjercicioRepository } from "../ejercicio.repository.js";

const prisma = {
  $queryRaw: vi.fn(),
  ejercicios: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
};

const PLANCHA = {
  id_ejercicio: 3,
  nombre: "Plancha",
  grupo_muscular: null,
  equipamiento: null,
  descripcion: null,
};

describe("EjercicioRepository", () => {
  let repositorio: EjercicioRepository;

  beforeEach(() => {
    vi.clearAllMocks();
    repositorio = new EjercicioRepository(prisma as unknown as PrismaClient);
  });

  it("listar ordena por nombre y pagina sin filtrar si no hay búsqueda", async () => {
    prisma.ejercicios.findMany.mockResolvedValue([PLANCHA]);

    expect(await repositorio.listar({ limit: 50, offset: 10 })).toEqual([PLANCHA]);
    expect(prisma.ejercicios.findMany).toHaveBeenCalledWith({
      where: {},
      orderBy: { nombre: "asc" },
      take: 50,
      skip: 10,
    });
  });

  it("listar busca en el nombre, el grupo muscular y el equipamiento sin distinguir mayúsculas", async () => {
    prisma.ejercicios.findMany.mockResolvedValue([]);

    await repositorio.listar({ busqueda: "banda", limit: 20, offset: 0 });

    expect(prisma.ejercicios.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          OR: [
            { nombre: { contains: "banda", mode: "insensitive" } },
            { grupo_muscular: { contains: "banda", mode: "insensitive" } },
            { equipamiento: { contains: "banda", mode: "insensitive" } },
          ],
        },
      }),
    );
  });

  it("buscarPorId busca por la clave", async () => {
    prisma.ejercicios.findUnique.mockResolvedValue(PLANCHA);

    expect(await repositorio.buscarPorId(3)).toEqual(PLANCHA);
    expect(prisma.ejercicios.findUnique).toHaveBeenCalledWith({ where: { id_ejercicio: 3 } });
  });

  it("buscarPorNombre compara sin distinguir mayúsculas", async () => {
    prisma.ejercicios.findFirst.mockResolvedValue(null);

    expect(await repositorio.buscarPorNombre("PLANCHA")).toBeNull();
    expect(prisma.ejercicios.findFirst).toHaveBeenCalledWith({
      where: { nombre: { equals: "PLANCHA", mode: "insensitive" } },
    });
  });

  it("crear, actualizar y eliminar escriben sobre la tabla de ejercicios", async () => {
    prisma.ejercicios.create.mockResolvedValue(PLANCHA);
    prisma.ejercicios.update.mockResolvedValue({ ...PLANCHA, equipamiento: "Colchoneta" });
    const alta = { nombre: "Plancha", grupo_muscular: null, equipamiento: null, descripcion: null };

    expect(await repositorio.crear(alta)).toEqual(PLANCHA);
    expect(await repositorio.actualizar(3, { equipamiento: "Colchoneta" })).toEqual({
      ...PLANCHA,
      equipamiento: "Colchoneta",
    });
    await repositorio.eliminar(3);

    expect(prisma.ejercicios.create).toHaveBeenCalledWith({ data: alta });
    expect(prisma.ejercicios.update).toHaveBeenCalledWith({
      where: { id_ejercicio: 3 },
      data: { equipamiento: "Colchoneta" },
    });
    expect(prisma.ejercicios.delete).toHaveBeenCalledWith({ where: { id_ejercicio: 3 } });
  });

  it("masUsados cuenta los ejercicios del contenido de las rutinas, con el límite como parámetro", async () => {
    prisma.$queryRaw.mockResolvedValue([{ nombre: "Sentadilla", usos: 4 }]);

    expect(await repositorio.masUsados(5)).toEqual([{ nombre: "Sentadilla", usos: 4 }]);
    const [partes, ...valores] = prisma.$queryRaw.mock.calls[0] as [TemplateStringsArray, ...unknown[]];
    expect(partes.join("?")).toContain("jsonb_array_elements(dia->'ejercicios')");
    expect(partes.join("?")).toContain("GROUP BY LOWER(ejercicio->>'nombre')");
    expect(valores).toEqual([5]);
  });
});
