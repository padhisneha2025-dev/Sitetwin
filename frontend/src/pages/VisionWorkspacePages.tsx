import type React from "react";
import { useState } from "react";
import { Upload } from "lucide-react";
import { toolsApi, type CrackResult, type SafetyResult } from "../api/client";
import { FindingPanel } from "../components/FindingPanel";
import GlassPanel from "../components/GlassPanel";
import { ProvenanceBadge } from "../components/ProvenanceBadge";

export function CrackPage({ projectId }: { projectId?: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [slider, setSlider] = useState(50);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CrackResult | null>(null);

  const pickFile = (picked: File | null) => {
    if (!picked) return;
    setFile(picked);
    setPreviewUrl(URL.createObjectURL(picked));
    setResult(null);
    setError(null);
  };

  const analyze = async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      setResult(await toolsApi.crack(file, projectId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Crack observation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <GlassPanel title="Crack Observation" subtitle="Surface edge & region detector · Photos cannot establish structural safety">
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            pickFile(e.dataTransfer.files[0] ?? null);
          }}
          className="rounded-xl border border-dashed border-[var(--st-glass-border)] p-6 text-center space-y-2"
          style={{ backgroundColor: "var(--st-bg-elevated)" }}
        >
          <Upload className="h-5 w-5 mx-auto" style={{ color: "var(--st-accent)" }} aria-hidden="true" />
          <p className="text-xs" style={{ color: "var(--st-text-muted)" }}>
            Drag &amp; drop a PNG or JPEG surface photo here, or select a file.
          </p>
          <input type="file" accept="image/png,image/jpeg" aria-label="Upload surface crack photo" onChange={(e) => pickFile(e.target.files?.[0] ?? null)} className="text-xs min-h-[44px]" />
          {file && (
            <div className="pt-2">
              <button type="button" onClick={analyze} disabled={loading} className="rounded-lg px-4 py-2 min-h-[44px] text-xs font-semibold" style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}>
                {loading ? "Analyzing image..." : `Analyze ${file.name}`}
              </button>
            </div>
          )}
        </div>
        {error && <p role="alert" className="mt-3 text-xs" style={{ color: "var(--st-danger)" }}>{error}</p>}
      </GlassPanel>

      {result && (
        <div className="grid lg:grid-cols-3 gap-4">
          <GlassPanel title="Before / After Edge Overlay" subtitle="Slide to compare original vs OpenCV contour overlay" className="lg:col-span-2">
            <div className="relative overflow-hidden rounded-lg border border-[var(--st-glass-border)]">
              <img src={`data:image/png;base64,${result.overlay_png_base64}`} alt="OpenCV crack overlay" className="w-full block" />
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="Original surface"
                  className="absolute inset-0 w-full h-full object-cover"
                  style={{ clipPath: `inset(0 ${100 - slider}% 0 0)` }}
                />
              )}
            </div>
            <label className="mt-3 flex items-center gap-3 text-xs min-h-[44px]">
              <span style={{ color: "var(--st-text-muted)" }}>Original</span>
              <input type="range" min={0} max={100} value={slider} onChange={(e) => setSlider(Number(e.target.value))} className="flex-1 min-h-[44px] touch-pan-y" />
              <span style={{ color: "var(--st-accent)" }}>Highlighted</span>
            </label>
            <p className="mt-2 text-xs" style={{ color: "var(--st-warn)" }}>{result.disclaimer}</p>
            <FindingPanel finding={result.finding} />
          </GlassPanel>

          <GlassPanel title={`Detected Regions (${result.region_count})`} subtitle="OBSERVED bounding boxes">
            {result.regions.length === 0 ? (
              <p className="text-xs italic" style={{ color: "var(--st-text-muted)" }}>No regions exceeded min_area_px threshold.</p>
            ) : (
              <ul className="space-y-1.5 text-xs max-h-80 overflow-y-auto tabular-nums">
                {result.regions.map((r, i) => (
                  <li
                    key={i}
                    onMouseEnter={() => setHoverIdx(i)}
                    onMouseLeave={() => setHoverIdx(null)}
                    className="rounded border border-[var(--st-glass-border)] p-2"
                    style={hoverIdx === i ? { borderColor: "var(--st-accent)" } : undefined}
                  >
                    #{i + 1}: ({r.x}, {r.y}) · {r.w}×{r.h} px · Area {r.area_px}
                  </li>
                ))}
              </ul>
            )}
          </GlassPanel>
        </div>
      )}
    </div>
  );
}

