SET DEFINE OFF;
SET SERVEROUTPUT ON;

PROMPT =========================================================================;
PROMPT POBLANDO DOMINIO 1: ESTRUCTURA TERRITORIAL (DOM_TERRITORY)
PROMPT =========================================================================;

-- 1.1. Divisiones Policiales Regionales (DIVPOL)
MERGE INTO divpol_units d
USING (
    SELECT 'DIVPOL-CENTRO-1' as ucode, 'DIVPOL CENTRO 1' as uname, 'REGION POLICIAL LIMA' as rname FROM dual UNION ALL
    SELECT 'DIVPOL-SUR-1', 'DIVPOL SUR 1', 'REGION POLICIAL LIMA' FROM dual UNION ALL
    SELECT 'DIVPOL-CALLAO', 'DIVPOL CALLAO', 'REGION POLICIAL CALLAO' FROM dual UNION ALL
    SELECT 'DIVPOL-NORTE-2', 'DIVPOL NORTE 2 (SMP / LOS OLIVOS)', 'REGION POLICIAL LIMA' FROM dual
) src
ON (d.unit_code = src.ucode)
WHEN MATCHED THEN
    UPDATE SET d.unit_name = src.uname, d.region_name = src.rname, d.status_flag = 'A'
WHEN NOT MATCHED THEN
    INSERT (unit_code, unit_name, region_name, status_flag)
    VALUES (src.ucode, src.uname, src.rname, 'A');

-- 1.2. Comisarías Sectoriales
MERGE INTO police_stations s
USING (
    SELECT 'STA-ALFONSO-01' as scode, 'DIVPOL-CENTRO-1' as ucode, 'Comisaria Alfonso Ugarte' as sname, 'Lima Cercado' as dname, '01-4241234' as phone FROM dual UNION ALL
    SELECT 'STA-COTACERO-02', 'DIVPOL-CENTRO-1', 'Comisaria Cotabambas', 'Lima Cercado', '01-4279876' FROM dual UNION ALL
    SELECT 'STA-MIRAF-01', 'DIVPOL-SUR-1', 'Comisaria Miraflores', 'Miraflores', '01-4458899' FROM dual UNION ALL
    SELECT 'STA-BARRAN-01', 'DIVPOL-SUR-1', 'Comisaria Barranco', 'Barranco', '01-7782345' FROM dual UNION ALL
    SELECT 'STA-CALLAO-01', 'DIVPOL-CALLAO', 'Comisaria Alipio Ponce', 'Callao', '01-4296655' FROM dual UNION ALL
    SELECT 'STA-SMP-01', 'DIVPOL-NORTE-2', 'Comisaria San Martin de Porres', 'San Martin de Porres', '01-5341299' FROM dual
) src
ON (s.station_code = src.scode)
WHEN MATCHED THEN
    UPDATE SET s.station_name = src.sname, s.district_name = src.dname, s.phone_number = src.phone, s.status_flag = 'A'
WHEN NOT MATCHED THEN
    INSERT (unit_id, station_code, station_name, district_name, phone_number, status_flag)
    VALUES ((SELECT unit_id FROM divpol_units WHERE unit_code = src.ucode), src.scode, src.sname, src.dname, src.phone, 'A');

