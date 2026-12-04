import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, ValidateNested } from 'class-validator';
import { CheckoutPreviewDto } from './checkout-preview.dto';

export class ShippingDto {
    @ApiProperty({ example: 'Nguyễn Văn A' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    recipient_name: string;

    @ApiProperty({ example: '0901234567' })
    @Matches(/^\+?[0-9]{9,12}$/, { message: 'Số điện thoại không hợp lệ' })
    phone: string;

    @ApiProperty({ example: '12 Nguyễn Huệ, Quận 1' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    address_line: string;

    @ApiPropertyOptional({ example: 'TP. Hồ Chí Minh' })
    @IsOptional()
    @IsString()
    @MaxLength(100)
    city?: string;
}

// Kế thừa items?, coupon_code?, points_used? từ CheckoutPreviewDto
export class CreateOrderDto extends CheckoutPreviewDto {
    @ApiProperty({ example: 'khach@example.com', description: 'Email liên hệ / nhận mail xác nhận (cả khách lẫn user)' })
    @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
    @IsEmail()
    email: string;

    @ApiProperty({ type: ShippingDto })
    @ValidateNested()
    @Type(() => ShippingDto)
    shipping: ShippingDto;
}