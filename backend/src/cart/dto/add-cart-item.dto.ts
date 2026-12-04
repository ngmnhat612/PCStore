import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsMongoId, Max, Min } from 'class-validator';

export class AddCartItemDto {
    @ApiProperty({ description: '_id của variant (lấy từ GET /api/products/:id)' })
    @IsMongoId()
    variant_id: string;

    @ApiProperty({ example: 1, description: '1 đến 99; cộng dồn nếu variant đã có trong giỏ' })
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(99)
    quantity: number;
}