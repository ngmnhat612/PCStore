import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsInt, IsOptional, Matches, Max, Min } from 'class-validator';

export class CreateCouponDto {
    @ApiPropertyOptional({ example: 'ABC12', description: 'Đúng 5 ký tự chữ-số. Bỏ trống = server tự sinh' })
    @IsOptional()
    @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
    @Matches(/^[A-Z0-9]{5}$/, { message: 'Mã phải đúng 5 ký tự chữ hoặc số' })
    code?: string;

    @ApiProperty({ example: 10, description: 'Phần trăm giảm, 1 đến 100' })
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    discount_percent: number;

    @ApiProperty({ example: 10, description: 'Số lượt dùng tối đa, 1 đến 10' })
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(10, { message: 'Tối đa 10 lượt dùng' })
    max_usage: number;
}