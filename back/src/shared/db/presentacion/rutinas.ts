import type { PrismaClient } from "@prisma/client";
import {
  MEDIDAS,
  type CodigoMedida,
} from "../../../modules/gestion-rutinas-y-progreso/progreso/medida.catalogo.js";
import type { InscripcionCargada } from "./cargar.js";
import { CARLA, LUCIA, SOFIA } from "./elenco.js";
import { crearAzar, diasEntre, enteroAlAzar, sumarDias, type Azar } from "./historia.js";

// Rutinas y mediciones de progreso (US-27): los personalizados tienen rutina y una medición por mes
// desde la pre-inscripción, que pide peso y talla (US-05). Algunos grupales tienen una rutina de
// complemento, y los menores de Mariana López las de Kid Fit (el selector de menores, US-28).

// Alias y no interfaces: el JSON de Prisma pide tipos con firma de índice, que las interfaces no tienen.
type Ejercicio = {
  nombre: string;
  series: number;
  repeticiones: string;
  notas: string | null;
};

type Dia = {
  nombre: string;
  ejercicios: Ejercicio[];
};

function ejercicio(
  nombre: string,
  series: number,
  repeticiones: string,
  notas: string | null = null,
): Ejercicio {
  return { nombre, series, repeticiones, notas };
}

const TREN_INFERIOR: Dia = {
  nombre: "Tren inferior",
  ejercicios: [
    ejercicio("Sentadilla goblet", 4, "12"),
    ejercicio("Peso muerto rumano", 4, "10", "Espalda neutra, bajar hasta media tibia"),
    ejercicio("Estocadas alternadas", 3, "12 por pierna"),
    ejercicio("Hip thrust", 4, "12"),
    ejercicio("Plancha frontal", 3, "40 s"),
  ],
};

const TREN_SUPERIOR: Dia = {
  nombre: "Tren superior y core",
  ejercicios: [
    ejercicio("Press de banca con mancuernas", 4, "10"),
    ejercicio("Remo con mancuerna a una mano", 4, "12"),
    ejercicio("Press militar sentado", 3, "10"),
    ejercicio("Jalón al pecho", 3, "12"),
    ejercicio("Dead bug", 3, "12"),
  ],
};

const METABOLICO: Dia = {
  nombre: "Full body metabólico",
  ejercicios: [
    ejercicio("Kettlebell swing", 4, "15"),
    ejercicio("Burpees", 4, "10"),
    ejercicio("Remo en máquina", 4, "250 m"),
    ejercicio("Farmer walk", 3, "30 m"),
    ejercicio("Mountain climbers", 3, "30 s"),
  ],
};

const COMPLEMENTO_DE_FUERZA: Dia[] = [
  {
    nombre: "Lunes y miércoles",
    ejercicios: [
      ejercicio("Sentadilla con barra", 5, "5"),
      ejercicio("Dominadas asistidas", 4, "8"),
      ejercicio("Press inclinado con mancuernas", 4, "10"),
    ],
  },
  {
    nombre: "Viernes",
    ejercicios: [
      ejercicio("Peso muerto convencional", 5, "5", "Subir la carga solo si la técnica se mantiene"),
      ejercicio("Fondos en paralelas", 3, "10"),
      ejercicio("Remo invertido", 3, "12"),
    ],
  },
];

const CIRCUITO_MOTRIZ: Dia[] = [
  {
    nombre: "Circuito motriz",
    ejercicios: [
      ejercicio("Escalera de coordinación", 3, "4 pasadas"),
      ejercicio("Lanzamiento de pelota medicinal", 3, "10"),
      ejercicio("Carrera con cambios de dirección", 4, "20 m"),
      ejercicio("Plancha frontal", 3, "20 s"),
    ],
  },
];

// Camila Pérez es la cuenta de alumna del login de prueba: en la presentación se le asigna una rutina
// nueva en vivo, así que llega con historial. Los nombres no se pueden repetir por alumna.
const DNI_CAMILA = "35123456";

interface RutinaDelHistorial {
  nombre: string;
  observaciones: string;
  dias: Dia[];
}

