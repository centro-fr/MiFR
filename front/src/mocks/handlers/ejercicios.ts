import { delay, http, HttpResponse } from "msw";
import { z } from "zod";
import { db, siguienteId } from "@/mocks/db";
import { errorApi, idDeRuta, idInvalido, verificarAcceso } from "@/mocks/handlers/respuestas";

// Mock de los componentes Ejercicio y RutinaModelo del back (gestion-rutinas-y-progreso): mismas rutas,
// permisos (RUTINAS_VER para leer, RUTINAS_EDITAR para administrar) y nombres únicos sin distinguir mayúsculas.

const VER = { permiso: "RUTINAS_VER" } as const;
const EDITAR = { permiso: "RUTINAS_EDITAR" } as const;

const texto = (maximo: number) => z.string().trim().min(1).max(maximo).regex(/\p{L}/u);
const textoOpcional = (maximo: number) =>
  z.preprocess((valor) => (typeof valor === "string" && valor.trim() === "" ? null : valor), texto(maximo).nullable().optional());

const camposEjercicioSchema = z.object({
  nombre: texto(80),
  grupo_muscular: textoOpcional(40),
  equipamiento: textoOpcional(40),
  descripcion: textoOpcional(500),
});

const contenidoSchema = z.object({
  dias: z
    .array(
      z.object({
        nombre: texto(60),
        ejercicios: z
          .array(
            z.object({
              nombre: texto(80),
              series: z.number().int().min(1).max(20),
              repeticiones: z.string().trim().min(1).max(30),
              notas: textoOpcional(200).transform((valor) => valor ?? null),
            }),
          )
          .min(1)
          .max(30),
      }),
    )
    .min(1)
    .max(7),
});

const camposModeloSchema = z.object({ nombre: texto(100), contenido: contenidoSchema, observaciones: textoOpcional(500) });

const alPedir = <T extends z.ZodRawShape>(schema: z.ZodObject<T>) =>
  schema.partial().refine((cambios) => Object.keys(cambios).length > 0);

const iguales = (a: string, b: string) => a.toLocaleLowerCase("es") === b.toLocaleLowerCase("es");
const contiene = (valor: string | null, busqueda: string) => (valor ?? "").toLocaleLowerCase("es").includes(busqueda);

function paginar<T>(lista: T[], url: URL): T[] {
  const limit = Math.min(Number(url.searchParams.get("limit") ?? 50) || 50, 100);
  const offset = Number(url.searchParams.get("offset") ?? 0) || 0;
  return lista.slice(offset, offset + limit);
}

