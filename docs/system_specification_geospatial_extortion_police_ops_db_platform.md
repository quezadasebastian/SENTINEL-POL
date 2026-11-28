# Enterprise Specification: Geospatial Police Ops & Anti-Extortion Intelligence Platform
**Course / Context:** UNMSM - Faculty of Systems Engineering and Informatics (FISI) | Database Administration (2026-2)  
**Project Role:** Senior Technology Consulting Partner  
**Target Client:** National Police Division / Citizen Security & Intelligence Command  
**Target Stack:** Oracle Database (Spatial & Graph) + PL/SQL + Docker + TypeScript (Node.js/NestJS) + Oracle SQL Developer  
**Global Policy:** All Database objects, attributes, packages, code logic, and variables must be written strictly in **English**.

---

## 1. Executive Summary & Problem Domain

### 1.1 The Operational Crisis
Urban and peri-urban centers face an acute crisis of fast-impact organized delinquency, primarily driven by:
- **"Cobro de cupos"** (Protection racketeering targeting transit drivers, bodegas, and construction sites).
- **"Gota a gota"** (Coercive, predatory usury extortion with daily physical intimidation).
- **Digital Extortion & Threat Bombing** (WhatsApp voice notes, explosive detonations, and violent amedrentamiento).

### 1.2 Identified Systemic Bottlenecks
1. **Information Siloing & Fragmentation:** Field intelligence from community watch groups (*Juntas Vecinales*), municipal patrol (*Serenazgo*), and direct police desk complaints are stored in manual paper logs without spatial coordinates or cross-sector correlation.
2. **Investigation Black Holes:** Lack of tamper-proof audit trails for status transitions allows cases to stall without accountability.
3. **Reactive, Unoptimized Dispatch:** Patrol routes and detective allocations are assigned arbitrarily rather than driven by dynamic geospatial crime density clusters (GIS heatmaps) and strict officer workload capacities.

### 1.3 Consulting Mission & Social Value
Deliver an enterprise-grade, relational, and geospatial database platform coupled with a high-performance backend. The system unifies three fronts:
- **The Citizen / Neighborhood Watch:** Secure, anonymous, multi-evidence reporting.
- **The Central Command / Precinct (*Comisaría*):** Real-time triage, classification, and investigation tracking.
- **Field Units & Detectives:** Geo-fenced task assignment, patrol logs, and prosecutorial referral packages (*Fiscalía*).

---

## 2. Core Business Rules & Domain Architecture

All schema entities, columns, constraints, and PL/SQL objects follow strict English naming conventions.

### 2.1 Territorial & Organizational Hierarchy
- **Police Division (`DIVPOL`):** Regional administrative body overseeing multiple precincts.
- **Precinct / Police Station (`STATION`):** Operational center with physical headquarters, dispatch desks, and holding facilities.
- **Neighborhood Sector (`SECTOR`):** Jurisdictional boundary defined as a closed spatial polygon (`SDO_GEOMETRY` Polygon). Each sector belongs to exactly one precinct.
- **Police Personnel (`OFFICER`):** Identified by Police Identification Code (`CIP`), rank/grade (`PATROL_OFFICER`, `LIEUTENANT`, `CAPTAIN`, `COMMANDER`), functional specialty, and assigned precinct.
- **Chain of Command (`OFFICER_HIERARCHY`):** Recursive supervisor-subordinate relationship tree.
- **Neighborhood Watch (`COMMUNITY_WATCH`):** Citizen committees tied to specific sectors, including accredited coordinators and encrypted emergency contact channels.

### 2.2 Incident & Extortion Reporting Engine
- **Incident Report (`INCIDENT_REPORT`):**
  - Incident timestamp vs. system registration timestamp.
  - Complainant identity: Fully identified or protected identity / anonymous mode (`IS_ANONYMOUS = 'Y'`).
  - Extortion Modality catalog: `BUSINESS_PROTECTION_RACKET`, `PHONE_EXTORTION`, `TRANSIT_HUB_FEE`, `GOTA_A_GOTA_LOAN`, `EXPLOSIVE_ATTACK`, `PHYSICAL_HARASSMENT`.
  - Multi-currency financial demand: Demanded amount stored as `NUMBER(14,2)` paired with `CURRENCY_CODE` (`PEN`, `USD`, `EUR`) and payment frequency (`DAILY`, `WEEKLY`, `MONTHLY`, `ONE_TIME`).
  - Known suspects, extortionist aliases, and recipient financial accounts / mobile wallet tags (e.g., Yape, Plin).
