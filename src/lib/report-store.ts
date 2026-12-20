import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export type StoredReport = {
  id: string;
  createdAt: string;
  email?: string | null;
  companyName?: string | null;
  role?: string | null;
  monthlySpendBand?: string | null;
  workload: unknown;
  result: unknown;
  notes?: string[];
};

export type PublicReport = Omit<StoredReport, "email" | "companyName" | "role" | "monthlySpendBand">;

function hasDbEnv(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function localPath(): string {
  return path.join(process.cwd(), ".data", "reports.json");
}

async function readLocal(): Promise<StoredReport[]> {
  try {
    const raw = await readFile(localPath(), "utf8");
    const data = JSON.parse(raw) as StoredReport[];
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

async function writeLocal(reports: StoredReport[]): Promise<void> {
  await mkdir(path.dirname(localPath()), { recursive: true });
  await writeFile(localPath(), JSON.stringify(reports, null, 2), "utf8");
}

async function supabaseFetch(pathname: string, init?: RequestInit): Promise<Response> {
  const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}${pathname}`;
  return fetch(url, {
    ...init,
    headers: {
      apikey: process.env.SUPABASE_SERVICE_ROLE_KEY!,
      Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY!}`,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });
}

export async function createReport(input: Omit<StoredReport, "id" | "createdAt">): Promise<StoredReport> {
  const report: StoredReport = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    email: input.email ?? null,
    companyName: input.companyName ?? null,
    role: input.role ?? null,
    monthlySpendBand: input.monthlySpendBand ?? null,
    workload: input.workload,
    result: input.result,
    notes: input.notes ?? [],
  };

  if (hasDbEnv()) {
    const res = await supabaseFetch("/rest/v1/reports", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        id: report.id,
        created_at: report.createdAt,
        email: report.email,
        company_name: report.companyName,
        role: report.role,
        monthly_spend_band: report.monthlySpendBand,
        workload: report.workload,
        result: report.result,
        notes: report.notes,
      }),
    });
    if (!res.ok) {
      // Safe fallback to local store if DB call fails in dev.
      const all = await readLocal();
      all.push(report);
      await writeLocal(all);
      return report;
    }
    return report;
  }

  const all = await readLocal();
  all.push(report);
  await writeLocal(all);
  return report;
}

export async function getReport(id: string): Promise<StoredReport | null> {
  if (hasDbEnv()) {
    const res = await supabaseFetch(`/rest/v1/reports?id=eq.${encodeURIComponent(id)}&select=*`);
    if (res.ok) {
      const rows = (await res.json()) as Array<Record<string, unknown>>;
      const row = rows[0];
      if (row) {
        return {
          id: String(row.id),
          createdAt: String(row.created_at),
          email: (row.email as string | null) ?? null,
          companyName: (row.company_name as string | null) ?? null,
          role: (row.role as string | null) ?? null,
          monthlySpendBand: (row.monthly_spend_band as string | null) ?? null,
          workload: row.workload,
          result: row.result,
          notes: (row.notes as string[]) ?? [],
        };
      }
    }
    // fall through to local fallback
  }
  const all = await readLocal();
  return all.find((r) => r.id === id) ?? null;
}

export function toPublicReport(report: StoredReport): PublicReport {
  const { email: _email, companyName: _companyName, role: _role, monthlySpendBand: _band, ...rest } = report;
  void _email;
  void _companyName;
  void _role;
  void _band;
  return rest;
}

export function dbMode(): "supabase" | "local" {
  return hasDbEnv() ? "supabase" : "local";
}