function porNombre<T extends { nombre: string }>(lista: T[]): T[] {
  return [...lista].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

function conflicto(mensaje: string) {
  return errorApi(409, "CONFLICT", mensaje);
}

function noEncontrado(mensaje: string) {
  return errorApi(404, "NOT_FOUND", mensaje);
}

const handlersEjercicios = [
  http.get("*/api/v1/ejercicios/mas-usados", async ({ request }) => {
    await delay(150);
    const denegado = verificarAcceso(request, VER);
    if (denegado) return denegado;
    const limite = Math.min(Number(new URL(request.url).searchParams.get("limit") ?? 10) || 10, 100);
    const usos = new Map<string, { nombre: string; usos: number }>();
    for (const ejercicio of db.rutinas.flatMap((rutina) => rutina.contenido.dias.flatMap((dia) => dia.ejercicios))) {
      const clave = ejercicio.nombre.toLocaleLowerCase("es");
      const actual = usos.get(clave) ?? { nombre: ejercicio.nombre, usos: 0 };
      usos.set(clave, { ...actual, usos: actual.usos + 1 });
    }
    const ordenados = [...usos.values()].sort((a, b) => b.usos - a.usos || a.nombre.localeCompare(b.nombre, "es"));
    return HttpResponse.json(ordenados.slice(0, limite));
  }),

  http.get("*/api/v1/ejercicios", async ({ request }) => {
    await delay(200);
    const denegado = verificarAcceso(request, VER);
    if (denegado) return denegado;
    const url = new URL(request.url);
    const busqueda = (url.searchParams.get("busqueda") ?? "").trim().toLocaleLowerCase("es");
    const filtrados = db.ejercicios.filter(
      (e) => !busqueda || contiene(e.nombre, busqueda) || contiene(e.grupo_muscular, busqueda) || contiene(e.equipamiento, busqueda),
    );
    return HttpResponse.json(paginar(porNombre(filtrados), url));
  }),

  http.post("*/api/v1/ejercicios", async ({ request }) => {
    await delay(300);
    const denegado = verificarAcceso(request, EDITAR);
    if (denegado) return denegado;
    const pedido = camposEjercicioSchema.safeParse(await request.json());
    if (!pedido.success) return idInvalido();
    const existente = db.ejercicios.find((e) => iguales(e.nombre, pedido.data.nombre));
    if (existente) return conflicto(`Ya existe un ejercicio con el nombre "${existente.nombre}"`);
    const ejercicio = {
      id_ejercicio: siguienteId(db.ejercicios.map((e) => e.id_ejercicio)),
      nombre: pedido.data.nombre,
      grupo_muscular: pedido.data.grupo_muscular ?? null,
      equipamiento: pedido.data.equipamiento ?? null,
      descripcion: pedido.data.descripcion ?? null,
    };
    db.ejercicios.push(ejercicio);
    return HttpResponse.json(ejercicio, { status: 201 });
  }),

  http.patch("*/api/v1/ejercicios/:id", async ({ request, params }) => {
    await delay(300);
    const denegado = verificarAcceso(request, EDITAR);
    if (denegado) return denegado;
    const id = idDeRuta(params.id);
    const pedido = alPedir(camposEjercicioSchema).safeParse(await request.json());
    if (id === null || !pedido.success) return idInvalido();
    const ejercicio = db.ejercicios.find((e) => e.id_ejercicio === id);
    if (!ejercicio) return noEncontrado("Ejercicio no encontrado");
    const nombre = pedido.data.nombre;
    const otro = nombre && db.ejercicios.find((e) => e.id_ejercicio !== id && iguales(e.nombre, nombre));
    if (otro) return conflicto(`Ya existe un ejercicio con el nombre "${otro.nombre}"`);
    Object.assign(ejercicio, pedido.data);
    return HttpResponse.json(ejercicio);
  }),

  http.delete("*/api/v1/ejercicios/:id", async ({ request, params }) => {
    await delay(300);
    const denegado = verificarAcceso(request, EDITAR);
    if (denegado) return denegado;
    const id = idDeRuta(params.id);
    if (id === null) return idInvalido();
    const indice = db.ejercicios.findIndex((e) => e.id_ejercicio === id);
    if (indice === -1) return noEncontrado("Ejercicio no encontrado");
    db.ejercicios.splice(indice, 1);
    return new HttpResponse(null, { status: 204 });
  }),
];

const handlersRutinasModelo = [
  http.get("*/api/v1/rutinas-modelo", async ({ request }) => {
    await delay(200);
    const denegado = verificarAcceso(request, VER);
    if (denegado) return denegado;
    const url = new URL(request.url);
    const busqueda = (url.searchParams.get("busqueda") ?? "").trim().toLocaleLowerCase("es");
    const filtrados = db.rutinasModelo.filter((m) => !busqueda || contiene(m.nombre, busqueda));
    return HttpResponse.json(paginar(porNombre(filtrados), url));
  }),

  http.post("*/api/v1/rutinas-modelo", async ({ request }) => {
    await delay(300);
    const denegado = verificarAcceso(request, EDITAR);
    if (denegado) return denegado;
    const pedido = camposModeloSchema.safeParse(await request.json());
    if (!pedido.success) return idInvalido();
    const existente = db.rutinasModelo.find((m) => iguales(m.nombre, pedido.data.nombre));
    if (existente) return conflicto(`Ya existe una rutina modelo con el nombre "${existente.nombre}"`);
    const modelo = {
      id_rutina_modelo: siguienteId(db.rutinasModelo.map((m) => m.id_rutina_modelo)),
      nombre: pedido.data.nombre,
      contenido: pedido.data.contenido,
      observaciones: pedido.data.observaciones ?? null,
    };
    db.rutinasModelo.push(modelo);
    return HttpResponse.json(modelo, { status: 201 });
  }),

  http.patch("*/api/v1/rutinas-modelo/:id", async ({ request, params }) => {
    await delay(300);
    const denegado = verificarAcceso(request, EDITAR);
    if (denegado) return denegado;
    const id = idDeRuta(params.id);
    const pedido = alPedir(camposModeloSchema).safeParse(await request.json());
    if (id === null || !pedido.success) return idInvalido();
    const modelo = db.rutinasModelo.find((m) => m.id_rutina_modelo === id);
    if (!modelo) return noEncontrado("Rutina modelo no encontrada");
    const nombre = pedido.data.nombre;
    const otro = nombre && db.rutinasModelo.find((m) => m.id_rutina_modelo !== id && iguales(m.nombre, nombre));
    if (otro) return conflicto(`Ya existe una rutina modelo con el nombre "${otro.nombre}"`);
    Object.assign(modelo, pedido.data);
    return HttpResponse.json(modelo);
  }),

  http.delete("*/api/v1/rutinas-modelo/:id", async ({ request, params }) => {
    await delay(300);
    const denegado = verificarAcceso(request, EDITAR);
    if (denegado) return denegado;
    const id = idDeRuta(params.id);
    if (id === null) return idInvalido();
    const indice = db.rutinasModelo.findIndex((m) => m.id_rutina_modelo === id);
    if (indice === -1) return noEncontrado("Rutina modelo no encontrada");
    db.rutinasModelo.splice(indice, 1);
    return new HttpResponse(null, { status: 204 });
  }),
];

export const ejerciciosHandlers = [...handlersEjercicios, ...handlersRutinasModelo];
