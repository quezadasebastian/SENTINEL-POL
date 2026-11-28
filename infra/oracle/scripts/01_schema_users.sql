-- =============================================================================
-- SENTINEL-POL | 01: Tablespaces, Schema User & Security Grants (FREEPDB1)
-- Executed as SYS AS SYSDBA on FREEPDB1
-- =============================================================================

SET DEFINE OFF;

DECLARE
    v_data_dir  VARCHAR2(512);
    v_cnt       NUMBER;
BEGIN
    -- Detectar dinámicamente el directorio de datafiles del PDB actual
    SELECT SUBSTR(file_name, 1, INSTR(file_name, '/', -1))
    INTO v_data_dir
    FROM dba_data_files
    WHERE ROWNUM = 1;

    SELECT COUNT(*) INTO v_cnt FROM dba_tablespaces WHERE tablespace_name = 'TS_SENTINEL_DATA';
    IF v_cnt = 0 THEN
        EXECUTE IMMEDIATE 'CREATE TABLESPACE ts_sentinel_data DATAFILE ''' ||
            v_data_dir || 'ts_sentinel_data01.dbf'' SIZE 100M AUTOEXTEND ON NEXT 50M MAXSIZE 2G';
    END IF;

    SELECT COUNT(*) INTO v_cnt FROM dba_tablespaces WHERE tablespace_name = 'TS_SENTINEL_IDX';
    IF v_cnt = 0 THEN
        EXECUTE IMMEDIATE 'CREATE TABLESPACE ts_sentinel_idx DATAFILE ''' ||
            v_data_dir || 'ts_sentinel_idx01.dbf'' SIZE 50M AUTOEXTEND ON NEXT 25M MAXSIZE 1G';
    END IF;

    SELECT COUNT(*) INTO v_cnt FROM dba_users WHERE username = 'SENTINEL_ADMIN';
    IF v_cnt = 0 THEN
        EXECUTE IMMEDIATE 'CREATE USER sentinel_admin IDENTIFIED BY "SENTINELPOL" ' ||
            'DEFAULT TABLESPACE ts_sentinel_data ' ||
            'TEMPORARY TABLESPACE temp ' ||
            'QUOTA UNLIMITED ON ts_sentinel_data ' ||
            'QUOTA UNLIMITED ON ts_sentinel_idx';
    END IF;
END;
/

GRANT CREATE SESSION, CREATE TABLE, CREATE VIEW, CREATE SEQUENCE,
      CREATE PROCEDURE, CREATE TRIGGER, CREATE TYPE, CREATE MATERIALIZED VIEW
TO sentinel_admin;

GRANT EXECUTE ON SYS.DBMS_CRYPTO TO sentinel_admin;
GRANT EXECUTE ON SYS.DBMS_FGA TO sentinel_admin;
GRANT SELECT ON SYS.DBA_FGA_AUDIT_TRAIL TO sentinel_admin;

PROMPT [01_schema_users] Tablespaces and SENTINEL_ADMIN ready.
