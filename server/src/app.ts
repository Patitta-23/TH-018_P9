import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import path from "path";
import fs from "fs";
import { PrismaClient } from "@prisma/client";
import { ensureCounterServiceDate, utcDateKey } from "./services/daily-reset";
import { requireAuth, requireRole, AuthRequest } from "./middleware/auth";

const app = express();
const prisma = new PrismaClient();

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-in-production";
const JWT_EXPIRES = "24h";

// ── Middleware ────────────────────────────────────────────
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow local development, same-origin, and container requests
      if (!origin || origin.startsWith("http://localhost") || process.env.NODE_ENV === "production") {
        callback(null, true);
      } else {
        callback(null, true);
      }
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

// ── Health Check Endpoint (Cloud Run / Liveness Probe) ────
app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ status: "ok", database: "connected" });
  } catch (error) {
    res.status(200).json({ status: "degraded", error: "Database unreachable" });
  }
});

// ═════════════════════════════════════════════════════════
// AUTH ROUTES
// ═════════════════════════════════════════════════════════

// POST /api/auth/login
// Validates credentials and issues a JWT in an HTTP-only cookie.
app.post("/api/auth/login", async (req, res) => {
  const { email, password } = req.body as { email?: string; password?: string };

  if (!email || !password) {
    res.status(400).json({ error: "Email and password required", code: "MISSING_FIELDS" });
    return;
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    res.status(401).json({ error: "Invalid credentials", code: "INVALID_CREDENTIALS" });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials", code: "INVALID_CREDENTIALS" });
    return;
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES }
  );

  res.cookie("token", token, { httpOnly: true, maxAge: 24 * 60 * 60 * 1000 });
  res.status(200).json({ user: { id: user.id, email: user.email, role: user.role } });
});

// POST /api/auth/logout
// Clears the JWT cookie.
app.post("/api/auth/logout", (_req, res) => {
  res.clearCookie("token");
  res.status(200).json({ message: "Logged out" });
});

// GET /api/auth/me
// Returns the current authenticated user.
app.get("/api/auth/me", requireAuth, (req: AuthRequest, res) => {
  res.status(200).json(req.user);
});

// ═════════════════════════════════════════════════════════
// PUBLIC BOARD (no auth required)
// ═════════════════════════════════════════════════════════

// ═════════════════════════════════════════════════════════
// SPRINT 2 HELPERS — BR-05 Daily Reset
// ═════════════════════════════════════════════════════════

// GET /api/board
// Returns all counters with their current serving number (and optional category filter).
// Accessible without login (FR-07, F-09).
app.get("/api/board", async (req, res) => {
  try {
    const hasCategoryQuery = typeof req.query.category === "string";
    const categoryParam = hasCategoryQuery ? String(req.query.category).trim() : "";
    const where =
      categoryParam && categoryParam.toUpperCase() !== "ALL"
        ? { category: categoryParam }
        : undefined;

    const counters = await prisma.counter.findMany({
      where,
      select: hasCategoryQuery
        ? { id: true, name: true, category: true, status: true, currentServing: true }
        : { id: true, name: true, status: true, currentServing: true },
      orderBy: { id: "asc" },
    });
    res.status(200).json({ counters });
  } catch (error) {
    console.error("Board fetch failed:", error);
    res.status(500).json({ error: "Failed to fetch board data" });
  }
});

// GET /api/counters/my-counter
// Resolve ownership from the verified session, never a client-supplied ID.
app.get(
  "/api/counters/my-counter",
  requireAuth,
  requireRole("OPERATOR"),
  async (req: AuthRequest, res) => {
    try {
      const counter = await prisma.counter.findUnique({
        where: { operatorId: req.user!.id },
        select: { id: true, name: true, status: true, currentServing: true },
      });
      if (!counter) {
        res.status(404).json({ error: "No counter assigned", code: "NO_ASSIGNED_COUNTER" });
        return;
      }
      const [waitingCount, inServiceCount] = await Promise.all([
        prisma.queueTicket.count({
          where: { counterId: counter.id, status: "WAITING" },
        }),
        prisma.queueTicket.count({
          where: { counterId: counter.id, status: "IN_SERVICE" },
        }),
      ]);
      res.status(200).json({ counter: { ...counter, waitingCount, hasInService: inServiceCount > 0 } });
    } catch (error) {
      console.error("Operator counter fetch failed:", error);
      res.status(500).json({ error: "Failed to load your counter", code: "COUNTER_LOAD_FAILED" });
    }
  }
);

