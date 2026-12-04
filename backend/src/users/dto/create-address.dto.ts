import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, Matches } from 'class-validator';

export class CreateAddressDto {
    @ApiProperty({ example: 'Nguyễn Văn Test' })
    @IsString()
    @IsNotEmpty()
    recipient_name: string;

    @ApiProperty({ example: '0901234567' })
    @Matches(/^[0-9+\s-]{9,15}$/, { message: 'Số điện thoại không hợp lệ' })
    phone: string;

    @ApiProperty({ example: '456 Lê Lợi' })
    @IsString()
    @IsNotEmpty()
    address_line: string;

    @ApiProperty({ example: 'TP. Hồ Chí Minh' })
    @IsString()
    @IsNotEmpty()
    city: string;

    @ApiPropertyOptional({ default: false, description: 'Địa chỉ đầu tiên luôn tự thành mặc định' })
    @IsOptional()
    @IsBoolean()
    is_default?: boolean;
}