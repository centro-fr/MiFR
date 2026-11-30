import request from "supertest";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cargarDatosDemo, EMAIL_MULTIROL_DEMO } from "../../shared/db/datos-demo.js";
import { reiniciarBase } from "./base-de-prueba.js";
import { crearEntornoDeIntegracion } from "./entorno.js";
import { crearAlumno, crearUsuario } from "./fabricas.js";

// Casos PI-15 a PI-18, PI-25 y PI-26 del plan de pruebas de integración: alta de alumnos mayores y
// menores con su tutor (US-05, US-06), modificación (US-09) y búsqueda (US-10), sobre los datos de
// db:seed:demo. En ese escenario Sofía Medina está a cargo de Lucía y Mateo Romero, de Carla.
const entorno = crearEntornoDeIntegracion();
const { app, prisma } = entorno;

const LUCIA = "lucia.gomez@example.com";
const MAYOR = "1995-04-20";
const MENOR = "2016-05-10";

// El contacto de emergencia es obligatorio en el alta.
const CONTACTO = { cont_emerg_nombre: "Jorge López", cont_emerg_telefono: "3794 401122" };
const ANA = {
  nombre: "Ana",
  apellido: "López",
  dni: "40111222",
  email: "ana@example.com",
  fecha_nacimiento: MAYOR,
  ...CONTACTO,
};
const TUTORA = {
  nombre: "Laura",
  apellido: "Pérez",
  dni: "30111222",
  telefono: "3794 112233",
  email: "laura.perez@example.com",
  fecha_nacimiento: "1985-03-02",
};
const TOMAS = {
  nombre: "Tomás",
  apellido: "Pérez",
  dni: "50111222",
  fecha_nacimiento: MENOR,
  ...CONTACTO,
  tutor: TUTORA,
};

const CARLA = "carla.ruiz@example.com";
const DNI_SOFIA = "38111222";
const DNI_MATEO = "52111222";
const DNI_VALENTINA = "39222333";

let tokenMarina: string;
let datosDemo: Awaited<ReturnType<typeof cargarDatosDemo>>;

function como(token: string, metodo: "get" | "post" | "patch", ruta: string) {
  return request(app)[metodo](`/api/v1${ruta}`).set("Authorization", `Bearer ${token}`);
}

function comoMarina(metodo: "get" | "post" | "patch", ruta: string) {
  return como(tokenMarina, metodo, ruta);
}

async function contarFilas() {
  return { usuarios: await prisma.usuarios.count(), alumnos: await prisma.alumnos.count() };
}

// El escenario de demostración ya trae alumnos (Sofía Medina y Mateo Romero): los tests cuentan
// contra lo que había antes o filtran por sus propios nombres.
beforeEach(async () => {
  await reiniciarBase(prisma);
  datosDemo = await cargarDatosDemo(prisma);
  tokenMarina = await entorno.iniciarSesion(EMAIL_MULTIROL_DEMO);
});
afterAll(() => entorno.cerrar());

