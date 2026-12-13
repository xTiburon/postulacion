import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Estado } from "@prisma/client";
import { FilaPostulacion } from "./FilaPostulacion";
import { FiltroPregunta } from "./FiltroPregunta";
import { BotonEliminarTodas } from "./BotonEliminarTodas";
import { TarjetaRespuesta } from "./TarjetaRespuesta";
import { construirWhere } from "@/lib/filtrosPostulaciones";
import { PREGUNTAS_CONOCIDAS, TODAS_LAS_PREGUNTAS } from "@/lib/preguntas";
import { revisarPostulacion, type Revision } from "@/lib/revisionAutomatica";

export const metadata = { title: "Postulaciones — Admin PlanetMC" };
export const dynamic = "force-dynamic";

const ESTADOS: { value: Estado | ""; label: string }[] = [
  { value: "", label: "Todos" },
  { value: "REVISAR", label: "Por revisar" },
  { value: "APROBADO", label: "Aprobadas" },
  { value: "RECHAZADO", label: "Rechazadas" },
];

const CAMPOS_ORDEN = {
  fecha: "creadoEn",
  edad: "edad",
  minecraft: "minecraftUsuario",
} as const;

type CampoOrden = keyof typeof CAMPOS_ORDEN;

const POR_PAGINA = 20;

