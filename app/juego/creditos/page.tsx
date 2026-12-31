import type { Metadata } from "next";
import "../../site.css";
import "../juego.css";
import { GameHeader } from "@/components/game/header";
import { archivo } from "@/components/site/fonts";
import { CELEBRITIES } from "@/lib/game/celebrities";

export const metadata: Metadata = {
  title: "Créditos de las fotos del juego",
  description:
    "Autores y licencias de las fotos que aparecen en el juego de famosos de LumarSoft.",
  alternates: { canonical: "/juego/creditos" },
};

export default function CreditsPage() {
  return (
    <div className={`lm play ${archivo.variable}`}>
      <GameHeader />
      <main id="contenido" className="credits">
        <h1>Créditos de las fotos</h1>
        <p>
          Todas salen de Wikimedia Commons y las recortamos para el juego.
          Quienes aparecen no tienen relación con LumarSoft ni nos recomiendan.
        </p>
        <ul>
          {CELEBRITIES.map((c) => (
            <li key={c.id}>
              <a href={c.source} target="_blank" rel="noopener noreferrer">
                {c.name}
              </a>
              <span>
                {c.author},{" "}
                {c.licenseUrl ? (
                  <a
                    href={c.licenseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {c.license}
                  </a>
                ) : (
                  c.license
                )}
              </span>
            </li>
          ))}
        </ul>
        <a href="/juego" className="btn">
          Volver al juego
        </a>
      </main>
    </div>
  );
}
