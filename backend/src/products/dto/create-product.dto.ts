import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
    ArrayMinSize, IsArray, IsBoolean, IsInt, IsMongoId, IsNotEmpty,
    IsNumber, IsOptional, IsString, Min, ValidateNested,
} from 'class-validator';

export class CreateVariantDto {
    @ApiProperty({ example: 'ROG-G16-I9-4070' })
    @IsString()
    @IsNotEmpty()
    sku: string;

    @ApiProperty({ example: 'Core i9 / RTX 4070 / 16GB / 1TB' })
    @IsString()
    @IsNotEmpty()
    variant_name: string;

    @ApiPropertyOptional({ example: 'Eclipse Gray' })
    @IsOptional()
    @IsString()
    color?: string;

    @ApiPropertyOptional({ example: '16"' })
    @IsOptional()
    @IsString()
    size?: string;

    @ApiProperty({ example: 45990000 })
    @Type(() => Number)
    @IsNumber()
    @Min(0)
    selling_price: number;

    @ApiPropertyOptional({ example: 42990000, nullable: true, description: 'null hoặc bỏ trống = không giảm giá' })
    @IsOptional()
    @Transform(({ value }) => value === null || value === undefined ? value : Number(value))
    @IsNumber()
    @Min(0)
    discount_price?: number | null;

    @ApiProperty({ example: 15, description: 'Tồn kho riêng của variant' })
    @Type(() => Number)
    @IsInt()
    @Min(0)
    stock_quantity: number;

    @ApiPropertyOptional({ default: true, description: 'false = tạo variant ở trạng thái ẩn' })
    @IsOptional()
    @IsBoolean()
    status?: boolean;
}

export class CreateImageDto {
    @ApiProperty({
        example: 'images/products/asus-rog-strix-g16-2025-core-i9-rtx-4070-16gb-1tb/01-front.jpg',
        description: 'images/products/{slug sản phẩm}-{slug variant_name}/NN-ten-file.ext (hoặc URL http/https)',
    })
    @IsString()
    @IsNotEmpty()
    image_path: string;

    @ApiPropertyOptional({ example: 0, description: 'Bỏ trống = theo thứ tự trong mảng' })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(0)
    sort_order?: number;
}

export class CreateProductDto {
    @ApiProperty({ example: 'ASUS ROG Strix G16 2025' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty({ description: '_id lấy từ GET /api/categories' })
    @IsMongoId()
    category_id: string;

    @ApiProperty({ description: '_id lấy từ GET /api/brands' })
    @IsMongoId()
    brand_id: string;

    @ApiProperty({ description: 'Mô tả, tối thiểu 5 dòng (ngăn cách bằng \\n)' })
    @IsString()
    @IsNotEmpty()
    short_description: string;

    @ApiPropertyOptional({ type: [String], example: ['gaming', 'laptop'] })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    tags?: string[];

    @ApiPropertyOptional({ default: false })
    @IsOptional()
    @IsBoolean()
    is_new?: boolean;

    @ApiPropertyOptional({ default: false })
    @IsOptional()
    @IsBoolean()
    is_best_seller?: boolean;

    @ApiPropertyOptional({ default: true, description: 'false = tạo sản phẩm ở trạng thái ẩn' })
    @IsOptional()
    @IsBoolean()
    status?: boolean;

    @ApiProperty({ type: [CreateVariantDto], description: 'Tối thiểu 2 variants đang bán' })
    @IsArray()
    @ArrayMinSize(2)
    @ValidateNested({ each: true })
    @Type(() => CreateVariantDto)
    variants: CreateVariantDto[];

    @ApiProperty({ type: [CreateImageDto], description: 'Tối thiểu 3 ảnh' })
    @IsArray()
    @ArrayMinSize(3)
    @ValidateNested({ each: true })
    @Type(() => CreateImageDto)
    images: CreateImageDto[];
}
