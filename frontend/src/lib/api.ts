/**
 * Central API client. The FastAPI backend is the single source of truth:
 * nothing in the frontend recomputes tariffs, savings, NPV, IRR, payback or costs.
 */

export const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000").replace(/\/+$/, "");

/* ----------------------------------------------------------------------------
 * Types (mirror backend/app/schemas.py — field names must not be renamed)
 * ------------------------------------------------------------------------- */

export interface District {
  district_id: string;
  district_name: string;
  spelling_aliases?: string | null;
  discom: string;
  climate_zone: string;
  annual_yield_kwh_kwp: number;
  pvgis_database: string;
  pvgis_tilt_deg: number;
  pvgis_status?: string | null;
  last_verified?: string | null;
}

export interface YearlyCashFlow {
  year: number;
  generation_kwh: number;
  gross_savings_inr: number;
  om_and_inverter_inr: number;
  net_cash_flow_inr: number;
  cumulative_cash_flow_inr: number;
}

export interface ScenarioResult {
  escalation_rate: number;
  first_year_savings_inr: number;
  payback_years: number | null;
  npv_inr: number;
  irr_fraction: number | null;
  twenty_five_year_net_savings_inr: number;
  twenty_five_year_kwh: number;
  twenty_five_year_co2_kg: number;
  yearly_cash_flows: YearlyCashFlow[];
}

export type ScenarioKey = "conservative" | "expected" | "optimistic";

export interface SourceSnapshot {
  label: string;
  value: string;
  status: string | null;
  last_verified: string | null;
  source_url: string | null;
}

export interface CalculationResult {
  calculation_id: string;
  created_at: string;
  district_id: string;
  district_name: string;
  discom: string;
  climate_zone: string;
  estimated_monthly_units_kwh: number;
  estimated_monthly_bill_inr: number;
  sanctioned_load_kw: number;
  recommended_kwp: number;
  uncapped_kwp: number;
  roof_cap_kwp: number;
  limiting_factor: string;
  gross_cost_inr: number;
  cost_range_low_inr: number;
  cost_range_high_inr: number;
  subsidy_inr: number;
  net_cost_inr: number;
  export_rate_per_kwh: number;
  annual_yield_kwh_kwp: number;
  year1_kwh_generated: number;
  year1_co2_avoided_kg: number;
  scenarios: Record<ScenarioKey, ScenarioResult>;
  warnings: string[];
  disclaimer: string;
  sources_snapshot: SourceSnapshot[];
}

export interface CalculateRequest {
  district_id?: string | null;
  pincode?: string | null;
  monthly_bill_inr?: number | null;
  monthly_units_kwh?: number | null;
  roof_area_sqm: number;
  sanctioned_load_kw?: number | null;
  apply_subsidy?: boolean;
  gruha_jyothi_enabled?: boolean;
  fy2223_avg_units?: number;
}

export interface ImpactResponse {
  total_calculations: number;
  cumulative_kwp: number;
  cumulative_annual_kwh: number;
  cumulative_annual_co2_kg: number;
  updated_at: string;
}

export interface LeadCreate {
  calculation_id?: string | null;
  name: string;
  phone: string;
  email?: string | null;
  district_id: string;
  recommended_kwp: number;
  dpdp_consent: boolean;
}

/** Mirrors schemas.LeadOut exactly. */
export interface LeadOut {
  id: string;
  created_at: string;
  calculation_id: string | null;
  name: string;
  phone: string;
  email: string | null;
  district_id: string;
  recommended_kwp: number;
  dpdp_consent: boolean;
  consent_timestamp: string;
  status: string;
}

/** Shapes returned by GET /assumptions (see backend main.py get_assumptions). */
export interface AssumptionDefault {
  category: string;
  name: string;
  value: string;
  unit: string | null;
  scenario: string | null;
  status: string | null;
  notes: string | null;
}
export interface AssumptionTariff {
  utility: string;
  category: string;
  rate_inr_kwh: number;
  valid_from: string;
  valid_to: string | null;
  status: string | null;
  last_verified: string | null;
  source_url: string | null;
}
export interface AssumptionFixedCharge {
  utility: string;
  rate_inr_kw: number;
  status: string | null;
  last_verified: string | null;
}
export interface AssumptionSurcharge {
  utility: string;
  fppca: number;
  pg_surcharge: number;
  duty_fraction: number;
  status: string | null;
  last_verified: string | null;
}
export interface AssumptionExportRate {
  category: string;
  band: string;
  rate_inr_kwh: number;
  settlement: string | null;
  status: string | null;
  checked_on: string | null;
}
export interface AssumptionSubsidy {
  slab: string;
  rate_inr_kw: number;
  max_cap: number;
  status: string | null;
}
export interface AssumptionCostTier {
  tier: string;
  min_kwp: number;
  max_kwp: number;
  base_inr: number;
  per_kwp_inr: number;
  status: string | null;
}
export interface Assumptions {
  defaults: AssumptionDefault[];
  tariffs: AssumptionTariff[];
  fixed_charges: AssumptionFixedCharge[];
  surcharges: AssumptionSurcharge[];
  export_rates: AssumptionExportRate[];
  subsidies: AssumptionSubsidy[];
  cost_tiers: AssumptionCostTier[];
}

