/**
 * src/auth.ts — Entrar al panel con Discord.
 *
 * Quién entra: cualquiera que tenga uno de los roles de ADMIN_DISCORD_ROLE_IDS
 * en el servidor del staff. Pensado para el ENCARGADO DEL STAFF (Staff
 * Manager) y la administración.
 *
 * El rol se consulta con el scope `guilds.members.read`, que permite leer los
 * roles DEL PROPIO usuario en un servidor. Es el mismo método que usa
 * staff.planetmc.net.
 *
 * El permiso NO se comprueba solo al entrar: se revalida cada
 * REVALIDAR_CADA_MS. Si a alguien le quitan el rol, pierde el acceso en ese
 * plazo como máximo, sin tener que cerrar sesión.
 */

import NextAuth from "next-auth";
import Discord from "next-auth/providers/discord";

const REVALIDAR_CADA_MS = 10 * 60 * 1000; // 10 minutos

function listaDesdeEnv(nombre: string): Set<string> {
  return new Set(
    (process.env[nombre] ?? "")
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean),
  );
}

/** ¿Tiene alguno de los roles que dan acceso al panel? */
async function tieneRolDeAdmin(accessToken: string): Promise<boolean> {
  const guildId = process.env.ADMIN_DISCORD_GUILD_ID;
  const rolesAdmin = listaDesdeEnv("ADMIN_DISCORD_ROLE_IDS");
  if (!guildId || rolesAdmin.size === 0) {
    console.error("[auth] Falta ADMIN_DISCORD_GUILD_ID o ADMIN_DISCORD_ROLE_IDS");
    return false;
  }
  try {
    const res = await fetch(
      `https://discord.com/api/v10/users/@me/guilds/${guildId}/member`,
      { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" },
    );
    if (!res.ok) {
      // 404 = no está en el servidor. 401 = el token ya no vale.
      if (res.status !== 404) console.error(`[auth] Discord respondió ${res.status}`);
      return false;
    }
    const member = (await res.json()) as { roles?: string[] };
    return (member.roles ?? []).some((rolId) => rolesAdmin.has(rolId));
  } catch (e) {
    console.error("[auth] No pude consultar los roles:", e);
    return false;
  }
}

/** Lista blanca por ID, por si hace falta entrar sin depender de un rol. */
function esAdminPorId(discordId: string | undefined): boolean {
  return Boolean(discordId) && listaDesdeEnv("ADMIN_DISCORD_IDS").has(discordId!);
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Discord({
      authorization: { params: { scope: "identify guilds.members.read" } },
      // Discord manda el parámetro `iss` en el callback (RFC 9207) y Auth.js
      // lo compara con el issuer del proveedor. Sin declararlo, compara con
      // su marcador interno y rechaza el login.
      issuer: "https://discord.com",
    }),
  ],
  trustHost: true,
  pages: { signIn: "/admin/login", error: "/admin/login" },
  session: { strategy: "jwt" },
  callbacks: {
    async signIn({ profile, account }) {
      if (!profile?.id) return false;
      if (esAdminPorId(profile.id as string)) return true;
      if (account?.access_token) return tieneRolDeAdmin(account.access_token);
      return false;
    },

    async jwt({ token, profile, account }) {
      if (profile?.id) token.discordId = profile.id as string;
      if (account?.access_token) token.accessToken = account.access_token;

      const ahora = Date.now();
      const esLoginNuevo = Boolean(account);
      const toca =
        esLoginNuevo ||
        !token.comprobadoEn ||
        ahora - (token.comprobadoEn as number) > REVALIDAR_CADA_MS;

      if (toca) {
        if (esAdminPorId(token.discordId as string | undefined)) {
          token.esAdmin = true;
        } else if (typeof token.accessToken === "string") {
          token.esAdmin = await tieneRolDeAdmin(token.accessToken);
        } else {
          token.esAdmin = false;
        }
        token.comprobadoEn = ahora;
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
