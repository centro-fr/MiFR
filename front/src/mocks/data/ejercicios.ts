// Tablas ejercicios (los propios del centro) y rutinas_modelo para el mock. El contenido de un modelo tiene la
// misma forma que el de una rutina.

export interface EjercicioCentroMock {
  id_ejercicio: number;
  nombre: string;
  grupo_muscular: string | null;
  equipamiento: string | null;
  descripcion: string | null;
}

export interface RutinaModeloMock {
  id_rutina_modelo: number;
  nombre: string;
  contenido: {
    dias: { nombre: string; ejercicios: { nombre: string; series: number; repeticiones: string; notas: string | null }[] }[];
  };
  observaciones: string | null;
}

export function ejerciciosSemilla(): EjercicioCentroMock[] {
  return [
    {
      id_ejercicio: 1,
      nombre: "Gato-camello",
      grupo_muscular: "Espalda",
      equipamiento: "Colchoneta",
      descripcion: "En cuatro apoyos, redondear y arquear la espalda despacio.",
    },
    { id_ejercicio: 2, nombre: "Puente de glúteos con banda", grupo_muscular: "Glúteos", equipamiento: "Banda", descripcion: null },
  ];
}

export function rutinasModeloSemilla(): RutinaModeloMock[] {
  return [
    {
      id_rutina_modelo: 1,
      nombre: "Movilidad",
      contenido: {
        dias: [
          {
            nombre: "Día 1 · Movilidad general",
            ejercicios: [
              { nombre: "Gato-camello", series: 2, repeticiones: "10", notas: null },
              { nombre: "Puente de glúteos con banda", series: 3, repeticiones: "12", notas: "Banda liviana" },
            ],
          },
        ],
      },
      observaciones: "Para la entrada en calor o los días de descarga.",
    },
  ];
}
