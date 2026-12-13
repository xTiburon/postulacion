"use client";

import { useState } from "react";
import { PREGUNTAS_CONOCIDAS, SECCIONES, TODAS_LAS_PREGUNTAS } from "@/lib/preguntas";

const selectClass =
  "rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm text-text outline-none transition focus:border-accent focus:bg-white/[0.05]";
const inputClass =
  "min-w-[220px] flex-1 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-sm text-text placeholder:text-muted/60 outline-none transition focus:border-accent focus:bg-white/[0.05]";

export function FiltroPregunta({
  preguntaInicial,
  valorInicial,
}: {
  preguntaInicial: string;
  valorInicial: string;
}) {
  const primeraPregunta = TODAS_LAS_PREGUNTAS[0]?.key ?? "";
  const [key, setKey] = useState(preguntaInicial || primeraPregunta);
  const pregunta = PREGUNTAS_CONOCIDAS.find((p) => p.key === key);

  return (
    <>
      <select
        name="pregunta"
        value={key}
        onChange={(e) => setKey(e.target.value)}
        className={selectClass}
      >
        {SECCIONES.map((seccion) => (
          <optgroup key={seccion.titulo} label={seccion.titulo}>
            {seccion.preguntas.map((p) => (
              <option key={p.key} value={p.key}>
                {p.label}
              </option>
            ))}
          </optgroup>
        ))}
      </select>

      {pregunta?.tipo === "select" ? (
        <select name="valor" defaultValue={valorInicial} className={selectClass}>
          <option value="">Cualquier respuesta</option>
          {pregunta.opciones?.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      ) : pregunta?.tipo === "checkbox" ? (
        <select name="valor" defaultValue={valorInicial} className={selectClass}>
          <option value="">Cualquiera</option>
          <option value="si">Sí</option>
          <option value="no">No</option>
        </select>
      ) : (
        <input
          type="text"
          name="valor"
          defaultValue={valorInicial}
          placeholder="Filtrar por texto en la respuesta (opcional)..."
          className={inputClass}
        />
      )}
    </>
  );
}
