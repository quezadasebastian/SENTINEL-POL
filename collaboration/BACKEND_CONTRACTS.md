# BACKEND_CONTRACTS.md - Contratos de Integración de Base de Datos y API

**Documento de Referencia Técnica para Backend NestJS, Precinct Web (C4) y Citizen Mobile**  
**Autor:** Agent-01 (Orchestrator & Lead Database Architect)

---

## 1. Catálogo Oficial de Estados de Investigación (Máquina de Estados)

| Status ID | Status Code | Nombre Operativo | Transiciones Permitidas |
| :---: | :--- | :--- | :--- |
| `1` | `REGISTERED` | Ingresado al Sistema | `PRECINCT_VALIDATED`, `ARCHIVED_RESOLVED` |
| `2` | `PRECINCT_VALIDATED` | Validado por Oficial de Guardia | `UNDER_INVESTIGATION`, `ARCHIVED_RESOLVED` |
| `3` | `UNDER_INVESTIGATION` | En Investigación Activa | `INTERVENTION_SCHEDULED`, `REFERRED_TO_PROSECUTOR`, `ARCHIVED_RESOLVED` |
| `4` | `INTERVENTION_SCHEDULED` | Operativo / Patrullaje Programado | `UNDER_INVESTIGATION`, `REFERRED_TO_PROSECUTOR`, `ARCHIVED_RESOLVED` |
| `5` | `REFERRED_TO_PROSECUTOR` | Derivado a Fiscalía de la Nación | `ARCHIVED_RESOLVED` |
| `6` | `ARCHIVED_RESOLVED` | Concluido / Archivado / Resuelto | *Ninguna (Estado Terminal)* |

---

## 2. Catálogo de Modalidades Extorsivas (`modalityCode`)
* `BUSINESS_PROTECTION_RACKET` (Cobro de cupos a negocios/obras)
* `GOTA_A_GOTA_LOAN` (Préstamos usureros gota a gota)
* `PHONE_EXTORTION` (Extorsión telefónica / WhatsApp)
* `TRANSIT_HUB_FEE` (Cobro de cupos en paraderos / transporte)
* `EXPLOSIVE_ATTACK` (Atentados con artefactos explosivos)
* `PHYSICAL_HARASSMENT` (Amedrentamiento / disparos a fachadas)

---

## 3. Contratos HTTP REST (`/api/v1`) y WebSocket (`/socket.io`)

### 3.1 Autenticación por Dependencia Policial
* **`POST /api/v1/auth/login`**
  * Request: `{ "username": "comisaria.callao", "password": "Sentinel2026!" }`
  * Response `200`:
    ```json
    {
      "accessToken": "<jwt>",
      "user": {
        "officerId": 10,
        "cip": "31556677",
        "username": "comisaria.callao",
        "fullName": "Rosa Guerrero Medina",
        "rank": "Mayor PNP",
        "appRole": "STATION_COMMANDER",
        "stationId": 5,
        "stationCode": "STA-CALLAO-01",
        "stationName": "Comisaría PNP Alipio Ponce (Callao)",
        "hqCoordinates": [-77.1425, -12.0575],
        "unitId": 3,
        "unitName": "DIVPOL CALLAO"
      }
    }
    ```
* **`GET /api/v1/auth/me`** (Bearer JWT) → Retorna `{ user }`.

