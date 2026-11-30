import { setupWorker } from "msw/browser";
import { actividadesHandlers } from "@/mocks/handlers/actividades";
import { alumnosHandlers } from "@/mocks/handlers/alumnos";
import { asistenciaHandlers } from "@/mocks/handlers/asistencia";
import { authHandlers } from "@/mocks/handlers/auth";
import { honorariosHandlers } from "@/mocks/handlers/honorarios";
import { promocionesHandlers } from "@/mocks/handlers/promociones";
import { suplenciasHandlers } from "@/mocks/handlers/suplencias";
import { horariosHandlers } from "@/mocks/handlers/horarios";
import { inactivosHandlers } from "@/mocks/handlers/inactivos";
import { insigniasHandlers } from "@/mocks/handlers/insignias";
import { inscripcionesHandlers } from "@/mocks/handlers/inscripciones";
import { notificacionesHandlers } from "@/mocks/handlers/notificaciones";
import { pagosHandlers } from "@/mocks/handlers/pagos";
import { personasHandlers } from "@/mocks/handlers/personas";
import { planesHandlers } from "@/mocks/handlers/planes";
import { rankingAsistenciaHandlers } from "@/mocks/handlers/ranking-asistencia";
import { reportesHandlers } from "@/mocks/handlers/reportes";
import { reportesCentroHandlers } from "@/mocks/handlers/reportes-centro";
import { rutinasHandlers } from "@/mocks/handlers/rutinas";
import { ejerciciosHandlers } from "@/mocks/handlers/ejercicios";
import { seguridadHandlers } from "@/mocks/handlers/seguridad";

export const worker = setupWorker(
  ...authHandlers,
  ...asistenciaHandlers,
  ...seguridadHandlers,
  ...actividadesHandlers,
  ...personasHandlers,
  ...horariosHandlers,
  // Antes que alumnos: si no, GET /alumnos/:id atrapa a GET /alumnos/mios.
  ...rutinasHandlers,
  ...ejerciciosHandlers,
  ...alumnosHandlers,
  ...inscripcionesHandlers,
  ...planesHandlers,
  ...pagosHandlers,
  ...rankingAsistenciaHandlers,
  ...honorariosHandlers,
  ...promocionesHandlers,
  ...suplenciasHandlers,
  ...notificacionesHandlers,
  ...inactivosHandlers,
  ...insigniasHandlers,
  ...reportesHandlers,
  ...reportesCentroHandlers,
);
