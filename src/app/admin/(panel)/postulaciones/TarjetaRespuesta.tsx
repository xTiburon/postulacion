"use client";

import { useRouter } from "next/navigation";
import type { Estado } from "@prisma/client";
import { cambiarEstado } from "./actions";
import { estadoEstilo, ACCIONES } from "./FilaPostulacion";
import { BotonEliminarRapido } from "./BotonEliminarRapido";

export type TarjetaData = {
  id: string;
  email: string;
  minecraftUsuario: string;
  discordUsuario: string;
  edad: number;
  estado: Estado;
  creadoEn: Date;
  respuesta: string;
};

export function TarjetaRespuesta({ p, returnTo }: { p: TarjetaData; returnTo: string }) {
  const router = useRouter();

  return (
    <div className="glass-panel rounded-2xl border border-transparent px-5 py-4 transition hover:border-accent/30">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => router.push(`/admin/postulaciones/${p.id}`)}
          className="text-left"
        >
          <p className="flex items-center gap-2 font-medium text-text">
            {p.minecraftUsuario}
            <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${estadoEstilo[p.estado]}`}>
              {p.estado}
            </span>
          </p>
          <p className="mt-1 text-xs text-muted">
            {p.discordUsuario} · {p.email} · {p.edad} años ·{" "}
            {new Intl.DateTimeFormat("es-CL", { dateStyle: "short", timeStyle: "short" }).format(p.creadoEn)}
          </p>
        </button>

        <div className="flex flex-shrink-0 items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
          <form action={cambiarEstado} className="flex gap-1.5">
            <input type="hidden" name="id" value={p.id} />
            {ACCIONES.filter((a) => a.value !== p.estado).map((a) => (
              <button
                key={a.value}
                type="submit"
                name="estado"
                value={a.value}
                className={`rounded-full border border-panel-border px-2.5 py-1 text-[11px] font-medium text-muted transition ${a.classes}`}
              >
                {a.label}
              </button>
            ))}
          </form>
          <BotonEliminarRapido id={p.id} minecraftUsuario={p.minecraftUsuario} returnTo={returnTo} />
        </div>
      </div>

      <p className="mt-3 whitespace-pre-wrap rounded-xl bg-white/[0.03] px-4 py-3 text-sm text-text">
        {p.respuesta || <span className="italic text-muted">Sin respuesta</span>}
      </p>
    </div>
  );
}
