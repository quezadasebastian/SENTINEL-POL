-- =============================================================================
-- SENTINEL-POL | 04: Stored PL/SQL Packages, Procedures, Functions & Triggers
-- Executed as SENTINEL_ADMIN on FREEPDB1
-- =============================================================================

SET DEFINE OFF;

BEGIN
    EXECUTE IMMEDIATE 'DROP SEQUENCE seq_incident_tracker';
EXCEPTION
    WHEN OTHERS THEN NULL;
END;
/

CREATE SEQUENCE seq_incident_tracker
    START WITH 1
    INCREMENT BY 1
    NOCACHE
    NOCYCLE;

-- =============================================================================
-- 1. PKG_INCIDENT_MGMT
-- =============================================================================
CREATE OR REPLACE PACKAGE pkg_incident_mgmt AS
    -- Exactly 32 bytes (256-bit key) required for DBMS_CRYPTO.ENCRYPT_AES256
    c_crypto_key CONSTANT RAW(32) := UTL_RAW.cast_to_raw('SentinelPolSecureKey2026UNMSM!#!');

    PROCEDURE register_incident (
        p_incident_timestamp        IN  TIMESTAMP,
        p_modality_code             IN  VARCHAR2,
        p_establishment_id          IN  NUMBER   DEFAULT NULL,
        p_currency_code             IN  CHAR     DEFAULT 'PEN',
        p_demanded_amount           IN  NUMBER,
        p_payment_frequency         IN  VARCHAR2,
        p_is_anonymous              IN  CHAR     DEFAULT 'N',
        p_complainant_name          IN  VARCHAR2 DEFAULT NULL,
        p_complainant_dni           IN  VARCHAR2 DEFAULT NULL,
        p_complainant_phone         IN  VARCHAR2 DEFAULT NULL,
        p_suspect_alias             IN  VARCHAR2 DEFAULT NULL,
        p_extortionist_phone        IN  VARCHAR2 DEFAULT NULL,
        p_digital_wallet_tag        IN  VARCHAR2 DEFAULT NULL,
        p_longitude                 IN  NUMBER,
        p_latitude                  IN  NUMBER,
        p_street_address            IN  VARCHAR2,
        p_narrative                 IN  CLOB,
        p_registering_officer_id    IN  NUMBER   DEFAULT NULL,
        o_incident_id               OUT NUMBER,
        o_tracking_code             OUT VARCHAR2,
        o_station_id                OUT NUMBER,
        o_sector_id                 OUT NUMBER
    );

    FUNCTION encrypt_pii (p_plain_text IN VARCHAR2) RETURN VARCHAR2;
    FUNCTION decrypt_pii (p_cipher_text IN VARCHAR2) RETURN VARCHAR2;
    FUNCTION get_incident_geojson (p_incident_id IN NUMBER) RETURN CLOB;
END pkg_incident_mgmt;
/

