import { NextResponse } from "next/server";
import { addLead, computeMetrics, listLeads, STAGES, type Stage } from "@/lib/data";

export const dynamic = "force-dynamic";

export function GET() {
  const leads = listLeads();
  return NextResponse.json({ leads, metrics: computeMetrics(leads), stages: STAGES });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "invalid_json", message: "Request body must be JSON." },
      { status: 400 },
    );
  }

  const input = body as {
    company?: string;
    contact?: string;
    stage?: Stage;
    value?: number;
    source?: string;
  };

  if (!input.company?.trim() || !input.contact?.trim()) {
    return NextResponse.json(
      { error: "missing_fields", message: "company and contact are required." },
      { status: 400 },
    );
  }

  const lead = addLead({
    company: input.company,
    contact: input.contact,
    stage: input.stage,
    value: Number(input.value),
    source: input.source,
  });

  const leads = listLeads();
  return NextResponse.json(
    { lead, leads, metrics: computeMetrics(leads) },
    { status: 201 },
  );
}
