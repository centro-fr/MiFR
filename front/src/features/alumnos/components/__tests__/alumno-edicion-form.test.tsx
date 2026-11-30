import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AlumnoEdicionForm } from "../alumno-edicion-form";
import type { AlumnoDetalle } from "../../schemas/alumno";

const mutate = vi.fn();

vi.mock("../../hooks/use-alumnos", () => ({
  useActualizarAlumno: () => ({ mutate, isPending: false }),
}));

function crearAlumno(): AlumnoDetalle {
  return {
    id_alumno: 1,
    id_usuario_responsable: null,
    usuario: {
      id_usuario: 101,
      nombre: "Camila",
      apellido: "Pérez",
      dni: "35123456",
      fecha_nacimiento: "1992-04-18",
      telefono: "11 5555-0101",
      email: "camila.perez@example.com",
      direccion: "Av. San Martín 123",
    },
    tutor: null,
    cont_emerg_nombre: "Sofía Pérez",
    cont_emerg_telefono: "11 5555-0102",
    apto_medico: true,
    fecha_apto_medico: "2026-05-12",
    observaciones: "Prefiere clases por la tarde.",
    estado: "ACTIVO",
    fecha_alta: "2025-02-10T12:00:00.000Z",
    fecha_baja: null,
    inscripcion: null,
    inscripciones: [],
    inscripciones_de_la_baja: [],
    historial_cuotas: null,
  };
}

function renderFormulario(children: ReactNode) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(<QueryClientProvider client={queryClient}>{children}</QueryClientProvider>);
}

function formulario(esPropietaria = true, alumno = crearAlumno()) {
  return (
    <AlumnoEdicionForm
      alumno={alumno}
      esPropietaria={esPropietaria}
      onCancelar={vi.fn()}
      onGuardado={vi.fn()}
    />
  );
}

function guardar() {
  fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));
}

