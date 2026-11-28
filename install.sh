#!/bin/bash
set -euo pipefail

echo "========================================================================="
echo "  SENTINEL-POL | Despliegue Portable Empresarial (Oracle 23ai + GIS)"
echo "========================================================================="

if ! docker info >/dev/null 2>&1; then
  echo "[ERROR] Docker daemon no estÃ¡ activo."
  exit 1
fi

if [ ! -f ".env" ]; then
  cp .env.example .env
  echo "[INFO] Archivo .env creado desde .env.example."
fi

echo "[1/3] Construyendo imÃ¡genes y levantando contenedores..."
docker compose up -d --build

echo "[2/3] Esperando a Oracle 23ai Free y API Gateway..."
for i in $(seq 1 60); do
  if curl -sf http://localhost:3000/api/v1/health | grep -q '"oracle":"connected"'; then
    echo "[3/3] SENTINEL-POL ESTÃ 100% OPERATIVO!"
    break
  fi
  echo "  ... inicializando ($i/60)"
  sleep 5
done

echo "========================================================================="
echo "  - Visor Policial C4 (ComisarÃ­as):   http://localhost:8080"
echo "  - App MÃ³vil Ciudadana (PWA):        http://localhost:8081"
echo "  - API Swagger Docs:                 http://localhost:3000/api/docs"
echo "  - Oracle 23ai (SQL Developer):      localhost:1521/FREEPDB1 (sentinel_admin / SENTINELPOL)"
echo "  - Credenciales ComisarÃ­as:          comisaria.callao / Sentinel2026! | admin.divpol / Admin2026!"
echo "========================================================================="
