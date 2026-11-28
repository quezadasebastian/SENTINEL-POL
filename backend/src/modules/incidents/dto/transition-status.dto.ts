import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class TransitionStatusDto {
  @ApiProperty({
    enum: [
      'PRECINCT_VALIDATED',
      'UNDER_INVESTIGATION',
      'INTERVENTION_SCHEDULED',
      'REFERRED_TO_PROSECUTOR',
      'ARCHIVED_RESOLVED',
    ],
    example: 'PRECINCT_VALIDATED',
  })
  @IsString()
  @IsIn([
    'PRECINCT_VALIDATED',
    'UNDER_INVESTIGATION',
    'INTERVENTION_SCHEDULED',
    'REFERRED_TO_PROSECUTOR',
    'ARCHIVED_RESOLVED',
  ])
  new_status_code: string;

  @ApiProperty({
    example: 'Validado en mesa de guardia tras verificación de evidencia.',
  })
  @IsString()
  @MinLength(5)
  @MaxLength(500)
  justification: string;

  @ApiPropertyOptional({
    example: 'Se dispone patrullaje preventivo en la zona afectada.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  supervisory_notes?: string;
}
