import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';

// TODO Ngày 3: gắn @UseGuards(JwtAuthGuard, RolesGuard) + @Roles('ADMIN') cho cả controller
@ApiTags('admin-products')
@Controller('admin/products')
export class AdminProductsController {
    constructor(private readonly productsService: ProductsService) { }

    @Post()
    @ApiOperation({ summary: '[ADMIN] Tạo sản phẩm (≥2 variants, ≥3 ảnh, mô tả ≥5 dòng)' })
    create(@Body() dto: CreateProductDto) {
        return this.productsService.create(dto);
    }
}