# Authorization Audit

## Status: FAIL

JWT secret fallback is restricted to test mode. Login and refresh now have in-process rate limits. Refresh tokens are now persisted in `Session`, checked during refresh, and revoked on authenticated logout.

However, role and record-level negative tests were not executed against an isolated database. There is no demonstrated tenant isolation model, and document access is restricted only by broad role for legacy uploads. Release requires role-by-role API tests, ownership/site-scope tests, expiry/revocation tests, and sensitive object-ID guessing tests.
