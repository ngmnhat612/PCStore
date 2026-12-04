import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class QueryAdminUsersDto {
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

    @ApiPropertyOptional({ description: 'Tìm theo email hoặc họ tên (không phân biệt hoa thường)' })
    @IsOptional()
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @IsString()
    @MaxLength(100)
    search?: string;
}

export class UpdateBanDto {
    @ApiProperty({ example: true, description: 'true = khóa tài khoản, false = mở khóa' })
    @IsBoolean({ message: 'is_banned phải là true hoặc false' })
    is_banned: boolean;
}

export class UpdateAdminUserDto {
    @ApiPropertyOptional({ example: 'Nguyễn Văn A' })
    @IsOptional()
    @IsString()
    @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
    @MaxLength(100)
    full_name?: string;

    @ApiPropertyOptional({ example: '0901234567', nullable: true })
    @IsOptional()
    @Transform(({ value }) => (value === '' ? null : value))
    phone?: string | null;

    @ApiPropertyOptional({ example: 100, minimum: 0 })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(0)
    loyalty_points?: number;
}