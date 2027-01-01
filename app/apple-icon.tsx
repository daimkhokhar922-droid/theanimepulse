import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0b0f13" }}>
      <div style={{ width: "72%", height: "62%", display: "flex", flexDirection: "column", overflow: "hidden", borderRadius: 18, background: "#f5c518" }}>
        <div style={{ width: "100%", height: "25%", display: "flex", alignItems: "center", justifyContent: "space-evenly", overflow: "hidden", background: "#f5c518" }}>
          {[0, 1, 2].map((index) => <div key={index} style={{ width: "20%", height: "170%", background: "#0b0f13", transform: "rotate(35deg)" }} />)}
        </div>
        <div style={{ flex: 1, width: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ width: 0, height: 0, borderTop: "22px solid transparent", borderBottom: "22px solid transparent", borderLeft: "36px solid #0b0f13" }} />
        </div>
      </div>
    </div>,
    size,
  );
}