- **Geospatial Tracking:**
  - Exact incident location recorded as an `SDO_GEOMETRY` Point (EPSG:4326 / WGS84 coordinates).
  - Target establishment (`AFFECTED_ESTABLISHMENT`): Classification of commercial stores, transit stops, schools, or private homes.
- **Digital Evidence Vault (`DIGITAL_EVIDENCE`):**
  - Multimedia repository linking secure S3/MinIO URIs: threatening audio clips, chat screenshots, surveillance video footage, ballistic photos, and cryptographic file hashes (SHA-256) for chain of custody verification.

### 2.3 Investigation Lifecycle State Machine
Every complaint must strictly follow a six-stage transition model. Any stage change requires an immutable log entry (`INCIDENT_STATUS_HISTORY`):

```
[1. REGISTERED] 
       │
       ▼
[2. PRECINCT_VALIDATED]  ──(Invalid/Hoax)──► [6. ARCHIVED_RESOLVED]
       │
       ▼
[3. UNDER_INVESTIGATION]
       │
       ▼
[4. INTERVENTION_SCHEDULED]
       │
       ▼
[5. REFERRED_TO_PROSECUTOR]
       │
       ▼
[6. ARCHIVED_RESOLVED]
```

- **Validation Rule:** Transitions can only be executed by authorized officer ranks.
- **Audit Mandate:** Every transition captures `OLD_STATUS`, `NEW_STATUS`, `CHANGED_BY_OFFICER_ID`, `CHANGE_TIMESTAMP`, `JUSTIFICATION_REASON`, and `SUPERVISORY_NOTES`.

### 2.4 Detective Workload & Patrol Allocation Rules
- **Lead Investigator Cap:** A business constraint enforced via triggers specifies that no active detective (`LEAD_INVESTIGATOR`) can hold more than $N$ simultaneous active cases (where active is defined as statuses `2`, `3`, or `4`).
- **Support Team (`INVESTIGATION_TEAM`):** Secondary officers assigned for technical analysis, surveillance, and tactical intervention.
- **Field Patrols & Interventions (`FIELD_OPERATION`):** Operational deployment records linking one or more complaints within the same geospatial sector.

---

## 3. Database Modeling & Oracle Implementation Standards

### 3.1 Naming & Technical Conventions
- **Tables:** Plural or singular noun with clear prefixes (e.g., `SEC_OFFICERS`, `GEO_SECTORS`, `CRM_INCIDENTS`, `EVT_STATUS_HISTORY`).
- **Primary Keys:** `PK_<TABLE_NAME>`.
- **Foreign Keys:** `FK_<SOURCE_TABLE>_<TARGET_TABLE>`.
- **Indexes:** `IDX_<TABLE>_<COLUMN>` and `SPX_<TABLE>_<GEOMETRY_COL>` for spatial indexes.
- **Triggers:** `TRG_<TABLE>_<ACTION>` (e.g., `TRG_INCIDENTS_BUR_WORKLOAD`).
- **Packages:** `PKG_<DOMAIN>_API` (e.g., `PKG_INCIDENT_MGMT`, `PKG_DISPATCH_CORE`).

### 3.2 Relational Entity Architecture Overview

