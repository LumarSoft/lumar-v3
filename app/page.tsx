import "./site.css";
import { archivo, jetbrains } from "@/components/site/fonts";
import { Reveals, SiteMotion } from "@/components/site/motion";
import { Cursor, MotionFlag, Nav } from "@/components/site/nav";
import { Hero } from "@/components/site/hero";
import { Chapters } from "@/components/site/chapters";
import { Services } from "@/components/site/services";
import { Portfolio } from "@/components/site/portfolio";
import {
  Contact,
  Faq,
  FloatingWhatsApp,
  Footer,
  Pains,
  Team,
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
        <Nav />
        <Cursor />
        <main>
          <Hero />
          <Chapters />
          <Services />
          <Pains />
          <Team />
          <Portfolio />
          <Voices />
          <Faq />
          <Contact />
        </main>
        <Footer />
        <FloatingWhatsApp />
        <Reveals />
      </SiteMotion>
    </div>
  );
}
