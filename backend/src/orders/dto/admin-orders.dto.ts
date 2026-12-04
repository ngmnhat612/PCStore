import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsDateString, IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

export class QueryAdminOrdersDto {
    @ApiPropertyOptional({ default: 1 })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page?: number;

    @ApiPropertyOptional({ default: 10, maximum: 100 })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    limit?: number;

    @ApiPropertyOptional({ description: '1=Pending, 2=Confirmed, 3=Shipping, 4=Delivered', enum: [1, 2, 3, 4] })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @IsIn([1, 2, 3, 4])
    status?: number;

    @ApiPropertyOptional({ example: '2026-12-01', description: 'Từ ngày (UTC, gồm cả ngày này)' })
    @IsOptional()
    @IsDateString()
    from?: string;

    @ApiPropertyOptional({ example: '2026-12-05', description: 'Đến ngày (UTC, gồm cả ngày này)' })
    @IsOptional()
    @IsDateString()
    to?: string;
}

export class UpdateOrderStatusDto {
    @ApiProperty({ example: 2, enum: [2, 3, 4], description: 'Chỉ được tiến lên đúng 1 bước: 1→2→3→4' })
    @Type(() => Number)
    @IsInt()
    @IsIn([2, 3, 4])
    status: number;
}