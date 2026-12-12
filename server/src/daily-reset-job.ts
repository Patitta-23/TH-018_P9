import { PrismaClient } from "@prisma/client";
import { resetDailyQueues } from "./services/daily-reset";

const prisma = new PrismaClient();
resetDailyQueues(prisma)
  .then(archivedTicketsCount => console.log(JSON.stringify({ event: "daily-reset", archivedTicketsCount, at: new Date().toISOString() })))
  .catch(error => { console.error("Daily reset job failed", error); process.exitCode = 1; })
  .finally(() => prisma.$disconnect());
