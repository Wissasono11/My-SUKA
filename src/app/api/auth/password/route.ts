import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const apiOrigin = (process.env.API_INTERNAL_URL ?? process.env.API_ORIGIN ?? "http://127.0.0.1:8000").replace(/\/+$/, "");
  let body: unknown;

  const contentLength = Number(request.headers.get("content-length") ?? "0");
  if (contentLength > 2048) {
    return NextResponse.json({ error: "invalid_request" }, { status: 413, headers: { "Cache-Control": "no-store" } });
  }

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_request" }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }

  try {
    const upstream = await fetch(`${apiOrigin}/api/sso/password`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Origin": request.headers.get("origin") ?? "",
        "X-Forwarded-For": request.headers.get("x-forwarded-for") ?? "",
        "X-Real-IP": request.headers.get("x-real-ip") ?? "",
        "Sec-Fetch-Site": request.headers.get("sec-fetch-site") ?? "",
      },
      body: JSON.stringify(body),
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(7000),
    });

    const headers = new Headers({ "Cache-Control": "no-store", "Content-Type": "application/json" });
    const setCookie = upstream.headers.get("set-cookie");
    if (setCookie) headers.set("Set-Cookie", setCookie);
    const responseBody = await upstream.text();
    return new NextResponse(responseBody, { status: upstream.status, headers });
  } catch {
    return NextResponse.json({ error: "identity_unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