export default async function PostulacionesPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    estado?: string;
    sort?: string;
    dir?: string;
    pagina?: string;
    modo?: string;
    pregunta?: string;
    valor?: string;
    revision?: string;
  }>;
}) {
  const sp = await searchParams;
  const q = sp.q ?? "";
  const estado = sp.estado ?? "";
  const modo: "individual" | "pregunta" = sp.modo === "pregunta" ? "pregunta" : "individual";
  const preguntaKey = sp.pregunta || (modo === "pregunta" ? TODAS_LAS_PREGUNTAS[0]?.key ?? "" : "");
  const preguntaSeleccionada = PREGUNTAS_CONOCIDAS.find((p) => p.key === preguntaKey);
  const valorPregunta = sp.valor ?? "";
  const sort: CampoOrden = sp.sort && sp.sort in CAMPOS_ORDEN ? (sp.sort as CampoOrden) : "fecha";
  const dir: "asc" | "desc" = sp.dir === "asc" ? "asc" : "desc";
  const pagina = Math.max(1, Number(sp.pagina) || 1);
  // Filtro por revisión automática. Se calcula leyendo las respuestas, así
  // que no se puede filtrar en SQL: se traen más filas y se filtra aquí.
  const filtroRevision = sp.revision === "sospechosa" || sp.revision === "revisar" ? sp.revision : "";

  const where = construirWhere({ q, estado, modo, pregunta: preguntaKey, valor: valorPregunta });

  const totalGeneral = await prisma.postulacion.count();

  const total = await prisma.postulacion.count({ where });
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);

  const postulaciones = await prisma.postulacion.findMany({
    where,
    orderBy: { [CAMPOS_ORDEN[sort]]: dir },
    // Con el filtro de revisión hay que mirar todas para poder clasificarlas;
    // se pone un techo para no traer la base entera si crece mucho.
    skip: filtroRevision ? 0 : (paginaActual - 1) * POR_PAGINA,
    take: filtroRevision ? 500 : POR_PAGINA,
    select: {
      id: true,
      email: true,
      minecraftUsuario: true,
      discordUsuario: true,
      edad: true,
      estado: true,
      creadoEn: true,
      notasAdmin: true,
      respuestas: true,
    },
  });

  // La revisión de cada una, para la insignia y el filtro.
  const revisiones = new Map<string, Revision>();
  for (const p of postulaciones) {
    revisiones.set(
      p.id,
      revisarPostulacion({
        edad: p.edad,
        minecraftUsuario: p.minecraftUsuario,
        discordUsuario: p.discordUsuario,
        respuestas: (p.respuestas ?? {}) as Record<string, unknown>,
      }),
    );
  }

  const visibles = filtroRevision
    ? postulaciones.filter((p) => {
        const r = revisiones.get(p.id)!;
        return filtroRevision === "sospechosa"
          ? r.nivel === "sospechosa"
          : r.nivel !== "limpia";
      })
    : postulaciones;

  const marcadas = postulaciones.filter((p) => revisiones.get(p.id)!.nivel !== "limpia").length;

  function href(overrides: Record<string, string | number>) {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (estado) params.set("estado", estado);
    if (modo === "pregunta") params.set("modo", modo);
    if (preguntaKey) params.set("pregunta", preguntaKey);
    if (valorPregunta) params.set("valor", valorPregunta);
    if (filtroRevision) params.set("revision", filtroRevision);
    params.set("sort", sort);
    params.set("dir", dir);
    params.set("pagina", String(paginaActual));
    for (const [k, v] of Object.entries(overrides)) {
      if (v === "") params.delete(k);
      else params.set(k, String(v));
    }
    return `/admin/postulaciones?${params.toString()}`;
  }

  function encabezadoOrdenable(campo: CampoOrden, etiqueta: string) {
    const activo = sort === campo;
    const nuevaDir = activo && dir === "desc" ? "asc" : "desc";
    return (
      <Link
        href={href({ sort: campo, dir: nuevaDir, pagina: 1 })}
        className={`inline-flex items-center gap-1 hover:text-text ${activo ? "text-text" : ""}`}
      >
        {etiqueta}
        {activo && <span className="text-accent-2">{dir === "desc" ? "↓" : "↑"}</span>}
      </Link>
    );
  }

  const returnTo = href({});

  const paramsExport = new URLSearchParams();
  if (estado) paramsExport.set("estado", estado);
  if (modo === "pregunta") {
    paramsExport.set("modo", modo);
    if (preguntaKey) paramsExport.set("pregunta", preguntaKey);
    if (valorPregunta) paramsExport.set("valor", valorPregunta);
  } else if (q) {
    paramsExport.set("q", q);
  }
  const exportCsvHref = `/api/admin/postulaciones/export?${paramsExport.toString()}`;
  const exportExcelHref = `/api/admin/postulaciones/export-excel?${paramsExport.toString()}`;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Postulaciones</h1>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href={exportCsvHref}
            className="rounded-full border border-panel-border px-4 py-1.5 text-xs font-medium text-muted transition hover:border-accent hover:text-text"
          >
            ↓ Exportar CSV
          </a>
          <a
            href={exportExcelHref}
            className="rounded-full border border-panel-border px-4 py-1.5 text-xs font-medium text-muted transition hover:border-accent hover:text-text"
          >
            ↓ Exportar Excel
          </a>
          <BotonEliminarTodas total={totalGeneral} />
        </div>
      </div>

      <div className="mt-6 inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-1 text-sm">
        <Link
          href={href({ modo: "", pregunta: "", valor: "", pagina: 1 })}
          className={`rounded-lg px-4 py-1.5 font-medium transition ${
            modo === "individual" ? "bg-gradient-to-r from-accent to-accent-2 text-void" : "text-muted hover:text-text"
          }`}
        >
          Individual
        </Link>
        <Link
          href={href({ modo: "pregunta", q: "", pagina: 1 })}
          className={`rounded-lg px-4 py-1.5 font-medium transition ${
            modo === "pregunta" ? "bg-gradient-to-r from-accent to-accent-2 text-void" : "text-muted hover:text-text"
          }`}
        >
          Preguntas
        </Link>
      </div>

      <form className="mt-3 flex flex-wrap gap-3" method="get">
        <input type="hidden" name="sort" value={sort} />
        <input type="hidden" name="dir" value={dir} />
        {modo === "individual" ? (
          <>
            <input type="hidden" name="modo" value="individual" />
            <input
              type="text"
              name="q"
              defaultValue={q}
              placeholder="Buscar por correo, Minecraft o Discord..."
              className="min-w-[240px] flex-1 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm text-text placeholder:text-muted/60 outline-none transition focus:border-accent focus:bg-white/[0.05]"
            />
          </>
        ) : (
          <>
            <input type="hidden" name="modo" value="pregunta" />
            <FiltroPregunta preguntaInicial={preguntaKey} valorInicial={valorPregunta} />
          </>
        )}
        <select
          name="estado"
          defaultValue={estado}
          className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm text-text outline-none transition focus:border-accent focus:bg-white/[0.05]"
        >
          {ESTADOS.map((e) => (
            <option key={e.value} value={e.value}>
              {e.label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-lg bg-gradient-to-r from-accent to-accent-2 px-5 py-2 text-sm font-bold text-void transition hover:brightness-110"
        >
          Filtrar
        </button>
      </form>

      {/* Revisión automática: solo señala, nunca descarta. */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-xs text-muted">Revisión automática:</span>
        {[
          { clave: "", texto: "Todas" },
          { clave: "revisar", texto: `Con avisos${marcadas ? ` (${marcadas})` : ""}` },
          { clave: "sospechosa", texto: "Solo sospechosas" },
        ].map((f) => (
          <Link
            key={f.clave || "todas"}
            href={href({ revision: f.clave, pagina: 1 })}
            className={`flex min-h-[34px] items-center rounded-full px-3.5 text-xs transition ${
              filtroRevision === f.clave
                ? "bg-white font-medium text-black"
                : "border border-panel-border text-muted hover:text-text"
            }`}
          >
            {f.texto}
          </Link>
        ))}
        <span className="text-[11px] text-muted/70">
          Son avisos, no decisiones: revísalas igual antes de descartar.
        </span>
      </div>

      <p className="mt-4 text-xs text-muted">
        {total} {total === 1 ? "postulación" : "postulaciones"} en total
        {modo === "pregunta" && preguntaSeleccionada ? ` — respuestas a "${preguntaSeleccionada.label}"` : ""}
      </p>

      {modo === "pregunta" ? (
        <div className="mt-3 space-y-3">
          {visibles.map((p) => {
            const respuestas = (p.respuestas ?? {}) as Record<string, string | boolean>;
            const valorRespuesta = preguntaSeleccionada ? respuestas?.[preguntaSeleccionada.key] : undefined;
            const respuesta =
              typeof valorRespuesta === "boolean" ? (valorRespuesta ? "Sí" : "No") : (valorRespuesta as string) ?? "";
            return <TarjetaRespuesta key={p.id} p={{ ...p, respuesta }} returnTo={returnTo} />;
          })}
          {postulaciones.length === 0 && (
            <div className="glass-panel rounded-2xl px-5 py-10 text-center text-muted">
              No hay postulaciones que coincidan con la búsqueda.
            </div>
          )}
        </div>
      ) : (
        <div className="glass-panel mt-3 overflow-x-auto rounded-2xl">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-panel-border text-xs uppercase tracking-wide text-muted">
                <th className="px-5 py-3 font-medium">{encabezadoOrdenable("minecraft", "Minecraft")}</th>
                <th className="px-5 py-3 font-medium">Discord</th>
                <th className="px-5 py-3 font-medium">Correo</th>
                <th className="px-5 py-3 font-medium">{encabezadoOrdenable("edad", "Edad")}</th>
                <th className="px-5 py-3 font-medium">Estado</th>
                <th className="px-5 py-3 font-medium">{encabezadoOrdenable("fecha", "Fecha")}</th>
                <th className="px-5 py-3 font-medium text-right">Acciones rápidas</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((p) => (
                <FilaPostulacion
                  key={p.id}
                  p={{
                    ...p,
                    tieneNotas: !!p.notasAdmin?.trim(),
                    revision: {
                      nivel: revisiones.get(p.id)!.nivel,
                      puntos: revisiones.get(p.id)!.puntos,
                      motivos: revisiones.get(p.id)!.avisos.map((a) => a.texto),
                    },
                  }}
                  returnTo={returnTo}
                />
              ))}
              {postulaciones.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-muted">
                    No hay postulaciones que coincidan con la búsqueda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {totalPaginas > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3 text-sm text-muted">
          <Link
            href={href({ pagina: Math.max(1, paginaActual - 1) })}
            aria-disabled={paginaActual === 1}
            className={`rounded-full border border-panel-border px-3.5 py-1.5 transition hover:border-accent hover:text-text ${
              paginaActual === 1 ? "pointer-events-none opacity-40" : ""
            }`}
          >
            ← Anterior
          </Link>
          <span>
            Página {paginaActual} de {totalPaginas}
          </span>
          <Link
            href={href({ pagina: Math.min(totalPaginas, paginaActual + 1) })}
            aria-disabled={paginaActual === totalPaginas}
            className={`rounded-full border border-panel-border px-3.5 py-1.5 transition hover:border-accent hover:text-text ${
              paginaActual === totalPaginas ? "pointer-events-none opacity-40" : ""
            }`}
          >
            Siguiente →
          </Link>
        </div>
      )}
    </div>
  );
}
