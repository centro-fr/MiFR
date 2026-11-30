import { describe, expect, it } from "vitest";
import {
  buscarEjerciciosDelCatalogo,
  detalleDelEjercicio,
  sugerenciaDelCentro,
  transformarEjerciciosDataset,
  type EjercicioDataset,
} from "@/features/rutinas/data/catalogo-ejercicios";

const ejercicio: EjercicioDataset = {
  id: "0001",
  nombre: "3/4 sit-up",
  categoria: "waist",
  equipamiento: "body weight",
  instrucciones: [
    "Túmbate boca arriba y activa el abdomen.",
    "Repite el movimiento.",
  ],
};

describe("catálogo de ejercicios", () => {
  it("transformarEjerciciosDataset traduce los datos descriptivos y conserva pasos en español", () => {
    expect(transformarEjerciciosDataset([ejercicio])).toEqual([
      {
        id: "dataset-0001",
        nombre: "3/4 sit-up",
        grupo_muscular: "Abdomen",
        equipamiento: "Peso corporal",
        instrucciones: ejercicio.instrucciones,
      },
    ]);
  });

  it("buscarEjerciciosDelCatalogo encuentra ejercicios por instrucciones en español sin acentos", () => {
    const catalogo = transformarEjerciciosDataset([ejercicio]);

    expect(buscarEjerciciosDelCatalogo("activa el abdomen", catalogo)).toEqual(
      catalogo,
    );
  });

  it("transformarEjerciciosDataset rechaza ejercicios sin instrucciones en español", () => {
    expect(() =>
      transformarEjerciciosDataset([{ ...ejercicio, instrucciones: [] }]),
    ).toThrow();
  });

  it("buscarEjerciciosDelCatalogo pone primero los del centro y sube los más usados", () => {
    const catalogo = transformarEjerciciosDataset([
      { ...ejercicio, id: "0002", nombre: "Plancha zeta", instrucciones: ["Plancha con apoyo."] },
      { ...ejercicio, id: "0003", nombre: "Plancha alfa", instrucciones: ["Plancha con apoyo."] },
    ]);
    const delCentro = [
      sugerenciaDelCentro({ id: 4, nombre: "Plancha del centro", grupoMuscular: null, equipamiento: null, descripcion: null }),
    ];

    const sinUsos = buscarEjerciciosDelCatalogo("plancha", catalogo, { delCentro });
    const conUsos = buscarEjerciciosDelCatalogo("plancha", catalogo, { delCentro, masUsados: ["PLANCHA ALFA"] });

    expect(sinUsos.map((e) => e.nombre).slice(0, 1)).toEqual(["Plancha del centro"]);
    expect(conUsos.map((e) => e.nombre)[0]).toBe("Plancha alfa");
    expect(conUsos.map((e) => e.nombre).indexOf("Plancha del centro")).toBeLessThan(
      conUsos.map((e) => e.nombre).indexOf("Plancha zeta"),
    );
  });

  it("buscarEjerciciosDelCatalogo no repite un ejercicio del centro que también está en el catálogo", () => {
    const catalogo = transformarEjerciciosDataset([ejercicio]);
    const delCentro = [
      sugerenciaDelCentro({ id: 4, nombre: "3/4 Sit-up", grupoMuscular: "Abdomen", equipamiento: null, descripcion: null }),
    ];

    const resultados = buscarEjerciciosDelCatalogo("sit-up", catalogo, { delCentro });

    expect(resultados.filter((e) => e.nombre.toLowerCase() === "3/4 sit-up")).toEqual([delCentro[0]]);
  });

  it("sugerenciaDelCentro y detalleDelEjercicio no dejan separadores sueltos sin grupo o equipamiento", () => {
    const sugerencia = sugerenciaDelCentro({
      id: 4,
      nombre: "Gato-camello",
      grupoMuscular: "Espalda",
      equipamiento: null,
      descripcion: "Redondear y arquear.",
    });

    expect(sugerencia).toEqual({
      id: "centro-4",
      nombre: "Gato-camello",
      grupo_muscular: "Espalda",
      equipamiento: "",
      instrucciones: ["Redondear y arquear."],
    });
    expect(detalleDelEjercicio(sugerencia)).toBe("Espalda");
    expect(detalleDelEjercicio({ grupo_muscular: "Piernas", equipamiento: "Barra" })).toBe("Piernas · Barra");
  });
});
