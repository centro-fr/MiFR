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

describe("rutas de ejercicios", () => {
  let logica: Record<string, ReturnType<typeof vi.fn>>;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    logica = {
      listarEjercicios: vi.fn().mockResolvedValue([{ id_ejercicio: 3 }]),
      listarEjerciciosMasUsados: vi.fn().mockResolvedValue([{ nombre: "Sentadilla", usos: 4 }]),
      crearEjercicio: vi.fn().mockResolvedValue({ id_ejercicio: 3 }),
      actualizarEjercicio: vi.fn().mockResolvedValue({ id_ejercicio: 3 }),
      eliminarEjercicio: vi.fn().mockResolvedValue(undefined),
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

  it("GET /ejercicios lista con RUTINAS_VER y convierte la paginación", async () => {
    const respuesta = await como("lectora", "get", "/ejercicios?busqueda=pla&limit=20");

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual([{ id_ejercicio: 3 }]);
    expect(logica.listarEjercicios).toHaveBeenCalledWith({ busqueda: "pla", limit: 20, offset: 0 });
  });

  it("GET /ejercicios responde 403 sin RUTINAS_VER y 401 sin sesión", async () => {
    expect((await como("alumno", "get", "/ejercicios")).status).toBe(403);
    expect((await request(app).get("/api/v1/ejercicios")).status).toBe(401);
    expect(logica.listarEjercicios).not.toHaveBeenCalled();
  });

  it("GET /ejercicios responde 400 con un límite mayor a 100", async () => {
    expect((await como("profesora", "get", "/ejercicios?limit=500")).status).toBe(400);
  });

  it("GET /ejercicios/mas-usados devuelve los más usados con el límite pedido", async () => {
    const respuesta = await como("lectora", "get", "/ejercicios/mas-usados?limit=5");

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toEqual([{ nombre: "Sentadilla", usos: 4 }]);
    expect(logica.listarEjerciciosMasUsados).toHaveBeenCalledWith(5);
  });

  it("POST /ejercicios crea con RUTINAS_EDITAR y responde 201", async () => {
    const respuesta = await como("profesora", "post", "/ejercicios").send({ nombre: "Plancha" });

    expect(respuesta.status).toBe(201);
    expect(logica.crearEjercicio).toHaveBeenCalledWith({
      nombre: "Plancha",
      grupo_muscular: null,
      equipamiento: null,
      descripcion: null,
    });
  });

  it("POST, PATCH y DELETE responden 403 con solo RUTINAS_VER", async () => {
    expect((await como("lectora", "post", "/ejercicios").send({ nombre: "Plancha" })).status).toBe(403);
    expect((await como("lectora", "patch", "/ejercicios/3").send({ nombre: "Plancha" })).status).toBe(403);
    expect((await como("lectora", "delete", "/ejercicios/3")).status).toBe(403);
    expect(logica.crearEjercicio).not.toHaveBeenCalled();
    expect(logica.actualizarEjercicio).not.toHaveBeenCalled();
    expect(logica.eliminarEjercicio).not.toHaveBeenCalled();
  });

  it("POST /ejercicios responde 400 con un nombre sin letras", async () => {
    expect((await como("profesora", "post", "/ejercicios").send({ nombre: "123" })).status).toBe(400);
    expect(logica.crearEjercicio).not.toHaveBeenCalled();
  });

  it("PATCH /ejercicios/:id edita y DELETE /ejercicios/:id responde 204", async () => {
    const edicion = await como("profesora", "patch", "/ejercicios/3").send({ equipamiento: "Banda" });
    const baja = await como("profesora", "delete", "/ejercicios/3");

    expect(edicion.status).toBe(200);
    expect(logica.actualizarEjercicio).toHaveBeenCalledWith(3, { equipamiento: "Banda" });
    expect(baja.status).toBe(204);
    expect(logica.eliminarEjercicio).toHaveBeenCalledWith(3);
  });

  it("PATCH /ejercicios/:id responde 400 con un id mal formado o sin campos", async () => {
    expect((await como("profesora", "patch", "/ejercicios/01").send({ nombre: "Plancha" })).status).toBe(400);
    expect((await como("profesora", "patch", "/ejercicios/3").send({})).status).toBe(400);
    expect(logica.actualizarEjercicio).not.toHaveBeenCalled();
  });
});
