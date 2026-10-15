# ARQUITECTURA · Reporte ciudadano de baches (Expo + Node + Prisma + Supabase)

> **Objetivo de este documento:** describir **cómo crear el proyecto desde cero** con las
> decisiones ya tomadas: una app **Expo** (móvil con Expo Go **y** web con el mismo código),
> una **API en Node + TypeScript**, **Prisma** como capa de datos y **Supabase**
> (PostgreSQL + Storage) como backend gestionado.
>
> Este documento es operativo: se puede seguir de arriba a abajo en el Día 1 para dejar el
> esqueleto funcionando antes de escribir lógica de negocio.

---

## 1. La idea en una frase

> **Un ciudadano fotografía un bache y lo reporta; el gobierno lo ve en un panel web y lo
> asigna a un trabajador; el trabajador sube la evidencia de la reparación; el ciudadano ve
> su reporte como resuelto.**

Flujo principal (end-to-end):

```mermaid
flowchart LR
    C[Ciudadano<br/>móvil] -->|foto + descripción + ubicación| API[API Node + TS]
    API --> DB[(Supabase<br/>PostgreSQL)]
    G[Gobierno<br/>web] -->|revisa y asigna| API
    API --> ST[(Supabase<br/>Storage)]
    W[Trabajador<br/>móvil] -->|sube evidencia| API
    API --> C
```

Estados de un reporte: **`PENDING → ASSIGNED → RESOLVED`**.

---

## 2. Decisiones de arquitectura (registro)

```
DECISIÓN: Un solo código de front con Expo (React Native) que corre en móvil (Expo Go) y en web (react-native-web).
JUSTIFICACIÓN: Ciudadano y trabajador necesitan cámara y GPS (móvil); el gobierno necesita un panel de gestión (web). Un
  único código evita reescribir dos frontends en 13 h.
ALTERNATIVAS: React DOM + Capacitor (requiere build nativo, demasiado riesgo); React/Vite para web + Expo para móvil (duplica UI).
REVERSIBLE: No a mitad del evento.

DECISIÓN: Dos proyectos independientes dentro de un mismo repositorio (forma 2), sin workspaces.
JUSTIFICACIÓN: Evita la configuración de Metro para monorepos, que es el punto que más rompe el arranque de Expo.
  Los contratos se comparten copiando un archivo con un script.
ALTERNATIVAS: Monorepo con npm workspaces (más riesgo de config); dos repos (los contratos se desincronizan).
REVERSIBLE: Sí (se pueden adoptar workspaces después).

DECISIÓN: API en Node + TypeScript con Fastify, expuesta al front por HTTP.
JUSTIFICACIÓN: El flujo tiene reglas (roles, asignación, transición de estados) que no deben vivir en el cliente.
ALTERNATIVAS: Supabase directo desde la app (N2) — menos piezas, pero las reglas quedarían en el cliente.
REVERSIBLE: Sí.

DECISIÓN: Prisma como ORM y Supabase (PostgreSQL) como base de datos.
JUSTIFICACIÓN: Prisma da migraciones y tipos; Supabase da PostgreSQL gestionado y Storage para las fotos sin montar infraestructura.
ALTERNATIVAS: Drizzle (más ligero), SQL directo con pg (más trabajo manual).
REVERSIBLE: Sí, con coste.

DECISIÓN: Autenticación propia (email + contraseña con bcrypt + JWT) gestionada por la API.
JUSTIFICACIÓN: El flujo necesita tres roles (CITIZEN, WORKER, GOVERNMENT) y no queremos añadir Supabase Auth como pieza extra.
ALTERNATIVAS: Supabase Auth (una pieza menos de código, pero acopla el front a Supabase).
REVERSIBLE: Con coste.
```

---

## 3. Estructura del repositorio

