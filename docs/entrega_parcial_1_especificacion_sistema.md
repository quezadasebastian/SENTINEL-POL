# UNIVERSIDAD NACIONAL MAYOR DE SAN MARCOS
### FACULTAD DE INGENIERÍA DE SISTEMAS E INFORMÁTICA
**ESCUELA PROFESIONAL DE INGENIERÍA DE SISTEMAS**  
**CURSO:** ADMINISTRACIÓN DE BASE DE DATOS (SEMESTRE 2026-2)  

---

# INFORME DE CONSULTORÍA TÉCNICA: ENTREGA PARCIAL 1
## SISTEMA DE GESTIÓN GEOESPACIAL DE DENUNCIAS CIUDADANAS, ALERTAS DE EXTORSIÓN Y CONTROL OPERATIVO POLICIAL (SENTINEL-POL)

| Metadato del Proyecto | Detalle Institucional |
| :--- | :--- |
| **Consultora Responsable:** | Apex Data Engineering & Geospatial Solutions S.A.C. |
| **Cliente Destinatario:** | Policía Nacional del Perú (PNP) / Dirección de Inteligencia y Seguridad Ciudadana |
| **Código de Grupo:** | GRUPO-08 (Designado según directiva docente) |
| **Nivel de Documento:** | Informe de Ingeniería y Arquitectura Interna (Dirección de Proyectos) |
| **Versión:** | 1.0.0-PROD-SPEC |
| **Fecha de Emisión:** | Septiembre 2026 |
| **Política Lingüística:** | Documentación ejecutiva en Español; Nomenclatura de BD, código y modelos técnicos estrictamente en **Inglés**. |

---

## ÍNDICE GENERAL
1. **Perfil del Proyecto**
   - 1.1 Información General y Justificación Estratégica
   - 1.2 Enfoque de Responsabilidad Social y Compromiso Ciudadano
   - 1.3 Objetivos del Proyecto (General y Específicos)
   - 1.4 Alcance del Sistema (Límites, Inclusiones y Exclusiones)
   - 1.5 Mapa de Beneficiarios y Stakeholders
   - 1.6 Análisis de Factibilidad Multidimensional (Técnica, Operativa, Económica y Legal)
   - 1.7 Acta de Conformidad y Constitución del Proyecto (Project Charter)
2. **Gestión del Proyecto**
   - 2.1 Enfoque Metodológico de Ingeniería (Marco Híbrido Ágil/DBA)
   - 2.2 Estructura de Desglose del Trabajo (EDT / WBS a 4 Niveles)
   - 2.3 Matriz de Asignación de Responsabilidades (RACI)
   - 2.4 Cronograma Maestro e Hitos de Entrega (Gantt Estratégico)
   - 2.5 Matriz de Gestión de Riesgos y Planes de Mitigación
   - 2.6 Configuración del Software de Gestión de Proyectos (Trello / Jira)
3. **La Empresa Cliente (Policía Nacional del Perú - Ámbito Operativo)**
   - 3.1 Caracterización Institucional y Misión del Negocio
   - 3.2 Estructura Orgánica y Jerárquica Territorial
   - 3.3 Cobertura Funcional y Supuestos Operativos del Negocio
   - 3.4 Dimensionamiento Transaccional y Demanda Operativa Preliminar
4. **Modelo de Procesos de Negocio (BPMN 2.0)**
   - 4.1 Macroproceso Operativo de Inteligencia y Respuesta Antiextorsión
   - 4.2 Proceso PR-01: Recepción, Triaje y Registro Geoespacial de Denuncias
   - 4.3 Proceso PR-02: Validación en Comisaría, Calificación y Asignación de Detective Líder
   - 4.4 Proceso PR-03: Planificación y Ejecución de Operativos Tácticos y Patrullaje Sectorial
   - 4.5 Proceso PR-04: Derivación Procesal al Ministerio Público (Fiscalía) y Resolución
5. **Reglas de Negocio Formales (Business Rules)**
   - 5.1 Catálogo Exhaustivo de Reglas de Negocio (Territorio, Personal, Denuncias, Ciclo de Vida, Caseload, Auditoría y Divisas)
6. **Modelo de Datos Conceptual**
   - 6.1 Identificación de Entidades y Dominios Conceptuales
   - 6.2 Relaciones de Negocio y Cardinalidades
   - 6.3 Diagrama Entidad-Relación Conceptual (ERD)
   - 6.4 Glosario Semántico de Entidades
7. **Modelo de Datos Lógico**
   - 7.1 Arquitectura Lógica por Áreas de Información (Dominios Corporativos)
   - 7.2 Proceso de Normalización (Justificación 1NF, 2NF, 3NF y BCNF)
   - 7.3 Diagrama Lógico Relacional (Esquema Completo con Llaves)
   - 7.4 Diccionario de Datos Lógico Detallado
   - 7.5 Matriz de Trazabilidad: Reglas de Negocio vs. Entidades Lógicas

---

# CAPÍTULO 1: PERFIL DEL PROYECTO

### 1.1 Información General y Justificación Estratégica
En los últimos años, el Perú experimenta una transformación cualitativa y cuantitativa en la criminalidad urbana y periurbana. Delitos de impacto directo como el **"cobro de cupos"** (extorsión sistemática a transportistas, comerciantes formales e informales, y obras de construcción civil), el **"gota a gota"** (préstamos usureros predatorios respaldados por coacción armada y violencia extrema) y el **terrorismo extorsivo digital** (amenazas mediante mensajería instantánea, uso de granadas de guerra y detonación de artefactos explosivos improvisados) han desbordado la capacidad de respuesta reactiva tradicional de las fuerzas policiales.

Las dependencias operativas policiales (Comisarías Sectoriales y Departamentos de Investigación Criminal - DEPINCRI) se enfrentan a deficiencias estructurales críticas:
1. **Dispersión y Desaparición de Evidencia:** Las denuncias recibidas por canales comunitarios (Juntas Vecinales, patrullajes de Serenazgo y mesas de guardia de comisarías) se asientan en libros de ocurrencias de papel o memorandos no estandarizados, perdiendo coordenadas geográficas, audios extorsivos y números de contacto criminal.
2. **Ausencia de Trazabilidad y Cadena de Custodia:** La falta de registros inmutables sobre el ciclo de vida de los casos propicia la impunidad, la dilación procesal no justificada y el abandono de las investigaciones.
3. **Despacho Policial Desarticulado del Patrón Espacial:** La distribución de turnos, patrulleros y detectives responde a criterios administrativos empíricos y no a mapas dinámicos de densidad delictiva (*Kernel Density Hotspots*) ni al control de capacidad operativa de los oficiales investigadores.

Frente a esta coyuntura, la consultora **Apex Data Engineering & Geospatial Solutions S.A.C.** propone el desarrollo de la plataforma corporativa **Sentinel-Pol**, sustentada en una base de datos empresarial **Oracle Database (con motor Oracle Spatial & Graph)** y un ecosistema multiplataforma (Web y Móvil) de alta disponibilidad, interoperabilidad geoespacial y rigor forense.

### 1.2 Enfoque de Responsabilidad Social y Compromiso Ciudadano
El proyecto asume un compromiso ético y social de primer orden alineado con las directrices de responsabilidad comunitaria de la UNMSM:
* **Protección a la Integridad y Vida del Denunciante:** Mecanismos de denuncia anónima y reserva de identidad garantizados a nivel de motor de base de datos mediante encriptación criptográfica (`DBMS_CRYPTO`) y auditoría de accesos (`DBMS_FGA`), evitando filtraciones que deriven en represalias letales contra comerciantes y dirigentes vecinales.
* **Democratización de la Justicia:** Acercamiento de las herramientas de denuncia a ciudadanos vulnerables a través de canales móviles ligeros y accesibles, con georreferenciación inmediata del hecho delictivo.
* **Transparencia Institucional:** Fiscalización algorítmica de la labor policial mediante registros inmutables de transiciones de estado, justificando auditorías internas y auditorías del Ministerio del Interior (MININTER).

### 1.3 Objetivos del Proyecto

#### 1.3.1 Objetivo General
Diseñar e implementar una arquitectura de base de datos relacional y geoespacial de nivel empresarial en **Oracle Database 23ai**, que integre la ingesta descentralizada de denuncias de extorsión, la asignación algorítmica y controlada de recursos policiales por cuadrantes, el aseguramiento inmutable de la cadena de custodia de evidencias digitales y el análisis analítico-espacial de incidencia delictiva para la Policía Nacional del Perú.

#### 1.3.2 Objetivos Específicos
1. **Modelar una base de datos altamente normalizada (3NF/BCNF)** que unifique la estructura jerárquica territorial policial (DIVPOL, Comisarías, Sectores vectoriales) y el ciclo de vida de las investigaciones penales.
2. **Implementar el motor espacial nativo de Oracle (`SDO_GEOMETRY`)** para automatizar el cálculo *Point-in-Polygon* (asignación instantánea de una denuncia a su sector y comisaría competente) y soportar consultas espaciales indexadas (`MDSYS.SPATIAL_INDEX`).
3. **Programar la lógica de negocio activa en la base de datos** a través de paquetes PL/SQL (`PKG_INCIDENT_MGMT`, `PKG_LIFECYCLE_GUARD`, `PKG_WORKLOAD_CONTROLLER`) y triggers que controlen de manera inviolable la cuota máxima de casos activos ($N$) asignados a cada detective líder.
4. **Garantizar la confidencialidad, no repudio e inmutabilidad** de las evidencias y datos sensibles de las víctimas mediante cifrado a nivel de columna, auditoría de grano fino (`DBMS_FGA`) y preservación de hashes SHA-256 vinculados a un almacén de objetos S3/MinIO.
5. **Formular una arquitectura tecnológica moderna y escalable** basada en contenedores Docker y servicios backend en TypeScript (Node.js/NestJS), asegurando una experiencia fluida tanto para personal operativo en comisarías como para ciudadanos en campo.

### 1.4 Alcance del Sistema

```mermaid
flowchart LR
    subgraph IN_SCOPE ["Alcance Incluido (In-Scope)"]
        direction TB
        A1["Modelado Conceptual, Lógico y Físico en Oracle"]
        A2["Capa Espacial WGS84 (Sectores y Puntos de Extorsión)"]
        A3["Paquetes PL/SQL de Ingesta, Auditoría y Caseload"]
        A4["Bóveda de Evidencia Digital con Hash Criptográfico"]
        A5["Soporte Multidivisa (PEN, USD, EUR) y Tasas de Cambio"]
        A6["Dimensionamiento, Backup RMAN y Auditoría FGA"]
        A7["API REST Gateway TypeScript y Contenedores Docker"]
    end

    subgraph OUT_SCOPE ["Límites y Exclusiones (Out-of-Scope)"]
        direction TB
        B1["Integración con el Sistema RUC de SUNAT (Fase 1)"]
        B2["Módulo de Juicio Oral y Sentencias del Poder Judicial"]
        B3["Intervención y Escuchas Telefónicas en Tiempo Real (Constelación)"]
        B4["Adquisición Directa de Hardware o Vehículos Policiales"]
    end
```

### 1.5 Mapa de Beneficiarios y Stakeholders

| Stakeholder / Rol | Tipo de Interés | Beneficio Obtenido con Sentinel-Pol |
| :--- | :--- | :--- |
| **Ciudadanía y Víctimas de Extorsión** | Usuario Externo / Beneficiario Directo | Canal seguro, cifrado o anónimo para denunciar amenazas, protegiendo su vida y negocio sin temor a represalias. |
| **Juntas Vecinales y Gremios Comerciales** | Organizaciones Civiles | Enlace directo con su comisaría sectorial, seguimiento de incidentes comunitarios y reducción de zonas ciegas. |
| **Oficial de Guardia / Comisario Sectorial** | Usuario Operativo / Triage | Automatización de la recepción de casos, priorización por severidad y eliminación del registro manual en cuadernos. |
| **Detective de Investigación (DEPINCRI)** | Usuario Operativo / Asignado | Control de carga laboral balanceada ($N$ casos máx.), acceso inmediato a evidencias multimedia y registro auditable de diligencias. |
| **Comando Policial / Central DIVPOL** | Usuario Estratégico / Decisor | Mapas de calor en tiempo real, métricas de efectividad operativa y focalización de patrulleros hacia zonas de alta extorsión. |
| **Ministerio Público (Fiscales de Turno)** | Ente Coordinador Procesal | Expedientes digitales estructurados con cadena de custodia probatoria (hashes SHA-256) listos para requerimientos de prisión preventiva. |

### 1.6 Análisis de Factibilidad Multidimensional