describe("PI-15: pre-inscripción de un alumno mayor", () => {
  it("sin DNI o sin contacto de emergencia responde 400 sin guardar nada", async () => {
    const antes = await contarFilas();

    for (const faltante of ["dni", "cont_emerg_nombre", "cont_emerg_telefono"] as const) {
      const { [faltante]: _, ...incompleto } = ANA;
      expect((await comoMarina("post", "/alumnos").send(incompleto)).status).toBe(400);
    }
    const { dni: _dni, ...tutoraSinDni } = TUTORA;
    expect((await comoMarina("post", "/alumnos").send({ ...TOMAS, tutor: tutoraSinDni })).status).toBe(400);
    expect(await contarFilas()).toEqual(antes);
  });

  // 23502 es not_null_violation: lo frena la columna, no la validación de la API.
  it("la base rechaza un alumno sin contacto de emergencia aunque no pase por la API", async () => {
    const usuario = await prisma.usuarios.create({
      data: { nombre: "Sin", apellido: "Contacto", fecha_nacimiento: new Date(MAYOR), estado: "INACTIVO" },
    });

    await expect(
      prisma.$executeRaw`INSERT INTO alumnos (id_usuario, apto_medico, estado) VALUES (${usuario.id_usuario}, false, 'INACTIVO')`,
    ).rejects.toThrow(/23502/);
  });

  it("queda inactivo, sin roles y sin poder entrar hasta el primer pago", async () => {
    const respuesta = await comoMarina("post", "/alumnos").send(ANA);

    expect(respuesta.status).toBe(201);
    expect(respuesta.body).toMatchObject({
      estado: "INACTIVO",
      responsable: null,
      usuario: { email: "ana@example.com" },
    });
    const alumno = await prisma.alumnos.findUnique({
      where: { id_alumno: respuesta.body.id_alumno },
      include: { usuario: { include: { roles: true } } },
    });
    expect(alumno?.estado).toBe("INACTIVO");
    expect(alumno?.usuario.estado).toBe("INACTIVO");
    expect(alumno?.usuario.roles).toEqual([]);
    const login = await request(app).post("/api/v1/auth/google").send({ id_token: "ana@example.com" });
    expect(login.status).toBe(403);
  });

  it("una profesora también da de alta alumnos", async () => {
    const tokenLucia = await entorno.iniciarSesion(LUCIA);

    const respuesta = await como(tokenLucia, "post", "/alumnos").send(ANA);

    expect(respuesta.status).toBe(201);
    expect(await prisma.alumnos.count({ where: { usuario: { email: "ana@example.com" } } })).toBe(1);
  });

  it("avisa con ALUMNO_EXISTENTE si el DNI ya es de un alumno, sin duplicarlo", async () => {
    const existente = await crearAlumno(prisma, { dni: "40111222" });
    const antes = await contarFilas();

    const respuesta = await comoMarina("post", "/alumnos").send(ANA);

    expect(respuesta.status).toBe(409);
    expect(JSON.stringify(respuesta.body)).toContain("ALUMNO_EXISTENTE");
    expect(JSON.stringify(respuesta.body)).toContain(`alumno ${existente.id_alumno}`);
    expect(await contarFilas()).toEqual(antes);
  });

  it("rechaza un email de otro usuario y un mayor sin email, sin guardar nada", async () => {
    const otro = await crearUsuario(prisma, { roles: [] });
    const antes = await contarFilas();

    const emailTomado = await comoMarina("post", "/alumnos").send({ ...ANA, email: otro.email });
    const sinEmail = await comoMarina("post", "/alumnos").send({ ...ANA, email: undefined });

    expect(emailTomado.status).toBe(409);
    expect(sinEmail.status).toBe(400);
    expect(await contarFilas()).toEqual(antes);
  });
});

describe("PI-16: alumno menor con tutor", () => {
  it("un menor sin tutor se rechaza y no se guarda nadie", async () => {
    const antes = await contarFilas();

    const respuesta = await comoMarina("post", "/alumnos").send({ ...TOMAS, tutor: undefined });

    expect(respuesta.status).toBe(400);
    expect(await contarFilas()).toEqual(antes);
  });

  it("un menor con tutor nuevo queda vinculado a un tutor inactivo hasta el primer pago", async () => {
    const respuesta = await comoMarina("post", "/alumnos").send(TOMAS);

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.usuario.email).toBeNull();
    const tutora = await prisma.usuarios.findUnique({ where: { dni: "30111222" } });
    expect(tutora).toMatchObject({ email: "laura.perez@example.com", estado: "INACTIVO" });
    const alumno = await prisma.alumnos.findUnique({ where: { id_alumno: respuesta.body.id_alumno } });
    expect(alumno?.id_usuario_responsable).toBe(tutora?.id_usuario);
  });

  it("dos hermanos comparten el mismo tutor sin duplicarlo", async () => {
    await comoMarina("post", "/alumnos").send(TOMAS);

    const hermana = await comoMarina("post", "/alumnos").send({ ...TOMAS, nombre: "Sofía", dni: "50333444" });

    expect(hermana.status).toBe(201);
    expect(await prisma.usuarios.count({ where: { dni: "30111222" } })).toBe(1);
    const tutora = await prisma.usuarios.findUnique({ where: { dni: "30111222" } });
    expect(await prisma.alumnos.count({ where: { id_usuario_responsable: tutora?.id_usuario } })).toBe(2);
  });

  it("rechaza un menor con email y un tutor menor de edad, sin guardar nada", async () => {
    const antes = await contarFilas();

    const conEmail = await comoMarina("post", "/alumnos").send({ ...TOMAS, email: "tomas@example.com" });
    const tutorMenor = await comoMarina("post", "/alumnos").send({
      ...TOMAS,
      tutor: { ...TUTORA, fecha_nacimiento: "2010-01-01" },
    });

    expect(conEmail.status).toBe(400);
    expect(tutorMenor.status).toBe(400);
    expect(await contarFilas()).toEqual(antes);
  });
});