-- 1.3. Sectores y Cuadrantes Poligonales (WGS84 SRID 4326)
MERGE INTO geo_sectors g
USING (
    SELECT 'STA-ALFONSO-01' as scode, 'SEC-ALFONSO-01' as seccode, 'Sector Cuadrante Av. Alfonso Ugarte / Brena' as sname,
           MDSYS.SDO_GEOMETRY(2003, 4326, NULL, MDSYS.SDO_ELEM_INFO_ARRAY(1, 1003, 1),
                              MDSYS.SDO_ORDINATE_ARRAY(-77.0450, -12.0550, -77.0380, -12.0550, -77.0380, -12.0450, -77.0450, -12.0450, -77.0450, -12.0550)) as geom,
           1250000.00 as area FROM dual UNION ALL
    SELECT 'STA-MIRAF-01', 'SEC-MIRAFLORES-01', 'Sector Cuadrante Parque Kennedy / Malecon',
           MDSYS.SDO_GEOMETRY(2003, 4326, NULL, MDSYS.SDO_ELEM_INFO_ARRAY(1, 1003, 1),
                              MDSYS.SDO_ORDINATE_ARRAY(-77.0350, -12.1250, -77.0250, -12.1250, -77.0250, -12.1150, -77.0350, -12.1150, -77.0350, -12.1250)),
           1400000.00 FROM dual UNION ALL
    SELECT 'STA-CALLAO-01', 'SEC-CALLAO-01', 'Sector Puerto Callao / Saenz Pena',
           MDSYS.SDO_GEOMETRY(2003, 4326, NULL, MDSYS.SDO_ELEM_INFO_ARRAY(1, 1003, 1),
                              MDSYS.SDO_ORDINATE_ARRAY(-77.1500, -12.0650, -77.1350, -12.0650, -77.1350, -12.0500, -77.1500, -12.0500, -77.1500, -12.0650)),
           1850000.00 FROM dual UNION ALL
    SELECT 'STA-SMP-01', 'SEC-SMP-01', 'Sector Habich / Zarumilla / SMP',
           MDSYS.SDO_GEOMETRY(2003, 4326, NULL, MDSYS.SDO_ELEM_INFO_ARRAY(1, 1003, 1),
                              MDSYS.SDO_ORDINATE_ARRAY(-77.0650, -12.0300, -77.0500, -12.0300, -77.0500, -12.0150, -77.0650, -12.0150, -77.0650, -12.0300)),
           2100000.00 FROM dual
) src
ON (g.sector_code = src.seccode)
WHEN MATCHED THEN
    UPDATE SET g.sector_name = src.sname, g.area_sq_meters = src.area, g.geom = src.geom, g.status_flag = 'A'
WHEN NOT MATCHED THEN
    INSERT (station_id, sector_code, sector_name, geom, area_sq_meters, status_flag)
    VALUES ((SELECT station_id FROM police_stations WHERE station_code = src.scode), src.seccode, src.sname, src.geom, src.area, 'A');

-- 1.4. Comités de Juntas Vecinales (Community Watch)
MERGE INTO community_watch w
USING (
    SELECT 'SEC-ALFONSO-01' as scode, 'Junta Vecinal Breña Segura' as wname, 'Carlos Mendoza Rios' as cname, '998112233' as phone, 'Canal VHF Ch-14 / Red WhatsApp Vecinal' as sdetails FROM dual UNION ALL
    SELECT 'SEC-MIRAFLORES-01', 'Junta Vecinal Miraflores Alerta', 'Beatriz Silva Ortiz', '991223344', 'Canal Telegram Encriptado Comisaria' FROM dual UNION ALL
    SELECT 'SEC-CALLAO-01', 'Vecinos Vigilantes del Puerto', 'Raul Chumpitaz Lara', '984556677', 'Radio Alerta Central Callao' FROM dual UNION ALL
    SELECT 'SEC-SMP-01', 'Comite de Autoproteccion Habich', 'Manuel Huaman Quispe', '971334455', 'Red WhatsApp Seguridad y Serenazgo' FROM dual
) src
ON (w.watch_name = src.wname)
WHEN MATCHED THEN
    UPDATE SET w.coordinator_full_name = src.cname, w.coordinator_phone = src.phone, w.secure_channel_details = src.sdetails, w.status_flag = 'A'
WHEN NOT MATCHED THEN
    INSERT (sector_id, watch_name, coordinator_full_name, coordinator_phone, secure_channel_details, status_flag)
    VALUES ((SELECT sector_id FROM geo_sectors WHERE sector_code = src.scode), src.wname, src.cname, src.phone, src.sdetails, 'A');

