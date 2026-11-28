# GEMINI.md - Directivas de Proyecto y Orquestación Multi-Agente

## 1. Visión General del Proyecto
* **Nombre:** Sentinel-Pol (Plataforma Geoespacial de Control Policial y Antiextorsión).
* **Contexto:** UNMSM - FISI | Curso: Administración de Base de Datos (2026-2).
* **Propósito:** Unificar la ingesta de denuncias de extorsión ("cobro de cupos", "gota a gota", atentados digitales), la resolución espacial *Point-in-Polygon* por cuadrantes vecinales, el control de carga laboral de detectives y la auditoría forense inmutable de expedientes policiales.
* **Stack Tecnológico Central:** Oracle Database 23ai Free (Docker) + Oracle Spatial & Graph (`SDO_GEOMETRY`, SRID 4326) + PL/SQL compilado + Node.js/NestJS (Thin Driver) + MinIO (S3) + Redis.

---

## 2. Topología de Roles y Orquestación Multi-Agente

```
                                  ┌─────────────────────────────┐
                                  │   AGENT-01: ORCHESTRATOR    │
                                  │  (Lead DBA & Backend Core)  │
                                  │    [Antigravity Principal]  │
                                  └──────────────┬──────────────┘
                                                 │
                   ┌─────────────────────────────┼─────────────────────────────┐
                   │                             │                             │
    ┌──────────────▼──────────────┐┌─────────────▼──────────────┐┌─────────────▼──────────────┐
    │          AGENT-02           ││          AGENT-03          ││          AGENT-04          │
    │   Precinct Web Systems      ││   Citizen Mobile Systems   ││     DevOps & QA Testing    │
    │ (Comisarías / Triage / GIS) ││ (Flutter / React Native)   ││  (Docker Compose / Bench)  │
    └─────────────────────────────┘└────────────────────────────┘└────────────────────────────┘
```

### Roles y Responsabilidades:
1. **Agent-01 (Orchestrator / Lead DBA & Backend Core):**
   - Responsable supremo de la base de datos, modelos relacionales, paquetes PL/SQL, optimización física, seguridad `DBMS_CRYPTO`/`DBMS_FGA` y contratos de integración.
   - Supervisa y valida las propuestas técnicas de los agentes secundarios.
2. **Agent-02 (Precinct Web Platform Specialist):**
   - Responsable del diseño y desarrollo de la plataforma web de comisarías (mesa de guardia, triaje de denuncias, asignación de detectives, visualizador de expedientes y visor GIS en tiempo real).
3. **Agent-03 (Citizen Mobile & Evidence Specialist):**
   - Responsable del aplicativo móvil para reporte ciudadano, modo anónimo y captura multimedia de pruebas (audios, capturas, GPS).
4. **Agent-04 (DevOps, Docker & QA Specialist):**
   - Responsable del script instalador portable de Docker, contenedorización unificada y datasets masivos de prueba.

---

## 3. Protocolo Obligatorio de Comunicación Inter-Agente
Antes de modificar cualquier componente o proponer código, **todo agente entrante DEBE**:
1. Leer `collaboration/PROJECT_STATUS.md` para conocer el estado actual y entregables bloqueados.
2. Consultar `collaboration/BACKEND_CONTRACTS.md` para conocer los procedimientos almacenados, tablas y formatos GeoJSON ya construidos (evitando reinventar consultas).
3. Dejar constancia de sus acuerdos, consultas y avances en el hilo de mensajes en `collaboration/INTER_AGENT_BUS.md`.

---

## 4. Políticas Técnicas Globales (Inviolables)
* **Nomenclatura Técnica en Inglés:** Todo objeto de base de datos (tablas, columnas, restricciones, paquetes, variables y parámetros) debe escribirse estrictamente en idioma **inglés**.
* **Integridad Referencial y ACID:** Prohibido realizar `UPDATE` directo a columnas de estado o historial. Todo cambio de estado debe ejecutarse a través de `PKG_LIFECYCLE_GUARD.transition_status`.
* **Coordenadas y Geometría:** Todas las coordenadas se manejan en formato WGS 84 (SRID 4326) con orden `(Longitud, Latitud)` conforme al estándar OGC / `SDO_GEOMETRY`.
* **Carga Laboral de Detectives:** Restricción inviolable de máximo 5 casos activos simultáneos (`c_max_active_cases = 5`) para oficiales con rol `LEAD_INVESTIGATOR`.