describe("PI-17: modificación de datos del alumno", () => {
  it("guarda el teléfono nuevo", async () => {
    const { body } = await comoMarina("post", "/alumnos").send(ANA);

    const respuesta = await comoMarina("patch", `/alumnos/${body.id_alumno}`).send({
      telefono: "3794 445566",
    });

    expect(respuesta.status).toBe(200);
    const usuario = await prisma.usuarios.findUnique({ where: { id_usuario: body.id_usuario } });
    expect(usuario?.telefono).toBe("3794 445566");
  });

  it("un menor que pasa a mayor necesita email, y con email se le quita el tutor", async () => {
    const { body } = await comoMarina("post", "/alumnos").send(TOMAS);

    const sinEmail = await comoMarina("patch", `/alumnos/${body.id_alumno}`).send({
      fecha_nacimiento: MAYOR,
    });
    const sigueConTutor = await prisma.alumnos.findUnique({ where: { id_alumno: body.id_alumno } });
    const conEmail = await comoMarina("patch", `/alumnos/${body.id_alumno}`).send({
      fecha_nacimiento: MAYOR,
      email: "tomas@example.com",
    });

    expect(sinEmail.status).toBe(400);
    expect(sigueConTutor?.id_usuario_responsable).not.toBeNull();
    expect(conEmail.status).toBe(200);
    const alumno = await prisma.alumnos.findUnique({ where: { id_alumno: body.id_alumno } });
    expect(alumno?.id_usuario_responsable).toBeNull();
  });

  it("rechaza un DNI que ya es de otro usuario y deja los datos como estaban", async () => {
    const { body } = await comoMarina("post", "/alumnos").send(ANA);
    await crearAlumno(prisma, { dni: "40999888" });

    const respuesta = await comoMarina("patch", `/alumnos/${body.id_alumno}`).send({ dni: "40999888" });

    expect(respuesta.status).toBe(409);
    const usuario = await prisma.usuarios.findUnique({ where: { id_usuario: body.id_usuario } });
    expect(usuario?.dni).toBe("40111222");
  });
});

describe("PI-18: búsqueda y consulta de alumnos", () => {
  async function buscar(query: string) {
    const respuesta = await comoMarina("get", `/alumnos?${query}`);
    expect(respuesta.status).toBe(200);
    return respuesta.body as { datos: { id_alumno: number }[]; total: number };
  }

  it("encuentra sin acentos ni mayúsculas, por el tutor y por DNI exacto", async () => {
    const perez = await crearAlumno(prisma, { nombre: "Juan", apellido: "Pérez", dni: "40222333" });
    const tutora = await crearUsuario(prisma, { roles: [] });
    await prisma.usuarios.update({ where: { id_usuario: tutora.id_usuario }, data: { apellido: "Giménez" } });
    const menor = await crearAlumno(prisma, {
      apellido: "Rossi",
      email: null,
      fecha_nacimiento: new Date(`${MENOR}T00:00:00Z`),
      id_usuario_responsable: tutora.id_usuario,
    });
    await crearAlumno(prisma, { apellido: "Gómez", dni: "40222334" });

    expect((await buscar("busqueda=PEREZ")).datos.map((a) => a.id_alumno)).toEqual([perez.id_alumno]);
    expect((await buscar("busqueda=gimenez")).datos.map((a) => a.id_alumno)).toEqual([menor.id_alumno]);
    expect((await buscar("dni=40222333")).datos.map((a) => a.id_alumno)).toEqual([perez.id_alumno]);
    expect(await buscar("dni=4022233")).toMatchObject({ datos: [], total: 0 });
    expect(await buscar("busqueda=zzz")).toMatchObject({ datos: [], total: 0 });
  });

  it("los dados de baja no aparecen salvo que se los pida", async () => {
    const activo = await crearAlumno(prisma, { nombre: "Filtro", apellido: "Activo", estado: "ACTIVO" });
    const baja = await crearAlumno(prisma, { nombre: "Filtro", apellido: "Baja", estado: "BAJA" });

    expect((await buscar("busqueda=filtro")).datos.map((a) => a.id_alumno)).toEqual([activo.id_alumno]);
    expect((await buscar("busqueda=filtro&incluirBajas=true")).datos.map((a) => a.id_alumno)).toEqual([
      activo.id_alumno,
      baja.id_alumno,
    ]);
  });

  it("pagina ordenando por apellido e informa el total", async () => {
    for (const apellido of ["Acosta", "Benítez", "Castro", "Díaz", "Escobar"]) {
      await crearAlumno(prisma, { nombre: "Paginado", apellido });
    }

    const segunda = await comoMarina("get", "/alumnos?busqueda=paginado&limit=2&offset=2");

    expect(segunda.body).toMatchObject({ total: 5, limit: 2, offset: 2 });
    expect(segunda.body.datos.map((a: { usuario: { apellido: string } }) => a.usuario.apellido)).toEqual([
      "Castro",
      "Díaz",
    ]);
  });
});

