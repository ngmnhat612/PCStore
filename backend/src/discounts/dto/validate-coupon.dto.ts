import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsNumber, IsOptional, Matches, Min } from 'class-validator';

export class ValidateCouponDto {
    @ApiProperty({ example: 'SAVE1' })
    @Transform(({ value }) => (typeof value === 'string' ? value.trim().toUpperCase() : value))
    @Matches(/^[A-Z0-9]{5}$/, { message: 'Mã phải đúng 5 ký tự chữ hoặc số' })
    code: string;

    @ApiPropertyOptional({ example: 25000000, description: 'Tạm tính của đơn; nếu gửi sẽ trả thêm số tiền giảm' })
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(0)
    subtotal?: number;
}