const HISTORIAL_DE_CAMILA: RutinaDelHistorial[] = [
  {
    nombre: "Adaptación general",
    observaciones: "Primer mes: aprender la técnica con cargas livianas",
    dias: [
      {
        nombre: "Día 1 · Cuerpo completo",
        ejercicios: [
          ejercicio("Sentadilla goblet", 3, "12"),
          ejercicio("Remo con mancuerna a una mano", 3, "12"),
          ejercicio("Puente de glúteos", 3, "15"),
          ejercicio("Plancha frontal", 3, "20 s"),
        ],
      },
    ],
  },
  {
    nombre: "Fuerza base",
    observaciones: "Sube a dos días, descanso de 90 s entre series",
    dias: [
      {
        nombre: "Día 1 · Tren inferior",
        ejercicios: [
          ejercicio("Sentadilla goblet", 4, "10"),
          ejercicio("Peso muerto rumano", 3, "10", "Espalda neutra"),
          ejercicio("Estocadas", 3, "10 por pierna"),
          ejercicio("Elevación de talones de pie", 3, "15"),
        ],
      },
      {
        nombre: "Día 2 · Tren superior",
        ejercicios: [
          ejercicio("Press plano con mancuernas", 4, "10"),
          ejercicio("Jalón al pecho", 4, "10"),
          ejercicio("Press de hombros con mancuernas", 3, "10"),
          ejercicio("Bicho muerto (deadbug)", 3, "10"),
        ],
      },
    ],
  },
  {
    nombre: "Glúteos y core",
    observaciones: "Pidió foco en glúteos; el core se trabaja todos los días",
    dias: [
      {
        nombre: "Día 1 · Glúteos",
        ejercicios: [
          ejercicio("Hip thrust", 4, "12"),
          ejercicio("Sentadilla sumo", 3, "12"),
          ejercicio("Patada de glúteos en polea", 3, "12 por pierna"),
          ejercicio("Abductores en máquina", 3, "15"),
        ],
      },
      {
        nombre: "Día 2 · Core y espalda",
        ejercicios: [
          ejercicio("Remo en polea baja", 4, "12"),
          ejercicio("Plancha lateral", 3, "30 s"),
          ejercicio("Giros rusos (russian twist)", 3, "20"),
          ejercicio("Pájaro perro (bird dog)", 3, "10", "Alternando lados"),
        ],
      },
    ],
  },
  {
    nombre: "Hipertrofia 3 días",
    observaciones: "Más volumen: 4 series y última serie al fallo técnico",
    dias: [
      {
        nombre: "Día 1 · Piernas",
        ejercicios: [
          ejercicio("Sentadilla con barra", 4, "8-10"),
          ejercicio("Prensa de piernas 45°", 4, "12"),
          ejercicio("Curl femoral acostado", 3, "12"),
          ejercicio("Elevación de talones sentado", 3, "15"),
        ],
      },
      {
        nombre: "Día 2 · Empuje",
        ejercicios: [
          ejercicio("Press inclinado con mancuernas", 4, "10"),
          ejercicio("Vuelos laterales con mancuernas", 4, "12"),
          ejercicio("Extensión de tríceps en polea alta", 3, "12"),
        ],
      },
      {
        nombre: "Día 3 · Tracción",
        ejercicios: [
          ejercicio("Remo con barra", 4, "10"),
          ejercicio("Jalón al pecho agarre cerrado", 4, "10"),
          ejercicio("Curl de bíceps con mancuernas", 3, "12"),
          ejercicio("Face pull en polea", 3, "15"),
        ],
      },
    ],
  },
  {
    nombre: "Fuerza y acondicionamiento",
    observaciones: "Combina fuerza con un bloque metabólico al final",
    dias: [
      {
        nombre: "Día 1 · Fuerza inferior",
        ejercicios: [
          ejercicio("Peso muerto tradicional", 5, "5", "Subir la carga solo si la técnica se mantiene"),
          ejercicio("Sentadilla búlgara", 3, "8 por pierna"),
          ejercicio("Hip thrust", 4, "10"),
          ejercicio("Kettlebell swing", 3, "15"),
        ],
      },
      {
        nombre: "Día 2 · Fuerza superior",
        ejercicios: [
          ejercicio("Press de banca plano", 5, "5"),
          ejercicio("Dominadas", 4, "6", "Con banda si hace falta"),
          ejercicio("Press militar con barra", 3, "8"),
          ejercicio("Mountain climbers", 3, "30 s"),
        ],
      },
      {
        nombre: "Día 3 · Metabólico",
        ejercicios: [
          ejercicio("Burpees", 4, "10"),
          ejercicio("Salto al cajón (box jump)", 4, "8"),
          ejercicio("Jumping jacks", 3, "40 s"),
          ejercicio("Rueda abdominal", 3, "10"),
        ],
      },
    ],
  },
];