CREATE OR REPLACE PACKAGE BODY pkg_incident_mgmt AS

    FUNCTION encrypt_pii (p_plain_text IN VARCHAR2) RETURN VARCHAR2 IS
        v_encrypted_raw RAW(2000);
        v_cipher_suite  PLS_INTEGER := DBMS_CRYPTO.ENCRYPT_AES256 + DBMS_CRYPTO.CHAIN_CBC + DBMS_CRYPTO.PAD_PKCS5;
    BEGIN
        IF p_plain_text IS NULL THEN
            RETURN NULL;
        END IF;
        v_encrypted_raw := DBMS_CRYPTO.ENCRYPT(
            src => UTL_I18N.string_to_raw(p_plain_text, 'AL32UTF8'),
            typ => v_cipher_suite,
            key => c_crypto_key
        );
        RETURN RAWTOHEX(v_encrypted_raw);
    EXCEPTION
        WHEN OTHERS THEN
            RAISE_APPLICATION_ERROR(-20010, 'Encryption error on sensitive identity: ' || SQLERRM);
    END encrypt_pii;

    FUNCTION decrypt_pii (p_cipher_text IN VARCHAR2) RETURN VARCHAR2 IS
        v_decrypted_raw RAW(2000);
        v_cipher_suite  PLS_INTEGER := DBMS_CRYPTO.ENCRYPT_AES256 + DBMS_CRYPTO.CHAIN_CBC + DBMS_CRYPTO.PAD_PKCS5;
    BEGIN
        IF p_cipher_text IS NULL THEN
            RETURN NULL;
        END IF;
        v_decrypted_raw := DBMS_CRYPTO.DECRYPT(
            src => HEXTORAW(p_cipher_text),
            typ => v_cipher_suite,
            key => c_crypto_key
        );
        RETURN UTL_I18N.raw_to_char(v_decrypted_raw, 'AL32UTF8');
    EXCEPTION
        WHEN OTHERS THEN
            RAISE_APPLICATION_ERROR(-20011, 'Decryption error on sensitive identity: ' || SQLERRM);
    END decrypt_pii;

    PROCEDURE register_incident (
        p_incident_timestamp        IN  TIMESTAMP,
        p_modality_code             IN  VARCHAR2,
        p_establishment_id          IN  NUMBER   DEFAULT NULL,
        p_currency_code             IN  CHAR     DEFAULT 'PEN',
        p_demanded_amount           IN  NUMBER,
        p_payment_frequency         IN  VARCHAR2,
        p_is_anonymous              IN  CHAR     DEFAULT 'N',
        p_complainant_name          IN  VARCHAR2 DEFAULT NULL,
        p_complainant_dni           IN  VARCHAR2 DEFAULT NULL,
        p_complainant_phone         IN  VARCHAR2 DEFAULT NULL,
        p_suspect_alias             IN  VARCHAR2 DEFAULT NULL,
        p_extortionist_phone        IN  VARCHAR2 DEFAULT NULL,
        p_digital_wallet_tag        IN  VARCHAR2 DEFAULT NULL,
        p_longitude                 IN  NUMBER,
        p_latitude                  IN  NUMBER,
        p_street_address            IN  VARCHAR2,
        p_narrative                 IN  CLOB,
        p_registering_officer_id    IN  NUMBER   DEFAULT NULL,
        o_incident_id               OUT NUMBER,
        o_tracking_code             OUT VARCHAR2,
        o_station_id                OUT NUMBER,
        o_sector_id                 OUT NUMBER
    ) IS
        v_point_geom        MDSYS.SDO_GEOMETRY;
        v_modality_id       NUMBER(6);
        v_status_id         NUMBER(6);
        v_sector_id         NUMBER(10);
        v_station_id        NUMBER(10);
        v_tracking_code     VARCHAR2(30);
        v_enc_name          VARCHAR2(512);
        v_enc_dni           VARCHAR2(512);
        v_enc_phone         VARCHAR2(512);
        v_audit_officer_id  NUMBER(10);
        v_safe_inc_ts       TIMESTAMP;
    BEGIN
        IF p_demanded_amount <= 0 THEN
            RAISE_APPLICATION_ERROR(-20005, 'Demanded amount must be strictly positive.');
        END IF;

        IF p_longitude NOT BETWEEN -180 AND 180 OR p_latitude NOT BETWEEN -90 AND 90 THEN
            RAISE_APPLICATION_ERROR(-20006, 'Invalid GPS coordinates out of WGS84 range.');
        END IF;

        v_safe_inc_ts := LEAST(NVL(p_incident_timestamp, SYSTIMESTAMP), SYSTIMESTAMP);

        BEGIN
            SELECT modality_id INTO v_modality_id
            FROM extortion_modalities
            WHERE modality_code = UPPER(TRIM(p_modality_code));
        EXCEPTION
            WHEN NO_DATA_FOUND THEN
                RAISE_APPLICATION_ERROR(-20007, 'Extortion modality code not recognized: ' || p_modality_code);
        END;

        BEGIN
            SELECT status_id INTO v_status_id
            FROM investigation_statuses
            WHERE status_code = 'REGISTERED';
        EXCEPTION
            WHEN NO_DATA_FOUND THEN
                RAISE_APPLICATION_ERROR(-20008, 'Initial status REGISTERED not found in catalog.');
        END;

        v_point_geom := MDSYS.SDO_GEOMETRY(
            2001, 4326,
            MDSYS.SDO_POINT_TYPE(p_longitude, p_latitude, NULL),
            NULL, NULL
        );

        -- Point-in-Polygon resolution with SDO_NN nearest-precinct fallback
        BEGIN
            SELECT sector_id, station_id
            INTO v_sector_id, v_station_id
            FROM (
                SELECT s.sector_id, s.station_id
                FROM geo_sectors s
                WHERE s.status_flag = 'A'
                  AND SDO_CONTAINS(s.geom, v_point_geom) = 'TRUE'
                ORDER BY s.sector_id
            )
            WHERE ROWNUM = 1;
        EXCEPTION
            WHEN NO_DATA_FOUND THEN
                BEGIN
                    SELECT sector_id, station_id
                    INTO v_sector_id, v_station_id
                    FROM (
                        SELECT s.sector_id, s.station_id
                        FROM geo_sectors s
                        WHERE s.status_flag = 'A'
                          AND SDO_NN(s.geom, v_point_geom, 'sdo_num_res=1') = 'TRUE'
                    )
                    WHERE ROWNUM = 1;
                EXCEPTION
                    WHEN NO_DATA_FOUND THEN
                        RAISE_APPLICATION_ERROR(-20009, 'Incident GPS coordinates are outside all known police jurisdictions.');
                END;
        END;

        v_tracking_code := 'INC-' || TO_CHAR(SYSDATE, 'YYYY') || '-' || LPAD(seq_incident_tracker.NEXTVAL, 6, '0');

        IF p_is_anonymous = 'Y' THEN
            v_enc_name  := encrypt_pii(p_complainant_name);
            v_enc_dni   := encrypt_pii(p_complainant_dni);
            v_enc_phone := encrypt_pii(p_complainant_phone);
        ELSE
            v_enc_name  := p_complainant_name;
            v_enc_dni   := p_complainant_dni;
            v_enc_phone := p_complainant_phone;
        END IF;

        IF p_registering_officer_id IS NOT NULL THEN
            v_audit_officer_id := p_registering_officer_id;
        ELSE
            BEGIN
                SELECT officer_id INTO v_audit_officer_id
                FROM (
                    SELECT officer_id FROM police_officers
                    WHERE station_id = v_station_id AND is_active = 'Y'
                    ORDER BY rank_id DESC
                )
                WHERE ROWNUM = 1;
            EXCEPTION
                WHEN NO_DATA_FOUND THEN
                    SELECT officer_id INTO v_audit_officer_id
                    FROM (
                        SELECT officer_id FROM police_officers
                        WHERE is_active = 'Y'
                        ORDER BY rank_id DESC
                    )
                    WHERE ROWNUM = 1;
            END;
        END IF;

        INSERT INTO incident_reports (
            sector_id, station_id, modality_id, establishment_id, currency_code,
            current_status_id, incident_tracking_code, incident_timestamp, registration_timestamp,
            is_anonymous, complainant_full_name, complainant_dni, complainant_phone,
            demanded_amount, payment_frequency, suspect_alias, extortionist_phone_number,
            digital_wallet_tag, location_geom, street_address_narrative, narrative_description
        ) VALUES (
            v_sector_id, v_station_id, v_modality_id, p_establishment_id, UPPER(TRIM(p_currency_code)),
            v_status_id, v_tracking_code, v_safe_inc_ts, SYSTIMESTAMP,
            UPPER(TRIM(p_is_anonymous)), v_enc_name, v_enc_dni, v_enc_phone,
            p_demanded_amount, UPPER(TRIM(p_payment_frequency)), p_suspect_alias, p_extortionist_phone,
            p_digital_wallet_tag, v_point_geom, p_street_address, p_narrative
        ) RETURNING incident_id INTO o_incident_id;

        INSERT INTO incident_status_history (
            incident_id, old_status_id, new_status_id, changed_by_officer_id,
            change_timestamp, justification_reason, supervisory_notes
        ) VALUES (
            o_incident_id, NULL, v_status_id, v_audit_officer_id,
            SYSTIMESTAMP,
            'Initial citizen incident report submitted and spatially assigned.',
            'Automatic Point-in-Polygon sector resolution completed.'
        );

        o_tracking_code := v_tracking_code;
        o_station_id    := v_station_id;
        o_sector_id     := v_sector_id;
    EXCEPTION
        WHEN OTHERS THEN
            ROLLBACK;
            RAISE;
    END register_incident;

    FUNCTION get_incident_geojson (p_incident_id IN NUMBER) RETURN CLOB IS
        v_geojson CLOB;
    BEGIN
        SELECT
            '{"type":"Feature","geometry":' || SDO_UTIL.TO_GEOJSON(location_geom) ||
            ',"properties":{"incident_id":' || incident_id ||
            ',"tracking_code":"' || incident_tracking_code || '"' ||
            ',"demanded_amount":' || demanded_amount ||
            ',"currency":"' || currency_code || '"' ||
            ',"is_anonymous":"' || is_anonymous || '"' ||
            ',"modality_id":' || modality_id || '}}'
        INTO v_geojson
        FROM incident_reports
        WHERE incident_id = p_incident_id;
        RETURN v_geojson;
    EXCEPTION
        WHEN NO_DATA_FOUND THEN
            RETURN '{"error":"Incident not found"}';
    END get_incident_geojson;

