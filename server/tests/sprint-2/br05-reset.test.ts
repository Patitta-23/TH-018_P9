import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { app, prisma } from "../../src/app";

let operator1Cookie: string;
let operator2Cookie: string;
let customerCookie: string;
let counter1Id: number;

beforeAll(async () => {
  const op1 = await request(app).post("/api/auth/login").send({ email: "operator1@test.com", password: "password123" });
  operator1Cookie = op1.headers["set-cookie"]?.[0] ?? "";

  const op2 = await request(app).post("/api/auth/login").send({ email: "operator2@test.com", password: "password123" });
  operator2Cookie = op2.headers["set-cookie"]?.[0] ?? "";

  const cust = await request(app).post("/api/auth/login").send({ email: "customer1@test.com", password: "password123" });
  customerCookie = cust.headers["set-cookie"]?.[0] ?? "";

  const board = await request(app).get("/api/board");
  counter1Id = board.body.counters.find((c: { name: string }) => c.name === "Counter A")?.id ?? 1;
});

beforeEach(async () => {
  await prisma.queueTicket.deleteMany({});
  await prisma.counter.update({
    where: { id: counter1Id },
    data: { status: "OPEN", currentServing: 0, serviceDate: new Date() },
  });
});

afterAll(async () => {
  await prisma.queueTicket.deleteMany({});
  await prisma.$disconnect();
});

describe("BR-05: Daily Queue Number Reset", () => {
  it("TEST-27 (AC-27): Lazy rollover resets currentServing to 0 and restarts queueNumber at 1 on new serviceDate", async () => {
    const yesterday = new Date(Date.now() - 86_400_000);
    await prisma.counter.update({
      where: { id: counter1Id },
      data: { currentServing: 5, serviceDate: yesterday },
    });

    const joinRes = await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id });
    expect(joinRes.status).toBe(201);
    expect(joinRes.body.ticket.queueNumber).toBe(1);

    const updated = await prisma.counter.findUnique({ where: { id: counter1Id } });
    expect(updated?.currentServing).toBe(0);
  });

  it("TEST-28 (AC-28): POST /api/counters/:id/reset-daily resets currentServing and archives active tickets", async () => {
    await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id });
    const res = await request(app).post(`/api/counters/${counter1Id}/reset-daily`).set("Cookie", operator1Cookie);
    expect(res.status).toBe(200);
    expect(res.body.counter.currentServing).toBe(0);
    expect(res.body.archivedTicketsCount).toBe(1);
  });

  it("TEST-29 (AC-29): Enforces BR-04 & role guard on /reset-daily (403 FORBIDDEN)", async () => {
    const otherOp = await request(app).post(`/api/counters/${counter1Id}/reset-daily`).set("Cookie", operator2Cookie);
    expect(otherOp.status).toBe(403);

    const cust = await request(app).post(`/api/counters/${counter1Id}/reset-daily`).set("Cookie", customerCookie);
    expect(cust.status).toBe(403);
  });
});