function idsDe(respuesta: { body: { datos: { id_alumno: number }[] } }): number[] {
  return respuesta.body.datos.map(({ id_alumno }) => id_alumno);
}

describe("PI-25: la profesora ve y edita solo a los alumnos a su cargo", () => {
  let tokenLucia: string;
  let sofia: number;
  let mateo: number;

  beforeEach(async () => {
    tokenLucia = await entorno.iniciarSesion(LUCIA);
    sofia = datosDemo.idAlumno.get(DNI_SOFIA)!;
    mateo = datosDemo.idAlumno.get(DNI_MATEO)!;
  });

  it("lista y abre la ficha solo de sus alumnos, con su plan y horarios", async () => {
    const listado = await como(tokenLucia, "get", "/alumnos");
    const fichaPropia = await como(tokenLucia, "get", `/alumnos/${sofia}`);
    const fichaAjena = await como(tokenLucia, "get", `/alumnos/${mateo}`);
    const fichaInexistente = await como(tokenLucia, "get", "/alumnos/999999");
    const filtroPorOtra = await como(
      tokenLucia,
      "get",
      `/alumnos?id_profesora=${datosDemo.idProfesora.get(CARLA)}`,
    );

    expect(idsDe(listado)).toEqual([sofia]);
    expect(listado.body.datos[0].inscripcion).toMatchObject({
      nombre_plan: "Básico",
      nombre_profesora: "Lucía Gómez",
    });
    expect(fichaPropia.status).toBe(200);
    expect(fichaPropia.body.inscripciones[0].horarios).toHaveLength(2);
    expect(fichaAjena.status).toBe(403);
    // Un id que no existe responde igual que uno ajeno: la profesora no averigua qué alumnos hay.
    expect(fichaInexistente.status).toBe(403);
    expect(fichaInexistente.body).toEqual(fichaAjena.body);
    expect(filtroPorOtra.body).toMatchObject({ datos: [], total: 0 });
  });

  it("modifica contacto y observaciones de sus alumnos, y nada más", async () => {
    const contacto = await como(tokenLucia, "patch", `/alumnos/${sofia}`).send({
      telefono: "3794 445566",
      observaciones: "Lesión de rodilla",
    });
    const datoPersonal = await como(tokenLucia, "patch", `/alumnos/${sofia}`).send({ nombre: "Otra" });
    const alumnoAjeno = await como(tokenLucia, "patch", `/alumnos/${mateo}`).send({
      telefono: "3794 000000",
    });

    expect([contacto.status, datoPersonal.status, alumnoAjeno.status]).toEqual([200, 403, 403]);
    const usuarioSofia = await prisma.usuarios.findFirstOrThrow({ where: { dni: DNI_SOFIA } });
    expect(usuarioSofia).toMatchObject({ nombre: "Sofía", telefono: "3794 445566" });
    const usuarioMateo = await prisma.usuarios.findFirstOrThrow({ where: { dni: DNI_MATEO } });
    expect(usuarioMateo.telefono).toBeNull();
  });

  it("ve solo las inscripciones que tiene a cargo", async () => {
    const listado = await como(tokenLucia, "get", "/inscripciones");
    const ajena = await como(tokenLucia, "get", `/inscripciones/${datosDemo.idInscripcion.get(DNI_MATEO)}`);

    expect(listado.body.map((i: { id_alumno: number }) => i.id_alumno)).toEqual([sofia]);
    expect(ajena.status).toBe(403);
  });
});

