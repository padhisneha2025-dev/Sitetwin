import type React from "react";
import { useState } from "react";
import { toolsApi, type MetaOptions, type PlannerResult, type ValuationResult } from "../api/client";
import { FindingPanel } from "../components/FindingPanel";
import GlassPanel from "../components/GlassPanel";
import KpiCard from "../components/KpiCard";

export function PlannerPage({ meta, projectId }: { meta: MetaOptions; projectId?: string }) {
  const [area, setArea] = useState<number>(Number(meta.planner_defaults.area_sqft));
  const [floors, setFloors] = useState<number>(Number(meta.planner_defaults.floors));
  const [tier, setTier] = useState<string>(String(meta.planner_defaults.quality_tier));
  const [buildingType, setBuildingType] = useState<string>(String(meta.planner_defaults.building_type));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PlannerResult | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      setResult(await toolsApi.planner({ area_sqft: area, floors, quality_tier: tier, building_type: buildingType }, projectId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Planner request failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <GlassPanel title="1. Construction Planner" subtitle={`Config v${meta.config_version} · Deterministic material & baseline cost`}>
        <form onSubmit={submit} className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <label className="text-xs space-y-1">
            <span style={{ color: "var(--st-text-muted)" }}>Area (sq ft)</span>
            <input type="number" min={1} max={100000} value={area} onChange={(e) => setArea(Number(e.target.value))} className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-sm tabular-nums" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
          </label>
          <label className="text-xs space-y-1">
            <span style={{ color: "var(--st-text-muted)" }}>Floors</span>
            <input type="number" min={1} max={50} value={floors} onChange={(e) => setFloors(Number(e.target.value))} className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-sm tabular-nums" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
          </label>
          <label className="text-xs space-y-1">
            <span style={{ color: "var(--st-text-muted)" }}>Quality Tier</span>
            <select value={tier} onChange={(e) => setTier(e.target.value)} className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-sm" style={{ backgroundColor: "var(--st-bg-elevated)" }}>
              {meta.quality_tiers.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <label className="text-xs space-y-1">
            <span style={{ color: "var(--st-text-muted)" }}>Building Type</span>
            <select value={buildingType} onChange={(e) => setBuildingType(e.target.value)} className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-sm" style={{ backgroundColor: "var(--st-bg-elevated)" }}>
              {meta.building_types.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </label>
          <button type="submit" disabled={loading} className="rounded-lg py-2 px-4 text-sm font-semibold" style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}>
            {loading ? "Computing..." : "Calculate Plan"}
          </button>
        </form>
        {error && <p role="alert" className="mt-3 text-xs" style={{ color: "var(--st-danger)" }}>{error}</p>}
      </GlassPanel>

      {result && (
        <GlassPanel title="Material & Cost Breakdown" subtitle={result.disclaimer}>
          <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <KpiCard label="Built-up" value={result.total_built_up_sqft} unit="sqft" emptyHint="" status="ok" />
            <KpiCard label="Cement" value={result.cement_bags} unit="bags" emptyHint="" />
            <KpiCard label="Steel" value={result.steel_kg} unit="kg" emptyHint="" />
            <KpiCard label="Sand" value={result.sand_cft} unit="cft" emptyHint="" />
            <KpiCard label="Aggregate" value={result.aggregate_cft} unit="cft" emptyHint="" />
            <KpiCard label="Est. Cost" value={result.estimated_cost_inr.toLocaleString("en-IN")} unit="INR" emptyHint="" status="warn" />
          </div>
          <FindingPanel finding={result.finding} />
        </GlassPanel>
      )}
    </div>
  );
}

export function ValuationPage({ meta, projectId, defaultLocation }: { meta: MetaOptions; projectId?: string; defaultLocation: string }) {
  const [location, setLocation] = useState(defaultLocation || meta.valuation_locations[0] || "");
  const [area, setArea] = useState<number>(Number(meta.planner_defaults.area_sqft));
  const [age, setAge] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ValuationResult | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      setResult(await toolsApi.valuation({ location, area_sqft: area, age_years: age }, projectId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Valuation request failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <GlassPanel title="2. Property Valuation" subtitle={`Seeded SQLite rates (${meta.valuation_locations.join(", ") || "none"}) · Honest INSUFFICIENT_DATA on unrated cities`}>
        <form onSubmit={submit} className="grid sm:grid-cols-4 gap-3 items-end">
          <label className="text-xs space-y-1">
            <span style={{ color: "var(--st-text-muted)" }}>City / Location</span>
            <input list="rated-cities" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Type or pick city" className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-sm" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
            <datalist id="rated-cities">
              {meta.valuation_locations.map((loc) => <option key={loc} value={loc} />)}
            </datalist>
          </label>
          <label className="text-xs space-y-1">
            <span style={{ color: "var(--st-text-muted)" }}>Area (sq ft)</span>
            <input type="number" min={1} max={100000} value={area} onChange={(e) => setArea(Number(e.target.value))} className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-sm tabular-nums" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
          </label>
          <label className="text-xs space-y-1">
            <span style={{ color: "var(--st-text-muted)" }}>Building Age (yrs)</span>
            <input type="number" min={0} max={150} value={age} onChange={(e) => setAge(Number(e.target.value))} className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-sm tabular-nums" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
          </label>
          <button type="submit" disabled={loading} className="rounded-lg py-2 px-4 text-sm font-semibold" style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}>
            {loading ? "Checking..." : "Estimate Valuation"}
          </button>
        </form>
        {error && <p role="alert" className="mt-3 text-xs" style={{ color: "var(--st-danger)" }}>{error}</p>}
      </GlassPanel>

      {result && (
        <GlassPanel title={`Valuation Result — ${result.location}`} subtitle={result.disclaimer}>
          {result.status === "INSUFFICIENT_DATA" ? (
            <p className="text-sm" style={{ color: "var(--st-warn)" }}>
              INSUFFICIENT_DATA: No verified rate exists in SQLite for "{result.location}". Valuation withheld.
            </p>
          ) : (
            <div className="space-y-3">
              <div className="grid sm:grid-cols-3 gap-3">
                <KpiCard label="Low Band" value={result.low_value?.toLocaleString("en-IN") ?? null} unit="INR" emptyHint="" />
                <KpiCard label="Mid Estimate" value={result.mid_value?.toLocaleString("en-IN") ?? null} unit="INR" emptyHint="" status="ok" />
                <KpiCard label="High Band" value={result.high_value?.toLocaleString("en-IN") ?? null} unit="INR" emptyHint="" />
              </div>
              {result.data_source && (
                <p className="text-xs" style={{ color: "var(--st-brass)" }}>
                  Source: {result.data_source.name} · Effective: {result.data_source.effective_date} · Demo: {String(result.data_source.is_demo)}
                </p>
              )}
            </div>
          )}
          <FindingPanel finding={result.finding} />
        </GlassPanel>
      )}
    </div>
  );
}
