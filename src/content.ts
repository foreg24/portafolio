/**
 * Todo el contenido del portafolio vive aquí.
 * Edita textos, proyectos y enlaces en este archivo; los componentes solo los muestran.
 */

export const site = {
  name: "Jesús David Forero Sánchez",
  shortName: "Jesús Forero",
  role: "Estudiante de Ingeniería de Software · USCO",
  description:
    "Portafolio de Jesús David Forero Sánchez, estudiante de Ingeniería de Software en la Universidad Surcolombiana. Productos web, de datos e inteligencia artificial para problemas reales.",
  url: "", // Pon aquí el dominio final cuando lo tengas (p. ej. https://tunombre.is-a.dev)
  locale: "es_CO",
};

export const nav = [
  { label: "Proyectos", href: "#flarelet" },
  { label: "Cifras", href: "#cifras" },
  { label: "Sobre mí", href: "#sobre-mi" },
  { label: "Contacto", href: "#contacto" },
  { label: "CV", href: "/cv" },
] as const;

/* ───────────────────────── Mundo 3D ─────────────────────────
 * El scroll mueve la cámara por una curva que pasa por estos capítulos, en orden.
 * - camera.position / camera.target: dónde está la cámara y hacia dónde mira (unidades 3D).
 * - sectionId: la sección HTML del capítulo. La cámara llega al punto cuando la sección
 *   llega arriba de la pantalla. "carga" no tiene sección: es el punto de partida antes del scroll.
 * - background: color de fondo de la escena en ese capítulo (se mezcla con el siguiente).
 */
export type Vec3 = [number, number, number];

export type Chapter = {
  id: string;
  label: string;
  sectionId?: string;
  camera: { position: Vec3; target: Vec3 };
  background: string;
  /** Lado de la pantalla donde va el texto; la figura se coloca al otro lado. */
  textSide?: "left" | "right";
  /** Tono de la niebla del capítulo (del negro a este color en el horizonte). */
  fog: string;
  /** Rayos de luz que atraviesan la niebla. */
  rays?: boolean;
  /** Suelo / reflejo tenue bajo la figura. */
  floor?: boolean;
};

export const chapters: Chapter[] = [
  { id: "carga", label: "Carga", camera: { position: [0, 3, 46], target: [0, 0, 0] }, background: "#000000", fog: "#02070d" },
  { id: "inicio", label: "Inicio", sectionId: "inicio", camera: { position: [0, 0, 12], target: [0, 0, 0] }, background: "#000000", fog: "#04121f", rays: true, floor: true },
  { id: "manifiesto", label: "Manifiesto", sectionId: "manifiesto", camera: { position: [2.5, 1, -10], target: [5, 1.6, -30] }, background: "#020a18", fog: "#061a2c" },
  { id: "sobre-mi", label: "Sobre mí", sectionId: "sobre-mi", camera: { position: [-6, 0.5, -30], target: [6, 0, -46] }, background: "#000000", fog: "#071524", textSide: "left" },
  { id: "cifras", label: "Cifras", sectionId: "cifras", camera: { position: [5, -1, -54], target: [-1, 0, -70] }, background: "#000000", fog: "#04121f", floor: true },
  { id: "flarelet", label: "Flarelet", sectionId: "flarelet", camera: { position: [6, 2.5, -76], target: [-6, 0, -90] }, background: "#030915", fog: "#0a1420", textSide: "left" },
  { id: "biomorfia", label: "BiomorfIA", sectionId: "biomorfia", camera: { position: [-7, -2, -100], target: [6, 0, -114] }, background: "#000000", fog: "#04161b", textSide: "right" },
  { id: "banco", label: "Banco de Alimentos", sectionId: "banco", camera: { position: [6, -2.5, -124], target: [-6, 0, -138] }, background: "#020a18", fog: "#0a1226", textSide: "left" },
  { id: "trankas", label: "Trankas", sectionId: "trankas", camera: { position: [-6, 2, -148], target: [6, 0, -162] }, background: "#000000", fog: "#05131c", textSide: "right" },
  { id: "contacto", label: "Contacto", sectionId: "contacto", camera: { position: [0, 0, -174], target: [0, 0, -196] }, background: "#000000", fog: "#04121f", rays: true, floor: true },
];

