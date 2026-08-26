import { buildZip } from "./zip";
import { SECCIONES, TODAS_LAS_PREGUNTAS } from "./preguntas";
import type { Postulacion } from "@prisma/client";

function escapeXml(valor: string): string {
  return valor
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function columnaLetra(indiceCero: number): string {
  let n = indiceCero + 1;
  let letra = "";
  while (n > 0) {
    const resto = (n - 1) % 26;
    letra = String.fromCharCode(65 + resto) + letra;
    n = Math.floor((n - 1) / 26);
  }
  return letra;
}

type ColumnaDef = { encabezado: string; ancho: number; centrada?: boolean };

const COLUMNAS_FIJAS: ColumnaDef[] = [
  { encabezado: "Fecha", ancho: 19 },
  { encabezado: "Minecraft", ancho: 18 },
  { encabezado: "Discord", ancho: 18 },
  { encabezado: "Correo", ancho: 28 },
  { encabezado: "Edad", ancho: 8, centrada: true },
  { encabezado: "Estado", ancho: 14, centrada: true },
  { encabezado: "Notas internas", ancho: 30 },
];

function anchoParaPregunta(tipo: string): number {
  if (tipo === "textarea") return 50;
  if (tipo === "text") return 24;
  if (tipo === "select") return 14;
  return 10; // checkbox
}

function construirColumnas(): { columnas: ColumnaDef[]; grupos: { titulo: string; span: number }[] } {
  const columnas: ColumnaDef[] = [...COLUMNAS_FIJAS];
  const grupos = [{ titulo: "Postulante", span: COLUMNAS_FIJAS.length }];

  for (const seccion of SECCIONES) {
    grupos.push({ titulo: seccion.titulo, span: seccion.preguntas.length });
    for (const p of seccion.preguntas) {
      columnas.push({
        encabezado: p.label,
        ancho: anchoParaPregunta(p.tipo),
        centrada: p.tipo === "select" || p.tipo === "checkbox",
      });
    }
  }

  return { columnas, grupos };
}

function celdaTexto(ref: string, valor: string, styleId: number): string {
  return `<c r="${ref}" t="inlineStr" s="${styleId}"><is><t xml:space="preserve">${escapeXml(valor)}</t></is></c>`;
}

function celdaNumero(ref: string, valor: number, styleId: number): string {
  return `<c r="${ref}" s="${styleId}"><v>${valor}</v></c>`;
}

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <fonts count="3">
    <font><sz val="11"/><name val="Calibri"/></font>
    <font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
    <font><b/><sz val="10"/><color rgb="FF14332E"/><name val="Calibri"/></font>
  </fonts>
  <fills count="4">
    <fill><patternFill patternType="none"/></fill>
    <fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1F6F5C"/><bgColor indexed="64"/></patternFill></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FFD9EDE7"/><bgColor indexed="64"/></patternFill></fill>
  </fills>
  <borders count="2">
    <border><left/><right/><top/><bottom/><diagonal/></border>
    <border>
      <left style="thin"><color rgb="FFCBD5D1"/></left>
      <right style="thin"><color rgb="FFCBD5D1"/></right>
      <top style="thin"><color rgb="FFCBD5D1"/></top>
      <bottom style="thin"><color rgb="FFCBD5D1"/></bottom>
      <diagonal/>
    </border>
  </borders>
  <cellStyleXfs count="1">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>
  </cellStyleXfs>
  <cellXfs count="5">
    <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
    <xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center"/>
    </xf>
    <xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="center" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1">
      <alignment horizontal="left" vertical="top" wrapText="1"/>
    </xf>
    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyAlignment="1">
      <alignment horizontal="center" vertical="top" wrapText="1"/>
    </xf>
  </cellXfs>
</styleSheet>`;

const CONTENT_TYPES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
</Types>`;

const ROOT_RELS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`;

const WORKBOOK_RELS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

const WORKBOOK_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
    <sheet name="Postulaciones" sheetId="1" r:id="rId1"/>
  </sheets>
</workbook>`;

export function generarExcelPostulaciones(postulaciones: Postulacion[]): Buffer {
  const { columnas, grupos } = construirColumnas();
  const numColumnas = columnas.length;
  const ultimaColumna = columnaLetra(numColumnas - 1);
  const ultimaFila = postulaciones.length + 2;

  const cols = columnas
    .map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${c.ancho}" customWidth="1"/>`)
    .join("");

  const mergeCells: string[] = [];
  const groupRowCells: string[] = [];
  let colCursor = 0;
  for (const grupo of grupos) {
    const inicio = columnaLetra(colCursor);
    const fin = columnaLetra(colCursor + grupo.span - 1);
    if (grupo.span > 1) mergeCells.push(`<mergeCell ref="${inicio}1:${fin}1"/>`);
    groupRowCells.push(celdaTexto(`${inicio}1`, grupo.titulo, 1));
    for (let i = colCursor + 1; i < colCursor + grupo.span; i++) {
      groupRowCells.push(`<c r="${columnaLetra(i)}1" s="1"/>`);
    }
    colCursor += grupo.span;
  }

  const headerRowCells = columnas
    .map((c, i) => celdaTexto(`${columnaLetra(i)}2`, c.encabezado, 2))
    .join("");

  const dataRows = postulaciones
    .map((p, filaIdx) => {
      const fila = filaIdx + 3;
      const respuestas = (p.respuestas ?? {}) as Record<string, string | boolean>;
      const valoresFijos: (string | number)[] = [
        new Intl.DateTimeFormat("es-CL", { dateStyle: "short", timeStyle: "short" }).format(p.creadoEn),
        p.minecraftUsuario,
        p.discordUsuario,
        p.email,
        p.edad,
        p.estado,
        p.notasAdmin ?? "",
      ];
      const valoresPreguntas = TODAS_LAS_PREGUNTAS.map((preg) => {
        const valor = respuestas?.[preg.key];
        if (typeof valor === "boolean") return valor ? "Sí" : "No";
        return valor ?? "";
      });
      const valores = [...valoresFijos, ...valoresPreguntas];

      const celdas = valores
        .map((v, i) => {
          const ref = `${columnaLetra(i)}${fila}`;
          const centrada = columnas[i].centrada;
          if (typeof v === "number") return celdaNumero(ref, v, centrada ? 4 : 3);
          return celdaTexto(ref, String(v), centrada ? 4 : 3);
        })
        .join("");
      return `<row r="${fila}">${celdas}</row>`;
    })
    .join("");

  const sheetXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetViews>
    <sheetView workbookViewId="0">
      <pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/>
    </sheetView>
  </sheetViews>
  <cols>${cols}</cols>
  <sheetData>
    <row r="1" ht="20" customHeight="1">${groupRowCells.join("")}</row>
    <row r="2" ht="30" customHeight="1">${headerRowCells}</row>
    ${dataRows}
  </sheetData>
  <autoFilter ref="A2:${ultimaColumna}${ultimaFila}"/>
  ${mergeCells.length ? `<mergeCells count="${mergeCells.length}">${mergeCells.join("")}</mergeCells>` : ""}
</worksheet>`;

  return buildZip([
    { name: "[Content_Types].xml", content: CONTENT_TYPES_XML },
    { name: "_rels/.rels", content: ROOT_RELS_XML },
    { name: "xl/workbook.xml", content: WORKBOOK_XML },
    { name: "xl/_rels/workbook.xml.rels", content: WORKBOOK_RELS_XML },
    { name: "xl/styles.xml", content: STYLES_XML },
    { name: "xl/worksheets/sheet1.xml", content: sheetXml },
  ]);
}
