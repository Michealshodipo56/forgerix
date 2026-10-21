import { NextResponse } from "next/server";

import { listProviderModels } from "@/lib/listProviderModels";

export async function POST(request: Request) {
  let body: { apiKey?: unknown; provider?: unknown };
  try {
    body = (await request.json()) as { apiKey?: unknown; provider?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
  const provider = typeof body.provider === "string" ? body.provider : undefined;
  if (!apiKey || apiKey.length > 512) {
    return NextResponse.json(
      { error: "Provide an API key between 1 and 512 characters." },
      { status: 400 },
    );
  }

  const result = await listProviderModels(apiKey, provider);
  return NextResponse.json(result, {
    headers: { "Cache-Control": "no-store" },
  });
}
