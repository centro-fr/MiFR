-- CreateTable
CREATE TABLE "ejercicios" (
    "id_ejercicio" SERIAL NOT NULL,
    "nombre" VARCHAR(80) NOT NULL,
    "grupo_muscular" VARCHAR(40),
    "equipamiento" VARCHAR(40),
    "descripcion" VARCHAR(500),

    CONSTRAINT "PK_ejercicios" PRIMARY KEY ("id_ejercicio")
);

-- CreateTable
CREATE TABLE "rutinas_modelo" (
    "id_rutina_modelo" SERIAL NOT NULL,
    "nombre" VARCHAR(100) NOT NULL,
    "contenido" JSONB NOT NULL,
    "observaciones" VARCHAR(500),

    CONSTRAINT "PK_rutinas_modelo" PRIMARY KEY ("id_rutina_modelo")
);

-- CreateIndex
CREATE UNIQUE INDEX "UK_ejercicios_nombre" ON "ejercicios"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "UK_rutinas_modelo_nombre" ON "rutinas_modelo"("nombre");
