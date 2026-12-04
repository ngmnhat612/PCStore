import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsInt, IsMongoId, IsOptional, Matches, Max, Min, ValidateNested } from 'class-validator';

export class CheckoutItemDto {
    @ApiPropertyOptional({ example: '665f1c2e8b3a4d0012345678' })
    @IsMongoId()
    variant_id: string;

    @ApiPropertyOptional({ example: 1 })
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(99)
    quantity: number;
}

export class CheckoutPreviewDto {
    @ApiPropertyOptional({
        type: [CheckoutItemDto],
        description: 'Không gửi thì backend đọc giỏ (Bearer hoặc X-Session-Id)',
    })
    @IsOptional()
    @IsArray()
    @ArrayMaxSize(50)
    @ValidateNested({ each: true })
    @Type(() => CheckoutItemDto)
    items?: CheckoutItemDto[];

    @ApiPropertyOptional({ example: 'SAVE1', description: 'Chuỗi rỗng được coi là không dùng mã' })
    @Transform(({ value }) => {
        if (typeof value !== 'string') return value;
        const v = value.trim().toUpperCase();
        return v === '' ? undefined : v;
    })
    @IsOptional()
    @Matches(/^[A-Z0-9]{5}$/, { message: 'Mã phải đúng 5 ký tự chữ hoặc số' })
    coupon_code?: string;

    @ApiPropertyOptional({ example: 0, description: 'Số điểm muốn dùng (1 điểm = 1.000đ), chỉ cho user đăng nhập' })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(0)
    points_used?: number;
}