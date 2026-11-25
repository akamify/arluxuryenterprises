import { NextRequest, NextResponse } from "next/server";

const warmupPaths = [
  "/api/site-settings",
  "/api/admin/banners/public",
  "/api/user/show-product?page=1&limit=1",
  "/api/user/show-product?limit=12",
  "/api/user/reviews?minRating=3&limit=40",
  "/api/user/nav-strip",
];

export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;

  const results = await Promise.allSettled(
    warmupPaths.map(async (path) => {
      const response = await fetch(`${origin}${path}`, { cache: "no-store" });
      return { path, ok: response.ok, status: response.status };
    }),
  );

  return NextResponse.json(
    {
      status: true,
      warmed: results.map((result, index) =>
        result.status === "fulfilled"
          ? result.value
          : { path: warmupPaths[index], ok: false, status: 0 },
      ),
    },
    {
      headers: {
        "cache-control": "no-store",
      },
    },
  );
}