// La historia de Camila para la presentación: entrena y mejora, se toma una pausa (la del elenco, en la
// que falta a todas las clases) y vuelve con algo de retroceso. Ahí se le asigna la rutina nueva en vivo.
interface MedicionDelRecorrido {
  // Hace cuántos días se midió; null es el día de la inscripción.
  haceDias: number | null;
  observaciones: string | null;
  valores: Partial<Record<CodigoMedida, number>>;
}

const MEDICIONES_DE_CAMILA: MedicionDelRecorrido[] = [
  {
    haceDias: null,
    observaciones: "Medidas de la pre-inscripción",
    valores: { PESO: 68.5, TALLA: 165 },
  },
  {
    haceDias: 115,
    observaciones: null,
    valores: { PESO: 67.6, TALLA: 165, CINTURA: 79, CADERA: 101, GRASA_CORPORAL: 27.5 },
  },
  {
    haceDias: 90,
    observaciones: null,
    valores: { PESO: 66.7, TALLA: 165, CINTURA: 77.4, CADERA: 100, GRASA_CORPORAL: 26.4 },
  },
  {
    haceDias: 70,
    observaciones: "Muy buena constancia",
    valores: { PESO: 65.8, TALLA: 165, CINTURA: 75.9, CADERA: 99.1, GRASA_CORPORAL: 25.3 },
  },
  {
    haceDias: 52,
    observaciones: null,
    valores: { PESO: 65.1, TALLA: 165, CINTURA: 74.6, CADERA: 98.4, GRASA_CORPORAL: 24.5 },
  },
  {
    haceDias: 6,
    observaciones: "Retoma después de seis semanas sin entrenar",
    valores: { PESO: 66.9, TALLA: 165, CINTURA: 76.8, CADERA: 99.6, GRASA_CORPORAL: 26.1 },
  },
];

const DNI_CON_COMPLEMENTO = ["39777888", "38456789"];
const DNI_MENORES_DE_MARIANA = ["53234567", "55321987"];
// Benjamín López tiene además dos mediciones (front/src/mocks/data/rutinas.ts).
const DNI_CON_MEDICIONES_DE_KID_FIT = ["55321987"];

interface Ids {
  idProfesora: Map<string, number>;
}

