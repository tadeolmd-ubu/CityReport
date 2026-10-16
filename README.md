# CityReport

> Reporta los problemas de tu comunidad. El gobierno los ve, los asigna y los resuelve.

**CityReport** es una aplicación para reportar incidencias del espacio público
(baches, fugas de agua, alumbrado dañado, basura acumulada, etc.). Un ciudadano
fotografía el problema y lo reporta; el gobierno lo ve en un panel, lo asigna a un
trabajador; el trabajador sube la evidencia de la reparación; y el ciudadano ve su
reporte como **resuelto**.

---

## Comunidad

Nosotros lo enfocamos a nuestra comunidad: **Guasave**, pero puede ser adaptado a
cualquier comunidad con acceso a internet, un gobierno y personal capacitado para
resolver las problemáticas reportadas.

## Problema

Hay muchas problemáticas alrededor de las comunidades. Esto ayuda al gobierno a
estar al tanto de problemáticas que tal vez no conocía, para poder posteriormente
darles una solución.

## Usuario

- **Ciudadanos** de la comunidad.
- **Gobierno**.
- **Trabajadores**.

## Enfoque

Proponemos una **aplicación móvil** en la que los ciudadanos puedan hacer el reporte
de las problemáticas de la comunidad, el gobierno pueda estar al tanto de los
problemas reportados por los ciudadanos, y se les pueda dar solución.

---

## Cómo funciona

```
Ciudadano                                    Gobierno
   │  foto + descripción + ubicación            │
   ▼                                            ▼
POST /reports  ───────────────►  GET /reports  (panel, filtros por estado)
                                        │
                                        ▼  PATCH /reports/:id/assign
                                     Trabajador
                                        │  POST /reports/:id/resolve (evidencia)
                                        ▼
Ciudadano ve su reporte como RESUELTO
```

Estados de un reporte: **`PENDING → ASSIGNED → RESOLVED`**.

| Recurso | Ciudadano | Gobierno | Trabajador |
|---|---|---|---|
| Crear reporte (foto + descripción + GPS) | ✅ | — | — |
| Ver mis reportes y su estado | ✅ | — | — |
| Ver todos y filtrar por estado | — | ✅ | — |
| Asignar a un trabajador | — | ✅ | — |
| Ver reportes asignados | — | — | ✅ |
| Resolver con evidencia | — | — | ✅ |
| Gestionar usuarios, áreas y categorías | — | ✅ | — |

---

## Stack

| Capa | Tecnología |
|---|---|
| App (móvil **y** web) | Expo / React Native + expo-router + React Query + NativeWind |
| API | Node.js + TypeScript + Fastify + Zod |
| Base de datos | PostgreSQL (Supabase) con Prisma |
| Autenticación | JWT propio + bcryptjs + verificación por correo (Resend) |

### Estructura del repositorio

```
CityReport/
├─ contracts/types.ts     # Contrato compartido (tipos y enums): fuente de verdad
├─ api/                   # API Node + Fastify + Prisma
│  ├─ prisma/             # schema, migraciones y seed
│  └─ src/
│     ├─ modules/         # auth, reports, users, catalog, uploads, mail
│     └─ shared/          # middleware, widgets de jwt/errores y storage
└─ mobile/                # App Expo (móvil + web)
   └─ src/
      ├─ app/             # rutas por rol: citizen, worker, gov
      ├─ api/             # cliente HTTP y endpoints
      └─ session/         # sesión (token en AsyncStorage)
```

---

## Puesta en marcha

### Requisitos

- Node.js 20+
- npm 10+
- Un proyecto de **Supabase** (PostgreSQL + Storage)
- App **Expo Go** en el teléfono (opcional; también corre en web)

### 1. Instalar dependencias

```bash
npm --prefix api install
npm --prefix mobile install
```

### 2. Configurar variables de entorno

Copia los ejemplos y rellena los valores reales:

```bash
cp api/.env.example api/.env
cp mobile/.env.example mobile/.env
```

- **`api/.env`**: `DATABASE_URL` (pooler, puerto 6543) y `DIRECT_URL` (directa,
  puerto 5432) de Supabase, `JWT_SECRET` y, opcionalmente, credenciales de
  Supabase Storage y de Resend para el correo de verificación.
- **`mobile/.env`**: `EXPO_PUBLIC_API_URL` con la **IP LAN** del equipo donde corre
  la API (en un teléfono físico `localhost` no funciona).

### 3. Preparar la base de datos

```bash
npm --prefix api run db:migrate   # aplica las migraciones de Prisma
npm --prefix api run db:seed      # cuenta de gobierno y catálogo de áreas/categorías
```

### 4. Arrancar

```bash
npm run dev:api      # API en http://0.0.0.0:3000
npm run dev:mobile   # Expo (pulsa "w" para web, escanea el QR para Expo Go)
```

Comprobar que la API responde: `curl http://localhost:3000/health`.



---

## Roles

- **Ciudadano (`CITIZEN`)**: se registra con su correo, lo verifica y reporta.
- **Trabajador (`WORKER`)**: el gobierno crea su cuenta; ve y resuelve sus
  reportes asignados.
- **Gobierno (`GOVERNMENT`)**: panel de gestión — revisa, asigna, administra
  usuarios, áreas y categorías.
