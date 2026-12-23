import { Resend } from "resend";

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** Escape untrusted text before interpolating it into an HTML email body. */
export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch] ?? ch);
}

function money(cents: number): string {
  // Numbers only: never let a non-finite value render as "NaN" or "Infinity".
  const safe = Number.isFinite(cents) ? cents / 100 : 0;
  return `$${safe.toFixed(2)}`;
}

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
    const reportUrl = escapeHtml(params.reportUrl);
    await resend.emails.send({
      from,
      to: params.to,
      subject: "Your Squeeze LLM cost report",
      html: `<div style="font-family:Inter,system-ui,sans-serif;line-height:1.5">
        <h2>Squeeze report</h2>
        <p>Baseline: ${money(params.baselineCents)}/mo</p>
        <p>Optimized: ${money(params.optimisedCents)}/mo</p>
        <p><strong>Estimated savings: ${money(params.savingsCents)}/mo</strong></p>
        <p><a href="${reportUrl}">Open your shareable report</a></p>
        <p style="color:#666;font-size:12px">Deterministic estimate. Verify against your real provider bills.</p>
      </div>`,
    });
    return { sent: true };
  } catch (err) {
    console.error("[email] send failed:", err);
    return { sent: false, reason: "Email sending failed. Your share link still works." };
  }
}
