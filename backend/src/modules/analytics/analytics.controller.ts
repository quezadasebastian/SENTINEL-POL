import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthUser } from '../auth/interfaces/auth-user.interface';
import { AnalyticsService } from './analytics.service';

@ApiTags('Analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('syndicates')
  @ApiOperation({
    summary: 'Detect cross-station criminal syndicates via PL/SQL cursor',
  })
  async getSyndicates() {
    return this.analyticsService.detectCrossStationSyndicates();
  }

  @Get('summary')
  @ApiOperation({
    summary: 'Get extortion KPI summary by status, modality, and PEN financial impact',
  })
  @ApiQuery({ name: 'stationId', required: false, example: 'all' })
  async getSummary(
    @CurrentUser() user: AuthUser,
    @Query('stationId') stationId?: string,
  ) {
    return this.analyticsService.getSummary(user, stationId);
  }
}