describe("PI-26: filtros por inscripción y ficha completa para la propietaria", () => {
  it("filtra por plan, profesora y actividad, y un pre-inscripto sin inscripción sale sin plan", async () => {
    const sofia = datosDemo.idAlumno.get(DNI_SOFIA)!;
    const mateo = datosDemo.idAlumno.get(DNI_MATEO)!;
    const valentina = datosDemo.idAlumno.get(DNI_VALENTINA)!;
    const sinInscripcion = await crearAlumno(prisma, { nombre: "Sin", apellido: "Inscripción" });

    const porPlan = await comoMarina("get", `/alumnos?id_plan=${datosDemo.idPlan.get("Básico")}`);
    const porProfesora = await comoMarina("get", `/alumnos?id_profesora=${datosDemo.idProfesora.get(CARLA)}`);
    const porActividad = await comoMarina(
      "get",
      `/alumnos?id_actividad=${datosDemo.idActividad.get("ENTRENAMIENTO_PERS")}`,
    );
    const todos = await comoMarina("get", "/alumnos");

    expect(idsDe(porPlan)).toEqual([sofia]);
    expect(idsDe(porProfesora)).toEqual([valentina, mateo]);
    expect(idsDe(porActividad)).toEqual([valentina, mateo]);
    const fila = todos.body.datos.find(
      (a: { id_alumno: number }) => a.id_alumno === sinInscripcion.id_alumno,
    );
    expect(fila.inscripcion).toBeNull();
  });

  it("la ficha trae la inscripción vigente con plan, precio y horarios", async () => {
    const ficha = await comoMarina("get", `/alumnos/${datosDemo.idAlumno.get(DNI_MATEO)}`);

    expect(ficha.status).toBe(200);
    expect(ficha.body.inscripciones).toHaveLength(1);
    expect(ficha.body.inscripciones[0]).toMatchObject({
      estado: "PREINSCRIPTA",
      plan: { nombre: "Personalizado 2 días" },
      profesora: { usuario: { nombre: "Carla" } },
    });
    expect(ficha.body.inscripciones[0].horarios).toHaveLength(2);
  });
});

describe("PI-26 (escenario): el alumno activo de la demostración", () => {
  it("Valentina está activa, con su inscripción ACTIVA, y puede iniciar sesión", async () => {
    const ficha = await comoMarina("get", `/alumnos/${datosDemo.idAlumno.get(DNI_VALENTINA)}`);
    const login = await request(app)
      .post("/api/v1/auth/google")
      .send({ id_token: "valentina.herrera@example.com" });

    expect(ficha.body).toMatchObject({ estado: "ACTIVO", inscripciones: [{ estado: "ACTIVA" }] });
    expect(login.status).toBe(200);
    expect(login.body.usuario.roles.map((r: { rol: { codigo: string } }) => r.rol.codigo)).toEqual([
      "ALUMNO",
    ]);
  });
});

