#!/bin/bash
# Sonali Enterprises ERP - Database Disaster Recovery & Restore Script
# Usage: ./scripts/restore.sh ./backups/sonali_erp_backup_YYYYMMDD_HHMMSS.sql.gz

set -e

BACKUP_FILE="$1"

if [ -z "$BACKUP_FILE" ]; then
  echo "Error: Please specify the backup file to restore."
  echo "Usage: $0 ./backups/sonali_erp_backup_YYYYMMDD_HHMMSS.sql.gz"
  exit 1
fi

if [ ! -f "$BACKUP_FILE" ]; then
  echo "Error: Backup file '$BACKUP_FILE' not found."
  exit 1
fi

echo "=========================================================="
echo "WARNING: Restoring will overwrite existing ERP data!"
echo "Target backup: $BACKUP_FILE"
echo "=========================================================="
read -p "Are you sure you want to proceed with full restoration? (yes/no): " CONFIRM

if [ "$CONFIRM" != "yes" ]; then
  echo "Restore aborted by user."
  exit 0
fi

echo "[$(date)] Terminating active connections and restoring database..."
gunzip -c "$BACKUP_FILE" | docker exec -i sonali-erp-postgres-prod psql -U postgres -d sonali_erp_prod

echo "[$(date)] Database restore completed successfully!"
echo "[$(date)] Verification query: checking worker table record count..."
docker exec -i sonali-erp-postgres-prod psql -U postgres -d sonali_erp_prod -c 'SELECT COUNT(*) AS total_workers FROM "Worker";'
