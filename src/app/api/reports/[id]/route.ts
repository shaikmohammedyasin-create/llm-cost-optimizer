import { NextResponse } from "next/server";
import { getReport, toPublicReport } from "@/lib/report-store";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const report = await getReport(id);
  if (!report) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ report: toPublicReport(report) });
}