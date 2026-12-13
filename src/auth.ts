/**
 * src/auth.ts — Entrar al panel con Discord.
 *
 * Entra quien tenga uno de los roles de ADMIN_DISCORD_ROLE_IDS en el
 * servidor del staff: pensado para el encargado del staff y la
 * administración.
 *
 * POR QUÉ LA SESIÓN NO SE CAE
 * El permiso se revalida cada rato, pero un fallo de consulta NO expulsa:
 *   · Discord responde y ya no tiene el rol → fuera.
 *   · Discord no responde o limita peticiones → se conserva lo último
 *     comprobado durante un periodo de gracia.
 * Y el token de acceso se renueva solo antes de caducar; sin eso, la sesión
 * se moría a la semana.
 */

import NextAuth from "next-auth";
import Discord from "next-auth/providers/discord";

const REVALIDAR_CADA_MS = 15 * 60 * 1000;      // 15 minutos
const GRACIA_MS = 24 * 60 * 60 * 1000;         // 1 día
const MARGEN_CADUCIDAD_MS = 5 * 60 * 1000;     // 5 minutos
const SESION_DIAS = 30;

function listaDesdeEnv(nombre: string): Set<string> {
  return new Set(
    (process.env[nombre] ?? "").split(",").map((x) => x.trim()).filter(Boolean),
  );
}

type Lectura =
  | { tipo: "ok"; roles: string[] }
  | { tipo: "fuera" }
  | { tipo: "no_autorizado" }
  | { tipo: "no_disponible" };

async function leerRoles(accessToken: string): Promise<Lectura> {
  const guildId = process.env.ADMIN_DISCORD_GUILD_ID;
  if (!guildId) {
    console.error("[auth] Falta ADMIN_DISCORD_GUILD_ID");
    return { tipo: "no_disponible" };
  }
  try {
    const r = await fetch(
      `https://discord.com/api/v10/users/@me/guilds/${guildId}/member`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      },
    );
    if (r.ok) {
      const d = (await r.json()) as { roles?: string[] };
      return { tipo: "ok", roles: Array.isArray(d.roles) ? d.roles : [] };
    }
    if (r.status === 404) return { tipo: "fuera" };
    if (r.status === 401) return { tipo: "no_autorizado" };
    console.warn(`[auth] Discord respondió ${r.status}`);
    return { tipo: "no_disponible" };
  } catch (e) {
    console.warn("[auth] No se pudo consultar Discord:", e);
    return { tipo: "no_disponible" };
  }
}

async function renovarToken(refreshToken: string) {
  const id = process.env.AUTH_DISCORD_ID;
  const secreto = process.env.AUTH_DISCORD_SECRET;
  if (!id || !secreto) return null;
  try {
    const r = await fetch("https://discord.com/api/v10/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: id, client_secret: secreto,
        grant_type: "refresh_token", refresh_token: refreshToken,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) return null;
    const d = (await r.json()) as {
      access_token: string; refresh_token?: string; expires_in: number;
    };
    return {
      accessToken: d.access_token,
      refreshToken: d.refresh_token ?? refreshToken,
      expiraEn: Date.now() + d.expires_in * 1000,
    };
  } catch {
    return null;
  }
}

function tieneRolDeAdmin(roles: string[]): boolean {
  const permitidos = listaDesdeEnv("ADMIN_DISCORD_ROLE_IDS");
  return permitidos.size > 0 && roles.some((r) => permitidos.has(r));
}

function esAdminPorId(discordId: string | undefined): boolean {
  return Boolean(discordId) && listaDesdeEnv("ADMIN_DISCORD_IDS").has(discordId!);
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Discord({
      authorization: { params: { scope: "identify guilds.members.read" } },
      issuer: "https://discord.com",
    }),
  ],
  trustHost: true,
  pages: { signIn: "/admin/login", error: "/admin/login" },
  session: { strategy: "jwt", maxAge: SESION_DIAS * 24 * 60 * 60 },

  callbacks: {
    async signIn({ profile, account }) {
      if (!profile?.id) return false;
      if (esAdminPorId(profile.id as string)) return true;
      if (!account?.access_token) return false;
      const l = await leerRoles(account.access_token);
      // Si Discord no responde en el momento de entrar, no se deja pasar:
      // al entrar sí hace falta una comprobación buena.
      return l.tipo === "ok" && tieneRolDeAdmin(l.roles);
    },

    async jwt({ token, profile, account }) {
      const ahora = Date.now();
      if (profile?.id) token.discordId = profile.id as string;

      if (account) {
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
        token.expiraEn = account.expires_at
          ? account.expires_at * 1000
          : ahora + 7 * 24 * 60 * 60 * 1000;
        token.comprobadoEn = 0;
      }

      const caducaPronto =
        typeof token.expiraEn === "number" && token.expiraEn - ahora < MARGEN_CADUCIDAD_MS;
      if (caducaPronto && typeof token.refreshToken === "string") {
        const nuevo = await renovarToken(token.refreshToken);
        if (nuevo) {
          token.accessToken = nuevo.accessToken;
          token.refreshToken = nuevo.refreshToken;
          token.expiraEn = nuevo.expiraEn;
        }
      }

      const toca =
        !token.comprobadoEn || ahora - (token.comprobadoEn as number) > REVALIDAR_CADA_MS;

      if (toca) {
        if (esAdminPorId(token.discordId as string | undefined)) {
          token.esAdmin = true;
          token.comprobadoEn = ahora;
          token.ultimoOk = ahora;
        } else if (typeof token.accessToken === "string") {
          let l = await leerRoles(token.accessToken);
          if (l.tipo === "no_autorizado" && typeof token.refreshToken === "string") {
            const nuevo = await renovarToken(token.refreshToken);
            if (nuevo) {
              token.accessToken = nuevo.accessToken;
              token.refreshToken = nuevo.refreshToken;
              token.expiraEn = nuevo.expiraEn;
              l = await leerRoles(nuevo.accessToken);
            }
          }
          if (l.tipo === "ok") {
            token.esAdmin = tieneRolDeAdmin(l.roles);
            token.comprobadoEn = ahora;
            token.ultimoOk = ahora;
          } else if (l.tipo === "fuera" || l.tipo === "no_autorizado") {
            token.esAdmin = false;
            token.comprobadoEn = ahora;
          } else {
            // Fallo pasajero: se conserva el acceso mientras dure la gracia.
            const ultimoOk = (token.ultimoOk as number | undefined) ?? 0;
            if (ultimoOk && ahora - ultimoOk < GRACIA_MS) {
              token.comprobadoEn = ahora - (REVALIDAR_CADA_MS - 60_000);
            } else {
              token.esAdmin = false;
              token.comprobadoEn = ahora;
            }
          }
        }
      }
      return token;
    },

    async session({ session, token }) {
      const user = session.user as typeof session.user & { discordId?: string };
      if (token.discordId) user.discordId = token.discordId as string;
      (session as typeof session & { esAdmin?: boolean }).esAdmin = token.esAdmin === true;
      return session;
    },
  },
});
