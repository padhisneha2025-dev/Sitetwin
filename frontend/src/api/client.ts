export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.DEV ? "http://127.0.0.1:8000" : "");

export interface UserPublic {
  id: string;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: "bearer";
  expires_in_seconds: number;
  user: UserPublic;
}

export interface ProjectOut {
  id: string;
  name: string;
  location: string;
  stage: string;
  owner_id: string;
  created_at: string;
  member_role?: string;
}

export interface MetaOptions {
  quality_tiers: string[];
  building_types: string[];
  planner_defaults: {
    area_sqft: number;
    floors: number;
    quality_tier: string;
    building_type: string;
  };
  weather_activities: string[];
  valuation_locations: string[];
  roles: string[];
  gantt_horizon_days: number;
  custom_rate_limits?: { min: number; max: number };
  formatting?: { locale: string; currency: string; maximum_fraction_digits: number };
  config_version: string;
}

let inMemoryToken: string | null = null;
let metaCache: MetaOptions | null = null;
let projectsCache: ProjectOut[] | null = null;
const summaryCache = new Map<string, ProjectSummaryOut>();
const ledgerCache = new Map<string, Finding[]>();
const tasksCache = new Map<string, ProjectTaskOut[]>();
const cacheListeners = new Set<() => void>();

function notifyCacheChange(): void {
  cacheListeners.forEach((fn) => fn());
}

export function subscribeWorkspaceCache(fn: () => void): () => void {
  cacheListeners.add(fn);
  return () => {
    cacheListeners.delete(fn);
  };
}

export function clearWorkspaceCache(): void {
  metaCache = null;
  projectsCache = null;
  summaryCache.clear();
  ledgerCache.clear();
  tasksCache.clear();
  notifyCacheChange();
}

export function invalidateProjectCache(projectId?: string, kind: "all" | "findings" | "tasks" = "all"): void {
  if (!projectId) {
    summaryCache.clear();
    ledgerCache.clear();
    if (kind === "all" || kind === "tasks") tasksCache.clear();
    notifyCacheChange();
    return;
  }
  summaryCache.delete(projectId);
  for (const key of ledgerCache.keys()) {
    if (key.startsWith(`${projectId}::`) || key.startsWith("::")) {
      ledgerCache.delete(key);
    }
  }
  if (kind === "all" || kind === "tasks") {
    tasksCache.delete(projectId);
  }
  notifyCacheChange();
}

export function setAccessToken(token: string | null): void {
  inMemoryToken = token;
}

export function extractApiError(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") return fallback;
  const obj = payload as Record<string, unknown>;
  if (typeof obj.message === "string" && obj.message) return obj.message;
  if (typeof obj.detail === "string" && obj.detail) return obj.detail;
  if (Array.isArray(obj.detail) && obj.detail.length > 0) {
    const first = obj.detail[0] as Record<string, unknown>;
    if (typeof first?.msg === "string") return first.msg;
  }
  return fallback;
}

let refreshInFlight: Promise<TokenResponse | null> | null = null;
let onSessionExpiredCb: (() => void) | null = null;

export function setOnSessionExpired(cb: (() => void) | null): void {
  onSessionExpiredCb = cb;
}

async function tryRefresh(): Promise<TokenResponse | null> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });
      if (!res.ok) {
        inMemoryToken = null;
        return null;
      }
      const data = (await res.json()) as TokenResponse;
      inMemoryToken = data.access_token;
      return data;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retryOn401 = true,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (inMemoryToken) {
    headers.set("Authorization", `Bearer ${inMemoryToken}`);
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  if (res.status === 401 && retryOn401 && !path.startsWith("/api/v1/auth/")) {
    const refreshed = await tryRefresh();
    if (refreshed) return apiFetch<T>(path, options, false);
    clearWorkspaceCache();
    onSessionExpiredCb?.();
  }

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(extractApiError(body, `Request failed (${res.status})`));
  }
  return body as T;
}

export const authApi = {
  refreshSession: () => tryRefresh(),
  logout: async () => {
    await fetch(`${API_BASE_URL}/api/v1/auth/logout`, {
      method: "POST",
      credentials: "include",
    });
    inMemoryToken = null;
    clearWorkspaceCache();
  },
  googleStatus: async (): Promise<{ configured: boolean }> => {
    const res = await fetch(`${API_BASE_URL}/api/v1/auth/google/status`);
    return res.ok ? res.json() : { configured: false };
  },
};

export const projectsApi = {
  list: async () => {
    if (projectsCache) return projectsCache;
    const rows = await apiFetch<ProjectOut[]>("/api/v1/projects");
    projectsCache = rows;
    return rows;
  },
  create: async (name: string, location: string, stage = "planning") => {
    const created = await apiFetch<ProjectOut>("/api/v1/projects", {
      method: "POST",
      body: JSON.stringify({ name, location, stage }),
    });
    projectsCache = projectsCache ? [created, ...projectsCache] : null;
    notifyCacheChange();
    return created;
  },
};

