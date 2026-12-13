import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { app, prisma } from "../../src/app";

import { resetDailyQueues } from "../../src/services/daily-reset";

let operator1Cookie: string;
let operator2Cookie: string;
let customerCookie: string;
let customer2Cookie: string;
let counter1Id: number;

beforeAll(async () => {
  const op1 = await request(app).post("/api/auth/login").send({ email: "operator1@test.com", password: "password123" });
  operator1Cookie = op1.headers["set-cookie"]?.[0] ?? "";

  const op2 = await request(app).post("/api/auth/login").send({ email: "operator2@test.com", password: "password123" });
  operator2Cookie = op2.headers["set-cookie"]?.[0] ?? "";

  const cust = await request(app).post("/api/auth/login").send({ email: "customer1@test.com", password: "password123" });
  customerCookie = cust.headers["set-cookie"]?.[0] ?? "";

  const cust2 = await request(app).post("/api/auth/login").send({ email: "customer2@test.com", password: "password123" });
  customer2Cookie = cust2.headers["set-cookie"]?.[0] ?? "";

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

  it("REG-S2-03: scheduled reset preserves history and is a no-op on repeated same-day runs", async () => {
    const join = await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id });
    expect(join.status).toBe(201);
    const yesterday = new Date(Date.now() - 86_400_000);
    await prisma.queueTicket.update({ where: { id: join.body.ticket.id }, data: { createdAt: yesterday } });
    await prisma.counter.update({ where: { id: counter1Id }, data: { serviceDate: yesterday, currentServing: 7 } });
    expect(await resetDailyQueues(prisma)).toBe(1);
    expect((await prisma.queueTicket.findUniqueOrThrow({ where: { id: join.body.ticket.id } })).status).toBe("CANCELLED");
    const next = await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id });
    expect(next.status).toBe(201);
    expect(next.body.ticket.queueNumber).toBe(1);
    expect(await resetDailyQueues(prisma)).toBe(0);
    expect((await prisma.queueTicket.findUniqueOrThrow({ where: { id: next.body.ticket.id } })).status).toBe("WAITING");
  });

  it("REG-S2-01: cancelling a ticket does not reuse its number on the same service day", async () => {
    const first = await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id });
    expect(first.status).toBe(201);
    const cancelled = await request(app).delete("/api/queues/my-ticket").set("Cookie", customerCookie).query({ ticket_id: first.body.ticket.id });
    expect(cancelled.status).toBe(200);
    const second = await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id });
    expect(second.status).toBe(201);
    expect(second.body.ticket.queueNumber).toBe(first.body.ticket.queueNumber + 1);
  });

  it("REG-S2-02: concurrent joins by one customer create only one active ticket", async () => {
    const results = await Promise.all(Array.from({ length: 3 }, () =>
      request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id })
    ));
    expect(results.map(r => r.status).sort()).toEqual([201, 400, 400]);
    expect(await prisma.queueTicket.count({ where: { counterId: counter1Id, status: "WAITING" } })).toBe(1);
  });

  it("REG-S2-04: concurrent joins by different customers allocate unique sequential numbers", async () => {
    const [r1, r2] = await Promise.all([
      request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id }),
      request(app).post("/api/queues/join").set("Cookie", customer2Cookie).send({ counterId: counter1Id }),
    ]);
    expect([r1.status, r2.status]).toEqual([201, 201]);
    const numbers = [r1.body.ticket.queueNumber, r2.body.ticket.queueNumber].sort((a, b) => a - b);
    expect(numbers).toEqual([1, 2]);
  });

  it("TEST-29 (AC-29): Enforces BR-04 & role guard on /reset-daily (403 FORBIDDEN)", async () => {
    const otherOp = await request(app).post(`/api/counters/${counter1Id}/reset-daily`).set("Cookie", operator2Cookie);
    expect(otherOp.status).toBe(403);

    const cust = await request(app).post(`/api/counters/${counter1Id}/reset-daily`).set("Cookie", customerCookie);
    expect(cust.status).toBe(403);
  });

  it("TEST-29b: Rejects unauthenticated (401) and invalid counterId (400) without mutating DB", async () => {
    const join = await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id });
    expect(join.status).toBe(201);

    const unauth = await request(app).post(`/api/counters/${counter1Id}/reset-daily`);
    expect(unauth.status).toBe(401);
    expect(unauth.body.code).toBe("UNAUTHORIZED");

    const badId = await request(app).post("/api/counters/not-a-number/reset-daily").set("Cookie", operator1Cookie);
    expect(badId.status).toBe(400);
    expect(badId.body.code).toBe("INVALID_COUNTER_ID");

    const persisted = await prisma.queueTicket.findUniqueOrThrow({ where: { id: join.body.ticket.id } });
    expect(persisted.status).toBe("WAITING");
  });
});
