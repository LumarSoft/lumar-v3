// Copy and data for the public landing. One place to edit what the site says.

export const HERO = {
  lines: ["Eso que imaginás", "para tu empresa,", "lo construimos."],
  sub: "Trabajás directamente con el equipo que desarrolla tu proyecto. Plazos claros, sin intermediarios y sin sorpresas al final.",
  cta: "Contanos qué necesitás",
  steps: [
    {
      title: "Primero es una idea.",
      body: "Nos contás el problema. Hacemos las preguntas que nadie más hace, antes de hablar de pantallas.",
    },
    {
      title: "Después, un plano.",
      body: "Te mostramos qué vamos a construir y cuándo. Con fechas reales, no optimistas.",
    },
    {
      title: "Y al final, funciona.",
      body: "Software hecho para tu operación, no un template con tu logo. Y el código queda tuyo.",
    },
  ],
  stats: [
    { value: 50, suffix: "+", label: "Proyectos entregados" },
    { value: 6, suffix: "+", label: "Años de experiencia" },
    { value: 100, suffix: "%", label: "Trato directo" },
  ],
} as const;

/* ─── Polisend ─────────────────────────────────────────────── */

export type ChatMsg =
  | { kind: "in" | "out"; text: string; time: string }
  | { kind: "event"; text: string; time: string }
  | {
      kind: "buttons";
      text: string;
      buttons: string[];
      picked: number;
      time: string;
    }
  | { kind: "photos"; labels: string[]; time: string };

/** A claim report from first message to the panel. Names, plates and times are fictitious. */
export const POLISEND_CHAT: ChatMsg[] = [
  { kind: "out", time: "07:40", text: "Hola, me acaban de chocar 😣" },
  {
    kind: "in",
    time: "07:40",
    text: "¡Hola! Soy Sofía, de Tu Productora 👋 Pasame tu DNI o la patente y te busco.",
  },
  { kind: "out", time: "07:40", text: "AB123CD" },
  { kind: "event", time: "07:41", text: "Cliente identificado · Lucía G." },
  {
    kind: "buttons",
    time: "07:41",
    text: "🛡️ Denuncia de siniestro. ¿Qué póliza está involucrada?",
    buttons: ["Peugeot 208 · AB123CD", "Honda Wave · A123BCD"],
    picked: 0,
  },
  {
    kind: "in",
    time: "07:42",
    text: "¿Cuándo y cómo pasó? Contame con detalle.",
  },
  {
    kind: "out",
    time: "07:42",
    text: "Hoy 7:35. Me chocaron de atrás en un semáforo, rompieron el paragolpes",
  },
  {
    kind: "buttons",
    time: "07:42",
    text: "Confirmá la denuncia: Peugeot 208 · hoy 07:35 · choque trasero en semáforo",
    buttons: ["Confirmar", "Cancelar"],
    picked: 0,
  },
  {
    kind: "in",
    time: "07:43",
    text: "📸 Mandame tu tarjeta verde, tu registro, los datos del tercero y fotos del daño.",
  },
  {
    kind: "photos",
    time: "07:44",
    labels: ["Tarjeta verde", "Registro", "Tercero", "Daño"],
  },
  {
    kind: "in",
    time: "07:44",
    text: "✅ Denuncia registrada. Ya la tiene un asesor del equipo, con las 4 fotos.",
  },
  { kind: "event", time: "07:44", text: "Denuncia cargada en el panel" },
];

