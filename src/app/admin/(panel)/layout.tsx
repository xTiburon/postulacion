import Link from "next/link";
import { auth, signOut } from "@/auth";
import { Logo } from "@/components/Logo";

const SECCIONES = [
  { href: "/admin/postulaciones", etiqueta: "Postulaciones", emoji: "📋" },
  { href: "/admin/aprobados",     etiqueta: "Aprobados",     emoji: "✅" },
  { href: "/admin/registro",      etiqueta: "Registro",      emoji: "🗂️" },
];

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  return (
    <div className="flex min-h-dvh flex-col">
      <header
        className="barra-fija sticky top-0 z-30 border-b"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-5 py-3">
          <Link href="/" className="flex min-h-[44px] min-w-0 items-center gap-2">
            <Logo className="h-6 w-6 shrink-0" />
            <span className="truncate text-[15px] font-semibold tracking-tight text-white">
              PlanetMC
            </span>
          </Link>

          {/* En el teléfono se navega desde abajo */}
          <nav className="ml-3 hidden items-center gap-0.5 text-[14px] sm:flex">
            {SECCIONES.map((s) => (
              <Link
                key={s.href}
                href={s.href}
                className="rounded-full px-3.5 py-2 text-muted transition hover:bg-white/[0.06] hover:text-white"
              >
                {s.etiqueta}
              </Link>
            ))}
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2">
            <span className="hidden text-[13px] text-muted sm:inline">{session?.user?.name}</span>
            <form
              action={async () => {
                "use server";
                await signOut({ redirectTo: "/" });
              }}
            >
              <button
                type="submit"
                title="Salir"
                aria-label="Salir"
                className="grid h-10 w-10 place-items-center rounded-full text-muted transition hover:bg-white/[0.06] hover:text-white"
              >
                <span aria-hidden className="text-[15px]">⏻</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pb-28 pt-6 sm:pb-10">{children}</main>

      <nav
        className="barra-fija fixed inset-x-0 bottom-0 z-30 border-t sm:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="mx-auto grid max-w-6xl grid-cols-3">
          {SECCIONES.map((s) => (
            <Link
              key={s.href}
              href={s.href}
              className="flex min-h-[58px] flex-col items-center justify-center gap-1 text-[10.5px] text-muted transition active:bg-white/[0.06]"
            >
              <span aria-hidden className="text-[17px] leading-none">{s.emoji}</span>
              {s.etiqueta}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
