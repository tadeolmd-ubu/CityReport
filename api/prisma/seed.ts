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

seedGovernmentAccount()
  .catch((error: unknown) => {
    if (error instanceof ZodError) {
      // Mostrar solo campos y mensajes; nunca valores de las credenciales.
      console.error("Variables de seed inválidas:", error.issues.map((issue) => ({
        campo: issue.path.join("."),
        mensaje: issue.message,
      })));
    } else {
      console.error("No se pudo crear la cuenta de gobierno. Revisa la conexión y que el correo no pertenezca a otro rol.");
    }
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
