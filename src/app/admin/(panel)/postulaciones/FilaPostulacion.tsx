"use client";

import { useRouter } from "next/navigation";
import type { Estado } from "@prisma/client";
import { cambiarEstado } from "./actions";
import { BotonEliminarRapido } from "./BotonEliminarRapido";

export const estadoEstilo: Record<Estado, string> = {
  REVISAR: "bg-warning/15 text-warning border-warning/30",
  APROBADO: "bg-success/15 text-success border-success/30",
  RECHAZADO: "bg-danger/15 text-danger border-danger/30",
};

export const ACCIONES: { value: Estado; label: string; classes: string }[] = [
  { value: "REVISAR", label: "Revisar", classes: "hover:border-warning hover:text-warning" },
  { value: "APROBADO", label: "Aprobar", classes: "hover:border-success hover:text-success" },
  { value: "RECHAZADO", label: "Rechazar", classes: "hover:border-danger hover:text-danger" },
];

export type FilaData = {
  id: string;
  email: string;
  minecraftUsuario: string;
  discordUsuario: string;
  edad: number;
  estado: Estado;
  creadoEn: Date;
  tieneNotas: boolean;
  /** Resultado de la revisión automática; no decide nada, solo avisa. */
  revision?: { nivel: "limpia" | "revisar" | "sospechosa"; puntos: number; motivos: string[] };
};

export function FilaPostulacion({ p, returnTo }: { p: FilaData; returnTo: string }) {
  const router = useRouter();

  return (
    <tr
      onClick={() => router.push(`/admin/postulaciones/${p.id}`)}
      className="cursor-pointer border-b border-panel-border/60 transition last:border-0 hover:bg-white/[0.03]"
    >
      <td className="px-5 py-3">
        <span className="font-medium text-text">{p.minecraftUsuario}</span>
        {p.revision && p.revision.nivel !== "limpia" && (
          <span
            title={p.revision.motivos.join(" · ")}
            className="ml-2 rounded-full px-2 py-0.5 align-middle text-[10.5px] font-semibold"
            style={{
              color: p.revision.nivel === "sospechosa" ? "#f87171" : "#fbbf24",
              background:
                p.revision.nivel === "sospechosa"
                  ? "rgba(248,113,113,0.14)"
                  : "rgba(251,191,36,0.14)",
            }}
          >
            {p.revision.nivel === "sospechosa" ? "sospechosa" : "revisar"}
          </span>
        )}
        {p.tieneNotas && (
          <span
            title="Tiene notas internas"
            className="ml-2 inline-block h-1.5 w-1.5 rounded-full bg-accent-2 align-middle"
          />
        )}
      </td>
      <td className="px-5 py-3 text-muted">{p.discordUsuario}</td>
      <td className="px-5 py-3 text-muted">{p.email}</td>
      <td className="px-5 py-3 text-muted">{p.edad}</td>
      <td className="px-5 py-3">
        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${estadoEstilo[p.estado]}`}>
          {p.estado}
        </span>
      </td>
      <td className="px-5 py-3 text-muted">
        {new Intl.DateTimeFormat("es-CL", { dateStyle: "short", timeStyle: "short" }).format(p.creadoEn)}
      </td>
      <td className="px-5 py-3" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-end gap-1.5">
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
      </td>
    </tr>
  );
}
