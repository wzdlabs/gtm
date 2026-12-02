"use client";

import { useEffect, useMemo, useState } from "react";
import type { Lead, Metrics, Stage } from "@/lib/data";
import type { KeywordRow } from "@/lib/treg";

const STAGE_COLORS: Record<string, string> = {
  Lead: "bg-slate-400",
  Qualified: "bg-sky-400",
  Demo: "bg-violet-400",
  Proposal: "bg-amber-400",
  Won: "bg-emerald-400",
};

function money(n: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
}

function num(n: number | null): string {
  return n === null ? "—" : new Intl.NumberFormat("en-US").format(n);
}

interface LeadsResponse {
  leads: Lead[];
  metrics: Metrics;
  stages: Stage[];
}

export default function Dashboard({ tregEnabled }: { tregEnabled: boolean }) {
  const [data, setData] = useState<LeadsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/leads")
      .then((r) => r.json())
      .then((d: LeadsResponse) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <Header tregEnabled={tregEnabled} />

      {loading || !data ? (
        <div className="mt-16 text-center text-slate-400">Loading pipeline…</div>
      ) : (
        <>
          <MetricGrid metrics={data.metrics} />
          <div className="mt-6 grid gap-6 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <Funnel metrics={data.metrics} stages={data.stages} />
            </div>
            <div className="lg:col-span-2">
              <AddLead
                stages={data.stages}
                onAdded={(d) =>
                  setData((prev) => (prev ? { ...prev, ...d } : prev))
                }
              />
            </div>
          </div>
          <LeadsTable leads={data.leads} />
        </>
      )}

      <KeywordResearch tregEnabled={tregEnabled} />

      <footer className="mt-12 border-t border-white/10 pt-6 text-center text-xs text-slate-500">
        GTM Console · wzdlabs · live keyword data via{" "}
        <span className="font-mono text-slate-400">treg</span>
      </footer>
    </div>
  );
}

function Header({ tregEnabled }: { tregEnabled: boolean }) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-sky-400 to-violet-500 font-bold text-slate-950 shadow-lg shadow-sky-500/20">
          GT
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">GTM Console</h1>
          <p className="text-sm text-slate-400">
            Go-to-market pipeline & market intelligence
          </p>
        </div>
      </div>
      <span
        className={`inline-flex items-center gap-2 self-start rounded-full px-3 py-1.5 text-xs font-medium ring-1 ${
          tregEnabled
            ? "bg-emerald-500/10 text-emerald-300 ring-emerald-500/30"
            : "bg-amber-500/10 text-amber-300 ring-amber-500/30"
        }`}
      >
        <span
          className={`h-2 w-2 rounded-full ${
            tregEnabled ? "bg-emerald-400" : "bg-amber-400"
          }`}
        />
        treg {tregEnabled ? "connected" : "not configured"}
      </span>
    </header>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur">
      {children}
    </div>
  );
}

function MetricGrid({ metrics }: { metrics: Metrics }) {
  const items = [
    { label: "Open pipeline", value: money(metrics.pipelineValue) },
    { label: "Closed won", value: money(metrics.wonValue) },
    { label: "Total leads", value: String(metrics.totalLeads) },
    {
      label: "Win rate",
      value: `${(metrics.conversionRate * 100).toFixed(0)}%`,
    },
  ];
  return (
    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((it) => (
        <Card key={it.label}>
          <div className="text-sm text-slate-400">{it.label}</div>
          <div className="mt-2 text-2xl font-semibold tracking-tight">
            {it.value}
          </div>
        </Card>
      ))}
    </div>
  );
}