```
hackathon/
├─ README.md
├─ .gitignore
├─ package.json                 # solo scripts de conveniencia (sync:types, dev:*)
├─ contracts/
│   └─ types.ts                 # CONTRATO canónico (tipos + enums). Fuente de verdad.
├─ scripts/
│   └─ sync-types.mjs           # copia contracts/types.ts a api y mobile
├─ api/                         # proyecto independiente (Node + TS + Fastify + Prisma)
│   ├─ package.json
│   ├─ tsconfig.json
│   ├─ .env                     # NO se sube
│   ├─ .env.example             # SÍ se sube
│   ├─ prisma/
│   │   └─ schema.prisma
│   └─ src/
│       ├─ index.ts             # arranque del servidor (listen)
│       ├─ app.ts               # crea Fastify y registra plugins y módulos
│       ├─ env.ts               # lectura y validación de variables de entorno
│       ├─ prisma.ts            # instancia única de PrismaClient
│       ├─ shared/              # transversal (no expone endpoints)
│       │   ├─ middleware/      # authenticate, requireRole, errorHandler
│       │   └─ types/           # copia de contracts/types.ts + fastify.d.ts
│       └─ modules/             # un módulo por dominio (rutas + servicio)
│           ├─ auth/            # auth.routes.ts, auth.service.ts
│           ├─ reports/         # reports.routes.ts, reports.service.ts
│           └─ users/           # users.routes.ts, users.service.ts
└─ mobile/                      # proyecto independiente (Expo, móvil + web)
    ├─ package.json
    ├─ app.config.ts
    ├─ .env                     # NO se sube (solo variables EXPO_PUBLIC_*)
    ├─ .env.example
    ├─ app/                     # rutas expo-router
    │   ├─ _layout.tsx          # providers (React Query, sesión)
    │   ├─ login.tsx
    │   ├─ index.tsx            # redirección según rol
    │   ├─ (citizen)/
    │   │   ├─ index.tsx        # mis reportes
    │   │   └─ new.tsx          # crear reporte
    │   ├─ (worker)/
    │   │   ├─ index.tsx        # reportes asignados
    │   │   └─ [id].tsx         # detalle + subir evidencia
    │   └─ (gov)/
    │       ├─ index.tsx        # panel: lista y filtros
    │       └─ [id].tsx         # detalle + asignar
    └─ src/
        ├─ core/
        │   └─ types.ts         # copia de contracts/types.ts
        ├─ api/
        │   └─ client.ts        # fetch a la API (baseURL + token)
        ├─ session/
        │   └─ auth.ts          # guardar/leer token en AsyncStorage
        └─ ui/                  # componentes reutilizables
```

**Regla anti-duplicación:** el contrato se escribe **una sola vez** en `contracts/types.ts`.
Los documentos del kit se referencian, no se copian.

---

## 4. Requisitos previos

| Herramienta | Versión | Para qué |
|---|---|---|
| Node.js | 20 o superior | API y tooling |
| npm | 10 o superior | Gestor de paquetes (no usamos pnpm, rompe Metro) |
| Git | reciente | Control de versiones |
| App **Expo Go** en el teléfono | última | Probar la app en móvil |
| Cuenta de Supabase | — | PostgreSQL + Storage |
| Móvil y portátil **en la misma red Wi‑Fi** | — | Crítico para Expo Go |

Verificar: `node -v` y `npm -v`.

---

## 5. Paso 1 · Crear el repositorio y el `.gitignore`

```bash
mkdir hackathon && cd hackathon
git init
npm init -y
```

`.gitignore` en la raíz (plantilla **Node** de GitHub + lo que le falta):

```gitignore
# --- Entorno y secretos (la plantilla Node de GitHub NO los ignora) ---
.env
.env.*
!.env.example

# --- Dependencias ---
node_modules/

# --- Builds / artefactos ---
dist/
build/
web-build/
*.tsbuildinfo

# --- Expo / React Native ---
.expo/
.expo-shared/
expo-env.d.ts
*.jks
*.p8
*.p12
*.key
*.mobileprovision
android/
ios/

# --- Logs ---
logs/
*.log
npm-debug.log*

# --- Editor / OS ---
.vscode/*
!.vscode/extensions.json
.idea/
.DS_Store
Thumbs.db
```

> **No ignorar nunca:** `package-lock.json`, `contracts/types.ts`, `prisma/schema.prisma`,
> `prisma/migrations/**` y los `.env.example`.

---

## 6. Paso 2 · Contrato compartido

`contracts/types.ts` — **fuente de verdad** de los tipos que viajan entre API y app:

```ts
export type Role = "CITIZEN" | "WORKER" | "GOVERNMENT";
export type ReportStatus = "PENDING" | "ASSIGNED" | "RESOLVED";

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: Role;
}

export interface Report {
  id: string;
  description: string;
  photoUrl: string;
  latitude: number | null;
  longitude: number | null;
  status: ReportStatus;
  createdById: string;
  assignedToId: string | null;
  assignedAt: string | null;
  evidencePhotoUrl: string | null;
  resolutionNotes: string | null;
  resolvedAt: string | null;
  createdAt: string;
}

export interface CreateReportInput {
  description: string;
  photoUrl: string;
  latitude?: number;
  longitude?: number;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}
```

