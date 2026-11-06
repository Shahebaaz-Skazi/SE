#!/bin/bash
# Sonali Enterprises ERP - Automated PostgreSQL Backup Script
# Usage: ./scripts/backup.sh

set -e

BACKUP_DIR="./backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
FILENAME="$BACKUP_DIR/sonali_erp_backup_$TIMESTAMP.sql.gz"

mkdir -p "$BACKUP_DIR"

echo "[$(date)] Starting Sonali Enterprises ERP database backup..."

# Dump PostgreSQL database from Docker container or local instance
docker exec -t sonali-erp-postgres-prod pg_dump -U postgres sonali_erp_prod | gzip > "$FILENAME"

echo "[$(date)] Backup completed successfully: $FILENAME"
echo "[$(date)] Backup file size: $(du -h "$FILENAME" | cut -f1)"

# Keep only the last 30 daily backups
find "$BACKUP_DIR" -type f -name "*.sql.gz" -mtime +30 -exec rm {} \;
echo "[$(date)] Retention policy applied. Old backups pruned."
