import { BankingService, ComplianceService, PoolingService, RoutesService } from "../../src/core/application/services";
import { InMemoryBankingRepo, InMemoryComplianceRepo, InMemoryRoutesRepo } from "../../src/adapters/outbound/memory/memoryRepositories";

describe("application services", () => {
  it("computes comparison and compliance flags", async () => {
    const routes = new InMemoryRoutesRepo();
    const service = new RoutesService(routes);
    const comparison = await service.getComparison();
    expect(comparison.rows.length).toBe(5);
    expect(comparison.rows.some((r) => r.compliant)).toBe(true);
  });

  it("computes and stores CB", async () => {
    const routes = new InMemoryRoutesRepo();
    const compliance = new InMemoryComplianceRepo();
    const service = new ComplianceService(routes, compliance);
    const cb = await service.computeAndStoreCb("S004", 2025);
    expect(cb.cbGco2eq).toBeGreaterThan(0);
  });

  it("banks and applies banked balance", async () => {
    const routes = new InMemoryRoutesRepo();
    const compliance = new InMemoryComplianceRepo();
    const bank = new InMemoryBankingRepo();
    const complianceService = new ComplianceService(routes, compliance);
    await complianceService.computeAndStoreCb("S004", 2025);
    const banking = new BankingService(bank, compliance);
    const banked = await banking.bankSurplus({ shipId: "S004", year: 2025, amount: 1000 });
    expect(banked.cb_after).toBeGreaterThan(0);
    const applied = await banking.applyBanked("S004", 2025, 500);
    expect(applied.cb_after).toBeGreaterThan(applied.cb_before);
  });

  it("creates valid pool with greedy transfer", () => {
    const service = new PoolingService();
    const result = service.createPool([
      { shipId: "S1", adjustedCb: 1000 },
      { shipId: "S2", adjustedCb: -400 },
      { shipId: "S3", adjustedCb: -300 }
    ]);
    expect(result.poolSum).toBeGreaterThanOrEqual(0);
    expect(result.members.find((m) => m.shipId === "S2")?.cbAfter).toBeGreaterThanOrEqual(0);
  });
});