END pkg_incident_mgmt;
/

-- =============================================================================
-- 2. PKG_LIFECYCLE_GUARD
-- =============================================================================
CREATE OR REPLACE PACKAGE pkg_lifecycle_guard AS
    PROCEDURE transition_status (
        p_incident_id         IN NUMBER,
        p_new_status_code     IN VARCHAR2,
        p_officer_id          IN NUMBER,
        p_justification       IN VARCHAR2,
        p_supervisory_notes   IN VARCHAR2 DEFAULT NULL
    );

    FUNCTION is_transition_valid (
        p_current_status_code IN VARCHAR2,
        p_target_status_code  IN VARCHAR2
    ) RETURN BOOLEAN;
END pkg_lifecycle_guard;
/

CREATE OR REPLACE PACKAGE BODY pkg_lifecycle_guard AS

    FUNCTION is_transition_valid (
        p_current_status_code IN VARCHAR2,
        p_target_status_code  IN VARCHAR2
    ) RETURN BOOLEAN IS
    BEGIN
        IF p_current_status_code = 'REGISTERED' THEN
            RETURN p_target_status_code IN ('PRECINCT_VALIDATED', 'ARCHIVED_RESOLVED');
        ELSIF p_current_status_code = 'PRECINCT_VALIDATED' THEN
            RETURN p_target_status_code IN ('UNDER_INVESTIGATION', 'ARCHIVED_RESOLVED');
        ELSIF p_current_status_code = 'UNDER_INVESTIGATION' THEN
            RETURN p_target_status_code IN ('INTERVENTION_SCHEDULED', 'REFERRED_TO_PROSECUTOR', 'ARCHIVED_RESOLVED');
        ELSIF p_current_status_code = 'INTERVENTION_SCHEDULED' THEN
            RETURN p_target_status_code IN ('UNDER_INVESTIGATION', 'REFERRED_TO_PROSECUTOR', 'ARCHIVED_RESOLVED');
        ELSIF p_current_status_code = 'REFERRED_TO_PROSECUTOR' THEN
            RETURN p_target_status_code IN ('ARCHIVED_RESOLVED');
        END IF;
        RETURN FALSE;
    END is_transition_valid;

    PROCEDURE transition_status (
        p_incident_id         IN NUMBER,
        p_new_status_code     IN VARCHAR2,
        p_officer_id          IN NUMBER,
        p_justification       IN VARCHAR2,
        p_supervisory_notes   IN VARCHAR2 DEFAULT NULL
    ) IS
        v_old_status_id   NUMBER(6);
        v_old_status_code VARCHAR2(30);
        v_new_status_id   NUMBER(6);
        v_new_status_code VARCHAR2(30) := UPPER(TRIM(p_new_status_code));
        v_officer_active  CHAR(1);
    BEGIN
        IF p_justification IS NULL OR LENGTH(TRIM(p_justification)) < 5 THEN
            RAISE_APPLICATION_ERROR(-20020, 'A valid justification of at least 5 characters is mandatory for state transitions.');
        END IF;

        BEGIN
            SELECT is_active INTO v_officer_active
            FROM police_officers WHERE officer_id = p_officer_id;
            IF v_officer_active <> 'Y' THEN
                RAISE_APPLICATION_ERROR(-20021, 'Authorizing officer is inactive.');
            END IF;
        EXCEPTION
            WHEN NO_DATA_FOUND THEN
                RAISE_APPLICATION_ERROR(-20022, 'Officer ID does not exist: ' || p_officer_id);
        END;

        BEGIN
            SELECT i.current_status_id, s.status_code
            INTO v_old_status_id, v_old_status_code
            FROM incident_reports i
            JOIN investigation_statuses s ON i.current_status_id = s.status_id
            WHERE i.incident_id = p_incident_id
            FOR UPDATE OF i.current_status_id;
        EXCEPTION
            WHEN NO_DATA_FOUND THEN
                RAISE_APPLICATION_ERROR(-20023, 'Incident ID not found: ' || p_incident_id);
        END;

        BEGIN
            SELECT status_id, status_code
            INTO v_new_status_id, v_new_status_code
            FROM investigation_statuses
            WHERE status_code = v_new_status_code;
        EXCEPTION
            WHEN NO_DATA_FOUND THEN
                RAISE_APPLICATION_ERROR(-20024, 'Target status code not found: ' || p_new_status_code);
        END;

        IF NOT is_transition_valid(v_old_status_code, v_new_status_code) THEN
            RAISE_APPLICATION_ERROR(-20025, 'Illegal status transition forbidden: from ' ||
                                           v_old_status_code || ' to ' || v_new_status_code);
        END IF;

        UPDATE incident_reports
        SET current_status_id = v_new_status_id
        WHERE incident_id = p_incident_id;

        INSERT INTO incident_status_history (
            incident_id, old_status_id, new_status_id, changed_by_officer_id,
            change_timestamp, justification_reason, supervisory_notes
        ) VALUES (
            p_incident_id, v_old_status_id, v_new_status_id, p_officer_id,
            SYSTIMESTAMP, p_justification, p_supervisory_notes
        );

        IF v_new_status_code = 'ARCHIVED_RESOLVED' THEN
            UPDATE case_officer_assignments
            SET is_active = 'N', unassigned_timestamp = SYSTIMESTAMP
            WHERE incident_id = p_incident_id AND is_active = 'Y';
        END IF;
    EXCEPTION
        WHEN OTHERS THEN
            ROLLBACK;
            RAISE;
    END transition_status;

