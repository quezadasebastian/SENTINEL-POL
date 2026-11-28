import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { AuthUser } from '../interfaces/auth-user.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(configService: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>(
        'JWT_SECRET',
        'sentinel-pol-dev-jwt-secret-2026',
      ),
    });
  }

  validate(payload: AuthUser): AuthUser {
    if (!payload || !payload.officerId || !payload.username) {
      throw new UnauthorizedException('Invalid JWT payload.');
    }
    return {
      officerId: payload.officerId,
      cip: payload.cip,
      username: payload.username,
      fullName: payload.fullName,
      rank: payload.rank,
      appRole: payload.appRole,
      stationId: payload.stationId,
      stationCode: payload.stationCode,
      stationName: payload.stationName,
      hqCoordinates: payload.hqCoordinates,
      unitId: payload.unitId,
      unitName: payload.unitName,
    };
  }
}
