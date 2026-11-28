#!/bin/bash
set -euo pipefail

SCRIPT_DIR="/opt/sentinel/init-sql"
SYS_PWD="${ORACLE_PASSWORD:-Oracle2026!}"
APP_PWD="${SENTINEL_DB_PASSWORD:-SENTINELPOL}"
PDB_CONN="//localhost:1521/FREEPDB1"

echo "========================================================================="
echo "[SENTINEL-POL] Initializing Oracle 23ai Spatial & PL/SQL Schema in FREEPDB1"
echo "========================================================================="

echo "[1/6] Creating tablespaces and SENTINEL_ADMIN user..."
sqlplus -s /nolog <<EOF
WHENEVER SQLERROR EXIT SQL.SQLCODE
CONNECT sys/${SYS_PWD}@${PDB_CONN} AS SYSDBA
@${SCRIPT_DIR}/01_schema_users.sql
EXIT
EOF

echo "[2/6] Creating physical tables, SDO_GEOMETRY metadata & spatial indexes..."
sqlplus -s /nolog <<EOF
WHENEVER SQLERROR EXIT SQL.SQLCODE
CONNECT sentinel_admin/${APP_PWD}@${PDB_CONN}
@${SCRIPT_DIR}/02_ddl_tables_spatial.sql
EXIT
EOF

echo "[3/6] Creating precinct authentication tables..."
sqlplus -s /nolog <<EOF
WHENEVER SQLERROR EXIT SQL.SQLCODE
CONNECT sentinel_admin/${APP_PWD}@${PDB_CONN}
@${SCRIPT_DIR}/03_auth_precinct_extensions.sql
EXIT
EOF

echo "[4/6] Compiling PL/SQL packages and triggers..."
sqlplus -s /nolog <<EOF
WHENEVER SQLERROR EXIT SQL.SQLCODE
CONNECT sentinel_admin/${APP_PWD}@${PDB_CONN}
@${SCRIPT_DIR}/04_plsql_packages_triggers.sql
EXIT
EOF

echo "[5/6] Loading Lima & Callao master seed data..."
sqlplus -s /nolog <<EOF
WHENEVER SQLERROR EXIT SQL.SQLCODE
CONNECT sentinel_admin/${APP_PWD}@${PDB_CONN}
@${SCRIPT_DIR}/05_seed_lima_callao.sql
EXIT
EOF

echo "[6/6] Applying DBMS_FGA Fine-Grained Auditing policies..."
sqlplus -s /nolog <<EOF
WHENEVER SQLERROR EXIT SQL.SQLCODE
CONNECT sys/${SYS_PWD}@${PDB_CONN} AS SYSDBA
@${SCRIPT_DIR}/06_security_fga_policies.sql
EXIT
EOF

echo "========================================================================="
echo "[SENTINEL-POL] Oracle 23ai Initialization Completed Successfully!"
echo "========================================================================="