export const loader = {
  /** Duración mínima del contador, en segundos (aunque todo cargue antes). */
  minDuration: 1.6,
  label: "Cargando",
};

export const hero = {
  /** Se anima letra por letra, en una sola línea (en móvil, una palabra por línea). */
  title: "Jesús Forero",
  subtitle: "Ingeniería de Software · USCO, Neiva",
  lead: "Construyo productos web, de datos e inteligencia artificial para problemas reales.",
  primaryCta: { label: "Ver proyectos", href: "#proyectos" },
  secondaryCta: { label: "Hablemos", href: "#contacto" },
  scrollLabel: "Desliza",
};

export const manifesto = {
  id: "manifiesto",
  /** Se ilumina palabra por palabra al hacer scroll. */
  text: "Construyo software que resuelve problemas reales: de un banco de alimentos a 20 años de datos satelitales de la NASA.",
};

export const statsSection = {
  id: "cifras",
  title: "En números",
};

export type Stat = {
  value: number;
  /** Se muestra en color acento junto al número, p. ej. "+". */
  suffix?: string;
  label: string;
};

export const stats: Stat[] = [
  { value: 20, suffix: "+", label: "años de datos satelitales de la NASA analizados" },
  { value: 115, label: "órdenes de invertebrados en una clave con IA" },
  { value: 5, label: "fuentes de evidencia en un solo motor de IA" },
];

export type Project = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  tags: string[];
  year: string;
  links: { label: string; href: string }[];
  /** Ruta de imagen en /public, p. ej. "/projects/flarelet.webp". */
  image?: string;
  /** Sin enlace al repositorio. */
  private?: boolean;
  /** Etiqueta destacada junto a los botones (p. ej. el contexto del proyecto). */
  note?: string;
  /** 2-3 datos cortos que flotan junto a la figura 3D (sacados del README / código, sin inventar). */
  hud?: string[];
};

export const projectsSection = {
  eyebrow: "Proyecto",
  privateLabel: "Proyecto privado",
};

export const projects: Project[] = [
  {
    slug: "flarelet",
    name: "Flarelet",
    tagline: "El calendario del fuego.",
    description:
      "NASA Space Apps Challenge 2026. Convierte más de 20 años de detecciones satelitales de incendios (MODIS y VIIRS) en un calendario de quemas, calibrando ambos sensores para que los datos sean comparables, con alertas tempranas.",
    tags: ["Python", "FastAPI", "DuckDB", "LightGBM", "React", "MapLibre"],
    year: "2026",
    links: [
      { label: "Ver en vivo", href: "https://flarelet.vercel.app" },
      { label: "Código", href: "https://github.com/foreg24/flarelet" },
    ],
    hud: ["MODIS + VIIRS", "2000 → 2026", "ALERTA 30 DÍAS"],
  },
  {
    slug: "biomorfia",
    name: "BiomorfIA",
    tagline: "Identificar invertebrados con IA.",
    description:
      "Identifica invertebrados de Colombia con un motor propio que combina clave dicotómica, rasgos morfológicos, medidas, ecología y un modelo de visión, y explica los rasgos a favor y en contra de cada especie.",
    tags: ["Node.js", "SQLite", "Firebase", "Groq", "Visión por computador", "PWA"],
    year: "2026",
    links: [
      { label: "Ver en vivo", href: "https://biomorfia.vercel.app" },
      { label: "Código", href: "https://github.com/foreg24/Biosoftware" },
    ],
    note: "Póster en AMITIC-TEDUCA 2026",
    hud: ["115 ÓRDENES", "CLAVE DICOTÓMICA", "PÓSTER EN AMITIC-TEDUCA 2026"],
  },
  {
    slug: "banco",
    name: "Banco de Alimentos de Neiva",
    tagline: "Una plataforma para alimentar a más personas.",
    description:
      "Sitio público y panel administrativo con roles para gestionar beneficiarios, donaciones y voluntarios, con chatbot, reportes en PDF e inventario con reglas de acceso verificadas por pruebas automáticas.",
    tags: ["Next.js", "TypeScript", "Firebase", "Firestore", "Tailwind"],
    year: "2026",
    links: [],
    private: true,
    note: "Práctica profesional · 2026",
    hud: ["RBAC · 4 ROLES", "CHATBOT CON IA", "PWA"],
  },
  {
    slug: "trankas",
    name: "Trankas",
    tagline: "Gestión de residuos, sin complicaciones.",
    description:
      "Aplicación web para la gestión de residuos con inicio de sesión con Google y Apple, sesiones con tokens firmados y un asistente con IA.",
    tags: ["Node.js", "Express", "Redis", "OAuth 2.0", "JWT"],
    year: "2026",
    links: [{ label: "Código", href: "https://github.com/foreg24/residuos" }],
    hud: ["GOOGLE + APPLE", "SESIONES JWT", "ASISTENTE GROQ"],
  },
];

