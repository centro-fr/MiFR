import { describe, expect, it, vi } from "vitest";
import { GestionRutinasYProgresoService } from "../gestion-rutinas-y-progreso.service.js";
import type { ProgresoService } from "../progreso/progreso.service.js";
import type { RutinaService } from "../rutina/rutina.service.js";
import type { EjercicioService } from "../ejercicio/ejercicio.service.js";
import type { RutinaModeloService } from "../rutina-modelo/rutina-modelo.service.js";

const SOLICITANTE = { idUsuario: 2, esPropietaria: false };

function crearFachada() {
  const rutinas = {
    crear: vi.fn().mockResolvedValue("rutina creada"),
    listarDeAlumno: vi.fn().mockResolvedValue("historial"),
    obtenerVigente: vi.fn().mockResolvedValue("vigente"),
    obtenerVigentePropia: vi.fn().mockResolvedValue("mi rutina"),
    listarPropia: vi.fn().mockResolvedValue("mis rutinas"),
    actualizar: vi.fn().mockResolvedValue("rutina editada"),
    eliminar: vi.fn().mockResolvedValue(undefined),
  };
  const progreso = {
    registrar: vi.fn().mockResolvedValue("registrado"),
    listarDeAlumno: vi.fn().mockResolvedValue("mediciones"),
    actualizar: vi.fn().mockResolvedValue("corregido"),
    eliminar: vi.fn().mockResolvedValue(undefined),
    listarPropio: vi.fn().mockResolvedValue("mi progreso"),
  };
  const ejercicios = {
    listar: vi.fn().mockResolvedValue("ejercicios"),
    listarMasUsados: vi.fn().mockResolvedValue("más usados"),
    crear: vi.fn().mockResolvedValue("ejercicio creado"),
    actualizar: vi.fn().mockResolvedValue("ejercicio editado"),
    eliminar: vi.fn().mockResolvedValue(undefined),
  };
  const rutinasModelo = {
    listar: vi.fn().mockResolvedValue("modelos"),
    crear: vi.fn().mockResolvedValue("modelo creado"),
    actualizar: vi.fn().mockResolvedValue("modelo editado"),
    eliminar: vi.fn().mockResolvedValue(undefined),
  };
  const fachada = new GestionRutinasYProgresoService(
    rutinas as unknown as RutinaService,
    progreso as unknown as ProgresoService,
    ejercicios as unknown as EjercicioService,
    rutinasModelo as unknown as RutinaModeloService,
  );
  return { fachada, rutinas, progreso, ejercicios, rutinasModelo };
}

