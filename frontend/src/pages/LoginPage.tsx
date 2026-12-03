import { ShieldCheck, Layers, CloudSun } from "lucide-react";
import LoginForm from "../components/LoginForm";
import type { TokenResponse } from "../api/client";

interface LoginPageProps {
  onAuthSuccess: (data: TokenResponse) => void;
  googleConfigured: boolean;
}

export function LoginPage({ onAuthSuccess, googleConfigured }: LoginPageProps) {
  return (
    <main className="min-h-screen grid lg:grid-cols-2">
      <section className="relative flex flex-col justify-between p-8 lg:p-14 border-b lg:border-b-0 lg:border-r border-[var(--st-glass-border)]">
        <div className="flex items-center gap-3">
          <span
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg font-bold text-sm"
            style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}
          >
            ST
          </span>
          <div>
            <span className="text-lg font-semibold tracking-tight">SiteTwin</span>
            <p className="text-xs" style={{ color: "var(--st-text-muted)" }}>
              Site Control Room · Evidence-Grounded Operations
            </p>
          </div>
        </div>

        <div className="my-10 space-y-6 max-w-lg">
          <span
            className="inline-block rounded-full border border-[var(--st-glass-border)] px-3 py-1 text-xs uppercase tracking-widest"
            style={{ color: "var(--st-brass)" }}
          >
            Abstract Control-Grid Backdrop
          </span>
          <h1 className="text-3xl lg:text-4xl font-bold leading-tight tracking-tight">
            Evidence-grounded site operations, built for auditability.
          </h1>
          <p className="text-sm leading-relaxed" style={{ color: "var(--st-text-muted)" }}>
            Deterministic planning, real meteorological thresholds, OpenCV surface edge overlays, and Claim-Verified AI screening — isolated per project and logged with provenance.
          </p>

          <div className="grid sm:grid-cols-3 gap-3 pt-2">
            <div className="st-glass p-3.5 space-y-1.5">
              <ShieldCheck className="h-4 w-4" style={{ color: "var(--st-ok)" }} aria-hidden="true" />
              <h2 className="text-xs font-semibold">Claim Verifier</h2>
              <p className="text-[11px]" style={{ color: "var(--st-text-muted)" }}>
                AI claims without evidence downgrade to UNCERTAIN.
              </p>
            </div>
            <div className="st-glass p-3.5 space-y-1.5">
              <CloudSun className="h-4 w-4" style={{ color: "var(--st-accent)" }} aria-hidden="true" />
              <h2 className="text-xs font-semibold">Live Weather Gates</h2>
              <p className="text-[11px]" style={{ color: "var(--st-text-muted)" }}>
                Open-Meteo observations with staleness rules.
              </p>
            </div>
            <div className="st-glass p-3.5 space-y-1.5">
              <Layers className="h-4 w-4" style={{ color: "var(--st-brass)" }} aria-hidden="true" />
              <h2 className="text-xs font-semibold">Project Isolation</h2>
              <p className="text-[11px]" style={{ color: "var(--st-text-muted)" }}>
                Scrypt + JWT + role-gated project records.
              </p>
            </div>
          </div>
        </div>

        <p className="text-xs" style={{ color: "var(--st-text-muted)" }}>
          Preliminary decision support only — not certified structural engineering or legal appraisal.
        </p>
      </section>

      <section className="flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md space-y-4">
          <div className="text-center lg:text-left">
            <h2 className="text-xl font-semibold">Welcome to SiteTwin</h2>
            <p className="text-xs mt-1" style={{ color: "var(--st-text-muted)" }}>
              Sign in or create a site-manager account to access your projects.
            </p>
          </div>
          <LoginForm onAuthSuccess={onAuthSuccess} googleConfigured={googleConfigured} />
        </div>
      </section>
    </main>
  );
}