export const POLISEND = {
  url: "https://polisend.com.ar",
  kicker: "Caso 01 · Producto propio",
  tagline: "El WhatsApp de una productora de seguros, atendiendo solo.",
  intro:
    "Polisend es un bot de WhatsApp con inteligencia artificial y un panel de gestión para productores asesores de seguros. Reconoce a cada asegurado por DNI o patente y resuelve en el chat lo que le llena el día a la oficina: denuncias de siniestro con fotos, cuotas, documentación y cotizaciones. Lo que necesita una persona llega ordenado al panel.",
  origin:
    "Empezó como un desarrollo a medida para una productora de seguros. Lo convertimos en un producto que hoy puede contratar cualquier productora.",
  problem: [
    "Cientos de asegurados.",
    "Un solo WhatsApp.",
    "Y del otro lado, una persona.",
  ],
  meta: [
    { k: "Qué es", v: "Bot de WhatsApp con IA + panel de gestión" },
    { k: "Para quién", v: "Productores asesores de seguros" },
    { k: "Integrado con", v: "Triunfo Seguros y Sancor Seguros" },
    { k: "Nuestro rol", v: "Diseño, desarrollo y mantenimiento" },
  ],
  figures: [
    {
      value: "24/7",
      label: "Atiende fines de semana, feriados y fuera de horario",
    },
    {
      value: "8",
      label:
        "Ramos para cotizar: auto, moto, bici, bolso, comercio, hogar, personas y praxis",
    },
    {
      value: "2×",
      label: "Sincronizaciones por día de la cartera con la compañía",
    },
    {
      value: "4",
      label: "Coberturas por cotización, de la más barata a la más completa",
    },
  ],
  groups: [
    {
      title: "En el chat",
      note: "Lo que resuelve el asegurado sin esperar a nadie.",
      items: [
        "Lo reconoce por DNI o patente y le muestra solo lo suyo",
        "Denuncia de siniestro con fotos: tarjeta verde, registro, tercero y daños",
        "Estado de cuenta: cuotas pendientes, vencidas y débitos rechazados",
        "Tarjeta de circulación, certificado de cobertura y cupón de pago",
        "Cotización de auto y moto con el precio real de la compañía",
        "Número de auxilio y grúa, a cualquier hora",
        "Si pide una persona, el bot se pausa y sigue un asesor",
      ],
    },
    {
      title: "En el panel",
      note: "Donde trabaja el equipo de la productora.",
      items: [
        "Bandeja para seguir cada conversación que toma una persona",
        "Siniestros, cobranzas, renovaciones, solicitudes y novedades",
        "Nombre, tono, horarios y feriados del asistente, configurables",
        "Varios números de WhatsApp, códigos de productor y usuarios con roles",
        "Asistente con IA para consultar la cartera desde el propio panel",
        "Verificación en dos pasos y avisos aunque el panel esté cerrado",
      ],
    },
    {
      title: "Por detrás",
      note: "Lo que no se ve y sostiene todo.",
      items: [
        "La cartera se sincroniza sola con la compañía, dos veces por día",
        "Siniestros, pagos y documentos corren por flujos guiados, sin IA",
        "La IA no inventa precios: los consulta a la compañía en el momento",
        "Cada productora con sus datos, su marca y sus accesos, separados del resto",
        "Funciona sobre la API oficial de WhatsApp Business, sin instalar nada",
      ],
    },
  ],
  flow: [
    { name: "Asegurado", tag: "WhatsApp" },
    { name: "Bot", tag: "Flujos guiados + IA" },
    { name: "API", tag: "Una plataforma, muchas productoras" },
    { name: "Panel", tag: "El equipo de la productora" },
  ],
  sources: [
    "Triunfo Seguros",
    "Sancor Seguros",
    "InfoAuto",
    "WhatsApp Business",
  ],
  stack: [
    "Next.js 16",
    "React 19",
    "TypeScript",
    "NestJS",
    "Prisma",
    "MySQL",
    "WhatsApp Cloud API",
    "TanStack Query",
    "GSAP",
  ],
} as const;

/* ─── Other cases ──────────────────────────────────────────── */

export const CASE_FILTERS = [
  "Todos",
  "Sistemas",
  "Web y tiendas",
  "Bots con IA",
] as const;
export type CaseFilter = (typeof CASE_FILTERS)[number];

export type CaseStudy = {
  id: string;
  /** Filters this case answers to. */
  tags: Exclude<CaseFilter, "Todos">[];
  /** One line for the card. */
  summary: string;
  /** Our own product rather than client work. */
  own?: boolean;
  number: string;
  client: string;
  industry: string;
  category: string;
  problem: string;
  solution: string;
  impact: string[];
  stack: string[];
  image: string;
  /** Taller captures scroll inside the frame. */
  tall?: boolean;
  /** Width / height of a capture that should show whole, e.g. "2 / 1". */
  ratio?: string;
  thumbs?: { src: string; label: string }[];
  url?: string;
  /** Backlight color behind the screen, as "r g b". */
  glow: string;
};

