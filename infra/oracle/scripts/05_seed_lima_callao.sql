-- =============================================================================
-- SENTINEL-POL | 05: Lima & Callao Master Seed Data, Credentials & Incidents
-- Executed as SENTINEL_ADMIN on FREEPDB1
-- =============================================================================

SET DEFINE OFF;

-- 1.1. Regional Police Divisions (DIVPOL)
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

-- 1.2. Police Stations (with real HQ coordinates in Lima & Callao)
MERGE INTO police_stations s
USING (
    SELECT 'STA-ALFONSO-01' as scode, 'DIVPOL-CENTRO-1' as ucode, 'Comisaría PNP Alfonso Ugarte' as sname, 'Lima Cercado' as dname, '(01) 424-1234' as phone, -77.0415 as lon, -12.0502 as lat FROM dual UNION ALL
    SELECT 'STA-COTACERO-02', 'DIVPOL-CENTRO-1', 'Comisaría PNP Cotabambas', 'Lima Cercado', '(01) 427-9876', -77.0320, -12.0535 FROM dual UNION ALL
    SELECT 'STA-MIRAF-01', 'DIVPOL-SUR-1', 'Comisaría PNP Miraflores', 'Miraflores', '(01) 445-8899', -77.0298, -12.1195 FROM dual UNION ALL
    SELECT 'STA-BARRAN-01', 'DIVPOL-SUR-1', 'Comisaría PNP Barranco', 'Barranco', '(01) 778-2345', -77.0215, -12.1480 FROM dual UNION ALL
    SELECT 'STA-CALLAO-01', 'DIVPOL-CALLAO', 'Comisaría PNP Alipio Ponce (Callao)', 'Callao', '(01) 429-6655', -77.1425, -12.0575 FROM dual UNION ALL
    SELECT 'STA-SMP-01', 'DIVPOL-NORTE-2', 'Comisaría PNP San Martín de Porres', 'San Martín de Porres', '(01) 534-1299', -77.0575, -12.0225 FROM dual
) src
ON (s.station_code = src.scode)
WHEN MATCHED THEN
    UPDATE SET s.station_name = src.sname, s.district_name = src.dname, s.phone_number = src.phone,
               s.hq_location_geom = MDSYS.SDO_GEOMETRY(2001, 4326, MDSYS.SDO_POINT_TYPE(src.lon, src.lat, NULL), NULL, NULL),
               s.status_flag = 'A'
WHEN NOT MATCHED THEN
    INSERT (unit_id, station_code, station_name, district_name, phone_number, hq_location_geom, status_flag)
    VALUES (
        (SELECT unit_id FROM divpol_units WHERE unit_code = src.ucode),
        src.scode, src.sname, src.dname, src.phone,
        MDSYS.SDO_GEOMETRY(2001, 4326, MDSYS.SDO_POINT_TYPE(src.lon, src.lat, NULL), NULL, NULL),
        'A'
    );

