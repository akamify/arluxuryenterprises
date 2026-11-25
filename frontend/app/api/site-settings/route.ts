import { NextResponse } from "next/server";
import { proxyPublicGetWithCache } from "../_utils/proxyCache";

const rawBase =
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://jeevan-wellness.onrender.com";

const normalizeBase = (raw: string) => {
  const trimmed = raw.trim();
  if (!trimmed) return trimmed;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^(localhost|127\.0\.0\.1|0\.0\.0\.0)/i.test(trimmed)) return `http://${trimmed}`;
  return `https://${trimmed}`;
};

export async function GET() {
  const target = `${normalizeBase(rawBase).replace(/\/$/, "")}/admin/settings/public`;
  try {
    return proxyPublicGetWithCache(
      "site-settings",
      target,
      { method: "GET" },
      async () =>
        NextResponse.json(
          { status: false, message: "Settings upstream unreachable" },
          { status: 502, headers: { "cache-control": "no-store" } },
        ),
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Settings upstream unreachable";
    return NextResponse.json(
      { status: false, message: `Settings upstream unreachable: ${message}` },
      { status: 502, headers: { "cache-control": "no-store" } },
    );
  }
}