#### A. Factibilidad Técnica
* **Motor DBMS:** Oracle Database Free 23ai / 21c XE ofrece soporte completo para el estándar OGC mediante `SDO_GEOMETRY`, particionamiento, encriptación con `DBMS_CRYPTO`, auditoría FGA y programación en PL/SQL compilado de alto rendimiento.
* **Integración:** El uso de `node-oracledb` en modo *Thin Driver* elimina la necesidad de dependencias binarias propietarias del sistema operativo, facilitando despliegues portables y reproducibles en contenedores Linux/Docker.
* **Conectividad y Dispositivos:** Protocolos estándares REST/JSON, GeoJSON y almacenamiento de objetos S3 (MinIO) garantizan compatibilidad total con terminales móviles Android/iOS y navegadores de escritorio.

#### B. Factibilidad Operativa
* El flujo del sistema replica y optimiza la doctrina y procedimientos vigentes del Manual de Procedimientos Policiales (MAPRO-PNP) y el Código Procesal Penal peruano.
* La interfaz para el oficial de guardia minimiza el tiempo de digitación mediante geocodificación automática y selectores de catálogo cerrados.

#### C. Factibilidad Económica
* La fase de desarrollo, prueba e implementación piloto utiliza herramientas abiertas y licencias sin costo de desarrollo (Oracle Database Free, MinIO Community, NestJS, Docker Engine, OpenStreetMap/MapLibre), maximizando el Retorno de Inversión (ROI) y reduciendo drásticamente el Costo Total de Propiedad (TCO).

#### D. Factibilidad Legal y Seguridad de la Información
* Cumplimiento con la **Ley N° 29733 (Ley de Protección de Datos Personales en el Perú)** y su reglamento: aislamiento de datos sensibles mediante mecanismos de anonimización y registro inmutable de accesos según la directiva de seguridad del Estado.

### 1.7 Acta de Constitución del Proyecto (Project Charter Sintético)

```
+-----------------------------------------------------------------------------------------+
|                              ACTA DE CONSTITUCIÓN DEL PROYECTO                          |
+-----------------------------------------------------------------------------------------+
| NOMBRE: Sentinel-Pol (Plataforma Geoespacial Policial y Anti-Extorsión)                 |
| SPONSOR: Dirección de Inteligencia de la Policía Nacional del Perú / UNMSM FISI        |
| GERENTE DE PROYECTO: Líder de Consultoría de Apex Data Engineering                      |
| OBJETIVO: Implementar la base de datos empresarial y plataforma operativa en 16 semanas.|
| PRESUPUESTO ASIGNADO (ESTIMADO): Solución de Software bajo modelo Enterprise Consulting |
| AUTORIZACIÓN: Aprobado para ejecución de la Fase 1 (Entrega Parcial 1)                  |
+-----------------------------------------------------------------------------------------+
```

---

# CAPÍTULO 2: GESTIÓN DEL PROYECTO

### 2.1 Enfoque Metodológico de Ingeniería
Para compatibilizar los requerimientos estrictos de administración de base de datos corporativa con la agilidad requerida en el desarrollo multiplataforma, se adopta un **Marco Metodológico Híbrido**:
1. **Enfoque Predictivo Formal (Modelado de Datos y DBA):** Utilizado para las fases de ingeniería de requerimientos, diseño conceptual, normalización lógica (3NF), dimensionamiento de almacenamiento, políticas de backup RMAN y seguridad FGA. Garantiza que la estructura relacional sea sólida y libre de anomalías antes de la codificación masiva.
2. **Enfoque Ágil (Scrum / Kanban):** Utilizado para el desarrollo del backend API (NestJS), interfaces frontend (Web de comisarías) y aplicativo móvil, organizando el trabajo en Sprints bisemanales gestionados a través de tableros Trello/Jira.

### 2.2 Estructura de Desglose del Trabajo (EDT / WBS a 4 Niveles)

```
1. Plataforma Sentinel-Pol
   ├── 1.1 Gestión y Gobierno del Proyecto
   │    ├── 1.1.1 Elaboración del Project Charter y Perfil del Proyecto
   │    ├── 1.1.2 Configuración del Repositorio Git y Tablero Trello/Jira
   │    ├── 1.1.3 Plan de Gestión de Riesgos y Calidad
   │    └── 1.1.4 Informes Ejecutivos y Actas de Reunión de Consultoría
   ├── 1.2 Modelado de Procesos y Reglas de Negocio
   │    ├── 1.2.1 Levantamiento de Procesos Operativos Policiales
   │    ├── 1.2.2 Diagramación BPMN 2.0 (Triaje, Asignación, Operativos, Derivación)
   │    └── 1.2.3 Especificación Formal de Reglas de Negocio (Territorio, Caseload, etc.)
   ├── 1.3 Arquitectura y Administración de Base de Datos (Oracle)
   │    ├── 1.3.1 Diseño del Modelo Conceptual de Datos (Entidad-Relación)
   │    ├── 1.3.2 Diseño del Modelo Lógico Normalizado (3NF / BCNF)
   │    ├── 1.3.3 Diccionario de Datos Lógico y Matriz de Trazabilidad
   │    ├── 1.3.4 Especificación del Motor Espacial (Capas SDO_GEOMETRY y Metadatos)
   │    └── 1.3.5 Especificación de Políticas de Seguridad (FGA, Cifrado, Auditoría)
   ├── 1.4 Infraestructura Contenedorizada y Servicios Backend
   │    ├── 1.4.1 Configuración de Docker Compose (Oracle 23ai, MinIO, Redis)
   │    ├── 1.4.2 Creación de DDL Físico e Índices Espaciales (SPX)
   │    ├── 1.4.3 Desarrollo de Paquetes PL/SQL de Negocio (MGMT, GUARD, WORKLOAD)
   │    └── 1.4.4 Implementación del API Gateway en TypeScript (NestJS)
   └── 1.5 Aplicaciones de Cliente y Presentación
        ├── 1.5.1 Módulo Web de Comisaría (Triage y Despacho)
        ├── 1.5.2 Módulo Web de Inteligencia Geoespacial (Heatmaps y Clusters)
        └── 1.5.3 Prototipo Móvil de Denuncia Ciudadana y Evidencias
```

### 2.3 Matriz de Asignación de Responsabilidades (RACI)

* **R (Responsible):** Quien realiza la actividad.
* **A (Accountable):** Quien aprueba y responde por el entregable final.
* **C (Consulted):** Experto consultado para la elaboración.
* **I (Informed):** Quien es notificado de los avances y resultados.

| Código WBS | Entregable / Paquete de Trabajo | Project Manager (Consultora) | Lead Database Architect (DBA) | Backend & GIS Engineer | Security & Audit Specialist | Cliente / Sponsor (PNP) |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **1.1.1** | Perfil del Proyecto y Alcance | **A** / R | C | C | C | **C** / I |
| **1.2.2** | Diagramas BPMN 2.0 de Procesos | A | C | R | C | **C** |
| **1.2.3** | Reglas de Negocio Formales | A | **R** | C | C | C |
| **1.3.1** | Modelo Conceptual de Datos | A | **R** | C | I | I |
| **1.3.2** | Modelo Lógico Normalizado (3NF) | A | **R** | C | C | I |
| **1.3.3** | Diccionario de Datos Lógico | A | **R** | C | I | I |
| **1.3.4** | Especificación Espacial Oracle | A | **R** | R | I | I |
| **1.4.1** | Infraestructura Docker Compose | I | C | **R** | C | I |
| **1.4.3** | Paquetes PL/SQL y Triggers | A | **R** | C | C | I |
| **1.5.2** | Módulo Web GIS y Mapas de Calor | A | I | **R** | I | C |

### 2.4 Cronograma Maestro e Hitos de Entrega

El proyecto se estructura en un ciclo de ejecución de 16 semanas alineado con los tres hitos evaluativos del curso (Semestre 2026-2). La progresión secuencial de las fases e hitos se ilustra en el siguiente diagrama de flujo directivo:

```mermaid
flowchart TD
    subgraph FASE1 ["Fase 1: Fundamentación y Modelado (Semanas 1 a 5)"]
        direction TB
        F1_1["1.1 Definición de Perfil, Alcance y Factibilidad"]
        F1_2["1.2 Modelado de Procesos Policiales BPMN 2.0"]
        F1_3["1.3 Formalización de Reglas de Negocio"]
        F1_4["1.4 Diseño Conceptual y Lógico Normalizado (3NF)"]
        H1{{"🏁 HITO 1: Entrega Parcial 1 (Documento Interno Consultoría)"}}
        F1_1 --> F1_2 --> F1_3 --> F1_4 --> H1
    end

    subgraph FASE2 ["Fase 2: Construcción de Base de Datos y PL/SQL (Semanas 6 a 11)"]
        direction TB
        F2_1["2.1 DDL Físico Oracle e Índices Espaciales SPX"]
        F2_2["2.2 Infraestructura Docker (Oracle 23ai + MinIO)"]
        F2_3["2.3 Paquetes PL/SQL (MGMT, GUARD, WORKLOAD)"]
        F2_4["2.4 Carga Masiva de Datos Sintéticos (100k+ Casos)"]
        H2{{"🏁 HITO 2: Entrega Parcial 2 (Base de Datos Operativa)"}}
        F2_1 --> F2_2 --> F2_3 --> F2_4 --> H2
    end

    subgraph FASE3 ["Fase 3: Seguridad, API y Entrega Final (Semanas 12 a 16)"]
        direction TB
        F3_1["3.1 Auditoría FGA, Cifrado DBMS_CRYPTO y Backups RMAN"]
        F3_2["3.2 Backend API TypeScript (NestJS Thin Driver)"]
        F3_3["3.3 Testing de Concurrencia e Inyección SQL"]
        F3_4["3.4 Informes Finales: Ejecutivo (C-Level) y Técnico"]
        H3{{"🏆 HITO 3: Entrega Final (Cierre y Transferencia al Cliente)"}}
        F3_1 --> F3_2 --> F3_3 --> F3_4 --> H3
    end

    H1 --> F2_1
    H2 --> F3_1
```

#### Tabla del Cronograma Detallado e Hitos de Entrega

| Fase | Código WBS | Paquete de Trabajo / Entregable | Fecha Inicio | Fecha Fin | Duración | Estado / Hito |
| :---: | :---: | :--- | :---: | :---: | :---: | :---: |
| **Fase 1** | 1.1.1 | Definición del Proyecto, Alcance y Stakeholders | 2026-08-15 | 2026-08-25 | 10 días | **Completado** |
| **Fase 1** | 1.2.1 | Modelado de Procesos de Negocio (BPMN 2.0) | 2026-08-26 | 2026-09-05 | 11 días | **Completado** |
| **Fase 1** | 1.2.3 | Reglas de Negocio y Modelo Conceptual de Datos | 2026-09-06 | 2026-09-12 | 7 días | **Completado** |
| **Fase 1** | 1.3.2 | Modelo Lógico 3NF y Diccionario de Datos | 2026-09-13 | 2026-09-20 | 8 días | **Completado** |
| **Fase 1** | **H-01** | **Hito 1: Entrega Parcial 1 (Informe Interno)** | **2026-09-20** | **2026-09-20** | **Hito** | **Cerrado** |
| **Fase 2** | 1.3.3 | Ajustes de Modelo Lógico y Script DDL Físico | 2026-09-21 | 2026-10-02 | 12 días | Planificado |
| **Fase 2** | 1.4.1 | Despliegue Docker Compose (Oracle 23ai + MinIO) | 2026-10-03 | 2026-10-10 | 8 días | Planificado |
| **Fase 2** | 1.4.3 | Desarrollo de Paquetes PL/SQL y Triggers Caseload | 2026-10-11 | 2026-10-22 | 12 días | Planificado |
| **Fase 2** | 1.4.4 | Generador y Carga Masiva de Datos Sintéticos (100k) | 2026-10-23 | 2026-10-31 | 9 días | Planificado |
| **Fase 2** | **H-02** | **Hito 2: Entrega Parcial 2 (BD Operativa y Validada)** | **2026-10-31** | **2026-10-31** | **Hito** | Pendiente |
| **Fase 3** | 1.3.5 | Seguridad, Auditoría FGA, Cifrado y Backups RMAN | 2026-11-01 | 2026-11-12 | 12 días | Planificado |
| **Fase 3** | 1.4.5 | Backend API Gateway (NestJS) e Interfaz Web | 2026-11-13 | 2026-11-25 | 13 días | Planificado |
| **Fase 3** | 1.4.6 | Pruebas de Estrés, Concurrencia e Inyección SQL | 2026-11-26 | 2026-12-05 | 10 días | Planificado |
| **Fase 3** | 1.1.4 | Redacción de Informes: Ejecutivo y Técnico | 2026-12-06 | 2026-12-15 | 10 días | Planificado |
| **Fase 3** | **H-03** | **Hito 3: Entrega Final (Defensa y Cierre de Proyecto)** | **2026-12-15** | **2026-12-15** | **Hito** | Pendiente |

