import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { app, prisma } from "../../src/app";

let operator1Cookie: string;
let operator2Cookie: string;
let customerCookie: string;
let counter1Id: number;
let counter2Id: number;

beforeAll(async () => {
  const op1 = await request(app).post("/api/auth/login").send({ email: "operator1@test.com", password: "password123" });
  operator1Cookie = op1.headers["set-cookie"]?.[0] ?? "";

  const op2 = await request(app).post("/api/auth/login").send({ email: "operator2@test.com", password: "password123" });
  operator2Cookie = op2.headers["set-cookie"]?.[0] ?? "";

  const cust = await request(app).post("/api/auth/login").send({ email: "customer1@test.com", password: "password123" });
  customerCookie = cust.headers["set-cookie"]?.[0] ?? "";

  const board = await request(app).get("/api/board");
  counter1Id = board.body.counters.find((c: { name: string }) => c.name === "Counter A")?.id ?? 1;
  counter2Id = board.body.counters.find((c: { name: string }) => c.name === "Counter B")?.id ?? 2;
});

beforeEach(async () => {
  await prisma.queueTicket.deleteMany({});
  await prisma.counter.update({ where: { id: counter1Id }, data: { status: "OPEN", currentServing: 0 } });
  await prisma.counter.update({ where: { id: counter2Id }, data: { status: "OPEN", currentServing: 0 } });
});

afterAll(async () => {
  await prisma.queueTicket.deleteMany({});
  await prisma.$disconnect();
});

describe("F-08: POST /api/counters/:id/skip — Skip / No-Show Handling", () => {
  it("TEST-19 (AC-19): Operator skips current IN_SERVICE ticket and can call next", async () => {
    await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id });
    await request(app).post(`/api/counters/${counter1Id}/next`).set("Cookie", operator1Cookie);

    const skipRes = await request(app).post(`/api/counters/${counter1Id}/skip`).set("Cookie", operator1Cookie);
    expect(skipRes.status).toBe(200);
    expect(skipRes.body.ticket.status).toBe("SKIPPED");
    const persisted = await prisma.queueTicket.findUniqueOrThrow({ where: { id: skipRes.body.ticket.id } });
    expect(persisted.status).toBe("SKIPPED");
    const rejoin = await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id });
    expect(rejoin.status).toBe(201);
    const next = await request(app).post(`/api/counters/${counter1Id}/next`).set("Cookie", operator1Cookie);
    expect(next.status).toBe(200);
    expect(next.body.ticket.id).toBe(rejoin.body.ticket.id);
  });

  it("TEST-20 (AC-20): Returns 404 NO_IN_SERVICE when no ticket is IN_SERVICE", async () => {
    const skipRes = await request(app).post(`/api/counters/${counter1Id}/skip`).set("Cookie", operator1Cookie);
    expect(skipRes.status).toBe(404);
    expect(skipRes.body.code).toBe("NO_IN_SERVICE");
  });

  it("TEST-20b (AC-20b): Returns 400 COUNTER_CLOSED and leaves IN_SERVICE ticket unchanged when counter is CLOSED", async () => {
    const joinRes = await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id });
    await request(app).post(`/api/counters/${counter1Id}/next`).set("Cookie", operator1Cookie);
    await request(app)
      .patch(`/api/counters/${counter1Id}/status`)
      .set("Cookie", operator1Cookie)
      .send({ status: "CLOSED" });

    const skipRes = await request(app).post(`/api/counters/${counter1Id}/skip`).set("Cookie", operator1Cookie);
    expect(skipRes.status).toBe(400);
    expect(skipRes.body.code).toBe("COUNTER_CLOSED");

    const persisted = await prisma.queueTicket.findUniqueOrThrow({ where: { id: joinRes.body.ticket.id } });
    expect(persisted.status).toBe("IN_SERVICE");
  });

  it("TEST-21 (AC-21): Enforces BR-04 & role guard (403 FORBIDDEN)", async () => {
    const otherOpRes = await request(app).post(`/api/counters/${counter1Id}/skip`).set("Cookie", operator2Cookie);
    expect(otherOpRes.status).toBe(403);
    expect(otherOpRes.body.code).toBe("FORBIDDEN");

    const custRes = await request(app).post(`/api/counters/${counter1Id}/skip`).set("Cookie", customerCookie);
    expect(custRes.status).toBe(403);
    expect(custRes.body.code).toBe("FORBIDDEN");
  });

  it("TEST-21b (AC-21b): Rejects unauthenticated (401) and forbidden (403) requests without mutating DB state", async () => {
    const joinRes = await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id });
    await request(app).post(`/api/counters/${counter1Id}/next`).set("Cookie", operator1Cookie);

    const unauthRes = await request(app).post(`/api/counters/${counter1Id}/skip`);
    expect(unauthRes.status).toBe(401);
    expect(unauthRes.body.code).toBe("UNAUTHORIZED");

    const otherOpRes = await request(app).post(`/api/counters/${counter1Id}/skip`).set("Cookie", operator2Cookie);
    expect(otherOpRes.status).toBe(403);
    expect(otherOpRes.body.code).toBe("FORBIDDEN");

    const custRes = await request(app).post(`/api/counters/${counter1Id}/skip`).set("Cookie", customerCookie);
    expect(custRes.status).toBe(403);
    expect(custRes.body.code).toBe("FORBIDDEN");

    const persisted = await prisma.queueTicket.findUniqueOrThrow({ where: { id: joinRes.body.ticket.id } });
    expect(persisted.status).toBe("IN_SERVICE");
  });

  it("TEST-22 (AC-22): Skipped customer can join the same counter again", async () => {
    await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id });
    await request(app).post(`/api/counters/${counter1Id}/next`).set("Cookie", operator1Cookie);
    await request(app).post(`/api/counters/${counter1Id}/skip`).set("Cookie", operator1Cookie);

    const rejoinRes = await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id });
    expect(rejoinRes.status).toBe(201);
    expect(rejoinRes.body.ticket.queueNumber).toBe(2);
  });
});
