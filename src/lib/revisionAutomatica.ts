/**
 * src/lib/revisionAutomatica.ts — Marca postulaciones para revisar a mano.
 *
 * QUÉ ES Y QUÉ NO ES
 * Esto NO decide nada: solo levanta la mano. Cada aviso dice por qué, para
 * que quien revisa lo compruebe en dos segundos y lo acepte o lo descarte.
 *
 * Sobre "detectar IA": no existe forma fiable de saber si un texto lo
 * escribió una persona o un modelo. Los detectores fallan con quien escribe
 * bien y se saltan con pedir "escribe informal". Así que aquí no se afirma
 * que algo sea de IA: se señalan RASGOS que son raros en alguien de 15 años
 * escribiendo rápido (longitud calcada en todas las respuestas, conectores
 * de redacción formal, guiones largos). Un postulante que escribe muy bien
 * puede dispararlos: por eso es un aviso, no un veredicto.
 *
 * Lo de broma sí es bastante fiable: teclas aporreadas, respuestas de dos
 * letras o la misma frase copiada en todas las preguntas.
 */

export type Gravedad = "alta" | "media" | "baja";

export interface Aviso {
  codigo: string;
  texto: string;
  gravedad: Gravedad;
  /** Lo que lo disparó, para poder comprobarlo. */
  ejemplo?: string;
}

export interface Revision {
  puntos: number;           // 0-100; a más alto, más conviene mirarlo
  avisos: Aviso[];
  /** Resumen para la lista. */
  nivel: "limpia" | "revisar" | "sospechosa";
}

// Un aviso de gravedad ALTA basta por sí solo para marcarla como
// sospechosa: quien escribe "asdasdasd" o repite la misma frase en todas
// las preguntas no necesita una segunda señal. Los medios y bajos tienen
// que sumarse entre ellos, porque por separado no prueban nada.
const PESOS: Record<Gravedad, number> = { alta: 50, media: 18, baja: 8 };

// ── Utilidades ───────────────────────────────────────────────────────