// ═════════════════════════════════════════════════════════
// QUEUE ROUTES — Customer only
// ═════════════════════════════════════════════════════════

// POST /api/queues/join
// Customer joins an open counter queue (FR-01).
// Business rules enforced:
//   BR-01 — no duplicate active ticket for the same counter & max 2 active queues per customer
//   BR-02 — counter must be OPEN
const MAX_ACTIVE_QUEUES = 2;
app.post(
  "/api/queues/join",
  requireAuth,
  requireRole("CUSTOMER"),
  async (req: AuthRequest, res) => {
    const body = req.body as { counter_id?: number; counterId?: number; category?: string };
    const requestedCounterId = body.counter_id ?? body.counterId;
    const requestedCategory = typeof body.category === "string" ? body.category.trim() : "";
    const customerId = req.user!.id;

    if (!requestedCounterId && !requestedCategory) {
      res.status(400).json({ error: "counter_id or category is required", code: "MISSING_FIELDS" });
      return;
    }

    try {
      let targetCounterId = requestedCounterId;

      if (!targetCounterId && requestedCategory) {
        // F-09: Route to OPEN counter in the requested category with fewest WAITING tickets
        const candidates = await prisma.counter.findMany({
          where: { category: requestedCategory, status: "OPEN" },
          include: {
            _count: {
              select: { tickets: { where: { status: "WAITING" } } },
            },
          },
          orderBy: { id: "asc" },
        });

        if (candidates.length === 0) {
          res.status(404).json({
            error: "No open counter available for category",
            code: "NO_OPEN_COUNTER_FOR_CATEGORY",
          });
          return;
        }

        candidates.sort((a, b) => a._count.tickets - b._count.tickets || a.id - b.id);
        targetCounterId = candidates[0].id;
      }

      // BR-02: Counter must exist and be OPEN
      const counter = await prisma.counter.findUnique({ where: { id: targetCounterId } });
      if (!counter) {
        res.status(404).json({ error: "Counter not found", code: "COUNTER_NOT_FOUND" });
        return;
      }
      if (counter.status === "CLOSED") {
        res.status(400).json({ error: "Counter is closed", code: "COUNTER_CLOSED" });
        return;
      }

      // BR-01, BR-05 & Concurrency protection: Atomic transaction
      const result = await prisma.$transaction(async (tx) => {
        // Serialize allocation/duplicate checks for this counter, including rollover.
        await tx.$queryRaw`SELECT id FROM "Counter" WHERE id = ${counter.id} FOR UPDATE`;
        const lockedCounter = await tx.counter.findUniqueOrThrow({ where: { id: counter.id } });
        const { serviceDate } = await ensureCounterServiceDate(tx, lockedCounter);

        const existing = await tx.queueTicket.findFirst({
          where: {
            customerId,
            counterId: counter.id,
            status: { in: ["WAITING", "IN_SERVICE"] },
          },
        });
        if (existing) {
          return { error: "DUPLICATE_TICKET" as const };
        }

        const activeCount = await tx.queueTicket.count({
          where: {
            customerId,
            status: { in: ["WAITING", "IN_SERVICE"] },
          },
        });
        if (activeCount >= MAX_ACTIVE_QUEUES) {
          return { error: "MAX_ACTIVE_QUEUES_REACHED" as const };
        }

        const serviceDayStart = new Date(`${utcDateKey(serviceDate)}T00:00:00.000Z`);
        const last = await tx.queueTicket.findFirst({
          where: {
            counterId: counter.id,
            createdAt: { gte: serviceDayStart },
          },
          orderBy: { queueNumber: "desc" },
        });
        const queueNumber = (last?.queueNumber ?? 0) + 1;

        const ticket = await tx.queueTicket.create({
          data: { queueNumber, status: "WAITING", customerId, counterId: counter.id },
        });

        return { ticket };
      });

      if ("error" in result && result.error === "DUPLICATE_TICKET") {
        res.status(400).json({
          error: "You already have an active ticket for this queue",
          code: "DUPLICATE_TICKET",
        });
        return;
      }

      if ("error" in result && result.error === "MAX_ACTIVE_QUEUES_REACHED") {
        res.status(400).json({
          error: "Maximum of 2 active queues reached",
          code: "MAX_ACTIVE_QUEUES_REACHED",
        });
        return;
      }

      res.status(201).json({
        ticket: {
          ...result.ticket,
          counterName: counter.name,
          category: counter.category,
        },
      });
    } catch (error) {
      console.error("Join queue failed:", error);
      res.status(500).json({ error: "Failed to join queue" });
    }
  }
);

