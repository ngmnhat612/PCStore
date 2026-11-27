import { Body, Controller, Delete, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@ApiTags('admin-products')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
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