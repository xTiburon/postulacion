export type TipoPregunta = "text" | "textarea" | "select" | "checkbox";

export interface Pregunta {
  key: string;
  label: string;
  tipo: TipoPregunta;
  opciones?: string[];
  requerida: boolean;
  placeholder?: string;
  /** Aclaración corta bajo la pregunta. */
  ayuda?: string;
  condicional?: { dependsOn: string; showWhen: string };
}

/**
 * El cuestionario.
 *
 * Criterio al elegirlas: cada pregunta tiene que poder CAMBIAR una decisión.
 * Se han quitado las que se responden con un tópico ("¿serías imparcial?"),
 * las que se contestan buscando en internet (listas de comandos o de
 * clientes de hacks) y las que el servidor ya sabe de por sí.
 *
 * Las de criterio plantean casos concretos, que es donde se ve a la persona:
 * qué hace sin pruebas, con un amigo, cuando no sabe algo y cuando se
 * equivoca.
 */
export const SECCIONES: { titulo: string; descripcion?: string; preguntas: Pregunta[] }[] = [
  {
    titulo: "Confirmación de requisitos",
    preguntas: [
      { key: "confirmaMicrofono", label: "Confirmo que dispongo de un micrófono funcional.", tipo: "checkbox", requerida: true },
      { key: "confirmaNoStaffOtroServidor", label: "Confirmo que actualmente no pertenezco al Staff de otro servidor.", tipo: "checkbox", requerida: true },
      { key: "confirmaDisponibilidad", label: "Confirmo que tengo disponibilidad y compromiso real para colaborar con el servidor.", tipo: "checkbox", requerida: true },
      { key: "confirmaLeyoRangos", label: "He leído qué hace cada rango del staff en postulacion.planetmc.net y entiendo que se empieza como Guía.", tipo: "checkbox", requerida: true },
    ],
  },
  {
    titulo: "Disponibilidad",
    descripcion: "Lo que más nos sirve es saber cuándo vas a estar, no cuántas horas prometes.",
    preguntas: [
      { key: "zonaHoraria", label: "País y zona horaria", tipo: "text", requerida: true, placeholder: "Ej: Chile (GMT-4)" },
      {
        key: "franjaHabitual", label: "¿En qué franja sueles conectarte?", tipo: "select",
        opciones: ["Mañanas", "Tardes", "Noches", "Madrugadas", "Varía mucho"], requerida: true,
        ayuda: "Nos interesa cubrir las horas en las que hay menos staff.",
      },
      { key: "diasHabituales", label: "¿Qué días sueles conectarte?", tipo: "text", requerida: true, placeholder: "Ej: de lunes a viernes, y domingos por la tarde" },
      {
        key: "experienciaPrevia", label: "¿Has sido staff en otros servidores de Minecraft?",
        tipo: "select", opciones: ["Sí", "No"], requerida: true,
      },
      {
        key: "detalleExperiencia", label: "¿En qué servidores, qué rango y por qué lo dejaste?",
        tipo: "textarea", requerida: false,
        condicional: { dependsOn: "experienciaPrevia", showWhen: "Sí" },
      },
      {
        key: "sancionesPrevias", label: "¿Tienes o has tenido alguna sanción en PlanetMC?",
        tipo: "select", opciones: ["Sí", "No"], requerida: true,
        ayuda: "Lo comprobamos en tu historial. Decirlo tú no resta; ocultarlo sí.",
      },
      {
        key: "detalleSanciones", label: "¿Qué pasó y qué harías distinto hoy?",
        tipo: "textarea", requerida: false,
        condicional: { dependsOn: "sancionesPrevias", showWhen: "Sí" },
      },
    ],
  },
  {
    titulo: "Cómo actuarías",
    descripcion: "No hay respuestas perfectas. Cuéntalo con tus palabras y sé concreto.",
    preguntas: [
      {
        key: "escenarioAmigo",
        label: "Un amigo tuyo rompe las reglas delante de ti y te pide que lo dejes pasar. ¿Qué haces?",
        tipo: "textarea", requerida: true,
      },
      {
        key: "escenarioHacks",
        label: "Sospechas que alguien usa hacks, pero no estás seguro. ¿Qué pasos das antes de sancionar?",
        tipo: "textarea", requerida: true,
      },
      {
        key: "escenarioReporteIncierto",
        label: "Un jugador reporta a otro, pero no hay pruebas y nadie más lo vio. ¿Qué haces?",
        tipo: "textarea", requerida: true,
      },
      {
        key: "escenarioNoSabes",
        label: "Un jugador te pregunta algo que no sabes responder y no hay más staff conectado. ¿Qué haces?",
        tipo: "textarea", requerida: true,
      },
      {
        key: "escenarioErrorPropio",
        label: "Sancionas a alguien y después te das cuenta de que te equivocaste. ¿Qué haces?",
        tipo: "textarea", requerida: true,
      },
      {
        key: "escenarioInsulto",
        label: "Un jugador te insulta delante de todos mientras le atiendes. ¿Cómo reaccionas?",
        tipo: "textarea", requerida: true,
      },
      {
        key: "escenarioStaffInjusto",
        label: "Ves a otro staff sancionar injustamente a un jugador. ¿Qué haces?",
        tipo: "textarea", requerida: true,
      },
    ],
  },
  {
    titulo: "Conocimientos",
    preguntas: [
      {
        key: "diferenciaSanciones",
        label: "¿Cuándo usarías un warn, cuándo un mute y cuándo un ban? Pon un ejemplo de cada uno.",
        tipo: "textarea", requerida: true,
      },
      {
        key: "queEsSS",
        label: "¿Qué es un ScreenShare y en qué situación se hace?",
        tipo: "textarea", requerida: true,
        ayuda: "Si no lo sabes, dilo: se aprende. Preferimos eso a una respuesta copiada.",
      },
    ],
  },
  {
    titulo: "Para terminar",
    preguntas: [
      {
        key: "motivacion", label: "¿Por qué quieres entrar al staff de PlanetMC?",
        tipo: "textarea", requerida: true,
        ayuda: "Sé honesto. Una respuesta corta y sincera vale más que un texto largo.",
      },
      { key: "comoTeEnteraste", label: "¿Cómo te enteraste de esta postulación?", tipo: "text", requerida: false },
    ],
  },
];