// GET /api/queues/my-ticket
// Customer views their active ticket and queue position (FR-02).
// Returns single ticket + position (for AC-09) AND all active tickets (for AC-07b).
app.get(
  "/api/queues/my-ticket",
  requireAuth,
  requireRole("CUSTOMER"),
  async (req: AuthRequest, res) => {
    const customerId = req.user!.id;

    try {
      const allActive = await prisma.queueTicket.findMany({
        where: { customerId, status: { in: ["WAITING", "IN_SERVICE"] } },
        include: { counter: { select: { id: true, name: true, currentServing: true } } },
        orderBy: { createdAt: "asc" },
      });

      if (allActive.length === 0) {
        res.status(404).json({ error: "No active ticket", code: "NO_ACTIVE_TICKET" });
        return;
      }

      // Compute position for each active ticket
      const ticketsWithPosition = await Promise.all(
        allActive.map(async (t) => {
          const pos = await prisma.queueTicket.count({
            where: {
              counterId: t.counterId,
              status: "WAITING",
              queueNumber: { lt: t.queueNumber },
            },
          });
          return { ticket: t, position: pos };
        })
      );

      // Primary ticket is either specified via ?counter_id= or the first active ticket
      const counterIdQuery = req.query.counter_id ? Number(req.query.counter_id) : undefined;
      const primary = counterIdQuery
        ? ticketsWithPosition.find((tp) => tp.ticket.counterId === counterIdQuery) ?? ticketsWithPosition[0]
        : ticketsWithPosition[0];

      res.status(200).json({
        ticket: primary.ticket,
        position: primary.position,
        tickets: ticketsWithPosition,
      });
    } catch (error) {
      console.error("View ticket failed:", error);
      res.status(500).json({ error: "Failed to fetch ticket" });
    }
  }
);

// DELETE /api/queues/my-ticket
// Customer cancels their active WAITING ticket (FR-03).
app.delete(
  "/api/queues/my-ticket",
  requireAuth,
  requireRole("CUSTOMER"),
  async (req: AuthRequest, res) => {
    const customerId = req.user!.id;
    const counterId = req.query.counter_id
      ? Number(req.query.counter_id)
      : req.body?.counter_id
      ? Number(req.body.counter_id)
      : undefined;
    const ticketId = req.query.ticket_id
      ? Number(req.query.ticket_id)
      : req.body?.ticket_id
      ? Number(req.body.ticket_id)
      : undefined;

    try {
      const whereClause: {
        customerId: number;
        status: { in: ["WAITING", "IN_SERVICE"] };
        id?: number;
        counterId?: number;
      } = {
        customerId,
        status: { in: ["WAITING", "IN_SERVICE"] },
      };
      if (ticketId) {
        whereClause.id = ticketId;
      } else if (counterId) {
        whereClause.counterId = counterId;
      }

      const ticket = await prisma.queueTicket.findFirst({
        where: whereClause,
      });

      if (!ticket) {
        res.status(404).json({ error: "No active ticket", code: "NO_ACTIVE_TICKET" });
        return;
      }

      if (ticket.status === "IN_SERVICE") {
        res.status(400).json({
          error: "Cannot cancel a ticket that is in service",
          code: "TICKET_IN_SERVICE",
        });
        return;
      }

      await prisma.queueTicket.update({
        where: { id: ticket.id },
        data: { status: "CANCELLED" },
      });

      res.status(200).json({ message: "Ticket cancelled" });
    } catch (error) {
      console.error("Cancel ticket failed:", error);
      res.status(500).json({ error: "Failed to cancel ticket" });
    }
  }
);

// ═════════════════════════════════════════════════════════
// COUNTER ROUTES — Operator only
// ═════════════════════════════════════════════════════════

