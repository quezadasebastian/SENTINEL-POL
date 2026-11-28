-- =============================================================================
-- SENTINEL-POL | 06: Fine-Grained Auditing (DBMS_FGA) Security Policies
-- Executed as SYS AS SYSDBA on FREEPDB1
-- =============================================================================

SET DEFINE OFF;

BEGIN
    DBMS_FGA.DROP_POLICY(
        object_schema => 'SENTINEL_ADMIN',
        object_name   => 'INCIDENT_REPORTS',
        policy_name   => 'POL_AUDIT_ANON_PII'
    );
EXCEPTION
    WHEN OTHERS THEN NULL;
END;
/

BEGIN
    DBMS_FGA.ADD_POLICY(
        object_schema   => 'SENTINEL_ADMIN',
        object_name     => 'INCIDENT_REPORTS',
        policy_name     => 'POL_AUDIT_ANON_PII',
        audit_condition => 'IS_ANONYMOUS = ''Y''',
        audit_column    => 'COMPLAINANT_FULL_NAME, COMPLAINANT_DNI, COMPLAINANT_PHONE',
        statement_types => 'SELECT',
        enable          => TRUE
    );
END;
/

PROMPT [06_security_fga_policies] DBMS_FGA policy POL_AUDIT_ANON_PII enabled on SENTINEL_ADMIN.INCIDENT_REPORTS.