export const metaApi = {
  options: async () => {
    if (metaCache) return metaCache;
    const opts = await apiFetch<MetaOptions>("/api/v1/meta/options");
    metaCache = opts;
    return opts;
  },
};


export interface EvidenceItem {
  source_type: string;
  reference: string;
  detail: string;
  timestamp: string;
}

export interface WarningItem {
  code: string;
  message: string;
  severity: string;
}

export interface Finding {
  id: string;
  module: string;
  claim: string;
  provenance: string;
  evidence: EvidenceItem[];
  assumptions_used: { id: string; value: number | string; unit: string; description?: string; source: string; version: string }[];
  confidence?: number | null;
  amount_value?: number | null;
  amount_unit?: string | null;
  warnings: WarningItem[];
}

export interface ProjectSummaryOut {
  project_id: string;
  findings_count: number;
  uncertain_count: number;
  task_count: number;
  avg_task_progress: number | null;
  conflict_count: number;
  latest_plan_claim: string | null;
  latest_weather_claim: string | null;
  recent_findings: Finding[];
}

export interface ProjectTaskOut {
  id: string;
  project_id: string;
  name: string;
  start_day: number;
  duration_days: number;
  percent_complete: number;
  depends_on: string[];
  required_resources: Record<string, number>;
  conflicts: string[];
  updated_at: string;
}

export interface LocationOption {
  name: string;
  district?: string;
  state?: string;
  country: string;
  hierarchy_path?: string;
  latitude?: number | null;
  longitude?: number | null;
  has_rate: boolean;
  rate_status?: string;
  rate_per_sqft: number | null;
  provider?: string;
}

export const workspaceApi = {
  searchLocations: (q: string) => apiFetch<LocationOption[]>(`/api/v1/locations/search?q=${encodeURIComponent(q)}`),
  getCachedSummary: (projectId: string): ProjectSummaryOut | null => summaryCache.get(projectId) ?? null,
  summary: async (projectId: string) => {
    const hit = summaryCache.get(projectId);
    if (hit) return hit;
    const data = await apiFetch<ProjectSummaryOut>(`/api/v1/projects/${projectId}/summary`);
    summaryCache.set(projectId, data);
    return data;
  },
  getCachedLedger: (projectId?: string, module?: string): Finding[] | null =>
    ledgerCache.get(`${projectId ?? ""}::${module ?? ""}`) ?? null,
  ledger: async (projectId?: string, module?: string) => {
    const key = `${projectId ?? ""}::${module ?? ""}`;
    const hit = ledgerCache.get(key);
    if (hit) return hit;
    const q = new URLSearchParams();
    if (projectId) q.set("project_id", projectId);
    if (module) q.set("module", module);
    const qs = q.toString();
    const rows = await apiFetch<Finding[]>(`/api/v1/ledger${qs ? `?${qs}` : ""}`);
    ledgerCache.set(key, rows);
    return rows;
  },
  getCachedTasks: (projectId: string): ProjectTaskOut[] | null => tasksCache.get(projectId) ?? null,
  listTasks: async (projectId: string) => {
    const hit = tasksCache.get(projectId);
    if (hit) return hit;
    const rows = await apiFetch<ProjectTaskOut[]>(`/api/v1/projects/${projectId}/tasks`);
    tasksCache.set(projectId, rows);
    return rows;
  },
  createTask: async (projectId: string, body: { name: string; start_day: number; duration_days: number; percent_complete?: number; depends_on?: string[]; required_resources?: Record<string, number> }) => {
    const row = await apiFetch<ProjectTaskOut>(`/api/v1/projects/${projectId}/tasks`, { method: "POST", body: JSON.stringify(body) });
    invalidateProjectCache(projectId, "tasks");
    return row;
  },
  updateTask: async (projectId: string, taskId: string, body: { start_day?: number; duration_days?: number; percent_complete?: number }) => {
    const row = await apiFetch<ProjectTaskOut>(`/api/v1/projects/${projectId}/tasks/${taskId}`, { method: "PATCH", body: JSON.stringify(body) });
    invalidateProjectCache(projectId, "tasks");
    return row;
  },
  deleteTask: async (projectId: string, taskId: string) => {
    const res = await apiFetch<{ status: string }>(`/api/v1/projects/${projectId}/tasks/${taskId}`, { method: "DELETE" });
    invalidateProjectCache(projectId, "tasks");
    return res;
  },
};


export interface PlannerResult {
  total_built_up_sqft: number;
  cement_bags: number;
  steel_kg: number;
  sand_cft: number;
  aggregate_cft: number;
  estimated_cost_inr: number;
  disclaimer: string;
  finding: Finding;
}

export interface ValuationResult {
  status: "ESTIMATED" | "INSUFFICIENT_DATA";
  location: string;
  rate_per_sqft?: number | null;
  age_factor?: number | null;
  low_value?: number | null;
  mid_value?: number | null;
  high_value?: number | null;
  data_source?: { name: string; is_demo: boolean; rate_status?: "verified" | "user_supplied" | "demo"; effective_date: string; retrieved_at: string } | null;
  disclaimer: string;
  finding: Finding;
}

