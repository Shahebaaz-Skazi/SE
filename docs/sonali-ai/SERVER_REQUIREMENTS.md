# Server Requirements

Use separated API, background worker, private document storage, PostgreSQL, local LLM, and optional OCR services. Benchmark the actual Windows server for CPU/RAM/GPU, model latency, concurrent document jobs, disk capacity, backup/restore, and restart recovery before choosing models.

The API must not parse untrusted documents synchronously. Production requires secret injection, restricted storage ACLs, antivirus/malware scanning, logging/monitoring, backup verification, and service startup after reboot.