`scripts/sync-types.mjs` — copia el contrato a los dos proyectos (funciona en Linux, macOS y Windows):

```js
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const src = "contracts/types.ts";
const targets = ["api/src/shared/types/index.ts", "mobile/src/core/types.ts"];

for (const target of targets) {
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(src, target);
  console.log("→", target);
}
```

`package.json` de la raíz:

```json
{
  "name": "hackathon",
  "private": true,
  "scripts": {
    "sync:types": "node scripts/sync-types.mjs",
    "dev:api": "npm --prefix api run dev",
    "dev:mobile": "npm --prefix mobile run start",
    "db:migrate": "npm --prefix api run db:migrate",
    "db:studio": "npm --prefix api run db:studio"
  }
}
```

> Cada vez que alguien cambie `contracts/types.ts`: `npm run sync:types` y avisar al equipo.

---

## 7. Paso 3 · Crear la API (Node + TypeScript)

### 7.1 Crear el proyecto e instalar dependencias

```bash
mkdir api && cd api
npm init -y

# Runtime
npm install fastify @fastify/cors @fastify/multipart zod \
  @prisma/client @supabase/supabase-js bcryptjs jsonwebtoken dotenv

# Desarrollo
npm install -D prisma typescript tsx @types/node @types/bcryptjs @types/jsonwebtoken
```

### 7.2 `api/package.json` (scripts)

```json
{
  "name": "api",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "start": "node dist/index.js",
    "db:migrate": "prisma migrate dev",
    "db:generate": "prisma generate",
    "db:push": "prisma db push",
    "db:studio": "prisma studio"
  }
}
```

### 7.3 `api/tsconfig.json`

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "CommonJS",
    "moduleResolution": "Node",
    "rootDir": "src",
    "outDir": "dist",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src"]
}
```

> Usamos CommonJS a propósito: evita problemas de interoperabilidad con `jsonwebtoken` y
> mantiene el arranque simple con `tsx`.

### 7.4 Variables de entorno

`api/.env.example` (sí se sube) — y `.env` con los valores reales (no se sube):

```dotenv
# Conexión en runtime (pooler de Supabase, puerto 6543)
DATABASE_URL="postgresql://postgres.<PROJECT_REF>:<PASSWORD>@aws-0-<REGION>.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"
# Conexión directa para migraciones de Prisma (puerto 5432)
DIRECT_URL="postgresql://postgres.<PROJECT_REF>:<PASSWORD>@aws-0-<REGION>.pooler.supabase.com:5432/postgres"

PORT=3000
JWT_SECRET="cambiar-por-un-secreto-largo"

# Supabase (solo para Storage)
SUPABASE_URL="https://<PROJECT_REF>.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="<service-role-key>"
SUPABASE_STORAGE_BUCKET="report-photos"
```

> **Dos URLs de conexión, y esto importa:** Prisma en runtime usa el **pooler en modo
> transacción** (6543) con `pgbouncer=true`; las **migraciones** necesitan la conexión
> **directa** (5432) porque el pooler no soporta las sentencias que usa `migrate`. Por eso
> `datasource` declara `url` y `directUrl` por separado.

### 7.5 Prisma + Supabase

```bash
cd api
npx prisma init --datasource-provider postgresql
```

Editar `api/prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")
  directUrl = env("DIRECT_URL")
}

enum Role {
  CITIZEN
  WORKER
  GOVERNMENT
}

enum ReportStatus {
  PENDING
  ASSIGNED
  RESOLVED
}

model User {
  id           String   @id @default(uuid()) @db.Uuid
  fullName     String   @map("full_name")
  email        String   @unique
  passwordHash String   @map("password_hash")
  role         Role     @default(CITIZEN)
  createdAt    DateTime @default(now()) @map("created_at")

  createdReports  Report[] @relation("ReportCreatedBy")
  assignedReports Report[] @relation("ReportAssignedTo")

  @@map("users")
}

