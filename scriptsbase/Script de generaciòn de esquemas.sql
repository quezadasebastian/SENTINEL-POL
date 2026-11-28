-- SENTINEL-POL | 3.1 Esquema y almacenamiento | Oracle 12c
-- Ejecutar como SYSTEM solo en una instalacion nueva.
-- ATENCION: estos objetos YA existen en tu instancia. NO volver a ejecutar.
-- Ruta de datafiles confirmada en la instancia XE usada en el proyecto.
CREATE TABLESPACE ts_sentinel_data
DATAFILE '/u01/app/oracle/oradata/xe/ts_sentinel_data01.dbf'
SIZE 100M AUTOEXTEND ON NEXT 50M MAXSIZE 2G;

CREATE TABLESPACE ts_sentinel_idx
DATAFILE '/u01/app/oracle/oradata/xe/ts_sentinel_idx01.dbf'
SIZE 50M AUTOEXTEND ON NEXT 25M MAXSIZE 1G;

IDENTIFIED BY "SENTINELPOL"
DEFAULT TABLESPACE ts_sentinel_data
TEMPORARY TABLESPACE temp
QUOTA UNLIMITED ON ts_sentinel_data
QUOTA UNLIMITED ON ts_sentinel_idx;

GRANT CREATE SESSION, CREATE TABLE, CREATE VIEW,
      CREATE SEQUENCE, CREATE PROCEDURE, CREATE TRIGGER
TO sentinel_admin;
