import cors from "cors";
import express from "express";
import { buildHttpRouter } from "../../adapters/inbound/http/routes";
import { InMemoryBankingRepo, InMemoryComplianceRepo, InMemoryRoutesRepo } from "../../adapters/outbound/memory/memoryRepositories";
import { BankingService, ComplianceService, PoolingService, RoutesService } from "../../core/application/services";

export const createApp = () => {
  const routesRepo = new InMemoryRoutesRepo();
  const complianceRepo = new InMemoryComplianceRepo();
  const bankingRepo = new InMemoryBankingRepo();

  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use(
    buildHttpRouter(
      new RoutesService(routesRepo),
      new ComplianceService(routesRepo, complianceRepo),
      new BankingService(bankingRepo, complianceRepo),
      new PoolingService()
    )
  );
  app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    const message = error instanceof Error ? error.message : "Internal error";
    res.status(400).json({ error: message });
  });
  return app;
};
