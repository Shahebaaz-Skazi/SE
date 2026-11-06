# Security Threat Model

Threats include prompt injection in documents, cross-user file access, spoofed MIME types, archive/parser attacks, malicious uploads, unsafe model actions, approval bypass, data leakage, and replayed requests.

Current controls: authenticated conversation ownership, file count/size limits, extension/MIME/signature validation, opaque private storage, guarded download, bounded personal-memory retrieval, and typed navigation-only AI actions.

Open controls before extraction/writes: malware scanning, isolated least-privilege parser worker, decompression limits, document record scopes, idempotency and transactions, approval gateway, and security regression suite.