END pkg_lifecycle_guard;
/

-- =============================================================================
-- 3. PKG_WORKLOAD_CONTROLLER
-- =============================================================================
CREATE OR REPLACE PACKAGE pkg_workload_controller AS
    c_max_active_cases CONSTANT NUMBER := 5;

    FUNCTION get_active_caseload (p_officer_id IN NUMBER) RETURN NUMBER;

    PROCEDURE assign_officer_to_case (
        p_incident_id            IN  NUMBER,
        p_officer_id             IN  NUMBER,
        p_role_code              IN  VARCHAR2,
        p_authorizing_officer_id IN  NUMBER,
        o_assignment_id          OUT NUMBER
    );

    PROCEDURE unassign_officer (
        p_assignment_id IN NUMBER,
        p_reason        IN VARCHAR2
    );
END pkg_workload_controller;
/

CREATE OR REPLACE PACKAGE BODY pkg_workload_controller AS

    FUNCTION get_active_caseload (p_officer_id IN NUMBER) RETURN NUMBER IS
        v_count NUMBER;
    BEGIN
        SELECT COUNT(*) INTO v_count
        FROM case_officer_assignments a
        JOIN incident_reports i ON a.incident_id = i.incident_id
        JOIN investigation_statuses s ON i.current_status_id = s.status_id
        WHERE a.officer_id = p_officer_id
          AND a.role_code = 'LEAD_INVESTIGATOR'
          AND a.is_active = 'Y'
          AND s.status_code IN ('PRECINCT_VALIDATED', 'UNDER_INVESTIGATION', 'INTERVENTION_SCHEDULED');
        RETURN v_count;
    END get_active_caseload;

    PROCEDURE assign_officer_to_case (
        p_incident_id            IN  NUMBER,
        p_officer_id             IN  NUMBER,
        p_role_code              IN  VARCHAR2,
        p_authorizing_officer_id IN  NUMBER,
        o_assignment_id          OUT NUMBER
    ) IS
        v_role            VARCHAR2(30) := UPPER(TRIM(p_role_code));
        v_current_load    NUMBER;
        v_incident_exists NUMBER;
        v_current_stat    VARCHAR2(30);
    BEGIN
        IF v_role NOT IN ('LEAD_INVESTIGATOR', 'SUPPORT_OFFICER') THEN
            RAISE_APPLICATION_ERROR(-20030, 'Invalid assignment role. Must be LEAD_INVESTIGATOR or SUPPORT_OFFICER.');
        END IF;

        SELECT COUNT(*) INTO v_incident_exists
        FROM incident_reports WHERE incident_id = p_incident_id;
        IF v_incident_exists = 0 THEN
            RAISE_APPLICATION_ERROR(-20031, 'Incident ID not found: ' || p_incident_id);
        END IF;

        IF v_role = 'LEAD_INVESTIGATOR' THEN
            v_current_load := get_active_caseload(p_officer_id);
            IF v_current_load >= c_max_active_cases THEN
                RAISE_APPLICATION_ERROR(-20032,
                    'Detective caseload limit exceeded! Officer ID ' || p_officer_id ||
                    ' already has ' || v_current_load || ' active lead cases (Max allowed: ' ||
                    c_max_active_cases || ').');
            END IF;

            UPDATE case_officer_assignments
            SET is_active = 'N', unassigned_timestamp = SYSTIMESTAMP
            WHERE incident_id = p_incident_id AND role_code = 'LEAD_INVESTIGATOR' AND is_active = 'Y';
        END IF;

        INSERT INTO case_officer_assignments (
            incident_id, officer_id, role_code, assigned_timestamp, is_active
        ) VALUES (
            p_incident_id, p_officer_id, v_role, SYSTIMESTAMP, 'Y'
        ) RETURNING assignment_id INTO o_assignment_id;

        SELECT s.status_code INTO v_current_stat
        FROM incident_reports i
        JOIN investigation_statuses s ON i.current_status_id = s.status_id
        WHERE i.incident_id = p_incident_id;

        IF v_current_stat = 'PRECINCT_VALIDATED' AND v_role = 'LEAD_INVESTIGATOR' THEN
            pkg_lifecycle_guard.transition_status(
                p_incident_id       => p_incident_id,
                p_new_status_code   => 'UNDER_INVESTIGATION',
                p_officer_id        => NVL(p_authorizing_officer_id, p_officer_id),
                p_justification     => 'Lead detective assigned. Investigation formally initiated.',
                p_supervisory_notes => 'Assigned Officer ID: ' || p_officer_id
            );
        END IF;
    EXCEPTION
        WHEN OTHERS THEN
            ROLLBACK;
            RAISE;
    END assign_officer_to_case;

    PROCEDURE unassign_officer (
        p_assignment_id IN NUMBER,
        p_reason        IN VARCHAR2
    ) IS
    BEGIN
        UPDATE case_officer_assignments
        SET is_active = 'N', unassigned_timestamp = SYSTIMESTAMP
        WHERE assignment_id = p_assignment_id AND is_active = 'Y';
        IF SQL%ROWCOUNT = 0 THEN
            RAISE_APPLICATION_ERROR(-20033, 'Active assignment ID not found: ' || p_assignment_id);
        END IF;
    END unassign_officer;

