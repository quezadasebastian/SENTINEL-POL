import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthUser } from '../auth/interfaces/auth-user.interface';
import { DetectiveDto, StationDto, StationsService } from './stations.service';

@ApiTags('Stations')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('stations')
export class StationsController {
  constructor(private readonly stationsService: StationsService) {}

  @Get()
  @ApiOperation({ summary: 'List all active police stations with HQ coordinates' })
  async listStations(): Promise<StationDto[]> {
    return this.stationsService.listStations();
  }

  @Get(':stationId/sectors')
  @ApiOperation({ summary: 'Get jurisdictional sectors as GeoJSON FeatureCollection' })
  @ApiParam({ name: 'stationId', example: '5' })
  async getSectors(
    @Param('stationId') stationId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.stationsService.getSectorsGeoJson(stationId, user);
  }

  @Get(':stationId/detectives')
  @ApiOperation({
    summary: 'List station detectives with live Oracle PL/SQL active caseload',
  })
  @ApiParam({ name: 'stationId', example: '5' })
  async listDetectives(
    @Param('stationId') stationId: string,
    @CurrentUser() user: AuthUser,
  ): Promise<DetectiveDto[]> {
    return this.stationsService.listDetectives(stationId, user);
  }
}