describe("AlumnoEdicionForm", () => {
  beforeEach(() => mutate.mockReset());

  it("usa los mismos campos que el alta, con los datos de la ficha", () => {
    renderFormulario(formulario());

    expect(screen.getByLabelText("Nombre *")).toHaveValue("Camila");
    expect(screen.getByLabelText("Apellido *")).toHaveValue("Pérez");
    expect(screen.getByLabelText("DNI (opcional)")).toHaveValue("35123456");
    expect(screen.getByLabelText("Email *")).toHaveValue("camila.perez@example.com");
    expect(screen.getByLabelText("Dirección (opcional)")).toHaveValue("Av. San Martín 123");
    expect(screen.getByLabelText("Contacto de emergencia (opcional)")).toHaveValue("Sofía Pérez");
    expect(screen.getByRole("switch", { name: "Apto médico (opcional)" })).toBeChecked();
    expect(screen.getByLabelText("Observaciones o antecedentes médicos (opcional)")).toHaveValue("Prefiere clases por la tarde.");
  });

  it("expone límites de nacimiento y valida nombres sin permitir dígitos", async () => {
    renderFormulario(formulario());

    const nacimiento = screen.getByLabelText("Fecha de nacimiento *");
    expect(nacimiento).toHaveAttribute("max");
    expect(nacimiento).toHaveAttribute("min");

    fireEvent.change(screen.getByLabelText("Nombre *"), { target: { value: "Camila2" } });
    guardar();

    expect(await screen.findByRole("alert")).toHaveTextContent("Usá solo letras, espacios, apóstrofes, puntos o guiones");
    expect(mutate).not.toHaveBeenCalled();
  });

  it("exige un tutor asociado si la fecha de nacimiento pasa a ser menor de edad", async () => {
    renderFormulario(formulario());

    fireEvent.change(screen.getByLabelText("Fecha de nacimiento *"), { target: { value: "2012-08-22" } });
    guardar();

    expect(await screen.findByRole("alert")).toHaveTextContent("Un alumno menor de 18 años necesita un tutor responsable");
    expect(screen.queryByLabelText("Email *")).not.toBeInTheDocument();
  });

  it("marca como inválido un nombre de contacto de emergencia que contiene números", async () => {
    renderFormulario(formulario());

    const contactoEmergencia = screen.getByLabelText("Contacto de emergencia (opcional)");
    fireEvent.change(contactoEmergencia, { target: { value: "Sofía 2" } });
    guardar();

    expect(await screen.findByRole("alert")).toHaveTextContent("Usá solo letras, espacios, apóstrofes, puntos o guiones");
    expect(contactoEmergencia).toHaveAttribute("aria-invalid", "true");
  });

  it("valida el teléfono de emergencia y que el apto no tenga fecha futura", async () => {
    renderFormulario(formulario());

    const fechaApto = screen.getByLabelText("Fecha de emisión del apto *");
    expect(fechaApto).toHaveAttribute("min", crearAlumno().usuario.fecha_nacimiento);

    const telefonoEmergencia = screen.getByLabelText("Teléfono de emergencia (opcional)");
    fireEvent.change(telefonoEmergencia, { target: { value: "5555" } });
    guardar();
    expect(await screen.findByRole("alert")).toHaveTextContent("Ingresá un teléfono válido con entre 7 y 15 dígitos");

    fireEvent.change(telefonoEmergencia, { target: { value: "" } });
    const manana = new Date();
    manana.setDate(manana.getDate() + 1);
    const valorManana = [manana.getFullYear(), String(manana.getMonth() + 1).padStart(2, "0"), String(manana.getDate()).padStart(2, "0")].join("-");
    fireEvent.change(fechaApto, { target: { value: valorManana } });
    guardar();

    expect(await screen.findByRole("alert")).toHaveTextContent("La fecha del apto médico no puede ser futura");
  });

  it("al apagar el apto médico oculta la fecha y las observaciones y las manda borradas", () => {
    renderFormulario(formulario());

    fireEvent.click(screen.getByRole("switch", { name: "Apto médico (opcional)" }));
    expect(screen.queryByLabelText("Fecha de emisión del apto *")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Observaciones o antecedentes médicos (opcional)")).not.toBeInTheDocument();
    guardar();

    expect(mutate).toHaveBeenCalledWith(
      { apto_medico: false, fecha_apto_medico: null, observaciones: null },
      expect.anything(),
    );
  });

  it("manda solo lo que cambió", () => {
    renderFormulario(formulario());

    fireEvent.change(screen.getByLabelText("Dirección (opcional)"), { target: { value: "Belgrano 450" } });
    guardar();

    expect(mutate).toHaveBeenCalledWith({ direccion: "Belgrano 450" }, expect.anything());
  });

  it("muestra el tutor del menor sin pedir cargarlo de nuevo", () => {
    const alumno = crearAlumno();
    alumno.usuario.fecha_nacimiento = "2014-03-10";
    alumno.usuario.email = null;
    alumno.tutor = { nombre: "Paula", apellido: "Pérez", dni: null, telefono: "3515556677", email: "paula@example.com" };
    renderFormulario(formulario(true, alumno));

    expect(screen.getByText("Tutor responsable")).toBeInTheDocument();
    expect(screen.getByText(/Paula Pérez/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Email *")).not.toBeInTheDocument();
    expect(document.getElementById("tutor-nombre")).toBeNull();
  });

  it("a la profesora le deja editar solo el contacto y las observaciones", () => {
    renderFormulario(formulario(false));

    expect(screen.getByLabelText("Nombre *")).toBeDisabled();
    expect(screen.getByLabelText("DNI (opcional)")).toBeDisabled();
    expect(screen.getByLabelText("Email *")).toBeDisabled();
    expect(screen.getByRole("switch", { name: "Apto médico (opcional)" })).toBeDisabled();
    expect(screen.getByLabelText("Teléfono (opcional)")).toBeEnabled();
    expect(screen.getByLabelText("Observaciones o antecedentes médicos (opcional)")).toBeEnabled();
    expect(screen.queryByText("Plan y horarios")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Observaciones o antecedentes médicos (opcional)"), { target: { value: "Rodilla" } });
    guardar();

    expect(mutate).toHaveBeenCalledWith({ observaciones: "Rodilla" }, expect.anything());
  });

  it("oculta las observaciones sin el apto médico y, al guardar otro cambio, las conserva", () => {
    const alumno = { ...crearAlumno(), apto_medico: false, fecha_apto_medico: null };
    renderFormulario(formulario(true, alumno));

    expect(screen.queryByLabelText("Observaciones o antecedentes médicos (opcional)")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Teléfono (opcional)"), { target: { value: "1155550199" } });
    guardar();

    expect(mutate).toHaveBeenCalledWith({ telefono: "1155550199" }, expect.anything());
  });

  it("muestra las observaciones al marcar el apto médico", () => {
    const alumno = { ...crearAlumno(), apto_medico: false, fecha_apto_medico: null };
    renderFormulario(formulario(true, alumno));

    fireEvent.click(screen.getByRole("switch", { name: "Apto médico (opcional)" }));

    expect(screen.getByLabelText("Observaciones o antecedentes médicos (opcional)")).toBeInTheDocument();
  });
});