-- 1.3. Jurisdictional Sectors (Closed Polygons WGS84 SRID 4326)
MERGE INTO geo_sectors g
USING (
    SELECT 'STA-ALFONSO-01' as scode, 'SEC-ALFONSO-01' as seccode, 'Sector 01 - Av. Alfonso Ugarte / Breña' as sname,
           MDSYS.SDO_GEOMETRY(2003, 4326, NULL, MDSYS.SDO_ELEM_INFO_ARRAY(1, 1003, 1),
                              MDSYS.SDO_ORDINATE_ARRAY(-77.0520, -12.0600, -77.0370, -12.0600, -77.0370, -12.0430, -77.0520, -12.0430, -77.0520, -12.0600)) as geom,
           2850000.00 as area FROM dual UNION ALL
    SELECT 'STA-COTACERO-02', 'SEC-COTABAMBAS-01', 'Sector 02 - Centro Histórico / Mesa Redonda',
           MDSYS.SDO_GEOMETRY(2003, 4326, NULL, MDSYS.SDO_ELEM_INFO_ARRAY(1, 1003, 1),
                              MDSYS.SDO_ORDINATE_ARRAY(-77.0370, -12.0620, -77.0220, -12.0620, -77.0220, -12.0450, -77.0370, -12.0450, -77.0370, -12.0620)),
           2750000.00 FROM dual UNION ALL
    SELECT 'STA-MIRAF-01', 'SEC-MIRAFLORES-01', 'Sector 03 - Parque Kennedy / Malecón Miraflores',
           MDSYS.SDO_GEOMETRY(2003, 4326, NULL, MDSYS.SDO_ELEM_INFO_ARRAY(1, 1003, 1),
                              MDSYS.SDO_ORDINATE_ARRAY(-77.0400, -12.1320, -77.0180, -12.1320, -77.0180, -12.1100, -77.0400, -12.1100, -77.0400, -12.1320)),
           3200000.00 FROM dual UNION ALL
    SELECT 'STA-BARRAN-01', 'SEC-BARRANCO-01', 'Sector 04 - Barranco Cultural / Bajada Baños',
           MDSYS.SDO_GEOMETRY(2003, 4326, NULL, MDSYS.SDO_ELEM_INFO_ARRAY(1, 1003, 1),
                              MDSYS.SDO_ORDINATE_ARRAY(-77.0300, -12.1600, -77.0120, -12.1600, -77.0120, -12.1380, -77.0300, -12.1380, -77.0300, -12.1600)),
           2400000.00 FROM dual UNION ALL
    SELECT 'STA-CALLAO-01', 'SEC-CALLAO-01', 'Sector 05 - Callao Puerto / Sáenz Peña',
           MDSYS.SDO_GEOMETRY(2003, 4326, NULL, MDSYS.SDO_ELEM_INFO_ARRAY(1, 1003, 1),
                              MDSYS.SDO_ORDINATE_ARRAY(-77.1580, -12.0700, -77.1250, -12.0700, -77.1250, -12.0450, -77.1580, -12.0450, -77.1580, -12.0700)),
           4500000.00 FROM dual UNION ALL
    SELECT 'STA-SMP-01', 'SEC-SMP-01', 'Sector 06 - Av. Habich / Zarumilla / SMP',
           MDSYS.SDO_GEOMETRY(2003, 4326, NULL, MDSYS.SDO_ELEM_INFO_ARRAY(1, 1003, 1),
                              MDSYS.SDO_ORDINATE_ARRAY(-77.0720, -12.0350, -77.0450, -12.0350, -77.0450, -12.0100, -77.0720, -12.0100, -77.0720, -12.0350)),
           3900000.00 FROM dual
) src
ON (g.sector_code = src.seccode)
WHEN MATCHED THEN
    UPDATE SET g.sector_name = src.sname, g.area_sq_meters = src.area, g.geom = src.geom, g.status_flag = 'A'
WHEN NOT MATCHED THEN
    INSERT (station_id, sector_code, sector_name, geom, area_sq_meters, status_flag)
    VALUES ((SELECT station_id FROM police_stations WHERE station_code = src.scode), src.seccode, src.sname, src.geom, src.area, 'A');

-- 1.4. Community Watch Committees
MERGE INTO community_watch w
USING (
    SELECT 'SEC-ALFONSO-01' as scode, 'Junta Vecinal Breña Segura' as wname, 'Carlos Mendoza Ríos' as cname, '998112233' as phone, 'Canal VHF Ch-14 / Red Vecinal' as sdetails FROM dual UNION ALL
    SELECT 'SEC-COTABAMBAS-01', 'Comité Comercial Mesa Redonda', 'Elena Quispe Huamán', '997445566', 'Alerta Comerciantes Centro' FROM dual UNION ALL
    SELECT 'SEC-MIRAFLORES-01', 'Junta Vecinal Miraflores Alerta', 'Beatriz Silva Ortiz', '991223344', 'Canal Encriptado Comisaría' FROM dual UNION ALL
    SELECT 'SEC-BARRANCO-01', 'Vecinos Vigilantes Barranco', 'Diego Salazar Vega', '988776611', 'Red Vecinal Barranco Sur' FROM dual UNION ALL
    SELECT 'SEC-CALLAO-01', 'Vecinos Vigilantes del Puerto', 'Raúl Chumpitaz Lara', '984556677', 'Radio Alerta Central Callao' FROM dual UNION ALL
    SELECT 'SEC-SMP-01', 'Comité Autoprotección Habich', 'Manuel Huamán Quispe', '971334455', 'Red Seguridad y Serenazgo SMP' FROM dual
) src
ON (w.watch_name = src.wname)
WHEN MATCHED THEN
    UPDATE SET w.coordinator_full_name = src.cname, w.coordinator_phone = src.phone, w.secure_channel_details = src.sdetails, w.status_flag = 'A'
WHEN NOT MATCHED THEN
    INSERT (sector_id, watch_name, coordinator_full_name, coordinator_phone, secure_channel_details, status_flag)
    VALUES ((SELECT sector_id FROM geo_sectors WHERE sector_code = src.scode), src.wname, src.cname, src.phone, src.sdetails, 'A');

