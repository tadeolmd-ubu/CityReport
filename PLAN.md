# CityReport · Plan de trabajo por funcionalidades

> Organización del trabajo en tres frentes: **Base de datos**, **API** y **Front**.
> Decisiones tomadas:
>
> - **BD desde cero**: creamos un proyecto **Supabase nuevo** nosotros mismos y aplicamos el esquema con Prisma (migración `init` propia).
> - **Fotos = URL simulada (plan B)**: por ahora `photoUrl` es un string que el front genera (p. ej. `https://picsum.photos/seed/<id>/800/600`). Sin multipart, sin Storage. El upgrade a Supabase Storage queda documentado al final.
>
> Leyenda: ✔ hecho · ◐ a medias · ☐ pendiente

---

## Estado actual (resumen)

| Frente | Estado | Nota |
|---|---|---|
| **BD** | ☐ Desde cero | `.env` solo tiene placeholders; no existe `prisma/migrations/` |
| **API** | ◐ Esqueleto | Estructura **modular** creada (`modules/` por dominio + `shared/`), módulos registrados en `app.ts`, pero **cero endpoints implementados** (todo `TODO`) |
| **Front** | ◐ Pantallas escritas | Login, ciudadano, gov y worker tienen lógica, pero llaman endpoints que **no existen** y usan multipart (hay que adaptar a fotos simuladas) |
| **Git** | ☐ | Solo 2 commits; `api/`, `mobile/`, `contracts/`, `scripts/` están sin commitear |

---

## Funcionalidad 0 · Base de datos desde cero (Supabase nuevo)

**Objetivo:** una PostgreSQL funcionando en Supabase con el esquema aplicado por una migración nuestra.

### BD
- [ ] Crear cuenta/proyecto en Supabase (Dashboard → New project)
- [ ] Copiar del Dashboard: `Project URL`, `anon key`, `service_role key` y la **URI de conexión** (Settings → Database)
- [ ] Rellenar `api/.env` real:
  - `DATABASE_URL` → URI del pooler (**puerto 6543**, `pgbouncer=true`)
  - `DIRECT_URL` → URI directa (**puerto 5432**) — las migraciones Prisma no funcionan por el pooler
  - `JWT_SECRET` → generar secreto largo (`openssl rand -hex 32`)
  - Dejar `SUPABASE_*` como están por ahora (no se usan con fotos simuladas)
- [ ] Revisar `api/prisma/schema.prisma` (ya está escrito: enums `Role`/`ReportStatus`, modelos `User` y `Report`) — **decidir si simplificamos**: con fotos simuladas podríamos omitir `evidencePhotoUrl` como multipart y mantenerlo como string
- [ ] `npm --prefix api run db:migrate` → `prisma migrate dev --name init` (genera `prisma/migrations/` nuestra)
- [ ] Verificar con `npm run db:studio` que las tablas `users` y `reports` existen
- [ ] Semilla mínima (`prisma/seed.ts` o SQL manual): 1 usuario por rol para probar rápido
  - `ciudadano@demo.com` (CITIZEN), `trabajador@demo.com` (WORKER), `gobierno@demo.com` (GOVERNMENT) — contraseña `demo1234`

### API
- [ ] `api/src/prisma.ts` ya existe ✔ — comprobar que arranca contra la BD nueva

### Front
- ☐ Nada específico aquí (los tipos ya vienen de `contracts/types.ts`)

**✔ Hecho cuando:** `db:studio` muestra las tablas y hay 3 usuarios de prueba.

---

## Funcionalidad 1 · Autenticación y roles

**Objetivo:** registrar e iniciar sesión; el token JWT decide qué ve cada rol.

### BD ✔ (con F0)
- Tabla `users` (ya definida en el schema): `id`, `full_name`, `email` único, `password_hash`, `role`, `created_at`

### API
- [ ] `api/src/modules/auth/auth.routes.ts`:
  - `POST /auth/register` → validar con **zod**, hashear con **bcryptjs**, devolver `{ token, user }`
  - `POST /auth/login` → verificar hash, firmar JWT (`id` + `role`) con `JWT_SECRET`