export const CASES: CaseStudy[] = [
  {
    id: "polisend",
    tags: ["Bots con IA", "Sistemas"],
    summary:
      "Bot de WhatsApp con IA y panel de gestión para productores de seguros.",
    own: true,
    number: "01",
    client: "Polisend",
    industry: "Seguros · Productores asesores",
    category: "Producto propio",
    problem:
      "Cientos de asegurados, un solo WhatsApp y, del otro lado, una persona. Siniestros, cuotas y documentación llegan a cualquier hora y la oficina no da abasto.",
    solution:
      "Un bot de WhatsApp con inteligencia artificial que reconoce a cada asegurado por DNI o patente y resuelve en el chat denuncias de siniestro con fotos, cuotas, documentación y cotizaciones. Lo que necesita una persona llega ordenado al panel.",
    impact: [
      "Atiende 24/7, también fines de semana y feriados",
      "Integrado con Triunfo Seguros y Sancor Seguros",
      "Cotiza auto y moto con el precio real de la compañía",
      "La cartera se sincroniza sola, dos veces por día",
    ],
    stack: [
      "Next.js 16",
      "React 19",
      "NestJS",
      "Prisma",
      "MySQL",
      "WhatsApp Cloud API",
    ],
    image: "/casos/polisend-landing.jpg",
    url: "https://polisend.com.ar",
    glow: "31 79 224",
  },
  {
    id: "john",
    tags: ["Web y tiendas", "Bots con IA", "Sistemas"],
    summary:
      "Sitio con cotizador, bot de WhatsApp con IA y panel de administración.",
    number: "02",
    client: "John Pellegrini",
    industry: "Seguros · Productor asesor",
    category: "Web, cotizador y bot con IA",
    problem:
      "Una trayectoria de más de 50 años en seguros y una presencia digital que no la reflejaba. Las consultas llegaban por llamados y WhatsApp, y algunas se perdían.",
    solution:
      "Le construimos el sitio completo con cotizador de seguros, un bot de WhatsApp con inteligencia artificial que atiende, cotiza y deriva las 24 horas, y un panel de administración que lo une todo.",
    impact: [
      "Sitio a medida con cotizador de seguros online",
      "Bot de WhatsApp con IA que atiende y cotiza 24/7",
      "Panel de administración integrado con el bot",
      "Cada consulta queda registrada y derivada",
    ],
    stack: [
      "Next.js 16",
      "React 19",
      "NestJS",
      "WhatsApp Cloud API",
      "OpenAI",
      "MySQL",
    ],
    image: "/casos/john-web.jpg",
    ratio: "1800 / 841",
    thumbs: [
      { src: "/casos/john-cotizador.jpg", label: "Cotizador" },
      { src: "/casos/john-panel.jpg", label: "Panel" },
    ],
    glow: "233 162 59",
  },
  {
    id: "heroica",
    tags: ["Sistemas"],
    summary:
      "Tesorería, personal y pagos de varias sucursales en una sola plataforma.",
    number: "03",
    client: "Heroica",
    industry: "Hospitalidad y gastronomía",
    category: "Plataforma interna",
    problem:
      "Varias sucursales, contabilidad manual y gestión de personal fragmentada. Nadie veía en tiempo real qué estaba pasando.",
    solution:
      "Una plataforma con tesorería, recursos humanos, aprobación de pagos y reportes en PDF. Todo en un solo lugar, sin planillas.",
    impact: [
      "Flujo de caja de todas las sucursales en un solo lugar",
      "Reportes contables en PDF cuando los necesitan",
      "Gestión de personal con escalas e incentivos",
      "Ingreso con verificación en dos pasos y permisos por rol",
    ],
    stack: [
      "Next.js 16",
      "React 19",
      "TypeScript",
      "MySQL",
      "JWT + 2FA",
      "Vercel Blob",
      "Resend",
    ],
    image: "/casos/heroica.jpg",
    ratio: "2 / 1",
    glow: "56 128 255",
  },
  {
    id: "uesevi",
    tags: ["Sistemas"],
    summary: "Portal que automatiza las declaraciones de más de 150 empresas.",
    number: "04",
    client: "UESEVI",
    industry: "Sindicato · Seguridad privada",
    category: "Sistema administrativo",
    problem:
      "Gestionaban los aportes de más de 150 empresas con planillas de Excel y cálculos a mano. Sin historial ni forma de auditar.",
    solution:
      "Un portal con distintos roles que automatiza todo: las empresas presentan sus declaraciones online y el sistema calcula importes, intereses y vencimientos.",
    impact: [
      "Más de 150 empresas presentan solas sus declaraciones",
      "De más de 5 minutos en Excel a segundos en pantalla",
      "Salarios e intereses calculados sin intervención manual",
      "Recordatorio mensual automático",
    ],
    stack: [
      "Next.js 14",
      "Node.js",
      "MySQL",
      "JWT",
      "PDF y Excel",
      "Nodemailer",
    ],
    image: "/casos/uesevi.jpg",
    tall: true,
    url: "https://uesevi.org.ar",
    glow: "59 130 246",
  },
  {
    id: "flyspirits",
    tags: ["Web y tiendas"],
    summary: "Tienda online de pesca con mosca: productos, viajes y cursos.",
    number: "05",
    client: "Fly Spirits",
    industry: "Pesca con mosca · Patagonia",
    category: "Tienda online",
    problem:
      "Equipo de pesca, viajes y cursos: tres negocios distintos que tenían que convivir en un mismo sitio, con un catálogo de cientos de productos.",
    solution:
      "Una tienda online a medida que reúne productos por categoría y por marca, viajes de pesca, cursos y blog, con carrito propio y precios en pesos y en dólares.",
    impact: [
      "Tienda, viajes y cursos en un solo sitio",
      "Precios en pesos y en dólares",
      "Asesoramiento por WhatsApp desde cualquier página",
    ],
    stack: [],
    image: "/casos/flyspirits.jpg",
    tall: true,
    url: "https://flyspirits.com.ar",
    glow: "224 122 63",
  },
];