-- 2.1. Officer Ranks
MERGE INTO officer_ranks r
USING (
    SELECT 'CRNL' as rcode, 'Coronel PNP' as rname, 10 as hlvl FROM dual UNION ALL
    SELECT 'CMDT', 'Comandante PNP', 9 FROM dual UNION ALL
    SELECT 'MAY',  'Mayor PNP', 8 FROM dual UNION ALL
    SELECT 'CAP',  'Capitán PNP', 7 FROM dual UNION ALL
    SELECT 'TTE',  'Teniente PNP', 6 FROM dual UNION ALL
    SELECT 'ALF',  'Alférez PNP', 5 FROM dual UNION ALL
    SELECT 'SS_PNP', 'Suboficial Superior PNP', 4 FROM dual UNION ALL
    SELECT 'SB_PNP', 'Suboficial Brigadier PNP', 3 FROM dual UNION ALL
    SELECT 'ST1_PNP', 'Suboficial Técnico de 1ra PNP', 2 FROM dual UNION ALL
    SELECT 'SO3_PNP', 'Suboficial de 3ra PNP', 1 FROM dual
) src
ON (r.rank_code = src.rcode)
WHEN MATCHED THEN
    UPDATE SET r.rank_name = src.rname, r.hierarchy_level = src.hlvl
WHEN NOT MATCHED THEN
    INSERT (rank_code, rank_name, hierarchy_level)
    VALUES (src.rcode, src.rname, src.hlvl);

