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
  url: "https://jesusforero.is-a.dev", // Dominio público (metadatos, sitemap, CV y PDF)
  locale: "es_CO",
  /** Código de verificación de Google Search Console (meta "google-site-verification"). Vacío: no se publica. */
  googleVerification: "",
};

export const nav = [
  { label: "Proyectos", href: "#flarelet" },
  { label: "Cifras", href: "#cifras" },
  { label: "Sobre mí", href: "#sobre-mi" },
  { label: "Habilidades", href: "#habilidades" },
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
  /**
   * Si la sección es más alta que la pantalla, la cámara se queda quieta mientras se recorre
   * (y la figura sube con el HTML); solo después sigue hacia el capítulo siguiente.
   */
  hold?: boolean;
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
  // De frente (mirando por -z): la esfera orbital se coloca midiendo el HTML (ver fitSkillsOrbit)
  { id: "habilidades", label: "Habilidades", sectionId: "habilidades", camera: { position: [0, 0.5, -176], target: [0, 0.5, -198] }, background: "#000000", fog: "#061526", floor: true, hold: true },
  { id: "contacto", label: "Contacto", sectionId: "contacto", camera: { position: [0, 0, -202], target: [0, 0, -224] }, background: "#000000", fog: "#04121f", rays: true, floor: true },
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
  id: "habilidades",
  eyebrow: "Habilidades",
  title: "Cinco áreas, un mismo oficio.",
  subtitle: "Del diseño de la interfaz a los datos que la alimentan. Pasa el cursor (o toca) un área para ver dónde la apliqué.",
  usedInLabel: "Aplicado en",
  stackLabel: "Stack",
};

export type UsedIn = { detail: string } & ({ project: string; label?: undefined } | { label: string; project?: undefined });

export type Skill = {
  area: string;
  tools: string[];
  /**
   * Dónde la apliqué y qué hice ahí (sacado del README / código).
   * `project`: slug de `projects` (enlaza a su caso). `label`: algo que no está en el portafolio
   * (se muestra sin enlace).
   */
  usedIn: UsedIn[];
};

export const skills: Skill[] = [
  {
    area: "Web full stack",
    tools: ["Next.js", "React", "TypeScript", "Node.js", "Express", "Tailwind CSS"],
    usedIn: [
      { project: "banco", detail: "Sitio público y panel en Next.js y TypeScript" },
      { project: "flarelet", detail: "Interfaz en React sobre una API en FastAPI" },
      { project: "trankas", detail: "API en Express con sesiones propias" },
    ],
  },
  {
    area: "Datos",
    tools: ["Python", "FastAPI", "DuckDB", "pandas", "LightGBM", "MapLibre"],
    usedIn: [
      { project: "flarelet", detail: "Más de 20 años de MODIS y VIIRS en DuckDB, armonizados con pandas" },
      { project: "biomorfia", detail: "Taxonomía y clave de 115 órdenes en SQLite" },
    ],
  },
  {
    area: "IA aplicada",
    tools: ["Groq", "Visión por computador", "Modelos probabilísticos"],
    usedIn: [
      { project: "biomorfia", detail: "Motor probabilístico y visión con Groq como segunda opinión" },
      { project: "flarelet", detail: "Pronóstico a 1–3 meses con LightGBM" },
      { project: "banco", detail: "Chatbot con Groq y respuestas de respaldo" },
    ],
  },
  {
    area: "Seguridad",
    tools: ["Firebase Auth", "OAuth 2.0", "JWT", "Reglas de Firestore"],
    usedIn: [
      { project: "trankas", detail: "Google, Apple y tokens firmados en cookies httpOnly" },
      { project: "biomorfia", detail: "Firebase Auth y reglas de Firestore por rol" },
      { project: "banco", detail: "Roles, límite de peticiones y registro de auditoría" },
    ],
  },
  {
    area: "Móvil",
    tools: ["Android", "Kotlin", "Widgets", "Notificaciones push"],
    usedIn: [
      // Repositorio privado y personal: sin nombre ni enlace
      {
        label: "Proyecto personal (privado)",
        detail: "App Android nativa en Kotlin con widgets de inicio y notificaciones push, conectada a una web app en Next.js",
      },
      { project: "flarelet", detail: "App web instalable, con avisos y contador en el ícono" },
      { project: "biomorfia", detail: "PWA con service worker" },
    ],
  },
];

