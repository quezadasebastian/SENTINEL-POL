import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpException,
  HttpStatus,
  Param,
  Post,
  Req,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { memoryStorage } from 'multer';
import { RedisService } from '../../config/redis.service';
import { CreatePublicIncidentDto } from './dto/create-public-incident.dto';
import { UploadEvidenceDto } from './dto/upload-evidence.dto';
import { IncidentsService } from './incidents.service';

@ApiTags('Public Citizen Portal')
@Controller('public/incidents')
export class PublicIncidentsController {
  constructor(
    private readonly incidentsService: IncidentsService,
    private readonly redisService: RedisService,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Submit citizen extortion report with automatic Point-in-Polygon routing',
  })
  async createPublicIncident(
    @Body() dto: CreatePublicIncidentDto,
    @Req() req: Request,
  ) {
    const clientIp =
      (req.headers['x-forwarded-for'] as string | undefined)?.split(',')[0]?.trim() ||
      req.ip ||
      'unknown';

    const rate = await this.redisService.checkRateLimit(
      `rl:public_incident:${clientIp}`,
      15,
      60,
    );

    if (!rate.allowed) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          error: 'Too Many Requests',
          message: `Rate limit exceeded. Retry in ${rate.resetInSeconds} seconds.`,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return this.incidentsService.registerPublicIncident(dto);
  }

  @Post(':trackingCode/evidence')
  @HttpCode(HttpStatus.CREATED)
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Upload multimedia forensic evidence to MinIO and register SHA-256 in Oracle',
  })
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: 25 * 1024 * 1024 },
    }),
  )
  async uploadEvidence(
    @Param('trackingCode') trackingCode: string,
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: UploadEvidenceDto,
  ) {
    return this.incidentsService.uploadPublicEvidence(trackingCode, file, dto);
  }

  @Get('track/:trackingCode')
  @ApiOperation({
    summary: 'Track citizen report lifecycle status without exposing PII',
  })
  async trackIncident(@Param('trackingCode') trackingCode: string) {
    return this.incidentsService.trackPublicIncident(trackingCode);
  }
}