export const skillsSection = {
  title: "Habilidades",
  subtitle: "Del diseño de la interfaz a los datos que la alimentan.",
};

export const skills = [
  {
    area: "Web full stack",
    tools: ["Next.js", "React", "TypeScript", "Node.js", "Express", "Tailwind CSS"],
  },
  {
    area: "Datos",
    tools: ["Python", "FastAPI", "DuckDB", "pandas", "LightGBM", "MapLibre"],
  },
  {
    area: "IA aplicada",
    tools: ["Groq", "Visión por computador", "Modelos probabilísticos"],
  },
  {
    area: "Seguridad",
    tools: ["Firebase Auth", "OAuth 2.0", "JWT", "Reglas de Firestore"],
  },
  {
    area: "Móvil",
    tools: ["Android", "Kotlin", "Widgets", "Notificaciones push"],
  },
];

export const about = {
  id: "sobre-mi",
  eyebrow: "Sobre mí",
  title: "Hola, soy Jesús.",
  paragraphs: [
    "Estudiante de Ingeniería de Software en la Universidad Surcolombiana, en Neiva.",
    "Programo por hobby desde los 10 años. Me atrapó todo lo que se puede lograr con código, y desde entonces no he dejado de construir: de la web de una fundación a una plataforma que analiza 20 años de datos satelitales de la NASA.",
  ],
  /** Foto recortada con fondo transparente (PNG). Mientras no exista, se usa una silueta de marcador. */
  photo: "/yo-recorte.png",
  photoAlt: "Jesús Forero",
};

