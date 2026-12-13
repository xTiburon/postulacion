import { test } from "node:test";
import assert from "node:assert/strict";
const { revisarPostulacion } = await import("../build-pruebas/revisionAutomatica.js");

const base = { edad: 17, minecraftUsuario: "Steve123", discordUsuario: "steve" };
const r = (respuestas, extra = {}) => revisarPostulacion({ ...base, ...extra, respuestas });

test("una postulación normal no se marca", () => {
  const x = r({
    escenarioAmigo: "Pues la verdad es incomodo pero le diria que no puedo dejarlo pasar, se lo aplico igual que a cualquiera y si se enoja pues ya veremos. No quiero problemas despues por tapar a un amigo.",
    escenarioHacks: "primero lo grabo un rato, miro si es lag o de verdad. despues aviso en el chat de staff para que alguien con mas rango lo revise, yo no banearia sin estar seguro",
    motivacion: "me gusta el server y quiero ayudar, llevo bastante jugando y veo que a veces no hay nadie conectado en las noches",
    queEsSS: "es cuando revisas la pc de alguien para ver si tiene hacks, no se mucho la verdad pero puedo aprender",
  });
  assert.equal(x.nivel, "limpia", JSON.stringify(x.avisos));
});

test("teclado aporreado se detecta", () => {
  const x = r({ escenarioAmigo: "asdasdasdasd", escenarioHacks: "jajsjaksjaks", motivacion: "zxczxczxc" });
  assert.ok(x.avisos.some((a) => a.codigo === "teclado"), JSON.stringify(x.avisos));
  assert.equal(x.nivel, "sospechosa");
});

test("respuestas de dos letras", () => {
  const x = r({ escenarioAmigo: "xd", escenarioHacks: "ps", motivacion: "na", queEsSS: "ns" });
  assert.ok(x.avisos.some((a) => a.codigo === "cortas"));
});

test("la misma frase copiada en varias preguntas", () => {
  const frase = "yo creo que seria un buen staff porque soy responsable y activo todos los dias";
  const x = r({ escenarioAmigo: frase, escenarioHacks: frase, motivacion: frase, queEsSS: frase });
  assert.ok(x.avisos.some((a) => a.codigo === "copiapega"), JSON.stringify(x.avisos));
});

test("insultos", () => {
  const x = r({ motivacion: "esto es una mierda, solo postulo para molestar jaja" });
  assert.ok(x.avisos.some((a) => a.codigo === "insultos"));
});

test("texto con pinta de generado: conectores y frases hechas", () => {
  const x = r({
    escenarioAmigo: "En primer lugar, es importante destacar que la imparcialidad resulta fundamental. Por otro lado, me comprometo a actuar con total transparencia para mantener un ambiente seguro y agradable para toda la comunidad del servidor.",
    escenarioHacks: "Cabe mencionar que antes de aplicar cualquier sanción procedería a recopilar evidencia audiovisual suficiente. Asimismo, consultaría con un miembro del equipo de mayor jerarquía para garantizar una decisión justa y acertada.",
    motivacion: "En conclusión, mi objetivo principal es contribuir activamente al crecimiento de la comunidad, velar por el cumplimiento de las normas y brindar una experiencia positiva a todos los jugadores del servidor.",
    queEsSS: "El ScreenShare es un procedimiento mediante el cual se inspecciona el equipo de un jugador. Es importante mencionar que debe realizarse siempre con el debido respeto y siguiendo el protocolo establecido por la administración.",
  });
  assert.ok(x.puntos >= 20, "debería al menos marcarse para revisar: " + JSON.stringify(x));
  assert.ok(x.avisos.some((a) => ["conectores","frases_hechas","longitud_pareja"].includes(a.codigo)),
    JSON.stringify(x.avisos));
});

test("edad por debajo del mínimo", () => {
  const x = r({ motivacion: "quiero ser staff porfa" }, { edad: 12 });
  assert.ok(x.avisos.some((a) => a.codigo === "edad"));
});

test("nunca decide: solo puntúa y explica", () => {
  const x = r({ escenarioAmigo: "asdasdasd" });
  assert.ok(x.puntos >= 0 && x.puntos <= 100);
  for (const a of x.avisos) {
    assert.ok(a.texto && a.codigo && a.gravedad, "cada aviso debe explicarse");
  }
});

test("alguien que escribe bien NO es automáticamente sospechoso", () => {
  const x = r({
    escenarioAmigo: "Le diría que no puedo hacer excepciones. Si dejo pasar algo porque es mi amigo, pierdo la autoridad para aplicarlo con los demás, y tarde o temprano se nota.",
    escenarioHacks: "Grabaría primero. Las alertas del anticheat no son prueba, y el lag se parece bastante a algunas trampas. Con el vídeo ya puedo pedir una revisión.",
    motivacion: "Juego aquí desde hace tiempo y me gustaría devolver algo. Suelo estar de madrugada, que es cuando veo menos moderación.",
  });
  assert.notEqual(x.nivel, "sospechosa",
    "escribir correctamente no puede bastar para marcar a alguien: " + JSON.stringify(x.avisos));
});