describe("PI-31: el tutor en el alta de un menor", () => {
  const PAULA = {
    nombre: "Paula",
    apellido: "Romero",
    dni: "31222333",
    telefono: "3794 445566",
    email: "paula.romero@example.com",
    fecha_nacimiento: "1984-06-21",
  };
  const MENOR_NUEVO = {
    nombre: "Lola",
    apellido: "Romero",
    dni: "50777888",
    fecha_nacimiento: MENOR,
    ...CONTACTO,
  };

  it("una profesora no elige como tutor una cuenta existente por su id", async () => {
    const tokenLucia = await entorno.iniciarSesion(LUCIA);
    const marina = await prisma.usuarios.findUniqueOrThrow({ where: { email: EMAIL_MULTIROL_DEMO } });
    const antes = await contarFilas();

    const respuesta = await como(tokenLucia, "post", "/alumnos").send({
      ...MENOR_NUEVO,
      tutor: { id_usuario: marina.id_usuario },
    });

    expect(respuesta.status).toBe(403);
    expect(await contarFilas()).toEqual(antes);
  });

  it("con el DNI y el email de la misma tutora se reusa su cuenta, y la profesora ve solo su nombre", async () => {
    const tokenLucia = await entorno.iniciarSesion(LUCIA);
    const paula = await prisma.usuarios.findUniqueOrThrow({ where: { email: PAULA.email } });
    const antes = await contarFilas();

    const respuesta = await como(tokenLucia, "post", "/alumnos").send({ ...MENOR_NUEVO, tutor: PAULA });

    expect(respuesta.status).toBe(201);
    expect(respuesta.body.responsable).toEqual({
      id_usuario: paula.id_usuario,
      nombre: "Paula",
      apellido: "Romero",
    });
    expect(await contarFilas()).toEqual({ usuarios: antes.usuarios + 1, alumnos: antes.alumnos + 1 });
  });

  it("si el DNI es de una cuenta y el email de otra, rechaza sin guardar nada", async () => {
    const antes = await contarFilas();

    const respuesta = await comoMarina("post", "/alumnos").send({
      ...MENOR_NUEVO,
      tutor: { ...PAULA, email: EMAIL_MULTIROL_DEMO },
    });

    expect(respuesta.status).toBe(409);
    expect(await contarFilas()).toEqual(antes);
  });
});

describe("PI-93: el panel del alumno (US-29)", () => {
  const VALENTINA = "valentina.herrera@example.com";
  const PAULA = "paula.romero@example.com";

  async function panel(email: string, consulta = "") {
    return como(await entorno.iniciarSesion(email), "get", `/alumnos/mi-panel${consulta}`);
  }

  it("la alumna ve su plan con la cuota de su ficha, sus próximas clases en orden y su historial", async () => {
    const idAlumno = datosDemo.idAlumno.get(DNI_VALENTINA)!;
    const { horarios } = await prisma.inscripciones.findFirstOrThrow({
      where: { id_alumno: idAlumno, estado: "ACTIVA" },
      include: { horarios: true },
    });
    const { id_clase } = await prisma.clases.create({
      data: {
        id_horario: horarios[0]!.id_horario,
        id_prof_dictante: datosDemo.idProfesora.get(CARLA)!,
        fecha_clase: new Date("2026-09-07T00:00:00Z"),
        estado: "DICTADA",
      },
    });
    const { id_inscripcion } = await prisma.inscripciones.findFirstOrThrow({
      where: { id_alumno: idAlumno },
    });
    await prisma.asistencias.create({
      data: { id_clase, id_alumno: idAlumno, id_inscripcion, asistio: false, fecha_registro: new Date() },
    });

    const respuesta = await panel(VALENTINA);
    const ficha = await comoMarina("get", `/alumnos/${idAlumno}`);

    expect(respuesta.status).toBe(200);
    expect(respuesta.body).toMatchObject({
      id_alumno: idAlumno,
      alumno: { nombre: "Valentina", apellido: "Herrera" },
      plan: { nombre: "Intermedio", estado_cuota: ficha.body.inscripciones[0].situacion_cuota.estado },
      historial_asistencias: [{ id_clase, fecha: "2026-09-07", profesora: "Carla Ruiz", estado: "AUSENTE" }],
    });
    const clases = respuesta.body.proximas_clases as { fecha: string; hora_inicio: string }[];
    expect(clases.length).toBeGreaterThan(0);
    expect(clases.length).toBeLessThanOrEqual(5);
    const inicios = clases.map(({ fecha, hora_inicio }) => `${fecha} ${hora_inicio}`);
    expect(inicios).toEqual([...inicios].sort());
  });

  it("la tutora ve el panel de su menor una vez que pagó; la alumna no ve el de otro y la profesora no tiene panel", async () => {
    const idMateo = datosDemo.idAlumno.get(DNI_MATEO)!;
    // La tutora queda habilitada con el primer pago de su menor (US-07).
    const cobro = await comoMarina("post", "/pagos/efectivo").send({
      id_inscripcion: datosDemo.idInscripcion.get(DNI_MATEO),
      monto: 45000,
    });
    expect(cobro.status).toBe(201);

    const deLaTutora = await panel(PAULA);
    const elegido = await panel(PAULA, `?id_alumno=${idMateo}`);
    const ajeno = await panel(VALENTINA, `?id_alumno=${idMateo}`);
    const deLaProfesora = await panel(LUCIA);

    expect(deLaTutora.status).toBe(200);
    expect(deLaTutora.body).toMatchObject({
      id_alumno: idMateo,
      alumno: { nombre: "Mateo", apellido: "Romero" },
      plan: { nombre: "Personalizado 2 días", estado_cuota: "AL_DIA" },
    });
    expect(elegido.body.id_alumno).toBe(idMateo);
    expect(ajeno.status).toBe(404);
    expect(deLaProfesora.status).toBe(403);
  });
});

