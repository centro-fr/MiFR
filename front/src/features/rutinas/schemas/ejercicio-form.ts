import { z } from "zod";
import type { GuardarEjercicioBody } from "@/features/rutinas/schemas/rutinas";
import { problemaDelTexto, textoOpcional } from "@/features/rutinas/schemas/texto-libre";
import type { EjercicioDelCentro } from "@/types/rutinas";

// Replica crearEjercicioSchema del back: nombre obligatorio de hasta 80 caracteres y con alguna letra;
// grupo muscular y equipamiento hasta 40; descripción hasta 500, con saltos de línea.

export interface EjercicioFormValues {
  nombre: string;
  grupoMuscular: string;
  equipamiento: string;
  descripcion: string;
}

const LARGO = { nombre: 80, grupoMuscular: 40, equipamiento: 40, descripcion: 500 } as const;

function problemaOpcional(texto: string, maximo: number, multilinea = false): string | null {
  const limpio = texto.trim();
  return limpio === "" ? null : problemaDelTexto(limpio, { maximo, multilinea });
}

export function crearEjercicioFormSchema(nombresOcupados: string[] = []) {
  const ocupados = new Set(nombresOcupados.map((nombre) => nombre.trim().toLocaleLowerCase("es")));
  return z
    .object({ nombre: z.string(), grupoMuscular: z.string(), equipamiento: z.string(), descripcion: z.string() })
    .superRefine((valores, ctx) => {
      const nombre = valores.nombre.trim();
      const problemas: [keyof EjercicioFormValues, string | null][] = [
        [
          "nombre",
          nombre === ""
            ? "Escribí el nombre del ejercicio."
            : (problemaDelTexto(nombre, { maximo: LARGO.nombre }) ??
              (ocupados.has(nombre.toLocaleLowerCase("es")) ? "Ya hay un ejercicio con este nombre." : null)),
        ],
        ["grupoMuscular", problemaOpcional(valores.grupoMuscular, LARGO.grupoMuscular)],
        ["equipamiento", problemaOpcional(valores.equipamiento, LARGO.equipamiento)],
        ["descripcion", problemaOpcional(valores.descripcion, LARGO.descripcion, true)],
      ];
      for (const [campo, mensaje] of problemas) {
        if (mensaje) ctx.addIssue({ code: z.ZodIssueCode.custom, path: [campo], message: mensaje });
      }
    });
}

export function valoresDeEjercicio(ejercicio: EjercicioDelCentro | null): EjercicioFormValues {
  return {
    nombre: ejercicio?.nombre ?? "",
    grupoMuscular: ejercicio?.grupoMuscular ?? "",
    equipamiento: ejercicio?.equipamiento ?? "",
    descripcion: ejercicio?.descripcion ?? "",
  };
}

export function aGuardarEjercicioBody(valores: EjercicioFormValues): GuardarEjercicioBody {
  return {
    nombre: valores.nombre.trim(),
    grupo_muscular: textoOpcional(valores.grupoMuscular),
    equipamiento: textoOpcional(valores.equipamiento),
    descripcion: textoOpcional(valores.descripcion),
  };
}
