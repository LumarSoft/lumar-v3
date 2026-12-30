/** The wide, black cut of the typeface every big word is set in. */
export const wideFace = (px: number, font: string) =>
  `900 expanded ${px}px ${font}, Arial Black, sans-serif`;

/**
 * A canvas that can write with it. Safari ignores the width asked for in
 * `ctx.font` and takes it from the element, as long as it is on the page: the
 * canvas stays there, out of sight, until whoever asked for it removes it.
 */
export function wideCanvas(w = 1, h = 1) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  cv.setAttribute("aria-hidden", "true");
  cv.style.cssText =
    "position:fixed;top:0;left:0;width:1px;height:1px;visibility:hidden;pointer-events:none;font-stretch:125%";
  document.body.append(cv);
  return cv;
}
