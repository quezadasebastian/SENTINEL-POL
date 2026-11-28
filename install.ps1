# =============================================================================
# SENTINEL-POL | Instalador Portable Docker (Windows PowerShell)
# =============================================================================
$ErrorActionPreference = "Stop"

Write-Host "=========================================================================" -ForegroundColor Cyan
Write-Host "  SENTINEL-POL | Despliegue Portable Empresarial (Oracle 23ai + GIS)" -ForegroundColor Cyan
Write-Host "=========================================================================" -ForegroundColor Cyan

# 1. Verificar Docker Desktop activo
try {
    docker info | Out-Null
} catch {
    Write-Host "[ERROR] Docker Desktop no está en ejecución. Inicia Docker Desktop e inténtalo nuevamente." -ForegroundColor Red
    exit 1
}

# 2. Preparar .env si no existe
if (-not (Test-Path ".env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "[INFO] Archivo .env creado desde .env.example." -ForegroundColor Yellow
}

# 3. Levantar stack completo
Write-Host "[1/3] Construyendo imágenes y levantando contenedores (Oracle 23ai Spatial, MinIO, Redis, API, Web C4, Mobile)..." -ForegroundColor Green
docker compose up -d --build

# 4. Esperar a que Oracle 23ai y la API estén saludables
Write-Host "[2/3] Esperando inicialización de Oracle 23ai Free (la primera vez puede tomar 2-4 minutos)..." -ForegroundColor Yellow
$maxAttempts = 60
$attempt = 0
$ready = $false

while ($attempt -lt $maxAttempts -and -not $ready) {
    Start-Sleep -Seconds 5
    $attempt++
    try {
        $resp = Invoke-RestMethod -Uri "http://localhost:3000/api/v1/health" -TimeoutSec 4 -ErrorAction Stop
        if ($resp.oracle -eq "connected") {
            $ready = $true
        } else {
            Write-Host "  ... esperando conexión Oracle ($attempt/$maxAttempts)"
        }
    } catch {
        Write-Host "  ... inicializando servicios ($attempt/$maxAttempts)"
    }
}

Write-Host ""
if ($ready) {
    Write-Host "[3/3] SENTINEL-POL ESTÁ 100% OPERATIVO!" -ForegroundColor Green
} else {
    Write-Host "[AVISO] Los contenedores siguen iniciando en segundo plano. Revisa con: docker compose logs -f oracle-db sentinel-api" -ForegroundColor Yellow
}

Write-Host "=========================================================================" -ForegroundColor Cyan
Write-Host "  URLS DEL ECOSISTEMA:" -ForegroundColor White
Write-Host "  - Visor Policial C4 (Comisarías):   http://localhost:8080" -ForegroundColor Green
Write-Host "  - App Móvil Ciudadana (PWA):        http://localhost:8081" -ForegroundColor Green
Write-Host "  - API Gateway Swagger Docs:         http://localhost:3000/api/docs" -ForegroundColor Green
Write-Host "  - Consola MinIO S3 (Evidencias):    http://localhost:9001 (sentinelminio / SentinelMinio2026!)" -ForegroundColor Cyan
Write-Host "  - Oracle 23ai PDB (SQL Developer):  localhost:1521/FREEPDB1 (sentinel_admin / SENTINELPOL)" -ForegroundColor Cyan
Write-Host ""
Write-Host "  CREDENCIALES DE PRUEBA POR DEPENDENCIA POLICIAL:" -ForegroundColor White
Write-Host "  - Comisaría Callao (Alipio Ponce):  comisaria.callao      / Sentinel2026!" -ForegroundColor Yellow
Write-Host "  - Comisaría Alfonso Ugarte (Breña): comisaria.alfonso     / Sentinel2026!" -ForegroundColor Yellow
Write-Host "  - Comisaría Miraflores:             comisaria.miraflores  / Sentinel2026!" -ForegroundColor Yellow
Write-Host "  - Comisaría San Martín de Porres:   comisaria.smp         / Sentinel2026!" -ForegroundColor Yellow
Write-Host "  - Comisaría Cotabambas (Centro):    comisaria.cotabambas  / Sentinel2026!" -ForegroundColor Yellow
Write-Host "  - Comisaría Barranco:               comisaria.barranco    / Sentinel2026!" -ForegroundColor Yellow
Write-Host "  - Supervisión Regional DIVPOL:      admin.divpol          / Admin2026!" -ForegroundColor Magenta
Write-Host "=========================================================================" -ForegroundColor Cyan