END pkg_workload_controller;
/

-- =============================================================================
-- 4. PKG_EVIDENCE_MGMT
-- =============================================================================
CREATE OR REPLACE PACKAGE pkg_evidence_mgmt AS
    PROCEDURE register_evidence (
        p_incident_id      IN  NUMBER,
        p_type_code        IN  VARCHAR2,
        p_file_name        IN  VARCHAR2,
        p_file_mime_type   IN  VARCHAR2,
        p_file_size_bytes  IN  NUMBER,
        p_file_storage_uri IN  VARCHAR2,
        p_file_sha256_hash IN  CHAR,
        o_evidence_id      OUT NUMBER
    );
END pkg_evidence_mgmt;
/

CREATE OR REPLACE PACKAGE BODY pkg_evidence_mgmt AS
    PROCEDURE register_evidence (
        p_incident_id      IN  NUMBER,
        p_type_code        IN  VARCHAR2,
        p_file_name        IN  VARCHAR2,
        p_file_mime_type   IN  VARCHAR2,
        p_file_size_bytes  IN  NUMBER,
        p_file_storage_uri IN  VARCHAR2,
        p_file_sha256_hash IN  CHAR,
        o_evidence_id      OUT NUMBER
    ) IS
        v_type_id NUMBER(6);
    BEGIN
        BEGIN
            SELECT type_id INTO v_type_id
            FROM evidence_types
            WHERE type_code = UPPER(TRIM(p_type_code));
        EXCEPTION
            WHEN NO_DATA_FOUND THEN
                RAISE_APPLICATION_ERROR(-20050, 'Unknown evidence type code: ' || p_type_code);
        END;

        INSERT INTO digital_evidence (
            incident_id, type_id, file_name, file_mime_type,
            file_size_bytes, file_storage_uri, file_sha256_hash, upload_timestamp
        ) VALUES (
            p_incident_id, v_type_id, p_file_name, p_file_mime_type,
            p_file_size_bytes, p_file_storage_uri, LOWER(TRIM(p_file_sha256_hash)), SYSTIMESTAMP
        ) RETURNING evidence_id INTO o_evidence_id;
    END register_evidence;
