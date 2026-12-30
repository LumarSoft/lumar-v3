import "./site.css";
import { archivo } from "@/components/site/fonts";
import { SiteMotion } from "@/components/site/motion";
import { Nav } from "@/components/site/nav";
import { Experience } from "@/components/site/experience";
import { Tracking } from "@/components/site/tracking";

// Runs before first paint: browsers that can draw the 3D set get the staged
// layout straight away, everyone else keeps plain sections.
const LIVE_SCRIPT =
  "(function(){var r=document.currentScript.parentElement;if('WebGL2RenderingContext' in window)r.dataset.live=''})()";

export default function Home() {
  return (
    <div className={`lm ${archivo.variable}`} suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: LIVE_SCRIPT }} />
      <SiteMotion>
        <a href="#contenido" className="skip">
          Saltar al contenido
        </a>
        <Nav />
        <Experience />
        <Tracking />
      </SiteMotion>
    </div>
  );
}
