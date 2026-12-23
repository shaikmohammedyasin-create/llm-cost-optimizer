import { ImageResponse } from "next/og";

export const alt = "Squeeze — LLM Cost Optimizer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#09090b",
          color: "white",
          padding: "56px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: 2, color: "#34d399" }}>SQUEEZE</div>
          <div style={{ fontSize: 20, color: "#a1a1aa" }}>LLM Cost Optimizer</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ fontSize: 56, fontWeight: 700, lineHeight: 1.1 }}>
            See where your LLM spend is leaking.
          </div>
          <div style={{ fontSize: 28, color: "#d4d4d8" }}>
            Deterministic estimates · model downgrade, routing, caching, batching
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 20, color: "#a1a1aa" }}>
          <div>No LLM in the pricing math · verified pricing sources</div>
          <div>meterline.ai</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
