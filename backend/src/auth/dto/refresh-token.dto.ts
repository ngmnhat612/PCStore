import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class RefreshTokenDto {
    @ApiProperty({ description: 'refresh_token nhận được khi login/register/refresh' })
    @IsString()
    @IsNotEmpty()
    refresh_token: string;
}