### 3.2 Endpoints Protegidos para Comisarías (`Bearer JWT`)
* **`GET /api/v1/stations`**: Lista todas las comisarías con `stationId, code, name, district, phone, coordinates: [lon, lat], unitId, unitName, isHeadquarters`.
* **`GET /api/v1/stations/:stationId/sectors`**: GeoJSON `FeatureCollection` de `geo_sectors`. Si `:stationId === 'all'` (solo `DIVPOL_ADMIN`), retorna todos los sectores.
* **`GET /api/v1/stations/:stationId/incidents`**: GeoJSON `FeatureCollection` con cada denuncia y propiedades completas:
  ```json
  {
    "type": "Feature",
    "id": 1,
    "geometry": { "type": "Point", "coordinates": [-77.1432, -12.0578] },
    "properties": {
      "incidentId": 1,
      "trackingCode": "INC-2026-000001",
      "modalityCode": "BUSINESS_PROTECTION_RACKET",
      "statusCode": "UNDER_INVESTIGATION",
      "demandedAmount": 2500,
      "currency": "PEN",
      "paymentFrequency": "MONTHLY",
      "suspectAlias": "Los Injertos del Puerto",
      "extortionistPhone": "+51 987 123 456",
      "digitalWalletTag": "987123456 (Yape)",
      "isAnonymous": "Y",
      "complainantName": "[IDENTIDAD PROTEGIDA POR FISCALÍA]",
      "streetAddress": "Jr. Miller 342, Callao",
      "stationId": 5,
      "stationName": "Comisaría PNP Alipio Ponce (Callao)",
      "sectorId": 5,
      "sectorCode": "SEC-CALLAO-01",
      "incidentTimestamp": "2026-11-28T10:00:00.000Z",
      "narrative": "...",
      "assignedDetective": { "officerId": 11, "name": "Marco Rivas Calderón", "cip": "31556688" },
      "statusHistory": [{ "oldStatus": null, "newStatus": "REGISTERED", "officerName": "...", "reason": "...", "timestamp": "..." }],
      "evidenceItems": [{ "id": 1, "type": "audio", "typeCode": "AUDIO_RECORDING", "title": "...", "url": "/api/v1/evidence/1/stream", "sha256": "...", "verified": true }]
    }
  }
  ```
* **`GET /api/v1/stations/:stationId/detectives`**: Detectives con `officerId, cip, name, rank, specialty, stationId, activeCases, maxAllowedCases, assignmentStatus` (`AVAILABLE` | `BLOCKED_OVERLOADED`).
* **`POST /api/v1/incidents/:id/status`**: Body `{ "new_status_code": "PRECINCT_VALIDATED", "justification": "...", "supervisory_notes": "..." }` → Invoca `pkg_lifecycle_guard.transition_status`. Retorna `409 Conflict` ante `ORA-20025`.
* **`POST /api/v1/incidents/:id/assignments`**: Body `{ "officer_id": 12, "role_code": "LEAD_INVESTIGATOR" }` → Invoca `pkg_workload_controller.assign_officer_to_case`. Retorna `409 Conflict` ante `ORA-20032` / `ORA-20042` (límite de 5 casos).
* **`GET /api/v1/evidence/:evidenceId/stream`**: Transmite el binario desde MinIO verificando sesión JWT.
* **`GET /api/v1/analytics/syndicates`**: Invoca `pkg_intel_analytics.detect_cross_station_syndicates`.
* **`GET /api/v1/analytics/summary?stationId=...`**: Conteos por estado y modalidad + monto total en PEN.

### 3.3 Endpoints Públicos para App Móvil Ciudadana
* **`POST /api/v1/public/incidents`**:
  * Body: `{ incidentTimestamp?, modalityCode, currencyCode, demandedAmount, paymentFrequency, isAnonymous, complainantName?, complainantDni?, complainantPhone?, suspectAlias?, extortionistPhone?, digitalWalletTag?, longitude, latitude, streetAddress, narrative }`
  * Invoca `pkg_incident_mgmt.register_incident` (Point-in-Polygon automático) y emite `incident:created` por WebSocket.
  * Response `201`: `{ incidentId, trackingCode, stationId, stationName, sectorId, sectorCode, sectorName }`
* **`POST /api/v1/public/incidents/:trackingCode/evidence`**: `multipart/form-data` con campo `file` y `typeCode` (`AUDIO_RECORDING` | `CHAT_SCREENSHOT` | `CCTV_FOOTAGE` | `VOUCHER_IMAGE` | `BALLISTIC_REPORT`). Calcula SHA-256 en el backend, sube a MinIO, invoca `pkg_evidence_mgmt.register_evidence`.
* **`GET /api/v1/public/incidents/track/:trackingCode`**: Retorna `{ trackingCode, statusCode, statusName, modalityCode, stationName, sectorName, incidentTimestamp, statusHistory[] }` (sin PII).

### 3.4 WebSocket Tiempo Real (Socket.IO path `/socket.io`)
* Conexión autenticada con `auth: { token }`.
* Salas automáticas: `station:${user.stationId}` y si `appRole === 'DIVPOL_ADMIN'`, también `role:DIVPOL_ADMIN`.
* Eventos emitidos al cliente:
  * `incident:created`: Payload = GeoJSON `Feature` completo del nuevo reporte ciudadano.
  * `incident:updated`: Payload = `{ incidentId, trackingCode, statusCode, stationId, feature }`.
