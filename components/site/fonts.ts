import { Archivo, JetBrains_Mono } from "next/font/google";

// Archivo (Omnibus-Type, Argentina) carries the whole landing: its width axis
// goes from condensed to extended, which the headings animate.
export const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});

export const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jb",
  display: "swap",
});