describe("GestionRutinasYProgresoService", () => {
  it("pasa cada operación de rutinas al componente Rutina", async () => {
    const { fachada, rutinas } = crearFachada();
    const input = { id_alumno: 5 } as Parameters<typeof fachada.crearRutina>[0];

    expect(await fachada.crearRutina(input, SOLICITANTE)).toBe("rutina creada");
    expect(await fachada.listarRutinasDeAlumno(5, SOLICITANTE)).toBe("historial");
    expect(await fachada.obtenerRutinaVigente(5, SOLICITANTE)).toBe("vigente");
    expect(await fachada.obtenerMiRutina(SOLICITANTE)).toBe("mi rutina");
    expect(await fachada.listarMiRutinas(SOLICITANTE)).toBe("mis rutinas");
    expect(rutinas.crear).toHaveBeenCalledWith(input, SOLICITANTE);
    expect(rutinas.listarDeAlumno).toHaveBeenCalledWith(5, SOLICITANTE);
    expect(rutinas.obtenerVigente).toHaveBeenCalledWith(5, SOLICITANTE);
    expect(rutinas.obtenerVigentePropia).toHaveBeenCalledWith(SOLICITANTE);
    expect(rutinas.listarPropia).toHaveBeenCalledWith(SOLICITANTE);
  });

  it("pasa la edición y la eliminación de una rutina al componente Rutina", async () => {
    const { fachada, rutinas } = crearFachada();
    const cambios = { nombre: "Fuerza - Mes 2" };

    expect(await fachada.actualizarRutina(3, cambios, SOLICITANTE)).toBe("rutina editada");
    await fachada.eliminarRutina(3, SOLICITANTE);
    expect(rutinas.actualizar).toHaveBeenCalledWith(3, cambios, SOLICITANTE);
    expect(rutinas.eliminar).toHaveBeenCalledWith(3, SOLICITANTE);
  });

  it("pasa cada operación de progreso al componente Progreso", async () => {
    const { fachada, progreso } = crearFachada();
    const alta = { id_alumno: 5 } as Parameters<typeof fachada.registrarProgreso>[0];
    const cambios = { observaciones: "x" };

    expect(await fachada.registrarProgreso(alta, SOLICITANTE)).toBe("registrado");
    expect(await fachada.listarProgresoDeAlumno(5, SOLICITANTE)).toBe("mediciones");
    expect(await fachada.actualizarProgreso(1, cambios, SOLICITANTE)).toBe("corregido");
    await fachada.eliminarProgreso(1, SOLICITANTE);
    expect(await fachada.listarMiProgreso(SOLICITANTE)).toBe("mi progreso");
    expect(progreso.registrar).toHaveBeenCalledWith(alta, SOLICITANTE);
    expect(progreso.listarDeAlumno).toHaveBeenCalledWith(5, SOLICITANTE);
    expect(progreso.actualizar).toHaveBeenCalledWith(1, cambios, SOLICITANTE);
    expect(progreso.eliminar).toHaveBeenCalledWith(1, SOLICITANTE);
    expect(progreso.listarPropio).toHaveBeenCalledWith(SOLICITANTE);
  });

  it("pasa cada operación de ejercicios al componente Ejercicio", async () => {
    const { fachada, ejercicios } = crearFachada();
    const filtro = { limit: 50, offset: 0 };
    const alta = { nombre: "Plancha", grupo_muscular: null, equipamiento: null, descripcion: null };

    expect(await fachada.listarEjercicios(filtro)).toBe("ejercicios");
    expect(await fachada.listarEjerciciosMasUsados(10)).toBe("más usados");
    expect(await fachada.crearEjercicio(alta)).toBe("ejercicio creado");
    expect(await fachada.actualizarEjercicio(3, { nombre: "Plancha lateral" })).toBe("ejercicio editado");
    await fachada.eliminarEjercicio(3);

    expect(ejercicios.listar).toHaveBeenCalledWith(filtro);
    expect(ejercicios.listarMasUsados).toHaveBeenCalledWith(10);
    expect(ejercicios.crear).toHaveBeenCalledWith(alta);
    expect(ejercicios.actualizar).toHaveBeenCalledWith(3, { nombre: "Plancha lateral" });
    expect(ejercicios.eliminar).toHaveBeenCalledWith(3);
  });

  it("pasa cada operación de rutinas modelo al componente RutinaModelo", async () => {
    const { fachada, rutinasModelo } = crearFachada();
    const filtro = { limit: 50, offset: 0 };
    const alta = { nombre: "Movilidad", contenido: { dias: [] }, observaciones: null } as Parameters<
      typeof fachada.crearRutinaModelo
    >[0];

    expect(await fachada.listarRutinasModelo(filtro)).toBe("modelos");
    expect(await fachada.crearRutinaModelo(alta)).toBe("modelo creado");
    expect(await fachada.actualizarRutinaModelo(4, { nombre: "Movilidad 2" })).toBe("modelo editado");
    await fachada.eliminarRutinaModelo(4);

    expect(rutinasModelo.listar).toHaveBeenCalledWith(filtro);
    expect(rutinasModelo.crear).toHaveBeenCalledWith(alta);
    expect(rutinasModelo.actualizar).toHaveBeenCalledWith(4, { nombre: "Movilidad 2" });
    expect(rutinasModelo.eliminar).toHaveBeenCalledWith(4);
  });
});