/* ─── Pains ────────────────────────────────────────────────── */

export const PAINS = [
  {
    tag: "Falta de continuidad",
    quote: "Contraté a alguien y desapareció a la mitad del proyecto.",
    answer:
      "Hablás directamente con quien construye tu proyecto, de principio a fin. Sin intermediarios, sin cuentas de soporte genéricas.",
  },
  {
    tag: "Soluciones genéricas",
    quote:
      "Me entregaron un template con mi nombre. No tenía nada que ver con mi negocio.",
    answer:
      "Cada proyecto arranca desde cero. Antes de escribir una línea de código, entendemos cómo funcionás y qué querés lograr.",
  },
  {
    tag: "Comunicación poco clara",
    quote:
      "Me explicaron todo con tecnicismos y nunca entendí qué se estaba haciendo.",
    answer:
      "Si algo no se entiende, es nuestro problema explicarlo mejor. Te contamos qué se construye, para qué y cuándo. En castellano.",
  },
  {
    tag: "Plazos que no se cumplen",
    quote: "Tardaron el doble de lo prometido y el resultado era mediocre.",
    answer:
      "Fechas reales desde el día uno. Cada etapa tiene hitos claros y vos aprobás antes de avanzar a la siguiente.",
  },
] as const;

/* ─── Services ─────────────────────────────────────────────── */

