import type { ComparisonResponse, Route } from "../../../core/domain/types";

const API_BASE = "http://localhost:4000";

const json = async <T>(input: RequestInfo, init?: RequestInit): Promise<T> => {
  const response = await fetch(input, init);
  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.error ?? "Request failed");
  }
  if (response.status === 204) return undefined as T;
  return response.json();
};

export const api = {
  routes: (params?: { vesselType?: string; fuelType?: string; year?: number }) => {
    const query = new URLSearchParams();
    if (params?.vesselType) query.set("vesselType", params.vesselType);
    if (params?.fuelType) query.set("fuelType", params.fuelType);
    if (params?.year) query.set("year", String(params.year));
    const suffix = query.toString() ? `?${query.toString()}` : "";
    return json<Route[]>(`${API_BASE}/routes${suffix}`);
  },
  setBaseline: (routeId: string) => json<void>(`${API_BASE}/routes/${routeId}/baseline`, { method: "POST" }),
  comparison: () => json<ComparisonResponse>(`${API_BASE}/routes/comparison`),
  cb: (shipId: string, year: number) => json<{ shipId: string; year: number; cbGco2eq: number }>(`${API_BASE}/compliance/cb?shipId=${shipId}&year=${year}`),
  adjustedCb: (shipId: string, year: number) =>
    json<{ shipId: string; year: number; adjustedCb: number }>(`${API_BASE}/compliance/adjusted-cb?shipId=${shipId}&year=${year}`),
  bank: (shipId: string, year: number, amount: number) =>
    json<{ cb_before: number; applied: number; cb_after: number }>(`${API_BASE}/banking/bank`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shipId, year, amount })
    }),
  applyBank: (shipId: string, year: number, amount: number) =>
    json<{ cb_before: number; applied: number; cb_after: number }>(`${API_BASE}/banking/apply`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ shipId, year, amount })
    }),
  createPool: (members: Array<{ shipId: string; adjustedCb: number }>) =>
    json<{ poolSum: number; members: Array<{ shipId: string; cbBefore: number; cbAfter: number }> }>(`${API_BASE}/pools`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ members })
    })
};
