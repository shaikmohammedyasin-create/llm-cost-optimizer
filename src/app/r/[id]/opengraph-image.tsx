import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { getReport } from "@/lib/report-store";
import type { WorkloadResult } from "@/lib/types";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  const report = await getReport(id);
  const result = report?.result as WorkloadResult | undefined;
  const baseline = result ? `$${(result.baselineCents / 100).toFixed(2)}/mo` : "N/A";
  const optimised = result ? `$${(result.optimisedCents / 100).toFixed(2)}/mo` : "N/A";
  const savings = result ? `$${(result.savingsCents / 100).toFixed(2)}/mo` : "N/A";

  return new ImageResponse(
    (
      <div style={{ height: "100%", width: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#09090b", color: "white", padding: "56px", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: 2, color: "#34d399" }}>SQUEEZE</div>
          <div style={{ fontSize: 20, color: "#a1a1aa" }}>LLM Cost Optimizer</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ fontSize: 56, fontWeight: 700, lineHeight: 1.1 }}>{`Save ${savings}`}</div>
          <div style={{ fontSize: 28, color: "#d4d4d8" }}>{`Baseline ${baseline}  ->  Optimized ${optimised}`}</div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 20, color: "#a1a1aa" }}>
          <div>Deterministic estimate · verified pricing</div>
          <div>meterline.ai</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}