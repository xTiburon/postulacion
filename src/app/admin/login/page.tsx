import Link from "next/link";
import { signIn } from "@/auth";
import { Logo } from "@/components/Logo";

export const metadata = { title: "Entrar — Panel de postulaciones" };

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  const { error, callbackUrl } = await searchParams;
  // El middleware manda SinPermiso cuando la sesión es válida pero el rol ya
  // no: conviene distinguirlo de un fallo de login.
  const sinPermiso = error === "SinPermiso";

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-6">
      <Link href="/" className="mb-9 flex min-h-[44px] items-center gap-2">
        <Logo className="h-7 w-7" />
        <span className="text-[15px] font-semibold tracking-tight text-white">PlanetMC</span>
      </Link>

      <div className="glass-panel w-full max-w-sm rounded-3xl px-7 py-9 text-center">
        <h1 className="titulo text-[22px]">Panel de postulaciones</h1>
        <p className="mt-2.5 text-[14.5px] leading-relaxed text-muted">
          Para el encargado del staff y la administración.
        </p>

        {error && (
          <p className="mt-5 rounded-xl border border-danger/40 bg-danger/10 px-4 py-3 text-[13.5px] leading-relaxed text-danger">
            {sinPermiso
              ? "Tu cuenta ya no tiene el rol necesario en Discord."
              : "Tu cuenta de Discord no tiene permiso para entrar aquí."}
          </p>
        )}

        <form
          action={async () => {
            "use server";
            await signIn("discord", { redirectTo: callbackUrl ?? "/admin" });
          }}
        >
          <button
            type="submit"
            className="mt-7 flex min-h-[50px] w-full items-center justify-center rounded-full bg-white px-6 text-[15px] font-medium text-black transition hover:bg-white/90"
          >
            Continuar con Discord
          </button>
        </form>

        <p className="mt-5 text-[12.5px] leading-relaxed text-muted/80">
          Se comprueban tus roles en el Discord del staff. Si dejas el cargo,
          pierdes el acceso automáticamente.
        </p>
      </div>
    </div>
  );
}
