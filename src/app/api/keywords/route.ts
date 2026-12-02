import { NextResponse } from "next/server";
import { getKeywordVolume, tregConfigured, TregError } from "@/lib/treg";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!tregConfigured()) {
    return NextResponse.json(
      {
        error: "treg_not_configured",
        message:
          "TREG_TOKEN is not set. Add it as an environment secret to enable live keyword data.",
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalid_json", message: "Request body must be JSON." },
      { status: 400 },
    );
  }

  const raw = (body as { keywords?: unknown })?.keywords;
  const keywords = Array.isArray(raw)
    ? raw.map(String).map((s) => s.trim()).filter(Boolean)
    : typeof raw === "string"
      ? raw
          .split(/[\n,]/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

  if (keywords.length === 0) {
    return NextResponse.json(
      { error: "no_keywords", message: "Provide at least one keyword." },
      { status: 400 },
    );
  }

  if (keywords.length > 10) {
    return NextResponse.json(
      { error: "too_many", message: "Limit to 10 keywords per request." },
      { status: 400 },
    );
  }

  try {
    const rows = await getKeywordVolume(keywords);
    return NextResponse.json({ rows, count: rows.length });
  } catch (err) {
    if (err instanceof TregError) {
      return NextResponse.json(
        { error: "treg_error", message: err.message, detail: err.detail },
        { status: err.status },
      );
    }
    return NextResponse.json(
      { error: "unknown", message: (err as Error).message },
      { status: 500 },
    );
  }
}
