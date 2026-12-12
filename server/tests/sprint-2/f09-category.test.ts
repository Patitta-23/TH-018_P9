import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import request from "supertest";
import { app, prisma } from "../../src/app";

let customer1Cookie: string;
let customer2Cookie: string;
let operator1Cookie: string;
let counter1Id: number;
let counter2Id: number;

beforeAll(async () => {
  const c1 = await request(app).post("/api/auth/login").send({ email: "customer1@test.com", password: "password123" });
  customer1Cookie = c1.headers["set-cookie"]?.[0] ?? "";

  const c2 = await request(app).post("/api/auth/login").send({ email: "customer2@test.com", password: "password123" });
  customer2Cookie = c2.headers["set-cookie"]?.[0] ?? "";

  const op1 = await request(app).post("/api/auth/login").send({ email: "operator1@test.com", password: "password123" });
  operator1Cookie = op1.headers["set-cookie"]?.[0] ?? "";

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
    await prisma.counter.update({ where: { id: counter2Id }, data: { category: "BILLING" } });
    await prisma.counter.update({ where: { id: counter1Id }, data: { category: "GENERAL" } });

    const res = await request(app).get("/api/board?category=BILLING");
    expect(res.status).toBe(200);
    expect(res.body.counters).toHaveLength(1);
    expect(res.body.counters[0].id).toBe(counter2Id);
    expect(res.body.counters[0].category).toBe("BILLING");
  });

  it("TEST-23b (AC-23b): Tie-break routes to lowest OPEN counter ID when WAITING counts are equal", async () => {
    await prisma.counter.updateMany({ data: { category: "GENERAL" } });
    const lowestId = Math.min(counter1Id, counter2Id);

    const joinRes = await request(app).post("/api/queues/join").set("Cookie", customer1Cookie).send({ category: "GENERAL" });
    expect(joinRes.status).toBe(201);
    expect(joinRes.body.ticket.counterId).toBe(lowestId);
    expect(joinRes.body.ticket.category).toBe("GENERAL");
  });

  it("TEST-23c (AC-23c): Preserves Sprint 1 /api/board compatibility, ?category=ALL, and direct counterId join", async () => {
    await prisma.counter.update({ where: { id: counter1Id }, data: { category: "GENERAL" } });
    await prisma.counter.update({ where: { id: counter2Id }, data: { category: "BILLING" } });

    const defaultBoard = await request(app).get("/api/board");
    expect(defaultBoard.status).toBe(200);
    expect(defaultBoard.body.counters).toHaveLength(2);
    expect(defaultBoard.body.counters[0]).not.toHaveProperty("category");

    const allBoard = await request(app).get("/api/board?category=ALL");
    expect(allBoard.status).toBe(200);
    expect(allBoard.body.counters).toHaveLength(2);
    expect(allBoard.body.counters.map((c: { category: string }) => c.category)).toEqual(
      expect.arrayContaining(["GENERAL", "BILLING"])
    );

    const directJoin = await request(app).post("/api/queues/join").set("Cookie", customer1Cookie).send({ counterId: counter2Id });
    expect(directJoin.status).toBe(201);
    expect(directJoin.body.ticket.counterId).toBe(counter2Id);
  });

  it("TEST-24 (AC-24): POST /api/queues/join with { category } routes to OPEN counter with fewest WAITING tickets", async () => {
    await prisma.counter.updateMany({ data: { category: "GENERAL" } });
    // Customer 1 joins Counter A directly (Counter A now has 1 WAITING, Counter B has 0 WAITING)
    await request(app).post("/api/queues/join").set("Cookie", customer1Cookie).send({ counterId: counter1Id });

    // Customer 2 joins by category GENERAL -> should route to Counter B (0 waiting)
    const joinRes = await request(app).post("/api/queues/join").set("Cookie", customer2Cookie).send({ category: "GENERAL" });
    expect(joinRes.status).toBe(201);
    expect(joinRes.body.ticket.counterId).toBe(counter2Id);
  });

  it("TEST-24b (AC-24b): Persists category-routed ticket in DB and retrieves it via GET /api/queues/my-ticket", async () => {
    await prisma.counter.update({ where: { id: counter1Id }, data: { category: "GENERAL" } });
    await prisma.counter.update({ where: { id: counter2Id }, data: { category: "BILLING" } });

    const joinRes = await request(app).post("/api/queues/join").set("Cookie", customer1Cookie).send({ category: "BILLING" });
    expect(joinRes.status).toBe(201);
    const ticketId = joinRes.body.ticket.id;

    const persisted = await prisma.queueTicket.findUniqueOrThrow({ where: { id: ticketId } });
    expect(persisted.counterId).toBe(counter2Id);
    expect(persisted.status).toBe("WAITING");

    const myTicketRes = await request(app).get("/api/queues/my-ticket").set("Cookie", customer1Cookie);
    expect(myTicketRes.status).toBe(200);
    expect(myTicketRes.body.ticket.id).toBe(ticketId);
    expect(myTicketRes.body.ticket.counterId).toBe(counter2Id);
  });

  it("TEST-25 (AC-25): Returns 404 NO_OPEN_COUNTER_FOR_CATEGORY when matching counters are CLOSED", async () => {
    await prisma.counter.update({ where: { id: counter2Id }, data: { category: "BILLING", status: "CLOSED" } });
    const res = await request(app).post("/api/queues/join").set("Cookie", customer1Cookie).send({ category: "BILLING" });
    expect(res.status).toBe(404);
    expect(res.body.code).toBe("NO_OPEN_COUNTER_FOR_CATEGORY");
  });

  it("TEST-25b (AC-25b): Rejects missing/blank join input (400 MISSING_FIELDS) and unknown category (404)", async () => {
    const emptyRes = await request(app).post("/api/queues/join").set("Cookie", customer1Cookie).send({});
    expect(emptyRes.status).toBe(400);
    expect(emptyRes.body.code).toBe("MISSING_FIELDS");

    const blankRes = await request(app).post("/api/queues/join").set("Cookie", customer1Cookie).send({ category: "   " });
    expect(blankRes.status).toBe(400);
    expect(blankRes.body.code).toBe("MISSING_FIELDS");

    const unknownRes = await request(app).post("/api/queues/join").set("Cookie", customer1Cookie).send({ category: "VIP" });
    expect(unknownRes.status).toBe(404);
    expect(unknownRes.body.code).toBe("NO_OPEN_COUNTER_FOR_CATEGORY");
  });

  it("TEST-26 (AC-26): Enforces BR-01 DUPLICATE_TICKET when routed counter already has active ticket for customer", async () => {
    await prisma.counter.update({ where: { id: counter2Id }, data: { category: "BILLING" } });
    await request(app).post("/api/queues/join").set("Cookie", customer1Cookie).send({ category: "BILLING" });
    const dupRes = await request(app).post("/api/queues/join").set("Cookie", customer1Cookie).send({ category: "BILLING" });
    expect(dupRes.status).toBe(400);
    expect(dupRes.body.code).toBe("DUPLICATE_TICKET");
  });

  it("TEST-26b (AC-26b): Rejects unauthenticated (401) and OPERATOR (403) category join without creating a ticket", async () => {
    const unauthRes = await request(app).post("/api/queues/join").send({ category: "GENERAL" });
    expect(unauthRes.status).toBe(401);
    expect(unauthRes.body.code).toBe("UNAUTHORIZED");

    const opRes = await request(app).post("/api/queues/join").set("Cookie", operator1Cookie).send({ category: "GENERAL" });
    expect(opRes.status).toBe(403);
    expect(opRes.body.code).toBe("FORBIDDEN");

    const count = await prisma.queueTicket.count();
    expect(count).toBe(0);
  });
});
