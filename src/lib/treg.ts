const TREG_BASE = process.env.TREG_BASE_URL ?? "https://treg.to";

export class TregError extends Error {
  status: number;
  detail?: unknown;
  constructor(message: string, status: number, detail?: unknown) {
    super(message);
    this.name = "TregError";
    this.status = status;
    this.detail = detail;
  }
}

export function tregConfigured(): boolean {
  return Boolean(process.env.TREG_TOKEN);
}

interface TregCallOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
}

/**
 * Proxy a call through treg's `/call/` endpoint. The credential is injected
 * server-side by treg; we only forward the org token from the environment.
 */
export async function tregCall<T = unknown>(
  endpointId: string,
  { method = "POST", body, headers = {} }: TregCallOptions = {},
): Promise<T> {
  const token = process.env.TREG_TOKEN;
  if (!token) {
    throw new TregError(
      "TREG_TOKEN is not configured in this environment.",
      503,
    );
  }

  const res = await fetch(`${TREG_BASE}/call/${endpointId}`, {
    method,
    headers: {
      "X-Treg-Token": token,
      "Content-Type": "application/json",
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });

  const text = await res.text();
  let parsed: unknown;
  try {
    parsed = text ? JSON.parse(text) : null;
  } catch {
    parsed = text;
  }

  if (!res.ok) {
    const detail =
      parsed && typeof parsed === "object" && "detail" in parsed
        ? (parsed as { detail: unknown }).detail
        : parsed;
    throw new TregError(
      `treg call failed for ${endpointId} (HTTP ${res.status})`,
      res.status,
      detail,
    );
  }

  return parsed as T;
}

export interface KeywordRow {
  keyword: string;
  volume: number | null;
  cpc: number | null;
  difficulty: number | null;
  competition: number | null;
}

interface VolumeResponse {
  output?: {
    rows?: Array<{
      keyword: string;
      volume?: number;
      cpc?: number;
      difficulty?: number;
      competition?: number;
      is_data_found?: boolean;
    }>;
  };
}

/**
 * Live Google keyword volume via treg's routed endpoint. Prefers the cheaper
 * provider and caps per-call cost so a lookup stays well under a cent.
 */
export async function getKeywordVolume(
  keywords: string[],
  country = "us",
  language = "en",
): Promise<KeywordRow[]> {
  const data = await tregCall<VolumeResponse>("treg.google.keywords.volume", {
    method: "POST",
    body: { keywords, country, language },
    headers: {
      "X-Treg-Route-Prefer": "seranking",
      "X-Treg-Route-Max-Cost": "0.10",
    },
  });

  const rows = data.output?.rows ?? [];
  return rows.map((r) => ({
    keyword: r.keyword,
    volume: r.volume ?? null,
    cpc: r.cpc ?? null,
    difficulty: r.difficulty ?? null,
    competition: r.competition ?? null,
  }));
}