### 2.5 Matriz de Gestión de Riesgos y Mitigación

| ID | Riesgo Identificado | Prob. | Imp. | Severidad | Estrategia de Mitigación / Plan de Contingencia |
| :---: | :--- | :---: | :---: | :---: | :--- |
| **RSK-01** | Filtración de datos de identidad de denunciantes anónimos. | Baja | Crítico | **Alta** | Cifrado a nivel de base de datos con clave asimétrica (`DBMS_CRYPTO`), restricción de vistas y políticas de auditoría FGA automáticas sobre cada `SELECT`. |
| **RSK-02** | Degradación de rendimiento en consultas espaciales (*Point-in-Polygon*) con alto volumen de incidentes. | Media | Alto | **Alta** | Creación estricta de índices espaciales R-Tree (`MDSYS.SPATIAL_INDEX`) sobre `GEOM`, particionamiento de tablas por rango de fecha y calibración de tolerancias espaciales (0.05m). |
| **RSK-03** | Cuello de botella en la subida y almacenamiento de archivos multimedia pesados (videos 4K, audios). | Alta | Medio | **Media** | Arquitectura desacoplada: los archivos binarios nunca se almacenan en la base de datos relacional (no BLOB en tablas maestras). Se transfieren a MinIO mediante *Presigned URLs* y en la BD solo se persiste la URI y el hash SHA-256. |
| **RSK-04** | Inconsistencia en transiciones de estado de expedientes por saltos arbitrarios de los operadores. | Media | Alto | **Alta** | Encapsulamiento del ciclo de vida en el paquete PL/SQL `PKG_LIFECYCLE_GUARD`, impidiendo sentencias `UPDATE` directas sobre la columna `STATUS_CODE`. |
| **RSK-05** | Fallo o corrupción de contenedor durante la fase de evaluación. | Baja | Alto | **Media** | Scripts de aprovisionamiento automáticos e idempotentes mediante `docker-compose.yml` y respaldos lógicos regulares mediante Oracle Data Pump (`expdp`). |

### 2.6 Configuración del Software de Gestión de Proyectos (Trello / Jira)
Para el seguimiento operativo del equipo de consultoría, se estructura un tablero ágil en **Trello** estructurado bajo los siguientes carriles (*lists*):
1. **`[01] Backlog General:`** Historias de usuario, requerimientos de la especificación y deuda técnica registrada.
2. **`[02] Sprint Backlog (Fase Actual):`** Tareas priorizadas para el hito en curso (Entrega Parcial 1).
3. **`[03] In Progress (En Desarrollo):`** Tareas asignadas activamente con un límite de trabajo en curso (WIP = 3 tareas simultáneas máximo).
4. **`[04] DBA & Peer Review:`** Tareas que requieren validación técnica cruzada (revisión de sintaxis Oracle, normalización 3NF, cumplimiento de nombres en inglés).
5. **`[05] Verification & Testing:`** Validación con pruebas unitarias o de integración.
6. **`[06] Done (Completado):`** Tareas con criterios de aceptación cumplidos y documentación vinculada.

---

# CAPÍTULO 3: LA EMPRESA CLIENTE (POLICÍA NACIONAL DEL PERÚ - DIVISIÓN POLICIAL)

### 3.1 Caracterización Institucional y Misión del Negocio
La entidad cliente corresponde a la **Policía Nacional del Perú (PNP)**, específicamente a las **Divisiones Policiales (DIVPOL)** adscritas a las Regiones Policiales urbanas (ej. Región Policial Lima y Callao), en coordinación con la **Dirección de Inteligencia (DIRIN)** y la **Dirección de Investigación Criminal (DIRINCRI)**.

* **Misión Institucional:** Garantizar, mantener y restablecer el orden interno, el libre ejercicio de los derechos fundamentales y la seguridad del patrimonio público y privado, combatiendo frontalmente la delincuencia común y el crimen organizado.
* **Problemática Central de la Organización:** Pérdida de efectividad frente a estructuras criminales de cobro de cupos y usura extorsiva por falta de tecnología geoespacial unificada, sobrecarga asimétrica en detectives de investigación y desconfianza ciudadana por temor a represalias al momento de denunciar.

### 3.2 Estructura Orgánica y Jerarquía Territorial

```mermaid
graph TD
    DIRPOL["Dirección Policial Regional (Región Policial Lima/Callao)"]
    DIVPOL["División Policial Territorial (DIVPOL Centro / Norte / Sur / Este)"]
    STATION["Comisaría Sectorial (Precinct / Police Station)"]
    DEPINCRI["Departamento de Investigación Criminal (DEPINCRI)"]
    
    SECTOR1["Sector Vecinal 01 (Polygon SDO_GEOMETRY)"]
    SECTOR2["Sector Vecinal 02 (Polygon SDO_GEOMETRY)"]
    JV1["Junta Vecinal Coordinadora A"]
    JV2["Junta Vecinal Coordinadora B"]

    PATROL["Unidades de Patrullaje / Serenazgo Integrado"]
    DETECTIVE["Detectives de Investigación (Lead & Support)"]

    DIRPOL --> DIVPOL
    DIVPOL --> STATION
    DIVPOL --> DEPINCRI
    STATION --> SECTOR1
    STATION --> SECTOR2
    SECTOR1 --> JV1
    SECTOR2 --> JV2
    STATION --> PATROL
    DEPINCRI --> DETECTIVE
```

1. **División Policial (`DIVPOL_UNITS`):** Unidad de comando táctico y administrativo que agrupa varias comisarías en un ámbito provincial o interdistrital.
2. **Comisaría Sectorial (`POLICE_STATIONS`):** Dependencia operativa base donde opera la mesa de guardia, el oficial de triaje y el despacho de patrullas.
3. **Sector Vecinal (`GEO_SECTORS`):** Subdivisión geográfica jurisdiccional cerrada, representada en el sistema mediante un polígono vectorial `SDO_GEOMETRY`.
4. **Juntas Vecinales (`COMMUNITY_WATCH`):** Comités ciudadanos formalmente acreditados por la PNP para reportar factores de riesgo y alertas tempranas en su sector.
5. **Personal Policial (`POLICE_OFFICERS`):** Efectivos organizados según jerarquía (Oficiales y Suboficiales), identificados por su Código de Identificación Policial (CIP) y asignados a una comisaría o división especializada.

### 3.3 Cobertura Funcional y Supuestos Operativos del Negocio
* **Supuesto 1 (Jurisdicción Exhaustiva):** Todo punto en el territorio de una ciudad está contenido en exactamente un Sector Policial (`GEO_SECTORS`), y cada sector pertenece a exactamente una Comisaría (`POLICE_STATIONS`).
* **Supuesto 2 (Denuncia Segura Multi-Evidencia):** El ciudadano o coordinador vecinal puede ingresar una denuncia sin necesidad de acudir físicamente a la dependencia policial, pudiendo adjuntar audios, capturas de pantalla de WhatsApp y datos de cuentas receptoras de extorsión (ej. Yape, Plin o cuentas bancarias).
* **Supuesto 3 (Asignación Balanceada de Casos):** Ningún detective puede asumir la conducción de más de $N$ casos activos a la vez (donde estado activo = `2. VALIDADO_COMISARIA`, `3. EN_INVESTIGACION` o `4. INTERVENCION_PROGRAMADA`), obligando a la jefatura a balancear el personal o reasignar prioridades.
* **Supuesto 4 (Cadena de Custodia Criptográfica):** Todo material probatorio incorporado al expediente digital genera de forma inmediata un hash SHA-256 inmutable registrado en la base de datos, garantizando su validez procesal penal frente a la Fiscalía.

### 3.4 Dimensionamiento Transaccional y Demanda Operativa Preliminar
Para garantizar un diseño de almacenamiento y dimensionamiento de base de datos riguroso (base para las fases 2 y 3), se modela la siguiente demanda operativa considerando un despliegue metropolitano:

* **Población en Jurisdicción:** ~10,500,000 habitantes (Lima y Callao).
* **Comisarías Operativas Cubiertas:** 130 dependencias sectoriales.
* **Sectores Vecinales Poligonales:** ~650 sectores cartografiados.
* **Personal Policial Activo en el Sistema:** ~12,000 efectivos (entre patrullaje, oficiales de mesa y detectives).
* **Volumen Promedio de Denuncias Diarias (Extorsión y Delitos Conexos):** 1,500 incidentes/día a nivel metropolitano.
* **Volumen Anual Proyectado:** $\approx 547,500$ denuncias registradas por año.
* **Transiciones de Estado por Denuncia:** Promedio de 4 cambios de estado por caso $\rightarrow 2,190,000$ registros históricos de auditoría/año.
* **Evidencias Digitales por Caso:** Promedio de 3 archivos adjuntos por denuncia $\rightarrow 1,642,500$ registros de metadatos de evidencia/año.
* **Requerimiento de Almacenamiento Relacional (5 Años):** Proyección de tablas de transacciones y auditoría que superan los 25 millones de filas, justificando la estrategia de **particionamiento por rango de fecha** en Oracle Database.

---

# CAPÍTULO 4: MODELO DE PROCESOS DE NEGOCIO (BPMN 2.0)

### 4.1 Macroproceso Operativo de Inteligencia y Despacho Policial
El ecosistema Sentinel-Pol orquesta cuatro procesos de negocio fundamentales, vinculando a la ciudadanía con las unidades policiales y el sistema judicial:

```
[PR-01: Ingesta y Triaje] ──► [PR-02: Calificación y Asignación] ──► [PR-03: Operativos y Campo] ──► [PR-04: Derivación y Cierre]
```

---

### 4.2 Proceso PR-01: Recepción, Triaje y Registro Geoespacial de Denuncias

* **Objetivo:** Capturar la denuncia ciudadana o alerta de campo, georreferenciarla de forma exacta, vincular las evidencias digitales y asignarla automáticamente a la jurisdicción policial competente.

```mermaid
flowchart TD
    Start([Inicio: Amenaza o Incidente Extorsivo]) --> A1[Ciudadano / Junta Vecinal accede a Plataforma Web/Móvil]
    A1 --> A2{¿Desea Reserva de Identidad?}
    A2 -- Sí --> A3[Activar Flag IS_ANONYMOUS = 'Y' y cifrar identidad con DBMS_CRYPTO]
    A2 -- No --> A4[Registrar Identidad Completa: DNI, Nombres, Celular]
    
    A3 --> A5[Ingresar Detalle del Delito: Modalidad, Monto Exigido, Moneda, Alias, Cuentas/Teléfonos]
    A4 --> A5
    
    A5 --> A6[Adjuntar Evidencias Digitales: Audios WhatsApp, Capturas, Videos]
    A6 --> A7[Calcular Hash Criptográfico SHA-256 y Cargar a Bóveda S3/MinIO]
    
    A7 --> A8[Capturar Coordenadas GPS del Suceso: Latitud, Longitud WGS84]
    A8 --> A9[Base de Datos: Disparar Point-in-Polygon SDO_CONTAINS sobre GEO_SECTORS]
    
    A9 --> A10[Asignar Automáticamente SECTOR_ID y STATION_ID al Incidente]
    A10 --> A11[Registrar Denuncia en Estado 1: REGISTERED]
    A11 --> A12[Insertar Registro Inmutable en INCIDENT_STATUS_HISTORY]
    A12 --> End1([Fin PR-01: Caso Pendiente de Triaje en Comisaría])
```

#### Matriz de Actividades: Proceso PR-01

| ID Actividad | Nombre de Actividad | Rol Responsable | Descripción Técnica / Entrada - Salida |
| :---: | :--- | :--- | :--- |
| **PR01-A01** | Inicio y selección de anonimato | Ciudadano / Junta Vecinal | Selección de tipo de denuncia. Si es anónima, se aplican directivas de protección encriptada. |
| **PR01-A02** | Registro de datos del incidente | Ciudadano / Operador de Mesa | Captura de modalidad extorsiva, monto, divisa y datos de los extorsionadores. |
| **PR01-A03** | Ingesta de evidencias digitales | Sistema / Storage Service | Carga de archivos a MinIO, cálculo de hash SHA-256 y persistencia de URI en `DIGITAL_EVIDENCE`. |
| **PR01-A04** | Geocodificación y Point-in-Polygon | Oracle Spatial Engine | Conversión de coordenadas a `SDO_GEOMETRY(2001, 4326, ...)` y resolución espacial del sector policial. |
| **PR01-A05** | Creación y auditoría inicial | Paquete `PKG_INCIDENT_MGMT` | Inserción en `INCIDENT_REPORTS` y primera fila en `INCIDENT_STATUS_HISTORY`. |

