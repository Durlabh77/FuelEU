import { z } from "zod";
import {
  ENERGY_PER_TON,
  TARGET_INTENSITY,
  type ComparisonRow,
  type PoolMember,
  type ShipCompliance
} from "../domain/models";
import { type BankingPort, type CompliancePort, type RouteFilters, type RoutesPort } from "../ports/repositories";

export class RoutesService {
  constructor(private readonly routesPort: RoutesPort) {}

  getRoutes(filters?: RouteFilters) {
    return this.routesPort.getAll(filters);
  }

  async setBaseline(routeId: string) {
    await this.routesPort.setBaseline(routeId);
  }

  async getComparison(): Promise<{ target: number; rows: ComparisonRow[] }> {
    const baseline = await this.routesPort.getBaseline();
    if (!baseline) {
      throw new Error("Baseline route is not set");
    }
    const routes = await this.routesPort.getAll();
    const rows = routes.map((r) => ({
      routeId: r.routeId,
      ghgIntensity: r.ghgIntensity,
      percentDiff: ((r.ghgIntensity / baseline.ghgIntensity) - 1) * 100,
      compliant: r.ghgIntensity <= TARGET_INTENSITY,
      isBaseline: r.routeId === baseline.routeId
    }));
    return { target: TARGET_INTENSITY, rows };
  }
}

export class ComplianceService {
  constructor(private readonly routesPort: RoutesPort, private readonly compliancePort: CompliancePort) {}

  async computeAndStoreCb(shipId: string, year: number): Promise<ShipCompliance> {
    const route = (await this.routesPort.getAll({ year })).find((r) => r.shipId === shipId);
    if (!route) {
      throw new Error("Route for ship/year not found");
    }
    const energy = route.fuelConsumption * ENERGY_PER_TON;
    const cbGco2eq = (TARGET_INTENSITY - route.ghgIntensity) * energy;
    const snapshot = { shipId, year, cbGco2eq };
    await this.compliancePort.save(snapshot);
    return snapshot;
  }
}

const bankSchema = z.object({
  shipId: z.string().min(1),
  year: z.number().int(),
  amount: z.number().positive()
});

export class BankingService {
  constructor(private readonly bankingPort: BankingPort, private readonly compliancePort: CompliancePort) {}

  async getRecords(shipId: string, year: number) {
    return this.bankingPort.getRecords(shipId, year);
  }

  async bankSurplus(input: z.infer<typeof bankSchema>) {
    const payload = bankSchema.parse(input);
    const cb = await this.compliancePort.get(payload.shipId, payload.year);
    if (!cb || cb.cbGco2eq <= 0) throw new Error("CB must be positive to bank");
    if (payload.amount > cb.cbGco2eq) throw new Error("Cannot bank more than CB");
    await this.bankingPort.addRecord({ shipId: payload.shipId, year: payload.year, amountGco2eq: payload.amount });
    return { cb_before: cb.cbGco2eq, applied: payload.amount, cb_after: cb.cbGco2eq - payload.amount };
  }

  async applyBanked(shipId: string, year: number, amount: number) {
    const cb = await this.compliancePort.get(shipId, year);
    if (!cb) throw new Error("CB snapshot missing");
    const available = (await this.bankingPort.getRecords(shipId, year)).reduce((sum, r) => sum + r.amountGco2eq, 0);
    if (amount > available) throw new Error("Requested amount exceeds banked surplus");
    await this.bankingPort.addRecord({ shipId, year, amountGco2eq: -amount });
    return { cb_before: cb.cbGco2eq, applied: amount, cb_after: cb.cbGco2eq + amount };
  }

  async adjustedCb(shipId: string, year: number) {
    const cb = await this.compliancePort.get(shipId, year);
    if (!cb) throw new Error("CB snapshot missing");
    const net = (await this.bankingPort.getRecords(shipId, year)).reduce((sum, r) => sum + r.amountGco2eq, 0);
    return { shipId, year, adjustedCb: cb.cbGco2eq - net };
  }
}

export class PoolingService {
  createPool(members: Array<{ shipId: string; adjustedCb: number }>): { poolSum: number; members: PoolMember[] } {
    const poolSum = members.reduce((sum, m) => sum + m.adjustedCb, 0);
    if (poolSum < 0) throw new Error("Invalid pool: sum(adjustedCB) must be >= 0");
    const sorted = [...members].sort((a, b) => b.adjustedCb - a.adjustedCb);
    const deficits = sorted.filter((m) => m.adjustedCb < 0);
    const surpluses = sorted.filter((m) => m.adjustedCb > 0).map((s) => ({ ...s }));
    const after = new Map(sorted.map((m) => [m.shipId, m.adjustedCb]));
    for (const deficit of deficits) {
      let need = Math.abs(deficit.adjustedCb);
      for (const surplus of surpluses) {
        if (need <= 0 || surplus.adjustedCb <= 0) continue;
        const transfer = Math.min(need, surplus.adjustedCb);
        need -= transfer;
        surplus.adjustedCb -= transfer;
        after.set(deficit.shipId, (after.get(deficit.shipId) ?? 0) + transfer);
        after.set(surplus.shipId, (after.get(surplus.shipId) ?? 0) - transfer);
      }
    }
    const result = sorted.map((m) => ({ shipId: m.shipId, cbBefore: m.adjustedCb, cbAfter: after.get(m.shipId) ?? m.adjustedCb }));
    for (const item of result) {
      if (item.cbBefore < 0 && item.cbAfter < item.cbBefore) throw new Error("Deficit ship cannot exit worse");
      if (item.cbBefore > 0 && item.cbAfter < 0) throw new Error("Surplus ship cannot exit negative");
    }
    return { poolSum, members: result };
  }
}
