import { BadRequestException, Injectable } from '@nestjs/common';
import * as oracledb from 'oracledb';
import { DatabaseService } from '../../config/database.service';
import { AuthUser } from '../auth/interfaces/auth-user.interface';

interface SyndicateRow {
  CRIMINAL_IDENTIFIER: string;
  IMPACTED_STATIONS_COUNT: number;
  TOTAL_EXTORTIONS_COUNT: number;
  TOTAL_DEMANDED_AMOUNT: number;
  STATION_NAMES_LIST: string;
}

interface TotalsRow {
  TOTAL_INCIDENTS: number;
  ACTIVE_INCIDENTS: number;
  ANONYMOUS_INCIDENTS: number;
  TOTAL_PEN_AMOUNT: number;
}

interface StatusBreakdownRow {
  STATUS_CODE: string;
  STATUS_NAME: string;
  INCIDENT_COUNT: number;
}

interface ModalityBreakdownRow {
  MODALITY_CODE: string;
  MODALITY_NAME: string;
  SEVERITY_LEVEL: string;
  INCIDENT_COUNT: number;
  TOTAL_PEN_AMOUNT: number;
}

@Injectable()
export class AnalyticsService {
  constructor(private readonly db: DatabaseService) {}

  async detectCrossStationSyndicates() {
    const sql = `
      BEGIN
        :cursor := pkg_intel_analytics.detect_cross_station_syndicates;
      END;
    `;
    const rows = await this.db.withCursor<SyndicateRow>(
      sql,
      { cursor: { dir: oracledb.BIND_OUT, type: oracledb.CURSOR } },
      'cursor',
    );

    return rows.map((row) => ({
      criminalIdentifier: row.CRIMINAL_IDENTIFIER,
      impactedStationsCount: Number(row.IMPACTED_STATIONS_COUNT),
      totalExtortionsCount: Number(row.TOTAL_EXTORTIONS_COUNT),
      totalDemandedAmount: Number(row.TOTAL_DEMANDED_AMOUNT),
      stationNames: row.STATION_NAMES_LIST
        ? row.STATION_NAMES_LIST.split(',').map((s) => s.trim())
        : [],
      stationNamesList: row.STATION_NAMES_LIST,
    }));
  }

  async getSummary(user: AuthUser, rawStationId?: string) {
    let stationId: number | null = null;

    if (user.appRole !== 'DIVPOL_ADMIN') {
      stationId = user.stationId;
    } else if (rawStationId && rawStationId !== 'all') {
      const parsed = Number(rawStationId);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        throw new BadRequestException(`Invalid stationId query param: ${rawStationId}`);
      }
      stationId = parsed;
    }

    const filterSql = stationId !== null ? 'WHERE i.station_id = :stationId' : '';
    const binds = stationId !== null ? { stationId } : {};

    const totalsSql = `
      SELECT
        COUNT(*) AS total_incidents,
        NVL(SUM(CASE WHEN s.status_code <> 'ARCHIVED_RESOLVED' THEN 1 ELSE 0 END), 0) AS active_incidents,
        NVL(SUM(CASE WHEN i.is_anonymous = 'Y' THEN 1 ELSE 0 END), 0) AS anonymous_incidents,
        NVL(SUM(
          i.demanded_amount * NVL((
            SELECT r.exchange_rate_to_pen
            FROM exchange_rates r
            WHERE r.currency_code = i.currency_code
              AND r.effective_date <= TRUNC(i.registration_timestamp)
            ORDER BY r.effective_date DESC
            FETCH FIRST 1 ROW ONLY
          ), CASE i.currency_code WHEN 'USD' THEN 3.75 WHEN 'EUR' THEN 4.10 ELSE 1 END)
        ), 0) AS total_pen_amount
      FROM incident_reports i
      JOIN investigation_statuses s ON i.current_status_id = s.status_id
      ${filterSql}
    `;

    const byStatusSql = `
      SELECT
        s.status_code,
        s.status_name,
        COUNT(i.incident_id) AS incident_count
      FROM investigation_statuses s
      LEFT JOIN incident_reports i
        ON i.current_status_id = s.status_id
        ${stationId !== null ? 'AND i.station_id = :stationId' : ''}
      GROUP BY s.status_code, s.status_name, s.sequence_order
      ORDER BY s.sequence_order ASC
    `;

    const byModalitySql = `
      SELECT
        m.modality_code,
        m.modality_name,
        m.severity_level,
        COUNT(i.incident_id) AS incident_count,
        NVL(SUM(
          i.demanded_amount * NVL((
            SELECT r.exchange_rate_to_pen
            FROM exchange_rates r
            WHERE r.currency_code = i.currency_code
              AND r.effective_date <= TRUNC(i.registration_timestamp)
            ORDER BY r.effective_date DESC
            FETCH FIRST 1 ROW ONLY
          ), CASE i.currency_code WHEN 'USD' THEN 3.75 WHEN 'EUR' THEN 4.10 ELSE 1 END)
        ), 0) AS total_pen_amount
      FROM extortion_modalities m
      LEFT JOIN incident_reports i
        ON i.modality_id = m.modality_id
        ${stationId !== null ? 'AND i.station_id = :stationId' : ''}
      GROUP BY m.modality_code, m.modality_name, m.severity_level
      ORDER BY incident_count DESC, m.modality_code ASC
    `;

    const [totalsRes, statusRes, modalityRes] = await Promise.all([
      this.db.execute<TotalsRow>(totalsSql, binds),
      this.db.execute<StatusBreakdownRow>(byStatusSql, binds),
      this.db.execute<ModalityBreakdownRow>(byModalitySql, binds),
    ]);

    const totals = totalsRes.rows?.[0];

    return {
      scope: stationId !== null ? { stationId } : { stationId: 'all' },
      totals: {
        totalIncidents: Number(totals?.TOTAL_INCIDENTS ?? 0),
        activeIncidents: Number(totals?.ACTIVE_INCIDENTS ?? 0),
        anonymousIncidents: Number(totals?.ANONYMOUS_INCIDENTS ?? 0),
        totalDemandedPen: Number(Number(totals?.TOTAL_PEN_AMOUNT ?? 0).toFixed(2)),
        currency: 'PEN',
      },
      byStatus: (statusRes.rows ?? []).map((r) => ({
        statusCode: r.STATUS_CODE,
        statusName: r.STATUS_NAME,
        count: Number(r.INCIDENT_COUNT ?? 0),
      })),
      byModality: (modalityRes.rows ?? []).map((r) => ({
        modalityCode: r.MODALITY_CODE,
        modalityName: r.MODALITY_NAME,
        severityLevel: r.SEVERITY_LEVEL,
        count: Number(r.INCIDENT_COUNT ?? 0),
        totalDemandedPen: Number(Number(r.TOTAL_PEN_AMOUNT ?? 0).toFixed(2)),
      })),
    };
  }
}