export const TODAS_LAS_PREGUNTAS: Pregunta[] = SECCIONES.flatMap((s) => s.preguntas);

/**
 * Preguntas que ya no se hacen.
 *
 * Se conservan AQUÍ, y no se borran, porque las postulaciones recibidas
 * antes guardan sus respuestas y el panel debe seguir mostrándolas. Si se
 * quitaran del todo, esas respuestas quedarían invisibles.
 */
export const PREGUNTAS_RETIRADAS: Pregunta[] = [
  { key: "tiempoEnServidor", label: "¿Desde cuándo formas parte de PlanetMC?", tipo: "text", requerida: false },
  { key: "disponibilidadSemanal", label: "Disponibilidad semanal (horas aproximadas)", tipo: "text", requerida: false },
  { key: "horarioHabitual", label: "¿En qué horario y días sueles conectarte?", tipo: "text", requerida: false },
  { key: "comandosBasicos", label: "Enumera 5 comandos básicos de Staff", tipo: "textarea", requerida: false },
  { key: "escenarioReglas", label: "Si ves a un jugador rompiendo las reglas, ¿cómo actuarías?", tipo: "textarea", requerida: false },
  { key: "escenarioConflictoStaff", label: "Si ocurre un conflicto entre dos miembros del staff, ¿cómo lo resolverías?", tipo: "textarea", requerida: false },
  { key: "escenarioEventoCaos", label: "Evento con muchos jugadores y algunos se aprovechan del caos, ¿cómo mantienes el orden?", tipo: "textarea", requerida: false },
  { key: "escenarioBug", label: "Si descubres un bug o exploit grave que te da ventaja injusta, ¿qué harías?", tipo: "textarea", requerida: false },
  { key: "imparcialidad", label: "¿Serías imparcial? ¿Cómo lo garantizarías?", tipo: "textarea", requerida: false },
  { key: "strike", label: "Si recibieras un Strike, ¿cómo lo tomarías?", tipo: "textarea", requerida: false },
  { key: "importanciaStaff", label: "¿Cuál es la importancia de un Staff en el servidor?", tipo: "textarea", requerida: false },
  { key: "nivelSS", label: "Nivel de habilidad en SS (1 a 10)", tipo: "text", requerida: false },
  { key: "clientsConocidos", label: "Nombra algunos hacked/ghost clients que conozcas", tipo: "textarea", requerida: false },
  { key: "cualidades", label: "¿Qué cualidades te hacen un buen candidato?", tipo: "textarea", requerida: false },
  { key: "compromisoTiempo", label: "¿Por cuánto tiempo planeas mantenerte activo como staff?", tipo: "text", requerida: false },
];

/** Las de ahora más las retiradas: para leer postulaciones antiguas. */
export const PREGUNTAS_CONOCIDAS: Pregunta[] = [
  ...TODAS_LAS_PREGUNTAS,
  ...PREGUNTAS_RETIRADAS,
];

export const REQUISITOS = [
  "Tener micrófono funcional.",
  "Tener 15 años o más.",
  "No pertenecer al Staff de otro servidor.",
  "Tener disponibilidad y compromiso para colaborar con el servidor.",
];