- [ ] `api/src/shared/middleware/authenticate.ts`: verificar `Authorization: Bearer` y asignar `request.user` (hoy tiene el TODO)
- [ ] `api/src/shared/middleware/requireRole.ts`: ya existe ✔ — comprobar contra los casos reales
- [ ] Registrar los módulos con prefijo (`/auth`, `/reports`, `/users`) en `api/src/app.ts` ✔ — ya están registrados
- [ ] `api/src/shared/middleware/errorHandler.ts` ya existe ✔ — asegurar que los errores de negocio devuelven 400/401/403 útiles

### Front ✔ ( casi )
- `login.tsx`, `session/auth.ts` (AsyncStorage + `homeRouteForRole`) y `api/client.ts` (inyecta token) ya están escritos
- [ ] `api/client.ts`: comprobar que maneja errores de la API real (hoy lanza `Error` con el texto crudo)
- [ ] `index.tsx` (redirect por sesión) — verificar con la API real

**✔ Hecho cuando:** desde la app se registra, se entra como cada rol y las rutas protegidas rechazan sin token (401).

---

## Funcionalidad 2 · Crear reporte (Ciudadano)

**Objetivo:** el ciudadano saca una foto, escribe la descripción, se guarda su GPS y el reporte queda `PENDING`.

### BD ✔ (con F0)
- Tabla `reports`: `description`, `photo_url`, `latitude`, `longitude`, `status` (default `PENDING`), `created_by_id` → `users`, índices en `status`, `created_by_id`

### API
- [ ] `POST /reports` (rol CITIZEN) — **cambio por fotos simuladas**: recibe **JSON** (no multipart):
  ```json
  { "description": "...", "photoUrl": "https://picsum.photos/seed/x/800/600", "latitude": 19.4, "longitude": -99.1 }
  ```
  Validar con zod (`contracts/types.ts` → `CreateReportInput`)
- [ ] `api/src/modules/reports/reports.service.ts`: función de creación (asignar `createdById` del token, `status: PENDING`)

### Front ◐ (escrito, hay que adaptar)
- `citizen/new.tsx` ya usa cámara (`expo-image-picker`) y GPS (`expo-location`) ✔
- [ ] **Adaptar el envío**: hoy arma `FormData` con la foto real → cambiar a JSON con `photoUrl` simulada (p. ej. `https://picsum.photos/seed/${Date.now()}/800/600`; se puede mostrar la foto local con `expo-image` igualmente)
- [ ] `citizen/index.tsx` (mis reportes) — pulir contra la API real

**✔ Hecho cuando:** un reporte creado en el móvil aparece en `db:studio` con foto simulada, GPS y `PENDING`.

---

## Funcionalidad 3 · Panel de gobierno: listado y filtros

**Objetivo:** el gobierno ve todos los reportes y filtra por estado.

### BD
- [ ] Nada nuevo ✔ (el índice en `status` ya existe en el schema)

### API
- [ ] `GET /reports` (rol GOVERNMENT) con query `?status=PENDING|ASSIGNED|RESOLVED` opcional
- [ ] Devolver reportes con `createdBy`/`assignedTo` resumidos (nombre, no email ni hash)

### Front ◐ (escrito)
- `gov/index.tsx` tiene lista con filtros — verificar contra la respuesta real de la API
- [ ] Añadir refresco (pull-to-refresh o React Query `refetchInterval` ~15 s; no hay push en Expo Go)

**✔ Hecho cuando:** crear un reporte como ciudadano lo hace aparecer en el panel del gobierno al refrescar.

---

## Funcionalidad 4 · Asignación de reporte (Gobierno → Trabajador)

**Objetivo:** `PENDING → ASSIGNED`, solo gobierno, asignado a un WORKER.

### BD ✔ (con F0)
- Columnas `assigned_to_id`, `assigned_at` en `reports`

### API
- [ ] `PATCH /reports/:id/assign` (rol GOVERNMENT) con body `{ "assignedToId": "<uuid>" }`
- [ ] `api/src/modules/reports/reports.service.ts`: `validateAssign(...)` — reglas:
  - transición válida (`canTransition` ya existe ✔)
  - el asignado **existe y es WORKER**
  - el reporte no está ya asignado ni resuelto
