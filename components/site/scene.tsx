import type { CSSProperties, ReactNode } from "react";
import { TONE, type SceneId } from "./stage/scenes";

/**
 * One scene of the landing. The section gives the page its height; what it
 * says is held still on screen while the pieces build its figure behind.
 */
export function Scene({
  id,
  scene,
  side = "left",
  steps = 1,
  flow = false,
  className = "",
  children,
}: {
  id?: string;
  scene: SceneId;
  side?: "left" | "right" | "full";
  steps?: number;
  /** On small screens it scrolls as a normal page, with the figure on top. */
  flow?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className={`scene ${className}`}
      data-scene={scene}
      data-tone={TONE[scene]}
      data-side={side}
      data-steps={steps}
      data-flow={flow || undefined}
      style={{ "--steps": steps } as CSSProperties}
    >
      <div className="panel">
        <div className="copy">{children}</div>
      </div>
    </section>
  );
}
