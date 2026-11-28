-- =============================================================================
-- SISTEMA SENTINEL-POL - SCRIPT DE PRUEBAS AUTOMATIZADAS DE PL/SQL
-- Esquema: SENTINEL_POL | Motor: Oracle 23ai / 21c
-- Valida: PKG_INCIDENT_MGMT, PKG_LIFECYCLE_GUARD, PKG_WORKLOAD_CONTROLLER,
--         PKG_INTEL_ANALYTICS y Triggers de Integridad / Auditoría.
-- =============================================================================

SET SERVEROUTPUT ON SIZE UNLIMITED;
SET LINESIZE 200;
SET PAGESIZE 50;
SET FEEDBACK OFF;

PROMPT =========================================================================;
PROMPT           INICIANDO BATERIA DE PRUEBAS AUTOMATIZADAS (SUITE PL/SQL)
PROMPT =========================================================================;

DECLARE
    v_test_passed       PLS_INTEGER := 0;
    v_test_failed       PLS_INTEGER := 0;

    -- Variables para pruebas de incidentes
    v_inc_id_1          NUMBER;
    v_inc_id_2          NUMBER;
    v_estab_id          NUMBER;
    v_track_code        VARCHAR2(30);
    v_station_id        NUMBER;
    v_sector_id         NUMBER;
    v_geojson           CLOB;
    v_enc_name          VARCHAR2(255);

    -- Variables para pruebas de detectives y oficiales
    v_det_lider_id      NUMBER;
    v_audit_officer_id  NUMBER;
    v_assigned_cases    NUMBER;
    v_assign_id_1       NUMBER;

    -- Variable de control
    v_error_caught      BOOLEAN;
    v_temp_cnt          NUMBER;

    PROCEDURE log_result(p_test_name IN VARCHAR2, p_success IN BOOLEAN, p_detail IN VARCHAR2 DEFAULT '') IS
    BEGIN
        IF p_success THEN
            v_test_passed := v_test_passed + 1;
            DBMS_OUTPUT.PUT_LINE(' [PASS] ' || RPAD(p_test_name, 55) || ' | ' || p_detail);
        ELSE
            v_test_failed := v_test_failed + 1;
            DBMS_OUTPUT.PUT_LINE(' [FAIL] ' || RPAD(p_test_name, 55) || ' | ' || p_detail);
        END IF;
    END log_result;

