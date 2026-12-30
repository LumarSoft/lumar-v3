import { Archivo } from "next/font/google";

// Archivo (Omnibus-Type, Argentina) carries the whole landing. Its width axis
// goes from condensed to extended; the pieces build letters with it too.
export const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
  display: "swap",
});