function normalizar(s: string): string {
  return s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

/** Teclas aporreadas: "asdasd", "jajsjaks", muchas consonantes seguidas. */
function pareceTecladoAporreado(texto: string): boolean {
  const t = normalizar(texto).replace(/[^a-z]/g, "");
  if (t.length < 6) return false;
  if (/(.)\1{4,}/.test(t)) return true;                  // aaaaa
  if (/(asd|qwe|zxc|jkl|hjk){2,}/.test(t)) return true;  // filas del teclado
  const sinVocales = t.replace(/[aeiou]/g, "");
  return sinVocales.length / t.length > 0.72;            // casi sin vocales
}

/** Conectores típicos de una redacción formal/generada. */
const CONECTORES = [
  "en primer lugar", "en segundo lugar", "por otro lado", "cabe destacar",
  "cabe mencionar", "es importante destacar", "es importante mencionar",
  "en conclusión", "en resumen", "asimismo", "no obstante", "por ende",
  "en definitiva", "además de ello", "de igual manera",
];

/** Frases de relleno que aparecen una y otra vez en textos generados. */
const FRASES_HECHAS = [
  "ambiente seguro y agradable", "sana convivencia", "me comprometo a",
  "brindar una experiencia", "de manera eficiente", "velar por el cumplimiento",
  "mantener el orden y la armonía", "comunidad sana",
];

const INSULTOS = [
  "puta", "puto", "mierda", "pendejo", "verga", "culiao", "conchatumadre",
  "hijo de", "gilipollas", "maricon", "coño", "joder", "chinga",
];

// ── El análisis ──────────────────────────────────────────────────────

export function revisarPostulacion(entrada: {
  edad: number;
  minecraftUsuario: string;
  discordUsuario: string;
  respuestas: Record<string, unknown>;
}): Revision {
  const avisos: Aviso[] = [];
  const textos: { key: string; valor: string }[] = [];

  for (const [key, valor] of Object.entries(entrada.respuestas)) {
    if (typeof valor === "string" && valor.trim().length > 0) {
      textos.push({ key, valor: valor.trim() });
    }
  }
  // Solo las respuestas de desarrollo: las de una línea no dicen nada.
  const largas = textos.filter((t) => t.valor.length > 25);

  // ── 1. Respuestas de broma ────────────────────────────────────
  const aporreadas = textos.filter((t) => pareceTecladoAporreado(t.valor));
  if (aporreadas.length > 0) {
    avisos.push({
      codigo: "teclado",
      texto: `${aporreadas.length} respuesta(s) parecen teclas aporreadas`,
      gravedad: "alta",
      ejemplo: aporreadas[0].valor.slice(0, 60),
    });
  }

  const muyCortas = textos.filter(
    (t) => t.valor.length <= 4 && !/^(s[ií]|no|\d+)$/i.test(t.valor),
  );
  if (muyCortas.length >= 3) {
    avisos.push({
      codigo: "cortas",
      texto: `${muyCortas.length} respuestas de menos de 5 letras`,
      gravedad: "alta",
      ejemplo: muyCortas.map((t) => t.valor).slice(0, 4).join(" · "),
    });
  }

  // La misma frase copiada en varias preguntas
  const repetidas = new Map<string, number>();
  for (const t of largas) {
    const clave = normalizar(t.valor).replace(/\s+/g, " ");
    repetidas.set(clave, (repetidas.get(clave) ?? 0) + 1);
  }
  const masRepetida = [...repetidas.entries()].sort((a, b) => b[1] - a[1])[0];
  if (masRepetida && masRepetida[1] >= 3) {
    avisos.push({
      codigo: "copiapega",
      texto: `La misma respuesta repetida en ${masRepetida[1]} preguntas`,
      gravedad: "alta",
      ejemplo: masRepetida[0].slice(0, 60),
    });
  }

  const conInsultos = textos.filter((t) =>
    INSULTOS.some((p) => normalizar(t.valor).includes(p)),
  );
  if (conInsultos.length > 0) {
    avisos.push({
      codigo: "insultos",
      texto: "Contiene insultos o lenguaje ofensivo",
      gravedad: "media",
      ejemplo: conInsultos[0].valor.slice(0, 60),
    });
  }

  const gritos = largas.filter((t) => {
    const letras = t.valor.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, "");
    if (letras.length < 15) return false;
    const mays = letras.replace(/[^A-ZÁÉÍÓÚÑ]/g, "").length;
    return mays / letras.length > 0.6;
  });
  if (gritos.length > 0) {
    avisos.push({
      codigo: "mayusculas",
      texto: "Respuestas escritas casi todo en mayúsculas",
      gravedad: "baja",
      ejemplo: gritos[0].valor.slice(0, 60),
    });
  }

  // Responde poquísimo en todas las de desarrollo
  if (largas.length === 0 && textos.length >= 5) {
    avisos.push({
      codigo: "sin_desarrollo",
      texto: "Ninguna respuesta desarrollada: todas son de una línea",
      gravedad: "alta",
    });
  }

  // ── 2. Rasgos de texto escrito por un modelo ──────────────────
  // Ninguno prueba nada por separado; juntos sí llaman la atención.
  if (largas.length >= 4) {
    const longitudes = largas.map((t) => t.valor.length);
    const media = longitudes.reduce((a, b) => a + b, 0) / longitudes.length;
    const desviacion = Math.sqrt(
      longitudes.reduce((a, l) => a + (l - media) ** 2, 0) / longitudes.length,
    );
    // Una persona escribe mucho en unas y poco en otras. Un modelo, parejo.
    if (media > 120 && desviacion / media < 0.22) {
      avisos.push({
        codigo: "longitud_pareja",
        texto: `Todas las respuestas miden casi lo mismo (~${Math.round(media)} caracteres)`,
        gravedad: "media",
      });
    }
  }

  const textoTodo = normalizar(largas.map((t) => t.valor).join(" "));
  const conectoresVistos = CONECTORES.filter((c) => textoTodo.includes(c));
  if (conectoresVistos.length >= 3) {
    avisos.push({
      codigo: "conectores",
      texto: `Redacción muy formal: ${conectoresVistos.length} conectores de ensayo`,
      gravedad: "media",
      ejemplo: conectoresVistos.slice(0, 4).join(", "),
    });
  }

  const frasesVistas = FRASES_HECHAS.filter((f) => textoTodo.includes(f));
  if (frasesVistas.length >= 2) {
    avisos.push({
      codigo: "frases_hechas",
      texto: `Frases de relleno habituales en textos generados (${frasesVistas.length})`,
      gravedad: "media",
      ejemplo: frasesVistas.slice(0, 3).join(" · "),
    });
  }

  // Guion largo y comillas tipográficas: casi nadie los teclea en un móvil.
  const tipografiaRara = largas.filter((t) => /[—“”]/.test(t.valor));
  if (tipografiaRara.length >= 2) {
    avisos.push({
      codigo: "tipografia",
      texto: "Usa guiones largos o comillas tipográficas (raro al escribir a mano)",
      gravedad: "baja",
    });
  }

  // Listas con viñetas dentro de las respuestas
  const conVinetas = largas.filter((t) => /(^|\n)\s*([-*•]|\d\.)\s+\S/.test(t.valor));
  if (conVinetas.length >= 2) {
    avisos.push({
      codigo: "vinetas",
      texto: "Varias respuestas vienen en forma de lista con viñetas",
      gravedad: "baja",
    });
  }

  // ── 3. Coherencia de los datos ────────────────────────────────
  if (entrada.edad < 15) {
    avisos.push({
      codigo: "edad",
      texto: `Dice tener ${entrada.edad} años y el mínimo son 15`,
      gravedad: "alta",
    });
  }
  if (entrada.edad > 70) {
    avisos.push({
      codigo: "edad_rara",
      texto: `Edad poco creíble (${entrada.edad})`,
      gravedad: "media",
    });
  }

  const nickRaro = /^(.)\1+$/.test(entrada.minecraftUsuario.trim()) ||
    pareceTecladoAporreado(entrada.minecraftUsuario);
  if (nickRaro) {
    avisos.push({
      codigo: "nick",
      texto: "El nombre de Minecraft no parece real",
      gravedad: "media",
      ejemplo: entrada.minecraftUsuario,
    });
  }

  // ── Resultado ─────────────────────────────────────────────────
  const puntos = Math.min(100, avisos.reduce((a, x) => a + PESOS[x.gravedad], 0));
  const nivel: Revision["nivel"] =
    puntos >= 50 ? "sospechosa" : puntos >= 20 ? "revisar" : "limpia";

  return { puntos, avisos, nivel };
}

export const ETIQUETA_NIVEL: Record<Revision["nivel"], { texto: string; color: string }> = {
  limpia:     { texto: "Sin avisos",   color: "#4ade80" },
  revisar:    { texto: "Revisar",      color: "#fbbf24" },
  sospechosa: { texto: "Sospechosa",   color: "#f87171" },
};
