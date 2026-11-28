import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { DatabaseService } from '../../config/database.service';
import { AuthUser } from '../auth/interfaces/auth-user.interface';

interface StationRow {
  STATION_ID: number;
  STATION_CODE: string;
  STATION_NAME: string;
  DISTRICT_NAME: string;
  PHONE_NUMBER: string | null;
  LON: number | null;
  LAT: number | null;
  UNIT_ID: number;
  UNIT_CODE: string;
  UNIT_NAME: string;
}

interface SectorRow {
  SECTOR_ID: number;
  STATION_ID: number;
  STATION_CODE: string;
  STATION_NAME: string;
  SECTOR_CODE: string;
  SECTOR_NAME: string;
  AREA_SQ_METERS: number | null;
  GEOJSON: string;
}

interface DetectiveRow {
  OFFICER_ID: number;
  CIP: string;
  FIRST_NAME: string;
  LAST_NAME: string;
  RANK_NAME: string;
  SPECIALTY: string;
  STATION_ID: number;
  ACTIVE_CASES: number;
}

export interface StationDto {
  stationId: number;
  code: string;
  name: string;
  district: string;
  phone: string | null;
  coordinates: [number, number] | null;
  unitId: number;
  unitName: string;
  isHeadquarters: boolean;
}

export interface DetectiveDto {
  officerId: number;
  cip: string;
  name: string;
  rank: string;
  specialty: string;
  stationId: number;
  activeCases: number;
  maxAllowedCases: number;
  assignmentStatus: 'AVAILABLE' | 'BLOCKED_OVERLOADED';
}

@Injectable()
export class StationsService {
  private static readonly MAX_ACTIVE_CASES = 5;

  constructor(private readonly db: DatabaseService) {}

  resolveEffectiveStationId(rawStationId: string, user: AuthUser): number | null {
    if (rawStationId === 'all') {
      if (user.appRole !== 'DIVPOL_ADMIN') {
        throw new ForbiddenException(
          'Only DIVPOL_ADMIN can query across all police stations.',
        );
      }
      return null;
    }

    if (user.appRole !== 'DIVPOL_ADMIN') {
      return user.stationId;
    }

    const parsed = Number(rawStationId);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      throw new BadRequestException(`Invalid stationId: ${rawStationId}`);
    }
    return parsed;
  }

  async listStations(): Promise<StationDto[]> {
    const sql = `
      SELECT
        s.station_id,
        s.station_code,
        s.station_name,
        s.district_name,
        s.phone_number,
        s.hq_location_geom.SDO_POINT.X AS lon,
        s.hq_location_geom.SDO_POINT.Y AS lat,
        u.unit_id,
        u.unit_code,
        u.unit_name
      FROM police_stations s
      JOIN divpol_units u ON s.unit_id = u.unit_id
      WHERE s.status_flag = 'A'
      ORDER BY s.station_id ASC
    `;

    const result = await this.db.execute<StationRow>(sql);
    return (result.rows ?? []).map((row) => ({
      stationId: Number(row.STATION_ID),
      code: row.STATION_CODE,
      name: row.STATION_NAME,
      district: row.DISTRICT_NAME,
      phone: row.PHONE_NUMBER,
      coordinates:
        row.LON !== null && row.LAT !== null
          ? [Number(row.LON), Number(row.LAT)]
          : null,
      unitId: Number(row.UNIT_ID),
      unitName: row.UNIT_NAME,
      isHeadquarters: row.STATION_CODE === 'STA-ALFONSO-01',
    }));
  }

  async getSectorsGeoJson(rawStationId: string, user: AuthUser) {
    const effectiveStationId = this.resolveEffectiveStationId(rawStationId, user);

    const whereClause =
      effectiveStationId !== null ? 'AND g.station_id = :stationId' : '';
    const binds = effectiveStationId !== null ? { stationId: effectiveStationId } : {};

    const sql = `
      SELECT
        g.sector_id,
        g.station_id,
        s.station_code,
        s.station_name,
        g.sector_code,
        g.sector_name,
        g.area_sq_meters,
        SDO_UTIL.TO_GEOJSON(g.geom) AS geojson
      FROM geo_sectors g
      JOIN police_stations s ON g.station_id = s.station_id
      WHERE g.status_flag = 'A'
        ${whereClause}
      ORDER BY g.sector_id ASC
    `;

    const result = await this.db.execute<SectorRow>(sql, binds);
    const features = (result.rows ?? []).map((row) => ({
      type: 'Feature' as const,
      id: Number(row.SECTOR_ID),
      geometry: JSON.parse(row.GEOJSON) as Record<string, unknown>,
      properties: {
        sectorId: Number(row.SECTOR_ID),
        sectorCode: row.SECTOR_CODE,
        sectorName: row.SECTOR_NAME,
        stationId: Number(row.STATION_ID),
        stationCode: row.STATION_CODE,
        stationName: row.STATION_NAME,
        areaSqMeters:
          row.AREA_SQ_METERS !== null ? Number(row.AREA_SQ_METERS) : null,
      },
    }));

    return {
      type: 'FeatureCollection' as const,
      features,
    };
  }

  async listDetectives(rawStationId: string, user: AuthUser): Promise<DetectiveDto[]> {
    const effectiveStationId = this.resolveEffectiveStationId(rawStationId, user);

    const whereClause =
      effectiveStationId !== null ? 'AND o.station_id = :stationId' : '';
    const binds = effectiveStationId !== null ? { stationId: effectiveStationId } : {};

    const sql = `
      SELECT
        o.officer_id,
        o.cip,
        o.first_name,
        o.last_name,
        r.rank_name,
        o.specialty,
        o.station_id,
        pkg_workload_controller.get_active_caseload(o.officer_id) AS active_cases
      FROM police_officers o
      JOIN officer_ranks r ON o.rank_id = r.rank_id
      WHERE o.is_active = 'Y'
        AND o.specialty = 'INVESTIGATION'
        ${whereClause}
      ORDER BY active_cases ASC, r.hierarchy_level DESC, o.last_name ASC
    `;

    const result = await this.db.execute<DetectiveRow>(sql, binds);
    return (result.rows ?? []).map((row) => {
      const activeCases = Number(row.ACTIVE_CASES ?? 0);
      return {
        officerId: Number(row.OFFICER_ID),
        cip: String(row.CIP).trim(),
        name: `${row.FIRST_NAME} ${row.LAST_NAME}`.trim(),
        rank: row.RANK_NAME,
        specialty: row.SPECIALTY,
        stationId: Number(row.STATION_ID),
        activeCases,
        maxAllowedCases: StationsService.MAX_ACTIVE_CASES,
        assignmentStatus:
          activeCases >= StationsService.MAX_ACTIVE_CASES
            ? 'BLOCKED_OVERLOADED'
            : 'AVAILABLE',
      };
    });
  }
}
