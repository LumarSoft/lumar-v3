import { WhatsAppIcon } from "@/components/site/bits";
import { whatsappUrl } from "@/lib/site";

export function GameHeader() {
  return (
    <header className="nav">
      <a href="/" className="logo" aria-label="LumarSoft, ir al inicio">
        LumarSoft<i>.</i>
      </a>
      <a
        href={whatsappUrl("Hola, quiero contarles mi proyecto.")}
        data-track="juego-whatsapp"
        target="_blank"
        rel="noopener noreferrer"
        className="talk"
      >
        <WhatsAppIcon />
        <span>Hablemos</span>
      </a>
    </header>
  );
}