export interface WeatherResult {
  activity: string;
  decision: "GO" | "CAUTION" | "NO-GO";
  reasons: string[];
  observation: {
    resolved_location: string;
    temperature_c: number;
    wind_kmh: number;
    rain_mm: number;
    observed_at: string;
    age_minutes: number;
  };
  data_source: { name: string; is_demo: boolean; effective_date: string; retrieved_at: string };
  external_finding: Finding;
  rule_finding: Finding;
}

export interface CrackResult {
  region_count: number;
  regions: { x: number; y: number; w: number; h: number; area_px: number }[];
  overlay_png_base64: string;
  disclaimer: string;
  finding: Finding;
}

export interface SafetyResult {
  image_clarity: string;
  summary: string;
  observations: { hazard: string; severity: string; evidence_region: string; recommended_action: string }[];
  findings: Finding[];
  disclaimer: string;
}

export interface DailyResult {
  ready_tasks: string[];
  blocked_tasks: string[];
  task_details: { id: string; name: string; status: string; missing_deps: string[]; shortages: Record<string, number> }[];
  ai_summary?: string | null;
  rule_finding: Finding;
  summary_finding?: Finding | null;
}

export interface ChatResult {
  reply: string;
  trimmed_history_count: number;
  disclaimer: string;
  finding: Finding;
}

function withProject(path: string, projectId?: string): string {
  return projectId ? `${path}?project_id=${encodeURIComponent(projectId)}` : path;
}

export const toolsApi = {
  planner: async (body: { area_sqft: number; floors: number; quality_tier: string; building_type: string }, projectId?: string) => {
    const res = await apiFetch<PlannerResult>(withProject("/api/v1/planner", projectId), { method: "POST", body: JSON.stringify(body) });
    invalidateProjectCache(projectId, "findings");
    return res;
  },
  valuation: async (
    body: { location: string; area_sqft: number; age_years: number; custom_rate_per_sqft?: number; custom_rate_source?: string },
    projectId?: string,
  ) => {
    const res = await apiFetch<ValuationResult>(withProject("/api/v1/valuation", projectId), { method: "POST", body: JSON.stringify(body) });
    invalidateProjectCache(projectId, "findings");
    return res;
  },
  weather: async (body: { location: string; activity: string }, projectId?: string) => {
    const res = await apiFetch<WeatherResult>(withProject("/api/v1/weather", projectId), { method: "POST", body: JSON.stringify(body) });
    invalidateProjectCache(projectId, "findings");
    return res;
  },
  crack: async (file: File, projectId?: string) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await apiFetch<CrackResult>(withProject("/api/v1/crack", projectId), { method: "POST", body: fd });
    invalidateProjectCache(projectId, "findings");
    return res;
  },
  safety: async (file: File, projectId?: string) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await apiFetch<SafetyResult>(withProject("/api/v1/safety", projectId), { method: "POST", body: fd });
    invalidateProjectCache(projectId, "findings");
    return res;
  },
  daily: async (body: { tasks: { id: string; name: string; depends_on: string[]; required_resources: Record<string, number> }[]; completed_ids: string[]; available_resources: Record<string, number>; include_ai_summary: boolean }, projectId?: string) => {
    const res = await apiFetch<DailyResult>(withProject("/api/v1/daily-assistant", projectId), { method: "POST", body: JSON.stringify(body) });
    invalidateProjectCache(projectId, "findings");
    return res;
  },
  chat: async (body: { message: string; history: { role: string; content: string }[] }, projectId?: string) => {
    const res = await apiFetch<ChatResult>(withProject("/api/v1/chat", projectId), { method: "POST", body: JSON.stringify(body) });
    invalidateProjectCache(projectId, "findings");
    return res;
  },
};

export const adminApi = {
  changePassword: (current_password: string, new_password: string) =>
    apiFetch<{ status: string }>("/api/v1/auth/change-password", { method: "POST", body: JSON.stringify({ current_password, new_password }) }),
  listRates: () => apiFetch<{ location: string; rate_per_sqft: number; currency: string; source: string; effective_date: string; is_demo: number }[]>("/api/v1/admin/rates"),
  upsertRate: async (body: { location: string; rate_per_sqft: number; currency: string; source: string; effective_date: string; is_demo: boolean }) => {
    const res = await apiFetch<{ status: string }>("/api/v1/admin/rates", { method: "PUT", body: JSON.stringify(body) });
    metaCache = null;
    return res;
  },
  importRatesCsv: async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await apiFetch<{ status: string; imported_count: number; locations: string[] }>("/api/v1/admin/rates/import", {
      method: "POST",
      body: fd,
    });
    metaCache = null;
    return res;
  },
  listUsers: () => apiFetch<UserPublic[]>("/api/v1/admin/users"),
  updateRole: (userId: string, role: string) =>
    apiFetch<{ status: string }>(`/api/v1/admin/users/${userId}/role`, { method: "PATCH", body: JSON.stringify({ role }) }),
  listAudit: () => apiFetch<{ id: string; actor_user_id: string | null; action: string; target: string; detail: string; created_at: string }[]>("/api/v1/admin/audit"),
};
