import express from "express";
import { z } from "zod";
import { BankingService, ComplianceService, PoolingService, RoutesService } from "../../../core/application/services";

export const buildHttpRouter = (
  routesService: RoutesService,
  complianceService: ComplianceService,
  bankingService: BankingService,
  poolingService: PoolingService
) => {
  const router = express.Router();

  router.get("/routes", async (req, res) => {
    const year = req.query.year ? Number(req.query.year) : undefined;
    const routes = await routesService.getRoutes({
      vesselType: req.query.vesselType as string | undefined,
      fuelType: req.query.fuelType as string | undefined,
      year
    });
    res.json(routes);
  });

  router.post("/routes/:id/baseline", async (req, res) => {
    await routesService.setBaseline(req.params.id);
    res.status(204).send();
  });

  router.get("/routes/comparison", async (_req, res) => {
    res.json(await routesService.getComparison());
  });

  router.get("/compliance/cb", async (req, res) => {
    const shipId = String(req.query.shipId);
    const year = Number(req.query.year);
    res.json(await complianceService.computeAndStoreCb(shipId, year));
  });

  router.get("/compliance/adjusted-cb", async (req, res) => {
    const shipId = String(req.query.shipId);
    const year = Number(req.query.year);
    res.json(await bankingService.adjustedCb(shipId, year));
  });

  router.get("/banking/records", async (req, res) => {
    res.json(await bankingService.getRecords(String(req.query.shipId), Number(req.query.year)));
  });

  router.post("/banking/bank", async (req, res) => {
    res.json(await bankingService.bankSurplus(req.body));
  });

  router.post("/banking/apply", async (req, res) => {
    const schema = z.object({ shipId: z.string(), year: z.number(), amount: z.number().positive() });
    const payload = schema.parse(req.body);
    res.json(await bankingService.applyBanked(payload.shipId, payload.year, payload.amount));
  });

  router.post("/pools", async (req, res) => {
    const schema = z.object({ members: z.array(z.object({ shipId: z.string(), adjustedCb: z.number() })).min(2) });
    const payload = schema.parse(req.body);
    res.json(poolingService.createPool(payload.members));
  });

  return router;
};
