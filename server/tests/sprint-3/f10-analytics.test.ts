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
  await prisma.counter.update({ where: { id: counter1Id }, data: { status: "OPEN", currentServing: 0 } });
});

afterAll(async () => {
  await prisma.queueTicket.deleteMany({});
  await prisma.$disconnect();
});

describe("Sprint 3 F-10: Operator Counter Analytics", () => {
  it("TEST-30 (AC-30): Returns zeroed analytics when counter has no tickets", async () => {
    const res = await request(app).get(`/api/counters/${counter1Id}/analytics`).set("Cookie", operator1Cookie);
    expect(res.status).toBe(200);
    expect(res.body.analytics).toMatchObject({
      counterId: counter1Id,
      servedCount: 0,
      skippedCount: 0,
      cancelledCount: 0,
      waitingCount: 0,
      avgWaitMinutes: 0,
    });
  });

  it("TEST-31 (AC-31): Computes servedCount, skippedCount, waitingCount, and avgWaitMinutes accurately", async () => {
    // Join & serve #1
    await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id });
    await request(app).post(`/api/counters/${counter1Id}/next`).set("Cookie", operator1Cookie);
    await request(app).post(`/api/counters/${counter1Id}/serve`).set("Cookie", operator1Cookie);

    // Join & skip #2
    await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id });
    await request(app).post(`/api/counters/${counter1Id}/next`).set("Cookie", operator1Cookie);
    await request(app).post(`/api/counters/${counter1Id}/skip`).set("Cookie", operator1Cookie);

    // Join #3 (stays WAITING)
    await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id });

    const res = await request(app).get(`/api/counters/${counter1Id}/analytics`).set("Cookie", operator1Cookie);
    expect(res.status).toBe(200);
    expect(res.body.analytics.servedCount).toBe(1);
    expect(res.body.analytics.skippedCount).toBe(1);
    expect(res.body.analytics.waitingCount).toBe(1);
    expect(typeof res.body.analytics.avgWaitMinutes).toBe("number");
  });

  it("TEST-32 (AC-32): Enforces BR-04 (403 FORBIDDEN for other operator)", async () => {
    const res = await request(app).get(`/api/counters/${counter1Id}/analytics`).set("Cookie", operator2Cookie);
    expect(res.status).toBe(403);
    expect(res.body.code).toBe("FORBIDDEN");
  });

  it("TEST-33 (AC-33): Rejects unauthenticated (401) and customer (403) requests", async () => {
    const unauth = await request(app).get(`/api/counters/${counter1Id}/analytics`);
    expect(unauth.status).toBe(401);

    const cust = await request(app).get(`/api/counters/${counter1Id}/analytics`).set("Cookie", customerCookie);
    expect(cust.status).toBe(403);
  });

  it("TEST-34 (AC-34): avgWaitMinutes excludes service duration by using calledAt - createdAt", async () => {
    const joinRes = await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id });
    expect(joinRes.status).toBe(201);
    const ticketId = joinRes.body.ticket.id as number;

    const nextRes = await request(app).post(`/api/counters/${counter1Id}/next`).set("Cookie", operator1Cookie);
    expect(nextRes.status).toBe(200);
    expect(nextRes.body.ticket.calledAt).toBeTruthy();

    const serveRes = await request(app).post(`/api/counters/${counter1Id}/serve`).set("Cookie", operator1Cookie);
    expect(serveRes.status).toBe(200);

    // Simulate 2 min wait (createdAt -> calledAt) and 8 min service (calledAt -> updatedAt)
    const now = Date.now();
    const createdAt = new Date(now - 10 * 60_000);
    const calledAt = new Date(now - 8 * 60_000);
    await prisma.queueTicket.update({
      where: { id: ticketId },
      data: { createdAt, calledAt },
    });

    const analyticsRes = await request(app).get(`/api/counters/${counter1Id}/analytics`).set("Cookie", operator1Cookie);
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.analytics.avgWaitMinutes).toBe(2);
  });
});
