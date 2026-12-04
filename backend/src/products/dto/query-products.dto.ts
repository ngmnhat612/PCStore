import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsMongoId, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export enum ProductSort {
    NAME_ASC = 'name_asc',
    NAME_DESC = 'name_desc',
    PRICE_ASC = 'price_asc',
    PRICE_DESC = 'price_desc',
    NEWEST = 'newest',
    BESTSELLER = 'bestseller',
}

export class QueryProductsDto {
    @ApiPropertyOptional({ description: 'Từ khóa (tên, hãng, tags, mô tả ngắn)' })
    @IsOptional()
    @IsString()
    search?: string;

    @ApiPropertyOptional({ description: 'ID danh mục' })
    @IsOptional()
    @IsMongoId()
    category?: string;

    @ApiPropertyOptional({ description: 'Hãng, ví dụ: ASUS' })
    @IsOptional()
    @IsString()
    brand?: string;

    @ApiPropertyOptional({ description: 'Giá tối thiểu' })
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(0)
    priceMin?: number;

    @ApiPropertyOptional({ description: 'Giá tối đa' })
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(0)
    priceMax?: number;

    @ApiPropertyOptional({ description: 'Điểm đánh giá tối thiểu (0-5)' })
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(0)
    @Max(5)
    rating?: number;

    @ApiPropertyOptional({ enum: ProductSort, default: ProductSort.NEWEST })
    @IsOptional()
    @IsEnum(ProductSort)
    sort?: ProductSort;

    @ApiPropertyOptional({ default: 1 })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    page?: number;

    @ApiPropertyOptional({ default: 12 })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100)
    limit?: number;
}