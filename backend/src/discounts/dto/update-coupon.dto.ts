import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class UpdateCouponDto {
    @ApiPropertyOptional({ example: 15, description: 'Phần trăm giảm, 1–100' })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    discount_percent?: number;

    @ApiPropertyOptional({ example: 5, description: 'Giới hạn dùng, 1–10, không thấp hơn used_count' })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(10)
    max_usage?: number;
}