- [ ] `GET /users?role=WORKER` (`api/src/modules/users/users.routes.ts`, hoy vacío) para que el front liste trabajadores

### Front ◐ (escrito, algo crudo)
- `gov/[id].tsx` funciona pero pide "ID del trabajador" a mano
- [ ] Mejora rápida: cargar la lista de trabajadores vía `GET /users?role=WORKER` y elegir con un selector en vez de escribir el UUID

**✔ Hecho cuando:** asignar cambia el estado a `ASSIGNED` y el reporte aparece en la lista del trabajador.

---

## Funcionalidad 5 · Resolución con evidencia (Trabajador)

**Objetivo:** `ASSIGNED → RESOLVED`, solo el trabajador asignado, con nota y evidencia.

### BD ✔ (con F0)
- Columnas `evidence_photo_url`, `resolution_notes`, `resolved_at`

### API
- [ ] `GET /reports/assigned` (rol WORKER) → reportes con `assignedToId = token.id`
- [ ] `POST /reports/:id/resolve` (rol WORKER) → JSON `{ "evidencePhotoUrl": "...", "resolutionNotes": "..." }`
- [ ] `api/src/modules/reports/reports.service.ts`: `resolve(...)` — reglas:
  - solo el trabajador **asignado** a ese reporte (no cualquier WORKER)
  - transición `ASSIGNED → RESOLVED`; exige `evidencePhotoUrl`

### Front ◐ (escrito, adaptar igual que F2)
- `worker/index.tsx` y `worker/[id].tsx` (sube evidencia + notas) ya existen
- [ ] Cambiar el envío a JSON con URL simulada (mismo patrón que F2)

**✔ Hecho cuando:** el ciudadano ve su reporte en `RESOLVED` con la evidencia visible.

---

## Funcionalidad 6 · Cierre y demo (transversal)

- [ ] `npm run sync:types` tras tocar `contracts/types.ts` (verificar que copia a `api/src/shared/types/` y `mobile/src/core/`)
- [ ] `GET /health` ✔ ya responde — probar desde el móvil con la IP LAN (`host: "0.0.0.0"` ya está ✔)
- [ ] `mobile/.env` con `EXPO_PUBLIC_API_URL=http://<IP-LAN>:3000` (crear `.env`/`.env.example` si no existen)
- [ ] Recorrer el flujo end-to-end completo: **login ciudadano → crear → login gobierno → asignar → login trabajador → resolver → login ciudadano → ver RESOLVED**
- [ ] Commitear todo lo pendiente (`api/`, `mobile/`, `contracts/`, `scripts/`, `package.json`) y rellenar `README.md`
- [ ] Plan B por si la Wi-Fi del evento falla: `npx expo export --platform web`

---

## Orden sugerido y paralelización

```
Semana/hackatón:
  F0 (BD)  ──►  F1 (auth)  ──►  F2 (crear) ──► F3/F4 (gov) ──► F5 (worker) ──► F6 (demo)
                 ▲ puede avanzar en paralelo con F0 si nadie ha tocado la BD todavía
  Front: las pantallas ya están escritas; el trabajo real es adaptarlas a JSON (F2/F5)
         y probar contra la API (F3/F4) — se puede hacer en paralelo con mocks
```

- **Una sola persona puede hacer F0+F1** (bloquean a todos).
- **Paralelo:** mientras se implementa la API, otro puede adaptar el front a fotos simuladas (F2/F5) con la respuesta simulada.
- **Contrato primero:** si algo cambia en los DTOs, va a `contracts/types.ts` + `npm run sync:types`.

---

## Upgrade futuro (post-demo, opcional)

- **Fotos reales:** reactivar multipart (`@fastify/multipart` ya está registrado ✔), subir a Supabase Storage bucket `report-photos` con la `service_role key` y guardar la URL devuelta. Solo toca `POST /reports`, `POST /reports/:id/resolve` y el picker del front — el esquema **no cambia** (`photo_url` ya es un string).
