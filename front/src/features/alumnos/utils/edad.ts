// La misma edad mínima que el back (alumno.service.ts).
export const EDAD_MINIMA_ALUMNO = 5;
export const EDAD_MAXIMA_ALUMNO = 120;

// Si hoy es 29 de febrero y el año de destino no es bisiesto, queda el 28: el 1 de marzo correría
// el límite un día.
function restarAnios(fecha: Date, anios: number): Date {
  const resultado = new Date(fecha);
  resultado.setFullYear(resultado.getFullYear() - anios);
  if (resultado.getMonth() !== fecha.getMonth()) resultado.setDate(0);
  return resultado;
}

function formatearFecha(fecha: Date): string {
  return [
    fecha.getFullYear().toString().padStart(4, "0"),
    (fecha.getMonth() + 1).toString().padStart(2, "0"),
    fecha.getDate().toString().padStart(2, "0"),
  ].join("-");
}

/**
 * Límites para los calendarios de fecha de nacimiento. `max` es hoy (sirve para el tutor y para
 * fechas que no pueden ser futuras); `maxAlumno`, el último día en que pudo nacer un alumno.
 */
export function obtenerLimitesFechaNacimiento(fechaActual = new Date()) {
  const hoy = new Date(fechaActual.getFullYear(), fechaActual.getMonth(), fechaActual.getDate());
  return {
    min: formatearFecha(restarAnios(hoy, EDAD_MAXIMA_ALUMNO)),
    max: formatearFecha(hoy),
    maxAlumno: formatearFecha(restarAnios(hoy, EDAD_MINIMA_ALUMNO)),
  };
}

/**
 * Calcula la edad en años a partir de una fecha de nacimiento (formato ISO o YYYY-MM-DD).
 * Si la fecha es inválida, vacía, futura o mayor a 120 años, retorna null.
 */
export function calcularEdad(fechaNacimiento: string | Date | null | undefined): number | null {
  if (!fechaNacimiento) return null;

  const fecha = typeof fechaNacimiento === "string" ? new Date(`${fechaNacimiento}T00:00:00`) : fechaNacimiento;
  if (isNaN(fecha.getTime())) return null;

  const hoy = new Date();
  let edad = hoy.getFullYear() - fecha.getFullYear();
  const mesActual = hoy.getMonth();
  const mesNac = fecha.getMonth();

  if (mesActual < mesNac || (mesActual === mesNac && hoy.getDate() < fecha.getDate())) {
    edad--;
  }

  return edad >= 0 && edad <= EDAD_MAXIMA_ALUMNO ? edad : null;
}

/**
 * Determina si una persona es menor de 18 años a partir de su fecha de nacimiento.
 */
export function esMenorDeEdad(fechaNacimiento: string | Date | null | undefined): boolean {
  const edad = calcularEdad(fechaNacimiento);
  if (edad === null) return false;
  return edad < 18;
}