export const contact = {
  title: "Hablemos.",
  subtitle: "Estoy abierto a prácticas, proyectos y colaboraciones.",
  email: "[CORREO]", // Pon aquí tu correo público. Mientras sea un marcador (o esté vacío) no se muestra.
  links: [
    { label: "GitHub", href: "https://github.com/foreg24" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/jesusdforero240608" },
    { label: "ORCID", href: "https://orcid.org/0009-0005-8276-6839" },
  ],
};

/** Devuelve el correo solo si es real (no vacío ni un marcador como "[CORREO]"). */
export function publicEmail(email: string): string | null {
  const e = email.trim();
  return e && !/^\[.*\]$/.test(e) ? e : null;
}

/**
 * Marcador de dato pendiente: "[COMPLETAR: …]". En desarrollo se resalta en /cv para encontrarlo;
 * en producción no se muestra (ni en el PDF).
 */
export const isPending = (text?: string) => !!text && /\[COMPLETAR/.test(text);

/*
 * Hoja de vida: la usan la página /cv y el PDF (scripts/cv-pdf.tsx).
 * PRIVACIDAD: aquí no van documento, dirección, fecha de nacimiento, estado civil, teléfono
 * ni datos de contacto de referencias.
 */
export type CvItem = {
  title: string;
  organization?: string;
  period?: string;
  description?: string;
  url?: string;
};

export const cv = {
  name: site.name,
  role: "Estudiante de Ingeniería de Software",
  location: "Neiva, Colombia",
  pdf: "/cv-jesus-forero.pdf",
  links: [
    { label: "GitHub", href: "https://github.com/foreg24" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/jesusdforero240608" },
  ],
  /** Correo: mientras sea el marcador "[CORREO]" no se muestra. */
  email: contact.email,
  /** URL pública del portafolio: mientras esté vacía (site.url) no se muestra. */
  portfolio: site.url,
  profile:
    "Estudiante de Ingeniería de Software que construye productos web, de datos e inteligencia artificial para problemas reales. Aprendizaje rápido, pensamiento lógico y resolución de problemas.",
  experience: [
    {
      title: "Practicante",
      organization: "Banco Diocesano de Alimentos de Neiva",
      period: "Julio de 2026 – actualidad",
      description:
        "Plataforma web con sitio público y panel administrativo con roles para beneficiarios, donaciones y voluntarios, chatbot, reportes en PDF e inventario con reglas de acceso verificadas por pruebas automáticas.",
    },
    {
      title: "Voluntario",
      organization: "Fundación Elojim Jadach",
      period: "Junio de 2023 – actualidad",
      description:
        "Diseño y desarrollo de la página web, formador en programación por bloques (Scratch, Blockly) para niños y jóvenes, apoyo en identidad visual, elaboración del plan de gestión 2026 y actividades sociales.",
    },
  ] satisfies CvItem[],
  education: [
    { title: "Ingeniería de Software", organization: "Universidad Surcolombiana, Neiva", period: "2026 – actualidad" },
    {
      title: "Bachiller",
      organization: "Colegio Rafael Pombo, Neiva",
      period: "2025",
      description: "Reconocimiento por Excelencia Académica (2025).",
    },
  ] satisfies CvItem[],
  /** Además de los proyectos del portafolio (projects) */
  extraProjects: [
    { title: "Página web de la Fundación Elojim Jadach" },
    { title: "Página web de NexHora SAS", description: "Colaborador." },
    { title: "Página web institucional «Caminando la Palabra»", organization: "Colegio Rafael Pombo" },
  ] satisfies CvItem[],
  achievements: [
    {
      title: "NASA Space Apps Challenge Neiva 2025 · Top 10",
      description: "Con «NSJ – Visor de Órbitas NEO 3D», un visor 3D interactivo de órbitas de asteroides cercanos a la Tierra.",
      url: "https://nsjnsac.github.io/meteormadness/",
    },
    { title: "NASA Space Apps Challenge 2026", description: "Participante con Flarelet." },
    {
      title: "II Hackathon «Tecnología para combatir el hambre y la pobreza en zonas urbanas»",
      organization: "Semillero Devurity, Universidad Surcolombiana",
      period: "Abril de 2026",
    },
    { title: "AMITIC-TEDUCA 2026", description: "Ponente de póster con BiomorfIA." },
    {
      title: "VI Congreso Internacional de Astrobiología",
      organization: "Instituto de Astrobiología de Colombia",
      period: "Noviembre de 2024",
    },
  ] satisfies CvItem[],
  courses: [
    {
      title: "Curso de Web Scraping & Extracción de Datos (Python y Selenium)",
      organization: "Semillero Devurity, Universidad Surcolombiana",
      period: "2026",
      url: "https://cursoweb.pages.dev/",
    },
    { title: "Inglés Nivel 6", organization: "ILEUSCO, Universidad Surcolombiana", period: "2024 · 70 h" },
    { title: "Inglés Básico I y II", organization: "SENA", period: "2022 – 2023 · 48 h cada uno" },
  ] satisfies CvItem[],
  languages: [
    { title: "Español", description: "Nativo" },
    { title: "Inglés", description: "C (MCER) · Certificado APTIS, British Council, 2025" },
    { title: "Japonés y chino", description: "Nivel inicial, en aprendizaje" },
  ] satisfies CvItem[],
  /** Las 5 áreas del portafolio (skills) más estas herramientas */
  extraSkills: ["C++", "Git"],
  references: "Disponibles a solicitud.",
};
