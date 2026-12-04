import { IsEmail, IsMongoId, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class GuestLookupOrderDto {
    @ApiProperty({ description: 'ID của đơn hàng' })
    @IsMongoId({ message: 'order_id không hợp lệ' })
    @IsNotEmpty()
    order_id: string;

    @ApiProperty({ description: 'Email đã dùng khi đặt hàng' })
    @IsEmail({}, { message: 'email không hợp lệ' })
    @IsNotEmpty()
    email: string;
}
