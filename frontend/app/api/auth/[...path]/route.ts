import { NextRequest, NextResponse } from "next/server";

const backendBase =
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://jeevan-wellness.onrender.com";

const fallbackBackends = [
  "https://jeevan-wellness.onrender.com",
];

const isLocalHost = (value: string) => /^(localhost|127\.0\.0\.1|0\.0\.0\.0)$/i.test(value);

const normalizeBase = (raw: string, requestHost: string) => {
  const trimmed = raw.trim();
  if (!trimmed) return trimmed;
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^(localhost|127\.0\.0\.1|0\.0\.0\.0)/i.test(trimmed)
      ? `http://${trimmed}`
      : `https://${trimmed}`;

  try {
    const url = new URL(withProtocol);
    if (isLocalHost(url.hostname) && !isLocalHost(requestHost)) {
      return fallbackBackends[0];
    }
    url.pathname = url.pathname.replace(/\/api\/auth\/?$/i, "").replace(/\/api\/?$/i, "");
    return url.toString().replace(/\/$/, "");
  } catch {
    return withProtocol.replace(/\/api\/auth\/?$/i, "").replace(/\/api\/?$/i, "").replace(/\/$/, "");
  }
};

const backendCandidates = (requestHost: string) => {
  const primary = normalizeBase(backendBase, requestHost);
  const candidates = [primary];

  for (const fallback of fallbackBackends) {
    const normalizedFallback = normalizeBase(fallback, requestHost);
    if (normalizedFallback && !candidates.includes(normalizedFallback)) {
      candidates.push(normalizedFallback);
    }
  }

  return candidates;
};

const buildHeaders = (res: Response) => {
  const headers = new Headers();
  const contentType = res.headers.get("content-type");
  const setCookie = res.headers.get("set-cookie");
  const cacheControl = res.headers.get("cache-control");
  if (contentType) headers.set("content-type", contentType);
  if (cacheControl) headers.set("cache-control", cacheControl);
  if (setCookie) headers.set("set-cookie", setCookie);
  return headers;
};

async function proxy(req: NextRequest, context: { params: Promise<{ path: string[] }> }) {
  const { path = [] } = await context.params;
  const joined = path.join("/");
  const body =
    req.method !== "GET" && req.method !== "HEAD"
      ? await req.arrayBuffer()
      : undefined;
  const init: RequestInit & { duplex?: "half" } = {
    method: req.method,
    headers: Object.fromEntries(
      Array.from(req.headers.entries()).filter(
        ([key]) =>
          ![
            "host",
            "content-length",
            "accept-encoding",
            "connection",
            "upgrade",
            "keep-alive",
            "transfer-encoding",
            "te",
            "trailer",
            "proxy-connection",
          ].includes(key.toLowerCase())
      )
    ),
    redirect: "manual",
    cache: "no-store",
  };
  if (body) {
    init.body = body;
    init.duplex = "half";
  }
  let lastError: unknown = null;
  try {
    for (const backendRoot of backendCandidates(req.nextUrl.hostname)) {
      const url = `${backendRoot}/api/auth/${joined}${req.nextUrl.search || ""}`;
      try {
        const res = await fetch(url, init);
        const buffer = await res.arrayBuffer();
        return new Response(buffer, {
          status: res.status,
          headers: buildHeaders(res),
        });
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError instanceof Error ? lastError : new Error("fetch failed");
  } catch (error: any) {
    return NextResponse.json(
      { status: false, message: `Auth upstream unreachable: ${error.message}` },
      { status: 502 }
    );
  }
}

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  return proxy(req, ctx);
}

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> },
) {
  return proxy(req, ctx);
}
