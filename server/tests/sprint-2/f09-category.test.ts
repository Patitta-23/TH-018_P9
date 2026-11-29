import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { app, prisma } from "../../src/app";

let customer1Cookie: string;
let customer2Cookie: string;
let counter1Id: number;
let counter2Id: number;

beforeAll(async () => {
  const c1 = await request(app).post("/api/auth/login").send({ email: "customer1@test.com", password: "password123" });
  customer1Cookie = c1.headers["set-cookie"]?.[0] ?? "";

  const c2 = await request(app).post("/api/auth/login").send({ email: "customer2@test.com", password: "password123" });
  customer2Cookie = c2.headers["set-cookie"]?.[0] ?? "";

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
  await prisma.$executeRawUnsafe(`UPDATE "Counter" SET category = 'GENERAL'`);
  await prisma.$disconnect();
});

describe("F-09: Queue Category Routing", () => {
  it("TEST-23 (AC-23): GET /api/board?category=BILLING filters counters by category", async () => {
    await prisma.$executeRawUnsafe(`UPDATE "Counter" SET category = 'BILLING' WHERE id = ${counter2Id}`);
    await prisma.$executeRawUnsafe(`UPDATE "Counter" SET category = 'GENERAL' WHERE id = ${counter1Id}`);

    const res = await request(app).get("/api/board?category=BILLING");
    expect(res.status).toBe(200);
    expect(res.body.counters).toHaveLength(1);
    expect(res.body.counters[0].id).toBe(counter2Id);
    expect(res.body.counters[0].category).toBe("BILLING");
  });

  it("TEST-24 (AC-24): POST /api/queues/join with { category } routes to OPEN counter with fewest WAITING tickets", async () => {
    await prisma.$executeRawUnsafe(`UPDATE "Counter" SET category = 'GENERAL'`);
    // Customer 1 joins Counter A directly (Counter A now has 1 WAITING, Counter B has 0 WAITING)
    await request(app).post("/api/queues/join").set("Cookie", customer1Cookie).send({ counterId: counter1Id });

    // Customer 2 joins by category GENERAL -> should route to Counter B (0 waiting)
    const joinRes = await request(app).post("/api/queues/join").set("Cookie", customer2Cookie).send({ category: "GENERAL" });
    expect(joinRes.status).toBe(201);
    expect(joinRes.body.ticket.counterId).toBe(counter2Id);
  });

  it("TEST-25 (AC-25): Returns 404 NO_OPEN_COUNTER_FOR_CATEGORY when matching counters are CLOSED", async () => {
    await prisma.$executeRawUnsafe(`UPDATE "Counter" SET category = 'BILLING', status = 'CLOSED' WHERE id = ${counter2Id}`);
    const res = await request(app).post("/api/queues/join").set("Cookie", customer1Cookie).send({ category: "BILLING" });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe("NO_OPEN_COUNTER_FOR_CATEGORY");
  });

  it("TEST-26 (AC-26): Enforces BR-01 DUPLICATE_TICKET when routed counter already has active ticket for customer", async () => {
    await prisma.$executeRawUnsafe(`UPDATE "Counter" SET category = 'BILLING' WHERE id = ${counter2Id}`);
    await request(app).post("/api/queues/join").set("Cookie", customer1Cookie).send({ category: "BILLING" });
    const dupRes = await request(app).post("/api/queues/join").set("Cookie", customer1Cookie).send({ category: "BILLING" });
    expect(dupRes.status).toBe(409);
    expect(dupRes.body.code).toBe("DUPLICATE_TICKET");
  });
});
