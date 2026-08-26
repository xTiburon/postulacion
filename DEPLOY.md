# Guía de despliegue — Postulaciones Staff PlanetMC

Sistema construido con **Next.js + PostgreSQL (Prisma) + NextAuth (Discord OAuth)**, pensado para desplegarse gratis en **Vercel** con base de datos gratuita en **Neon**, sobre tu dominio `postulacion.planetmc.net`.

Tiempo estimado: 20-30 minutos, sin escribir código adicional.

---

## 0. Requisitos previos

- Una cuenta de GitHub (gratis).
- Una cuenta de [Vercel](https://vercel.com) (gratis, puedes entrar con GitHub).
- Una cuenta de [Neon](https://neon.tech) (gratis, base de datos PostgreSQL).
- Acceso al panel DNS de `planetmc.net` (para apuntar el subdominio).
- Acceso al [Discord Developer Portal](https://discord.com/developers/applications).

---

## 1. Crear la base de datos (Neon)

1. Ve a [neon.tech](https://neon.tech) y crea un proyecto nuevo, por ejemplo `postulaciones-planetmc`. Esto crea tu branch principal (`main`) — **esta es la base de datos de producción**, la que va a tener las postulaciones reales.
2. En el dashboard del proyecto, ve a **Connection Details** (sobre el branch `main`).
3. Copia dos cadenas de conexión:
   - **Pooled connection** (para uso normal de la app) → esta será tu `DATABASE_URL` **de producción**.
   - **Direct connection** (sin pooling, para migraciones) → esta será tu `DIRECT_URL` **de producción**.
   Ambas se ven muy parecidas, la diferencia suele ser que la pooled incluye `-pooler` en el host.
4. Crea además un **branch separado para desarrollo local**: en el dashboard del proyecto, ve a **Branches → Create branch**, créalo a partir de `main` (puedes llamarlo `local-dev`) y copia también sus dos cadenas de conexión (pooled y direct).

Guarda los cuatro valores (dos de `main`, dos de `local-dev`): los de `main` van solo a Vercel (paso 6), los de `local-dev` van solo a tu `.env.local` (paso 4).

> **Por qué separar esto:** el comando que usarás en tu máquina para desarrollar (`prisma migrate dev`) puede pedir **resetear la base de datos** si detecta cambios de esquema manuales o desincronizados. Si tu `.env.local` apuntara a la misma base de datos que producción, ese reset borraría todas las postulaciones reales. Con un branch separado, ese riesgo desaparece: lo peor que puede pasar en `local-dev` es perder datos de prueba.

---

## 2. Crear la aplicación de Discord (para el login del panel admin)

1. Ve a [discord.com/developers/applications](https://discord.com/developers/applications) → **New Application**.
2. Ponle un nombre, ej: `PlanetMC Postulaciones`.
3. En el menú lateral, ve a **OAuth2**.
4. Copia el **Client ID** y el **Client Secret** (botón "Reset Secret" si no lo ves).
5. En la sección **Redirects**, agrega estas dos URLs:
   - `http://localhost:3000/api/auth/callback/discord` (para pruebas locales)
   - `https://postulacion.planetmc.net/api/auth/callback/discord` (para producción)
6. Guarda los cambios.

---

## 3. Dar acceso al panel admin (por rol de Discord)

El sistema le da acceso al panel a **cualquiera que tenga un rol específico** en tu servidor de Discord — así no hay que agregar administradores uno por uno, y si le quitas el rol a alguien, pierde el acceso automáticamente.

1. En Discord, ve a Ajustes → Avanzado → activa **Modo de desarrollador**.
2. Click derecho sobre el **ícono de tu servidor** → **Copiar ID del servidor** → esto es `ADMIN_DISCORD_GUILD_ID`.
3. Ve a Ajustes del servidor → Roles → click derecho sobre el rol de staff/admin → **Copiar ID** → esto es `ADMIN_DISCORD_ROLE_IDS` (puedes poner varios roles separados por coma).

¿Prefieres dar acceso a personas puntuales sin depender de un rol? Puedes además (u opcionalmente en vez de esto) usar `ADMIN_DISCORD_IDS` con IDs de usuario específicos (click derecho sobre el perfil de la persona → "Copiar ID de usuario").

---

## 4. Configurar el proyecto localmente

1. Copia `.env.example` a un nuevo archivo llamado `.env.local`.
2. Completa los valores (usa las cadenas del branch **`local-dev`**, no las de `main`):
   ```
   DATABASE_URL="<pooled connection del branch local-dev>"
   DIRECT_URL="<direct connection del branch local-dev>"
   AUTH_SECRET="<genera uno abajo>"
   AUTH_DISCORD_ID="<client id de discord>"
   AUTH_DISCORD_SECRET="<client secret de discord>"
   ADMIN_DISCORD_GUILD_ID="<id de tu servidor de discord>"
   ADMIN_DISCORD_ROLE_IDS="<id del rol de staff>"
   ```
3. Genera `AUTH_SECRET` con:
   ```bash
   npx auth secret
   ```
   (esto además puede escribirlo directo en tu `.env.local`)

4. Instala dependencias y crea las tablas en la base de datos:
   ```bash
   npm install
   npm run db:migrate
   ```
   Esto crea la migración inicial y las tablas en Neon.

5. Prueba localmente:
   ```bash
   npm run dev
   ```
   Abre `http://localhost:3000`, postula de prueba, y entra a `/admin` con tu cuenta de Discord para ver el panel.

---

## 5. Subir el proyecto a GitHub

```bash
git init
git add .
git commit -m "Sistema de postulaciones Staff PlanetMC"
```

Crea un repositorio nuevo en GitHub (puede ser privado) y sigue las instrucciones para conectarlo y hacer push.

> El archivo `.env.local` **no se sube** (ya está en `.gitignore`) — tus claves quedan seguras.

---

## 6. Desplegar en Vercel

1. Ve a [vercel.com/new](https://vercel.com/new) e importa el repositorio de GitHub.
2. En **Environment Variables**, agrega las variables de producción — **usa las cadenas del branch `main` de Neon (paso 1), no las de `local-dev`**:
   `DATABASE_URL`, `DIRECT_URL` (del branch `main`), `AUTH_SECRET`, `AUTH_DISCORD_ID`, `AUTH_DISCORD_SECRET`, `ADMIN_DISCORD_IDS`.
3. Click **Deploy**. En unos minutos tendrás una URL tipo `postulaciones-staff.vercel.app` funcionando.
4. Las tablas del branch `main` se crean corriendo `npm run db:deploy` una vez, apuntando temporalmente tu terminal a las cadenas de `main` (por ejemplo, exportándolas solo para ese comando). Es la única vez que tocas la base de producción desde la terminal, y `migrate deploy` nunca resetea ni borra datos.

---

## 7. Conectar tu dominio postulacion.planetmc.net

1. En el proyecto de Vercel, ve a **Settings → Domains** y agrega `postulacion.planetmc.net`.
2. Vercel te dará un registro DNS para agregar (normalmente un **CNAME** apuntando a `cname.vercel-dns.com`).
3. Entra al panel DNS donde administras `planetmc.net` y agrega ese registro para el subdominio `postulacion`.
4. Espera la propagación (minutos a un par de horas). Vercel emitirá un certificado HTTPS automáticamente.

---

## 8. Ajuste final

Una vez el dominio esté activo, confirma que en el Discord Developer Portal (paso 2) sigue registrada la redirect URL de producción:
`https://postulacion.planetmc.net/api/auth/callback/discord`.

Listo — `postulacion.planetmc.net` queda funcionando de forma gratuita (dentro de los límites gratuitos de Vercel y Neon, más que suficientes para este volumen de postulaciones).

---

## Mantenimiento

**Agregar/quitar administradores:** como el acceso es por rol de Discord, simplemente asigna o quita el rol de staff a la persona en Discord — no requiere tocar Vercel ni volver a desplegar. Si en cambio quieres dar acceso a alguien puntual sin ese rol, agrega su ID a `ADMIN_DISCORD_IDS` en Vercel y vuelve a desplegar.

**Agregar, quitar o modificar preguntas del formulario:** edita `src/lib/preguntas.ts` — es la única fuente de verdad, se usa automáticamente en el formulario, la validación y la vista de detalle del panel admin. No requiere migraciones porque las respuestas se guardan como JSON.

**Ver la base de datos directamente:** `npm run db:studio` abre una interfaz visual de Prisma sobre tu base de datos (recuerda: si tu `.env.local` apunta a `local-dev`, esto abre la de desarrollo, no la real).

**Revisar postulaciones:** todo se hace desde `/admin` una vez autenticado con una cuenta de Discord autorizada.

**Aplicar un cambio de esquema nuevo a producción** (por ejemplo, si en el futuro se agrega otro campo fijo a `Postulacion`): la migración se escribe y prueba primero contra `local-dev` con `npm run db:migrate`, se sube al repositorio, y luego se aplica a producción **únicamente** con `npm run db:deploy` (`prisma migrate deploy`) apuntando a las cadenas de `main`. Nunca corras `db:migrate` ni `prisma db push` contra `main`.

---

## Seguridad de los datos (por qué nunca se pierde información)

- **Subir cambios de código (features, diseño, textos) nunca toca la base de datos.** El comando que Vercel corre en cada despliegue es `prisma generate && next build` — solo prepara el cliente de Prisma y compila la app, no ejecuta ninguna migración ni consulta a la base de datos. Actualizar algo visual, agregar un botón o cambiar una pantalla (como lo hecho en esta conversación) jamás puede borrar o modificar las postulaciones guardadas: eso solo ocurriría si alguien ejecuta manualmente un comando de migración contra la base de producción, y como se explica más abajo, el único comando permitido para eso (`db:deploy`) nunca resetea ni borra datos.
- **Todas las postulaciones caben en una sola base de datos y no hay ningún límite que las descarte.** El panel muestra 20 por página solo para que la tabla sea legible — es paginación de la vista, no un tope de almacenamiento: si postulan 100 o 10.000 personas, todas quedan guardadas y accesibles (contador de "total" siempre exacto, y todas las páginas navegables). El "Respaldo completo (JSON)" y las exportaciones a CSV/Excel siempre incluyen el 100% de las postulaciones que coincidan con el filtro aplicado, nunca solo la página visible.
- **Las respuestas del formulario se guardan como JSON**, no como columnas fijas. Esto significa que agregar, quitar o modificar preguntas en `src/lib/preguntas.ts` **nunca borra ni corrompe** postulaciones existentes: cada postulación conserva exactamente lo que la persona respondió el día que postuló, sin importar cómo cambie el formulario después. Si quitas una pregunta, su respuesta antigua simplemente deja de mostrarse en el panel, pero sigue intacta en la base de datos.
- **Solo dos acciones borran postulaciones, y ambas son manuales y con confirmación explícita:** eliminar una postulación individual (desde su detalle o con el botón "Eliminar" rápido de la lista) y "Eliminar todas" (pensado para vaciar la lista entre ciclos de reclutamiento, exige escribir una frase de confirmación). Las dos quedan registradas en `/admin/registro` (quién y cuándo). Ningún cambio visual, de preguntas, de filtros o de despliegue del código borra datos — solo estas dos acciones explícitas del panel.
- **Respaldo completo bajo demanda:** desde el panel principal (`/admin`), el botón "Respaldo completo (JSON)" descarga absolutamente todo (todas las postulaciones con sus respuestas completas + el registro de auditoría) en un archivo. Es independiente del formulario actual — sirve como copia de seguridad sin importar qué tan viejo o distinto sea el formulario con el que se llenó cada una.
- **Los cambios estructurales a la base de datos** (por ejemplo, agregar un nuevo campo fijo como `email`) se aplican mediante migraciones de Prisma versionadas en el repositorio (`prisma/migrations/`) — son cambios explícitos, revisables y reversibles, nunca un borrado silencioso.
- **`local-dev` está separado de `main`** (ver paso 1) precisamente para que iterar en desarrollo (`prisma migrate dev`, que sí puede resetear una base de datos si detecta desincronización) nunca pueda tocar la base de datos real. Contra `main` solo se usa `prisma migrate deploy`, que únicamente aplica migraciones nuevas y nunca resetea ni borra filas existentes.
- **Neon** (tu proveedor de base de datos) mantiene además su propio historial de recuperación ante desastres (point-in-time recovery) por su cuenta, como red de seguridad adicional a nivel de infraestructura — revisa en tu plan de Neon cuántos días de retención incluye.
