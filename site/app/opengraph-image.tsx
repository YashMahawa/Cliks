import { ImageResponse } from "next/og";

export const alt = "Cliks: ambient coworking for remote teams";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-static";

const cx = 890;
const cy = 330;
const peers = [
  { name: "Mira", x: cx + 120, y: cy - 130, on: true },
  { name: "Sam", x: cx - 110, y: cy - 140, on: false },
  { name: "Ken", x: cx - 190, y: cy + 30, on: true },
  { name: "Rio", x: cx + 190, y: cy + 20, on: false },
  { name: "Ava", x: cx + 30, y: cy + 160, on: false },
];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#0f0f0f",
          color: "#ffffff",
          padding: "72px",
          position: "relative",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 600 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 30, fontWeight: 600 }}>
            <div style={{ width: 14, height: 14, borderRadius: 7, background: "#dafa9c" }} />
            Cliks
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 76, lineHeight: 1, letterSpacing: -3, fontWeight: 500 }}>
              Ambient coworking for remote teams
            </div>
            <div style={{ marginTop: 28, fontSize: 28, color: "#8f8f8f" }}>
              Hear the team typing, never what they type.
            </div>
          </div>
        </div>
        <div
          style={{
            position: "absolute",
            left: cx,
            top: cy,
            width: 150,
            height: 76,
            marginLeft: -75,
            marginTop: -38,
            border: "2px solid #dafa9c",
            color: "#dafa9c",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 20,
            letterSpacing: 2,
          }}
        >
          YOU
        </div>
        {peers.map((p) => (
          <div
            key={p.name}
            style={{
              position: "absolute",
              left: p.x,
              top: p.y,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 120,
              height: 54,
              marginLeft: -60,
              marginTop: -27,
              border: p.on ? "2px solid #dafa9c" : "2px solid #383838",
              background: p.on ? "#dafa9c" : "#161616",
              color: p.on ? "#0f0f0f" : "#b4b4b0",
              fontSize: 22,
            }}
          >
            {p.name}
          </div>
        ))}
      </div>
    ),
    size
  );
}