```
                      ┌──────────────────────┐
                      │     DIVPOL_UNITS     │
                      └──────────┬───────────┘
                                 │ 1:N
                      ┌──────────▼───────────┐
                      │   POLICE_STATIONS    │
                      └──────────┬───────────┘
                                 │
         ┌───────────────────────┼────────────────────────┐
         │ 1:N                   │ 1:N                    │ 1:N
┌────────▼────────────┐ ┌────────▼───────────┐  ┌─────────▼────────────┐
│   POLICE_OFFICERS   │ │    GEO_SECTORS     │  │   COMMUNITY_WATCH    │
│  (Recursive CIP)    │ │  (SDO_GEOMETRY     │  │ (Sector Coordinators)│
└────────┬────────────┘ │      Polygon)      │  └──────────────────────┘
         │              └────────┬───────────┘
         │                       │
         │ 1:N                   │ 1:N (Spatial Point-in-Polygon)
┌────────▼───────────────────────▼───────────┐
│              INCIDENT_REPORTS              │
│  (Point GPS, Modality, Multi-Currency,     │
│   Protected Identity, Suspect Aliases)     │
└────────┬──────────────┬─────────────┬──────┘
         │ 1:N          │ 1:N         │ 1:N
┌────────▼───────┐ ┌────▼───────┐ ┌───▼────────────────────────┐
│STATUS_HISTORY  │ │ DIGITAL_   │ │ CASE_OFFICER_ASSIGNMENTS   │
│ (Audit Trail)  │ │ EVIDENCE   │ │ (Lead Detective & Support) │
└────────────────┘ └────────────┘ └────────────────────────────┘
```

### 3.3 Oracle Spatial Engine Specifications
All spatial layers must be registered in Oracle's metadata view `USER_SDO_GEOM_METADATA` using SRID 4326 (WGS 84):

1. **Polygons for Sectors (`GEO_SECTORS.GEOM`):** Enables spatial indexing with `CREATE INDEX SPX_SECTORS_GEOM ON GEO_SECTORS(GEOM) INDEXTYPE IS MDSYS.SPATIAL_INDEX;`.
2. **Points for Incidents (`INCIDENT_REPORTS.LOCATION_GEOM`):** Enables spatial indexing with `CREATE INDEX SPX_INCIDENTS_GEOM ON INCIDENT_REPORTS(LOCATION_GEOM) INDEXTYPE IS MDSYS.SPATIAL_INDEX;`.
3. **Automated Point-in-Polygon Trigger:** Upon saving an incident with GPS latitude and longitude, the database automatically invokes `SDO_INSIDE` or `SDO_CONTAINS` to assign the incident to the appropriate `SECTOR_ID` and `STATION_ID`.

### 3.4 PL/SQL Stored Programming Deliverables
The database is not merely a passive storage tier; it actively executes business logic:
- **`PKG_INCIDENT_MGMT`:** Procedures to intake citizen reports, sanitize anonymous identifiers, automatically parse spatial coordinates into `SDO_GEOMETRY`, and register initial status.
- **`PKG_LIFECYCLE_GUARD`:** Enforces transactional integrity during status changes, verifying officer rank privileges and generating tamper-evident history records.
- **`PKG_WORKLOAD_CONTROLLER`:** Evaluates detective caseloads before assignment, preventing over-allocation past the parameterized limit ($N$).
- **`PKG_INTEL_ANALYTICS`:** Table functions returning hot-spot clusters and cross-sector extortion trend analysis for command dashboards.

---

## 4. DBA Governance, Security & Operational Reliability

### 4.1 Fine-Grained Auditing (FGA) & Data Redaction
- Extortion victims frequently fear fatal retaliation. For complainants with `IS_ANONYMOUS = 'Y'`, identity data (`FULL_NAME`, `PHONE_NUMBER`, `NATIONAL_ID_DNI`) is encrypted using `DBMS_CRYPTO` and protected by Oracle Virtual Private Database (VPD) or Data Redaction policies.
- Fine-Grained Auditing (`DBMS_FGA`) registers any `SELECT` on identity columns of sensitive cases, logging the querying database user, terminal IP, and system timestamp.

### 4.2 Multi-Currency Handling
- Incident financial demands are pegged to an active currency catalog (`CURRENCIES`).
- An exchange rate ledger (`EXCHANGE_RATES`) stores daily official benchmarks to project all statistical valuations in Peruvian Soles (`PEN`) and US Dollars (`USD`) without mutating historical transactions.

