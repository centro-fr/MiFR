import { describe, expect, it } from "vitest";
import {
  actualizarEjercicioSchema,
  crearEjercicioSchema,
  ejercicioIdParamsSchema,
  ejerciciosMasUsadosQuerySchema,
  listarEjerciciosQuerySchema,
} from "../ejercicio.schemas.js";

describe("crearEjercicioSchema", () => {
  it("acepta solo el nombre y completa lo opcional con null", () => {
    expect(crearEjercicioSchema.parse({ nombre: "  Plancha  " })).toEqual({
      nombre: "Plancha",
      grupo_muscular: null,
      equipamiento: null,
      descripcion: null,
    });
  });

  it("guarda como null un opcional vacío y acepta saltos de línea en la descripción", () => {
    const resultado = crearEjercicioSchema.parse({
      nombre: "Plancha",
      grupo_muscular: "",
      equipamiento: "Colchoneta",
      descripcion: "Codos bajo hombros.\nMirada al piso.",
    });

    expect(resultado.grupo_muscular).toBeNull();
    expect(resultado.equipamiento).toBe("Colchoneta");
    expect(resultado.descripcion).toBe("Codos bajo hombros.\nMirada al piso.");
  });

  it("rechaza un nombre vacío, sin letras, con caracteres de control o más largo que la columna", () => {
    for (const nombre of ["", "   ", "123", "-0", "Plan\u0000cha", "a".repeat(81)]) {
      expect(crearEjercicioSchema.safeParse({ nombre }).success).toBe(false);
    }
  });

  it("rechaza opcionales más largos que su columna", () => {
    expect(
      crearEjercicioSchema.safeParse({ nombre: "Plancha", grupo_muscular: "a".repeat(41) }).success,
    ).toBe(false);
    expect(crearEjercicioSchema.safeParse({ nombre: "Plancha", equipamiento: "a".repeat(41) }).success).toBe(
      false,
    );
    expect(crearEjercicioSchema.safeParse({ nombre: "Plancha", descripcion: "a".repeat(501) }).success).toBe(
      false,
    );
  });
});

describe("actualizarEjercicioSchema", () => {
  it("acepta un solo campo y deja sin tocar los que no vienen", () => {
    expect(actualizarEjercicioSchema.parse({ equipamiento: "Banda" })).toEqual({ equipamiento: "Banda" });
  });

  it("convierte en null un opcional que viene vacío, para borrarlo", () => {
    expect(actualizarEjercicioSchema.parse({ descripcion: "" })).toEqual({ descripcion: null });
  });

  it("rechaza un pedido sin campos o con el nombre en null", () => {
    expect(actualizarEjercicioSchema.safeParse({}).success).toBe(false);
    expect(actualizarEjercicioSchema.safeParse({ nombre: null }).success).toBe(false);
  });
});

describe("ejercicioIdParamsSchema", () => {
  it("acepta un id en texto y rechaza los mal formados", () => {
    expect(ejercicioIdParamsSchema.parse({ id: "7" })).toEqual({ id: 7 });
    for (const id of ["0", "-1", "01", "1e1", "abc"]) {
      expect(ejercicioIdParamsSchema.safeParse({ id }).success).toBe(false);
    }
  });
});

describe("listarEjerciciosQuerySchema", () => {
  it("pagina de a 50 por defecto", () => {
    expect(listarEjerciciosQuerySchema.parse({})).toEqual({ limit: 50, offset: 0 });
  });

  it("acepta una búsqueda y rechaza un límite mayor a 100", () => {
    expect(listarEjerciciosQuerySchema.parse({ busqueda: "banda", limit: "20" })).toEqual({
      busqueda: "banda",
      limit: 20,
      offset: 0,
    });
    expect(listarEjerciciosQuerySchema.safeParse({ limit: "101" }).success).toBe(false);
    expect(listarEjerciciosQuerySchema.safeParse({ busqueda: "a".repeat(81) }).success).toBe(false);
  });
});

describe("ejerciciosMasUsadosQuerySchema", () => {
  it("trae 10 por defecto y rechaza un límite fuera de rango", () => {
    expect(ejerciciosMasUsadosQuerySchema.parse({})).toEqual({ limit: 10 });
    expect(ejerciciosMasUsadosQuerySchema.parse({ limit: "5" })).toEqual({ limit: 5 });
    for (const limit of ["0", "101", "-1", "1e1"]) {
      expect(ejerciciosMasUsadosQuerySchema.safeParse({ limit }).success).toBe(false);
    }
  });
});
