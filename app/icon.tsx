import { ImageResponse } from "next/og";

const ICON_SIZES = [192, 512] as const;

export function generateImageMetadata() {
  return ICON_SIZES.map((dimension) => ({
    id: String(dimension),
    size: { width: dimension, height: dimension },
    contentType: "image/png",
    alt: "The Movies Club",
  }));
}

export default async function Icon({
  id,
}: {
  id: Promise<string | number>;
}) {
  const resolvedId = Number(await id);
  const dimension =
    Number.isFinite(resolvedId) && resolvedId > 0 ? resolvedId : 512;

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#0b0b0f",
      }}
    >
      <div
        style={{
          width: "72%",
          height: "62%",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          borderRadius: dimension * 0.1,
          background: "#f5c518",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "25%",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-around",
            overflow: "hidden",
            background: "#f5c518",
          }}
        >
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              style={{
                width: "20%",
                height: "170%",
                background: "#0b0f13",
                transform: "rotate(35deg)",
              }}
            />
          ))}
        </div>
        <div
          style={{
            flex: 1,
            width: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              width: 0,
              height: 0,
              borderTop: `${dimension * 0.12}px solid transparent`,
              borderBottom: `${dimension * 0.12}px solid transparent`,
              borderLeft: `${dimension * 0.2}px solid #0b0f13`,
            }}
          />
        </div>
      </div>
    </div>,
    {
      width: dimension,
      height: dimension,
    }
  );
}