/* ----------------------------------------------------------------------------
 * Errors
 * ------------------------------------------------------------------------- */

export class ApiError extends Error {
  readonly status: number; // 0 = network failure / backend unreachable
  readonly messages: string[];
  constructor(status: number, messages: string[]) {
    super(messages[0] ?? "Request failed");
    this.name = "ApiError";
    this.status = status;
    this.messages = messages;
  }
  get isNetwork() {
    return this.status === 0;
  }
}

function extractMessages(body: unknown): string[] {
  if (!body || typeof body !== "object") return [];
  const detail = (body as { detail?: unknown }).detail;
  if (typeof detail === "string") return [detail];
  if (Array.isArray(detail)) {
    return detail
      .map((d) => {
        if (d && typeof d === "object") {
          const item = d as { loc?: unknown[]; msg?: unknown };
          const field = Array.isArray(item.loc) ? String(item.loc[item.loc.length - 1] ?? "") : "";
          const msg = typeof item.msg === "string" ? item.msg.replace(/^Value error, /, "") : "";
          return field && field !== "body" ? `${field}: ${msg}` : msg;
        }
        return typeof d === "string" ? d : "";
      })
      .filter(Boolean);
  }
  return [];
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { cache: "no-store", ...init });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError(0, ["Could not reach the calculation service. Check your connection and try again."]);
  }
  if (!res.ok) {
    const body: unknown = await res.json().catch(() => null);
    throw new ApiError(res.status, extractMessages(body));
  }
  return (await res.json()) as T;
}

export function isAbortError(err: unknown): boolean {
  return err instanceof DOMException && err.name === "AbortError";
}

/** Human-readable message for any thrown value; never swallows the backend's own wording. */
export function describeError(err: unknown, fallback = "Something went wrong. Please try again."): string {
  if (err instanceof ApiError) {
    if (err.status === 0) return err.messages[0];
    if (err.status === 429) return "Too many requests right now. Please wait a minute before trying again.";
    if (err.messages.length) return err.messages.join(" ");
    return fallback;
  }
  return err instanceof Error && err.message ? err.message : fallback;
}

/* ----------------------------------------------------------------------------
 * Endpoints
 * ------------------------------------------------------------------------- */

export const api = {
  health: (signal?: AbortSignal) => request<{ status: "ok" }>("/health", { signal }),
  districts: (signal?: AbortSignal) => request<District[]>("/districts", { signal }),
  pincode: (pincode: string, signal?: AbortSignal) =>
    request<District>(`/pincodes/${encodeURIComponent(pincode)}`, { signal }),
  calculate: (body: CalculateRequest) =>
    request<CalculationResult>("/calculate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  result: (id: string, signal?: AbortSignal) =>
    request<CalculationResult>(`/results/${encodeURIComponent(id)}`, { signal }),
  assumptions: (signal?: AbortSignal) => request<Assumptions>("/assumptions", { signal }),
  impact: (signal?: AbortSignal) => request<ImpactResponse>("/impact", { signal }),
  createLead: (body: LeadCreate) =>
    request<LeadOut>("/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  adminLeads: (username: string, password: string, signal?: AbortSignal) => {
    // Basic auth header built per request from in-memory credentials; never persisted.
    const bytes = new TextEncoder().encode(`${username}:${password}`);
    let binary = "";
    bytes.forEach((b) => (binary += String.fromCharCode(b)));
    return request<LeadOut[]>("/admin/leads", {
      headers: { Authorization: `Basic ${btoa(binary)}` },
      signal,
    });
  },
};

/** Server-side helper: returns null instead of throwing, so a temporarily offline backend never breaks a page. */
export async function tryServer<T>(fn: () => Promise<T>): Promise<T | null> {
  try {
    return await fn();
  } catch {
    return null;
  }
}

/** Re-exported for existing imports. */
export { formatINR } from "./format";
