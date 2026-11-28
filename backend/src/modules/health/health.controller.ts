import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { DatabaseService } from '../../config/database.service';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly db: DatabaseService) {}

  @Get()
  @ApiOperation({ summary: 'Check API and Oracle 23ai Thin Mode connectivity' })
  async checkHealth() {
    const oracleConnected = await this.db.ping();
    return {
      status: 'ok',
      oracle: oracleConnected ? 'connected' : 'connecting',
      timestamp: new Date().toISOString(),
    };
  }
}
