import { NextResponse } from "next/server";
import { getReport, isUuid, toPublicReport } from "@/lib/report-store";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!isUuid(id)) return NextResponse.json({ error: "Invalid report id." }, { status: 400 });
  const report = await getReport(id);
  if (!report) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ report: toPublicReport(report) });
}