import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "The Movies Club — Movies, Anime, K-Dramas and Cartoons";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          alignItems: "center",
          background:
            "radial-gradient(ellipse at 78% 18%, rgba(218,166,33,.22), transparent 34%), linear-gradient(135deg, #050607 0%, #101216 58%, #070809 100%)",
          color: "#ffffff",
          display: "flex",
          flexDirection: "column",
          height: "100%",
          justifyContent: "center",
          padding: "72px 88px",
          width: "100%",
        }}
      >
        <div style={{ alignItems: "center", display: "flex", gap: 20 }}>
          <div
            style={{
              alignItems: "center",
              border: "3px solid #e8b72e",
              borderRadius: 22,
              color: "#e8b72e",
              display: "flex",
              fontSize: 54,
              fontWeight: 900,
              height: 100,
              justifyContent: "center",
              width: 100,
            }}
          >
            MC
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: 5, color: "#e8b72e" }}>THE</div>
            <div style={{ fontSize: 66, fontWeight: 900, letterSpacing: -2, lineHeight: 1 }}>MOVIES CLUB</div>
          </div>
        </div>
        <div style={{ color: "#f5f5f5", fontSize: 31, fontWeight: 600, marginTop: 48 }}>
          Discover Movies, Anime, K-Dramas & Cartoons
        </div>
        <div style={{ background: "#e8b72e", borderRadius: 99, height: 7, marginTop: 34, width: 170 }} />
        <div style={{ color: "#a7a9ad", fontSize: 22, letterSpacing: 2, marginTop: 24 }}>
          EXPLORE THE CATALOG
        </div>
      </div>
    ),
    { ...size },
  );
}
