import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
    ArrayMinSize, IsArray, IsBoolean, IsInt, IsMongoId, IsNotEmpty,
    IsNumber, IsOptional, IsString, Min, ValidateNested,
} from 'class-validator';
import { CreateImageDto } from './create-product.dto';

export class UpdateVariantDto {
    @ApiPropertyOptional({ description: 'Có _id = sửa variant đó; bỏ trống = thêm variant mới' })
    @IsOptional()
    @IsMongoId()
    _id?: string;

    @ApiPropertyOptional({ example: 'ROG-G16-I9-4070' })
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    sku?: string;

    @ApiPropertyOptional({ example: 'Core i9 / RTX 4070 / 32GB / 1TB' })
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    variant_name?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    color?: string;

    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    size?: string;

    @ApiPropertyOptional({ example: 45990000 })
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(0)
    selling_price?: number;

    @ApiPropertyOptional({ nullable: true, description: 'null = bỏ giảm giá' })
    @IsOptional()
    @Transform(({ value }) => value === null || value === undefined ? value : Number(value))
    @IsNumber()
    @Min(0)
    discount_price?: number | null;

    @ApiPropertyOptional({ example: 20, description: 'Tồn kho mới (ghi đè giá trị cũ)' })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(0)
    stock_quantity?: number;

    @ApiPropertyOptional({ description: 'false = ẩn variant khỏi khách' })
    @IsOptional()
    @IsBoolean()
    status?: boolean;
}

export class UpdateImageDto extends CreateImageDto {
    @ApiPropertyOptional({ nullable: true, description: '_id variant của ảnh này; null/bỏ trống = ảnh chung' })
    @IsOptional()
    @IsMongoId()
    variant_id?: string | null;
}

export class UpdateProductDto {
    @ApiPropertyOptional()
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    name?: string;

    @ApiPropertyOptional({ description: '_id lấy từ GET /api/categories' })
    @IsOptional()
    @IsMongoId()
    category_id?: string;

    @ApiPropertyOptional({ description: '_id lấy từ GET /api/brands' })
    @IsOptional()
    @IsMongoId()
    brand_id?: string;

    @ApiPropertyOptional({ description: 'Tối thiểu 5 dòng (ngăn cách bằng \\n)' })
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    short_description?: string;

    @ApiPropertyOptional({ type: [String] })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    tags?: string[];

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    is_new?: boolean;

    @ApiPropertyOptional()
    @IsOptional()
    @IsBoolean()
    is_best_seller?: boolean;

    @ApiPropertyOptional({ description: 'false = ẩn cả sản phẩm' })
    @IsOptional()
    @IsBoolean()
    status?: boolean;

    @ApiPropertyOptional({ type: [UpdateVariantDto], description: 'Gộp theo _id: có _id = sửa, không có = thêm mới' })
    @IsOptional()
    @IsArray()
    @ArrayMinSize(1)
    @ValidateNested({ each: true })
    @Type(() => UpdateVariantDto)
    variants?: UpdateVariantDto[];

    @ApiPropertyOptional({ type: [UpdateImageDto], description: 'Nếu gửi: thay toàn bộ ảnh, tối thiểu 3' })
    @IsOptional()
    @IsArray()
    @ArrayMinSize(3)
    @ValidateNested({ each: true })
    @Type(() => UpdateImageDto)
    images?: UpdateImageDto[];
}