/** Logos del stack (paquete simple-icons). `color` sustituye al de marca si este no se ve sobre negro. */
export const stackLogos: { icon: string; label: string; color?: string }[] = [
  { icon: "siTypescript", label: "TypeScript" },
  { icon: "siJavascript", label: "JavaScript" },
  { icon: "siPython", label: "Python" },
  { icon: "siKotlin", label: "Kotlin" },
  { icon: "siReact", label: "React" },
  { icon: "siNextdotjs", label: "Next.js", color: "#FFFFFF" }, // su color de marca es negro
  { icon: "siNodedotjs", label: "Node.js" },
  { icon: "siTailwindcss", label: "Tailwind CSS" },
  { icon: "siFastapi", label: "FastAPI" },
  { icon: "siFirebase", label: "Firebase" },
  { icon: "siDocker", label: "Docker" },
  { icon: "siGit", label: "Git" },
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
  /** Con `linkText`, el enlace va sobre ese fragmento de la descripción; sin él, sobre el título. */
  url?: string;
  linkText?: string;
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
  /**
   * Proyectos del portafolio que van en el CV. El Banco no: ya está en Experiencia (la práctica),
   * con la misma descripción. En el portafolio inmersivo sigue como capítulo.
   */
  projectSlugs: ["flarelet", "biomorfia", "trankas"],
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
      linkText: "NSJ – Visor de Órbitas NEO 3D",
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

/* ───────────────────────── Casos de estudio (/proyectos/[slug]) ─────────────────────────
 * Contenido sacado de los README y del código de cada repositorio, sin funciones inventadas.
 * El del Banco es privado: se describe la arquitectura, sin enlaces, código ni datos sensibles.
 * "Lo que aprendí" queda con el marcador [ESCRIBIR]: en desarrollo se ve resaltado; en
 * producción esa sección no se muestra hasta que lo completes.
 */
export type DiagramNode = { title: string; caption?: string };
/** Una columna del diagrama: uno o más nodos que trabajan en paralelo. Las columnas se unen con flechas. */
export type DiagramStep = { label: string; nodes: DiagramNode[] };

export type CaseStudy = {
  /** Ruta: /proyectos/[slug] */
  slug: string;
  /** Proyecto de `projects` al que corresponde (nombre, frase, enlaces, figura). */
  project: string;
  label: string;
  problem: string;
  solution: { title: string; text: string }[];
  how: { summary: string; steps: DiagramStep[] };
  tech: { group: string; items: string[] }[];
  learned: string;
};

export const ESCRIBIR = "[ESCRIBIR]";
export const isUnwritten = (text: string) => text.includes(ESCRIBIR);

export const caseSection = {
  back: "Portafolio",
  problem: "El problema",
  solution: "La solución",
  how: "Cómo funciona",
  tech: "Tecnologías",
  learned: "Lo que aprendí",
  next: "Siguiente proyecto",
  explore: "Explorar caso",
  privateNote: "Repositorio privado: aquí se describe la arquitectura, sin código ni datos.",
};

export const cases: CaseStudy[] = [
  {
    slug: "flarelet",
    project: "flarelet",
    label: "NASA Space Apps Challenge 2026",
    problem:
      "MODIS (desde 2000) y VIIRS (desde 2012) detectan el fuego de forma distinta: VIIRS ve incendios más pequeños y divide uno grande en varios píxeles. Si se suman sin más, los conteos saltan cada vez que llega un satélite nuevo aunque la quema real no haya cambiado, y comparar un año con otro deja de ser honesto.",
    solution: [
      {
        title: "Armonización de sensores",
        text: "Filtra los incendios de vegetación con confianza nominal o alta, cuenta cada celda de 0,01° una sola vez por día, usa un satélite por familia y día, y calibra MODIS contra VIIRS mes a mes con el traslape 2012–2019.",
      },
      {
        title: "Calendario de quemas",
        text: "Mapa de calor año × mes en unidades absolutas o como anomalía, calendario diario, climatología con banda p10–p90 e inicio, pico y fin de la temporada.",
      },
      {
        title: "Alerta de 30 días",
        text: "Compara los últimos 30 días con lo normal para el área elegida y da una perspectiva climatológica de lo que viene.",
      },
      {
        title: "Pronóstico con LightGBM",
        text: "Predice la actividad de fuego a 1–3 meses en una malla de 0,5° con rezagos, anomalías, ENSO y clima, evaluado en años que el modelo nunca vio.",
      },
    ],
    how: {
      summary:
        "Eliges un área en el mapa. El backend consulta DuckDB, armoniza los datos de esa zona (con caché por área y parámetros) y devuelve el calendario que la interfaz dibuja.",
      steps: [
        { label: "Datos", nodes: [{ title: "NASA FIRMS", caption: "MODIS y VIIRS: archivo histórico y tiempo casi real" }] },
        { label: "Ingesta", nodes: [{ title: "Scripts en Python", caption: "CSV, API de área y archivos de 7 días" }] },
        { label: "Almacén", nodes: [{ title: "DuckDB", caption: "Detecciones normalizadas" }] },
        {
          label: "Análisis",
          nodes: [
            { title: "Armonización", caption: "Calibración mensual MODIS / VIIRS" },
            { title: "Pronóstico", caption: "LightGBM, 1–3 meses" },
          ],
        },
        { label: "API", nodes: [{ title: "FastAPI", caption: "Calendario, pronóstico, focos y CSV" }] },
        { label: "Interfaz", nodes: [{ title: "React", caption: "Mapa con MapLibre y gráficas con ECharts" }] },
      ],
    },
    tech: [
      { group: "Backend", items: ["Python 3.12", "FastAPI", "DuckDB", "pandas", "LightGBM"] },
      { group: "Frontend", items: ["React", "Vite", "TypeScript", "MapLibre", "ECharts"] },
      { group: "Datos", items: ["NASA FIRMS", "OpenFreeMap"] },
    ],
    learned: ESCRIBIR,
  },
  {
    slug: "biomorfia",
    project: "biomorfia",
    label: "Póster en AMITIC-TEDUCA 2026",
    problem:
      "Identificar un invertebrado exige recorrer claves taxonómicas largas, medir, anotar rasgos y cruzarlo todo con la ecología del lugar. Esa evidencia suele quedar dispersa, y una respuesta de IA sin explicación no deja ver por qué se llegó a una especie.",
    solution: [
      {
        title: "Sesión de identificación",
        text: "Un solo registro con la imagen del espécimen, la matriz de rasgos, las medidas calibradas, el contexto ecológico, la ruta en la clave y el ranking de candidatas.",
      },
      {
        title: "Clave dicotómica completa",
        text: "Recorre filo, clase, orden, familia, género y especie, con 115 órdenes en la base. Si faltan datos, se detiene en el último rango posible y lo dice.",
      },
      {
        title: "Motor probabilístico explicable",
        text: "Combina la clave, los rasgos, las medidas, la ecología y los registros validados, y muestra los rasgos a favor y en contra de cada candidata.",
      },
      {
        title: "Segunda opinión con IA",
        text: "Groq recibe la foto y los rasgos, pero no el resultado de la clave: identifica por su cuenta y luego se comparan las dos respuestas.",
      },
    ],
    how: {
      summary:
        "La mesa de trabajo guarda la sesión mientras identificas. El servidor recorre la clave y calcula el ranking con datos fijos de SQLite; las cuentas, sesiones y fotos viven en Firebase, protegidas por reglas según el rol.",
      steps: [
        { label: "Navegador", nodes: [{ title: "Mesa de trabajo", caption: "8 tarjetas, PWA, guardado automático" }] },
        { label: "Servidor", nodes: [{ title: "Node.js", caption: "API REST" }] },
        {
          label: "Evidencia",
          nodes: [
            { title: "Clave + motor", caption: "Taxonomía y clave en SQLite" },
            { title: "Groq", caption: "Visión: segunda opinión independiente" },
          ],
        },
        { label: "Nube", nodes: [{ title: "Firebase", caption: "Auth y Firestore con reglas por rol" }] },
        { label: "Resultado", nodes: [{ title: "Ranking explicado", caption: "Rasgos a favor y en contra, y reporte" }] },
      ],
    },
    tech: [
      { group: "Servidor", items: ["Node.js", "SQLite (node:sqlite)", "API REST"] },
      { group: "Cliente", items: ["JavaScript", "GSAP", "PWA"] },
      { group: "Nube e IA", items: ["Firebase Auth", "Firestore", "Groq", "Vercel"] },
    ],
    learned: ESCRIBIR,
  },
  {
    slug: "banco-alimentos",
    project: "banco",
    label: "Práctica profesional · 2026",
    problem:
      "La operación del Banco —beneficiarios, donaciones, voluntarios e inventario— necesitaba un solo lugar: el inventario, por ejemplo, vivía en una app de AppSheet sobre Google Sheets. Y el público necesitaba una forma clara de donar, pedir ayuda o ser voluntario.",
    solution: [
      {
        title: "Sitio público",
        text: "Programas, donaciones, beneficiarios, voluntariado, transparencia, noticias y PQRS, con formularios que se configuran desde el panel.",
      },
      {
        title: "Chatbot con IA",
        text: "Un asistente con Groq orienta sobre cómo donar, ser beneficiario o voluntario, con respuestas locales de respaldo si la IA no contesta.",
      },
      {
        title: "Panel con roles",
        text: "Beneficiarios, donaciones, voluntarios, operaciones, PQRS, contenido y auditoría de acciones, con acceso según el rol de cada persona.",
      },
      {
        title: "Inventario",
        text: "Una app aparte que reemplaza AppSheet: ingreso con Google y reglas de Firestore probadas contra el emulador.",
      },
    ],
    how: {
      summary:
        "El sitio y el panel comparten las rutas de API de Next.js: validan y limpian lo que reciben, limitan las peticiones de los formularios públicos y del chat, y escriben en Firestore desde el servidor. Las firmas de pago y las claves de IA nunca llegan al navegador.",
      steps: [
        {
          label: "Personas",
          nodes: [
            { title: "Sitio público", caption: "Visitantes, donantes y voluntarios" },
            { title: "Panel", caption: "Equipo del Banco, por rol" },
          ],
        },
        { label: "Servidor", nodes: [{ title: "Next.js", caption: "Rutas de API con validación" }] },
        {
          label: "Servicios",
          nodes: [
            { title: "Groq", caption: "Chatbot" },
            { title: "Wompi", caption: "Firma de pago en el servidor" },
          ],
        },
        { label: "Datos", nodes: [{ title: "Firestore", caption: "Acceso desde el servidor y auditoría" }] },
      ],
    },
    tech: [
      { group: "Web", items: ["Next.js", "React", "TypeScript", "Tailwind CSS"] },
      { group: "Datos y acceso", items: ["Firebase", "Firestore", "JWT", "Roles"] },
      { group: "Servicios", items: ["Groq", "Wompi", "Recharts", "React PDF"] },
    ],
    learned: ESCRIBIR,
  },
  {
    slug: "trankas",
    project: "trankas",
    label: "Gestión de residuos · Neiva",
    problem:
      "Saber cómo clasificar un residuo, cuándo pasa la recolección por tu comuna o a quién avisar de un punto de basura no es evidente. La información está dispersa y no hay un canal sencillo para pedir una recolección o alertar a los vecinos.",
    solution: [
      {
        title: "Reportes y solicitudes",
        text: "Reporta un residuo con tipo, descripción, ubicación e imagen, o pide una recolección indicando tipo, volumen, dirección, fecha y hora.",
      },
      {
        title: "Alertas de la comunidad",
        text: "Alertas por categoría y ubicación que los demás usuarios confirman o desmienten con su voto.",
      },
      {
        title: "Asistente con IA",
        text: "Clasifica residuos, da consejos de reciclaje y conoce los horarios de recolección de cada zona y comuna de Neiva.",
      },
      {
        title: "Ingreso seguro",
        text: "Google, Apple o correo y contraseña (con bcrypt), y sesiones en tokens firmados con HMAC-SHA256 dentro de cookies httpOnly.",
      },
    ],
    how: {
      summary:
        "Un servidor Express atiende la app y la API. Passport resuelve el ingreso con Google y Apple, cada petición privada se verifica con el token firmado y los datos se guardan en Upstash Redis.",
      steps: [
        { label: "Navegador", nodes: [{ title: "App web", caption: "Reportes, solicitudes, alertas y asistente" }] },
        {
          label: "Acceso",
          nodes: [
            { title: "Passport", caption: "Google y Apple (OAuth)" },
            { title: "Token firmado", caption: "Cookie httpOnly, 7 días" },
          ],
        },
        { label: "Servidor", nodes: [{ title: "Express", caption: "API REST" }] },
        {
          label: "Servicios",
          nodes: [
            { title: "Upstash Redis", caption: "Usuarios, reportes y alertas" },
            { title: "Groq", caption: "Asistente de residuos" },
          ],
        },
      ],
    },
    tech: [
      { group: "Servidor", items: ["Node.js", "Express", "Passport"] },
      { group: "Seguridad", items: ["OAuth 2.0", "JWT (HMAC-SHA256)", "bcrypt"] },
      { group: "Datos e IA", items: ["Upstash Redis", "Groq", "Vercel"] },
    ],
    learned: ESCRIBIR,
  },
];

/** Caso de estudio de un proyecto (por el slug del proyecto). */
export const caseFor = (projectSlug: string) => cases.find((c) => c.project === projectSlug);