describe("PI-94: el historial de asistencia de la ficha (US-10)", () => {
  const VALENTINA = "valentina.herrera@example.com";

  // Tres clases dictadas (la del 14/09 la dicta Lucía como suplente) y una todavía abierta, que no cuenta.
  async function cargarHistorialDeValentina() {
    const idAlumno = datosDemo.idAlumno.get(DNI_VALENTINA)!;
    const { id_inscripcion, horarios } = await prisma.inscripciones.findFirstOrThrow({
      where: { id_alumno: idAlumno, estado: "ACTIVA" },
      include: { horarios: true },
    });
    const clases = [
      {
        fecha: "2026-09-07",
        asistio: true,
        dictante: CARLA,
        estado: "DICTADA" as const,
        observaciones: null,
      },
      {
        fecha: "2026-09-14",
        asistio: false,
        dictante: LUCIA,
        estado: "DICTADA" as const,
        observaciones: "Avisó",
      },
      {
        fecha: "2026-09-21",
        asistio: true,
        dictante: CARLA,
        estado: "DICTADA" as const,
        observaciones: null,
      },
      {
        fecha: "2026-09-28",
        asistio: false,
        dictante: CARLA,
        estado: "PROGRAMADA" as const,
        observaciones: null,
      },
    ];
    for (const { fecha, asistio, dictante, estado, observaciones } of clases) {
      const { id_clase } = await prisma.clases.create({
        data: {
          id_horario: horarios[0]!.id_horario,
          id_prof_dictante: datosDemo.idProfesora.get(dictante)!,
          fecha_clase: new Date(`${fecha}T00:00:00Z`),
          estado,
        },
      });
      await prisma.asistencias.create({
        data: {
          id_clase,
          id_alumno: idAlumno,
          id_inscripcion,
          asistio,
          observaciones,
          fecha_registro: new Date(),
        },
      });
    }
    return idAlumno;
  }

  it("la propietaria pagina el historial de las clases dictadas, de la más nueva, y filtra presentes o ausentes", async () => {
    const idAlumno = await cargarHistorialDeValentina();

    const primera = await comoMarina("get", `/alumnos/${idAlumno}/asistencias?limit=2`);
    const segunda = await comoMarina("get", `/alumnos/${idAlumno}/asistencias?limit=2&offset=2`);
    const ausentes = await comoMarina("get", `/alumnos/${idAlumno}/asistencias?asistio=false`);

    expect(primera.status).toBe(200);
    expect(primera.body).toMatchObject({ total: 3, presentes: 2, ausentes: 1, limit: 2, offset: 0 });
    expect(primera.body.datos.map(({ fecha }: { fecha: string }) => fecha)).toEqual([
      "2026-09-21",
      "2026-09-14",
    ]);
    expect(primera.body.datos[0]).toMatchObject({
      profesora: "Carla Ruiz",
      asistio: true,
      observaciones: null,
    });
    expect(primera.body.datos[0].hora_inicio).toMatch(/^\d{2}:\d{2}$/);
    expect(segunda.body.datos.map(({ fecha }: { fecha: string }) => fecha)).toEqual(["2026-09-07"]);
    expect(ausentes.body).toMatchObject({ total: 1, presentes: 2, ausentes: 1 });
    expect(ausentes.body.datos).toEqual([
      expect.objectContaining({
        fecha: "2026-09-14",
        profesora: "Lucía Gómez",
        asistio: false,
        observaciones: "Avisó",
      }),
    ]);
  });

  it("la profesora a cargo lo ve; la que no lo tiene a cargo recibe 403, exista o no, y la alumna no tiene acceso", async () => {
    const idAlumno = await cargarHistorialDeValentina();

    const aCargo = await como(await entorno.iniciarSesion(CARLA), "get", `/alumnos/${idAlumno}/asistencias`);
    const lucia = await entorno.iniciarSesion(LUCIA);
    const ajeno = await como(lucia, "get", `/alumnos/${idAlumno}/asistencias`);
    const inexistenteParaLucia = await como(lucia, "get", "/alumnos/999999/asistencias");
    const inexistente = await comoMarina("get", "/alumnos/999999/asistencias");
    const deLaAlumna = await como(
      await entorno.iniciarSesion(VALENTINA),
      "get",
      `/alumnos/${idAlumno}/asistencias`,
    );

    expect(aCargo.status).toBe(200);
    expect(aCargo.body.total).toBe(3);
    expect(ajeno.status).toBe(403);
    expect(inexistenteParaLucia.status).toBe(403);
    expect(inexistente.status).toBe(404);
    expect(deLaAlumna.status).toBe(403);
  });
});