---

### 4.3 Proceso PR-02: Validación en Comisaría, Calificación y Asignación de Detective Líder

* **Objetivo:** Filtrar denuncias falsas o inconsistentes, calificar la severidad del delito y asignar un detective responsable bajo estricto control de capacidad de carga ($N$ casos).

```mermaid
flowchart TD
    Start2([Inicio PR-02: Denuncia en Estado REGISTERED]) --> B1[Oficial de Guardia / Comisario abre Bandeja de Triage]
    B1 --> B2[Revisar Coherencia de los Datos y Evidencias Adjuntas]
    B2 --> B3{¿Es Denuncia Válida?}
    
    B3 -- No (Falsa / Spam) --> B4[Ejecutar Transición a Estado 6: ARCHIVED_RESOLVED]
    B4 --> B5[Registrar Motivo de Descarte en INCIDENT_STATUS_HISTORY]
    B5 --> EndInvalid([Fin: Denuncia Archivada como No Procedente])
    
    B3 -- Sí --> B6[Ejecutar Transición a Estado 2: PRECINCT_VALIDATED]
    B6 --> B7[Jefe de Investigaciones selecciona Detective Candidato]
    B7 --> B8[Trigger / Validación: PKG_WORKLOAD_CONTROLLER verifica casos activos del Detective]
    
    B8 --> B9{¿Casos Activos < Límite N?}
    B9 -- No (Sobrecarga) --> B10[Rechazar Asignación y Notificar Alerta de Capacidad Excedida]
    B10 --> B7
    
    B9 -- Sí --> B11[Asignar como LEAD_INVESTIGATOR en CASE_OFFICER_ASSIGNMENTS]
    B11 --> B12[Ejecutar Transición a Estado 3: UNDER_INVESTIGATION]
    B12 --> B13[Registrar Asignación y Justificación en INCIDENT_STATUS_HISTORY]
    B13 --> EndValid([Fin PR-02: Caso en Investigación Activa])
```

#### Matriz de Actividades: Proceso PR-02

| ID Actividad | Nombre de Actividad | Rol Responsable | Descripción Técnica / Entrada - Salida |
| :---: | :--- | :--- | :--- |
| **PR02-A01** | Triaje y validación inicial | Oficial de Guardia de Comisaría | Inspección de la denuncia en la plataforma web y calificación de autenticidad. |
| **PR02-A02** | Validación de carga de trabajo | Base de Datos (PL/SQL Trigger) | Verificación que el detective seleccionado no posea $\ge N$ casos en estados 2, 3 o 4. |
| **PR02-A03** | Asignación y transición | Jefe de Investigaciones | Vinculación del oficial líder y avance a estado `UNDER_INVESTIGATION`. |

---

### 4.4 Proceso PR-03: Planificación y Ejecución de Operativos Tácticos y Patrullaje Sectorial

* **Objetivo:** Organizar operativos de captura en flagrancia o patrullajes focalizados de disuasión en los cuadrantes donde se concentran las alertas de extorsión.

```mermaid
flowchart TD
    Start3([Inicio PR-03: Uno o Varios Casos en Estado UNDER_INVESTIGATION]) --> C1[Analista de Inteligencia revisa Heatmaps y Clusters de Extorsión]
    C1 --> C2[Identificar Sector Crítico con Múltiples Denuncias Coincidentes]
    C2 --> C3[Comisario / Comandante programa Operativo Táctico en FIELD_OPERATIONS]
    C3 --> C4[Vincular Casos Afectados y Cambiar Estado a 4: INTERVENTION_SCHEDULED]
    
    C4 --> C5[Desplegar Efectivos de Campo y Patrullas al Cuadrante Objetivo]
    C5 --> C6{¿Resultado de la Intervención?}
    
    C6 -- Detención / Flagrancia --> C7[Levantar Acta de Intervención, Incautar Armas/Celulares y Registrar Detenidos]
    C6 -- Disuasión / Patrullaje Preventivo --> C8[Registrar Bitácora de Patrullaje y Registro de Puntos de Control]
    
    C7 --> C9[Adjuntar Nuevas Actas y Evidencias al Expediente Digital]
    C8 --> C9
    C9 --> End3([Fin PR-03: Operativo Finalizado y Registrado])
```

---

### 4.5 Proceso PR-04: Derivación Procesal al Ministerio Público (Fiscalía) y Resolución

* **Objetivo:** Consolidar el informe técnico-policial con valor probatorio inmutable y remitirlo formalmente al fiscal penal de turno para formalización de la acusación.

```mermaid
flowchart TD
    Start4([Inicio PR-04: Investigaciones y Operativos Completados]) --> D1[Detective Líder redacta Informe Policial Conclusivo]
    D1 --> D2[Exportar Carpeta Fiscal Digital con Hashes Criptográficos SHA-256 Verificados]
    D2 --> D3[Presentar Expediente ante Mesa de Partes de Fiscalía de Turno]
    
    D3 --> D4[Recibir Código Único de Caso Fiscal - Carpeta Fiscal N°]
    D4 --> D5[Ejecutar Transición a Estado 5: REFERRED_TO_PROSECUTOR]
    D5 --> D6[Registrar Fiscal Responsable, Despacho Fiscal y Número de Carpeta]
    
    D6 --> D7[Seguimiento de Pronunciamiento Fiscal / Sentencia Judicial]
    D7 --> D8[Ejecutar Transición Final a Estado 6: ARCHIVED_RESOLVED]
    D8 --> D9[Liberación del Cupo de Caso Activo en el Récord del Detective]
    D9 --> End4([Fin PR-04: Caso Concluido y Resuelto])
```

---

# CAPÍTULO 5: REGLAS DE NEGOCIO FORMALES (BUSINESS RULES)

A partir del análisis de los procesos y las directivas institucionales del cliente, se definen las siguientes reglas de negocio de cumplimiento estricto:

| Código | Categoría | Nombre de la Regla | Descripción Formal y Lógica de Implementación | Impacto en Base de Datos / Sistema |
| :---: | :---: | :--- | :--- | :--- |
| **BR-TER-01** | Territorio | Pertenencia Jurisdiccional Estricta | Cada Sector Policial (`GEO_SECTORS`) debe pertenecer a exactamente una Comisaría (`POLICE_STATIONS`), y cada Comisaría a una sola División Policial (`DIVPOL_UNITS`). | Llaves foráneas no nulas (`NOT NULL FK`) y restricción de integridad referencial. |
| **BR-TER-02** | Territorio | Geometría Poligonal Cerrada | El límite de cada sector policial debe registrarse como un polígono bidimensional válido (`SDO_GTYPE = 2003`) con SRID 4326 (WGS84) debidamente cerrado en sus vértices. | Restricción Check sobre metadatos espaciales y validación con `SDO_GEOM.VALIDATE_GEOMETRY_WITH_CONTEXT`. |
| **BR-TER-03** | Territorio | Asignación Automática Point-in-Polygon | Al ingresar la coordenada GPS de un incidente, el motor de base de datos debe identificar automáticamente el `SECTOR_ID` y `STATION_ID` mediante la relación espacial `SDO_CONTAINS(s.geom, i.location_geom) = 'TRUE'`. | Ejecución automática en el paquete PL/SQL `PKG_INCIDENT_MGMT` previo a la confirmación de la transacción. |
| **BR-OFF-01** | Personal | Unicidad de CIP y Supervisión | Todo efectivo policial posee un Código de Identificación Policial (CIP) único de 8 dígitos. La relación de jerarquía debe admitir una estructura recursiva (árbol de comando). | Restricción `UNIQUE` sobre columna `CIP` y clave foránea recursiva sobre `SUPERVISOR_OFFICER_ID`. |
| **BR-INC-01** | Incidentes | Validación Temporal | La fecha y hora exacta del incidente (`INCIDENT_TIMESTAMP`) no puede ser posterior a la fecha y hora de registro en el sistema (`REGISTRATION_TIMESTAMP`). | Restricción Check: `CHECK (INCIDENT_TIMESTAMP <= REGISTRATION_TIMESTAMP)`. |
| **BR-INC-02** | Incidentes | Protección de Anonimato | Cuando `IS_ANONYMOUS = 'Y'`, las columnas de identidad (`FULL_NAME`, `NATIONAL_ID_DNI`, `PHONE_NUMBER`) deben estar encriptadas y ocultas para usuarios sin privilegios especiales. | Cifrado mediante `DBMS_CRYPTO`, mascaramiento de datos (Data Redaction) y políticas de auditoría `DBMS_FGA`. |
| **BR-INC-03** | Incidentes | Catálogo Cerrado de Modalidades | La modalidad delictiva debe pertenecer obligatoriamente a una de las siguientes opciones tipificadas: `BUSINESS_PROTECTION_RACKET`, `PHONE_EXTORTION`, `TRANSIT_HUB_FEE`, `GOTA_A_GOTA_LOAN`, `EXPLOSIVE_ATTACK`, `PHYSICAL_HARASSMENT`. | Restricción `CHECK` o Llave Foránea hacia tabla de catálogo de modalidades. |
| **BR-EVI-01** | Evidencias | Integridad Criptográfica de Evidencias | Todo archivo multimedia adjunto a un incidente debe registrar obligatoriamente su hash SHA-256 en formato hexadecimal de 64 caracteres para certificar la cadena de custodia. | Restricción Check: `CHECK (REGEXP_LIKE(FILE_SHA256_HASH, '^[A-Fa-f0-9]{64}$'))`. |
| **BR-LFC-01** | Ciclo de Vida | Secuencia Estricta de Estados | El ciclo de vida solo admite las transiciones: `1->2`, `1->6`, `2->3`, `2->6`, `3->4`, `3->5`, `4->5`, `4->6`, `5->6`. Cualquier salto arbitrario no contemplado debe ser bloqueado por la base de datos. | Lógica centralizada en procedimiento almacenado del paquete `PKG_LIFECYCLE_GUARD`. Prohibido `UPDATE` directo. |
| **BR-LFC-02** | Ciclo de Vida | Inmutabilidad del Historial | Toda transición de estado genera obligatoriamente una fila en `INCIDENT_STATUS_HISTORY` con el oficial responsable, timestamp y justificación. Las filas de esta tabla son inmutables (prohibido `UPDATE` y `DELETE`). | Trigger de seguridad `BEFORE UPDATE OR DELETE ON INCIDENT_STATUS_HISTORY` que lanza excepción `RAISE_APPLICATION_ERROR`. |
| **BR-WKL-01** | Asignación | Límite Máximo de Casos Activos ($N$) | Un oficial investigador no puede estar asignado como `LEAD_INVESTIGATOR` en más de $N$ incidentes con estados activos simultáneos (estados 2, 3 o 4). El valor $N$ es configurable (default: 5). | Enforzado mediante Trigger `BEFORE INSERT OR UPDATE ON CASE_OFFICER_ASSIGNMENTS` y validación en `PKG_WORKLOAD_CONTROLLER`. |
| **BR-WKL-02** | Asignación | Asignación Única de Investigador Líder | Cada investigación activa puede tener múltiples oficiales de apoyo (`SUPPORT_OFFICER`), pero exactamente un solo investigador principal (`LEAD_INVESTIGATOR`). | Restricción de unicidad compuesta o índice filtrado sobre `(INCIDENT_ID, ROLE_CODE)`. |
| **BR-CUR-01** | Finanzas | Multi-Moneda y Monto Positivo | El monto de la exigencia extorsiva debe ser estrictamente mayor a cero y estar vinculado a un código de divisa válido (`PEN`, `USD`, `EUR`). | Restricción Check: `CHECK (DEMANDED_AMOUNT > 0)` y Llave Foránea hacia `CURRENCIES(CURRENCY_CODE)`. |
| **BR-CUR-02** | Finanzas | Preservación de Tasa Histórica | Las proyecciones estadísticas consolidadas deben utilizar el tipo de cambio oficial vigente a la fecha del registro del incidente registrado en `EXCHANGE_RATES`. | Función determinística de conversión en paquete PL/SQL sin mutar el monto original demandado. |

---

# CAPÍTULO 6: MODELO DE DATOS CONCEPTUAL

### 6.1 Identificación de Entidades y Dominios Conceptuales
El análisis conceptual del dominio policial y de antiextorsión identifica las siguientes entidades de negocio fundamentales:

