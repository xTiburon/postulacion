"use client";

import { eliminarTodasPostulaciones } from "./actions";

export function BotonEliminarTodas({ total }: { total: number }) {
  if (total === 0) return null;

  return (
    <form
      action={eliminarTodasPostulaciones}
      onSubmit={(e) => {
        const primeraConfirmacion = window.confirm(
          `Vas a eliminar PERMANENTEMENTE las ${total} postulaciones existentes (aprobadas, rechazadas y por revisar). Esta acción no se puede deshacer.\n\n¿Quieres continuar?`
        );
        if (!primeraConfirmacion) {
          e.preventDefault();
          return;
        }
        const escrito = window.prompt(
          `Para confirmar, escribe ELIMINAR TODO (en mayúsculas) y presiona Aceptar.`
        );
        if (escrito !== "ELIMINAR TODO") {
          e.preventDefault();
        }
      }}
    >
      <button
        type="submit"
        className="rounded-full border border-danger/30 px-4 py-1.5 text-xs font-medium text-danger transition hover:bg-danger/10"
      >
        🗑 Eliminar todas
      </button>
    </form>
  );
}