// ── Counter ID Path Helper ────────────────────────────────
function parseCounterId(rawId: string, res: express.Response): number | null {
  if (!/^\d+$/.test(rawId)) {
    res.status(400).json({ error: "Invalid counter ID", code: "INVALID_COUNTER_ID" });
    return null;
  }
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) {
    res.status(400).json({ error: "Invalid counter ID", code: "INVALID_COUNTER_ID" });
    return null;
  }
  return id;
}

// PATCH /api/counters/:id/status
// Operator opens or closes their assigned counter (FR-06).
// BR-04: Operator can only act on their own counter.
app.patch(
  "/api/counters/:id/status",
  requireAuth,
  requireRole("OPERATOR"),
  async (req: AuthRequest, res) => {
    const counterId = parseCounterId(req.params.id, res);
    if (counterId === null) return;
    const operatorId = req.user!.id;
    const { status } = req.body as { status?: string };

    if (status !== "OPEN" && status !== "CLOSED") {
      res.status(400).json({ error: "status must be OPEN or CLOSED", code: "INVALID_STATUS" });
      return;
    }

    try {
      const counter = await prisma.counter.findUnique({ where: { id: counterId } });
      if (!counter) {
        res.status(404).json({ error: "Counter not found", code: "COUNTER_NOT_FOUND" });
        return;
      }

      // BR-04: Operator ownership
      if (counter.operatorId !== operatorId) {
        res.status(403).json({ error: "Not your counter", code: "FORBIDDEN" });
        return;
      }

      const result = await prisma.$transaction(async (tx) => {
        if (status === "CLOSED") {
          await tx.$queryRaw`SELECT id FROM "Counter" WHERE id = ${counterId} FOR UPDATE`;
          const activeService = await tx.queueTicket.findFirst({
            where: { counterId, status: "IN_SERVICE" },
          });
          if (activeService) {
            return { error: "CUSTOMER_IN_SERVICE" as const };
          }
        }
        const updated = await tx.counter.update({
          where: { id: counterId },
          data: { status },
        });
        return { updated };
      });

      if ("error" in result && result.error === "CUSTOMER_IN_SERVICE") {
        res.status(400).json({
          error: "Cannot close counter while a customer is in service",
          code: "CUSTOMER_IN_SERVICE",
        });
        return;
      }

      res.status(200).json({ counter: { id: result.updated.id, status: result.updated.status } });
    } catch (error) {
      console.error("Update counter status failed:", error);
      res.status(500).json({ error: "Failed to update counter status" });
    }
  }
);

// POST /api/counters/:id/next
// Operator calls the next customer in queue (FR-04).
// Business rules enforced:
//   BR-03 — cannot call next while a customer is IN_SERVICE
//   BR-04 — operator can only act on their own counter
app.post(
  "/api/counters/:id/next",
  requireAuth,
  requireRole("OPERATOR"),
  async (req: AuthRequest, res) => {
    const counterId = parseCounterId(req.params.id, res);
    if (counterId === null) return;
    const operatorId = req.user!.id;

    try {
      const counter = await prisma.counter.findUnique({ where: { id: counterId } });
      if (!counter) {
        res.status(404).json({ error: "Counter not found", code: "COUNTER_NOT_FOUND" });
        return;
      }

      // BR-04
      if (counter.operatorId !== operatorId) {
        res.status(403).json({ error: "Not your counter", code: "FORBIDDEN" });
        return;
      }

      // BR-03: Cannot call next while one is IN_SERVICE
      const inService = await prisma.queueTicket.findFirst({
        where: { counterId, status: "IN_SERVICE" },
      });
      if (inService) {
        res.status(400).json({
          error: "Current customer not yet served",
          code: "CUSTOMER_IN_SERVICE",
        });
        return;
      }

      // Get the next WAITING ticket (lowest queue number)
      const nextTicket = await prisma.queueTicket.findFirst({
        where: { counterId, status: "WAITING" },
        orderBy: { queueNumber: "asc" },
      });
      if (!nextTicket) {
        res.status(404).json({ error: "No waiting customers", code: "QUEUE_EMPTY" });
        return;
      }

      // Atomically: advance serving number + mark ticket IN_SERVICE
      const [updatedTicket] = await prisma.$transaction([
        prisma.queueTicket.update({
          where: { id: nextTicket.id },
          data: { status: "IN_SERVICE", calledAt: new Date() },
        }),
        prisma.counter.update({
          where: { id: counterId },
          data: { currentServing: nextTicket.queueNumber },
        }),
      ]);

      res.status(200).json({ ticket: updatedTicket });
    } catch (error) {
      console.error("Call next failed:", error);
      res.status(500).json({ error: "Failed to call next customer" });
    }
  }
);

