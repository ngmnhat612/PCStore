import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';

export class UpdateAddressDto {
    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    recipient_name?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @Matches(/^[0-9+\s-]{9,15}$/, { message: 'Số điện thoại không hợp lệ' })
    phone?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    address_line?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    city?: string;

    @ApiPropertyOptional({ description: 'true = đặt làm mặc định (địa chỉ mặc định cũ tự bỏ cờ)' })
    @IsOptional()
    @IsBoolean()
    is_default?: boolean;
}