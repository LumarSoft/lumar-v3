// Copy and data for the public landing. One place to edit what the site says.

export const HERO = {
  /** The last word is also painted, huge, behind the pieces. */
  lead: "Eso que imaginás para tu empresa, lo",
  word: "construimos",
  sub: "Trabajás directo con quienes lo desarrollan. Plazos claros y sin intermediarios.",
  cta: "Contanos qué necesitás",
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

/** What the Polisend case adds on top of the common fields. */
export const POLISEND = {
  origin:
    "Empezó como un desarrollo a medida para una productora de seguros. Lo convertimos en un producto que hoy puede contratar cualquier productora.",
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
} as const;

/* ─── Other cases ──────────────────────────────────────────── */

export type CaseStudy = {
  id: string;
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
    url: "https://uesevi.org.ar",
    glow: "59 130 246",
  },
  {
    id: "flyspirits",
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
    url: "https://flyspirits.com.ar",
    glow: "224 122 63",
  },
];

/* ─── How we work ──────────────────────────────────────────── */

type Moment = {
  scene: "listen" | "plan" | "dates" | "key";
  id?: string;
  /** Something clients told us about their last provider. */
  pain: string;
  title: string;
  body: string;
};

export const PROCESS: Moment[] = [
  {
    scene: "listen",
    id: "proceso",
    pain: "Me entregaron algo genérico, que no tenía nada que ver con mi negocio.",
    title: "Antes de cotizarte, te preguntamos.",
    body: "Hablás con quien va a hacer el trabajo. Primero entendemos tu problema y recién ahí te proponemos algo.",
  },
  {
    scene: "plan",
    pain: "No entendí nada de lo que me explicaron.",
    title: "Ves cómo va a quedar antes de que escribamos código.",
    body: "Armamos el plano con vos y te lo mostramos en castellano. Nada de templates con tu logo pegado.",
  },
  {
    scene: "dates",
    pain: "Tardaron meses y el resultado fue mediocre.",
    title: "Si tarda dos semanas, te decimos dos semanas.",
    body: "Dividimos el trabajo en etapas. Ves cada avance, lo probás y lo aprobás antes de seguir.",
  },
];

export const HANDOVER: Moment = {
  scene: "key",
  pain: "Ya tuve un desarrollador que desapareció a mitad del proyecto.",
  title: "Cuando terminamos, todo queda en tus manos.",
  body: "Código limpio y documentado, sin ataduras. Si mañana querés seguir con otro equipo, podés.",
};

/* ─── Services ─────────────────────────────────────────────── */

export const SERVICES = [
  {
    scene: "shop",
    title: "Ecommerce",
    description:
      "Vendé online sin perder el trato personalizado que te diferencia.",
    points: [
      "Compra pensada para tus clientes reales",
      "Medios de pago locales",
      "Un panel simple para manejar todo",
    ],
  },
  {
    scene: "phone",
    title: "Landing pages",
    description: "Una página que convierte visitas en consultas reales.",
    points: [
      "Un solo objetivo, sin distracciones",
      "Textos pensados para tu cliente",
      "Conectada con tu WhatsApp",
    ],
  },
  {
    scene: "gears",
    title: "Apps web a medida",
    description:
      "Si ninguna herramienta existente te cierra, la construimos para vos.",
    points: [
      "Sistemas internos y paneles",
      "Automatizaciones que ahorran horas",
      "Encajan en tu forma de trabajar, no al revés",
    ],
  },
  {
    scene: "lens",
    title: "Presencia digital",
    description:
      "Contá lo que sabés. Nosotros hacemos que llegue a quien tiene que llegar.",
    points: [
      "Un sitio que muestra tu negocio real",
      "Preparado para buscadores desde la base",
      "Blog y contenido para aparecer en Google",
    ],
  },
] as const;

/* ─── Team ─────────────────────────────────────────────────── */

export const TEAM = [
  {
    name: "Lucas Quaroni",
    degree: "Ing. en Sistemas",
    bio: "Insiste en hacer bien las preguntas antes de proponer cualquier solución.",
    linkedin: "https://www.linkedin.com/in/lucasquaroni/",
    github: "https://github.com/LucasQuaroni",
  },
  {
    name: "Marcelo Benitez",
    degree: "Tec. en Desarrollo de Software",
    bio: "Convierte procesos de negocio en sistemas que la gente realmente usa.",
    linkedin: "https://www.linkedin.com/in/benitez-marcelo/",
    github: "https://github.com/marcebenitez2",
  },
  {
    name: "Mateo Bodini",
    degree: "Ing. en Sistemas",
    bio: "Diseña sistemas para que duren, no para que se vean bien en una demo.",
    linkedin: "https://www.linkedin.com/in/mateobodini/",
    github: "https://github.com/mateoBodiniARG",
  },
] as const;

export const NAV = [
  { href: "#proceso", label: "Cómo trabajamos" },
  { href: "#servicios", label: "Servicios" },
  { href: "#casos", label: "Casos" },
  { href: "#equipo", label: "Nosotros" },
  { href: "#faq", label: "Preguntas" },
] as const;