model Report {
  id               String       @id @default(uuid()) @db.Uuid
  description      String
  photoUrl         String       @map("photo_url")
  latitude         Float?
  longitude        Float?
  status           ReportStatus @default(PENDING)

  createdById      String       @map("created_by_id") @db.Uuid
  assignedToId     String?      @map("assigned_to_id") @db.Uuid
  assignedAt       DateTime?    @map("assigned_at")

  evidencePhotoUrl String?      @map("evidence_photo_url")
  resolutionNotes  String?      @map("resolution_notes")
  resolvedAt       DateTime?    @map("resolved_at")

  createdAt        DateTime     @default(now()) @map("created_at")
  updatedAt        DateTime     @updatedAt @map("updated_at")

  createdBy  User  @relation("ReportCreatedBy", fields: [createdById], references: [id])
  assignedTo User? @relation("ReportAssignedTo", fields: [assignedToId], references: [id])

  @@index([status])
  @@index([createdById])
  @@index([assignedToId])
  @@map("reports")
}
```

Aplicar a la base de datos:

```bash
npx prisma migrate dev --name init
npx prisma generate
```

**Storage en Supabase:** en el dashboard, *Storage → New bucket* → `report-photos`
(marcar **público** para el hackatón, así la URL de la foto funciona directo).

### 7.6 Punto de entrada de la API

`api/src/prisma.ts`:

```ts
import { PrismaClient } from "@prisma/client";
export const prisma = new PrismaClient();
```

`api/src/app.ts` — construye la app y registra plugins y módulos (separado de `index.ts`
para poder levantar la app en tests sin abrir puerto):

```ts
import Fastify from "fastify";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";

import { registerErrorHandler } from "./shared/middleware/errorHandler";
import { authRoutes } from "./modules/auth/auth.routes";
import { reportRoutes } from "./modules/reports/reports.routes";
import { userRoutes } from "./modules/users/users.routes";

export async function buildApp() {
  const app = Fastify({ logger: true });

  registerErrorHandler(app);

  await app.register(cors, { origin: true });
  await app.register(multipart);

  app.get("/health", async () => ({ ok: true }));

  await app.register(authRoutes, { prefix: "/auth" });
  await app.register(reportRoutes, { prefix: "/reports" });
  await app.register(userRoutes, { prefix: "/users" });

  return app;
}
```

`api/src/index.ts` — solo arranca y escucha:

```ts
import { buildApp } from "./app";
import { env } from "./env";