COMMIT;


PROMPT =========================================================================;
PROMPT POBLANDO DOMINIO 2: PERSONAL POLICIAL Y JERARQUÍAS (DOM_PERSONNEL)
PROMPT =========================================================================;

-- 2.1. Catálogo de Rangos Institucionales
MERGE INTO officer_ranks r
USING (
    SELECT 'CRNL' as rcode, 'Coronel PNP' as rname, 10 as hlvl FROM dual UNION ALL
    SELECT 'CMDT', 'Comandante PNP', 9 FROM dual UNION ALL
    SELECT 'MAY',  'Mayor PNP', 8 FROM dual UNION ALL
    SELECT 'CAP',  'Capitan PNP', 7 FROM dual UNION ALL
    SELECT 'TTE',  'Teniente PNP', 6 FROM dual UNION ALL
    SELECT 'ALF',  'Alferez PNP', 5 FROM dual UNION ALL
    SELECT 'SS_PNP', 'Suboficial Superior PNP', 4 FROM dual UNION ALL
    SELECT 'SB_PNP', 'Suboficial Brigadier PNP', 3 FROM dual UNION ALL
    SELECT 'ST1_PNP', 'Suboficial Tecnico de 1ra PNP', 2 FROM dual UNION ALL
    SELECT 'SO3_PNP', 'Suboficial de 3ra PNP', 1 FROM dual
) src
ON (r.rank_code = src.rcode)
WHEN MATCHED THEN
    UPDATE SET r.rank_name = src.rname, r.hierarchy_level = src.hlvl
WHEN NOT MATCHED THEN
    INSERT (rank_code, rank_name, hierarchy_level)
    VALUES (src.rcode, src.rname, src.hlvl);

-- 2.2. Efectivos Policiales y Detectives DEPINCRI
MERGE INTO police_officers p
USING (
    -- Comisario Alfonso Ugarte
    SELECT 'STA-ALFONSO-01' as scode, 'CMDT' as rcode, NULL as scip, '31049281' as cip, '10492817' as dni, 'Mario' as fname, 'Vargas Torres' as lname, 'PNP-3104' as bnum, 'INVESTIGATION' as spec, 'mvargas@policia.gob.pe' as mail FROM dual UNION ALL
    -- Detective Líder 1 (Alfonso Ugarte)
    SELECT 'STA-ALFONSO-01', 'CAP', '31049281', '31882910', '48291029', 'Juan', 'Perez Salazar', 'PNP-3188', 'INVESTIGATION', 'jperez@policia.gob.pe' FROM dual UNION ALL
    -- Detective Líder 2 (Alfonso Ugarte)
    SELECT 'STA-ALFONSO-01', 'TTE', '31049281', '32001928', '70192837', 'Ricardo', 'Gomez Palacios', 'PNP-3200', 'INVESTIGATION', 'rgomez@policia.gob.pe' FROM dual UNION ALL
    -- Oficial de Patrullaje
    SELECT 'STA-ALFONSO-01', 'SO3_PNP', '31049281', '33102938', '74102938', 'Ana', 'Ramos Huaman', 'PNP-3310', 'PATROL', 'aramos@policia.gob.pe' FROM dual UNION ALL
    -- Detective DEPINCRI Miraflores
    SELECT 'STA-MIRAF-01', 'CAP', NULL, '31998811', '41223344', 'Jorge', 'Flores Quispe', 'PNP-3199', 'INVESTIGATION', 'jflores@policia.gob.pe' FROM dual UNION ALL
    -- Detective DEPINCRI Callao
    SELECT 'STA-CALLAO-01', 'MAY', NULL, '31556677', '09887766', 'Rosa', 'Guerrero Medina', 'PNP-3155', 'INVESTIGATION', 'rguerrero@policia.gob.pe' FROM dual UNION ALL
    -- Detective DEPINCRI SMP
    SELECT 'STA-SMP-01', 'CAP', NULL, '31774422', '45332211', 'Luis', 'Sarmiento Alva', 'PNP-3177', 'INVESTIGATION', 'lsarmiento@policia.gob.pe' FROM dual
) src
ON (p.cip = src.cip)
WHEN MATCHED THEN
    UPDATE SET p.first_name = src.fname, p.last_name = src.lname, p.badge_number = src.bnum, p.specialty = src.spec, p.email = src.mail, p.is_active = 'Y'
