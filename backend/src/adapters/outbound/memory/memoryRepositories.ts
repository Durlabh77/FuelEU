import type { BankEntry, Route, ShipCompliance } from "../../../core/domain/models";
import type { BankingPort, CompliancePort, RouteFilters, RoutesPort } from "../../../core/ports/repositories";

const seededRoutes: Route[] = [
  { id: "1", routeId: "R001", shipId: "S001", vesselType: "Container", fuelType: "HFO", year: 2024, ghgIntensity: 91.0, fuelConsumption: 5000, distance: 12000, totalEmissions: 4500, isBaseline: true },
  { id: "2", routeId: "R002", shipId: "S002", vesselType: "BulkCarrier", fuelType: "LNG", year: 2024, ghgIntensity: 88.0, fuelConsumption: 4800, distance: 11500, totalEmissions: 4200, isBaseline: false },
  { id: "3", routeId: "R003", shipId: "S003", vesselType: "Tanker", fuelType: "MGO", year: 2024, ghgIntensity: 93.5, fuelConsumption: 5100, distance: 12500, totalEmissions: 4700, isBaseline: false },
  { id: "4", routeId: "R004", shipId: "S004", vesselType: "RoRo", fuelType: "HFO", year: 2025, ghgIntensity: 89.2, fuelConsumption: 4900, distance: 11800, totalEmissions: 4300, isBaseline: false },
  { id: "5", routeId: "R005", shipId: "S005", vesselType: "Container", fuelType: "LNG", year: 2025, ghgIntensity: 90.5, fuelConsumption: 4950, distance: 11900, totalEmissions: 4400, isBaseline: false }
];

export class InMemoryRoutesRepo implements RoutesPort {
  private routes = [...seededRoutes];

  async getAll(filters?: RouteFilters): Promise<Route[]> {
    return this.routes.filter((r) => (!filters?.vesselType || r.vesselType === filters.vesselType) && (!filters?.fuelType || r.fuelType === filters.fuelType) && (!filters?.year || r.year === filters.year));
  }

  async getBaseline(): Promise<Route | undefined> {
    return this.routes.find((r) => r.isBaseline);
  }

  async setBaseline(routeId: string): Promise<void> {
    this.routes = this.routes.map((r) => ({ ...r, isBaseline: r.routeId === routeId }));
  }
}

export class InMemoryComplianceRepo implements CompliancePort {
  private snapshots: ShipCompliance[] = [];
  async save(snapshot: ShipCompliance): Promise<void> {
    this.snapshots = this.snapshots.filter((s) => !(s.shipId === snapshot.shipId && s.year === snapshot.year));
    this.snapshots.push(snapshot);
  }
  async get(shipId: string, year: number): Promise<ShipCompliance | undefined> {
    return this.snapshots.find((s) => s.shipId === shipId && s.year === year);
  }
}

export class InMemoryBankingRepo implements BankingPort {
  private entries: BankEntry[] = [];
  async getRecords(shipId: string, year: number): Promise<BankEntry[]> {
    return this.entries.filter((e) => e.shipId === shipId && e.year === year);
  }
  async addRecord(entry: BankEntry): Promise<void> {
    this.entries.push(entry);
  }
}