export const SERVICES = [
  {
    number: "01",
    title: "Ecommerce",
    tag: "Tiendas online",
    description:
      "Vendé online sin perder el trato personalizado que te diferencia. Diseñamos cada flujo de compra pensando en tus clientes reales, no en un template genérico.",
    points: [
      "Flujo de compra adaptado a tu negocio",
      "Integración con medios de pago locales",
      "Panel de gestión simple, sin curva de aprendizaje",
      "Pensado para vender desde el día uno",
    ],
  },
  {
    number: "02",
    title: "Landing pages",
    tag: "Conversión",
    description:
      "Una página que convierte visitas en consultas reales. Sin distracciones, con un objetivo claro y textos pensados para tu cliente.",
    points: [
      "Diseño enfocado en un solo objetivo",
      "Textos pensados para tu público",
      "Velocidad de carga cuidada",
      "Integración con WhatsApp y formularios",
    ],
  },
  {
    number: "03",
    title: "Apps web a medida",
    tag: "Sistemas y paneles",
    description:
      "Si ninguna herramienta existente te cierra, la construimos para vos. Sistemas internos, paneles y automatizaciones que encajan en tu operación, no al revés.",
    points: [
      "Análisis del proceso antes de escribir código",
      "Sistemas internos y paneles de control",
      "Automatizaciones que ahorran horas reales",
      "Código limpio y documentado: es tuyo",
    ],
  },
  {
    number: "04",
    title: "Presencia digital",
    tag: "Contenido y SEO",
    description:
      "Contá lo que sabés. Nosotros hacemos que llegue a quien tiene que llegar. Sitios, blogs y contenido que posicionan tu negocio.",
    points: [
      "Un sitio que refleja tu negocio real",
      "Optimización para buscadores desde la base",
      "Blog y contenido pensado para aparecer en Google",
      "Analítica clara para tomar decisiones",
    ],
  },
] as const;

/* ─── Team ─────────────────────────────────────────────────── */

export const TEAM = [
  {
    name: "Lucas Quaroni",
    role: "Co-fundador · Fullstack",
    degree: "Ing. en Sistemas",
    bio: "Entiende el problema antes de proponer cualquier solución. El que insiste en hacer bien las preguntas.",
    linkedin: "https://www.linkedin.com/in/lucasquaroni/",
    github: "https://github.com/LucasQuaroni",
  },
  {
    name: "Marcelo Benitez",
    role: "Co-fundador · Fullstack",
    degree: "Tec. en Desarrollo de Software",
    bio: "Traduce procesos de negocio en sistemas que la gente realmente usa, explicados siempre con claridad.",
    linkedin: "https://www.linkedin.com/in/benitez-marcelo/",
    github: "https://github.com/marcebenitez2",
  },
  {
    name: "Mateo Bodini",
    role: "Co-fundador · Fullstack",
    degree: "Ing. en Sistemas",
    bio: "Diseña sistemas que tienen que durar. No los que se ven bien en una demo y fallan en producción.",
    linkedin: "https://www.linkedin.com/in/mateobodini/",
    github: "https://github.com/mateoBodiniARG",
  },
] as const;

export const STACK = [
  "Next.js",
  "React",
  "TypeScript",
  "Node.js",
  "NestJS",
  "PostgreSQL",
  "MySQL",
  "Prisma",
  "Tailwind CSS",
  "React Native",
  "WhatsApp Cloud API",
  "Vercel",
] as const;

export const NAV = [
  { href: "#servicios", label: "Servicios" },
  { href: "#proceso", label: "Cómo trabajamos" },
  { href: "#equipo", label: "Nosotros" },
  { href: "#casos", label: "Casos" },
  { href: "#faq", label: "Preguntas" },
] as const;

/* ─── Chapters: who we are and how we work ─────────────────── */

/** One full-screen scene each: a word, a line, and a shape the particles take. */
export const CHAPTERS = [
  {
    label: "Quiénes somos",
    word: "Somos tres.",
    body: "Tres desarrolladores de Rosario. Los que fundamos LumarSoft somos los mismos que escribimos el código de tu proyecto.",
  },
  {
    label: "Cómo trabajamos",
    word: "Escuchamos.",
    body: "Antes de cotizarte, te preguntamos. Entendemos tu negocio antes de hablar de pantallas.",
  },
  {
    label: "Cómo trabajamos",
    word: "Hablamos claro.",
    body: "Sin tecnicismos y sin humo. Si algo no se entiende, es nuestro problema explicarlo mejor.",
  },
  {
    label: "Cómo trabajamos",
    word: "Fechas reales.",
    body: "Si algo tarda dos semanas, te decimos dos semanas. Hitos claros, y vos aprobás cada etapa.",
  },
  {
    label: "Cómo trabajamos",
    word: "Es tuyo.",
    body: "Código limpio y documentado, sin dependencias artificiales con nosotros. El proyecto queda en tus manos.",
  },
] as const;