END pkg_evidence_mgmt;
/

-- =============================================================================
-- 5. PKG_INTEL_ANALYTICS
-- =============================================================================
CREATE OR REPLACE PACKAGE pkg_intel_analytics AS
    TYPE t_incident_cur IS REF CURSOR;

    FUNCTION get_incidents_in_radius (
        p_center_longitude IN NUMBER,
        p_center_latitude  IN NUMBER,
        p_radius_meters    IN NUMBER
    ) RETURN t_incident_cur;

    FUNCTION detect_cross_station_syndicates RETURN t_incident_cur;

    FUNCTION get_sector_extortion_financials (p_sector_id IN NUMBER) RETURN NUMBER;
END pkg_intel_analytics;
/

CREATE OR REPLACE PACKAGE BODY pkg_intel_analytics AS

    FUNCTION get_incidents_in_radius (
        p_center_longitude IN NUMBER,
        p_center_latitude  IN NUMBER,
        p_radius_meters    IN NUMBER
    ) RETURN t_incident_cur IS
        v_cur t_incident_cur;
        v_center_geom MDSYS.SDO_GEOMETRY;
    BEGIN
        v_center_geom := MDSYS.SDO_GEOMETRY(
            2001, 4326,
            MDSYS.SDO_POINT_TYPE(p_center_longitude, p_center_latitude, NULL),
            NULL, NULL
        );

        OPEN v_cur FOR
            SELECT
                i.incident_id, i.incident_tracking_code, i.demanded_amount,
                i.currency_code, i.extortionist_phone_number, i.digital_wallet_tag,
                i.street_address_narrative, s.station_name,
                ROUND(SDO_GEOM.SDO_DISTANCE(i.location_geom, v_center_geom, 0.05, 'unit=M'), 2) AS distance_meters
            FROM incident_reports i
            JOIN police_stations s ON i.station_id = s.station_id
            WHERE SDO_WITHIN_DISTANCE(
                i.location_geom, v_center_geom,
                'distance=' || p_radius_meters || ' unit=M'
            ) = 'TRUE'
            ORDER BY distance_meters ASC;
        RETURN v_cur;
    END get_incidents_in_radius;

    FUNCTION detect_cross_station_syndicates RETURN t_incident_cur IS
        v_cur t_incident_cur;
    BEGIN
        OPEN v_cur FOR
            SELECT
                NVL(i.digital_wallet_tag, i.extortionist_phone_number) AS criminal_identifier,
                COUNT(DISTINCT i.station_id) AS impacted_stations_count,
                COUNT(i.incident_id)         AS total_extortions_count,
                SUM(i.demanded_amount)       AS total_demanded_amount,
                LISTAGG(DISTINCT st.station_name, ', ') WITHIN GROUP (ORDER BY st.station_name) AS station_names_list
            FROM incident_reports i
            JOIN police_stations st ON i.station_id = st.station_id
            WHERE (i.extortionist_phone_number IS NOT NULL OR i.digital_wallet_tag IS NOT NULL)
            GROUP BY NVL(i.digital_wallet_tag, i.extortionist_phone_number)
            HAVING COUNT(DISTINCT i.station_id) > 1
            ORDER BY total_extortions_count DESC;
        RETURN v_cur;
    END detect_cross_station_syndicates;

    FUNCTION get_sector_extortion_financials (p_sector_id IN NUMBER) RETURN NUMBER IS
        v_total_pen NUMBER(14,2) := 0;
    BEGIN
        SELECT NVL(SUM(
            i.demanded_amount * NVL((
                SELECT r.exchange_rate_to_pen
                FROM exchange_rates r
                WHERE r.currency_code = i.currency_code
                  AND r.effective_date <= TRUNC(i.registration_timestamp)
                ORDER BY r.effective_date DESC
                FETCH FIRST 1 ROW ONLY
            ), CASE i.currency_code WHEN 'USD' THEN 3.75 WHEN 'EUR' THEN 4.10 ELSE 1 END)
        ), 0)
        INTO v_total_pen
        FROM incident_reports i
        WHERE i.sector_id = p_sector_id;
        RETURN v_total_pen;
    END get_sector_extortion_financials;

