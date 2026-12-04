import type React from "react";
import { useState } from "react";
import { toolsApi, type MetaOptions, type PlannerResult, type ValuationResult } from "../api/client";
import { FindingPanel } from "../components/FindingPanel";
import GlassPanel from "../components/GlassPanel";
import KpiCard from "../components/KpiCard";
import { LocationSearchInput } from "../components/LocationSearchInput";
import { formatNumber } from "../utils/format";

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
      <GlassPanel title="Construction Planner" subtitle="Preliminary material quantities & baseline cost estimate">
        <form onSubmit={submit} className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <label className="text-xs space-y-1">
            <span style={{ color: "var(--st-text-muted)" }}>Area (sq ft)</span>
            <input type="number" inputMode="decimal" min={1} max={100000} value={area} onChange={(e) => setArea(Number(e.target.value))} className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 min-h-[44px] text-sm tabular-nums" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
          </label>
          <label className="text-xs space-y-1">
            <span style={{ color: "var(--st-text-muted)" }}>Floors</span>
            <input type="number" inputMode="numeric" min={1} max={50} value={floors} onChange={(e) => setFloors(Number(e.target.value))} className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 min-h-[44px] text-sm tabular-nums" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
          </label>
          <label className="text-xs space-y-1">
            <span style={{ color: "var(--st-text-muted)" }}>Quality Tier</span>
            <select value={tier} onChange={(e) => setTier(e.target.value)} className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 min-h-[44px] text-sm" style={{ backgroundColor: "var(--st-bg-elevated)" }}>
              {meta.quality_tiers.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </label>
          <label className="text-xs space-y-1">
            <span style={{ color: "var(--st-text-muted)" }}>Building Type</span>
            <select value={buildingType} onChange={(e) => setBuildingType(e.target.value)} className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 min-h-[44px] text-sm" style={{ backgroundColor: "var(--st-bg-elevated)" }}>
              {meta.building_types.map((b) => <option key={b} value={b}>{b}</option>)}
            </select>
          </label>
          <button type="submit" disabled={loading} className="rounded-lg py-2 px-4 min-h-[44px] text-sm font-semibold" style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}>
            {loading ? "Computing..." : "Calculate Plan"}
          </button>
        </form>
        {error && <p role="alert" className="mt-3 text-xs" style={{ color: "var(--st-danger)" }}>{error}</p>}
      </GlassPanel>

      {result && (
        <GlassPanel title="Material & Cost Breakdown" subtitle={result.disclaimer}>
          <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <KpiCard label="Built-up" value={formatNumber(result.total_built_up_sqft)} unit="sqft" emptyHint="" status="ok" />
            <KpiCard label="Cement" value={formatNumber(result.cement_bags)} unit="bags" emptyHint="" />
            <KpiCard label="Steel" value={formatNumber(result.steel_kg)} unit="kg" emptyHint="" />
            <KpiCard label="Sand" value={formatNumber(result.sand_cft)} unit="cft" emptyHint="" />
            <KpiCard label="Aggregate" value={formatNumber(result.aggregate_cft)} unit="cft" emptyHint="" />
            <KpiCard label="Est. Cost" value={formatNumber(result.estimated_cost_inr)} unit="INR" emptyHint="" status="warn" />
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
  const [customRate, setCustomRate] = useState<string>("");
  const [customSource, setCustomSource] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ValuationResult | null>(null);

  const minCustom = meta.custom_rate_limits?.min ?? 100;
  const maxCustom = meta.custom_rate_limits?.max ?? 1000000;

  const runLookup = async (withCustom = false) => {
    if (withCustom) {
      const parsed = Number(customRate);
      if (!customRate.trim() || !Number.isFinite(parsed) || parsed < minCustom || parsed > maxCustom) {
        setError(`Enter a valid rate between ${formatNumber(minCustom)} and ${formatNumber(maxCustom)} INR / sq ft.`);
        return;
      }
      if (customSource.trim().length < 3) {
        setError("Cite a rate source (at least 3 characters) before submitting.");
        return;
      }
    }
    setLoading(true);
    setError(null);
    try {
      setResult(
        await toolsApi.valuation(
          withCustom
            ? { location, area_sqft: area, age_years: age, custom_rate_per_sqft: Number(customRate), custom_rate_source: customSource.trim() }
            : { location, area_sqft: area, age_years: age },
          projectId,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Valuation request failed");
    } finally {
      setLoading(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    await runLookup(false);
  };

  return (
    <div className="space-y-4">
      <GlassPanel title="Property Valuation" subtitle="Regional sq-ft rate estimate · Cited rates & custom estimates">
        <form onSubmit={submit} className="grid sm:grid-cols-4 gap-3 items-end">
          <LocationSearchInput value={location} onChange={setLocation} label="City / Location" />
          <label className="text-xs space-y-1">
            <span style={{ color: "var(--st-text-muted)" }}>Area (sq ft)</span>
            <input type="number" inputMode="decimal" min={1} max={100000} value={area} onChange={(e) => setArea(Number(e.target.value))} className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-sm tabular-nums min-h-[44px]" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
          </label>
          <label className="text-xs space-y-1">
            <span style={{ color: "var(--st-text-muted)" }}>Building Age (yrs)</span>
            <input type="number" inputMode="numeric" min={0} max={150} value={age} onChange={(e) => setAge(Number(e.target.value))} className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-sm tabular-nums min-h-[44px]" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
          </label>
          <button type="submit" disabled={loading} className="rounded-lg py-2 px-4 text-sm font-semibold min-h-[44px]" style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}>
            {loading ? "Checking..." : "Estimate Valuation"}
          </button>
        </form>
        {error && <p role="alert" className="mt-3 text-xs" style={{ color: "var(--st-danger)" }}>{error}</p>}
      </GlassPanel>

      {result && (
        <GlassPanel title={`Valuation Result — ${result.location}`} subtitle={result.disclaimer}>
          {result.status === "INSUFFICIENT_DATA" ? (
            <div className="space-y-3">
              <p className="text-sm" style={{ color: "var(--st-warn)" }}>
                No verified rate is stored for &ldquo;{result.location}&rdquo;. Enter a rate and cite your source below to compute an unverified custom estimate.
              </p>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await runLookup(true);
                }}
                noValidate
                className="grid sm:grid-cols-3 gap-2 items-end"
              >
                <label className="text-xs space-y-1">
                  <span style={{ color: "var(--st-text-muted)" }}>Rate (INR / sq ft)</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min={minCustom}
                    max={maxCustom}
                    value={customRate}
                    onChange={(e) => setCustomRate(e.target.value)}
                    placeholder="Enter INR / sq ft"
                    className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-xs tabular-nums min-h-[44px]"
                    style={{ backgroundColor: "var(--st-bg-elevated)" }}
                  />
                </label>
                <label className="text-xs space-y-1">
                  <span style={{ color: "var(--st-text-muted)" }}>Rate Source (required)</span>
                  <input
                    value={customSource}
                    onChange={(e) => setCustomSource(e.target.value)}
                    placeholder="e.g. Local Sub-Registrar Index"
                    required
                    minLength={3}
                    className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-xs min-h-[44px]"
                    style={{ backgroundColor: "var(--st-bg-elevated)" }}
                  />
                </label>
                <button
                  type="submit"
                  disabled={loading || !customRate.trim() || customSource.trim().length < 3}
                  className="rounded-lg py-2 px-3 text-xs font-semibold min-h-[44px]"
                  style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}
                >
                  Compute With Custom Rate
                </button>
              </form>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid sm:grid-cols-3 gap-3">
                <KpiCard label="Low Band" value={result.low_value != null ? formatNumber(result.low_value) : null} unit="INR" emptyHint="" />
                <KpiCard label="Mid Estimate" value={result.mid_value != null ? formatNumber(result.mid_value) : null} unit="INR" emptyHint="" status="ok" />
                <KpiCard label="High Band" value={result.high_value != null ? formatNumber(result.high_value) : null} unit="INR" emptyHint="" />
              </div>
              {result.data_source && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className="rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase"
                    style={{
                      borderColor:
                        result.data_source.rate_status === "user_supplied"
                          ? "var(--st-warn)"
                          : result.data_source.is_demo
                            ? "var(--st-brass)"
                            : "var(--st-ok)",
                      color:
                        result.data_source.rate_status === "user_supplied"
                          ? "var(--st-warn)"
                          : result.data_source.is_demo
                            ? "var(--st-brass)"
                            : "var(--st-ok)",
                    }}
                  >
                    {result.data_source.rate_status ?? (result.data_source.is_demo ? "demo" : "verified")}
                  </span>
                  <span style={{ color: "var(--st-brass)" }}>
                    Source: {result.data_source.name} · Effective: {result.data_source.effective_date}
                  </span>
                </div>
              )}
            </div>
          )}
          <FindingPanel finding={result.finding} />
        </GlassPanel>
      )}
    </div>
  );
}
