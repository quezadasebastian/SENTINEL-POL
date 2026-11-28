import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsISO8601,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreatePublicIncidentDto {
  @ApiPropertyOptional({ example: '2026-11-28T10:30:00.000Z' })
  @IsOptional()
  @IsISO8601()
  incidentTimestamp?: string;

  @ApiProperty({
    enum: [
      'BUSINESS_PROTECTION_RACKET',
      'GOTA_A_GOTA_LOAN',
      'PHONE_EXTORTION',
      'TRANSIT_HUB_FEE',
      'EXPLOSIVE_ATTACK',
      'PHYSICAL_HARASSMENT',
    ],
    example: 'BUSINESS_PROTECTION_RACKET',
  })
  @IsString()
  @IsIn([
    'BUSINESS_PROTECTION_RACKET',
    'GOTA_A_GOTA_LOAN',
    'PHONE_EXTORTION',
    'TRANSIT_HUB_FEE',
    'EXPLOSIVE_ATTACK',
    'PHYSICAL_HARASSMENT',
  ])
  modalityCode: string;

  @ApiPropertyOptional({ enum: ['PEN', 'USD', 'EUR'], default: 'PEN' })
  @IsOptional()
  @IsIn(['PEN', 'USD', 'EUR'])
  currencyCode?: 'PEN' | 'USD' | 'EUR' = 'PEN';

  @ApiProperty({ example: 1500 })
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  demandedAmount: number;

  @ApiProperty({
    enum: ['DAILY', 'WEEKLY', 'MONTHLY', 'ONE_TIME'],
    example: 'WEEKLY',
  })
  @IsString()
  @IsIn(['DAILY', 'WEEKLY', 'MONTHLY', 'ONE_TIME'])
  paymentFrequency: 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'ONE_TIME';

  @ApiPropertyOptional({ enum: ['Y', 'N'], default: 'N' })
  @IsOptional()
  @Transform(({ value }) => {
    if (value === true || value === 'true' || value === 'Y' || value === 'y') {
      return 'Y';
    }
    return 'N';
  })
  @IsIn(['Y', 'N'])
  isAnonymous?: 'Y' | 'N' = 'N';

  @ApiPropertyOptional({ example: 'María Elena Quispe' })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  complainantName?: string;

  @ApiPropertyOptional({ example: '42119988' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  complainantDni?: string;

  @ApiPropertyOptional({ example: '987654321' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  complainantPhone?: string;

  @ApiPropertyOptional({ example: 'Los Injertos del Puerto' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  suspectAlias?: string;

  @ApiPropertyOptional({ example: '+51 987 123 456' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  extortionistPhone?: string;

  @ApiPropertyOptional({ example: '987123456 (Yape)' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  digitalWalletTag?: string;

  @ApiProperty({ example: -77.1432 })
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude: number;

  @ApiProperty({ example: -12.0578 })
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude: number;

  @ApiProperty({ example: 'Jr. Miller 342, Callao' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  streetAddress: string;

  @ApiProperty({
    example: 'Sujetos dejaron sobre manila exigiendo cupo semanal bajo amenazas.',
  })
  @IsString()
  @IsNotEmpty()
  narrative: string;
}
