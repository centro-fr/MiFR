import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { RankingAsistencia } from "@/features/portal-alumno/schemas/ranking-asistencia";
import { TablaRanking } from "../ranking-reporte-page";

type Fila = RankingAsistencia["datos"][number];

function fila(posicion: number, esPropia = false): Fila {
  return {
    posicion,
    id_alumno: posicion,
    nombre: `Alumno${posicion}`,
    apellido: "Prueba",
    porcentaje_asistencia: 100 - posicion,
    clases_previstas: 8,
    clases_asistidas: 6,
    racha_actual: 2,
    insignias: [],
    es_propia: esPropia,
  };
}

function ranking(datos: Fila[], propias: Fila[] = datos.filter((f) => f.es_propia)): RankingAsistencia {
  return {
    periodo: { desde: "2026-11-01", hasta: "2026-11-30" },
    actividad: null,
    minimo_clases: 4,
    datos,
    propias,
    total: datos.length,
  } as RankingAsistencia;
}

describe("TablaRanking", () => {
  it("abre en la página donde está el alumno y marca su fila", () => {
    const datos = Array.from({ length: 25 }, (_, i) => fila(i + 1, i + 1 === 23));

    render(<TablaRanking ranking={ranking(datos)} conCriterio={false} etiquetaPropia="vos" />);

    const propia = screen.getByRole("row", { current: true });
    expect(within(propia).getByText(/Alumno23 Prueba/)).toBeInTheDocument();
    expect(within(propia).getByText("vos")).toBeInTheDocument();
    expect(screen.queryByText(/Alumno1 Prueba/)).not.toBeInTheDocument();
  });

  it("agrega al final la fila propia si no vino entre los datos", () => {
    const datos = Array.from({ length: 3 }, (_, i) => fila(i + 1));

    render(<TablaRanking ranking={ranking(datos, [fila(40, true)])} conCriterio={false} etiquetaPropia="vos" />);

    const filas = screen.getAllByRole("row");
    expect(within(filas[filas.length - 1]).getByText(/Alumno40 Prueba/)).toBeInTheDocument();
    expect(filas[filas.length - 1]).toHaveAttribute("aria-current", "true");
  });
});
