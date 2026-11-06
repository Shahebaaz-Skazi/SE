# Deployment Readiness

Status: not ready for production sign-off.

## Positive evidence

- Frontend and backend Dockerfiles exist.
- Compose defines PostgreSQL, backend, frontend, and Nginx services with restart policies.
- Nginx/TLS and backup scripts are present.
- The intended server runtime is Node 20-compatible.

## Blockers and risks

- Compose has unsafe fallback credentials/secrets.
- TLS files exist in the repository tree; certificate/key handling and rotation must be verified before deployment.
- PostgreSQL health and migration execution are not currently verified on this host.
- Windows service/reboot behavior, firewall scope, Tailscale access, backup automation, restore verification, and monitoring were not executed.
- Upload storage, retention, malware scanning, and authorization remain incomplete.

## Required release checks

Validate required environment variables, remove Compose fallbacks, use a least-privilege service account, restrict exposure to the private network/Tailscale path, verify HTTPS, run migrations against a backup, execute a restore drill, and test reboot/automatic restart.
