// US-06: la edad de corte. Pasa a parametros_sistema cuando exista ese componente.
const MAYORIA_DE_EDAD = 18;

// Compara contra el día del cumpleaños, no contra la resta de años: quien nació un 29 de febrero
// cumple el 1 de marzo en los años no bisiestos (Date.UTC corre el día sobrante).
export function cumplioLaEdad(fechaNacimiento: Date, edad: number, hoy: Date): boolean {
  const cumpleanios = new Date(
    Date.UTC(
      fechaNacimiento.getUTCFullYear() + edad,
      fechaNacimiento.getUTCMonth(),
      fechaNacimiento.getUTCDate(),
    ),
  );
  return cumpleanios <= hoy;
}

// La lleva shared porque la usan Alumno (tutor y email) e Inscripcion (planes solo para menores).
export function esMenorDeEdad(fechaNacimiento: Date, hoy: Date): boolean {
  return !cumplioLaEdad(fechaNacimiento, MAYORIA_DE_EDAD, hoy);
}