WHEN NOT MATCHED THEN
    INSERT (station_id, rank_id, supervisor_officer_id, cip, national_id_dni, first_name, last_name, badge_number, specialty, email, is_active)
    VALUES (
        (SELECT station_id FROM police_stations WHERE station_code = src.scode),
        (SELECT rank_id FROM officer_ranks WHERE rank_code = src.rcode),
        (SELECT officer_id FROM police_officers WHERE cip = src.scip),
        src.cip, src.dni, src.fname, src.lname, src.bnum, src.spec, src.mail, 'Y'
    );

COMMIT;


PROMPT =========================================================================;
PROMPT POBLANDO DOMINIO 3: ECONOMÍA Y MULTI-DIVISA (DOM_FINANCE)
PROMPT =========================================================================;

-- 3.1. Monedas Oficiales
MERGE INTO currencies c
USING (
    SELECT 'PEN' as code, 'Soles' as cname, 'S/.' as sym FROM dual UNION ALL
    SELECT 'USD', 'Dólares Americanos', '$' FROM dual UNION ALL
    SELECT 'EUR', 'Euros', '€' FROM dual
) src
ON (c.currency_code = src.code)
WHEN MATCHED THEN
    UPDATE SET c.currency_name = src.cname, c.symbol = src.sym
WHEN NOT MATCHED THEN
    INSERT (currency_code, currency_name, symbol)
    VALUES (src.code, src.cname, src.sym);

-- 3.2. Tasas de Cambio Oficiales (Con restricción UNIQUE(currency_code, effective_date))
MERGE INTO exchange_rates r
USING (
    SELECT 'USD' as code, TRUNC(SYSDATE) as edate, 3.7500 as crate FROM dual UNION ALL
    SELECT 'EUR', TRUNC(SYSDATE), 4.1000 FROM dual UNION ALL
    SELECT 'PEN', TRUNC(SYSDATE), 1.0000 FROM dual
) src
ON (r.currency_code = src.code AND r.effective_date = src.edate)
WHEN MATCHED THEN
    UPDATE SET r.exchange_rate_to_pen = src.crate
WHEN NOT MATCHED THEN
    INSERT (currency_code, effective_date, exchange_rate_to_pen)
    VALUES (src.code, src.edate, src.crate);

COMMIT;


PROMPT =========================================================================;
PROMPT POBLANDO DOMINIO 4: CICLO DE VIDA Y OPERATIVOS (DOM_LIFECYCLE & DOM_OPERATIONS)
PROMPT =========================================================================;

-- 4.1. Catálogo de los 6 Estados de Investigación
MERGE INTO investigation_statuses s
USING (
    SELECT 'REGISTERED' as scode, 'Denuncia Registrada' as sname, 1 as sorder FROM dual UNION ALL
    SELECT 'PRECINCT_VALIDATED', 'Validado en Comisaría / Triaje', 2 FROM dual UNION ALL
    SELECT 'UNDER_INVESTIGATION', 'En Investigación Fiscal-Policial', 3 FROM dual UNION ALL
    SELECT 'INTERVENTION_SCHEDULED', 'Operativo / Intervención Programada', 4 FROM dual UNION ALL
    SELECT 'REFERRED_TO_PROSECUTOR', 'Elevado al Ministerio Público', 5 FROM dual UNION ALL
    SELECT 'ARCHIVED_RESOLVED', 'Caso Resuelto / Archivado', 6 FROM dual
) src
ON (s.status_code = src.scode)
WHEN MATCHED THEN
    UPDATE SET s.status_name = src.sname, s.sequence_order = src.sorder