BEGIN
    DBMS_OUTPUT.PUT_LINE('--------------------------------------------------------------------------------');
    DBMS_OUTPUT.PUT_LINE('1. PRUEBAS DE INGESTA GEOESPACIAL Y CIFRADO (PKG_INCIDENT_MGMT)');
    DBMS_OUTPUT.PUT_LINE('--------------------------------------------------------------------------------');

    -- Obtener oficial para auditorías y establecimiento
    SELECT officer_id INTO v_audit_officer_id 
    FROM police_officers 
    WHERE cip = '31049281' AND ROWNUM = 1;

    SELECT establishment_id INTO v_estab_id
    FROM affected_establishments
    WHERE trade_name = 'Minimarket Don Pepe' AND ROWNUM = 1;

    -- TEST 1.1: Registro de incidente con geolocalización exacta dentro de Breña / Alfonso Ugarte
    -- Coordenadas: Long: -77.0400, Lat: -12.0500 (Dentro de SEC-ALFONSO-01)
    BEGIN
        pkg_incident_mgmt.register_incident(
            p_incident_timestamp     => SYSTIMESTAMP - INTERVAL '2' HOUR,
            p_modality_code          => 'GOTA_A_GOTA_LOAN',
            p_establishment_id       => v_estab_id,
            p_currency_code          => 'PEN',
            p_demanded_amount        => 2500.00,
            p_payment_frequency      => 'DAILY',
            p_is_anonymous           => 'N',
            p_complainant_name       => 'Carlos Alberto Rojas',
            p_complainant_dni        => '43991827',
            p_complainant_phone      => '994827162',
            p_suspect_alias          => 'El Chino de Breña',
            p_extortionist_phone     => '987654321',
            p_digital_wallet_tag     => '987654321 (Yape)',
            p_longitude              => -77.0400,
            p_latitude               => -12.0500,
            p_street_address         => 'Av. Alfonso Ugarte 1240, Brena',
            p_narrative              => 'Sujeto en moto exige pago diario de 100 soles amenazando con disparar al local.',
            p_registering_officer_id => v_audit_officer_id,
            o_incident_id            => v_inc_id_1,
            o_tracking_code          => v_track_code,
            o_station_id             => v_station_id,
            o_sector_id              => v_sector_id
        );

        COMMIT;

        IF v_inc_id_1 IS NOT NULL AND v_station_id IS NOT NULL THEN
            log_result('Ingesta Point-in-Polygon (Alfonso Ugarte)', TRUE, 
                'ID: ' || v_inc_id_1 || ' | Tracking: ' || v_track_code || ' | Estacion ID: ' || v_station_id);
        ELSE
            log_result('Ingesta Point-in-Polygon (Alfonso Ugarte)', FALSE, 'No retornó IDs asignados.');
        END IF;
    EXCEPTION
        WHEN OTHERS THEN
            log_result('Ingesta Point-in-Polygon (Alfonso Ugarte)', FALSE, SQLERRM);
    END;

    -- TEST 1.2: Registro de Denuncia Anónima con Cifrado AES-256 de Identidad
    BEGIN
        pkg_incident_mgmt.register_incident(
            p_incident_timestamp     => SYSTIMESTAMP - INTERVAL '1' DAY,
            p_modality_code          => 'BUSINESS_PROTECTION_RACKET',
            p_establishment_id       => NULL,
            p_currency_code          => 'USD',
            p_demanded_amount        => 5000.00,
            p_payment_frequency      => 'MONTHLY',
            p_is_anonymous           => 'Y',
            p_complainant_name       => 'Victima Protegida Secreta',
            p_complainant_dni        => '09887766',
            p_complainant_phone      => '912345678',
            p_suspect_alias          => 'Los Injertos del Cono Norte',
            p_extortionist_phone     => '955443322',
            p_digital_wallet_tag     => 'Cuenta BCP Dolares',
            p_longitude              => -77.0300,
            p_latitude               => -12.1200, -- Dentro de Miraflores
            p_street_address         => 'Calle San Martin cuadra 4',
            p_narrative              => 'Dejan sobre con balas exigiendo cupo mensual en dolares.',
            p_registering_officer_id => v_audit_officer_id,
            o_incident_id            => v_inc_id_2,
            o_tracking_code          => v_track_code,
            o_station_id             => v_station_id,
            o_sector_id              => v_sector_id
        );

        COMMIT;

        SELECT complainant_full_name INTO v_enc_name 
        FROM incident_reports 
        WHERE incident_id = v_inc_id_2;

        IF v_enc_name != 'Victima Protegida Secreta' AND LENGTH(v_enc_name) > 30 THEN
            IF pkg_incident_mgmt.decrypt_pii(v_enc_name) = 'Victima Protegida Secreta' THEN
                log_result('Cifrado/Descifrado AES-256 Denuncia Anonima', TRUE, 'Dato cifrado y descifrado correctamente con éxito.');
            ELSE
                log_result('Cifrado/Descifrado AES-256 Denuncia Anonima', FALSE, 'Fallo al desencriptar el valor.');
            END IF;
        ELSE
            log_result('Cifrado/Descifrado AES-256 Denuncia Anonima', FALSE, 'El texto quedó legible en BD sin cifrar.');
        END IF;
    EXCEPTION
        WHEN OTHERS THEN
            log_result('Cifrado/Descifrado AES-256 Denuncia Anonima', FALSE, SQLERRM);
    END;

    -- TEST 1.3: Exportación en formato GeoJSON
    BEGIN
        v_geojson := pkg_incident_mgmt.get_incident_geojson(v_inc_id_1);
        IF INSTR(v_geojson, '"type": "Point"') > 0 OR INSTR(v_geojson, '"Point"') > 0 THEN
            log_result('Generacion GeoJSON Nativo', TRUE, 'Estructura GeoJSON OGC estandar generada.');
        ELSE
            log_result('Generacion GeoJSON Nativo', FALSE, 'Respuesta incompleta.');
        END IF;
    EXCEPTION
        WHEN OTHERS THEN
            log_result('Generacion GeoJSON Nativo', FALSE, SQLERRM);
    END;

    -- TEST 1.4: Rechazo por Monto Invalido (<= 0)
    v_error_caught := FALSE;
    BEGIN
        pkg_incident_mgmt.register_incident(
            p_incident_timestamp     => SYSTIMESTAMP,
            p_modality_code          => 'GOTA_A_GOTA_LOAN',
            p_currency_code          => 'PEN',
            p_demanded_amount        => -100, -- INVÁLIDO
            p_payment_frequency      => 'DAILY',
            p_longitude              => -77.0400,
            p_latitude               => -12.0500,
            p_street_address         => 'Av. Alfonso Ugarte 100',
            p_narrative              => 'Prueba de validacion',
            o_incident_id            => v_inc_id_2,
            o_tracking_code          => v_track_code,
            o_station_id             => v_station_id,
            o_sector_id              => v_sector_id
        );
    EXCEPTION
        WHEN OTHERS THEN
            IF SQLCODE = -20005 THEN
                v_error_caught := TRUE;
            END IF;
    END;
    log_result('Validacion Monto Negativo (Regla BR-CUR-01)', v_error_caught, 'Excepcion ORA-20005 capturada exitosamente.');


    DBMS_OUTPUT.PUT_LINE('--------------------------------------------------------------------------------');
    DBMS_OUTPUT.PUT_LINE('2. PRUEBAS DE MÁQUINA DE ESTADOS Y AUDITORÍA (PKG_LIFECYCLE_GUARD)');
    DBMS_OUTPUT.PUT_LINE('--------------------------------------------------------------------------------');

    -- TEST 2.1: Transición Válida: REGISTERED (1) -> PRECINCT_VALIDATED (2)
    BEGIN
        pkg_lifecycle_guard.transition_status(
            p_incident_id       => v_inc_id_1,
            p_new_status_code   => 'PRECINCT_VALIDATED',
            p_officer_id        => v_audit_officer_id,
            p_justification     => 'Denuncia verificada en mesa de guardia; elementos de conviccion creibles.'
        );
        COMMIT;
        log_result('Transicion Valida: 1 -> 2 (PRECINCT_VALIDATED)', TRUE, 'Estado actualizado y registrado en historial.');
    EXCEPTION
        WHEN OTHERS THEN
            log_result('Transicion Valida: 1 -> 2 (PRECINCT_VALIDATED)', FALSE, SQLERRM);
    END;

    -- TEST 2.2: Transición Inválida: Salto arbitrario ilegal (2 -> 5 saltándose investigación)
    v_error_caught := FALSE;
    BEGIN
        pkg_lifecycle_guard.transition_status(
            p_incident_id       => v_inc_id_1,
            p_new_status_code   => 'REFERRED_TO_PROSECUTOR', -- NO PERMITIDO desde estado 2
            p_officer_id        => v_audit_officer_id,
            p_justification     => 'Intento de derivar a fiscalia sin investigar'
        );
    EXCEPTION
        WHEN OTHERS THEN
            IF SQLCODE = -20025 THEN
                v_error_caught := TRUE;
            END IF;
    END;
    log_result('Bloqueo Salto Arbitrario de Estado (Regla BR-LFC-01)', v_error_caught, 'Excepcion ORA-20025 capturada (transicion ilegal bloqueada).');

    -- TEST 2.3: Inmutabilidad de la tabla de auditoría (Trigger trg_status_hist_immutable)
    v_error_caught := FALSE;
    BEGIN
        DELETE FROM incident_status_history WHERE incident_id = v_inc_id_1;
    EXCEPTION
        WHEN OTHERS THEN
            IF SQLCODE = -20040 THEN
                v_error_caught := TRUE;
            END IF;
    END;
    log_result('Inmutabilidad Auditoria (Trigger DELETE Block)', v_error_caught, 'Excepcion ORA-20040 capturada (DELETE bloqueado).');

    v_error_caught := FALSE;
    BEGIN
        UPDATE incident_status_history 
        SET justification_reason = 'Texto alterado fraudulentamente'
        WHERE incident_id = v_inc_id_1;
    EXCEPTION
        WHEN OTHERS THEN
            IF SQLCODE = -20040 THEN
                v_error_caught := TRUE;
            END IF;
    END;
    log_result('Inmutabilidad Auditoria (Trigger UPDATE Block)', v_error_caught, 'Excepcion ORA-20040 capturada (UPDATE bloqueado).');


    DBMS_OUTPUT.PUT_LINE('--------------------------------------------------------------------------------');
    DBMS_OUTPUT.PUT_LINE('3. PRUEBAS DE ASIGNACIÓN Y TOPE DE CARGA LABORAL (PKG_WORKLOAD_CONTROLLER)');
    DBMS_OUTPUT.PUT_LINE('--------------------------------------------------------------------------------');

    -- Seleccionar Detective Juan Perez (CIP: 31882910)
    SELECT officer_id INTO v_det_lider_id 
    FROM police_officers 
    WHERE cip = '31882910' AND ROWNUM = 1;

    -- TEST 3.1: Asignación permitida del caso 1 al detective Juan Perez
    BEGIN
        -- Primero avanzar el caso a UNDER_INVESTIGATION
        pkg_lifecycle_guard.transition_status(
            p_incident_id       => v_inc_id_1,
            p_new_status_code   => 'UNDER_INVESTIGATION',
            p_officer_id        => v_audit_officer_id,
            p_justification     => 'Apertura de diligencias preliminares y asignacion de detective.'
        );
        COMMIT;

        pkg_workload_controller.assign_officer_to_case(
            p_incident_id            => v_inc_id_1,
            p_officer_id             => v_det_lider_id,
            p_role_code              => 'LEAD_INVESTIGATOR',
            p_authorizing_officer_id => v_audit_officer_id,
            o_assignment_id          => v_assign_id_1
        );
        COMMIT;

        v_assigned_cases := pkg_workload_controller.get_active_caseload(v_det_lider_id);
        IF v_assigned_cases >= 1 THEN
            log_result('Asignacion de Detective Lider (Caso 1)', TRUE, 'Carga activa del detective: ' || v_assigned_cases || ' caso(s).');
        ELSE
            log_result('Asignacion de Detective Lider (Caso 1)', FALSE, 'Carga calculada incorrecta: ' || v_assigned_cases);
        END IF;
    EXCEPTION
        WHEN OTHERS THEN
            log_result('Asignacion de Detective Lider (Caso 1)', FALSE, SQLERRM);
    END;

    -- TEST 3.2: Límite Máximo de Casos Activos (N = 5) y Disparo de ORA-20042 / ORA-20030
    DECLARE
        v_dummy_id NUMBER;
        v_dummy_as NUMBER;
        v_code_d   VARCHAR2(30);
        v_st_d     NUMBER;
        v_sec_d    NUMBER;
    BEGIN
        -- Detectar cuántos faltan para llegar a 5
        v_assigned_cases := pkg_workload_controller.get_active_caseload(v_det_lider_id);
        
        WHILE v_assigned_cases < 5 LOOP
            pkg_incident_mgmt.register_incident(
                p_incident_timestamp     => SYSTIMESTAMP - INTERVAL '1' DAY,
                p_modality_code          => 'PHONE_EXTORTION',
                p_currency_code          => 'PEN',
                p_demanded_amount        => 1000 + (v_assigned_cases * 100),
                p_payment_frequency      => 'WEEKLY',
                p_longitude              => -77.0410,
                p_latitude               => -12.0510,
                p_street_address         => 'Av. Alfonso Ugarte ' || (1000 + v_assigned_cases),
                p_narrative              => 'Caso de prueba para saturacion ' || v_assigned_cases,
                p_registering_officer_id => v_audit_officer_id,
                o_incident_id            => v_dummy_id,
                o_tracking_code          => v_code_d,
                o_station_id             => v_st_d,
                o_sector_id              => v_sec_d
            );
            COMMIT;

            pkg_lifecycle_guard.transition_status(v_dummy_id, 'PRECINCT_VALIDATED', v_audit_officer_id, 'Pase rapido');
            pkg_lifecycle_guard.transition_status(v_dummy_id, 'UNDER_INVESTIGATION', v_audit_officer_id, 'Pase a investigacion');
            COMMIT;
            pkg_workload_controller.assign_officer_to_case(v_dummy_id, v_det_lider_id, 'LEAD_INVESTIGATOR', v_audit_officer_id, v_dummy_as);
            COMMIT;

            v_assigned_cases := pkg_workload_controller.get_active_caseload(v_det_lider_id);
        END LOOP;

        -- Intentar asignar el caso que supere el límite de 5 (DEBE FALLAR)
        pkg_incident_mgmt.register_incident(
            p_incident_timestamp     => SYSTIMESTAMP - INTERVAL '1' DAY,
            p_modality_code          => 'PHONE_EXTORTION',
            p_currency_code          => 'PEN',
            p_demanded_amount        => 3000,
            p_payment_frequency      => 'WEEKLY',
            p_longitude              => -77.0410,
            p_latitude               => -12.0510,
            p_street_address         => 'Av. Alfonso Ugarte 1999',
            p_narrative              => 'Caso que debe desbordar la cuota maxima',
            p_registering_officer_id => v_audit_officer_id,
            o_incident_id            => v_dummy_id,
            o_tracking_code          => v_code_d,
            o_station_id             => v_st_d,
            o_sector_id              => v_sec_d
        );
        COMMIT;
        pkg_lifecycle_guard.transition_status(v_dummy_id, 'PRECINCT_VALIDATED', v_audit_officer_id, 'Validado');
        pkg_lifecycle_guard.transition_status(v_dummy_id, 'UNDER_INVESTIGATION', v_audit_officer_id, 'Apertura');
        COMMIT;

        v_error_caught := FALSE;
        BEGIN
            pkg_workload_controller.assign_officer_to_case(v_dummy_id, v_det_lider_id, 'LEAD_INVESTIGATOR', v_audit_officer_id, v_dummy_as);
        EXCEPTION
            WHEN OTHERS THEN
                IF SQLCODE IN (-20030, -20032, -20042) THEN
                    v_error_caught := TRUE;
                END IF;
        END;

        log_result('Bloqueo de Sobrecarga Detective > 5 Casos (BR-WKL-01)', v_error_caught, 
            'Detective tenia ' || v_assigned_cases || ' casos. Intento de saturacion bloqueado con exito.');
    END;

    -- TEST 3.3: Desasignación / Cese de Funciones del Oficial
    BEGIN
        pkg_workload_controller.unassign_officer(
            p_assignment_id => v_assign_id_1,
            p_reason        => 'Reasignacion a comision especial'
        );
        COMMIT;

        SELECT COUNT(*) INTO v_temp_cnt
        FROM case_officer_assignments
        WHERE assignment_id = v_assign_id_1 AND is_active = 'N' AND unassigned_timestamp IS NOT NULL;

        IF v_temp_cnt = 1 THEN
            log_result('Desasignacion de Oficial (Cese de Funciones)', TRUE, 'Estado marcado IS_ACTIVE=N con timestamp de cese.');
        ELSE
            log_result('Desasignacion de Oficial (Cese de Funciones)', FALSE, 'No se actualizo correctamente.');
        END IF;
    EXCEPTION
        WHEN OTHERS THEN
            log_result('Desasignacion de Oficial (Cese de Funciones)', FALSE, SQLERRM);
    END;


    DBMS_OUTPUT.PUT_LINE('--------------------------------------------------------------------------------');
    DBMS_OUTPUT.PUT_LINE('4. PRUEBAS DE CADENA DE CUSTODIA FORENSE (TRIGGERS DE EVIDENCIA)');
    DBMS_OUTPUT.PUT_LINE('--------------------------------------------------------------------------------');

    -- TEST 4.1: Registro e Inmutabilidad de Evidencia Digital
    DECLARE
        v_evi_id NUMBER;
        v_type_id NUMBER;
    BEGIN
        SELECT type_id INTO v_type_id FROM evidence_types WHERE type_code = 'AUDIO_RECORDING' AND ROWNUM = 1;
        
        -- Usar hash dinámico de 64 caracteres hex (SHA-256 = tipo 4 en DBMS_CRYPTO)
        DECLARE
            v_test_hash VARCHAR2(64) := LOWER(RAWTOHEX(DBMS_CRYPTO.HASH(UTL_I18N.STRING_TO_RAW('EvidenceTest_' || TO_CHAR(SYSTIMESTAMP, 'FF6'), 'AL32UTF8'), 4))); -- 4 = HASH_SH256
        BEGIN
            INSERT INTO digital_evidence (
                incident_id, type_id, file_name, file_mime_type, file_size_bytes, file_storage_uri, file_sha256_hash
            ) VALUES (
                v_inc_id_1,
                v_type_id,
                'amenaza_audio_01.ogg',
                'audio/ogg',
                1048576,
                's3://sentinel-evidence/2026/inc_01/amenaza_audio_01.ogg',
                v_test_hash
            ) RETURNING evidence_id INTO v_evi_id;
            COMMIT;

            -- Intentar alterar el HASH pericial (Debe ser bloqueado por trg_evidence_hash_immutable)
            v_error_caught := FALSE;
            BEGIN
                UPDATE digital_evidence 
                SET file_sha256_hash = 'ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff'
                WHERE evidence_id = v_evi_id;
            EXCEPTION
                WHEN OTHERS THEN
                    IF SQLCODE = -20041 THEN
                        v_error_caught := TRUE;
                    END IF;
            END;
            log_result('Inmutabilidad Hash SHA-256 (Cadena de Custodia)', v_error_caught, 'Excepcion ORA-20041 capturada (alteracion pericial bloqueada).');
        END;
    END;


    DBMS_OUTPUT.PUT_LINE('--------------------------------------------------------------------------------');
    DBMS_OUTPUT.PUT_LINE('5. PRUEBAS DE ANALÍTICA ESPACIAL Y FINANCIERA (PKG_INTEL_ANALYTICS)');
    DBMS_OUTPUT.PUT_LINE('--------------------------------------------------------------------------------');

    -- TEST 5.1: Consolidación Multidivisa en Soles por Sector
    DECLARE
        v_total_pen NUMBER(14,2);
        v_test_sec_id NUMBER;
    BEGIN
        SELECT sector_id INTO v_test_sec_id 
        FROM geo_sectors 
        WHERE sector_code = 'SEC-ALFONSO-01' AND ROWNUM = 1;

        v_total_pen := pkg_intel_analytics.get_sector_extortion_financials(v_test_sec_id);
        IF v_total_pen > 0 THEN
            log_result('Calculo Analitico Financiero Multidivisa', TRUE, 'Monto consolidado en sector: S/. ' || TO_CHAR(v_total_pen, '999,999.00'));
        ELSE
            log_result('Calculo Analitico Financiero Multidivisa', FALSE, 'Total no pudo ser calculado.');
        END IF;
    EXCEPTION
        WHEN OTHERS THEN
            log_result('Calculo Analitico Financiero Multidivisa', FALSE, SQLERRM);
    END;

    COMMIT;

    DBMS_OUTPUT.PUT_LINE('================================================================================');
    DBMS_OUTPUT.PUT_LINE('RESUMEN DE PRUEBAS: Total Realizadas: ' || (v_test_passed + v_test_failed) || 
                         ' | Exitosas: ' || v_test_passed || ' | Fallidas: ' || v_test_failed);
    DBMS_OUTPUT.PUT_LINE('================================================================================');

END;
/
