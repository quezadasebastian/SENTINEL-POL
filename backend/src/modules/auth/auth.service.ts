import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { DatabaseService } from '../../config/database.service';
import { LoginDto } from './dto/login.dto';
import { AppRole, AuthUser, LoginResponse } from './interfaces/auth-user.interface';

interface OfficerAccountRow {
  ACCOUNT_ID: number;
  OFFICER_ID: number;
  USERNAME: string;
  PASSWORD_HASH: string;
  APP_ROLE: AppRole;
  IS_LOCKED: string;
  CIP: string;
  FIRST_NAME: string;
  LAST_NAME: string;
  IS_ACTIVE: string;
  RANK_NAME: string;
  STATION_ID: number;
  STATION_CODE: string;
  STATION_NAME: string;
  HQ_LON: number | null;
  HQ_LAT: number | null;
  UNIT_ID: number;
  UNIT_NAME: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DatabaseService,
    private readonly jwtService: JwtService,
  ) {}

  private mapRowToAuthUser(row: OfficerAccountRow): AuthUser {
    const hqCoordinates: [number, number] | null =
      row.HQ_LON !== null && row.HQ_LAT !== null
        ? [Number(row.HQ_LON), Number(row.HQ_LAT)]
        : null;

    return {
      officerId: Number(row.OFFICER_ID),
      cip: String(row.CIP).trim(),
      username: row.USERNAME,
      fullName: `${row.FIRST_NAME} ${row.LAST_NAME}`.trim(),
      rank: row.RANK_NAME,
      appRole: row.APP_ROLE,
      stationId: Number(row.STATION_ID),
      stationCode: row.STATION_CODE,
      stationName: row.STATION_NAME,
      hqCoordinates,
      unitId: Number(row.UNIT_ID),
      unitName: row.UNIT_NAME,
    };
  }

  async login(dto: LoginDto): Promise<LoginResponse> {
    const sql = `
      SELECT
        a.account_id,
        a.officer_id,
        a.username,
        a.password_hash,
        a.app_role,
        a.is_locked,
        o.cip,
        o.first_name,
        o.last_name,
        o.is_active,
        r.rank_name,
        s.station_id,
        s.station_code,
        s.station_name,
        s.hq_location_geom.SDO_POINT.X AS hq_lon,
        s.hq_location_geom.SDO_POINT.Y AS hq_lat,
        u.unit_id,
        u.unit_name
      FROM officer_auth_accounts a
      JOIN police_officers o ON a.officer_id = o.officer_id
      JOIN officer_ranks r ON o.rank_id = r.rank_id
      JOIN police_stations s ON o.station_id = s.station_id
      JOIN divpol_units u ON s.unit_id = u.unit_id
      WHERE LOWER(a.username) = LOWER(:username)
    `;

    const result = await this.db.execute<OfficerAccountRow>(sql, {
      username: dto.username.trim(),
    });

    const row = result.rows?.[0];
    if (!row) {
      throw new UnauthorizedException('Invalid police credentials.');
    }

    if (row.IS_LOCKED === 'Y') {
      throw new UnauthorizedException('Account is locked. Contact DIVPOL administrator.');
    }

    if (row.IS_ACTIVE !== 'Y') {
      throw new UnauthorizedException('Police officer profile is inactive.');
    }

    const passwordValid = await bcrypt.compare(dto.password, row.PASSWORD_HASH);
    if (!passwordValid) {
      await this.db
        .execute(
          `UPDATE officer_auth_accounts
           SET failed_attempts = failed_attempts + 1
           WHERE account_id = :accountId`,
          { accountId: row.ACCOUNT_ID },
        )
        .catch(() => undefined);
      throw new UnauthorizedException('Invalid police credentials.');
    }

    await this.db.execute(
      `UPDATE officer_auth_accounts
       SET last_login_timestamp = SYSTIMESTAMP,
           failed_attempts = 0
       WHERE account_id = :accountId`,
      { accountId: row.ACCOUNT_ID },
    );

    const user = this.mapRowToAuthUser(row);
    const accessToken = await this.jwtService.signAsync(user);

    return { accessToken, user };
  }

  async getMe(officerId: number): Promise<{ user: AuthUser }> {
    const sql = `
      SELECT
        a.account_id,
        a.officer_id,
        a.username,
        a.password_hash,
        a.app_role,
        a.is_locked,
        o.cip,
        o.first_name,
        o.last_name,
        o.is_active,
        r.rank_name,
        s.station_id,
        s.station_code,
        s.station_name,
        s.hq_location_geom.SDO_POINT.X AS hq_lon,
        s.hq_location_geom.SDO_POINT.Y AS hq_lat,
        u.unit_id,
        u.unit_name
      FROM officer_auth_accounts a
      JOIN police_officers o ON a.officer_id = o.officer_id
      JOIN officer_ranks r ON o.rank_id = r.rank_id
      JOIN police_stations s ON o.station_id = s.station_id
      JOIN divpol_units u ON s.unit_id = u.unit_id
      WHERE a.officer_id = :officerId
    `;

    const result = await this.db.execute<OfficerAccountRow>(sql, { officerId });
    const row = result.rows?.[0];
    if (!row) {
      throw new UnauthorizedException('Officer account not found.');
    }

    return { user: this.mapRowToAuthUser(row) };
  }
}
