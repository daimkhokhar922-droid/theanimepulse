import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  const bars = [0.27, 0.49, 0.72, 0.43, 0.6];

  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0b0b0f" }}>
      <div style={{ width: "72%", height: "72%", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 29, background: "#f12e5b" }}>
        {bars.map((height, index) => <div key={index} style={{ width: 10, height: 180 * height, borderRadius: 5, background: "#fff" }} />)}
      </div>
    </div>,
    size,
  );
}