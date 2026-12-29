import "./site.css";
import { archivo, jetbrains } from "@/components/site/fonts";
import { Reveals, SiteMotion } from "@/components/site/motion";
import { MotionFlag, Nav } from "@/components/site/nav";
import { Story } from "@/components/site/story";
import { Tracking } from "@/components/site/tracking";
import { Services } from "@/components/site/services";
import {
  Contact,
  Faq,
  FloatingWhatsApp,
  Footer,
  Voices,
} from "@/components/site/sections";

// Runs before first paint: visitors who allow motion get the animated layout
// straight away, everyone else keeps the plain one.
const MOTION_SCRIPT =
  "(function(){var r=document.currentScript.parentElement;if(matchMedia('(prefers-reduced-motion: no-preference)').matches)r.classList.add('lm-motion')})()";

export default function Home() {
  return (
    <div
      className={`lm ${archivo.variable} ${jetbrains.variable}`}
      suppressHydrationWarning
    >
      <script dangerouslySetInnerHTML={{ __html: MOTION_SCRIPT }} />
      <SiteMotion>
        <MotionFlag />
        <a href="#contenido" className="skip">
          Saltar al contenido
        </a>
        <Nav />
        <main id="contenido">
          <Story />
          <Services />
          <Voices />
          <Faq />
          <Contact />
        </main>
        <Footer />
        <FloatingWhatsApp />
        <Reveals />
        <Tracking />
      </SiteMotion>
    </div>
  );
}
