import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../infrastructure/api/httpClient";
import type { ComparisonResponse, Route } from "../../core/domain/types";

type Tab = "Routes" | "Compare" | "Banking" | "Pooling";

export const App = () => {
  const [tab, setTab] = useState<Tab>("Routes");
  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-6xl rounded-xl bg-white p-6 shadow">
        <h1 className="text-2xl font-semibold">FuelEU Compliance Dashboard</h1>
        <div className="mt-4 flex gap-2">
          {(["Routes", "Compare", "Banking", "Pooling"] as Tab[]).map((t) => (
            <button key={t} className={`rounded px-4 py-2 ${tab === t ? "bg-blue-600 text-white" : "bg-slate-200"}`} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
        </div>
        <div className="mt-6">{tab === "Routes" ? <RoutesTab /> : tab === "Compare" ? <CompareTab /> : tab === "Banking" ? <BankingTab /> : <PoolingTab />}</div>
      </div>
    </main>
  );
};

const RoutesTab = () => {
  const [routes, setRoutes] = useState<Route[]>([]);
  const [filters, setFilters] = useState({ vesselType: "", fuelType: "", year: "" });

  const load = async () => {
    setRoutes(await api.routes({ vesselType: filters.vesselType || undefined, fuelType: filters.fuelType || undefined, year: filters.year ? Number(filters.year) : undefined }));
  };
  useEffect(() => void load(), []);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input placeholder="vesselType" className="rounded border px-2 py-1" value={filters.vesselType} onChange={(e) => setFilters({ ...filters, vesselType: e.target.value })} />
        <input placeholder="fuelType" className="rounded border px-2 py-1" value={filters.fuelType} onChange={(e) => setFilters({ ...filters, fuelType: e.target.value })} />
        <input placeholder="year" className="rounded border px-2 py-1" value={filters.year} onChange={(e) => setFilters({ ...filters, year: e.target.value })} />
        <button className="rounded bg-blue-600 px-3 py-1 text-white" onClick={load}>
          Apply
        </button>
      </div>
      <table className="w-full border text-sm">
        <thead className="bg-slate-100">
          <tr>{["routeId", "vesselType", "fuelType", "year", "ghgIntensity", "fuelConsumption", "distance", "totalEmissions", "baseline"].map((h) => <th key={h} className="border p-2">{h}</th>)}</tr>
        </thead>
        <tbody>
          {routes.map((r) => (
            <tr key={r.routeId}>
              <td className="border p-2">{r.routeId}</td><td className="border p-2">{r.vesselType}</td><td className="border p-2">{r.fuelType}</td><td className="border p-2">{r.year}</td><td className="border p-2">{r.ghgIntensity}</td><td className="border p-2">{r.fuelConsumption}</td><td className="border p-2">{r.distance}</td><td className="border p-2">{r.totalEmissions}</td>
              <td className="border p-2"><button className="rounded bg-emerald-600 px-2 py-1 text-white disabled:opacity-50" disabled={r.isBaseline} onClick={async () => { await api.setBaseline(r.routeId); await load(); }}>{r.isBaseline ? "Baseline" : "Set Baseline"}</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
};

const CompareTab = () => {
  const [data, setData] = useState<ComparisonResponse | null>(null);
  useEffect(() => {
    void api.comparison().then(setData);
  }, []);
  if (!data) return <p>Loading...</p>;
  return (
    <section className="space-y-4">
      <p className="text-sm text-slate-600">Target intensity: {data.target} gCO2e/MJ</p>
      <table className="w-full border text-sm"><thead className="bg-slate-100"><tr><th className="border p-2">Route</th><th className="border p-2">ghgIntensity</th><th className="border p-2">% difference</th><th className="border p-2">compliant</th></tr></thead><tbody>{data.rows.map((r) => <tr key={r.routeId}><td className="border p-2">{r.routeId}{r.isBaseline ? " (baseline)" : ""}</td><td className="border p-2">{r.ghgIntensity.toFixed(2)}</td><td className="border p-2">{r.percentDiff.toFixed(2)}%</td><td className="border p-2">{r.compliant ? "✅" : "❌"}</td></tr>)}</tbody></table>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data.rows}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="routeId" />
            <YAxis />
            <Tooltip />
            <Bar dataKey="ghgIntensity" fill="#2563eb" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
};

const BankingTab = () => {
  const [shipId, setShipId] = useState("S004");
  const [year, setYear] = useState(2025);
  const [amount, setAmount] = useState(1000);
  const [cb, setCb] = useState<number>(0);
  const [result, setResult] = useState<{ cb_before: number; applied: number; cb_after: number } | null>(null);
  const [error, setError] = useState("");
  const canAction = cb > 0;

  const load = async () => {
    setError("");
    try {
      const snap = await api.cb(shipId, year);
      setCb(snap.cbGco2eq);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <section className="space-y-3">
      <div className="flex gap-2"><input className="rounded border px-2 py-1" value={shipId} onChange={(e) => setShipId(e.target.value)} /><input className="w-28 rounded border px-2 py-1" value={year} onChange={(e) => setYear(Number(e.target.value))} /></div>
      <p>Current CB: <span className={cb > 0 ? "text-emerald-600" : "text-red-600"}>{cb.toFixed(2)}</span></p>
      <div className="flex gap-2">
        <input className="w-32 rounded border px-2 py-1" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
        <button disabled={!canAction} className="rounded bg-blue-600 px-3 py-1 text-white disabled:opacity-50" onClick={async () => setResult(await api.bank(shipId, year, amount))}>Bank</button>
        <button disabled={!canAction} className="rounded bg-indigo-600 px-3 py-1 text-white disabled:opacity-50" onClick={async () => setResult(await api.applyBank(shipId, year, amount))}>Apply</button>
      </div>
      {error && <p className="text-red-600">{error}</p>}
      {result && <div className="rounded border p-3 text-sm"><p>cb_before: {result.cb_before.toFixed(2)}</p><p>applied: {result.applied.toFixed(2)}</p><p>cb_after: {result.cb_after.toFixed(2)}</p></div>}
    </section>
  );
};

const PoolingTab = () => {
  const [rows, setRows] = useState<Array<{ shipId: string; adjustedCb: number }>>([
    { shipId: "S001", adjustedCb: -1200 },
    { shipId: "S004", adjustedCb: 2000 },
    { shipId: "S005", adjustedCb: 500 }
  ]);
  const [poolResult, setPoolResult] = useState<{ poolSum: number; members: Array<{ shipId: string; cbBefore: number; cbAfter: number }> } | null>(null);
  const poolSum = useMemo(() => rows.reduce((sum, r) => sum + r.adjustedCb, 0), [rows]);

  return (
    <section className="space-y-3">
      {rows.map((r, idx) => (
        <div key={r.shipId} className="flex gap-2">
          <input className="rounded border px-2 py-1" value={r.shipId} onChange={(e) => setRows(rows.map((x, i) => i === idx ? { ...x, shipId: e.target.value } : x))} />
          <input className="rounded border px-2 py-1" value={r.adjustedCb} onChange={(e) => setRows(rows.map((x, i) => i === idx ? { ...x, adjustedCb: Number(e.target.value) } : x))} />
        </div>
      ))}
      <p>Pool Sum: <span className={poolSum >= 0 ? "text-emerald-600" : "text-red-600"}>{poolSum.toFixed(2)}</span></p>
      <button disabled={poolSum < 0} className="rounded bg-blue-600 px-3 py-1 text-white disabled:opacity-50" onClick={async () => setPoolResult(await api.createPool(rows))}>Create Pool</button>
      {poolResult && <table className="w-full border text-sm"><thead><tr><th className="border p-2">shipId</th><th className="border p-2">cb_before</th><th className="border p-2">cb_after</th></tr></thead><tbody>{poolResult.members.map((m) => <tr key={m.shipId}><td className="border p-2">{m.shipId}</td><td className="border p-2">{m.cbBefore.toFixed(2)}</td><td className="border p-2">{m.cbAfter.toFixed(2)}</td></tr>)}</tbody></table>}
    </section>
  );
};
