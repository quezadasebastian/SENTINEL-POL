export type AppRole =
  | 'PRECINCT_DESK'
  | 'LEAD_INVESTIGATOR'
  | 'STATION_COMMANDER'
  | 'DIVPOL_ADMIN';

export interface AuthUser {
  officerId: number;
  cip: string;
  username: string;
  fullName: string;
  rank: string;
  appRole: AppRole;
  stationId: number;
  stationCode: string;
  stationName: string;
  hqCoordinates: [number, number] | null;
  unitId: number;
  unitName: string;
}

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}
