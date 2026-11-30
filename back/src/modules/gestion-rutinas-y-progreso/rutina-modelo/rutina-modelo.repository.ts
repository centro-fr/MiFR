import type { Prisma, PrismaClient, rutinas_modelo } from "@prisma/client";
import type { ContenidoRutina } from "../rutina/rutina.schemas.js";
import type { ActualizarRutinaModeloInput, CrearRutinaModeloInput } from "./rutina-modelo.schemas.js";
import type { FiltroRutinasModelo, RutinaModelo } from "./rutina-modelo.types.js";

function aRutinaModelo(fila: rutinas_modelo): RutinaModelo {
  return { ...fila, contenido: fila.contenido as unknown as ContenidoRutina };
}

export class RutinaModeloRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listar({ busqueda, limit, offset }: FiltroRutinasModelo): Promise<RutinaModelo[]> {
    const filas = await this.prisma.rutinas_modelo.findMany({
      where: busqueda ? { nombre: { contains: busqueda, mode: "insensitive" } } : {},
      orderBy: { nombre: "asc" },
      take: limit,
      skip: offset,
    });
    return filas.map(aRutinaModelo);
  }

  async buscarPorId(idRutinaModelo: number): Promise<RutinaModelo | null> {
    const fila = await this.prisma.rutinas_modelo.findUnique({ where: { id_rutina_modelo: idRutinaModelo } });
    return fila ? aRutinaModelo(fila) : null;
  }

  async buscarPorNombre(nombre: string): Promise<RutinaModelo | null> {
    const fila = await this.prisma.rutinas_modelo.findFirst({
      where: { nombre: { equals: nombre, mode: "insensitive" } },
    });
    return fila ? aRutinaModelo(fila) : null;
  }

  async crear({ contenido, ...datos }: CrearRutinaModeloInput): Promise<RutinaModelo> {
    const fila = await this.prisma.rutinas_modelo.create({
      data: { ...datos, contenido: contenido as unknown as Prisma.InputJsonValue },
    });
    return aRutinaModelo(fila);
  }

  async actualizar(
    idRutinaModelo: number,
    { contenido, ...cambios }: ActualizarRutinaModeloInput,
  ): Promise<RutinaModelo> {
    const data: Prisma.rutinas_modeloUpdateInput = { ...cambios };
    if (contenido !== undefined) data.contenido = contenido as unknown as Prisma.InputJsonValue;
    const fila = await this.prisma.rutinas_modelo.update({
      where: { id_rutina_modelo: idRutinaModelo },
      data,
    });
    return aRutinaModelo(fila);
  }

  async eliminar(idRutinaModelo: number): Promise<void> {
    await this.prisma.rutinas_modelo.delete({ where: { id_rutina_modelo: idRutinaModelo } });
  }
}
