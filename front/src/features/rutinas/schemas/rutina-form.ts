import { z } from "zod";
import type { CrearRutinaBody, GuardarRutinaModeloBody } from "@/features/rutinas/schemas/rutinas";
import { problemaDelTexto, textoOpcional } from "@/features/rutinas/schemas/texto-libre";
import type { DiaDeRutina, Rutina, RutinaModelo } from "@/types/rutinas";

// Nueva rutina de un alumno (US-27). Replica crearRutinaSchema del back: de 1 a 7 días, de 1 a 30
// ejercicios por día, series de 1 a 20 y la fecha de fin no anterior a la de inicio.

export const MAXIMO_DIAS = 7;
export const MAXIMO_EJERCICIOS = 30;
const SERIES_MAXIMO = 20;

const LARGO = { nombre: 100, dia: 60, ejercicio: 80, repeticiones: 30, notas: 200, observaciones: 500 } as const;

/** Todos los campos como texto, como los escribe la persona: se convierten al armar el pedido. */
export interface EjercicioFormValues {
  nombre: string;
  series: string;
  repeticiones: string;
  notas: string;
  gif_url?: string;
}

export interface DiaFormValues {
  nombre: string;
  ejercicios: EjercicioFormValues[];
}

export interface RutinaFormValues {
  nombre: string;
  /** AAAA-MM-DD. */
  desde: string;
  /** AAAA-MM-DD o vacío si no tiene fecha de fin. */
  hasta: string;
  dias: DiaFormValues[];
  observaciones: string;
}

export function ejercicioVacio(): EjercicioFormValues {
  return { nombre: "", series: "", repeticiones: "", notas: "" };
}

export function diaVacio(numero: number): DiaFormValues {
  return { nombre: `Día ${numero}`, ejercicios: [] };
}

export function valoresIniciales(hoy: string): RutinaFormValues {
  return { nombre: "", desde: hoy, hasta: "", dias: [diaVacio(1)], observaciones: "" };
}

function diasAFormulario(dias: DiaDeRutina[]): DiaFormValues[] {
  return dias.map((dia) => ({
    nombre: dia.nombre,
    ejercicios: dia.ejercicios.map((ejercicio) => ({
      nombre: ejercicio.nombre,
      series: String(ejercicio.series),
      repeticiones: ejercicio.repeticiones,
      notas: ejercicio.notas ?? "",
    })),
  }));
}

export function valoresDeRutina(rutina: Rutina): RutinaFormValues {
  return {
    nombre: rutina.nombre,
    desde: rutina.desde.slice(0, 10),
    hasta: rutina.hasta ? rutina.hasta.slice(0, 10) : "",
    dias: diasAFormulario(rutina.dias),
    observaciones: rutina.observaciones ?? "",
  };
}

/**
 * Copia los días y las observaciones de un modelo a la rutina que se está cargando. El nombre solo se toma
 * del modelo si todavía no se escribió uno, y las fechas quedan como estaban.
 */
export function valoresDesdeModelo(actuales: RutinaFormValues, modelo: RutinaModelo): RutinaFormValues {
  return {
    ...actuales,
    nombre: actuales.nombre.trim() ? actuales.nombre : modelo.nombre,
    dias: diasAFormulario(modelo.dias),
    observaciones: modelo.observaciones ?? actuales.observaciones,
  };
}

/**
 * Deja la rutina sin contenido al volver a "Ninguna": un día vacío y sin observaciones. El nombre se borra solo
 * si era el del modelo que se había copiado; las fechas quedan como estaban.
 */
export function sinModelo(actuales: RutinaFormValues, anterior?: RutinaModelo): RutinaFormValues {
  const nombreDelModelo = anterior !== undefined && actuales.nombre.trim() === anterior.nombre;
  return { ...actuales, nombre: nombreDelModelo ? "" : actuales.nombre, dias: [diaVacio(1)], observaciones: "" };
}

/** Un modelo no tiene fechas: el formulario las lleva igual para reusar el editor de la rutina. */
export function valoresDeModelo(modelo: RutinaModelo | null, hoy: string): RutinaFormValues {
  if (!modelo) return valoresIniciales(hoy);
  return { nombre: modelo.nombre, desde: hoy, hasta: "", dias: diasAFormulario(modelo.dias), observaciones: modelo.observaciones ?? "" };
}

type Problema = [path: (string | number)[], mensaje: string];

function problemaObligatorio(texto: string, faltante: string, opciones: Parameters<typeof problemaDelTexto>[1]): string | null {
  const limpio = texto.trim();
  return limpio === "" ? faltante : problemaDelTexto(limpio, opciones);
}

function problemaOpcional(texto: string, opciones: Parameters<typeof problemaDelTexto>[1]): string | null {
  const limpio = texto.trim();
  return limpio === "" ? null : problemaDelTexto(limpio, opciones);
}

function problemaDeLasSeries(texto: string): string | null {
  const series = /^\d{1,2}$/.test(texto.trim()) ? Number(texto.trim()) : Number.NaN;
  return series >= 1 && series <= SERIES_MAXIMO ? null : `De 1 a ${SERIES_MAXIMO}.`;
}

