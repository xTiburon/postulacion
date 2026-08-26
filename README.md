# Postulaciones Staff — PlanetMC

Sistema de postulaciones de Staff para PlanetMC: landing pública, formulario de postulación, base de datos PostgreSQL (Prisma) y panel de administración con login por Discord.

## Stack

- **Next.js** (App Router) + TypeScript + Tailwind CSS
- **PostgreSQL** vía **Prisma ORM** (pensado para [Neon](https://neon.tech), gratis)
- **NextAuth (Auth.js)** con Discord OAuth para el panel admin
- **Zod** para validación de datos

## Estructura relevante

- `src/lib/preguntas.ts` — única fuente de verdad de las preguntas del formulario (usada por el formulario, la validación y el panel admin).
- `src/app/page.tsx` — landing pública.
- `src/app/postular/` — formulario de postulación.
- `src/app/api/postulaciones/route.ts` — recibe y valida cada postulación (un mismo correo puede postular más de una vez).
- `src/app/admin/` — panel de administración (protegido, requiere Discord autorizado vía `ADMIN_DISCORD_IDS`).
- `prisma/schema.prisma` — modelo de datos.

## Desarrollo local

```bash
npm install
cp .env.example .env.local   # completa las variables, ver DEPLOY.md
npm run db:migrate
npm run dev
```

> ⚠️ **Importante:** `.env.local` debe apuntar a una base de datos de **desarrollo** (una branch de Neon separada de la de producción), nunca a la base de datos real con postulaciones. `npm run db:migrate` (`prisma migrate dev`) puede pedir resetear la base de datos si detecta cambios manuales — eso borraría todo. Contra la base de datos de producción, la única operación permitida es `npm run db:deploy` (`prisma migrate deploy`), que solo aplica migraciones nuevas y nunca resetea ni borra datos. Ver la sección "Seguridad de los datos" en [DEPLOY.md](./DEPLOY.md).

## Despliegue

Ver [DEPLOY.md](./DEPLOY.md) para la guía paso a paso de despliegue gratuito en Vercel + Neon sobre `postulacion.planetmc.net`.