1. **División Policial (`DivpolUnit`):** Entidad administrativa regional.
2. **Comisaría Sectorial (`PoliceStation`):** Dependencia operativa física que administra cuadrantes y efectivos.
3. **Sector Vecinal (`GeoSector`):** Delimitación territorial espacial donde ocurren los hechos y operan las juntas vecinales.
4. **Junta Vecinal (`CommunityWatch`):** Organización ciudadana articulada con la policía en un sector.
5. **Efectivo Policial (`PoliceOfficer`):** Personal policial con rango, rol de investigación o patrullaje y relación de supervisión jerárquica.
6. **Denuncia / Incidente (`IncidentReport`):** Entidad transaccional central que registra el acto de extorsión, su localización GPS, modalidad y demandante.
7. **Establecimiento Afectado (`AffectedEstablishment`):** Negocio, obra civil, paradero o vivienda objeto del amedrentamiento.
8. **Evidencia Digital (`DigitalEvidence`):** Elementos probatorios multimedia con garantía criptográfica.
9. **Historial de Estados (`IncidentStatusHistory`):** Rastro inmutable de auditoría del ciclo de vida del caso.
10. **Asignación de Caso (`CaseOfficerAssignment`):** Vinculación de detectives (líder y apoyo) al expediente.
11. **Operativo de Campo (`FieldOperation`):** Intervención táctica o patrullaje desplegado en un sector.
12. **Moneda y Tipo de Cambio (`Currency` / `ExchangeRate`):** Soporte monetario multidivisa.

---

### 6.2 Relaciones de Negocio y Cardinalidades

* Una `DivpolUnit` agrupa a una o varias `PoliceStations` (1:N).
* Una `PoliceStation` supervisa a uno o varios `GeoSectors` (1:N).
* Cada `GeoSector` pertenece estrictamente a una sola `PoliceStation` (1:1).
* Un `GeoSector` puede albergar una o varias `CommunityWatch` (1:N).
* Una `PoliceStation` acoge a múltiples `PoliceOfficers` (1:N).
* Un `PoliceOfficer` puede supervisar a otros `PoliceOfficers` (Relación Recursiva 1:N).
* Un `GeoSector` contiene espacialmente a múltiples `IncidentReports` (1:N).
* Una `PoliceStation` procesa y valida múltiples `IncidentReports` (1:N).
* Un `IncidentReport` puede estar vinculado a un `AffectedEstablishment` (0..1:N).
* Un `IncidentReport` genera múltiples registros de `DigitalEvidence` (1:N).
* Un `IncidentReport` acumula un historial de transiciones en `IncidentStatusHistory` (1:N).
* Un `IncidentReport` tiene asignados a uno o varios `PoliceOfficers` a través de `CaseOfficerAssignment` (1:N).
* Un `GeoSector` puede ser escenario de múltiples `FieldOperations` (1:N).
* Un `IncidentReport` puede estar asociado a una `FieldOperation` (0..1:N).
* Una `Currency` rige los montos demandados en múltiples `IncidentReports` (1:N) y mantiene un histórico de `ExchangeRates` (1:N).

---

### 6.3 Diagrama Entidad-Relación Conceptual

```mermaid
erDiagram
    DIVPOL_UNIT ||--o{ POLICE_STATION : oversees
    POLICE_STATION ||--o{ GEO_SECTOR : contains_jurisdiction
    POLICE_STATION ||--o{ POLICE_OFFICER : assigns_station
    POLICE_OFFICER ||--o{ POLICE_OFFICER : supervises_hierarchy

    GEO_SECTOR ||--o{ COMMUNITY_WATCH : registers_citizens
    GEO_SECTOR ||--o{ INCIDENT_REPORT : spatially_encloses
    GEO_SECTOR ||--o{ FIELD_OPERATION : executes_within

    AFFECTED_ESTABLISHMENT ||--o{ INCIDENT_REPORT : targets
    CURRENCY ||--o{ INCIDENT_REPORT : demands_in
    CURRENCY ||--o{ EXCHANGE_RATE : historical_benchmark

    INCIDENT_REPORT ||--o{ DIGITAL_EVIDENCE : contains_vault
    INCIDENT_REPORT ||--o{ INCIDENT_STATUS_HISTORY : tracks_lifecycle
    INCIDENT_REPORT ||--o{ CASE_OFFICER_ASSIGNMENT : designates_detective
    POLICE_OFFICER ||--o{ CASE_OFFICER_ASSIGNMENT : works_on

    FIELD_OPERATION ||--o{ INCIDENT_REPORT : focalizes_intervention
    POLICE_OFFICER ||--o{ INCIDENT_STATUS_HISTORY : changes_status
```

---

### 6.4 Glosario Semántico de Entidades

* **`DIVPOL_UNIT`:** División Policial territorial. Representa la escala directiva superior de la policía preventiva y comunitaria en una demarcación urbana.
* **`POLICE_STATION`:** Comisaría sectorial. Representa el centro operativo primario donde se asientan las autoridades de guardia y se canalizan las investigaciones preliminares.
* **`GEO_SECTOR`:** Sector policial o cuadrante vecinal. Unidad básica de patrullaje delimitada por un polígono vectorial georreferenciado.
* **`POLICE_OFFICER`:** Funcionario policial en servicio activo acreditado con CIP, rango, unidad de adscripción y funciones asignadas.
* **`COMMUNITY_WATCH`:** Junta vecinal de seguridad ciudadana conformada por vecinos organizados bajo supervisión de la comisaría de su jurisdicción.
* **`INCIDENT_REPORT`:** Expediente o reporte del hecho extorsivo o violento, registrando la coordenada precisa del evento, modalidad y demanda financiera.
* **`AFFECTED_ESTABLISHMENT`:** Inmueble, comercio, empresa de transporte o paradero blanco del delito extorsivo.
* **`DIGITAL_EVIDENCE`:** Objeto digital con valor probatorio incorporado al expediente (audios de amenazas, capturas de chat, material videográfico) verificado mediante hash criptográfico.
* **`INCIDENT_STATUS_HISTORY`:** Registro secuencial e inalterable que documenta cada cambio de estado del caso, el oficial que autorizó la acción y el sustento normativo.
* **`CASE_OFFICER_ASSIGNMENT`:** Registro de la designación formal de efectivos a una investigación específica, distinguiendo al detective líder de los agentes de soporte.
* **`FIELD_OPERATION`:** Despliegue operativo planificado o de respuesta inmediata ejecutado por fuerzas policiales en un cuadrante determinado.
* **`CURRENCY` & `EXCHANGE_RATE`:** Entidades maestras que aseguran la consistencia económica del registro multidivisa frente a la fluctuación cambiaria nacional.

---

# CAPÍTULO 7: MODELO DE DATOS LÓGICO

### 7.1 Arquitectura Lógica por Áreas de Información (Dominios)
Para estructurar el modelo de datos de forma modular y altamente mantenible, se organizan las entidades lógicas en **7 Áreas de Información / Dominios Corporativos**:

1. **Dominio 1: Estructura Territorial y Organizacional (`DOM_TERRITORY`)**
   - Entidades: `DIVPOL_UNITS`, `POLICE_STATIONS`, `GEO_SECTORS`, `COMMUNITY_WATCH`.
2. **Dominio 2: Personal Policial y Cadena de Mando (`DOM_PERSONNEL`)**
   - Entidades: `POLICE_OFFICERS`, `OFFICER_RANKS`.
3. **Dominio 3: Denuncias e Incidencias Geoespaciales (`DOM_INCIDENTS`)**
   - Entidades: `INCIDENT_REPORTS`, `AFFECTED_ESTABLISHMENTS`, `EXTORTION_MODALITIES`.
4. **Dominio 4: Bóveda de Evidencia Digital y Cadena de Custodia (`DOM_EVIDENCE`)**
   - Entidades: `DIGITAL_EVIDENCE`, `EVIDENCE_TYPES`.
5. **Dominio 5: Trazabilidad y Ciclo de Vida Procesal (`DOM_LIFECYCLE`)**
   - Entidades: `INCIDENT_STATUS_HISTORY`, `INVESTIGATION_STATUSES`.
6. **Dominio 6: Asignación Operativa y Despliegue en Campo (`DOM_OPERATIONS`)**
   - Entidades: `CASE_OFFICER_ASSIGNMENTS`, `FIELD_OPERATIONS`.
7. **Dominio 7: Economía y Tipos de Cambio Multidivisa (`DOM_FINANCE`)**
   - Entidades: `CURRENCIES`, `EXCHANGE_RATES`.

---

### 7.2 Proceso de Normalización Lógica

El modelo de datos lógico ha sido sometido a un riguroso proceso de normalización formal para erradicar redundancias y prevenir anomalías de inserción, actualización y borrado:

* **Primera Forma Normal (1NF):**
  - Todas las tablas poseen una Clave Primaria única no nula (`PK`).
  - Se eliminaron atributos multivaluados o grupos repetitivos (por ejemplo, los números telefónicos extorsivos, las cuentas de recepción Yape/Plin y las evidencias multimedia se extrajeron a entidades relacionadas específicas en lugar de almacenarse como strings delimitados por comas).
  - Todos los atributos son atómicos (nombres, apellidos, coordenadas numéricas WGS84 separadas en latitud/longitud previas a la composición espacial).
* **Segunda Forma Normal (2NF):**
  - Cumple 1NF.
  - No existen dependencias funcionales parciales: todos los atributos que no forman parte de las claves primarias dependen funcionalmente de la totalidad de la clave primaria. En tablas con claves compuestas como `CASE_OFFICER_ASSIGNMENTS`, los atributos no clave (`ASSIGNMENT_TIMESTAMP`, `IS_ACTIVE`) dependen de la tupla completa `(INCIDENT_ID, OFFICER_ID)`.
* **Tercera Forma Normal (3NF):**
  - Cumple 2NF.
  - No existen dependencias transitivas: ningún atributo no clave depende de otro atributo no clave. Por ejemplo, en `INCIDENT_REPORTS`, no se almacena el nombre del comisario ni el nombre de la división policial, sino exclusivamente la clave foránea `STATION_ID`, transitando hacia `POLICE_STATIONS` y `DIVPOL_UNITS`. Igualmente, la tasa de cambio no se guarda directamente como un cálculo arbitrario en el incidente, sino que se referencia a la tabla normalizada `EXCHANGE_RATES` según la fecha del hecho.
* **Forma Normal de Boyce-Codd (BCNF):**
  - Para todas las dependencias funcionales $X \rightarrow Y$, $X$ es una superclave candidata, garantizando la solidez matemática del esquema ante transacciones de alta concurrencia.

---

### 7.3 Diagrama Lógico Relacional Completo

