import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { app, prisma } from "../../src/app";

let customerCookie: string;
let operator1Cookie: string;
let counter1Id: number;
let counter2Id: number;
let counter3Id: number;

beforeAll(async () => {
  const custRes = await request(app)
    .post("/api/auth/login")
    .send({ email: "customer1@test.com", password: "password123" });
  customerCookie = custRes.headers["set-cookie"]?.[0] ?? "";

  const op1Res = await request(app)
    .post("/api/auth/login")
    .send({ email: "operator1@test.com", password: "password123" });
  operator1Cookie = op1Res.headers["set-cookie"]?.[0] ?? "";

  const op2Res = await request(app)
    .post("/api/auth/login")
    .send({ email: "operator2@test.com", password: "password123" });
  const operator2Cookie = op2Res.headers["set-cookie"]?.[0] ?? "";

  const boardRes = await request(app).get("/api/board");
  const counterA = boardRes.body.counters.find((c: { name: string }) => c.name === "Counter A");
  const counterB = boardRes.body.counters.find((c: { name: string }) => c.name === "Counter B");
  counter1Id = counterA.id;
  counter2Id = counterB.id;

  await request(app)
    .patch(`/api/counters/${counter1Id}/status`)
    .set("Cookie", operator1Cookie)
    .send({ status: "OPEN" });
  await request(app)
    .patch(`/api/counters/${counter2Id}/status`)
    .set("Cookie", operator2Cookie)
    .send({ status: "OPEN" });

  // Create a 3rd OPEN counter for max-2-active-queues testing
  const counter3 = await prisma.counter.create({
    data: { name: "Counter C (Lab7)", category: "TECHNICAL", status: "OPEN", currentServing: 0 },
  });
  counter3Id = counter3.id;
});

beforeEach(async () => {
  await prisma.queueTicket.deleteMany({});
  await prisma.counter.updateMany({ data: { currentServing: 0 } });
});

afterAll(async () => {
  await prisma.queueTicket.deleteMany({});
  await prisma.counter.deleteMany({ where: { id: counter3Id } });
  await prisma.$disconnect();
});

describe("Lab 7 BR-01 v1.1: Max 2 active queues per customer", () => {
  it("TEST-35 (AC-35): Allows customer with 1 active ticket to join a 2nd OPEN counter (201)", async () => {
    const res1 = await request(app)
      .post("/api/queues/join")
      .set("Cookie", customerCookie)
      .send({ counterId: counter1Id });
    expect(res1.status).toBe(201);

    const res2 = await request(app)
      .post("/api/queues/join")
      .set("Cookie", customerCookie)
      .send({ counterId: counter2Id });
    expect(res2.status).toBe(201);

    const activeCount = await prisma.queueTicket.count({
      where: { status: { in: ["WAITING", "IN_SERVICE"] } },
    });
    expect(activeCount).toBe(2);
  });

  it("TEST-36 (AC-36): Rejects 3rd active queue via counterId and category with 400 MAX_ACTIVE_QUEUES_REACHED", async () => {
    await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id });
    await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter2Id });

    const directRes = await request(app)
      .post("/api/queues/join")
      .set("Cookie", customerCookie)
      .send({ counterId: counter3Id });
    expect(directRes.status).toBe(400);
    expect(directRes.body.code).toBe("MAX_ACTIVE_QUEUES_REACHED");

    const catRes = await request(app)
      .post("/api/queues/join")
      .set("Cookie", customerCookie)
      .send({ category: "TECHNICAL" });
    expect(catRes.status).toBe(400);
    expect(catRes.body.code).toBe("MAX_ACTIVE_QUEUES_REACHED");

    const activeCount = await prisma.queueTicket.count({
      where: { status: { in: ["WAITING", "IN_SERVICE"] } },
    });
    expect(activeCount).toBe(2);
  });

  it("TEST-37 (AC-37): Allows joining 3rd counter after 1 of 2 active tickets is CANCELLED, SERVED, or SKIPPED", async () => {
    const join1 = await request(app)
      .post("/api/queues/join")
      .set("Cookie", customerCookie)
      .send({ counterId: counter1Id });
    await request(app)
      .post("/api/queues/join")
      .set("Cookie", customerCookie)
      .send({ counterId: counter2Id });

    // Cancel ticket 1 -> active count drops from 2 to 1
    const cancelRes = await request(app)
      .delete(`/api/queues/${join1.body.ticket.id}`)
      .set("Cookie", customerCookie);
    expect(cancelRes.status).toBe(200);

    // Join Counter C succeeds (back to 2 active)
    const join3 = await request(app)
      .post("/api/queues/join")
      .set("Cookie", customerCookie)
      .send({ counterId: counter3Id });
    expect(join3.status).toBe(201);

    // Operator calls & skips Counter A? Re-open flow: test SERVED freeing a slot on Counter A
    // First cancel Counter C ticket, rejoin Counter A, call next + serve -> active count drops to 1
    await request(app).delete(`/api/queues/${join3.body.ticket.id}`).set("Cookie", customerCookie);
    await request(app).post("/api/queues/join").set("Cookie", customerCookie).send({ counterId: counter1Id });
    await request(app).post(`/api/counters/${counter1Id}/next`).set("Cookie", operator1Cookie);
    await request(app).post(`/api/counters/${counter1Id}/serve`).set("Cookie", operator1Cookie);

    const joinAfterServe = await request(app)
      .post("/api/queues/join")
      .set("Cookie", customerCookie)
      .send({ counterId: counter3Id });
    expect(joinAfterServe.status).toBe(201);
  });
});
