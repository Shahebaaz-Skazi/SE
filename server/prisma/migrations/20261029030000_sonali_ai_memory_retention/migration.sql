CREATE TABLE "AiMemory" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "sourceMessageId" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AiMemory_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AiMemory_sourceMessageId_key" ON "AiMemory"("sourceMessageId");
CREATE INDEX "AiMemory_userId_createdAt_idx" ON "AiMemory"("userId", "createdAt");

ALTER TABLE "AiMemory" ADD CONSTRAINT "AiMemory_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