function Funnel({ metrics, stages }: { metrics: Metrics; stages: Stage[] }) {
  const max = Math.max(1, ...stages.map((s) => metrics.byStage[s].count));
  return (
    <Card>
      <h2 className="text-sm font-semibold text-slate-300">Pipeline by stage</h2>
      <div className="mt-4 space-y-3">
        {stages.map((s) => {
          const cell = metrics.byStage[s];
          return (
            <div key={s} className="flex items-center gap-3">
              <div className="w-20 shrink-0 text-sm text-slate-400">{s}</div>
              <div className="h-6 flex-1 overflow-hidden rounded-md bg-white/5">
                <div
                  className={`h-full ${STAGE_COLORS[s] ?? "bg-slate-400"}`}
                  style={{ width: `${(cell.count / max) * 100}%` }}
                />
              </div>
              <div className="w-24 shrink-0 text-right text-sm tabular-nums text-slate-300">
                {cell.count} · {money(cell.value)}
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function AddLead({
  stages,
  onAdded,
}: {
  stages: Stage[];
  onAdded: (d: { leads: Lead[]; metrics: Metrics }) => void;
}) {
  const [company, setCompany] = useState("");
  const [contact, setContact] = useState("");
  const [stage, setStage] = useState<Stage>(stages[0]);
  const [value, setValue] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company,
          contact,
          stage,
          value: Number(value) || 0,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        onAdded({ leads: d.leads, metrics: d.metrics });
        setCompany("");
        setContact("");
        setValue("");
      }
    } finally {
      setSaving(false);
    }
  }

  const inputCls =
    "w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none placeholder:text-slate-500 focus:border-sky-400/60 focus:ring-1 focus:ring-sky-400/40";

  return (
    <Card>
      <h2 className="text-sm font-semibold text-slate-300">Add a lead</h2>
      <form onSubmit={submit} className="mt-4 space-y-3">
        <input
          className={inputCls}
          placeholder="Company"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          required
        />
        <input
          className={inputCls}
          placeholder="Contact name"
          value={contact}
          onChange={(e) => setContact(e.target.value)}
          required
        />
        <div className="flex gap-3">
          <select
            className={inputCls}
            value={stage}
            onChange={(e) => setStage(e.target.value as Stage)}
          >
            {stages.map((s) => (
              <option key={s} value={s} className="bg-slate-900">
                {s}
              </option>
            ))}
          </select>
          <input
            className={inputCls}
            placeholder="Value ($)"
            inputMode="numeric"
            value={value}
            onChange={(e) => setValue(e.target.value.replace(/[^0-9]/g, ""))}
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-lg bg-gradient-to-r from-sky-500 to-violet-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-500/20 transition hover:opacity-90 disabled:opacity-50"
        >
          {saving ? "Adding…" : "Add lead"}
        </button>
      </form>
    </Card>
  );
}

function LeadsTable({ leads }: { leads: Lead[] }) {
  return (
    <div className="mt-6">
      <Card>
        <h2 className="text-sm font-semibold text-slate-300">Recent leads</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="pb-2 pr-4 font-medium">Company</th>
                <th className="pb-2 pr-4 font-medium">Contact</th>
                <th className="pb-2 pr-4 font-medium">Stage</th>
                <th className="pb-2 pr-4 font-medium">Source</th>
                <th className="pb-2 text-right font-medium">Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {leads.map((l) => (
                <tr key={l.id}>
                  <td className="py-2.5 pr-4 font-medium text-slate-200">
                    {l.company}
                  </td>
                  <td className="py-2.5 pr-4 text-slate-400">{l.contact}</td>
                  <td className="py-2.5 pr-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-2 py-0.5 text-xs text-slate-300">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          STAGE_COLORS[l.stage] ?? "bg-slate-400"
                        }`}
                      />
                      {l.stage}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 text-slate-400">{l.source}</td>
                  <td className="py-2.5 text-right tabular-nums text-slate-200">
                    {money(l.value)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function KeywordResearch({ tregEnabled }: { tregEnabled: boolean }) {
  const [input, setInput] = useState(
    "go to market strategy, product led growth, sales automation software",
  );
  const [rows, setRows] = useState<KeywordRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const keywords = useMemo(
    () =>
      input
        .split(/[\n,]/)
        .map((s) => s.trim())
        .filter(Boolean),
    [input],
  );

  async function run() {
    setLoading(true);
    setError(null);
    setRows(null);
    try {
      const res = await fetch("/api/keywords", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keywords }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.message ?? "Request failed");
      } else {
        setRows(d.rows as KeywordRow[]);
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mt-10">
      <div className="rounded-2xl border border-white/10 bg-gradient-to-br from-white/[0.05] to-transparent p-6">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold">Live keyword research</h2>
          <span className="rounded-full bg-sky-500/10 px-2 py-0.5 text-xs font-medium text-sky-300 ring-1 ring-sky-500/30">
            powered by treg
          </span>
        </div>
        <p className="mt-1 text-sm text-slate-400">
          Real Google search volume, CPC and difficulty — fetched live through
          the treg tool catalog.
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm outline-none placeholder:text-slate-500 focus:border-sky-400/60 focus:ring-1 focus:ring-sky-400/40"
            placeholder="Comma-separated keywords"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button
            onClick={run}
            disabled={loading || !tregEnabled || keywords.length === 0}
            className="rounded-lg bg-gradient-to-r from-sky-500 to-violet-500 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-500/20 transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Fetching…" : "Fetch volume"}
          </button>
        </div>

        {!tregEnabled && (
          <p className="mt-3 text-sm text-amber-300">
            treg is not configured — set the TREG_TOKEN secret to enable live
            data.
          </p>
        )}
        {error && <p className="mt-3 text-sm text-rose-300">{error}</p>}

        {rows && rows.length > 0 && (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="pb-2 pr-4 font-medium">Keyword</th>
                  <th className="pb-2 pr-4 text-right font-medium">Volume/mo</th>
                  <th className="pb-2 pr-4 text-right font-medium">CPC</th>
                  <th className="pb-2 text-right font-medium">Difficulty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {rows.map((r) => (
                  <tr key={r.keyword}>
                    <td className="py-2.5 pr-4 font-medium text-slate-200">
                      {r.keyword}
                    </td>
                    <td className="py-2.5 pr-4 text-right tabular-nums text-sky-300">
                      {num(r.volume)}
                    </td>
                    <td className="py-2.5 pr-4 text-right tabular-nums text-slate-300">
                      {r.cpc === null ? "—" : money(r.cpc)}
                    </td>
                    <td className="py-2.5 text-right tabular-nums text-slate-300">
                      {num(r.difficulty)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
