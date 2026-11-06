# API Validation Audit

## Status: FAIL

Zod is used for selected requests, but validation is not consistently evidenced across all 215 handlers. The backend now limits JSON bodies to 1 MB and upload routes have size/MIME filters. MIME checks alone do not validate file signatures; no global request validation/error contract exists.

Required before release: schema coverage for every write endpoint, bounded pagination/sort allowlists, negative tests for dates/amounts/unknown fields, safe error mapping, and endpoint-specific request timeouts.
