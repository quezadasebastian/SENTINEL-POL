import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'comisaria.callao' })
  @IsString()
  @IsNotEmpty()
  username: string;

  @ApiProperty({ example: 'Sentinel2026!' })
  @IsString()
  @IsNotEmpty()
  password: string;
}
