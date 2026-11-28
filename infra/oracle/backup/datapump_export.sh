#!/bin/bash
set -euo pipefail

STAMP="$(date +%Y%m%d_%H%M%S)"
DUMP_FILE="sentinel_pol_${STAMP}.dmp"
LOG_FILE="sentinel_pol_${STAMP}.log"

echo "[SENTINEL-POL] Exporting SENTINEL_ADMIN schema via Oracle Data Pump..."
expdp sentinel_admin/SENTINELPOL@//localhost:1521/FREEPDB1 \
  SCHEMAS=SENTINEL_ADMIN \
  DIRECTORY=DATA_PUMP_DIR \
  DUMPFILE="${DUMP_FILE}" \
  LOGFILE="${LOG_FILE}" \
  COMPRESSION=ALL

echo "[SENTINEL-POL] Export completed: ${DUMP_FILE}"
