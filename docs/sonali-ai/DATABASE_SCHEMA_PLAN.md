# Database Schema Plan

Implemented durable tables: `AiConversation`, `AiMessage`, `AiAction`, `AiMemory`, and `AiDocumentAttachment`.

Planned additive tables: `CompanyMemory`, `MemoryRelationship`, `MemoryRetrievalAudit`, `DocumentProcessingJob`, `ExtractedDocumentField`, `AiActionPlan`, `AiProposedAction`, and `AiExecutionReceipt`. File bytes remain outside PostgreSQL; metadata stores opaque keys, checksum, scope, retention, and audit references.

No pgvector migration is planned until local PostgreSQL extension availability and measured retrieval benefit are confirmed.