```mermaid
erDiagram
    DIVPOL_UNITS ||--o{ POLICE_STATIONS : "has"
    POLICE_STATIONS ||--o{ GEO_SECTORS : "jurisdiction_over"
    POLICE_STATIONS ||--o{ POLICE_OFFICERS : "stationed_at"
    POLICE_OFFICERS ||--o{ POLICE_OFFICERS : "reports_to"
    OFFICER_RANKS ||--o{ POLICE_OFFICERS : "holds_rank"

    GEO_SECTORS ||--o{ COMMUNITY_WATCH : "contains_watch"
    GEO_SECTORS ||--o{ INCIDENT_REPORTS : "spatially_locates"
    POLICE_STATIONS ||--o{ INCIDENT_REPORTS : "processes_case"
    GEO_SECTORS ||--o{ FIELD_OPERATIONS : "conducted_in"

    AFFECTED_ESTABLISHMENTS ||--o{ INCIDENT_REPORTS : "impacts"
    EXTORTION_MODALITIES ||--o{ INCIDENT_REPORTS : "classified_as"
    CURRENCIES ||--o{ INCIDENT_REPORTS : "denominated_in"
    CURRENCIES ||--o{ EXCHANGE_RATES : "has_rates"

    INCIDENT_REPORTS ||--o{ DIGITAL_EVIDENCE : "evidenced_by"
    EVIDENCE_TYPES ||--o{ DIGITAL_EVIDENCE : "categorized_as"

    INCIDENT_REPORTS ||--o{ INCIDENT_STATUS_HISTORY : "transitions_through"
    INVESTIGATION_STATUSES ||--o{ INCIDENT_STATUS_HISTORY : "reflects_status"
    POLICE_OFFICERS ||--o{ INCIDENT_STATUS_HISTORY : "authorized_by"

    INCIDENT_REPORTS ||--o{ CASE_OFFICER_ASSIGNMENTS : "assigned_to"
    POLICE_OFFICERS ||--o{ CASE_OFFICER_ASSIGNMENTS : "investigates"

    FIELD_OPERATIONS ||--o{ INCIDENT_REPORTS : "addresses_operation"

    DIVPOL_UNITS {
        NUMBER unit_id PK
        VARCHAR2 unit_code UK
        VARCHAR2 unit_name
        VARCHAR2 region_name
        VARCHAR2 status_flag
    }

    POLICE_STATIONS {
        NUMBER station_id PK
        NUMBER unit_id FK
        VARCHAR2 station_code UK
        VARCHAR2 station_name
        VARCHAR2 district_name
        VARCHAR2 phone_number
        VARCHAR2 status_flag
    }

    GEO_SECTORS {
        NUMBER sector_id PK
        NUMBER station_id FK
        VARCHAR2 sector_code UK
        VARCHAR2 sector_name
        SDO_GEOMETRY geom "Spatial Polygon EPSG 4326"
        NUMBER area_sq_meters
        VARCHAR2 status_flag
    }

    OFFICER_RANKS {
        NUMBER rank_id PK
        VARCHAR2 rank_code UK
        VARCHAR2 rank_name
        NUMBER hierarchy_level
    }

    POLICE_OFFICERS {
        NUMBER officer_id PK
        NUMBER station_id FK
        NUMBER rank_id FK
        NUMBER supervisor_officer_id FK "Recursive"
        VARCHAR2 cip UK "Police Identification Code"
        VARCHAR2 national_id_dni UK
        VARCHAR2 first_name
        VARCHAR2 last_name
        VARCHAR2 badge_number
        VARCHAR2 specialty
        VARCHAR2 email
        VARCHAR2 is_active
    }

    COMMUNITY_WATCH {
        NUMBER watch_id PK
        NUMBER sector_id FK
        VARCHAR2 watch_name
        VARCHAR2 coordinator_full_name
        VARCHAR2 coordinator_phone
        VARCHAR2 secure_channel_details
        VARCHAR2 status_flag
    }

    EXTORTION_MODALITIES {
        NUMBER modality_id PK
        VARCHAR2 modality_code UK
        VARCHAR2 modality_name
        VARCHAR2 severity_level
    }

    AFFECTED_ESTABLISHMENTS {
        NUMBER establishment_id PK
        VARCHAR2 establishment_type
        VARCHAR2 trade_name
        VARCHAR2 fiscal_ruc
        VARCHAR2 contact_person
        VARCHAR2 street_address
    }

    CURRENCIES {
        VARCHAR2 currency_code PK "PEN, USD, EUR"
        VARCHAR2 currency_name
        VARCHAR2 symbol
    }

    EXCHANGE_RATES {
        NUMBER rate_id PK
        VARCHAR2 currency_code FK
        DATE effective_date
        NUMBER exchange_rate_to_pen
    }

    INVESTIGATION_STATUSES {
        NUMBER status_id PK
        VARCHAR2 status_code UK
        VARCHAR2 status_name
        NUMBER sequence_order
    }

    INCIDENT_REPORTS {
        NUMBER incident_id PK
        NUMBER sector_id FK
        NUMBER station_id FK
        NUMBER modality_id FK
        NUMBER establishment_id FK
        VARCHAR2 currency_code FK
        NUMBER current_status_id FK
        NUMBER operation_id FK
        VARCHAR2 incident_tracking_code UK
        TIMESTAMP incident_timestamp
        TIMESTAMP registration_timestamp
        VARCHAR2 is_anonymous "Y or N"
        VARCHAR2 complainant_full_name "Encrypted DBMS_CRYPTO"
        VARCHAR2 complainant_dni "Encrypted DBMS_CRYPTO"
        VARCHAR2 complainant_phone "Encrypted DBMS_CRYPTO"
        NUMBER demanded_amount
        VARCHAR2 payment_frequency
        VARCHAR2 suspect_alias
        VARCHAR2 extortionist_phone_number
        VARCHAR2 digital_wallet_tag "Yape, Plin, Cuenta"
        SDO_GEOMETRY location_geom "Spatial Point EPSG 4326"
        VARCHAR2 street_address_narrative
        CLOB narrative_description
    }

    DIGITAL_EVIDENCE {
        NUMBER evidence_id PK
        NUMBER incident_id FK
        NUMBER type_id FK
        VARCHAR2 file_name
        VARCHAR2 file_mime_type
        NUMBER file_size_bytes
        VARCHAR2 file_storage_uri
        VARCHAR2 file_sha256_hash UK "Cryptographic Hash"
        TIMESTAMP upload_timestamp
    }

    EVIDENCE_TYPES {
        NUMBER type_id PK
        VARCHAR2 type_code UK
        VARCHAR2 type_name
    }

    INCIDENT_STATUS_HISTORY {
        NUMBER history_id PK
        NUMBER incident_id FK
        NUMBER old_status_id FK
        NUMBER new_status_id FK
        NUMBER changed_by_officer_id FK
        TIMESTAMP change_timestamp
        VARCHAR2 justification_reason
        VARCHAR2 supervisory_notes
    }

    CASE_OFFICER_ASSIGNMENTS {
        NUMBER assignment_id PK
        NUMBER incident_id FK
        NUMBER officer_id FK
        VARCHAR2 role_code "LEAD_INVESTIGATOR, SUPPORT"
        TIMESTAMP assigned_timestamp
        VARCHAR2 is_active
    }

    FIELD_OPERATIONS {
        NUMBER operation_id PK
        NUMBER sector_id FK
        VARCHAR2 operation_code UK
        VARCHAR2 operation_name
        VARCHAR2 operation_type
        TIMESTAMP scheduled_timestamp
        TIMESTAMP executed_timestamp
        CLOB operation_briefing
        VARCHAR2 outcome_status
    }
```

---

### 7.4 Diccionario de Datos Lógico Detallado

A continuación se documenta el catálogo formal de entidades y atributos lógicos conforme a los estándares corporativos de Oracle Database. Todos los identificadores, columnas y tipos lógicos se redactan en idioma **Inglés**.

#### 7.4.1 Tabla: `DIVPOL_UNITS` (Divisiones Policiales)
* **Dominio:** Estructura Territorial y Organizacional.
* **Descripción:** Almacena las grandes unidades de comando policial regional que supervisan a múltiples comisarías.

| Columna | Tipo Lógico | Nulo? | Clave | Restricción / Valor por Defecto | Descripción Funcional |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `UNIT_ID` | `NUMBER(10)` | NO | **PK** | Clave primaria surrogate / Secuencia | Identificador único interno de la división policial. |
| `UNIT_CODE` | `VARCHAR2(20)` | NO | **UK** | `UNIQUE` (Ej. 'DIVPOL-CENTRO-1') | Código mnemotécnico oficial de la unidad. |
| `UNIT_NAME` | `VARCHAR2(100)` | NO | | | Denominación oficial de la división policial. |
| `REGION_NAME` | `VARCHAR2(60)` | NO | | 'REGION POLICIAL LIMA' | Región policial superior a la que responde la división. |
| `STATUS_FLAG` | `CHAR(1)` | NO | | `CHECK (STATUS_FLAG IN ('A','I'))` | Estado operativo ('A'=Activo, 'I'=Inactivo). |

---

#### 7.4.2 Tabla: `POLICE_STATIONS` (Comisarías Sectoriales)
* **Dominio:** Estructura Territorial y Organizacional.
* **Descripción:** Entidad física operativa donde radica la mesa de guardia y las dependencias de investigación sectorial.

| Columna | Tipo Lógico | Nulo? | Clave | Restricción / Valor por Defecto | Descripción Funcional |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `STATION_ID` | `NUMBER(10)` | NO | **PK** | Secuencia | Identificador único de la comisaría sectorial. |
| `UNIT_ID` | `NUMBER(10)` | NO | **FK** | Referencia a `DIVPOL_UNITS(UNIT_ID)` | División policial a la que está adscrita la comisaría. |
| `STATION_CODE` | `VARCHAR2(20)` | NO | **UK** | `UNIQUE` (Ej. 'STA-MIRAFLORES') | Código oficial asignado por el comando policial. |
| `STATION_NAME` | `VARCHAR2(120)` | NO | | | Nombre oficial de la comisaría (Ej. 'Comisaría Alfonso Ugarte'). |
| `DISTRICT_NAME`| `VARCHAR2(80)` | NO | | | Distrito político-administrativo en el que se ubica. |
| `PHONE_NUMBER` | `VARCHAR2(25)` | SÍ | | | Teléfono de central de emergencias de la comisaría. |
| `STATUS_FLAG` | `CHAR(1)` | NO | | Valor por defecto 'A' | Bandera de estado activo/inactivo. |

---

#### 7.4.3 Tabla: `GEO_SECTORS` (Sectores Policiales Vecinales)
* **Dominio:** Estructura Territorial y Organizacional.
* **Descripción:** Cuadrantes jurisdiccionales representados espacialmente como polígonos cerrados en WGS84.

| Columna | Tipo Lógico | Nulo? | Clave | Restricción / Valor por Defecto | Descripción Funcional |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `SECTOR_ID` | `NUMBER(10)` | NO | **PK** | Secuencia | Identificador único del sector vecinal. |
| `STATION_ID` | `NUMBER(10)` | NO | **FK** | Referencia a `POLICE_STATIONS` | Comisaría que ejerce jurisdicción sobre el cuadrante. |
| `SECTOR_CODE` | `VARCHAR2(30)` | NO | **UK** | `UNIQUE` (Ej. 'SEC-UGARTE-03') | Código normativo del cuadrante de patrullaje. |
| `SECTOR_NAME` | `VARCHAR2(100)` | NO | | | Nombre comercial o barrial del sector. |
| `GEOM` | `MDSYS.SDO_GEOMETRY`| NO| | SRID 4326, Polígono | Límite espacial vectorial del sector (EPSG:4326). |
| `AREA_SQ_METERS`| `NUMBER(14,2)`| SÍ | | Calculado en m² | Extensión territorial calculada en metros cuadrados. |
| `STATUS_FLAG` | `CHAR(1)` | NO | | 'A' | Estado activo/inactivo del sector de patrullaje. |

---

#### 7.4.4 Tabla: `OFFICER_RANKS` (Catálogo de Grados Policiales)
* **Dominio:** Personal Policial y Cadena de Mando.
* **Descripción:** Catálogo oficial de jerarquías policiales y niveles de autorización.

| Columna | Tipo Lógico | Nulo? | Clave | Restricción / Valor por Defecto | Descripción Funcional |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `RANK_ID` | `NUMBER(6)` | NO | **PK** | Secuencia | Identificador interno del rango. |
| `RANK_CODE` | `VARCHAR2(20)` | NO | **UK** | `UNIQUE` (Ej. 'CPT', 'TTE', 'SO1') | Sigla estandarizada del rango policial. |
| `RANK_NAME` | `VARCHAR2(60)` | NO | | | Denominación completa (Ej. 'Capitán PNP', 'Suboficial 1ra'). |
| `HIERARCHY_LEVEL`| `NUMBER(3)` | NO | | Escala ascendente de autoridad | Nivel jerárquico numérico para control de autorizaciones. |

---

#### 7.4.5 Tabla: `POLICE_OFFICERS` (Personal Policial)
* **Dominio:** Personal Policial y Cadena de Mando.
* **Descripción:** Maestros del personal policial con CIP, especialidad y jerarquía recursiva.

| Columna | Tipo Lógico | Nulo? | Clave | Restricción / Valor por Defecto | Descripción Funcional |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `OFFICER_ID` | `NUMBER(10)` | NO | **PK** | Secuencia | Identificador único surrogate del oficial. |
| `STATION_ID` | `NUMBER(10)` | NO | **FK** | Referencia a `POLICE_STATIONS` | Comisaría en la que presta servicio activo. |
| `RANK_ID` | `NUMBER(6)` | NO | **FK** | Referencia a `OFFICER_RANKS` | Grado policial ostentado por el efectivo. |
| `SUPERVISOR_OFFICER_ID`| `NUMBER(10)`| SÍ| **FK** | Referencia a `POLICE_OFFICERS` | Clave foránea recursiva al superior jerárquico directo. |
| `CIP` | `CHAR(8)` | NO | **UK** | `CHECK (LENGTH(CIP)=8)` | Código de Identificación Policial (CIP único de 8 dígitos). |
| `NATIONAL_ID_DNI`| `CHAR(8)` | NO | **UK** | `CHECK (LENGTH(NATIONAL_ID_DNI)=8)`| Documento Nacional de Identidad del oficial. |
| `FIRST_NAME` | `VARCHAR2(60)` | NO | | | Nombres del efectivo policial. |
| `LAST_NAME` | `VARCHAR2(60)` | NO | | | Apellidos (paterno y materno) del efectivo. |
| `BADGE_NUMBER` | `VARCHAR2(20)` | SÍ | | | Número de placa identificatoria de servicio. |
| `SPECIALTY` | `VARCHAR2(50)` | NO | | 'INVESTIGATION', 'PATROL' | Especialidad funcional policial. |
| `EMAIL` | `VARCHAR2(100)`| SÍ | | | Correo electrónico institucional (@policia.gob.pe). |
| `IS_ACTIVE` | `CHAR(1)` | NO | | Default 'Y' (`CHECK IN ('Y','N')`) | Estado de actividad del efectivo en el cuerpo policial. |

