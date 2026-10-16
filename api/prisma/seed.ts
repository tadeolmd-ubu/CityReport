import "dotenv/config";
import bcrypt from "bcryptjs";
import { z, ZodError } from "zod";

import { prisma } from "../src/prisma";

const governmentAccountSchema = z.object({
  GOV_FULL_NAME: z.string().trim().min(1),
  GOV_EMAIL: z.email().trim().toLowerCase(),
  GOV_PASSWORD: z.string().min(12).refine(
    (value) => Buffer.byteLength(value, "utf8") <= 72,
    "La contraseña no puede superar los 72 bytes (límite de bcrypt)",
  ),
});

/** Crea una cuenta de gobierno sin modificar cuentas existentes. */
async function seedGovernmentAccount(): Promise<void> {
  const data = governmentAccountSchema.parse(process.env);
  const existing = await prisma.user.findUnique({
    where: { email: data.GOV_EMAIL },
  });

  if (existing) {
    if (existing.role !== "GOVERNMENT") {
      throw new Error("El correo ya pertenece a una cuenta que no es de gobierno");
    }
    console.info("La cuenta de gobierno ya existe; no se realizaron cambios.");
    return;
  }

  const passwordHash = await bcrypt.hash(data.GOV_PASSWORD, 10);
  // update vacío evita sobrescribir una cuenta creada entre ambas consultas.
  const user = await prisma.user.upsert({
    where: { email: data.GOV_EMAIL },
    update: {},
    create: {
      fullName: data.GOV_FULL_NAME,
      email: data.GOV_EMAIL,
      passwordHash,
      role: "GOVERNMENT",
      activo: true,
      emailVerificado: true,
    },
  });

  if (user.role !== "GOVERNMENT") {
    throw new Error("El correo ya pertenece a una cuenta que no es de gobierno");
  }
  console.info("Cuenta de gobierno disponible. No se modificaron cuentas existentes.");
}

interface CategoriaSeed {
  nombre: string;
  descripcion: string;
}

interface AreaSeed {
  nombre: string;
  descripcion: string;
  categorias: CategoriaSeed[];
}

/**
 * Áreas municipales y sus categorías de problema. Es un catálogo inicial
 * editable: se ajusta al municipio concreto sin tocar el esquema.
 */
const catalogoAreas: AreaSeed[] = [
  {
    nombre: "Obras Públicas",
    descripcion: "Construcción y mantenimiento de vías y espacio público.",
    categorias: [
      { nombre: "Bache", descripcion: "Hueco o deterioro en la superficie de la vía." },
      { nombre: "Hundimiento", descripcion: "Socavón o hundimiento del pavimento." },
      { nombre: "Acera dañada", descripcion: "Aceras, andenes o rampas en mal estado." },
    ],
  },
  {
    nombre: "Movilidad y Tránsito",
    descripcion: "Señalización y control del tránsito.",
    categorias: [
      { nombre: "Señalización vial", descripcion: "Señales de tránsito faltantes o deterioradas." },
      { nombre: "Semáforo averiado", descripcion: "Semáforo que no funciona o está dañado." },
    ],
  },
  {
    nombre: "Alumbrado Público",
    descripcion: "Iluminación de calles y espacios públicos.",
    categorias: [
      { nombre: "Alumbrado dañado", descripcion: "Luminaria apagada, intermitente o averiada." },
      { nombre: "Poste en riesgo", descripcion: "Poste inclinado o en mal estado." },
    ],
  },
  {
    nombre: "Agua y Saneamiento",
    descripcion: "Acueducto, alcantarillado y drenajes.",
    categorias: [
      { nombre: "Fuga de agua", descripcion: "Fuga o escape en la red de acueducto." },
      { nombre: "Alcantarilla obstruida", descripcion: "Alcantarilla o sumidero tapado." },
    ],
  },
  {
    nombre: "Aseo y Ornato",
    descripcion: "Limpieza del espacio público.",
    categorias: [
      { nombre: "Basura acumulada", descripcion: "Residuos sin recolectar en el espacio público." },
      { nombre: "Escombros", descripcion: "Materiales de construcción abandonados." },
    ],
  },
  {
    nombre: "Parques y Zonas Verdes",
    descripcion: "Mantenimiento de parques y áreas verdes.",
    categorias: [
      { nombre: "Zona verde deteriorada", descripcion: "Césped, árboles o mobiliario en mal estado." },
    ],
  },
];

/**
 * Crea las áreas y categorías que falten. Es idempotente: nunca modifica ni
 * desactiva un área o categoría existente, solo agrega lo que no está.
 */
async function seedCatalogo(): Promise<void> {
  let areasCreadas = 0;
  let categoriasCreadas = 0;

  for (const area of catalogoAreas) {
    const areaExistente = await prisma.area.findUnique({ where: { nombre: area.nombre } });
    // update vacío evita sobrescribir un área creada entre ambas consultas.
    const registroArea = await prisma.area.upsert({
      where: { nombre: area.nombre },
      update: {},
      create: { nombre: area.nombre, descripcion: area.descripcion },
    });
    if (!areaExistente) {
      areasCreadas += 1;
    }

    for (const categoria of area.categorias) {
      const categoriaExistente = await prisma.categoria.findUnique({ where: { nombre: categoria.nombre } });
      if (categoriaExistente) {
        continue;
      }

      await prisma.categoria.upsert({
        where: { nombre: categoria.nombre },
        update: {},
        create: {
          nombre: categoria.nombre,
          descripcion: categoria.descripcion,
          identificadorArea: registroArea.identificador,
        },
      });
      categoriasCreadas += 1;
    }
  }

  console.info(
    `Catálogo disponible: ${areasCreadas} áreas y ${categoriasCreadas} categorías nuevas; el resto ya existía.`,
  );
}

async function main(): Promise<void> {
  await seedGovernmentAccount();
  await seedCatalogo();
}

main()
  .catch((error: unknown) => {
    if (error instanceof ZodError) {
      // Mostrar solo campos y mensajes; nunca valores de las credenciales.
      console.error("Variables de seed inválidas:", error.issues.map((issue) => ({
        campo: issue.path.join("."),
        mensaje: issue.message,
      })));
    } else {
      console.error("No se pudo completar el seed. Revisa la conexión y que los registros existentes no entren en conflicto.");
    }
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