WHEN NOT MATCHED THEN
    INSERT (status_code, status_name, sequence_order)
    VALUES (src.scode, src.sname, src.sorder);

-- 4.2. Operativos Tácticos e Intervenciones de Campo
MERGE INTO field_operations o
USING (
    SELECT 'SEC-ALFONSO-01' as scode, 'OP-2026-BRENA-01' as ocode, 'Operativo Mercurio Seguro - Brena' as oname,
           'RAID' as otype, SYSTIMESTAMP - INTERVAL '1' DAY as stime, SYSTIMESTAMP - INTERVAL '20' HOUR as etime,
           'Incursion coordinada en flagrancia contra cobro de cupos a comerciantes.' as obrief,
           'SUCCESSFUL_ARREST' as ostatus FROM dual UNION ALL
    SELECT 'SEC-SMP-01', 'OP-2026-SMP-02', 'Operativo Impacto Cono Norte',
           'PATROL_SURGE', SYSTIMESTAMP - INTERVAL '2' DAY, SYSTIMESTAMP - INTERVAL '40' HOUR,
           'Patrullaje reforzado con DINOES en paraderos informales de transporte.',
           'DETERRED' FROM dual
) src
ON (o.operation_code = src.ocode)
WHEN MATCHED THEN
    UPDATE SET o.operation_name = src.oname, o.operation_type = src.otype, o.outcome_status = src.ostatus
WHEN NOT MATCHED THEN
    INSERT (sector_id, operation_code, operation_name, operation_type, scheduled_timestamp, executed_timestamp, operation_briefing, outcome_status)
    VALUES (
        (SELECT sector_id FROM geo_sectors WHERE sector_code = src.scode),
        src.ocode, src.oname, src.otype, src.stime, src.etime, src.obrief, src.ostatus
    );

COMMIT;


PROMPT =========================================================================;
PROMPT POBLANDO DOMINIO 5: DENUNCIAS E INCIDENCIAS (DOM_INCIDENTS)
PROMPT =========================================================================;

-- 5.1. Catálogo de Tipificación Penal de Extorsión
MERGE INTO extortion_modalities m
USING (
    SELECT 'GOTA_A_GOTA_LOAN' as mcode, 'Cobro Coactivo / Préstamo Gota a Gota' as mname, 'CRITICAL' as slevel FROM dual UNION ALL
    SELECT 'BUSINESS_PROTECTION_RACKET', 'Cobro de Cupos a Negocios / Obras', 'CRITICAL' FROM dual UNION ALL
    SELECT 'PHONE_EXTORTION', 'Llamadas y Mensajes Extorsivos Digitales', 'HIGH' FROM dual UNION ALL
    SELECT 'TRANSIT_HUB_FEE', 'Cupo de Salida a Líneas de Transporte Urbano', 'HIGH' FROM dual UNION ALL
    SELECT 'EXPLOSIVE_ATTACK', 'Detonación de Artefacto Explosivo', 'CRITICAL' FROM dual UNION ALL
    SELECT 'PHYSICAL_HARASSMENT', 'Intimidación Presencial / Marcaje Directo', 'MEDIUM' FROM dual
) src
ON (m.modality_code = src.mcode)
WHEN MATCHED THEN
    UPDATE SET m.modality_name = src.mname, m.severity_level = src.slevel
WHEN NOT MATCHED THEN
    INSERT (modality_code, modality_name, severity_level)
    VALUES (src.mcode, src.mname, src.slevel);