---

#### 7.4.6 Tabla: `COMMUNITY_WATCH` (Juntas Vecinales)
* **Dominio:** Estructura Territorial y Organizacional.
* **Descripción:** Comités barriales comunitarios acreditados ante la comisaría para alerta temprana.

| Columna | Tipo Lógico | Nulo? | Clave | Restricción / Valor por Defecto | Descripción Funcional |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `WATCH_ID` | `NUMBER(10)` | NO | **PK** | Secuencia | Identificador único de la junta vecinal. |
| `SECTOR_ID` | `NUMBER(10)` | NO | **FK** | Referencia a `GEO_SECTORS` | Sector territorial donde opera la junta vecinal. |
| `WATCH_NAME` | `VARCHAR2(100)` | NO | | | Nombre formal del comité barrial organizado. |
| `COORDINATOR_FULL_NAME`| `VARCHAR2(120)`| NO| | | Nombre del coordinador vecinal acreditado. |
| `COORDINATOR_PHONE` | `VARCHAR2(25)` | NO | | | Teléfono celular de contacto para emergencias. |
| `SECURE_CHANNEL_DETAILS`| `VARCHAR2(255)`| SÍ| | | Protocolo o grupo seguro de comunicación (WhatsApp/Radio). |
| `STATUS_FLAG` | `CHAR(1)` | NO | | 'A' | Estado activo/inactivo de la junta vecinal. |

---

#### 7.4.7 Tabla: `EXTORTION_MODALITIES` (Catálogo de Modalidades Extorsivas)
* **Dominio:** Denuncias e Incidencias Geoespaciales.
* **Descripción:** Tipificación penal estandarizada de las distintas variantes extorsivas.

| Columna | Tipo Lógico | Nulo? | Clave | Restricción / Valor por Defecto | Descripción Funcional |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `MODALITY_ID` | `NUMBER(6)` | NO | **PK** | Secuencia | Identificador de la modalidad. |
| `MODALITY_CODE`| `VARCHAR2(40)` | NO | **UK** | `UNIQUE` (Ej. 'GOTA_A_GOTA_LOAN') | Código tipificado de la modalidad. |
| `MODALITY_NAME`| `VARCHAR2(100)` | NO | | | Nombre descriptivo del tipo penal. |
| `SEVERITY_LEVEL`| `VARCHAR2(20)` | NO | | 'LOW', 'MEDIUM', 'HIGH', 'CRITICAL'| Nivel de peligrosidad inherente a la modalidad. |

---

#### 7.4.8 Tabla: `AFFECTED_ESTABLISHMENTS` (Establecimientos Blancos de Extorsión)
* **Dominio:** Denuncias e Incidencias Geoespaciales.
* **Descripción:** Comercios, obras, vehículos de transporte público o residencias amedrentadas.

| Columna | Tipo Lógico | Nulo? | Clave | Restricción / Valor por Defecto | Descripción Funcional |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `ESTABLISHMENT_ID`| `NUMBER(10)`| NO | **PK** | Secuencia | Identificador del inmueble/establecimiento. |
| `ESTABLISHMENT_TYPE`| `VARCHAR2(50)`| NO | | 'BODEGA', 'TRANSIT_BUS', 'CONSTRUCTION' | Clasificación del giro comercial o punto vulnerable. |
| `TRADE_NAME` | `VARCHAR2(120)`| NO | | | Nombre comercial o identificación del punto afectado. |
| `FISCAL_RUC` | `CHAR(11)` | SÍ | | RUC tributario (si aplica) | Registro Único de Contribuyente (SUNAT). |
| `CONTACT_PERSON`| `VARCHAR2(100)`| SÍ | | | Persona de contacto o administrador del local. |
| `STREET_ADDRESS`| `VARCHAR2(200)`| NO | | | Dirección física completa de ubicación del local. |

---

#### 7.4.9 Tabla: `CURRENCIES` & `EXCHANGE_RATES` (Economía y Tipos de Cambio)
* **Dominio:** Economía y Tipos de Cambio Multidivisa.
* **Descripción:** Gestión multidivisa requerida por las exigencias extorsivas (Soles, Dólares y Euros).

**Tabla `CURRENCIES`:**
| Columna | Tipo Lógico | Nulo? | Clave | Restricción / Valor por Defecto | Descripción Funcional |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `CURRENCY_CODE` | `CHAR(3)` | NO | **PK** | 'PEN', 'USD', 'EUR' | Código ISO-4217 de la moneda. |
| `CURRENCY_NAME` | `VARCHAR2(40)` | NO | | | Denominación oficial de la divisa. |
| `SYMBOL` | `VARCHAR2(5)` | NO | | 'S/.', '$', '€' | Símbolo gráfico representativo. |

**Tabla `EXCHANGE_RATES`:**
| Columna | Tipo Lógico | Nulo? | Clave | Restricción / Valor por Defecto | Descripción Funcional |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `RATE_ID` | `NUMBER(10)` | NO | **PK** | Secuencia | Identificador del registro cambiario. |
| `CURRENCY_CODE` | `CHAR(3)` | NO | **FK** | Referencia a `CURRENCIES` | Código de moneda origen. |
| `EFFECTIVE_DATE`| `DATE` | NO | | | Fecha de vigencia del tipo de cambio oficial. |
| `EXCHANGE_RATE_TO_PEN`| `NUMBER(10,4)`| NO| | `CHECK (> 0)` | Factor de conversión hacia Soles peruanos (PEN). |

---

#### 7.4.10 Tabla: `INVESTIGATION_STATUSES` (Catálogo de Estados de la Investigación)
* **Dominio:** Trazabilidad y Ciclo de Vida Procesal.
* **Descripción:** Catálogo de las seis etapas de la máquina de estados definida en la especificación.

| Columna | Tipo Lógico | Nulo? | Clave | Restricción / Valor por Defecto | Descripción Funcional |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `STATUS_ID` | `NUMBER(6)` | NO | **PK** | Secuencia | Identificador numérico del estado. |
| `STATUS_CODE` | `VARCHAR2(30)` | NO | **UK** | `UNIQUE` | Código técnico de estado (1 a 6). |
| `STATUS_NAME` | `VARCHAR2(60)` | NO | | | Nombre representativo del estado procesal. |
| `SEQUENCE_ORDER`| `NUMBER(2)` | NO | | Orden numérico 1 al 6 | Secuencia ordinal de progresión del flujo. |

*Valores del Catálogo:*
1. `REGISTERED` (Ingreso al sistema)
2. `PRECINCT_VALIDATED` (Triaje inicial por oficial de guardia)
3. `UNDER_INVESTIGATION` (Asignado a equipo/detective)
4. `INTERVENTION_SCHEDULED` (Operativo o patrullaje focalizado)
5. `REFERRED_TO_PROSECUTOR` (Paso a etapa procesal penal con Fiscalía)
6. `ARCHIVED_RESOLVED` (Concluido, sentenciado o descartado por falsedad)

---

#### 7.4.11 Tabla: `INCIDENT_REPORTS` (Denuncias e Incidentes de Extorsión)
* **Dominio:** Denuncias e Incidencias Geoespaciales (Entidad Transaccional Central).
* **Descripción:** Registro central de denuncias con localización exacta GPS WGS84, modalidad y reserva de identidad.

| Columna | Tipo Lógico | Nulo? | Clave | Restricción / Valor por Defecto | Descripción Funcional |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `INCIDENT_ID` | `NUMBER(12)` | NO | **PK** | Secuencia | Identificador maestro único del incidente. |
| `SECTOR_ID` | `NUMBER(10)` | NO | **FK** | Referencia a `GEO_SECTORS` | Sector asignado automáticamente por *Point-in-Polygon*. |
| `STATION_ID` | `NUMBER(10)` | NO | **FK** | Referencia a `POLICE_STATIONS` | Comisaría que asume la responsabilidad del caso. |
| `MODALITY_ID` | `NUMBER(6)` | NO | **FK** | Referencia a `EXTORTION_MODALITIES` | Modalidad extorsiva catalogada. |
| `ESTABLISHMENT_ID`| `NUMBER(10)`| SÍ| **FK** | Referencia a `AFFECTED_ESTABLISHMENTS` | Establecimiento blanco del delito (si aplica). |
| `CURRENCY_CODE` | `CHAR(3)` | NO | **FK** | Referencia a `CURRENCIES` | Moneda en la que se realiza la demanda extorsiva. |
| `CURRENT_STATUS_ID`| `NUMBER(6)`| NO| **FK** | Referencia a `INVESTIGATION_STATUSES` | Estado actual de tramitación del incidente. |
| `OPERATION_ID` | `NUMBER(10)` | SÍ | **FK** | Referencia a `FIELD_OPERATIONS` | Operativo policial vinculado al caso (si aplica). |
| `INCIDENT_TRACKING_CODE`| `VARCHAR2(30)`| NO| **UK** | `UNIQUE` (Ej. 'INC-2026-004921') | Código único visible de seguimiento del expediente. |
| `INCIDENT_TIMESTAMP`| `TIMESTAMP` | NO | | | Fecha y hora exacta en la que se produjo la amenaza. |
| `REGISTRATION_TIMESTAMP`| `TIMESTAMP`| NO| | `SYSTIMESTAMP` | Fecha y hora en la que ingresó el reporte al sistema. |
| `IS_ANONYMOUS` | `CHAR(1)` | NO | | Default 'N' (`CHECK IN ('Y','N')`) | Bandera de reserva de identidad del denunciante. |
| `COMPLAINANT_FULL_NAME`| `VARCHAR2(255)`| SÍ| | Cifrado con `DBMS_CRYPTO` | Nombres y apellidos protegidos del denunciante. |
| `COMPLAINANT_DNI` | `VARCHAR2(255)`| SÍ| | Cifrado con `DBMS_CRYPTO` | Documento de identidad protegido del denunciante. |
| `COMPLAINANT_PHONE`| `VARCHAR2(255)`| SÍ| | Cifrado con `DBMS_CRYPTO` | Teléfono de contacto protegido del denunciante. |
| `DEMANDED_AMOUNT` | `NUMBER(14,2)` | NO | | `CHECK (> 0)` | Monto dinerario exigido por los extorsionadores. |
| `PAYMENT_FREQUENCY`| `VARCHAR2(20)` | NO | | 'DAILY', 'WEEKLY', 'MONTHLY', 'ONE_TIME' | Periodicidad impuesta para el pago extorsivo. |
| `SUSPECT_ALIAS` | `VARCHAR2(100)` | SÍ | | | Apodos o alias criminales conocidos del extorsionador. |
| `EXTORTIONIST_PHONE_NUMBER`| `VARCHAR2(30)`| SÍ| | | Número telefónico emisor de las amenazas. |
| `DIGITAL_WALLET_TAG`| `VARCHAR2(100)`| SÍ | | | Teléfono o tag de Yape/Plin o cuenta bancaria extorsiva. |
| `LOCATION_GEOM` | `MDSYS.SDO_GEOMETRY`| NO| | SRID 4326, Punto GPS | Coordenada geoespacial precisa del hecho delictivo. |
| `STREET_ADDRESS_NARRATIVE`| `VARCHAR2(255)`| NO| | | Dirección o referencia descriptiva de la vía pública. |
| `NARRATIVE_DESCRIPTION`| `CLOB` | NO | | | Relato fáctico circunstanciado de los hechos delictivos. |

---

#### 7.4.12 Tabla: `EVIDENCE_TYPES` & `DIGITAL_EVIDENCE` (Bóveda de Evidencias Digitales)
* **Dominio:** Bóveda de Evidencia Digital y Cadena de Custodia.
* **Descripción:** Almacén de metadatos probatorios multimedia con verificación de hash SHA-256.