// POST /api/counters/:id/serve
// Operator marks the current IN_SERVICE customer as served (FR-05).
// BR-04: Operator can only act on their own counter.
app.post(
  "/api/counters/:id/serve",
  requireAuth,
  requireRole("OPERATOR"),
  async (req: AuthRequest, res) => {
    const counterId = parseCounterId(req.params.id, res);
    if (counterId === null) return;
    const operatorId = req.user!.id;

    try {
      const counter = await prisma.counter.findUnique({ where: { id: counterId } });
      if (!counter) {
        res.status(404).json({ error: "Counter not found", code: "COUNTER_NOT_FOUND" });
        return;
      }

      // BR-04
      if (counter.operatorId !== operatorId) {
        res.status(403).json({ error: "Not your counter", code: "FORBIDDEN" });
        return;
      }

      const inServiceTicket = await prisma.queueTicket.findFirst({
        where: { counterId, status: "IN_SERVICE" },
      });
      if (!inServiceTicket) {
        res.status(404).json({ error: "No customer in service", code: "NO_IN_SERVICE" });
        return;
      }

      const updated = await prisma.queueTicket.update({
        where: { id: inServiceTicket.id },
        data: { status: "SERVED" },
      });

      res.status(200).json({ ticket: { id: updated.id, status: updated.status } });
    } catch (error) {
      console.error("Mark served failed:", error);
      res.status(500).json({ error: "Failed to mark customer as served" });
    }
  }
);

// POST /api/counters/:id/skip (Sprint 2 — F-08)
// Operator marks the current IN_SERVICE customer as SKIPPED (no-show).
app.post(
  "/api/counters/:id/skip",
  requireAuth,
  requireRole("OPERATOR"),
  async (req: AuthRequest, res) => {
    const counterId = parseCounterId(req.params.id, res);
    if (counterId === null) return;
    const operatorId = req.user!.id;

    try {
      const counter = await prisma.counter.findUnique({ where: { id: counterId } });
      if (!counter) {
        res.status(404).json({ error: "Counter not found", code: "COUNTER_NOT_FOUND" });
        return;
      }
      if (counter.operatorId !== operatorId) {
        res.status(403).json({ error: "Not your counter", code: "FORBIDDEN" });
        return;
      }
      if (counter.status === "CLOSED") {
        res.status(400).json({ error: "Counter is closed", code: "COUNTER_CLOSED" });
        return;
      }

      const inServiceTicket = await prisma.queueTicket.findFirst({
        where: { counterId, status: "IN_SERVICE" },
      });
      if (!inServiceTicket) {
        res.status(404).json({ error: "No customer in service", code: "NO_IN_SERVICE" });
        return;
      }

      const updated = await prisma.queueTicket.update({
        where: { id: inServiceTicket.id },
        data: { status: "SKIPPED" },
      });

      res.status(200).json({
        ticket: {
          id: updated.id,
          queueNumber: updated.queueNumber,
          status: updated.status,
          counterId: updated.counterId,
        },
      });
    } catch (error) {
      console.error("Skip customer failed:", error);
      res.status(500).json({ error: "Failed to skip customer" });
    }
  }
);