-- 5.2. Establecimientos o Negocios Blancos de Extorsión
MERGE INTO affected_establishments e
USING (
    SELECT 'BODEGA' as etype, 'Minimarket Don Pepe' as tname, '10429102911' as ruc, 'Jose Ramirez' as cperson, 'Av. Alfonso Ugarte 1240, Brena' as saddr FROM dual UNION ALL
    SELECT 'RESTAURANT', 'Cevichería El Muelle Sur', '20601928371', 'Rosa Alva', 'Calle San Martín 340, Miraflores' FROM dual UNION ALL
    SELECT 'CONSTRUCTION_SITE', 'Edificio Residencial Las Torres (Obra)', '20554433221', 'Ing. Marcos Paz', 'Av. Saenz Peña 890, Callao' FROM dual UNION ALL
    SELECT 'TRANSIT_BUS', 'Consorcio de Transporte Rapido San German', '20493827162', 'Guillermo Leon', 'Av. Habich 620, SMP' FROM dual
) src
ON (e.trade_name = src.tname)
WHEN MATCHED THEN
    UPDATE SET e.establishment_type = src.etype, e.fiscal_ruc = src.ruc, e.contact_person = src.cperson, e.street_address = src.saddr
WHEN NOT MATCHED THEN
    INSERT (establishment_type, trade_name, fiscal_ruc, contact_person, street_address)
    VALUES (src.etype, src.tname, src.ruc, src.cperson, src.saddr);

COMMIT;


PROMPT =========================================================================;
PROMPT POBLANDO DOMINIO 6: BÓVEDA DE EVIDENCIA DIGITAL (DOM_EVIDENCE)
PROMPT =========================================================================;

-- 6.1. Tipos de Evidencia Forense
MERGE INTO evidence_types t
USING (
    SELECT 'AUDIO_RECORDING' as tcode, 'Grabación de Llamada Extorsiva' as tname FROM dual UNION ALL
    SELECT 'CHAT_SCREENSHOT', 'Captura de Pantalla WhatsApp / Telegram' FROM dual UNION ALL
    SELECT 'CCTV_FOOTAGE', 'Video de Seguridad Vigilancia (CCTV)' FROM dual UNION ALL
    SELECT 'VOUCHER_IMAGE', 'Comprobante de Pago Yape / Plin / Transferencia' FROM dual UNION ALL
    SELECT 'BALLISTIC_REPORT', 'Acta Pericial de Balística / Detonación' FROM dual
) src
ON (t.type_code = src.tcode)
WHEN MATCHED THEN
    UPDATE SET t.type_name = src.tname
WHEN NOT MATCHED THEN
    INSERT (type_code, type_name)
    VALUES (src.tcode, src.tname);

COMMIT;


PROMPT =========================================================================;
PROMPT RESUMEN DE REGISTROS CARGADOS
PROMPT =========================================================================;
SELECT 'divpol_units' as tabla, count(*) as total FROM divpol_units UNION ALL
SELECT 'police_stations', count(*) FROM police_stations UNION ALL
SELECT 'geo_sectors', count(*) FROM geo_sectors UNION ALL
SELECT 'community_watch', count(*) FROM community_watch UNION ALL
SELECT 'officer_ranks', count(*) FROM officer_ranks UNION ALL
SELECT 'police_officers', count(*) FROM police_officers UNION ALL
SELECT 'currencies', count(*) FROM currencies UNION ALL
SELECT 'exchange_rates', count(*) FROM exchange_rates UNION ALL
SELECT 'investigation_statuses', count(*) FROM investigation_statuses UNION ALL
SELECT 'field_operations', count(*) FROM field_operations UNION ALL
SELECT 'extortion_modalities', count(*) FROM extortion_modalities UNION ALL
SELECT 'affected_establishments', count(*) FROM affected_establishments UNION ALL
SELECT 'evidence_types', count(*) FROM evidence_types;

PROMPT =========================================================================;
PROMPT CARGA DE DATOS MAESTROS COMPLETADA EXITOSAMENTE
PROMPT =========================================================================;