export function SafetyPage({ projectId }: { projectId?: string }) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SafetyResult | null>(null);

  const pickFile = (picked: File | null) => {
    if (!picked) return;
    setFile(picked);
    setPreviewUrl(URL.createObjectURL(picked));
    setResult(null);
    setError(null);
  };

  const screenPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setLoading(true);
    setError(null);
    try {
      setResult(await toolsApi.safety(file, projectId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Safety check failed");
    } finally {
      setLoading(false);
    }
  };

  const filteredFindings = (result?.findings ?? []).filter((f) =>
    severityFilter === "all" ? true : f.claim.toLowerCase().includes(`[${severityFilter}]`),
  );

  return (
    <div className="space-y-4">
      <GlassPanel title="Safety Check" subtitle="Upload site photo for hazard screening with verified observations">
        <form onSubmit={screenPhoto} className="flex flex-wrap items-center gap-3">
          <input type="file" accept="image/png,image/jpeg" aria-label="Upload site safety photo" onChange={(e) => pickFile(e.target.files?.[0] ?? null)} className="text-xs min-h-[44px]" />
          <button type="submit" disabled={!file || loading} className="rounded-lg px-4 py-2 min-h-[44px] text-xs font-semibold" style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}>
            {loading ? "Screening Photo..." : "Run Safety Screen"}
          </button>
        </form>
        {error && <p role="alert" className="mt-3 text-xs" style={{ color: "var(--st-danger)" }}>{error}</p>}
      </GlassPanel>

      {result && (
        <div className="grid lg:grid-cols-2 gap-4">
          <GlassPanel title="Uploaded Site Photo" subtitle={`Clarity: ${result.image_clarity} · ${result.disclaimer}`}>
            {previewUrl && <img src={previewUrl} alt="Uploaded site photo" className="w-full rounded-lg border border-[var(--st-glass-border)]" />}
            <p className="mt-3 text-xs">{result.summary}</p>
          </GlassPanel>

          <GlassPanel title="Verified Observations Log" subtitle="Filter by severity; ungrounded/unclear claims downgrade to UNCERTAIN">
            <div className="flex gap-1.5 mb-3">
              {["all", "high", "medium", "low"].map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setSeverityFilter(sev)}
                  className="rounded px-2.5 py-1 text-xs capitalize border border-[var(--st-glass-border)]"
                  style={severityFilter === sev ? { backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" } : { color: "var(--st-text-muted)" }}
                >
                  {sev}
                </button>
              ))}
            </div>
            {filteredFindings.length === 0 ? (
              <p className="text-xs italic" style={{ color: "var(--st-text-muted)" }}>No observations match this filter.</p>
            ) : (
              <ul className="space-y-2 text-xs">
                {filteredFindings.map((f) => (
                  <li key={f.id} className="rounded-lg border border-[var(--st-glass-border)] p-3 space-y-1.5">
                    <ProvenanceBadge provenance={f.provenance} />
                    <p>{f.claim}</p>
                    {f.evidence[0] && (
                      <p style={{ color: "var(--st-brass)" }}>Region: {f.evidence[0].reference}</p>
                    )}
                    {f.warnings.map((w, idx) => (
                      <p key={idx} style={{ color: "var(--st-warn)" }}>[{w.code}] {w.message}</p>
                    ))}
                  </li>
                ))}
              </ul>
            )}
          </GlassPanel>
        </div>
      )}
    </div>
  );
}
