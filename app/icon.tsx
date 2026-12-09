import { ImageResponse } from "next/og";

export function generateImageMetadata() {
  return [192, 512].map((dimension) => ({
    id: String(dimension),
    size: { width: dimension, height: dimension },
    contentType: "image/png",
    alt: "The Anime Pulse",
  }));
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  const dimension = Number(await id);
  const bars = [0.27, 0.49, 0.72, 0.43, 0.6];

  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0b0b0f" }}>
      <div style={{ width: "72%", height: "72%", display: "flex", alignItems: "center", justifyContent: "center", gap: dimension * 0.035, borderRadius: dimension * 0.16, background: "#f12e5b" }}>
        {bars.map((height, index) => <div key={index} style={{ width: dimension * 0.055, height: dimension * height, borderRadius: dimension * 0.03, background: "#fff" }} />)}
      </div>
    </div>,
    { width: dimension, height: dimension },
  );
}