import { auth } from "@/auth";
import { NextResponse } from "next/server";

/**
 * Protege /admin. No basta con tener sesión: hace falta que el permiso siga
 * siendo válido (`esAdmin`), que se revalida contra Discord cada pocos
 * minutos. Así, a quien le quitan el rol deja de entrar aunque su sesión
 * siguiera abierta.
 */
export default auth((req) => {
  const { pathname } = req.nextUrl;
  if (!pathname.startsWith("/admin")) return;
  if (pathname === "/admin/login") return;

  const sesion = req.auth as (typeof req.auth & { esAdmin?: boolean }) | null;

  if (!sesion) {
    const url = new URL("/admin/login", req.nextUrl.origin);
    url.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(url);
  }
  if (sesion.esAdmin !== true) {
    const url = new URL("/admin/login", req.nextUrl.origin);
    url.searchParams.set("error", "SinPermiso");
    return NextResponse.redirect(url);
  }
});

export const config = { matcher: ["/admin/:path*"] };
