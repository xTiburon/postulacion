import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { construirWhere } from "@/lib/filtrosPostulaciones";
import { generarExcelPostulaciones } from "@/lib/xlsxPostulaciones";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const where = construirWhere({
    q: searchParams.get("q") ?? "",
    estado: searchParams.get("estado") ?? "",
    modo: searchParams.get("modo") ?? "",
    pregunta: searchParams.get("pregunta") ?? "",
    valor: searchParams.get("valor") ?? "",
  });

  const postulaciones = await prisma.postulacion.findMany({
    where,
    orderBy: { creadoEn: "desc" },
  });

  const buffer = generarExcelPostulaciones(postulaciones);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="postulaciones-${new Date().toISOString().slice(0, 10)}.xlsx"`,
    },
  });
}