END pkg_intel_analytics;
/

-- =============================================================================
-- 6. INTEGRITY & WORKLOAD TRIGGERS
-- =============================================================================
CREATE OR REPLACE TRIGGER trg_status_hist_immutable
BEFORE UPDATE OR DELETE ON incident_status_history
FOR EACH ROW
BEGIN
    RAISE_APPLICATION_ERROR(-20040,
        'SECURITY VIOLATION: Incident status history audit trail is strictly immutable. UPDATE and DELETE are prohibited.');
END;
/

CREATE OR REPLACE TRIGGER trg_evidence_hash_immutable
BEFORE UPDATE OF file_sha256_hash, file_storage_uri, file_size_bytes ON digital_evidence
FOR EACH ROW
BEGIN
    RAISE_APPLICATION_ERROR(-20041,
        'FORENSIC CHAIN OF CUSTODY VIOLATION: Digital evidence hash and storage URI are immutable once sealed.');
END;
/

CREATE OR REPLACE TRIGGER trg_check_officer_caseload
FOR INSERT OR UPDATE OF role_code, is_active ON case_officer_assignments
COMPOUND TRIGGER
    TYPE t_officer_list IS TABLE OF NUMBER INDEX BY PLS_INTEGER;
    g_checked_officers t_officer_list;
    g_idx PLS_INTEGER := 0;

    AFTER EACH ROW IS
    BEGIN
        IF :NEW.role_code = 'LEAD_INVESTIGATOR' AND :NEW.is_active = 'Y' THEN
            g_idx := g_idx + 1;
            g_checked_officers(g_idx) := :NEW.officer_id;
        END IF;
    END AFTER EACH ROW;

    AFTER STATEMENT IS
        v_active_load NUMBER;
    BEGIN
        FOR i IN 1 .. g_checked_officers.COUNT LOOP
            v_active_load := pkg_workload_controller.get_active_caseload(g_checked_officers(i));
            IF v_active_load > pkg_workload_controller.c_max_active_cases THEN
                RAISE_APPLICATION_ERROR(-20042,
                    'TRIGGER VIOLATION: Lead Detective ID ' || g_checked_officers(i) ||
                    ' exceeds the maximum allowed active caseload of ' ||
                    pkg_workload_controller.c_max_active_cases || ' cases.');
            END IF;
        END LOOP;
        g_checked_officers.DELETE;
        g_idx := 0;
    END AFTER STATEMENT;
END trg_check_officer_caseload;
/

PROMPT [04_plsql_packages_triggers] PL/SQL packages and triggers compiled successfully.