export async function cargarRutinasYProgreso(
  prisma: PrismaClient,
  hoy: Date,
  inscripciones: InscripcionCargada[],
  idProfesora: Map<string, number>,
): Promise<void> {
  const ids = { idProfesora };
  const tipos = await cargarTiposDeMedida(prisma);
  const cursando = inscripciones.filter(({ preinscripta, hasta }) => !preinscripta && hasta === null);

  for (const inscripcion of cursando) {
    const azar = crearAzar(`progreso-${inscripcion.alumno.dni}-${inscripcion.id_inscripcion}`);
    const { dni } = inscripcion.alumno;
    if (inscripcion.definicion.actividad === "PERSONALIZADO") {
      const dias =
        inscripcion.definicion.plan === "Personalizado 3 días"
          ? [TREN_INFERIOR, TREN_SUPERIOR, METABOLICO]
          : [TREN_INFERIOR, TREN_SUPERIOR];
      await cargarRutinas(prisma, hoy, inscripcion, CARLA, dias, ids);
      await cargarMediciones(prisma, hoy, inscripcion, CARLA, tipos, azar, ids, false);
    } else if (dni === DNI_CAMILA) {
      await cargarHistorialDeRutinas(prisma, hoy, inscripcion, LUCIA, HISTORIAL_DE_CAMILA, ids);
      await cargarMedicionesDeCamila(prisma, hoy, inscripcion, LUCIA, tipos, ids);
    } else if (DNI_CON_COMPLEMENTO.includes(dni)) {
      await cargarRutinas(prisma, hoy, inscripcion, LUCIA, COMPLEMENTO_DE_FUERZA, ids);
    } else if (DNI_MENORES_DE_MARIANA.includes(dni)) {
      await cargarRutinas(prisma, hoy, inscripcion, SOFIA, CIRCUITO_MOTRIZ, ids);
      if (DNI_CON_MEDICIONES_DE_KID_FIT.includes(dni)) {
        await cargarMediciones(prisma, hoy, inscripcion, SOFIA, tipos, azar, ids, true);
      }
    }
  }
}

// registro-progreso crea los tipos al usarlos; acá se cargan todos los del catálogo de una vez.
async function cargarTiposDeMedida(prisma: PrismaClient): Promise<Map<CodigoMedida, number>> {
  const tipos = new Map<CodigoMedida, number>();
  for (const [codigo, { unidad }] of Object.entries(MEDIDAS) as [CodigoMedida, { unidad: string }][]) {
    const tipo = await prisma.tipos_medida.upsert({
      where: { codigo },
      update: {},
      create: { codigo, unidad },
    });
    tipos.set(codigo, tipo.id_tipo_medida);
  }
  return tipos;
}

// Quien lleva más de tres meses ya cambió una vez de rutina: la anterior queda cerrada (solo una
// vigente por alumno).
async function cargarRutinas(
  prisma: PrismaClient,
  hoy: Date,
  inscripcion: InscripcionCargada,
  emailProfesora: string,
  dias: Dia[],
  ids: Ids,
): Promise<void> {
  const id_profesora = ids.idProfesora.get(emailProfesora) as number;
  const base = { id_alumno: inscripcion.id_alumno, id_profesora };
  let desde = inscripcion.desde;
  if (diasEntre(inscripcion.desde, hoy) > 90) {
    const cambio = sumarDias(inscripcion.desde, 60);
    await prisma.rutinas.create({
      data: {
        ...base,
        nombre: "Adaptación",
        fecha_desde: inscripcion.desde,
        fecha_hasta: sumarDias(cambio, -1),
        contenido: { dias: dias.map((dia) => ({ ...dia, ejercicios: dia.ejercicios.slice(0, 3) })) },
        observaciones: "Primer mes: técnica y volumen bajo",
        activa: false,
      },
    });
    desde = cambio;
  }
  await prisma.rutinas.create({
    data: {
      ...base,
      nombre: dias.length > 1 ? `Fuerza ${dias.length} días` : dias[0].nombre,
      fecha_desde: desde,
      contenido: { dias },
      observaciones: inscripcion.alumno.observaciones ?? null,
      activa: true,
    },
  });
}

// Reparte en partes iguales el tiempo entre la inscripción y la pausa (o hoy, si no la tuvo): cada rutina
// cierra el día antes de que empiece la siguiente y la última sigue vigente.
async function cargarHistorialDeRutinas(
  prisma: PrismaClient,
  hoy: Date,
  inscripcion: InscripcionCargada,
  emailProfesora: string,
  historial: RutinaDelHistorial[],
  ids: Ids,
): Promise<void> {
  const id_profesora = ids.idProfesora.get(emailProfesora) as number;
  const { pausa } = inscripcion.alumno;
  const hastaLaPausa = pausa ? sumarDias(hoy, -pausa.desdeHaceDias) : hoy;
  const duracion = Math.floor(diasEntre(inscripcion.desde, hastaLaPausa) / historial.length);
  for (const [indice, { nombre, observaciones, dias }] of historial.entries()) {
    const vigente = indice === historial.length - 1;
    const desde = sumarDias(inscripcion.desde, indice * duracion);
    await prisma.rutinas.create({
      data: {
        id_alumno: inscripcion.id_alumno,
        id_profesora,
        nombre,
        fecha_desde: desde,
        fecha_hasta: vigente ? null : sumarDias(desde, duracion - 1),
        contenido: { dias },
        observaciones,
        activa: vigente,
      },
    });
  }
}

