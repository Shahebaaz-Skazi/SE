# Hybrid Memory Design

## Scopes

- **Personal:** `AiMemory`, owned by one user and retrieved only for that user.
- **Company:** planned approved knowledge records; no private message is promoted automatically.
- **Live ERP context:** queried at request time through role/site-scoped services; it is never treated as memory.

## Current implementation

Users explicitly save their own messages with **Remember**. Daily conversations are deleted at the India-day boundary; saved personal memories survive. Retrieval is bounded to the newest 30 memories and is included only in the requesting user’s LLM context. Passwords, OTPs, PINs, and CVVs cannot be saved.

## Next schema work

Add memory confidence, verification, expiry, supersession, relationship, provenance, company-review, and retrieval-audit tables. Retrieval must be keyword/index based before enabling optional pgvector, with a user/scope key in every cache.
