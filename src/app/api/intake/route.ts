import { NextResponse } from "next/server";
import { runIntake } from "@/lib/intake-runner";
import { INTAKE_MAX_CHARS } from "@/lib/intake";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }
  const description = typeof (body as { description?: unknown })?.description === "string"
    ? ((body as { description: string }).description)
    : "";
  if (!description.trim()) {
    return NextResponse.json({ error: "description is required." }, { status: 400 });
  }
  if (description.length > INTAKE_MAX_CHARS) {
    return NextResponse.json({ error: `description must be <= ${INTAKE_MAX_CHARS} characters.` }, { status: 400 });
  }
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const result = await runIntake(description, ip);
  // Always 200: fallback is a supported UX path (manual form still works).
  return NextResponse.json(result, { status: 200 });
}
