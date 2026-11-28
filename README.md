# Sentinel-Pol — Plataforma Geoespacial de Control Policial y Antiextorsión

**UNMSM - FISI | Administración de Base de Datos (2026-2)**  
Arquitectura empresarial contenedorizada sobre **Oracle Database 23ai Free (`SDO_GEOMETRY`, SRID 4326)**, **PL/SQL Activo**, **NestJS (`node-oracledb` Thin Mode)**, **MinIO S3**, **Redis**, **Visor Táctico C4 (`precinct-web`)** y **App Móvil Ciudadana PWA/Capacitor (`citizen-mobile`)**.

---

## 1. Despliegue Rápido en 1 Paso (Portable Docker)

### Requisitos Previos
* Docker Desktop (Windows / macOS) o Docker Engine + Docker Compose v2 (Linux) en ejecución.
* ~6 GB de RAM libres para Oracle 23ai Free (`gvenzl/oracle-free:23-full`) y los contenedores auxiliares.

### Ejecución Automática
En Windows (PowerShell):
```powershell
.\install.ps1
```

En Linux / macOS:
```bash
chmod +x install.sh && ./install.sh
```

O manualmente con Docker Compose:
```bash
cp .env.example .env
docker compose up -d --build
```

> **Nota sobre el primer arranque:** Oracle Database 23ai Free ejecuta automáticamente [00_run_init.sh](infra/oracle/init/00_run_init.sh) al crear el volumen por primera vez (tablespaces, usuario `sentinel_admin`, tablas físicas, índices espaciales `SPX`, paquetes PL/SQL, seed de Lima/Callao y políticas `DBMS_FGA`). Este proceso inicial toma entre 2 y 4 minutos.

---

## 2. Accesos y URLs del Ecosistema

| Servicio | URL / Puerto | Credenciales / Uso |
| :--- | :--- | :--- |
| **Visor Policial C4 (Comisarías)** | http://localhost:8080 | Ingreso por dependencia policial (ver tabla abajo) |
| **App Móvil Ciudadana (PWA / Móvil)** | http://localhost:8081 | Reporte público anónimo/identificado, GPS, audio/fotos y tracking |
| **API Gateway Swagger Docs** | http://localhost:3000/api/docs | Documentación interactiva OpenAPI + Health: `/api/v1/health` |
| **Consola MinIO S3 (Evidencias)** | http://localhost:9001 | `sentinelminio` / `SentinelMinio2026!` (Bucket: `sentinel-evidence`) |
| **Oracle 23ai PDB (SQL Developer)** | `localhost:1521/FREEPDB1` | `sentinel_admin` / `SENTINELPOL` (SYS: `Oracle2026!`) |

---

## 3. Credenciales por Dependencia Policial (Evaluación)

| Usuario | Contraseña | Rol | Dependencia Policial Asignada |
| :--- | :--- | :--- | :--- |
| `comisaria.callao` | `Sentinel2026!` | `STATION_COMMANDER` | Comisaría PNP Alipio Ponce (Callao) *(incluye detective con 5/5 casos para probar bloqueo `BR-WKL-01`)* |
| `comisaria.alfonso` | `Sentinel2026!` | `STATION_COMMANDER` | Comisaría PNP Alfonso Ugarte (Breña / Cercado) |
| `comisaria.miraflores` | `Sentinel2026!` | `STATION_COMMANDER` | Comisaría PNP Miraflores |
| `comisaria.smp` | `Sentinel2026!` | `STATION_COMMANDER` | Comisaría PNP San Martín de Porres |
| `comisaria.cotabambas` | `Sentinel2026!` | `PRECINCT_DESK` | Comisaría PNP Cotabambas (Centro Histórico) |
| `comisaria.barranco` | `Sentinel2026!` | `PRECINCT_DESK` | Comisaría PNP Barranco |
| `admin.divpol` | `Admin2026!` | `DIVPOL_ADMIN` | Supervisión Regional DIVPOL (acceso multicomisaría) |

---

## 4. Verificación DBA (PL/SQL, Auditoría FGA, Respaldos)

### Ejecutar Suite de Pruebas PL/SQL en el Contenedor Oracle
```bash
docker exec -i sentinel-oracle-db sqlplus -s sentinel_admin/SENTINELPOL@//localhost:1521/FREEPDB1 < "scriptsbase/Scrip de pruebas pl_sql.sql"
```

### Verificar Auditoría Fine-Grained Auditing (`DBMS_FGA`) e Inyección SQL
```bash
docker exec -i sentinel-oracle-db sqlplus -s sys/Oracle2026!@//localhost:1521/FREEPDB1 as sysdba < "infra/oracle/backup/security_sqli_concurrency_tests.sql"
```

### Generar APK Android Nativo (Opcional con Capacitor)
```bash
cd citizen-mobile
npm install
npm run build
npx cap add android
npx cap sync android
npx cap open android
```

---

## 5. Estructura del Proyecto

* `infra/oracle/init/` — Bootstrap automático Docker para Oracle 23ai Spatial (`00_run_init.sh` y `sql/01..06`).
* `infra/oracle/backup/` — Rutinas RMAN (`Level 0` / `Level 1`), Oracle Data Pump (`expdp`) y pruebas de seguridad FGA/SQLi.
* `backend/` — API Gateway NestJS + TypeScript (`node-oracledb` Thin Mode, MinIO S3, Redis, Socket.IO).
* `precinct-web/` — Sistema Central de Comisarías C4 (CesiumJS 2D/3D, Vue 3, Pinia, Nginx reverse proxy).
* `citizen-mobile/` — App Móvil Ciudadana (React 19, Vite, Tailwind CSS, Leaflet, PWA + Capacitor, cola offline).
* `scriptsbase/` — Scripts SQL académicos originales preservados de referencia.
* `collaboration/` — Estado del proyecto, contratos HTTP/PLSQL y bitácora inter-agente.
