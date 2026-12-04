import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';

export class UpdateProfileDto {
    @ApiPropertyOptional({ example: 'Nguyễn Văn A' })
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    full_name?: string;

    @ApiPropertyOptional({ example: '0901234567' })
    @IsOptional()
    @Matches(/^[0-9+\s-]{9,15}$/, { message: 'Số điện thoại không hợp lệ' })
    phone?: string;
}