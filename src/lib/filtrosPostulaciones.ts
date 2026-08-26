import type { Prisma, Estado } from "@prisma/client";
import { TODAS_LAS_PREGUNTAS } from "./preguntas";

export type ModoFiltro = "individual" | "pregunta";

export type FiltrosPostulaciones = {
  q?: string;
  estado?: string;
  modo?: string;
  pregunta?: string;
  valor?: string;
};

// Centraliza la construcción del filtro Prisma para que la vista de
// postulaciones y las exportaciones (CSV/Excel) siempre busquen exactamente
// lo mismo.
export function construirWhere(params: FiltrosPostulaciones): Prisma.PostulacionWhereInput {
  const q = params.q ?? "";
  const estado = params.estado ?? "";
  const modo: ModoFiltro = params.modo === "pregunta" ? "pregunta" : "individual";
  const preguntaKey = params.pregunta ?? "";
  const valorPregunta = (params.valor ?? "").trim();
  const pregunta = TODAS_LAS_PREGUNTAS.find((p) => p.key === preguntaKey);

  const filtroPregunta: Prisma.PostulacionWhereInput | undefined =
    modo === "pregunta" && pregunta && valorPregunta
      ? pregunta.tipo === "checkbox"
        ? { respuestas: { path: [pregunta.key], equals: valorPregunta === "si" } }
        : pregunta.tipo === "select"
        ? { respuestas: { path: [pregunta.key], equals: valorPregunta } }
        : { respuestas: { path: [pregunta.key], string_contains: valorPregunta, mode: "insensitive" } }
      : undefined;

  return {
    ...(estado ? { estado: estado as Estado } : {}),
    ...(modo === "individual" && q
      ? {
          OR: [
            { email: { contains: q, mode: "insensitive" } },
            { minecraftUsuario: { contains: q, mode: "insensitive" } },
            { discordUsuario: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(filtroPregunta ?? {}),
  };
}
