import request from "supertest";
import { createApp } from "../../src/infrastructure/server/app";

describe("http endpoints", () => {
  const app = createApp();

  it("lists routes", async () => {
    const response = await request(app).get("/routes");
    expect(response.status).toBe(200);
    expect(response.body.length).toBe(5);
  });

  it("supports comparison endpoint", async () => {
    const response = await request(app).get("/routes/comparison");
    expect(response.status).toBe(200);
    expect(response.body.rows.length).toBeGreaterThan(0);
  });

  it("rejects over-applying banked balance", async () => {
    await request(app).get("/compliance/cb?shipId=S004&year=2025");
    await request(app).post("/banking/bank").send({ shipId: "S004", year: 2025, amount: 1000 });
    const response = await request(app).post("/banking/apply").send({ shipId: "S004", year: 2025, amount: 5000 });
    expect(response.status).toBe(400);
  });
});