### 4.3 Defense-in-Depth & SQL Injection Hardening
- Direct raw SQL concatenation in application tiers is prohibited.
- All backend-to-database interaction utilizes parameterized bind variables through `node-oracledb`.
- Stored PL/SQL procedures run under `AUTHID CURRENT_USER` or `AUTHID DEFINER` with strict input validation to prevent SQL injection vulnerabilities.

### 4.4 Backup, Restore & Capacity Sizing Plan
- **Storage Sizing Model:** Projected 5-year data volume calculations factoring in 1,500 daily incidents nationwide, associated evidence metadata, and high-frequency audit logs.
- **Partitioning Strategy:** Range partitioning by quarter (`REGISTRATION_DATE`) on `INCIDENT_REPORTS` and `INCIDENT_STATUS_HISTORY` to guarantee sub-second spatial querying and maintenance isolation.
- **High Availability & Recovery:** Oracle RMAN incremental backup scripts (Level 0 weekly, Level 1 daily) alongside continuous Archived Redo Logs ensuring a Recovery Point Objective (RPO) $\le 15\text{ minutes}$ and Recovery Time Objective (RTO) $\le 2\text{ hours}$.

---

## 5. Modern Implementation Stack (Docker + TypeScript + Tools)

To elevate this project from an academic exercise to a modern, production-grade cloud solution, the traditional stack (Java/NetBeans) is modernized to a **TypeScript + Docker** ecosystem while maintaining Oracle Database as the core enterprise persistence engine.

