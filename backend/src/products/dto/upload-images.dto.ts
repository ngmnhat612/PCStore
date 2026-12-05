import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsNotEmpty, IsOptional, IsString, Min } from 'class-validator';

/** Field text đi kèm multipart/form-data khi upload ảnh sản phẩm. */
export class UploadImagesDto {
    @ApiProperty({ example: 'ASUS ROG Strix G16 2025', description: 'Tên sản phẩm, dùng để tạo slug thư mục' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty({ example: 'Core i9 / RTX 4070 / 16GB / 1TB', description: 'Tên variant, dùng để tạo slug thư mục' })
    @IsString()
    @IsNotEmpty()
    variant_name: string;

    @ApiPropertyOptional({ example: 0, description: 'Số ảnh đã có; ảnh mới được đánh số NN tiếp theo' })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(0)
    start_index?: number;
}