// Con el reloj fijo el 25/11/2026 (mediodía en Argentina), quien nació el 25/11/2021 cumple 5 hoy.
describe("PI-102: la edad mínima de 5 años del alumno", () => {
  const CUMPLE_CINCO_HOY = "2021-11-25";
  const CUMPLE_CINCO_MANIANA = "2021-11-26";
  const MENSAJE = "El alumno tiene que tener al menos 5 años";

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-25T15:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function contarFilasConInscripciones() {
    return { ...(await contarFilas()), inscripciones: await prisma.inscripciones.count() };
  }

  async function horarioDeLucia(): Promise<number> {
    const horario = await prisma.horarios.findFirstOrThrow({
      where: { id_profesora: datosDemo.idProfesora.get(LUCIA) },
    });
    return horario.id_horario;
  }

  function preinscribir(alumno: object, idHorario: number) {
    return comoMarina("post", "/preinscripciones").send({
      alumno,
      inscripcion: {
        id_plan: datosDemo.idPlan.get("Básico"),
        id_profesora: datosDemo.idProfesora.get(LUCIA),
        ids_horarios: [idHorario],
      },
    });
  }

  it("el alta rechaza con 400 a quien cumple 5 mañana, sin guardar nada, y acepta a quien los cumple hoy", async () => {
    const antes = await contarFilas();

    const chico = await comoMarina("post", "/alumnos").send({
      ...TOMAS,
      fecha_nacimiento: CUMPLE_CINCO_MANIANA,
    });
    const despuesDelRechazo = await contarFilas();
    const justo = await comoMarina("post", "/alumnos").send({ ...TOMAS, fecha_nacimiento: CUMPLE_CINCO_HOY });

    expect(chico.status).toBe(400);
    expect(chico.body.error).toEqual({ code: "VALIDATION_ERROR", message: MENSAJE });
    expect(despuesDelRechazo).toEqual(antes);
    expect(justo.status).toBe(201);
    const usuario = await prisma.usuarios.findUniqueOrThrow({ where: { id_usuario: justo.body.id_usuario } });
    expect(usuario.fecha_nacimiento.toISOString().slice(0, 10)).toBe(CUMPLE_CINCO_HOY);
  });

  it("la pre-inscripción rechaza con 400 a un alumno de menos de 5 años sin crear el alumno ni la inscripción", async () => {
    const idHorario = await horarioDeLucia();
    const antes = await contarFilasConInscripciones();

    const respuesta = await preinscribir({ ...TOMAS, fecha_nacimiento: CUMPLE_CINCO_MANIANA }, idHorario);

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error).toEqual({ code: "VALIDATION_ERROR", message: MENSAJE });
    expect(await contarFilasConInscripciones()).toEqual(antes);
  });

  it("la modificación rechaza una fecha de nacimiento con menos de 5 años y deja la que tenía", async () => {
    const { body } = await comoMarina("post", "/alumnos").send(TOMAS);

    const respuesta = await comoMarina("patch", `/alumnos/${body.id_alumno}`).send({
      fecha_nacimiento: CUMPLE_CINCO_MANIANA,
    });

    expect(respuesta.status).toBe(400);
    expect(respuesta.body.error).toEqual({ code: "VALIDATION_ERROR", message: MENSAJE });
    const usuario = await prisma.usuarios.findUniqueOrThrow({ where: { id_usuario: body.id_usuario } });
    expect(usuario.fecha_nacimiento.toISOString().slice(0, 10)).toBe(MENOR);
  });
});