```
┌─────────────────────────────────────────────────────────────┐
│                       DOCKER COMPOSE                        │
│                                                             │
│  ┌────────────────────┐          ┌───────────────────────┐  │
│  │   TypeScript API   │          │  Oracle Database 23ai │  │
│  │ (NestJS/Express)   │◄────────►│     (Spatial, FGA,    │  │
│  │ node-oracledb thin │          │     PL/SQL Packages)  │  │
│  └─────────▲──────────┘          └───────────▲───────────┘  │
│            │                                 │              │
│            │                                 │ Port 1521    │
│  ┌─────────▼──────────┐          ┌───────────▼───────────┐  │
│  │    MinIO Storage   │          │  Oracle SQL Developer │  │
│  │  (Evidence S3 API) │          │  (Host Administration)│  │
│  └────────────────────┘          └───────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### 5.1 Containerized Infrastructure Topology (`docker-compose.yml`)
The environment is containerized to ensure zero-friction setup across team machines:
1. **Database Engine:** `container-registry.oracle.com/database/free:23ai` (or `21c-xe`), providing native `SDO_GEOMETRY` Spatial operations, advanced PL/SQL, and JSON-relational duality.
2. **Backend Gateway:** Node.js 20+ LTS running a TypeScript service using the modern `node-oracledb` Thin Driver (eliminating heavyweight Oracle Instant Client compilation issues).
3. **Blob/Object Vault:** MinIO container providing an S3-compatible API for digital multimedia evidence (audio, chat logs, video clips).
4. **Cache & Throttling:** Redis container handling rate-limiting on citizen-facing report submission endpoints.

### 5.2 TypeScript Application Architecture
- **Framework:** NestJS or Fastify/Express with clean modular architecture:
  - `modules/incidents`: Citizen intake, anonymous hashing, and spatial query bindings.
  - `modules/dispatch`: Detective assignment logic and workload limit validation.
  - `modules/spatial`: GeoJSON to `SDO_GEOMETRY` bidirectional transformation utilities.
  - `modules/evidence`: Presigned URL generation for secure evidence streaming.
- **Spatial Interoperability:** Custom database repository methods executing spatial queries such as `SDO_NN` (nearest police stations) and `SDO_CONTAINS` (sector bounding), returning standards-compliant GeoJSON to modern map interfaces (Leaflet, Mapbox, or Google Maps).

### 5.3 Oracle SQL Developer Integration
- Developers connect Oracle SQL Developer directly to `localhost:1521/FREEPDB1` to develop, test, debug, and profile:
  - Complex PL/SQL packages with compilation breakpoints.
  - Data Modeler schemas generating logical, relational, and physical diagrams.
  - Execution plans (`EXPLAIN PLAN`) for spatial indexes (`SPX`) to verify sub-second geospatial query performance.

---

## 6. Academic Deliverable Mapping (UNMSM Milestones)

| Academic Deliverable | Core Requirements | Technical Deliverable Artifact |
| :--- | :--- | :--- |
| **Phase 1: Partial 1** | Project Profile, Business Process Model, Business Rules, Conceptual & Logical Data Models. | - Trello/Jira board snapshot.<br>- BPMN 2.0 diagrams for complaint triage & dispatch.<br>- Entity-Relationship model in English.<br>- Logical Data Dictionary. |
| **Phase 2: Partial 2** | Corrected Logical Model, Physical Model, DDL Scripts, Storage Sizing, Seed Data, PL/SQL Stored Packages. | - Physical DDL scripts for Oracle.<br>- Synthetic data generator (100k+ realistic mock records).<br>- `PKG_INCIDENT_MGMT` & `PKG_LIFECYCLE_GUARD` packages.<br>- Caseload trigger tests. |
| **Phase 3: Final Delivery** | Executive Report (ROI, benefits, management summary), Technical Report, Full Source Code, Auditing, Security & Backups. | - Executive C-Level Briefing PDF.<br>- Complete Technical Architecture Dossier.<br>- RMAN backup scripts & FGA audit configurations.<br>- Containerized TypeScript Backend + Docker Compose repo.<br>- Master `README.md` with zero-step deployment. |

---

## 7. Actionable Directives for Antigravity

When executing or expanding on this project, adhere strictly to the following phased blueprints:

### Directive 1: Oracle DDL & Spatial Initialization
- Generate the full Oracle SQL DDL script covering all schemas (`DIVPOL_UNITS`, `POLICE_STATIONS`, `GEO_SECTORS`, `POLICE_OFFICERS`, `INCIDENT_REPORTS`, `AFFECTED_ESTABLISHMENTS`, `DIGITAL_EVIDENCE`, `INCIDENT_STATUS_HISTORY`, `INVESTIGATION_ASSIGNMENTS`, `FIELD_OPERATIONS`, `CURRENCIES`, `EXCHANGE_RATES`).
- Include `SDO_GEOM_METADATA` inserts and spatial indexes on both sector boundaries (`Polygon`) and incident locations (`Point`).
- Enforce strict foreign keys, check constraints, default timestamps, and surrogate UUID or Sequence keys.

### Directive 2: Stored PL/SQL Packages & Enforced Business Rules
- Implement `PKG_INCIDENT_MGMT` to handle transaction-safe complaint intake and automated sector assignment via spatial point-in-polygon checks.
- Implement the constraint trigger enforcing that an officer cannot lead more than $N$ simultaneous active cases (`MAX_ACTIVE_CASES_PER_OFFICER`).
- Implement the status transition procedure preventing invalid lifecycle jumps and writing an immutable audit row into `INCIDENT_STATUS_HISTORY`.

### Directive 3: Containerization & Modern TypeScript API
- Scaffold the `docker-compose.yml` file configuring Oracle Database 23ai Free, the Node.js/TypeScript runtime, and MinIO storage.
- Build the TypeScript service using `node-oracledb` Thin mode, with TypeScript interfaces matching the database domain, input validation via `zod` or `class-validator`, and GeoJSON output transformations.
- Provide a synthetic seed script generating realistic police divisions, precincts, sectors in Lima/Callao, and sample extortion cases across multiple modalities and currencies.

### Directive 4: DBA Auditing, Security & Backup Suites
- Implement Oracle Fine-Grained Auditing (`DBMS_FGA`) scripts monitoring reads on complainant identity attributes.
- Draft RMAN backup routines and automated export/import scripts via Oracle Data Pump (`expdp`/`impdp`).
- Generate test cases demonstrating SQL injection defense using bind parameters versus raw string concatenation.