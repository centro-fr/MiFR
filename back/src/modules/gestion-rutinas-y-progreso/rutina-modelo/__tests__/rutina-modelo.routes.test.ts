import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp, type AppDependencies } from "../../../../app.js";
import type { IAutorizacion } from "../../../gestion-usuarios/rol/interface/i-autorizacion.js";
import type { IAutenticacion } from "../../../gestion-usuarios/sesion/interface/i-autenticacion.js";
import type { ILogicaRutinasYProgreso } from "../../interface/i-logica-rutinas-y-progreso.js";

// La profesora (usuario 2) tiene RUTINAS_VER y RUTINAS_EDITAR; quien solo ve (usuario 4), RUTINAS_VER; el
// alumno (usuario 7), solo RUTINAS_VER_PROPIAS.
const SESIONES: Record<string, { usuarioId: number; roles: string[] }> = {
  profesora: { usuarioId: 2, roles: ["PROFESORA"] },
  lectora: { usuarioId: 4, roles: ["PROFESORA"] },
  alumno: { usuarioId: 7, roles: ["ALUMNO"] },
};
const PERMISOS: Record<number, string[]> = {
  2: ["RUTINAS_VER", "RUTINAS_EDITAR"],
  4: ["RUTINAS_VER"],
  7: ["RUTINAS_VER_PROPIAS"],
};

const MODELO = {
  nombre: "Movilidad",
  contenido: {
    dias: [{ nombre: "Día 1", ejercicios: [{ nombre: "Gato-camello", series: 2, repeticiones: "10" }] }],
  },
};

describe("rutas de rutinas modelo", () => {
  let logica: Record<string, ReturnType<typeof vi.fn>>;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    logica = {
      listarRutinasModelo: vi.fn().mockResolvedValue([{ id_rutina_modelo: 4 }]),
      crearRutinaModelo: vi.fn().mockResolvedValue({ id_rutina_modelo: 4 }),
      actualizarRutinaModelo: vi.fn().mockResolvedValue({ id_rutina_modelo: 4 }),
      eliminarRutinaModelo: vi.fn().mockResolvedValue(undefined),
    };
    const autenticacion = {
      validarSesion: async (token: string) => SESIONES[token],
    } as unknown as IAutenticacion;
    const autorizacion = {
      tienePermiso: vi.fn(
        async (idUsuario: number, codigo: string) => PERMISOS[idUsuario]?.includes(codigo) ?? false,
      ),
    };
    app = createApp({
      gestionRutinasYProgreso: logica as unknown as ILogicaRutinasYProgreso,
      autenticacion,
      autorizacion: autorizacion as unknown as IAutorizacion,
    } as AppDependencies);
  });

  function como(token: string, metodo: "get" | "post" | "patch" | "delete", ruta: string) {
    return request(app)[metodo](`/api/v1${ruta}`).set("Authorization", `Bearer ${token}`);
  }

  it("GET /rutinas-modelo lista con RUTINAS_VER y responde 403 al alumno", async () => {
    const respuesta = await como("lectora", "get", "/rutinas-modelo?busqueda=movi");

    expect(respuesta.status).toBe(200);
    expect(logica.listarRutinasModelo).toHaveBeenCalledWith({ busqueda: "movi", limit: 50, offset: 0 });
    expect((await como("alumno", "get", "/rutinas-modelo")).status).toBe(403);
  });

  it("POST /rutinas-modelo crea con RUTINAS_EDITAR y responde 201", async () => {
    const respuesta = await como("profesora", "post", "/rutinas-modelo").send(MODELO);

    expect(respuesta.status).toBe(201);
    expect(logica.crearRutinaModelo).toHaveBeenCalledWith(
      expect.objectContaining({ nombre: "Movilidad", observaciones: null }),
    );
  });

  it("POST /rutinas-modelo responde 400 con un contenido sin días", async () => {
    const respuesta = await como("profesora", "post", "/rutinas-modelo").send({
      ...MODELO,
      contenido: { dias: [] },
    });

    expect(respuesta.status).toBe(400);
    expect(logica.crearRutinaModelo).not.toHaveBeenCalled();
  });

  it("POST, PATCH y DELETE responden 403 con solo RUTINAS_VER", async () => {
    expect((await como("lectora", "post", "/rutinas-modelo").send(MODELO)).status).toBe(403);
    expect((await como("lectora", "patch", "/rutinas-modelo/4").send({ nombre: "X" })).status).toBe(403);
    expect((await como("lectora", "delete", "/rutinas-modelo/4")).status).toBe(403);
    expect(logica.crearRutinaModelo).not.toHaveBeenCalled();
    expect(logica.actualizarRutinaModelo).not.toHaveBeenCalled();
    expect(logica.eliminarRutinaModelo).not.toHaveBeenCalled();
  });

  it("PATCH /rutinas-modelo/:id edita y DELETE /rutinas-modelo/:id responde 204", async () => {
    const edicion = await como("profesora", "patch", "/rutinas-modelo/4").send({ nombre: "Movilidad 2" });
    const baja = await como("profesora", "delete", "/rutinas-modelo/4");

    expect(edicion.status).toBe(200);
    expect(logica.actualizarRutinaModelo).toHaveBeenCalledWith(4, { nombre: "Movilidad 2" });
    expect(baja.status).toBe(204);
    expect(logica.eliminarRutinaModelo).toHaveBeenCalledWith(4);
  });
});
