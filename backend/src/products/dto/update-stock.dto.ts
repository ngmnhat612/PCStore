import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, Min } from 'class-validator';

export class UpdateStockDto {
    @ApiProperty({ example: 20, description: 'Số lượng tồn kho mới (ghi đè giá trị cũ)' })
    @Type(() => Number)
    @IsInt()
    @Min(0)
    stock_quantity: number;
}