function problemasDelEjercicio(ejercicio: EjercicioFormValues, base: (string | number)[]): Problema[] {
  const problemas: [string, string | null][] = [
    ["nombre", problemaObligatorio(ejercicio.nombre, "Escribí el ejercicio.", { maximo: LARGO.ejercicio })],
    ["series", problemaDeLasSeries(ejercicio.series)],
    ["repeticiones", problemaObligatorio(ejercicio.repeticiones, "Escribí las repeticiones.", { maximo: LARGO.repeticiones, exigeLetra: false })],
    ["notas", problemaOpcional(ejercicio.notas, { maximo: LARGO.notas, multilinea: true })],
  ];
  return problemas.filter((par): par is [string, string] => par[1] !== null).map(([campo, mensaje]) => [[...base, campo], mensaje]);
}

function problemasDeLosDias(dias: DiaFormValues[]): Problema[] {
  return dias.flatMap((dia, indiceDia) => {
    const problemaNombre = problemaObligatorio(dia.nombre, "Ponele un nombre al día.", { maximo: LARGO.dia });
    const problemasDia: Problema[] = [];
    if (problemaNombre) problemasDia.push([["dias", indiceDia, "nombre"], problemaNombre]);
    if (dia.ejercicios.length === 0) {
      problemasDia.push([["dias", indiceDia, "ejercicios"], "Agregá al menos un ejercicio a este día."]);
    }
    return [
      ...problemasDia,
      ...dia.ejercicios.flatMap((ejercicio, indice) => problemasDelEjercicio(ejercicio, ["dias", indiceDia, "ejercicios", indice])),
    ];
  });
}

const NOMBRE_REPETIDO = "Ya existe una rutina con este nombre para el alumno.";

function problemasDeLaRutina(valores: RutinaFormValues, nombresExistentes: string[], mensajeRepetido: string): Problema[] {
  const problemas: Problema[] = [];
  const nombre = problemaObligatorio(valores.nombre, "Ponele un nombre a la rutina.", { maximo: LARGO.nombre });
  if (nombre) {
    problemas.push([["nombre"], nombre]);
  } else if (nombresExistentes.map((n) => n.trim().toLowerCase()).includes(valores.nombre.trim().toLowerCase())) {
    problemas.push([["nombre"], mensajeRepetido]);
  }
  if (valores.hasta && valores.desde && valores.hasta < valores.desde) {
    problemas.push([["hasta"], "No puede ser anterior al inicio."]);
  }
  const observaciones = problemaOpcional(valores.observaciones, { maximo: LARGO.observaciones, multilinea: true });
  if (observaciones) problemas.push([["observaciones"], observaciones]);
  return [...problemas, ...problemasDeLosDias(valores.dias)];
}

const ejercicioSchema = z.object({
  nombre: z.string(),
  series: z.string(),
  repeticiones: z.string(),
  notas: z.string(),
  gif_url: z.string().optional(),
});

export function crearRutinaFormSchema(nombresExistentes: string[] = [], mensajeRepetido = NOMBRE_REPETIDO) {
  return z
    .object({
      nombre: z.string(),
      desde: z.string().min(1, "Elegí desde cuándo rige.").date("Ingresá una fecha válida."),
      hasta: z.union([z.literal(""), z.string().date("Ingresá una fecha válida.")]),
      dias: z
        .array(
          z.object({
            nombre: z.string(),
            ejercicios: z.array(ejercicioSchema).min(1, "Agregá al menos un ejercicio a este día.").max(MAXIMO_EJERCICIOS),
          }),
        )
        .min(1, "La rutina debe tener al menos un día.")
        .max(MAXIMO_DIAS),
      observaciones: z.string(),
    })
    .superRefine((valores, ctx) => {
      for (const [path, message] of problemasDeLaRutina(valores, nombresExistentes, mensajeRepetido)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, path, message });
      }
    });
}

export const rutinaFormSchema = crearRutinaFormSchema();

function aContenido(dias: DiaFormValues[]): CrearRutinaBody["contenido"] {
  return {
    dias: dias.map((dia) => ({
      nombre: dia.nombre.trim(),
      ejercicios: dia.ejercicios.map((ejercicio) => ({
        nombre: ejercicio.nombre.trim(),
        series: Number(ejercicio.series.trim()),
        repeticiones: ejercicio.repeticiones.trim(),
        notas: textoOpcional(ejercicio.notas),
      })),
    })),
  };
}

export function aCrearRutinaBody(idAlumno: number, valores: RutinaFormValues): CrearRutinaBody {
  return { id_alumno: idAlumno, ...aActualizarRutinaBody(valores) };
}

/** La edición manda todo lo que muestra el formulario, sin el alumno, que no cambia. */
export function aActualizarRutinaBody(valores: RutinaFormValues): Omit<CrearRutinaBody, "id_alumno"> {
  return {
    nombre: valores.nombre.trim(),
    fecha_desde: valores.desde,
    fecha_hasta: valores.hasta || null,
    contenido: aContenido(valores.dias),
    observaciones: textoOpcional(valores.observaciones),
  };
}

export function aGuardarRutinaModeloBody(valores: RutinaFormValues): GuardarRutinaModeloBody {
  return {
    nombre: valores.nombre.trim(),
    contenido: aContenido(valores.dias),
    observaciones: textoOpcional(valores.observaciones),
  };
}
