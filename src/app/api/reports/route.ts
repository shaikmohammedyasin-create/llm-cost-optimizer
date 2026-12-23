import { NextResponse } from "next/server";
import { z } from "zod";
import { WorkloadInputSchema } from "@/lib/schemas";
import { computeWorkload } from "@/lib/cost-engine";
import { createReport, dbMode, toPublicReport } from "@/lib/report-store";
import { sendReportEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";

const BodySchema = WorkloadInputSchema.extend({
  email: z.string().email().optional().or(z.literal("")),
  companyName: z.string().max(120).optional().or(z.literal("")),
  role: z.string().max(120).optional().or(z.literal("")),
  monthlySpendBand: z.enum(["under_100", "100_1000", "1000_10000", "10000_plus"]).optional().or(z.literal("")),
});

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const limit = rateLimit(`reports:${ip}`, 10, 60_000);
  if (!limit.ok) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a minute and try again." },
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const parsed = BodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload.", issues: parsed.error.flatten() }, { status: 400 });
  }
  const { email, companyName, role, monthlySpendBand, ...workload } = parsed.data;

  let result;
  try {
    result = computeWorkload(workload.lines, workload.settings);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Computation failed." }, { status: 400 });
  }

  const report = await createReport({
    email: email || null,
    companyName: companyName || null,
    role: role || null,
    monthlySpendBand: monthlySpendBand || null,
    workload,
    result,
    notes: [],
  });

  const base = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
  const reportUrl = `${base}/r/${report.id}`;

  let emailStatus: { sent: boolean; reason?: string } = { sent: false, reason: "No email provided" };
  if (email) {
    emailStatus = await sendReportEmail({
      to: email,
      reportUrl,
      baselineCents: result.baselineCents,
      optimisedCents: result.optimisedCents,
      savingsCents: result.savingsCents,
    });
  }

  return NextResponse.json({
    report: toPublicReport(report),
    reportUrl,
    email: emailStatus,
    storage: dbMode(),
  });
}