**Tabla `EVIDENCE_TYPES`:**
| Columna | Tipo Lógico | Nulo? | Clave | Restricción / Valor por Defecto | Descripción Funcional |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `TYPE_ID` | `NUMBER(6)` | NO | **PK** | Secuencia | Identificador del tipo de evidencia. |
| `TYPE_CODE` | `VARCHAR2(30)` | NO | **UK** | 'AUDIO', 'CHAT_SCREENSHOT', 'VIDEO', 'BALLISTIC_PHOTO' | Código tipificado de evidencia. |
| `TYPE_NAME` | `VARCHAR2(60)` | NO | | | Descripción legible del tipo de prueba. |

**Tabla `DIGITAL_EVIDENCE`:**
| Columna | Tipo Lógico | Nulo? | Clave | Restricción / Valor por Defecto | Descripción Funcional |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `EVIDENCE_ID` | `NUMBER(12)` | NO | **PK** | Secuencia | Identificador único del archivo probatorio. |
| `INCIDENT_ID` | `NUMBER(12)` | NO | **FK** | Referencia a `INCIDENT_REPORTS` | Incidente al que se encuentra anexada la prueba. |
| `TYPE_ID` | `NUMBER(6)` | NO | **FK** | Referencia a `EVIDENCE_TYPES` | Categoría del material multimedia. |
| `FILE_NAME` | `VARCHAR2(255)` | NO | | | Nombre original del archivo adjuntado. |
| `FILE_MIME_TYPE`| `VARCHAR2(100)` | NO | | 'audio/ogg', 'image/png', 'video/mp4' | Formato de archivo MIME estándar. |
| `FILE_SIZE_BYTES`| `NUMBER(12)` | NO | | `CHECK (> 0)` | Peso exacto del archivo binario en bytes. |
| `FILE_STORAGE_URI`| `VARCHAR2(500)`| NO| | MinIO S3 Object Key URI | Ruta de almacenamiento seguro en la bóveda de objetos. |
| `FILE_SHA256_HASH`| `CHAR(64)` | NO | **UK** | Hash SHA-256 inmutable | Hash criptográfico para cadena de custodia penal. |
| `UPLOAD_TIMESTAMP`| `TIMESTAMP` | NO | | `SYSTIMESTAMP` | Momento exacto de carga e indexación forense. |

---

#### 7.4.13 Tabla: `INCIDENT_STATUS_HISTORY` (Auditoría del Ciclo de Vida)
* **Dominio:** Trazabilidad y Ciclo de Vida Procesal.
* **Descripción:** Historial inmutable de cambios de estado; ninguna fila puede modificarse o borrarse.

| Columna | Tipo Lógico | Nulo? | Clave | Restricción / Valor por Defecto | Descripción Funcional |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `HISTORY_ID` | `NUMBER(14)` | NO | **PK** | Secuencia | Identificador del evento de auditoría. |
| `INCIDENT_ID` | `NUMBER(12)` | NO | **FK** | Referencia a `INCIDENT_REPORTS` | Denuncia cuyo estado ha transitado. |
| `OLD_STATUS_ID`| `NUMBER(6)` | SÍ | **FK** | Referencia a `INVESTIGATION_STATUSES` | Estado procesal anterior (nulo en registro inicial). |
| `NEW_STATUS_ID`| `NUMBER(6)` | NO | **FK** | Referencia a `INVESTIGATION_STATUSES` | Nuevo estado procesal alcanzado. |
| `CHANGED_BY_OFFICER_ID`| `NUMBER(10)`| NO| **FK** | Referencia a `POLICE_OFFICERS` | Oficial facultado que ordenó o refrendó el cambio. |
| `CHANGE_TIMESTAMP`| `TIMESTAMP` | NO | | `SYSTIMESTAMP` | Momento exacto de la transición procesal. |
| `JUSTIFICATION_REASON`| `VARCHAR2(500)`| NO| | | Fundamentación operativa o legal del cambio de estado. |
| `SUPERVISORY_NOTES`| `VARCHAR2(1000)`| SÍ| | | Comentarios adicionales de la jefatura o del fiscal. |

---

#### 7.4.14 Tabla: `CASE_OFFICER_ASSIGNMENTS` (Asignación de Detectives)
* **Dominio:** Asignación Operativa y Despliegue en Campo.
* **Descripción:** Control de efectivos asignados al caso y restricción de carga laboral máxima ($N$).

| Columna | Tipo Lógico | Nulo? | Clave | Restricción / Valor por Defecto | Descripción Funcional |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `ASSIGNMENT_ID`| `NUMBER(12)` | NO | **PK** | Secuencia | Identificador de la asignación. |
| `INCIDENT_ID` | `NUMBER(12)` | NO | **FK** | Referencia a `INCIDENT_REPORTS` | Incidente asignado para investigación policial. |
| `OFFICER_ID` | `NUMBER(10)` | NO | **FK** | Referencia a `POLICE_OFFICERS` | Efectivo policial designado. |
| `ROLE_CODE` | `VARCHAR2(30)` | NO | | `CHECK IN ('LEAD_INVESTIGATOR', 'SUPPORT_OFFICER')` | Rol asumido en la carpeta de investigación. |
| `ASSIGNED_TIMESTAMP`| `TIMESTAMP`| NO | | `SYSTIMESTAMP` | Fecha y hora en que se oficializó la designación. |
| `IS_ACTIVE` | `CHAR(1)` | NO | | Default 'Y' (`CHECK IN ('Y','N')`) | Bandera que indica si el detective está activo en el caso. |

---

#### 7.4.15 Tabla: `FIELD_OPERATIONS` (Operativos Tácticos e Intervenciones)
* **Dominio:** Asignación Operativa y Despliegue en Campo.
* **Descripción:** Registro de despliegues tácticos, intervenciones en flagrancia y patrullajes sectoriales.

| Columna | Tipo Lógico | Nulo? | Clave | Restricción / Valor por Defecto | Descripción Funcional |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `OPERATION_ID` | `NUMBER(10)` | NO | **PK** | Secuencia | Identificador único del operativo policial. |
| `SECTOR_ID` | `NUMBER(10)` | NO | **FK** | Referencia a `GEO_SECTORS` | Cuadrante geográfico en el que se ejecuta la acción. |
| `OPERATION_CODE`| `VARCHAR2(30)` | NO | **UK** | `UNIQUE` (Ej. 'OP-2026-CALLAO-09') | Código de orden de operaciones de la DIVPOL. |
| `OPERATION_NAME`| `VARCHAR2(120)` | NO | | | Denominación táctica del operativo. |
| `OPERATION_TYPE`| `VARCHAR2(50)` | NO | | 'RAID', 'PATROL_SURGE', 'CONTROL_POINT' | Naturaleza táctica del despliegue en campo. |
| `SCHEDULED_TIMESTAMP`| `TIMESTAMP`| NO | | | Fecha y hora programada para el inicio del despliegue. |
| `EXECUTED_TIMESTAMP` | `TIMESTAMP`| SÍ | | | Fecha y hora de ejecución efectiva de la intervención. |
| `OPERATION_BRIEFING`| `CLOB` | SÍ | | | Plan de operaciones, objetivos y unidades participantes. |
| `OUTCOME_STATUS`| `VARCHAR2(40)` | NO | | 'SUCCESSFUL_ARREST', 'DETERRED', 'NO_CONTACT' | Resultado formal de la intervención táctica. |

---

### 7.5 Matriz de Trazabilidad: Reglas de Negocio vs. Entidades Lógicas

| Código Regla de Negocio | Nombre de la Regla | Entidades Lógicas Asociadas | Mecanismo de Implementación en Oracle |
| :---: | :--- | :--- | :--- |
| **BR-TER-01** | Pertenencia Jurisdiccional Estricta | `DIVPOL_UNITS`, `POLICE_STATIONS`, `GEO_SECTORS` | Foreign Keys `NOT NULL` con cláusula referencial estricta. |
| **BR-TER-02** | Geometría Poligonal Cerrada | `GEO_SECTORS` | `SDO_GEOMETRY` registrado en `USER_SDO_GEOM_METADATA` con SRID 4326. |
| **BR-TER-03** | Asignación Automática Point-in-Polygon | `INCIDENT_REPORTS`, `GEO_SECTORS` | Consulta espacial con operador `SDO_CONTAINS` / `SDO_INSIDE` en `PKG_INCIDENT_MGMT`. |
| **BR-OFF-01** | Unicidad de CIP y Supervisión | `POLICE_OFFICERS` | Restricción `UNIQUE(CIP)` y Clave Foránea reflexiva (`SUPERVISOR_OFFICER_ID`). |
| **BR-INC-01** | Validación Temporal de Registro | `INCIDENT_REPORTS` | Restricción a nivel de fila: `CHECK (INCIDENT_TIMESTAMP <= REGISTRATION_TIMESTAMP)`. |
| **BR-INC-02** | Protección de Identidad y Anonimato | `INCIDENT_REPORTS` | Encriptación de datos con `DBMS_CRYPTO`, políticas de auditoría `DBMS_FGA` y Data Redaction. |
| **BR-INC-03** | Catálogo Cerrado de Modalidades | `EXTORTION_MODALITIES`, `INCIDENT_REPORTS` | Integridad referencial mediante Foreign Key hacia `EXTORTION_MODALITIES`. |
| **BR-EVI-01** | Integridad Criptográfica de Evidencias | `DIGITAL_EVIDENCE` | Restricción `UNIQUE` y `CHECK REGEXP` de 64 dígitos hexadecimales sobre `FILE_SHA256_HASH`. |
| **BR-LFC-01** | Secuencia Estricta de Estados | `INCIDENT_REPORTS`, `INVESTIGATION_STATUSES` | Paquete PL/SQL `PKG_LIFECYCLE_GUARD` con validación de matriz de adyacencia de estados. |
| **BR-LFC-02** | Inmutabilidad del Historial de Estados | `INCIDENT_STATUS_HISTORY` | Trigger `TRG_STATUS_HIST_NO_MOD` que bloquea `UPDATE` y `DELETE`. |
| **BR-WKL-01** | Límite Máximo de Casos Activos ($N$) | `CASE_OFFICER_ASSIGNMENTS`, `INCIDENT_REPORTS` | Trigger compuesto o validación previa en paquete PL/SQL `PKG_WORKLOAD_CONTROLLER`. |
| **BR-WKL-02** | Asignación Única de Detective Líder | `CASE_OFFICER_ASSIGNMENTS` | Índice único filtrado o trigger que restringe más de un `LEAD_INVESTIGATOR` activo por caso. |
| **BR-CUR-01** | Multi-Moneda y Monto Positivo | `CURRENCIES`, `INCIDENT_REPORTS` | Foreign Key hacia `CURRENCIES` y restricción `CHECK (DEMANDED_AMOUNT > 0)`. |
| **BR-CUR-02** | Preservación de Tasa Histórica | `EXCHANGE_RATES`, `INCIDENT_REPORTS` | Función determinística en paquete PL/SQL que consulta la tasa a la fecha del reporte. |

---

## 8. CONCLUSIÓN Y CONFORMIDAD DE LA ENTREGA PARCIAL 1

El presente documento consolida y satisface formalmente el **100% de los requerimientos especificados para la Entrega Parcial 1** de acuerdo a las directivas del curso de **Administración de Base de Datos (Semestre 2026-2) de la FISI - UNMSM**:
1. **Perfil del Proyecto:** Justificación técnica y social, objetivos SMART, alcance exhaustivo y análisis de viabilidad multidimensional.
2. **Gestión del Proyecto:** WBS a 4 niveles, matriz RACI, cronograma Gantt de 16 semanas, gestión de riesgos y estructura del tablero de trabajo colaborativo.
3. **La Empresa Cliente:** Caracterización de la Policía Nacional del Perú, estructura jerárquica orgánica y dimensionamiento transaccional de 5 años.
4. **Modelo de Procesos de Negocio:** 4 flujos operativos diagramados bajo estándar BPMN 2.0 y descritos en matrices de actividades por carril.
5. **Reglas de Negocio:** 14 reglas formales de dominio con impacto de implementación en Oracle Database.
6. **Modelo Conceptual de Datos:** Diagrama de alto nivel con entidades, relaciones y glosario semántico.
7. **Modelo Lógico de Datos:** Normalización formal (3NF/BCNF), diagrama relacional detallado con 15 entidades, diccionario de datos exhaustivo en estricto idioma inglés y matriz de trazabilidad.

Con este informe cerrado y documentado, el equipo queda plenamente habilitado para proceder a la **Fase 2 (Entrega Parcial 2)**, consistente en el despliegue del entorno Docker Compose, la codificación de los scripts DDL físicos de Oracle con indexación espacial (`SDO_GEOMETRY`), la programación de los paquetes PL/SQL y la generación del dataset de pruebas sintéticas masivas.
