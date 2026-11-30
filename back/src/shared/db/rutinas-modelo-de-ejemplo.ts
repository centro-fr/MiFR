import type { Prisma, PrismaClient } from "@prisma/client";
import type { ContenidoRutina } from "../../modules/gestion-rutinas-y-progreso/rutina/rutina.schemas.js";

// Rutinas modelo para probar en una base local que al cargar la rutina de un alumno se puede partir de una.
// Los ejercicios llevan los nombres del catálogo público del front, así se ven con su GIF.

interface RutinaModeloDeEjemplo {
  nombre: string;
  observaciones: string | null;
  contenido: ContenidoRutina;
}

const ejercicio = (nombre: string, series: number, repeticiones: string, notas: string | null = null) => ({
  nombre,
  series,
  repeticiones,
  notas,
});

export const RUTINAS_MODELO_DE_EJEMPLO: RutinaModeloDeEjemplo[] = [
  {
    nombre: "Movilidad",
    observaciones: "Para la entrada en calor o los días de descarga.",
    contenido: {
      dias: [
        {
          nombre: "Día 1 · Movilidad general",
          ejercicios: [
            ejercicio("Pájaro perro (bird dog)", 3, "10", "Alternando lados"),
            ejercicio("Puente de glúteos", 3, "12"),
            ejercicio("Plancha lateral", 3, "20 s"),
          ],
        },
      ],
    },
  },
  {
    nombre: "Fuerza general 2 días",
    observaciones: null,
    contenido: {
      dias: [
        {
          nombre: "Día 1 · Tren inferior",
          ejercicios: [
            ejercicio("Sentadilla goblet", 4, "10-12"),
            ejercicio("Peso muerto rumano", 3, "10"),
            ejercicio("Estocadas", 3, "10", "Por pierna"),
            ejercicio("Elevación de talones de pie", 3, "15"),
          ],
        },
        {
          nombre: "Día 2 · Tren superior y core",
          ejercicios: [
            ejercicio("Press plano con mancuernas", 4, "10"),
            ejercicio("Remo con mancuerna a una mano", 3, "12"),
            ejercicio("Vuelos laterales con mancuernas", 3, "12"),
            ejercicio("Plancha frontal", 3, "30 s"),
          ],
        },
      ],
    },
  },
];

/** Idempotente: una rutina modelo que ya existe (por nombre) no se toca. */
export async function cargarRutinasModeloDeEjemplo(prisma: PrismaClient): Promise<number> {
  let creadas = 0;
  for (const modelo of RUTINAS_MODELO_DE_EJEMPLO) {
    const existente = await prisma.rutinas_modelo.findUnique({ where: { nombre: modelo.nombre } });
    if (existente) continue;
    await prisma.rutinas_modelo.create({
      data: { ...modelo, contenido: modelo.contenido as unknown as Prisma.InputJsonValue },
    });
    creadas += 1;
  }
  return creadas;
}
