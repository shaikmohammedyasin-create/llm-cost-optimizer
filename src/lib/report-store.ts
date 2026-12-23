import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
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

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Report ids are UUIDs; reject anything else before it reaches REST or the filesystem. */
export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

const SUPABASE_TIMEOUT_MS = 5_000;

function hasDbEnv(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function localPath(): string {
  // Serverless filesystems are read-only outside the OS temp dir, so on Vercel
  // (or any ephemeral host) the JSON fallback lives in tmpdir. It is best-effort
  // only: real persistence requires the Supabase env vars.
  if (process.env.VERCEL) return path.join(tmpdir(), "squeeze-reports.json");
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

// Serialize read-modify-write cycles so concurrent creates cannot lose entries.
let localWriteQueue: Promise<void> = Promise.resolve();

function enqueueLocalWrite<T>(fn: () => Promise<T>): Promise<T> {
  const run = localWriteQueue.then(fn, fn);
  localWriteQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function writeLocal(reports: StoredReport[]): Promise<void> {
  const target = localPath();
  await mkdir(path.dirname(target), { recursive: true });
  // Write-then-rename so a crash mid-write can't leave a corrupt JSON store.
  const temp = `${target}.${process.pid}.${randomUUID()}.tmp`;
  await writeFile(temp, JSON.stringify(reports, null, 2), "utf8");
  await rename(temp, target);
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
    signal: AbortSignal.timeout(SUPABASE_TIMEOUT_MS),
  });
}

async function persistLocal(report: StoredReport): Promise<void> {
  try {
    await enqueueLocalWrite(async () => {
      const all = await readLocal();
      all.push(report);
      await writeLocal(all);
    });
  } catch (err) {
    // Never fail the API because the fallback store is unavailable: the user
    // still gets their computed estimate back.
    console.error("[report-store] local fallback write failed:", err instanceof Error ? ((err as NodeJS.ErrnoException).code ?? err.name) : "unknown error");
  }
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
    try {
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
      if (res.ok) return report;
      // Log status only: response bodies may echo row data back.
      console.error(`[report-store] Supabase insert failed with status ${res.status}; using local fallback.`);
    } catch (err) {
      console.error("[report-store] Supabase insert errored; using local fallback:", err instanceof Error ? err.name : "unknown error");
    }
    await persistLocal(report);
    return report;
  }

  await persistLocal(report);
  return report;
}

export async function getReport(id: string): Promise<StoredReport | null> {
  if (!isUuid(id)) return null;

  if (hasDbEnv()) {
    try {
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
      } else {
        console.error(`[report-store] Supabase read failed with status ${res.status}; using local fallback.`);
      }
    } catch (err) {
      console.error("[report-store] Supabase read errored; using local fallback:", err instanceof Error ? err.name : "unknown error");
    }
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
