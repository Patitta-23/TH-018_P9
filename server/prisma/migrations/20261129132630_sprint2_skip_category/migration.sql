-- AlterEnum
ALTER TYPE "TicketStatus" ADD VALUE 'SKIPPED';

-- AlterTable
ALTER TABLE "Counter" ADD COLUMN     "category" TEXT NOT NULL DEFAULT 'GENERAL';
