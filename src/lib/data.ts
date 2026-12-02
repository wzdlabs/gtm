export const STAGES = [
  "Lead",
  "Qualified",
  "Demo",
  "Proposal",
  "Won",
] as const;

export type Stage = (typeof STAGES)[number];

export interface Lead {
  id: string;
  company: string;
  contact: string;
  stage: Stage;
  value: number;
  source: string;
  createdAt: string;
}

export interface Metrics {
  totalLeads: number;
  pipelineValue: number;
  wonValue: number;
  conversionRate: number;
  byStage: Record<Stage, { count: number; value: number }>;
}

// Persist the in-memory store across dev-server hot reloads so that data
// created through the API survives module re-evaluation.
const globalStore = globalThis as unknown as { __gtmLeads?: Lead[] };

function seed(): Lead[] {
  return [
    {
      id: "ld_1001",
      company: "Northwind Traders",
      contact: "Ava Chen",
      stage: "Qualified",
      value: 24000,
      source: "Inbound",
      createdAt: "2026-08-14T10:00:00.000Z",
    },
    {
      id: "ld_1002",
      company: "Contoso Cloud",
      contact: "Miguel Santos",
      stage: "Demo",
      value: 58000,
      source: "Outbound",
      createdAt: "2026-08-18T15:30:00.000Z",
    },
    {
      id: "ld_1003",
      company: "Fabrikam Retail",
      contact: "Priya Nair",
      stage: "Proposal",
      value: 91000,
      source: "Referral",
      createdAt: "2026-08-22T09:12:00.000Z",
    },
    {
      id: "ld_1004",
      company: "Tailspin Toys",
      contact: "Jonas Meyer",
      stage: "Won",
      value: 43000,
      source: "Event",
      createdAt: "2026-08-25T13:45:00.000Z",
    },
    {
      id: "ld_1005",
      company: "Adventure Works",
      contact: "Lena Kowalski",
      stage: "Lead",
      value: 15000,
      source: "Inbound",
      createdAt: "2026-08-29T08:05:00.000Z",
    },
  ];
}

function store(): Lead[] {
  if (!globalStore.__gtmLeads) {
    globalStore.__gtmLeads = seed();
  }
  return globalStore.__gtmLeads;
}

export function listLeads(): Lead[] {
  return [...store()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export interface NewLeadInput {
  company: string;
  contact: string;
  stage?: Stage;
  value?: number;
  source?: string;
}

export function addLead(input: NewLeadInput): Lead {
  const leads = store();
  const lead: Lead = {
    id: `ld_${Math.random().toString(36).slice(2, 8)}`,
    company: input.company.trim(),
    contact: input.contact.trim(),
    stage: input.stage && STAGES.includes(input.stage) ? input.stage : "Lead",
    value: Number.isFinite(input.value) ? Math.max(0, Number(input.value)) : 0,
    source: input.source?.trim() || "Inbound",
    createdAt: new Date().toISOString(),
  };
  leads.push(lead);
  return lead;
}

export function computeMetrics(leads: Lead[]): Metrics {
  const byStage = Object.fromEntries(
    STAGES.map((s) => [s, { count: 0, value: 0 }]),
  ) as Metrics["byStage"];

  for (const lead of leads) {
    byStage[lead.stage].count += 1;
    byStage[lead.stage].value += lead.value;
  }

  const pipelineValue = leads
    .filter((l) => l.stage !== "Won")
    .reduce((sum, l) => sum + l.value, 0);
  const wonValue = byStage.Won.value;
  const conversionRate = leads.length
    ? byStage.Won.count / leads.length
    : 0;

  return {
    totalLeads: leads.length,
    pipelineValue,
    wonValue,
    conversionRate,
    byStage,
  };
}
