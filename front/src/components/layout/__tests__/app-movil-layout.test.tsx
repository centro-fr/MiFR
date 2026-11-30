import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { Dumbbell, House } from "lucide-react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AppMovilLayout } from "../app-movil-layout";
import type { ItemConEstado } from "../use-owner-navigation";

vi.mock("@/features/auth/hooks/use-auth", () => ({
  useAuth: () => ({ user: { nombre: "Lucía", apellido: "Gómez", email: "lucia@mifr.com" }, logout: vi.fn() }),
}));

vi.mock("@/features/seguridad/hooks/use-permissions", () => ({
  usePermissions: () => ({ roles: ["PROFESORA"], hasPermission: () => true, hasRole: (rol: string) => rol === "PROFESORA" }),
}));

vi.mock("@/features/notificaciones/components/campana-notificaciones", () => ({
  CampanaNotificaciones: () => <div data-testid="campana" />,
}));

const ITEMS: ItemConEstado[] = [
  { etiqueta: "Inicio", icono: House, to: "/app/inicio", esActivo: false },
  {
    etiqueta: "Rutinas",
    icono: Dumbbell,
    esActivo: false,
    hijos: [
      { etiqueta: "Ejercicios", to: "/app/ejercicios", esActivo: false },
      { etiqueta: "Rutinas modelo", to: "/app/rutinas-modelo", esActivo: false },
    ],
  },
];

describe("AppMovilLayout: barra inferior", () => {
  it("un grupo sin pantalla propia abre sus opciones en lugar de llevar a otra pantalla", async () => {
    render(
      <TooltipProvider>
        <MemoryRouter initialEntries={["/app/inicio"]}>
          <AppMovilLayout items={ITEMS} titulo="Inicio">
            <p>contenido</p>
          </AppMovilLayout>
        </MemoryRouter>
      </TooltipProvider>,
    );

    const rutinas = screen.getByRole("button", { name: "Rutinas" });
    expect(screen.queryByRole("link", { name: "Rutinas" })).not.toBeInTheDocument();

    fireEvent.pointerDown(rutinas, { button: 0, ctrlKey: false });

    expect(await screen.findByRole("menuitem", { name: "Ejercicios" })).toHaveAttribute("href", "/app/ejercicios");
    expect(screen.getByRole("menuitem", { name: "Rutinas modelo" })).toHaveAttribute("href", "/app/rutinas-modelo");
  });
});
