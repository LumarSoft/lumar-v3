import type { Metadata } from "next";
import "../site.css";
import "./juego.css";
import { Game } from "@/components/game/game";
import { GameHeader } from "@/components/game/header";
import { archivo } from "@/components/site/fonts";
import { Tracking } from "@/components/site/tracking";

const title = "Juego de famosos: ¿cuántos reconocés?";
const description =
  "Tres fotos, un nombre y una sola correcta. Diez rondas con cantantes, actores y deportistas. Jugá gratis, sin registrarte.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/juego" },
  openGraph: {
    type: "website",
    locale: "es_AR",
    url: "/juego",
    title,
    description,
    siteName: "LumarSoft",
  },
  twitter: { card: "summary_large_image", title, description },
};

export default function GamePage() {
  return (
    <div className={`lm play ${archivo.variable}`}>
      <a href="#contenido" className="skip">
        Saltar al contenido
      </a>
      <GameHeader />
      <Game />
      <p className="fine">
        <a href="/juego/creditos">Créditos de las fotos</a>
      </p>
      <Tracking />
    </div>
  );
}
