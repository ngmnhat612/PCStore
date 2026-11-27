import { Body, Controller, Delete, Param, Patch, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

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

    @Patch(':id')
    @ApiOperation({ summary: '[ADMIN] Sửa sản phẩm: thông tin, thêm/sửa/ẩn variant theo _id, tồn kho, ảnh' })
    update(@Param('id') id: string, @Body() dto: UpdateProductDto) {
        return this.productsService.update(id, dto);
    }

    @Delete(':id')
    @ApiOperation({ summary: '[ADMIN] Xóa mềm sản phẩm (status=false); khôi phục bằng PATCH status=true' })
    remove(@Param('id') id: string) {
        return this.productsService.remove(id);
    }
}