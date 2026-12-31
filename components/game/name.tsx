import type { CSSProperties } from "react";

// Rough advance of each letter in extended Archivo ExtraBold, in ems. It only
// has to be good enough to make every name fill the width without spilling.
const NARROW = /[iIlíÍ.\-']/;
const SLIM = /[fjrtJ ]/;
const WIDE = /[mwMWOGQ]/;

function widthOf(text: string) {
  let em = 0;
  for (const ch of text) {
    if (NARROW.test(ch)) em += 0.4;
    else if (SLIM.test(ch)) em += 0.52;
    else if (WIDE.test(ch)) em += 1.08;
    else if (ch !== ch.toLowerCase()) em += 0.88;
    else em += 0.74;
  }
  return em;
}

/** Splits a name where its two lines come out most even. */
function split(name: string): string[] {
  const words = name.split(" ");
  if (words.length === 1) return words;
  let best = [name];
  let least = Infinity;
  for (let i = 1; i < words.length; i++) {
    const lines = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const widest = Math.max(...lines.map(widthOf));
    if (widest < least) [best, least] = [lines, widest];
  }
  return best;
}

/** The name in question, as large as the screen allows. */
export function BigName({ name }: { name: string }) {
  const lines = split(`${name}?`);
  return (
    <span
      className="big-name"
      style={
        {
          "--one": widthOf(`${name}?`),
          "--two": Math.max(...lines.map(widthOf)),
        } as CSSProperties
      }
    >
      {lines.map((line, i) => (
        <span key={i}>
          {i > 0 && " "}
          {line}
        </span>
      ))}
    </span>
  );
}
