import { Prisma, PrismaClient } from "@prisma/client";

export function utcDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/**
 * BR-05: If counter.serviceDate is before today's UTC date, archive leftover
 * active tickets as CANCELLED, reset currentServing = 0, and update serviceDate.
 */
export async function ensureCounterServiceDate(
  tx: Prisma.TransactionClient,
  counter: { id: number; serviceDate: Date; currentServing: number }
): Promise<{ serviceDate: Date; currentServing: number; archivedTicketsCount: number }> {
  const now = new Date();
  if (utcDateKey(counter.serviceDate) >= utcDateKey(now)) {
    return {
      serviceDate: counter.serviceDate,
      currentServing: counter.currentServing,
      archivedTicketsCount: 0,
    };
  }

  const archived = await tx.queueTicket.updateMany({
    where: {
      counterId: counter.id,
      status: { in: ["WAITING", "IN_SERVICE"] },
    },
    data: { status: "CANCELLED" },
  });

  const updated = await tx.counter.update({
    where: { id: counter.id },
    data: { currentServing: 0, serviceDate: now },
  });

  return {
    serviceDate: updated.serviceDate,
    currentServing: updated.currentServing,
    archivedTicketsCount: archived.count,
  };
}

/** Run from a scheduled Cloud Run Job; repeated same-day runs are no-ops. */
export async function resetDailyQueues(prisma: PrismaClient): Promise<number> {
  const counters = await prisma.counter.findMany({ select: { id: true }, orderBy: { id: "asc" } });
  let archived = 0;
  for (const counter of counters) {
    archived += await prisma.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM "Counter" WHERE id = ${counter.id} FOR UPDATE`;
      const current = await tx.counter.findUnique({ where: { id: counter.id } });
      if (!current) return 0;
      return (await ensureCounterServiceDate(tx, current)).archivedTicketsCount;
    });
  }
  return archived;
}
