import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsString } from 'class-validator';

export class UploadEvidenceDto {
  @ApiProperty({
    enum: [
      'AUDIO_RECORDING',
      'CHAT_SCREENSHOT',
      'CCTV_FOOTAGE',
      'VOUCHER_IMAGE',
      'BALLISTIC_REPORT',
    ],
    example: 'CHAT_SCREENSHOT',
  })
  @IsString()
  @IsIn([
    'AUDIO_RECORDING',
    'CHAT_SCREENSHOT',
    'CCTV_FOOTAGE',
    'VOUCHER_IMAGE',
    'BALLISTIC_REPORT',
  ])
  typeCode: string;
}
