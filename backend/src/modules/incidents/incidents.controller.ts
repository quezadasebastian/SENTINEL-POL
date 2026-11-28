import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Res,
  StreamableFile,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthUser } from '../auth/interfaces/auth-user.interface';
import { AssignDetectiveDto } from './dto/assign-detective.dto';
import { TransitionStatusDto } from './dto/transition-status.dto';
import { IncidentsService } from './incidents.service';

@ApiTags('Incidents & Evidence (Precinct)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class IncidentsController {
  constructor(private readonly incidentsService: IncidentsService) {}

  @Get('stations/:stationId/incidents')
  @ApiOperation({
    summary: 'Get extortion incidents for station as full GeoJSON FeatureCollection',
  })
  @ApiParam({ name: 'stationId', example: '5' })
  async getStationIncidents(
    @Param('stationId') stationId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.incidentsService.getStationIncidentsGeoJson(stationId, user);
  }

  @Post('incidents/:id/status')
  @ApiOperation({
    summary: 'Transition incident lifecycle status via PKG_LIFECYCLE_GUARD',
  })
  async transitionStatus(
    @Param('id', ParseIntPipe) incidentId: number,
    @Body() dto: TransitionStatusDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.incidentsService.transitionStatus(incidentId, dto, user);
  }

  @Post('incidents/:id/assignments')
  @ApiOperation({
    summary: 'Assign detective to incident via PKG_WORKLOAD_CONTROLLER (max 5 cases)',
  })
  async assignDetective(
    @Param('id', ParseIntPipe) incidentId: number,
    @Body() dto: AssignDetectiveDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.incidentsService.assignDetective(incidentId, dto, user);
  }

  @Get('evidence/:evidenceId/stream')
  @ApiOperation({ summary: 'Stream sealed digital evidence binary from MinIO' })
  async streamEvidence(
    @Param('evidenceId', ParseIntPipe) evidenceId: number,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const evidence = await this.incidentsService.getEvidenceStream(evidenceId);
    res.set({
      'Content-Type': evidence.mimeType,
      'Content-Disposition': `inline; filename="${evidence.fileName}"`,
      'X-Evidence-SHA256': evidence.sha256,
    });
    return new StreamableFile(evidence.stream);
  }
}
