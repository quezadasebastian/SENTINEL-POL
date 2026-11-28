-- =============================================================================
-- SENTINEL-POL | DBA Security Verification: SQL Injection Defense & FGA Audit
-- Run as SYS AS SYSDBA on FREEPDB1
-- =============================================================================
SET SERVEROUTPUT ON SIZE UNLIMITED;
SET LINESIZE 200 PAGESIZE 50;

-- 1. Verify DBMS_FGA policy registration
SELECT policy_name, object_schema, object_name, enabled, audit_trail
FROM dba_audit_policies
WHERE object_schema = 'SENTINEL_ADMIN';

-- 2. Inspect Fine-Grained Audit Trail in Oracle 23ai Unified Auditing
SELECT dbusername, fga_policy_name,
       TO_CHAR(event_timestamp, 'YYYY-MM-DD HH24:MI:SS') AS audit_time,
       SUBSTR(sql_text, 1, 90) AS audited_sql
FROM unified_audit_trail
WHERE object_schema = 'SENTINEL_ADMIN'
  AND fga_policy_name = 'POL_AUDIT_ANON_PII'
ORDER BY event_timestamp DESC
FETCH FIRST 5 ROWS ONLY;

-- 3. Demonstrate Bind Variable SQL Injection immunity
DECLARE
    v_malicious_input VARCHAR2(100) := 'INC-2026-000001'' OR ''1''=''1';
    v_count NUMBER;
BEGIN
    SELECT COUNT(*) INTO v_count
    FROM sentinel_admin.incident_reports
    WHERE incident_tracking_code = v_malicious_input;

    DBMS_OUTPUT.PUT_LINE('[SQLi Defense Bind Test] Rows matched by injection payload: ' || v_count || ' (Expected: 0)');
END;
/
