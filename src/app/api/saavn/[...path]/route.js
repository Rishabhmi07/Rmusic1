import { NextResponse } from "next/server";

const SAAVN_BASE =
  (process.env.NEXT_PUBLIC_SAAVN_API || "").trim() ||
  "https://jiosaavn-api.mishra939rishu-d09.workers.dev";

export async function GET(request, context) {
  try {
    const resolvedParams = await context.params;
    const pathSegments = resolvedParams?.path || [];
    const safePath = pathSegments
      .map((s) => encodeURIComponent(s))
      .join("/");

    const url = new URL(request.url);
    const search = url.search || "";
    const targetUrl = `${SAAVN_BASE.replace(/\/$/, "")}/api/${safePath}${search}`;

    const upstream = await fetch(targetUrl, {
      headers: {
        Accept: "application/json",
      },
      next: { revalidate: 300 },
    });

    const data = await upstream.json();
    return NextResponse.json(data, { status: upstream.status });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        message: error?.message || "Failed to fetch from JioSaavn API",
        data: null,
      },
      { status: 502 }
    );
  }
}
