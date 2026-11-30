import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { CrearRutinaBody } from "@/features/rutinas/schemas/rutinas";
import { DialogoRutina } from "../dialogo-rutina";

const crearRutina = vi.fn<(cuerpo: CrearRutinaBody) => Promise<void>>();

vi.mock("@/features/rutinas/hooks/use-rutinas", () => ({
  useCrearRutina: () => ({ mutateAsync: crearRutina, isPending: false }),
  useActualizarRutina: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useEliminarRutina: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

vi.mock("@/features/rutinas/data/catalogo-ejercicios", () => ({
  buscarEjerciciosDelCatalogo: () => [],
  detalleDelEjercicio: () => "",
  resolverGifUrl: () => undefined,
  sugerenciaDelCentro: (ejercicio: unknown) => ejercicio,
}));

const modelos = vi.hoisted(() => ({ lista: [] as unknown[] }));

vi.mock("@/features/rutinas/hooks/use-ejercicios", () => ({
  useCatalogoDeEjercicios: () => ({ data: [], isPending: false, isError: false, refetch: vi.fn() }),
  useEjerciciosDelCentro: () => ({ data: [] }),
  useEjerciciosMasUsados: () => ({ data: [] }),
  useRutinasModelo: () => ({ data: modelos.lista, isPending: false, isError: false, refetch: vi.fn() }),
}));

function renderDialogo() {
  render(
    <MemoryRouter>
      <DialogoRutina abierto idAlumno={7} nombreAlumno="Sofía" rutinasExistentes={[]} onClose={vi.fn()} />
    </MemoryRouter>,
  );
}

function tocar(nombre: string) {
  fireEvent.click(screen.getByRole("button", { name: nombre }));
}

function agregarEjercicioPropio(nombre: string) {
  fireEvent.change(screen.getByPlaceholderText(/Buscar ejercicio en el catálogo/), { target: { value: nombre } });
  tocar(`Agregar uno: "${nombre}"`);
}

function nombresDeEjerciciosVisibles() {
  return screen.queryAllByRole("textbox", { name: "Nombre del ejercicio" }).map((campo) => (campo as HTMLInputElement).value);
}

describe("DialogoRutina", () => {
  beforeEach(() => {
    crearRutina.mockReset();
    crearRutina.mockResolvedValue();
    modelos.lista = [];
  });

  // Recorre varios días y pestañas: con toda la suite en paralelo supera los 5 s por defecto.
  it("cada día conserva su nombre y sus ejercicios al agregar días y cambiar de pestaña", () => {
    renderDialogo();

    agregarEjercicioPropio("Sentadilla");
    tocar("+ Día");
    expect(screen.getByLabelText("Nombre del día")).toHaveValue("Día 2");
    expect(nombresDeEjerciciosVisibles()).toEqual([]);

    agregarEjercicioPropio("Remo");
    tocar("+ Día");
    agregarEjercicioPropio("Plancha");

    tocar("Día 1");
    expect(screen.getByLabelText("Nombre del día")).toHaveValue("Día 1");
    expect(nombresDeEjerciciosVisibles()).toEqual(["Sentadilla"]);

    tocar("Día 2");
    expect(screen.getByLabelText("Nombre del día")).toHaveValue("Día 2");
    expect(nombresDeEjerciciosVisibles()).toEqual(["Remo"]);
  }, 15_000);

  it("guarda todos los días cargados de una sola vez", async () => {
    renderDialogo();

    fireEvent.change(screen.getByPlaceholderText("Ej: Movilidad y core"), { target: { value: "Fuerza" } });
    agregarEjercicioPropio("Sentadilla");
    tocar("+ Día");
    agregarEjercicioPropio("Remo");
    tocar("Crear rutina");

    await waitFor(() => expect(crearRutina).toHaveBeenCalledOnce());
    const dias = crearRutina.mock.calls[0][0].contenido.dias;
    expect(dias.map(({ nombre, ejercicios }) => [nombre, ejercicios.map((ej) => ej.nombre)])).toEqual([
      ["Día 1", ["Sentadilla"]],
      ["Día 2", ["Remo"]],
    ]);
  });

  it("deja corregir el nombre de un ejercicio cargado y quitarlo", async () => {
    renderDialogo();

    fireEvent.change(screen.getByPlaceholderText("Ej: Movilidad y core"), { target: { value: "Fuerza" } });
    agregarEjercicioPropio("Sentadila");
    agregarEjercicioPropio("Remo");
    fireEvent.change(screen.getAllByRole("textbox", { name: "Nombre del ejercicio" })[0], { target: { value: "Sentadilla" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Quitar ejercicio" })[1]);
    expect(nombresDeEjerciciosVisibles()).toEqual(["Sentadilla"]);

    tocar("Crear rutina");

    await waitFor(() => expect(crearRutina).toHaveBeenCalledOnce());
    expect(crearRutina.mock.calls[0][0].contenido.dias[0].ejercicios.map((ej) => ej.nombre)).toEqual(["Sentadilla"]);
  });

  it("copia los días y ejercicios de la rutina modelo elegida y toma su nombre si no se escribió uno", async () => {
    modelos.lista = [
      {
        id: 1,
        nombre: "Movilidad",
        observaciones: "Para los días de descarga.",
        dias: [{ nombre: "Día 1 · General", ejercicios: [{ nombre: "Gato-camello", series: 2, repeticiones: "10", notas: null }] }],
      },
    ];
    renderDialogo();

    fireEvent.change(screen.getByLabelText(/Rutina modelo/), { target: { value: "1" } });

    expect(screen.getByPlaceholderText("Ej: Movilidad y core")).toHaveValue("Movilidad");
    expect(screen.getByLabelText("Nombre del día")).toHaveValue("Día 1 · General");
    expect(nombresDeEjerciciosVisibles()).toEqual(["Gato-camello"]);

    tocar("Crear rutina");

    await waitFor(() => expect(crearRutina).toHaveBeenCalledOnce());
    expect(crearRutina.mock.calls[0][0]).toMatchObject({
      nombre: "Movilidad",
      observaciones: "Para los días de descarga.",
      contenido: { dias: [{ nombre: "Día 1 · General", ejercicios: [{ nombre: "Gato-camello", series: 2, repeticiones: "10" }] }] },
    });
  });

  it("sin elegir una rutina modelo deja el formulario como está, y sin modelos el selector queda deshabilitado", () => {
    renderDialogo();

    const selector = screen.getByLabelText(/Rutina modelo/);
    expect(selector).toBeDisabled();
    expect(selector).toHaveDisplayValue("No hay rutinas modelo");
    expect(screen.getByLabelText("Nombre del día")).toHaveValue("Día 1");
    expect(nombresDeEjerciciosVisibles()).toEqual([]);
  });

  it("al volver a Ninguna vacía lo que se copió del modelo, también su nombre", () => {
    modelos.lista = [
      {
        id: 1,
        nombre: "Movilidad",
        observaciones: "Para los días de descarga.",
        dias: [{ nombre: "Día 1 · General", ejercicios: [{ nombre: "Gato-camello", series: 2, repeticiones: "10", notas: null }] }],
      },
    ];
    renderDialogo();
    const selector = screen.getByLabelText(/Rutina modelo/);

    fireEvent.change(selector, { target: { value: "1" } });
    expect(nombresDeEjerciciosVisibles()).toEqual(["Gato-camello"]);

    fireEvent.change(selector, { target: { value: "" } });

    expect(screen.getByPlaceholderText("Ej: Movilidad y core")).toHaveValue("");
    expect(screen.getByLabelText("Nombre del día")).toHaveValue("Día 1");
    expect(nombresDeEjerciciosVisibles()).toEqual([]);
    expect(screen.getByPlaceholderText(/cuidar la rodilla/)).toHaveValue("");
  });
});
