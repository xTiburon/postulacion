"use client";

import { eliminarPostulacion } from "./actions";

export function BotonEliminarRapido({
  id,
  minecraftUsuario,
  returnTo,
}: {
  id: string;
  minecraftUsuario: string;
  returnTo: string;
}) {
  return (
    <form
      action={eliminarPostulacion}
      onSubmit={(e) => {
        const confirmado = window.confirm(
          `¿Eliminar permanentemente la postulación de "${minecraftUsuario}"? Esta acción no se puede deshacer.`
        );
        if (!confirmado) e.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="returnTo" value={returnTo} />
      <button
        type="submit"
        className="rounded-full border border-panel-border px-2.5 py-1 text-[11px] font-medium text-muted transition hover:border-danger hover:text-danger"
      >
        Eliminar
      </button>
    </form>
  );
}
