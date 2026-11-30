import { describe, expect, it } from "vitest";
import {
  actualizarRutinaModeloSchema,
  crearRutinaModeloSchema,
  listarRutinasModeloQuerySchema,
  rutinaModeloIdParamsSchema,
} from "../rutina-modelo.schemas.js";

const CONTENIDO = {
  dias: [{ nombre: "Día 1", ejercicios: [{ nombre: "Gato-camello", series: 2, repeticiones: "10" }] }],
};

describe("crearRutinaModeloSchema", () => {
  it("acepta un modelo con su contenido y completa lo opcional con null", () => {
    const resultado = crearRutinaModeloSchema.parse({ nombre: " Movilidad ", contenido: CONTENIDO });

    expect(resultado.nombre).toBe("Movilidad");
    expect(resultado.observaciones).toBeNull();
    expect(resultado.contenido.dias[0]?.ejercicios[0]?.notas).toBeNull();
  });

  it("rechaza un nombre sin letras o más largo que la columna", () => {
    for (const nombre of ["", "123", "a".repeat(101)]) {
      expect(crearRutinaModeloSchema.safeParse({ nombre, contenido: CONTENIDO }).success).toBe(false);
    }
  });

  it("rechaza un contenido sin días, con un día sin ejercicios o con series fuera de rango", () => {
    const contenidos = [
      { dias: [] },
      { dias: [{ nombre: "Día 1", ejercicios: [] }] },
      { dias: [{ nombre: "Día 1", ejercicios: [{ nombre: "Plancha", series: 0, repeticiones: "10" }] }] },
      { dias: [{ nombre: "Día 1", ejercicios: [{ nombre: "Plancha", series: 1.5, repeticiones: "10" }] }] },
    ];
    for (const contenido of contenidos) {
      expect(crearRutinaModeloSchema.safeParse({ nombre: "Movilidad", contenido }).success).toBe(false);
    }
  });

  it("rechaza observaciones más largas que la columna", () => {
    expect(
      crearRutinaModeloSchema.safeParse({
        nombre: "Movilidad",
        contenido: CONTENIDO,
        observaciones: "a".repeat(501),
      }).success,
    ).toBe(false);
  });
});

describe("actualizarRutinaModeloSchema", () => {
  it("acepta un solo campo y convierte en null unas observaciones vacías", () => {
    expect(actualizarRutinaModeloSchema.parse({ nombre: "Movilidad 2" })).toEqual({ nombre: "Movilidad 2" });
    expect(actualizarRutinaModeloSchema.parse({ observaciones: "" })).toEqual({ observaciones: null });
  });

  it("rechaza un pedido sin campos", () => {
    expect(actualizarRutinaModeloSchema.safeParse({}).success).toBe(false);
  });
});

describe("rutinaModeloIdParamsSchema y listarRutinasModeloQuerySchema", () => {
  it("validan el id y la paginación", () => {
    expect(rutinaModeloIdParamsSchema.parse({ id: "4" })).toEqual({ id: 4 });
    expect(rutinaModeloIdParamsSchema.safeParse({ id: "-0" }).success).toBe(false);
    expect(listarRutinasModeloQuerySchema.parse({})).toEqual({ limit: 50, offset: 0 });
    expect(listarRutinasModeloQuerySchema.safeParse({ limit: "101" }).success).toBe(false);
  });
});