async function main() {
  const app = await buildApp();

  await app.listen({
    port: env.PORT,
    host: "0.0.0.0", // imprescindible para que el teléfono alcance la API
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
```

> `env.ts` se importa en el arranque a propósito: valida las variables de entorno antes de
> levantar el servidor (si falta o está mal una, el proceso **no arranca** y dice cuál).

> `host: "0.0.0.0"` es obligatorio: con `localhost` el teléfono **no** ve la API.

### 7.7 Responsabilidades dentro de la API

| Carpeta | Responsabilidad | NO debe |
|---|---|---|
| `modules/*/*.routes.ts` | Definir endpoints y validar entrada | Contener reglas de negocio |
| `modules/*/*.service.ts` | Reglas del dominio (estado, asignación) | Saber de HTTP |
| `shared/middleware/` | Autenticación, roles, errores | Tocar la base de datos |
| `prisma.ts` | Única vía de acceso a datos | Exponerse fuera de los `*.service.ts` |

Reglas de estado (en `modules/reports/reports.service.ts`):

- `PENDING → ASSIGNED`: solo rol `GOVERNMENT`, exige `assignedToId` de tipo `WORKER`.
- `ASSIGNED → RESOLVED`: solo el trabajador asignado, **exige** `evidencePhotoUrl`.
- No se puede volver a `PENDING` una vez asignado (decisión del MVP).

---

## 8. Paso 4 · Crear la app Expo (móvil + web)

### 8.1 Crear el proyecto e instalar dependencias

```bash
cd ..            # volver a la raíz del repo
npx create-expo-app@latest mobile
cd mobile

# Librerías del SDK de Expo (usar SIEMPRE "expo install")
npx expo install expo-image-picker expo-location expo-image \
  @react-native-async-storage/async-storage

# Librerías JS puras
npm install @tanstack/react-query zod
```

> **Regla de oro:** para paquetes de Expo usa `npx expo install`, nunca `npm install`.
> Elige la versión compatible con tu SDK; un desajuste es la causa nº 1 de que Expo Go no arranque.

### 8.2 Variables de entorno

`mobile/.env.example`:

```dotenv
# IP LAN del portátil donde corre la API. En móvil físico "localhost" NO funciona.
EXPO_PUBLIC_API_URL=http://192.168.1.50:3000
```

`mobile/.env`:

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.1.50:3000
```

> Averigua tu IP con `ipconfig` (Windows) o `ifconfig | grep inet` / `ip addr` (Linux/macOS).

### 8.3 Cliente de API

`mobile/src/api/client.ts`:

```ts
import AsyncStorage from "@react-native-async-storage/async-storage";

const BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000";

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = await AsyncStorage.getItem("token");
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      ...(init.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  if (!res.ok) throw new Error((await res.text()) || `Error ${res.status}`);
  return res.json() as Promise<T>;
}
```

### 8.4 Rutas por rol (expo-router)

El proyecto creado con `create-expo-app` ya trae `expo-router` y TypeScript. Se reemplaza la
carpeta `app/` por los grupos `(citizen)`, `(worker)` y `(gov)`.

- **`app/index.tsx`**: lee la sesión y redirige al grupo del rol.
- En **web** se entra directamente a `/gov` (el panel de gobierno).
- En **móvil** el ciudadano va a `(citizen)` y el trabajador a `(worker)`.

Comprobación de plataforma cuando haga falta UI distinta:

```tsx
import { Platform } from "react-native";
const esWeb = Platform.OS === "web";
// o crear archivos "Componente.web.tsx" y "Componente.native.tsx"
```

### 8.5 Ejecutar en móvil (Expo Go) y en web

```bash
# API en una terminal
npm --prefix api run dev

# App en otra terminal
cd mobile
npx expo start          # pulsar "w" para web, escanear el QR para Expo Go
```

Variantes útiles:

```bash
npx expo start --web       # solo navegador
npx expo start --tunnel    # si la Wi-Fi del evento bloquea la red local
```

---

## 9. Cómo ejecutar todo (resumen)

| Acción | Comando (desde la raíz) |
|---|---|
| Sincronizar contratos | `npm run sync:types` |
| Arrancar la API | `npm run dev:api` |
| Arrancar la app | `npm run dev:mobile` |
| Aplicar migraciones | `npm run db:migrate` |
| Explorar la base de datos | `npm run db:studio` |
| Comprobar la API | `curl http://localhost:3000/health` |

---

## 10. Subida de fotos (decisión)

**Elegido: la foto pasa por la API.** La app envía la imagen como `multipart/form-data` al
endpoint correspondiente; la API la sube a Supabase Storage con la **service role key** y
devuelve la URL, que se guarda en `reports.photo_url` o `reports.evidence_photo_url`.

Razón: los secretos viven **solo** en la API y la app tiene un único punto de integración.

**Alternativa descartada (documentada):** subir directo desde la app a Supabase Storage con
la `anon key` y políticas de Storage. Es menos código en la API, pero acopla el front a
Supabase y exige configurar políticas que, si fallan, dan errores silenciosos.

> Si el tiempo aprieta, esta es la primera pieza que se puede sustituir por una **URL de
> imagen simulada** sin romper el flujo ni la demo.

---

## 11. Autenticación y roles (resumen)

- `POST /auth/register` y `POST /auth/login` → devuelven `{ token, user }`.
- El token es un **JWT** firmado con `JWT_SECRET`; contiene `id` y `role`.
- La app guarda el token en **AsyncStorage** (funciona en móvil y en web).
- Middleware `authenticate` lee el token; `requireRole` restringe por rol.
- Contraseñas con **bcryptjs** (JS puro, sin compilación nativa).

| Endpoint | Rol | Función |
|---|---|---|
| `POST /auth/register` | público | Crear cuenta |
| `POST /auth/login` | público | Iniciar sesión |
| `POST /reports` | CITIZEN | Crear reporte (foto + descripción + ubicación) |
| `GET /reports/mine` | CITIZEN | Ver mis reportes y su estado |
| `GET /reports` | GOVERNMENT | Listar todos (con filtros por estado) |
| `PATCH /reports/:id/assign` | GOVERNMENT | Asignar a un trabajador |
| `GET /reports/assigned` | WORKER | Ver reportes asignados |
| `POST /reports/:id/resolve` | WORKER | Subir evidencia y resolver |

---

## 12. Advertencias de Expo Go (leer antes de codificar)

1. **Solo librerías del SDK de Expo o JS puro** corren en Expo Go. Cualquier paquete con
   código nativo propio exige un *dev build* (Android Studio). Mantenerse en lo listado.
2. **Notificaciones push no son fiables en Expo Go.** Para la demo, usar **refresco por
   polling** del estado (p. ej. cada 15 s con React Query) en lugar de notificaciones.
3. **Mapas:** `react-native-maps` **no funciona en web**. Si se quiere mapa, son dos
   implementaciones (`react-native-maps` en `.native.tsx` y `leaflet` en `.web.tsx`).
   **Recomendación: sin mapa en el MVP.**
4. **`localhost` no existe para el teléfono.** En móvil físico hay que usar la IP LAN.
5. **Móvil y portátil en la misma Wi-Fi** o usar `--tunnel`.

---

## 13. Dependencias completas

### API

| Dependencia | Para qué | ¿Obligatoria? |
|---|---|---|
| `fastify` | Servidor HTTP y rutas | Sí |
| `@fastify/cors` | Permitir Expo web y teléfonos | Sí |
| `@fastify/multipart` | Recibir las fotos | Sí (con subida vía API) |
| `zod` | Validar entradas y DTOs | Sí |
| `@prisma/client` | Cliente de base de datos | Sí |
| `@supabase/supabase-js` | Subir fotos a Storage | Sí |
| `bcryptjs` | Hash de contraseñas | Sí |
| `jsonwebtoken` | Firmar/verificar sesión | Sí |
| `dotenv` | Variables de entorno | Sí |
| `prisma` (dev) | Migraciones y CLI | Sí |
| `typescript`, `tsx`, `@types/*` (dev) | Tipado y ejecución en dev | Sí |

### Mobile (Expo)

| Dependencia | Para qué | ¿Obligatoria? |
|---|---|---|
| `expo`, `react`, `react-native` | Base (las trae el template) | Sí |
| `expo-router` (+ `react-native-screens`, `react-native-safe-area-context`) | Navegación por archivos; da URLs en web | Sí |
| `react-native-web`, `react-dom`, `@expo/metro-runtime` | Target web | Sí |
| `expo-image-picker` | Tomar/elegir foto (móvil **y** web) | Sí |
| `expo-location` | Ubicación del bache | Sí (si hay geolocalización) |
| `expo-image` | Mostrar fotos con caché | Recomendada |
| `@react-native-async-storage/async-storage` | Guardar el token (móvil y web) | Sí |
| `@tanstack/react-query` | Listados, refresco y estados de carga | Recomendada |
| `zod` | Validar formularios con el contrato | Recomendada |
| `date-fns` | Formatear fechas | Opcional |
| `@expo/vector-icons` | Iconos (incluida) | — |

---

## 14. Riesgos y plan B

| # | Riesgo | Mitigación |
|---|---|---|
| 1 | El teléfono no alcanza la API | `host: "0.0.0.0"` + IP LAN en `EXPO_PUBLIC_API_URL`; si falla, `--tunnel` |
| 2 | Expo Go no arranca por versión incompatible | Usar `npx expo install`; probar el arranque **el primer día** |
| 3 | La subida de fotos falla en la demo | Probar cámara→Storage el Día 1; plan B: URL de imagen simulada |
| 4 | El panel de gobierno se ve pobre en `react-native-web` | Listas simples con `FlatList`; asumido desde el diseño |
| 5 | Problemas de conexión con el pooler de Supabase | Runtime en 6543 (`pgbouncer=true`), migraciones en 5432 (`directUrl`) |
| 6 | Se pierde la Wi-Fi del evento | Tener el build web como plan B (`npx expo export --platform web`) |

---

## 15. Checklist de arranque (antes de escribir negocio)

- [ ] `git init` y `.gitignore` creados (con `.env` incluido).
- [ ] `contracts/types.ts` escrito y `npm run sync:types` copia a ambos proyectos.
- [ ] `npm --prefix api run dev` levanta y `GET /health` responde.
- [ ] `prisma migrate dev` aplica el esquema en Supabase; `prisma studio` muestra las tablas.
- [ ] Bucket `report-photos` creado en Supabase Storage.
- [ ] `npx expo start` abre la app en Expo Go (móvil) **y** en web.
- [ ] La app hace una llamada real a la API (`/health`) y recibe respuesta.
- [ ] Una foto tomada con el móvil llega a Supabase Storage y devuelve URL.

> Si los ocho puntos están verdes, el esqueleto está listo y el equipo puede paralelizar:
> uno en la API, uno en las rutas de ciudadano/trabajador, uno en el panel de gobierno y
> uno en contrato + integración.
