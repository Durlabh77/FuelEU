import type { BankEntry, Route, ShipCompliance } from "../domain/models";

export type RouteFilters = {
  vesselType?: string;
  fuelType?: string;
  year?: number;
};

export interface RoutesPort {
  getAll(filters?: RouteFilters): Promise<Route[]>;
  getBaseline(): Promise<Route | undefined>;
  setBaseline(routeId: string): Promise<void>;
}

export interface CompliancePort {
  save(snapshot: ShipCompliance): Promise<void>;
  get(shipId: string, year: number): Promise<ShipCompliance | undefined>;
}

export interface BankingPort {
  getRecords(shipId: string, year: number): Promise<BankEntry[]>;
  addRecord(entry: BankEntry): Promise<void>;
}
