import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsPositive } from 'class-validator';

export class AssignDetectiveDto {
  @ApiProperty({ example: 11 })
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  officer_id: number;

  @ApiPropertyOptional({
    enum: ['LEAD_INVESTIGATOR', 'SUPPORT_OFFICER'],
    default: 'LEAD_INVESTIGATOR',
  })
  @IsOptional()
  @IsIn(['LEAD_INVESTIGATOR', 'SUPPORT_OFFICER'])
  role_code?: 'LEAD_INVESTIGATOR' | 'SUPPORT_OFFICER' = 'LEAD_INVESTIGATOR';
}