// POST /api/counters/:id/reset-daily (Sprint 2 — BR-05)
// Operator resets counter currentServing to 0 and archives leftover active tickets.
app.post(
  "/api/counters/:id/reset-daily",
  requireAuth,
  requireRole("OPERATOR"),
  async (req: AuthRequest, res) => {
    const counterId = parseCounterId(req.params.id, res);
    if (counterId === null) return;
    const operatorId = req.user!.id;

    try {
      const counter = await prisma.counter.findUnique({ where: { id: counterId } });
      if (!counter) {
        res.status(404).json({ error: "Counter not found", code: "COUNTER_NOT_FOUND" });
        return;
      }
      if (counter.operatorId !== operatorId) {
        res.status(403).json({ error: "Not your counter", code: "FORBIDDEN" });
        return;
      }

      const now = new Date();
      const result = await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM "Counter" WHERE id = ${counterId} FOR UPDATE`;
        const archived = await tx.queueTicket.updateMany({
          where: { counterId, status: { in: ["WAITING", "IN_SERVICE"] } },
          data: { status: "CANCELLED" },
        });
        const updatedCounter = await tx.counter.update({
          where: { id: counterId },
          data: { currentServing: 0, serviceDate: now },
        });
        return { updatedCounter, archivedTicketsCount: archived.count };
      });

      res.status(200).json({
        counter: {
          id: result.updatedCounter.id,
          currentServing: result.updatedCounter.currentServing,
          serviceDate: result.updatedCounter.serviceDate,
        },
        archivedTicketsCount: result.archivedTicketsCount,
      });
    } catch (error) {
      console.error("Daily reset failed:", error);
      res.status(500).json({ error: "Failed to reset daily queue" });
    }
  }
);

// GET /api/counters/:id/analytics (Sprint 3 — F-10)
// Operator views queue statistics and average wait time for their assigned counter.
app.get(
  "/api/counters/:id/analytics",
  requireAuth,
  requireRole("OPERATOR"),
  async (req: AuthRequest, res) => {
    const counterId = parseCounterId(req.params.id, res);
    if (counterId === null) return;
    const operatorId = req.user!.id;

    try {
      const counter = await prisma.counter.findUnique({ where: { id: counterId } });
      if (!counter) {
        res.status(404).json({ error: "Counter not found", code: "COUNTER_NOT_FOUND" });
        return;
      }
      if (counter.operatorId !== operatorId) {
        res.status(403).json({ error: "Not your counter", code: "FORBIDDEN" });
        return;
      }

      const dayStart = new Date(`${utcDateKey(counter.serviceDate)}T00:00:00.000Z`);
      const tickets = await prisma.queueTicket.findMany({
        where: { counterId, createdAt: { gte: dayStart } },
        select: { status: true, createdAt: true, calledAt: true, updatedAt: true },
      });

      let servedCount = 0;
      let skippedCount = 0;
      let cancelledCount = 0;
      let waitingCount = 0;
      let totalWaitMs = 0;

      for (const t of tickets) {
        if (t.status === "SERVED") {
          servedCount++;
          const waitEnd = t.calledAt ?? t.updatedAt;
          totalWaitMs += Math.max(0, waitEnd.getTime() - t.createdAt.getTime());
        } else if (t.status === "SKIPPED") {
          skippedCount++;
        } else if (t.status === "CANCELLED") {
          cancelledCount++;
        } else if (t.status === "WAITING") {
          waitingCount++;
        }
      }

      const avgWaitMinutes =
        servedCount === 0 ? 0 : Math.round((totalWaitMs / servedCount / 60000) * 10) / 10;

      res.status(200).json({
        analytics: {
          counterId,
          servedCount,
          skippedCount,
          cancelledCount,
          waitingCount,
          avgWaitMinutes,
        },
      });
    } catch (error) {
      console.error("Analytics fetch failed:", error);
      res.status(500).json({ error: "Failed to load counter analytics" });
    }
  }
);

// ═════════════════════════════════════════════════════════
// HEALTH / READINESS (required by deploy.sh smoke test)
// ═════════════════════════════════════════════════════════

// GET /api/health — liveness probe (no DB call)
app.get("/api/health", (_req, res) => {
  res.status(200).json({ status: "ok", ts: new Date().toISOString() });
});

// GET /api/ready — readiness probe (verifies DB connectivity)
app.get("/api/ready", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ status: "ready", db: "connected" });
  } catch (err) {
    res.status(503).json({ status: "not ready", db: "unreachable" });
  }
});

// ── Serve Static Client (Production / Container) ───────────
const candidateClientPaths = [
  path.resolve(__dirname, "../../../client/dist"),
  path.resolve(__dirname, "../../client/dist"),
  path.resolve(process.cwd(), "../client/dist"),
  path.resolve(process.cwd(), "client/dist"),
];
const clientDistPath = candidateClientPaths.find((p) => fs.existsSync(p));

if (clientDistPath) {
  app.use(express.static(clientDistPath));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api") || req.path === "/health") {
      return next();
    }
    res.sendFile(path.join(clientDistPath, "index.html"));
  });
}

export { app, prisma };
