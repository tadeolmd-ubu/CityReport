# Prisma con Supabase

Supabase aloja PostgreSQL y Storage. Prisma accede a PostgreSQL desde la API Node;
no se ejecuta en Expo ni sustituye a Supabase. Se mantiene la autenticación propia
con bcrypt y JWT descrita en `ARQUITECTURA.md`, no Supabase Auth.

## Configuración desde el panel web

1. En Supabase, abre **Connect** y copia las cadenas de conexión PostgreSQL.
2. Crea `api/.env` a partir de `api/.env.example`:
   - `DATABASE_URL`: pooler en modo **Transaction**, puerto 6543. Con Prisma 6 añade
     `pgbouncer=true&connection_limit=1` a los parámetros de conexión.
   - `DIRECT_URL`: conexión **Direct**, puerto 5432, si tu red soporta IPv6, o
     pooler en modo **Session**, puerto 5432, si necesitas IPv4. No uses el
     pooler Transaction para migraciones.
   - Conserva los requisitos SSL indicados por Supabase y codifica los caracteres
     especiales de la contraseña en la URL.
   - La URL HTTPS del proyecto y la service role key son para Storage, **no** son
     las credenciales PostgreSQL de Prisma.
3. Para una base nueva y vacía, ejecuta desde `api/`:

   ```sh
   npm run db:deploy
   npm run db:generate
   ```

No necesitas Docker ni instalar PostgreSQL localmente. `migrate deploy` no necesita
una shadow database. Usa una rama o proyecto de desarrollo para crear nuevas
migraciones con `migrate dev`, no la base de producción.

### Alternativa: crear las tablas desde el SQL Editor web

Si prefieres hacerlo desde Supabase y la base está vacía, abre **SQL Editor** y
ejecuta el contenido de estos archivos, en este orden:

1. `migrations/20261015000100_init/migration.sql`
2. `migrations/20261015000200_integrity/migration.sql`
3. `migrations/20261015000300_modelo_completo/migration.sql`

Después, para que Prisma no intente crear otra vez las tablas, registra las tres
migraciones como aplicadas desde `api/`, con las URLs configuradas:

```sh
npx prisma migrate resolve --applied 20261015000100_init
npx prisma migrate resolve --applied 20261015000200_integrity
npx prisma migrate resolve --applied 20261015000300_modelo_completo
npm run db:generate
```

Solo marca una migración como aplicada si su SQL se ejecutó completamente. Esta
alternativa y `db:deploy` son dos maneras de aplicar los mismos archivos: no
ejecutes ambos procedimientos sobre una base nueva.

**Si ya tienes tablas o datos**, no apliques la migración inicial sin comparar el
esquema real y preparar un baseline. No uses reset ni aceptes borrar tablas. Este
repositorio no contiene una comprobación del estado de tu proyecto de Supabase.

## Nombres e integridad

- El esquema contiene nueve tablas: `usuarios`, `reportes`, `areas`, `categorias`,
  `estados`, `fotos_reporte`, `historial_estados`, `sesiones` y `tokens_recuperacion`.
  Si las dos primeras migraciones ya están aplicadas, `npm run db:deploy` aplica
  únicamente la tercera; no es necesario borrar ni reiniciar la base.
- Prisma utiliza `User`, `Report` y enums en inglés, compatibles con el contrato.
  `@map` y `@@map` conservan tablas, columnas y valores de enum en español.
- Los modelos nuevos están nombrados en español. `estados` complementa el enum
  existente con nombres y descripciones; mantiene los tres estados del MVP.
- La descripción ahora es opcional. La tercera migración elimina el CHECK anterior
  que la exigía, sin tocar las validaciones de coordenadas ni de estados.
- Área y categoría son opcionales por compatibilidad. Deben cargarse y conectarse
  a los formularios antes de exigir clasificación en reportes nuevos.
- Las migraciones añaden validación de coordenadas, consistencia de estados y
  fechas, y unicidad de correo ignorando mayúsculas y espacios exteriores. Para
  el login, normaliza también el correo y utiliza una búsqueda compatible: la
  autenticación todavía no está implementada.
- Los índices de expresión y los CHECK se mantienen en SQL. `prisma db push`
  **no sustituye** a estas migraciones.
- RLS queda habilitado sin políticas públicas: `anon` y `authenticated` no
  acceden a estas tablas. La API usa una conexión PostgreSQL de backend con
  permisos adecuados (el usuario `postgres` de Supabase). Nunca expongas esa URL
  ni la service role key mediante variables `EXPO_PUBLIC_*`.
- Los servicios comprueban roles en la base y hacen asignación/resolución
  atómicamente con aislamiento Serializable. Ante un conflicto Prisma `P2034`,
  el consumidor debe reintentar la operación completa o responder un conflicto.
  Las rutas todavía deben conectarse a estos servicios y pasar el ID de sesión.
- Los CHECK protegen la consistencia de cada registro, no autorizan usuarios ni
  impiden transiciones hechas manualmente desde el SQL Editor.

## Fotos

Crea el bucket `report-photos` en **Storage**. Para el MVP de la arquitectura es
público; ten en cuenta que cualquiera con la URL podrá ver la imagen. La API
sube archivos con la service role key y guarda su URL en el reporte. La migración
PostgreSQL no crea el bucket ni modifica sus políticas.

La tercera migración copia las fotos anteriores a `fotos_reporte` y añade una
instantánea del estado actual a `historial_estados`, sin inventar autores ni
transiciones anteriores. Los servicios guardan nuevas fotos e historial en las
mismas transacciones de creación, asignación y resolución. Se conservan los campos
de foto originales para no romper el contrato actual. Tipo y tamaño del archivo
quedan opcionales hasta disponer de esos metadatos en la subida real.

## Sesiones y recuperación

Las tablas están preparadas, pero no implementan el login ni el envío de correos.
La arquitectura conserva JWT hasta integrar explícitamente sesiones revocables.
`resumen_token` contiene el SHA-256 hexadecimal de un token criptográficamente
aleatorio; nunca debe contener el token original. Los tokens de recuperación
deben consumirse atómicamente, antes del vencimiento y una sola vez.

Las áreas, categorías y el catálogo de estados se administran desde el backend,
no mediante acceso público de Supabase. La migración solo precarga los estados;
el equipo debe cargar las áreas y categorías apropiadas para el municipio.

## Comprobaciones locales sin base de datos

```sh
npx prisma validate
npm run build
npm test
```

`validate` necesita `DATABASE_URL` y `DIRECT_URL` definidas pero no se conecta.
Las pruebas usan un doble de Prisma; no verifican la ejecución del SQL en Supabase.
Las dependencias actuales de Supabase requieren Node.js 22 o superior.
