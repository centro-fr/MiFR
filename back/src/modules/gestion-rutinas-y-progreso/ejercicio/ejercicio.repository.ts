import type { Prisma, PrismaClient } from "@prisma/client";
import type { ActualizarEjercicioInput, CrearEjercicioInput } from "./ejercicio.schemas.js";
import type { Ejercicio, EjercicioMasUsado, FiltroEjercicios } from "./ejercicio.types.js";

export class EjercicioRepository {
  constructor(private readonly prisma: PrismaClient) {}

  listar({ busqueda, limit, offset }: FiltroEjercicios): Promise<Ejercicio[]> {
    const where: Prisma.ejerciciosWhereInput = busqueda
      ? {
          OR: [
            { nombre: { contains: busqueda, mode: "insensitive" } },
            { grupo_muscular: { contains: busqueda, mode: "insensitive" } },
            { equipamiento: { contains: busqueda, mode: "insensitive" } },
          ],
        }
      : {};
    return this.prisma.ejercicios.findMany({ where, orderBy: { nombre: "asc" }, take: limit, skip: offset });
  }

  buscarPorId(idEjercicio: number): Promise<Ejercicio | null> {
    return this.prisma.ejercicios.findUnique({ where: { id_ejercicio: idEjercicio } });
  }

  // Sin distinguir mayúsculas: "Sentadilla" y "sentadilla" son el mismo ejercicio para quien arma la rutina.
  buscarPorNombre(nombre: string): Promise<Ejercicio | null> {
    return this.prisma.ejercicios.findFirst({ where: { nombre: { equals: nombre, mode: "insensitive" } } });
  }

  crear(datos: CrearEjercicioInput): Promise<Ejercicio> {
    return this.prisma.ejercicios.create({ data: datos });
  }

  actualizar(idEjercicio: number, cambios: ActualizarEjercicioInput): Promise<Ejercicio> {
    return this.prisma.ejercicios.update({ where: { id_ejercicio: idEjercicio }, data: cambios });
  }

  async eliminar(idEjercicio: number): Promise<void> {
    await this.prisma.ejercicios.delete({ where: { id_ejercicio: idEjercicio } });
  }

  // Cuenta los ejercicios de todas las rutinas, también las del historial, agrupando sin distinguir
  // mayúsculas. El contenido es JSONB ({ dias: [{ ejercicios: [{ nombre }] }] }).
  async masUsados(limite: number): Promise<EjercicioMasUsado[]> {
    return this.prisma.$queryRaw<EjercicioMasUsado[]>`
      SELECT MIN(ejercicio->>'nombre') AS nombre, COUNT(*)::int AS usos
      FROM rutinas,
        jsonb_array_elements(rutinas.contenido->'dias') AS dia,
        jsonb_array_elements(dia->'ejercicios') AS ejercicio
      GROUP BY LOWER(ejercicio->>'nombre')
      ORDER BY usos DESC, nombre ASC
      LIMIT ${limite}`;
  }
}