async function cargarMedicionesDeCamila(
  prisma: PrismaClient,
  hoy: Date,
  inscripcion: InscripcionCargada,
  emailProfesora: string,
  tipos: Map<CodigoMedida, number>,
  ids: Ids,
): Promise<void> {
  const id_profesora = ids.idProfesora.get(emailProfesora) as number;
  for (const { haceDias, observaciones, valores } of MEDICIONES_DE_CAMILA) {
    await prisma.registros_progreso.create({
      data: {
        id_alumno: inscripcion.id_alumno,
        id_profesora,
        fecha: haceDias === null ? inscripcion.desde : sumarDias(hoy, -haceDias),
        observaciones,
        medidas: {
          create: Object.entries(valores).map(([codigo, valor]) => ({
            id_tipo_medida: tipos.get(codigo as CodigoMedida) as number,
            valor,
          })),
        },
      },
    });
  }
}

interface MedidasBase {
  PESO: number;
  TALLA: number;
  CINTURA: number;
  CADERA: number;
  GRASA_CORPORAL: number;
}

function medidasIniciales(azar: Azar, esMenor: boolean): MedidasBase {
  if (esMenor) {
    return {
      PESO: enteroAlAzar(azar, 28, 38),
      TALLA: enteroAlAzar(azar, 128, 145),
      CINTURA: 58,
      CADERA: 66,
      GRASA_CORPORAL: 18,
    };
  }
  return {
    PESO: enteroAlAzar(azar, 60, 90),
    TALLA: enteroAlAzar(azar, 158, 184),
    CINTURA: enteroAlAzar(azar, 74, 96),
    CADERA: enteroAlAzar(azar, 92, 108),
    GRASA_CORPORAL: enteroAlAzar(azar, 20, 31),
  };
}

// Una medición por mes. Los adultos bajan de a poco peso, cintura y grasa; un menor crece.
async function cargarMediciones(
  prisma: PrismaClient,
  hoy: Date,
  inscripcion: InscripcionCargada,
  emailProfesora: string,
  tipos: Map<CodigoMedida, number>,
  azar: Azar,
  ids: Ids,
  esMenor: boolean,
): Promise<void> {
  const base = medidasIniciales(azar, esMenor);
  const id_profesora = ids.idProfesora.get(emailProfesora) as number;
  for (let mes = 0, dia = inscripcion.desde; dia <= hoy; mes++, dia = sumarDias(dia, 30)) {
    // La primera es la de la pre-inscripción: solo peso y talla (US-05).
    const valores: Partial<Record<CodigoMedida, number>> =
      mes === 0
        ? { PESO: base.PESO, TALLA: base.TALLA }
        : esMenor
          ? { PESO: base.PESO + mes * 0.6, TALLA: base.TALLA + mes * 0.8 }
          : {
              PESO: base.PESO - mes * (0.4 + azar() * 0.5),
              TALLA: base.TALLA,
              CINTURA: base.CINTURA - mes * (0.6 + azar() * 0.6),
              CADERA: base.CADERA - mes * (0.3 + azar() * 0.4),
              GRASA_CORPORAL: base.GRASA_CORPORAL - mes * (0.3 + azar() * 0.4),
            };
    await prisma.registros_progreso.create({
      data: {
        id_alumno: inscripcion.id_alumno,
        id_profesora,
        fecha: dia,
        observaciones: mes === 0 ? "Medidas de la pre-inscripción" : null,
        medidas: {
          create: Object.entries(valores).map(([codigo, valor]) => ({
            id_tipo_medida: tipos.get(codigo as CodigoMedida) as number,
            valor: Math.round(valor * 10) / 10,
          })),
        },
      },
    });
  }
}