-- 2.2. Police Officers & Detectives across all 6 precincts
MERGE INTO police_officers p
USING (
    SELECT 'STA-ALFONSO-01' as scode, 'CRNL' as rcode, NULL as scip, '30001001' as cip, '07112233' as dni, 'Fernando' as fname, 'Castillo Paredes' as lname, 'PNP-3000' as bnum, 'INTELLIGENCE' as spec, 'fcastillo@policia.gob.pe' as mail FROM dual UNION ALL
    SELECT 'STA-ALFONSO-01', 'CMDT', '30001001', '31049281', '10492817', 'Mario', 'Vargas Torres', 'PNP-3104', 'INVESTIGATION', 'mvargas@policia.gob.pe' FROM dual UNION ALL
    SELECT 'STA-ALFONSO-01', 'CAP', '31049281', '31882910', '48291029', 'Juan', 'Pérez Salazar', 'PNP-3188', 'INVESTIGATION', 'jperez@policia.gob.pe' FROM dual UNION ALL
    SELECT 'STA-ALFONSO-01', 'TTE', '31049281', '32001928', '70192837', 'Ricardo', 'Gómez Palacios', 'PNP-3200', 'INVESTIGATION', 'rgomez@policia.gob.pe' FROM dual UNION ALL
    SELECT 'STA-ALFONSO-01', 'SO3_PNP', '31049281', '33102938', '74102938', 'Ana', 'Ramos Huamán', 'PNP-3310', 'PATROL', 'aramos@policia.gob.pe' FROM dual UNION ALL
    SELECT 'STA-COTACERO-02', 'CAP', '30001001', '31220011', '42110099', 'Héctor', 'Quispe Morales', 'PNP-3122', 'INVESTIGATION', 'hquispe@policia.gob.pe' FROM dual UNION ALL
    SELECT 'STA-MIRAF-01', 'CMDT', '30001001', '31998811', '41223344', 'Jorge', 'Flores Quispe', 'PNP-3199', 'INVESTIGATION', 'jflores@policia.gob.pe' FROM dual UNION ALL
    SELECT 'STA-MIRAF-01', 'TTE', '31998811', '31998822', '41223355', 'Valeria', 'Cruz Delgado', 'PNP-3201', 'INVESTIGATION', 'vcruz@policia.gob.pe' FROM dual UNION ALL
    SELECT 'STA-BARRAN-01', 'CAP', '30001001', '31445566', '44556677', 'Martín', 'Reyes Acosta', 'PNP-3144', 'INVESTIGATION', 'mreyes@policia.gob.pe' FROM dual UNION ALL
    SELECT 'STA-CALLAO-01', 'MAY', '30001001', '31556677', '09887766', 'Rosa', 'Guerrero Medina', 'PNP-3155', 'INVESTIGATION', 'rguerrero@policia.gob.pe' FROM dual UNION ALL
    SELECT 'STA-CALLAO-01', 'CAP', '31556677', '31556688', '40998877', 'Marco', 'Rivas Calderón', 'PNP-3156', 'INVESTIGATION', 'mrivas@policia.gob.pe' FROM dual UNION ALL
    SELECT 'STA-CALLAO-01', 'TTE', '31556677', '31556699', '46112233', 'Carla', 'Soto Mendoza', 'PNP-3157', 'INVESTIGATION', 'csoto@policia.gob.pe' FROM dual UNION ALL
    SELECT 'STA-SMP-01', 'CAP', '30001001', '31774422', '45332211', 'Luis', 'Sarmiento Alva', 'PNP-3177', 'INVESTIGATION', 'lsarmiento@policia.gob.pe' FROM dual UNION ALL
    SELECT 'STA-SMP-01', 'ALF', '31774422', '31774433', '72334455', 'Elena', 'Torres Vega', 'PNP-3178', 'INVESTIGATION', 'etorres@policia.gob.pe' FROM dual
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

-- 2.3. Precinct Web Portal Auth Accounts (Demo password: Sentinel2026! / Admin2026!)
MERGE INTO officer_auth_accounts a
USING (
    SELECT '30001001' as cip, 'admin.divpol' as uname, '$2b$10$qO5qSYaPruxUI19wgvy2qewAa3IfiYI/1/5T3CwymcazZwcCtuSry' as phash, 'DIVPOL_ADMIN' as rcode FROM dual UNION ALL
    SELECT '31556677', 'comisaria.callao', '$2b$10$mi0Lxbav.55uUEZFX4PuOeSK6KLzZ7RdMPMsNhoz8d/rfkKF2FQai', 'STATION_COMMANDER' FROM dual UNION ALL
    SELECT '31049281', 'comisaria.alfonso', '$2b$10$mi0Lxbav.55uUEZFX4PuOeSK6KLzZ7RdMPMsNhoz8d/rfkKF2FQai', 'STATION_COMMANDER' FROM dual UNION ALL
    SELECT '31998811', 'comisaria.miraflores', '$2b$10$mi0Lxbav.55uUEZFX4PuOeSK6KLzZ7RdMPMsNhoz8d/rfkKF2FQai', 'STATION_COMMANDER' FROM dual UNION ALL
    SELECT '31774422', 'comisaria.smp', '$2b$10$mi0Lxbav.55uUEZFX4PuOeSK6KLzZ7RdMPMsNhoz8d/rfkKF2FQai', 'STATION_COMMANDER' FROM dual UNION ALL
    SELECT '31220011', 'comisaria.cotabambas', '$2b$10$mi0Lxbav.55uUEZFX4PuOeSK6KLzZ7RdMPMsNhoz8d/rfkKF2FQai', 'PRECINCT_DESK' FROM dual UNION ALL
    SELECT '31445566', 'comisaria.barranco', '$2b$10$mi0Lxbav.55uUEZFX4PuOeSK6KLzZ7RdMPMsNhoz8d/rfkKF2FQai', 'PRECINCT_DESK' FROM dual
) src
ON (a.username = src.uname)
WHEN MATCHED THEN
    UPDATE SET a.password_hash = src.phash, a.app_role = src.rcode, a.is_locked = 'N', a.failed_attempts = 0
WHEN NOT MATCHED THEN
    INSERT (officer_id, username, password_hash, app_role)
    VALUES ((SELECT officer_id FROM police_officers WHERE cip = src.cip), src.uname, src.phash, src.rcode);

-- 3. Currencies & Exchange Rates
MERGE INTO currencies c
USING (
    SELECT 'PEN' as code, 'Soles' as cname, 'S/.' as sym FROM dual UNION ALL
    SELECT 'USD', 'Dólares Americanos', '$' FROM dual UNION ALL
    SELECT 'EUR', 'Euros', '€' FROM dual
) src
ON (c.currency_code = src.code)
WHEN MATCHED THEN UPDATE SET c.currency_name = src.cname, c.symbol = src.sym
WHEN NOT MATCHED THEN INSERT (currency_code, currency_name, symbol) VALUES (src.code, src.cname, src.sym);

MERGE INTO exchange_rates r
USING (
    SELECT 'USD' as code, TRUNC(SYSDATE) as edate, 3.7500 as crate FROM dual UNION ALL
    SELECT 'EUR', TRUNC(SYSDATE), 4.1000 FROM dual UNION ALL
    SELECT 'PEN', TRUNC(SYSDATE), 1.0000 FROM dual
) src
ON (r.currency_code = src.code AND r.effective_date = src.edate)
WHEN MATCHED THEN UPDATE SET r.exchange_rate_to_pen = src.crate
WHEN NOT MATCHED THEN INSERT (currency_code, effective_date, exchange_rate_to_pen) VALUES (src.code, src.edate, src.crate);

-- 4. Investigation Statuses & Field Operations
MERGE INTO investigation_statuses s
USING (
    SELECT 'REGISTERED' as scode, 'Ingresado al Sistema' as sname, 1 as sorder FROM dual UNION ALL
    SELECT 'PRECINCT_VALIDATED', 'Validado por Oficial de Guardia', 2 FROM dual UNION ALL
    SELECT 'UNDER_INVESTIGATION', 'En Investigación Activa', 3 FROM dual UNION ALL
    SELECT 'INTERVENTION_SCHEDULED', 'Operativo Programado', 4 FROM dual UNION ALL
    SELECT 'REFERRED_TO_PROSECUTOR', 'Derivado a Fiscalía', 5 FROM dual UNION ALL
    SELECT 'ARCHIVED_RESOLVED', 'Concluido / Archivado', 6 FROM dual
) src
ON (s.status_code = src.scode)
WHEN MATCHED THEN UPDATE SET s.status_name = src.sname, s.sequence_order = src.sorder
WHEN NOT MATCHED THEN INSERT (status_code, status_name, sequence_order) VALUES (src.scode, src.sname, src.sorder);

MERGE INTO field_operations o
USING (
    SELECT 'SEC-ALFONSO-01' as scode, 'OP-2026-BRENA-01' as ocode, 'Operativo Mercurio Seguro - Breña' as oname,
           'RAID' as otype, SYSTIMESTAMP - INTERVAL '1' DAY as stime, SYSTIMESTAMP - INTERVAL '20' HOUR as etime,
           'Incursión coordinada en flagrancia contra cobro de cupos a comerciantes.' as obrief,
           'SUCCESSFUL_ARREST' as ostatus FROM dual UNION ALL
    SELECT 'SEC-CALLAO-01', 'OP-2026-CALLAO-02', 'Operativo Puerto Seguro - Sáenz Peña',
           'PATROL_SURGE', SYSTIMESTAMP - INTERVAL '12' HOUR, NULL,
           'Despliegue táctico en eje comercial Sáenz Peña y Jr. Miller.',
           'DETERRED' FROM dual
) src
ON (o.operation_code = src.ocode)
WHEN MATCHED THEN UPDATE SET o.operation_name = src.oname, o.operation_type = src.otype, o.outcome_status = src.ostatus
WHEN NOT MATCHED THEN
    INSERT (sector_id, operation_code, operation_name, operation_type, scheduled_timestamp, executed_timestamp, operation_briefing, outcome_status)
    VALUES ((SELECT sector_id FROM geo_sectors WHERE sector_code = src.scode), src.ocode, src.oname, src.otype, src.stime, src.etime, src.obrief, src.ostatus);

-- 5. Modalities, Establishments & Evidence Types
MERGE INTO extortion_modalities m
USING (
    SELECT 'GOTA_A_GOTA_LOAN' as mcode, 'Préstamos Usureros "Gota a Gota"' as mname, 'CRITICAL' as slevel FROM dual UNION ALL
    SELECT 'BUSINESS_PROTECTION_RACKET', 'Cobro de Cupos a Negocios / Obras', 'CRITICAL' FROM dual UNION ALL
    SELECT 'PHONE_EXTORTION', 'Extorsión Telefónica / WhatsApp', 'HIGH' FROM dual UNION ALL
    SELECT 'TRANSIT_HUB_FEE', 'Cobro de Cupos en Paraderos / Transporte', 'HIGH' FROM dual UNION ALL
    SELECT 'EXPLOSIVE_ATTACK', 'Atentados con Explosivos / Dinamita', 'CRITICAL' FROM dual UNION ALL
    SELECT 'PHYSICAL_HARASSMENT', 'Amedrentamiento y Disparos a Fachadas', 'MEDIUM' FROM dual
) src
ON (m.modality_code = src.mcode)
WHEN MATCHED THEN UPDATE SET m.modality_name = src.mname, m.severity_level = src.slevel
WHEN NOT MATCHED THEN INSERT (modality_code, modality_name, severity_level) VALUES (src.mcode, src.mname, src.slevel);

MERGE INTO affected_establishments e
USING (
    SELECT 'BODEGA' as etype, 'Minimarket Don Pepe' as tname, '10429102911' as ruc, 'José Ramírez' as cperson, 'Av. Alfonso Ugarte 1240, Breña' as saddr FROM dual UNION ALL
    SELECT 'RESTAURANT', 'Cevichería El Muelle Sur', '20601928371', 'Rosa Alva', 'Calle San Martín 340, Miraflores' FROM dual UNION ALL
    SELECT 'CONSTRUCTION_SITE', 'Edificio Residencial Las Torres (Obra)', '20554433221', 'Ing. Marcos Paz', 'Av. Sáenz Peña 890, Callao' FROM dual UNION ALL
    SELECT 'TRANSIT_BUS', 'Consorcio de Transporte Rápido San Germán', '20493827162', 'Guillermo León', 'Av. Habich 620, SMP' FROM dual
) src
ON (e.trade_name = src.tname)
WHEN MATCHED THEN UPDATE SET e.establishment_type = src.etype, e.fiscal_ruc = src.ruc, e.contact_person = src.cperson, e.street_address = src.saddr
WHEN NOT MATCHED THEN INSERT (establishment_type, trade_name, fiscal_ruc, contact_person, street_address) VALUES (src.etype, src.tname, src.ruc, src.cperson, src.saddr);

MERGE INTO evidence_types t
USING (
    SELECT 'AUDIO_RECORDING' as tcode, 'Grabación de Llamada / Nota de Voz Extorsiva' as tname FROM dual UNION ALL
    SELECT 'CHAT_SCREENSHOT', 'Captura de Pantalla WhatsApp / Telegram' FROM dual UNION ALL
    SELECT 'CCTV_FOOTAGE', 'Video de Seguridad Vigilancia (CCTV)' FROM dual UNION ALL
    SELECT 'VOUCHER_IMAGE', 'Comprobante de Pago Yape / Plin / Transferencia' FROM dual UNION ALL
    SELECT 'BALLISTIC_REPORT', 'Fotografía Balística / Artefacto Explosivo' FROM dual
) src
ON (t.type_code = src.tcode)
WHEN MATCHED THEN UPDATE SET t.type_name = src.tname
WHEN NOT MATCHED THEN INSERT (type_code, type_name) VALUES (src.tcode, src.tname);

COMMIT;

-- 6. Seed Realistic Extortion Incidents across Lima & Callao via PL/SQL Packages
DECLARE
    v_cnt           NUMBER;
    v_inc_id        NUMBER;
    v_track_code    VARCHAR2(30);
    v_station_id    NUMBER;
    v_sector_id     NUMBER;
    v_assign_id     NUMBER;
    v_ev_id         NUMBER;
    v_cmd_callao    NUMBER;
    v_det_callao_1  NUMBER;
    v_det_callao_2  NUMBER; -- Will reach 5 active cases to demonstrate BR-WKL-01
    v_cmd_alfonso   NUMBER;
    v_det_alfonso   NUMBER;
    v_cmd_mira      NUMBER;
    v_cmd_smp       NUMBER;
    v_estab_bodega  NUMBER;
    v_estab_obra    NUMBER;
    v_estab_bus     NUMBER;
BEGIN
    SELECT COUNT(*) INTO v_cnt FROM incident_reports;
    IF v_cnt > 0 THEN
        RETURN;
    END IF;

    SELECT officer_id INTO v_cmd_callao   FROM police_officers WHERE cip = '31556677';
    SELECT officer_id INTO v_det_callao_1 FROM police_officers WHERE cip = '31556688';
    SELECT officer_id INTO v_det_callao_2 FROM police_officers WHERE cip = '31556699';
    SELECT officer_id INTO v_cmd_alfonso  FROM police_officers WHERE cip = '31049281';
    SELECT officer_id INTO v_det_alfonso  FROM police_officers WHERE cip = '31882910';
    SELECT officer_id INTO v_cmd_mira     FROM police_officers WHERE cip = '31998811';
    SELECT officer_id INTO v_cmd_smp      FROM police_officers WHERE cip = '31774422';

    SELECT establishment_id INTO v_estab_bodega FROM affected_establishments WHERE trade_name = 'Minimarket Don Pepe';
    SELECT establishment_id INTO v_estab_obra   FROM affected_establishments WHERE trade_name LIKE 'Edificio Residencial%';
    SELECT establishment_id INTO v_estab_bus    FROM affected_establishments WHERE trade_name LIKE 'Consorcio de Transporte%';

    -- Incident 1: Callao (Anonymous encrypted, Yape 987123456) -> UNDER_INVESTIGATION
    pkg_incident_mgmt.register_incident(
        SYSTIMESTAMP - INTERVAL '5' HOUR, 'BUSINESS_PROTECTION_RACKET', v_estab_obra, 'PEN', 2500.00, 'MONTHLY',
        'Y', 'Ing. Roberto Salazar Méndez', '41928374', '991827364',
        'Los Injertos del Puerto', '+51 987 123 456', '987123456 (Yape)',
        -77.1432, -12.0578, 'Jr. Miller 342, Callao',
        'Sujetos armados en motocicleta lineal dejaron sobre manila cerrado con 2 casquillos calibre 9mm y nota exigiendo cupo mensual de S/ 2,500 para dejar operar obra y bodega.',
        v_cmd_callao, v_inc_id, v_track_code, v_station_id, v_sector_id
    );
    pkg_lifecycle_guard.transition_status(v_inc_id, 'PRECINCT_VALIDATED', v_cmd_callao, 'Evidencia balística y chat verificados en mesa de guardia.');
    pkg_workload_controller.assign_officer_to_case(v_inc_id, v_det_callao_1, 'LEAD_INVESTIGATOR', v_cmd_callao, v_assign_id);
    pkg_evidence_mgmt.register_evidence(v_inc_id, 'AUDIO_RECORDING', 'audio_extorsivo_puerto.ogg', 'audio/ogg', 184320,
        'sentinel-evidence/seed/audio_extorsivo_puerto.ogg', '4a3b7c89f012de34bc567890ef1234567890abcdef1234567890abcdef123456', v_ev_id);

    -- Incident 2: Callao Gota a Gota -> INTERVENTION_SCHEDULED (Detective Carla Soto Case 1/5)
    pkg_incident_mgmt.register_incident(
        SYSTIMESTAMP - INTERVAL '4' HOUR, 'GOTA_A_GOTA_LOAN', NULL, 'PEN', 350.00, 'DAILY',
        'N', 'Víctor Raúl Mendoza Huamán', '43881920', '982736451',
        'Cobrador El Chamo', '+51 922 881 992', '922881992 (Plin)',
        -77.1350, -12.0610, 'Av. Sáenz Peña 1120, Callao',
        'Préstamo inicial de S/ 1,000 cobrado con interés diario del 20%. Tres motorizados amedrentaron con arma de fuego en puesto de mercado.',
        v_cmd_callao, v_inc_id, v_track_code, v_station_id, v_sector_id
    );
    pkg_lifecycle_guard.transition_status(v_inc_id, 'PRECINCT_VALIDATED', v_cmd_callao, 'Validado por comisario de turno.');
    pkg_workload_controller.assign_officer_to_case(v_inc_id, v_det_callao_2, 'LEAD_INVESTIGATOR', v_cmd_callao, v_assign_id);
    pkg_lifecycle_guard.transition_status(v_inc_id, 'INTERVENTION_SCHEDULED', v_cmd_callao, 'Operativo de captura programado en mercado central.');

    -- Incidents 3..6: Callao (Carla Soto reaches 5/5 active cases -> BLOCKED_OVERLOADED in UI!)
    FOR k IN 1..4 LOOP
        pkg_incident_mgmt.register_incident(
            SYSTIMESTAMP - NUMTODSINTERVAL(k, 'HOUR'),
            CASE k WHEN 1 THEN 'PHONE_EXTORTION' WHEN 2 THEN 'EXPLOSIVE_ATTACK' WHEN 3 THEN 'PHYSICAL_HARASSMENT' ELSE 'BUSINESS_PROTECTION_RACKET' END,
            NULL, 'PEN', 800 + k * 400, 'WEEKLY',
            CASE WHEN MOD(k,2)=0 THEN 'Y' ELSE 'N' END,
            'Comerciante Callao ' || k, '4011223' || k, '99100223' || k,
            'Banda Sáenz Peña ' || k, '+51 955 889 11' || k,
            CASE k WHEN 1 THEN '987123456 (Yape)' ELSE '95588911' || k || ' (Yape)' END,
            -77.1410 - (k * 0.002), -12.0550 - (k * 0.002),
            'Av. Sáenz Peña Cdra. ' || (3 + k) || ', Callao',
            'Amenaza extorsiva registrada en cuadrante Callao Puerto N° ' || k || '.',
            v_cmd_callao, v_inc_id, v_track_code, v_station_id, v_sector_id
        );
        pkg_lifecycle_guard.transition_status(v_inc_id, 'PRECINCT_VALIDATED', v_cmd_callao, 'Validación en mesa de guardia Callao.');
        pkg_workload_controller.assign_officer_to_case(v_inc_id, v_det_callao_2, 'LEAD_INVESTIGATOR', v_cmd_callao, v_assign_id);
    END LOOP;

    -- Incident 7: Callao REGISTERED (pending triage in Callao precinct!)
    pkg_incident_mgmt.register_incident(
        SYSTIMESTAMP - INTERVAL '30' MINUTE, 'EXPLOSIVE_ATTACK', NULL, 'PEN', 15000.00, 'ONE_TIME',
        'Y', 'Propietario Ferretería Pacífico', '10887766', '994411223',
        'Los Gatilleros del Puerto', '+51 910 445 221', '910445221 (Yape)',
        -77.1470, -12.0620, 'Av. Guardia Chalaca 620, Callao',
        'Dejaron artefacto explosivo sin detonar y sobre manila exigiendo S/ 15,000 antes de las 20:00 horas.',
        v_cmd_callao, v_inc_id, v_track_code, v_station_id, v_sector_id
    );

    -- Incident 8: Alfonso Ugarte / Breña (Uses SAME Yape 987123456 -> Cross-station syndicate!)
    pkg_incident_mgmt.register_incident(
        SYSTIMESTAMP - INTERVAL '3' HOUR, 'GOTA_A_GOTA_LOAN', v_estab_bodega, 'PEN', 1800.00, 'DAILY',
        'Y', 'José Ramírez Torres', '10429102', '997766554',
        'Los Injertos del Puerto / Breña', '+51 987 123 456', '987123456 (Yape)',
        -77.0410, -12.0510, 'Av. Alfonso Ugarte 1240, Breña',
        'Mismo número Yape reportado en Callao exige abono diario por supuesta protección de bodega en Breña.',
        v_cmd_alfonso, v_inc_id, v_track_code, v_station_id, v_sector_id
    );
    pkg_lifecycle_guard.transition_status(v_inc_id, 'PRECINCT_VALIDATED', v_cmd_alfonso, 'Correlación preliminar positiva con Callao.');
    pkg_workload_controller.assign_officer_to_case(v_inc_id, v_det_alfonso, 'LEAD_INVESTIGATOR', v_cmd_alfonso, v_assign_id);

    -- Incident 9: Cotabambas / Centro Histórico (REGISTERED)
    pkg_incident_mgmt.register_incident(
        SYSTIMESTAMP - INTERVAL '45' MINUTE, 'BUSINESS_PROTECTION_RACKET', NULL, 'PEN', 1200.00, 'WEEKLY',
        'N', 'Elena Quispe Huamán', '42889911', '997445566',
        'Mafia de Galerías Centro', '+51 966 332 110', '966332110 (Plin)',
        -77.0305, -12.0540, 'Jr. Cuzco 740, Cercado de Lima',
        'Cobro semanal de cupo por derecho de piso en galería comercial de Mesa Redonda.',
        v_cmd_alfonso, v_inc_id, v_track_code, v_station_id, v_sector_id
    );

    -- Incident 10: Miraflores (USD multi-currency demonstration)
    pkg_incident_mgmt.register_incident(
        SYSTIMESTAMP - INTERVAL '2' HOUR, 'PHONE_EXTORTION', NULL, 'USD', 3000.00, 'ONE_TIME',
        'Y', 'Dra. Patricia Morales', '09776655', '999888777',
        'Falsa Facción Internacional', '+51 945 009 118', '945009118 (Yape)',
        -77.0290, -12.1210, 'Calle Schell 340, Miraflores',
        'Llamadas extorsivas con fotografías de fachada de clínica dental exigiendo $3,000 USD.',
        v_cmd_mira, v_inc_id, v_track_code, v_station_id, v_sector_id
    );
    pkg_lifecycle_guard.transition_status(v_inc_id, 'PRECINCT_VALIDATED', v_cmd_mira, 'Verificación de audios y geolocalización de antena.');

    -- Incident 11: San Martín de Porres (Transit Hub Fee)
    pkg_incident_mgmt.register_incident(
        SYSTIMESTAMP - INTERVAL '6' HOUR, 'TRANSIT_HUB_FEE', v_estab_bus, 'PEN', 4500.00, 'WEEKLY',
        'N', 'Guillermo León Prado', '25667788', '971334455',
        'Los Malditos de Habich', '+51 988 112 299', '988112299 (Yape)',
        -77.0580, -12.0230, 'Av. Eduardo de Habich 620, SMP',
        'Disparos al aire contra unidades de transporte urbano exigiendo cupo semanal de salida en paradero.',
        v_cmd_smp, v_inc_id, v_track_code, v_station_id, v_sector_id
    );
    pkg_lifecycle_guard.transition_status(v_inc_id, 'PRECINCT_VALIDATED', v_cmd_smp, 'Inspección ocular positiva de casquillos en paradero.');
    pkg_workload_controller.assign_officer_to_case(v_inc_id, v_cmd_smp, 'LEAD_INVESTIGATOR', v_cmd_smp, v_assign_id);

    -- Incident 12: Barranco (REGISTERED)
    pkg_incident_mgmt.register_incident(
        SYSTIMESTAMP - INTERVAL '20' MINUTE, 'PHYSICAL_HARASSMENT', NULL, 'EUR', 900.00, 'MONTHLY',
        'N', 'Carlos Andrés Vega', '44551122', '988776611',
        'Desconocidos en motocicleta', '+51 933 221 144', '933221144 (Plin)',
        -77.0220, -12.1490, 'Av. Pedro de Osma 210, Barranco',
        'Intimidación presencial a restaurante turístico exigiendo pago en Euros.',
        v_cmd_mira, v_inc_id, v_track_code, v_station_id, v_sector_id
    );

    COMMIT;
END;
/

PROMPT [05_seed_lima_callao] Seed data, precinct credentials and initial incidents loaded.
