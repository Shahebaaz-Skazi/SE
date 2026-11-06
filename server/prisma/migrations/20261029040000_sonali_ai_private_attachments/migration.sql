CREATE TABLE "AiDocumentAttachment" (
    "id" TEXT NOT NULL,
    "conversationId" TEXT NOT NULL,
    "messageId" TEXT,
    "storageKey" TEXT NOT NULL,
    "originalName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "classification" TEXT NOT NULL DEFAULT 'OTHER',
    "status" TEXT NOT NULL DEFAULT 'UPLOADED',
    "validation" JSONB,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AiDocumentAttachment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AiDocumentAttachment_storageKey_key" ON "AiDocumentAttachment"("storageKey");
CREATE INDEX "AiDocumentAttachment_conversationId_uploadedAt_idx" ON "AiDocumentAttachment"("conversationId", "uploadedAt");
CREATE INDEX "AiDocumentAttachment_messageId_idx" ON "AiDocumentAttachment"("messageId");
CREATE INDEX "AiDocumentAttachment_sha256_idx" ON "AiDocumentAttachment"("sha256");

ALTER TABLE "AiDocumentAttachment" ADD CONSTRAINT "AiDocumentAttachment_conversationId_fkey"
  FOREIGN KEY ("conversationId") REFERENCES "AiConversation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AiDocumentAttachment" ADD CONSTRAINT "AiDocumentAttachment_messageId_fkey"
  FOREIGN KEY ("messageId") REFERENCES "AiMessage"("id") ON DELETE SET NULL ON UPDATE CASCADE;
