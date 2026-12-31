import { ImageResponse } from "next/og";

export const alt = "Juego de famosos de LumarSoft: ¿cuántos reconocés?";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function GameOgImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        justifyContent: "space-between",
        backgroundColor: "#0b0b0c",
        color: "#f4f1ea",
        padding: "64px",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", fontSize: "40px", fontWeight: 700 }}>
          LumarSoft<span style={{ color: "#f97316" }}>.</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: "50px" }}>
            Tres fotos, un nombre.
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: "108px",
              fontWeight: 800,
              lineHeight: 1.02,
              letterSpacing: "-4px",
            }}
          >
            <span>¿Cuántos</span>
            <span>reconocés?</span>
          </div>
        </div>
      </div>
      <div style={{ display: "flex", gap: "14px", height: "502px" }}>
        {["#2a2a2b", "#f97316", "#2a2a2b"].map((background, i) => (
          <div
            key={i}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: i === 1 ? "190px" : "96px",
              borderRadius: "14px",
              background,
              fontSize: i === 1 ? "170px" : "80px",
              fontWeight: 800,
              color: i === 1 ? "#f4f1ea" : "#77756f",
            }}
          >
            ?
          </div>
        ))}
      </div>
    </div>,
    { ...size },
  );
}
