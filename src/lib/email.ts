import { Resend } from "resend";

export async function sendReportEmail(params: {
  to: string;
  reportUrl: string;
  baselineCents: number;
  optimisedCents: number;
  savingsCents: number;
}): Promise<{ sent: boolean; reason?: string }> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "onboarding@resend.dev";
  if (!key) return { sent: false, reason: "Email sending is not configured." };
  try {
    const resend = new Resend(key);
    await resend.emails.send({
      from,
      to: params.to,
      subject: "Your Squeeze LLM cost report",
      html: `<div style="font-family:Inter,system-ui,sans-serif;line-height:1.5">
        <h2>Squeeze report</h2>
        <p>Baseline: $${(params.baselineCents / 100).toFixed(2)}/mo</p>
        <p>Optimized: $${(params.optimisedCents / 100).toFixed(2)}/mo</p>
        <p><strong>Estimated savings: $${(params.savingsCents / 100).toFixed(2)}/mo</strong></p>
        <p><a href="${params.reportUrl}">Open your shareable report</a></p>
        <p style="color:#666;font-size:12px">Deterministic estimate. Verify against your real provider bills.</p>
      </div>`,
    });
    return { sent: true };
  } catch (err) {
    console.error("[email] send failed:", err);
    return { sent: false, reason: "Email sending failed. Your share link still works." };
  }
}
