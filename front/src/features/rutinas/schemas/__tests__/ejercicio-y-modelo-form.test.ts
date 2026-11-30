import { describe, expect, it } from "vitest";
import {
  aGuardarEjercicioBody,
  crearEjercicioFormSchema,
  valoresDeEjercicio,
} from "@/features/rutinas/schemas/ejercicio-form";
import {
  aGuardarRutinaModeloBody,
  crearRutinaFormSchema,
  sinModelo,
  valoresDeModelo,
  valoresDesdeModelo,
  valoresIniciales,
} from "@/features/rutinas/schemas/rutina-form";
import type { RutinaModelo } from "@/types/rutinas";

const VACIO = { nombre: "", grupoMuscular: "", equipamiento: "", descripcion: "" };

function mensajes(resultado: ReturnType<ReturnType<typeof crearEjercicioFormSchema>["safeParse"]>) {
  return resultado.success ? {} : resultado.error.flatten().fieldErrors;
}

describe("crearEjercicioFormSchema", () => {
  it("pide el nombre y acepta lo demás vacío", () => {
    expect(mensajes(crearEjercicioFormSchema().safeParse(VACIO))).toEqual({ nombre: ["Escribí el nombre del ejercicio."] });
    expect(crearEjercicioFormSchema().safeParse({ ...VACIO, nombre: "Plancha" }).success).toBe(true);
  });

  it("avisa de un nombre que ya usa otro ejercicio del centro, sin distinguir mayúsculas", () => {
    const resultado = crearEjercicioFormSchema(["Plancha"]).safeParse({ ...VACIO, nombre: " PLANCHA " });

    expect(mensajes(resultado)).toEqual({ nombre: ["Ya hay un ejercicio con este nombre."] });
  });

  it("rechaza textos sin letras o más largos que las columnas del back", () => {
    const resultado = crearEjercicioFormSchema().safeParse({
      nombre: "123",
      grupoMuscular: "a".repeat(41),
      equipamiento: "a".repeat(41),
      descripcion: "a".repeat(501),
    });

    expect(Object.keys(mensajes(resultado)).sort()).toEqual(["descripcion", "equipamiento", "grupoMuscular", "nombre"]);
  });

  it("valoresDeEjercicio y aGuardarEjercicioBody van y vuelven con los opcionales vacíos como null", () => {
    const valores = valoresDeEjercicio({ id: 3, nombre: "Plancha", grupoMuscular: null, equipamiento: "Colchoneta", descripcion: null });

    expect(valores).toEqual({ nombre: "Plancha", grupoMuscular: "", equipamiento: "Colchoneta", descripcion: "" });
    expect(aGuardarEjercicioBody({ ...valores, nombre: " Plancha " })).toEqual({
      nombre: "Plancha",
      grupo_muscular: null,
      equipamiento: "Colchoneta",
      descripcion: null,
    });
  });
});

const MOVILIDAD: RutinaModelo = {
  id: 1,
  nombre: "Movilidad",
  observaciones: null,
  dias: [{ nombre: "Día 1", ejercicios: [{ nombre: "Gato-camello", series: 2, repeticiones: "10", notas: null }] }],
};

describe("rutinas modelo en el formulario de la rutina", () => {
  it("valoresDesdeModelo reemplaza los días, conserva las fechas y no pisa un nombre ya escrito", () => {
    const actuales = { ...valoresIniciales("2026-11-29"), nombre: "Movilidad de Sofía", hasta: "2026-12-31" };

    const valores = valoresDesdeModelo(actuales, MOVILIDAD);

    expect(valores.nombre).toBe("Movilidad de Sofía");
    expect(valores.desde).toBe("2026-11-29");
    expect(valores.hasta).toBe("2026-12-31");
    expect(valores.dias).toEqual([
      { nombre: "Día 1", ejercicios: [{ nombre: "Gato-camello", series: "2", repeticiones: "10", notas: "" }] },
    ]);
  });

  it("valoresDeModelo arma un formulario válido que vuelve al mismo modelo", () => {
    const valores = valoresDeModelo(MOVILIDAD, "2026-11-29");

    expect(crearRutinaFormSchema().safeParse(valores).success).toBe(true);
    expect(aGuardarRutinaModeloBody(valores)).toEqual({
      nombre: "Movilidad",
      contenido: { dias: MOVILIDAD.dias },
      observaciones: null,
    });
  });

  it("crearRutinaFormSchema usa el mensaje propio para un nombre repetido", () => {
    const schema = crearRutinaFormSchema(["Movilidad"], "Ya hay una rutina modelo con este nombre.");
    const resultado = schema.safeParse(valoresDeModelo(MOVILIDAD, "2026-11-29"));

    expect(resultado.success).toBe(false);
    if (!resultado.success) {
      expect(resultado.error.flatten().fieldErrors.nombre).toEqual(["Ya hay una rutina modelo con este nombre."]);
    }
  });

  it("sinModelo conserva un nombre escrito a mano y borra el que venía del modelo", () => {
    const copiado = valoresDesdeModelo(valoresIniciales("2026-11-29"), MOVILIDAD);

    expect(sinModelo(copiado, MOVILIDAD)).toMatchObject({ nombre: "", dias: [{ nombre: "Día 1", ejercicios: [] }], observaciones: "" });
    expect(sinModelo({ ...copiado, nombre: "Movilidad de Sofía" }, MOVILIDAD).nombre).toBe("Movilidad de Sofía");
    expect(sinModelo(copiado, MOVILIDAD).desde).toBe("2026-11-29");
  });
});
