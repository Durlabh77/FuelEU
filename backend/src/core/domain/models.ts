export const TARGET_INTENSITY = 89.3368;
export const ENERGY_PER_TON = 41000;

export type Route = {
  id: string;
  routeId: string;
  shipId: string;
  vesselType: string;
  fuelType: string;
  year: number;
  ghgIntensity: number;
  fuelConsumption: number;
  distance: number;
  totalEmissions: number;
  isBaseline: boolean;
};

export type ComparisonRow = {
  routeId: string;
  ghgIntensity: number;
  percentDiff: number;
  compliant: boolean;
  isBaseline: boolean;
};

export type ShipCompliance = {
  shipId: string;
  year: number;
  cbGco2eq: number;
};

export type BankEntry = {
  shipId: string;
  year: number;
  amountGco2eq: number;
};

export type PoolMember = {
  shipId: string;
  cbBefore: number;
  cbAfter: number;
};
