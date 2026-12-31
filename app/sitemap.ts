import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  // Solo páginas reales. Los anclajes (#seccion) no se listan porque los
  // buscadores ignoran los fragmentos de URL. Cuando se agreguen otras páginas
  // (servicios, casos, blog) se suman acá.
  return [
    {
      url: SITE.url,
      lastModified,
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${SITE.url}/juego`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.5,
    },
  ];
}
