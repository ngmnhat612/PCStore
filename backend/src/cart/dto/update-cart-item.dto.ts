import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';

export class UpdateCartItemDto {
    @ApiProperty({ example: 2, description: 'Số lượng mới (ghi đè), 1 đến 99. Muốn bỏ hẳn thì dùng DELETE' })
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(99)
    quantity: number;
}