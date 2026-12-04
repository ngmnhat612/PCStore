import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Post,
    Query,
    UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { AdminProductsService } from './admin-products.service';

@ApiTags('admin-products')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/products')
export class AdminProductsController {
    constructor(private readonly adminProductsService: AdminProductsService) { }

    @Get()
    @ApiOperation({ summary: '[ADMIN] Danh sách sản phẩm, bao gồm cả sản phẩm đã ẩn' })
    @ApiQuery({ name: 'search', required: false, description: 'Tìm theo tên, thương hiệu hoặc danh mục' })
    @ApiQuery({ name: 'page', required: false, example: 1 })
    @ApiQuery({ name: 'limit', required: false, example: 20 })
    findAll(
        @Query('search') search?: string,
        @Query('page') page?: string,
        @Query('limit') limit?: string,
    ) {
        return this.adminProductsService.findAll({ search, page, limit });
    }

    @Get(':id')
    @ApiOperation({ summary: '[ADMIN] Chi tiết sản phẩm, gồm brand, category, variants và images' })
    findOne(@Param('id') id: string) {
        return this.adminProductsService.findOne(id);
    }

    @Post()
    @ApiOperation({ summary: '[ADMIN] Tạo sản phẩm (ít nhất 2 variants đang bán, 3 ảnh, mô tả 5 dòng)' })
    create(@Body() dto: CreateProductDto) {
        return this.adminProductsService.create(dto);
    }

    @Patch(':id')
    @ApiOperation({ summary: '[ADMIN] Sửa sản phẩm, merge variant theo _id và thay ảnh khi gửi images' })
    update(@Param('id') id: string, @Body() dto: UpdateProductDto) {
        return this.adminProductsService.update(id, dto);
    }

    @Delete(':id')
    @ApiOperation({ summary: '[ADMIN] Xóa mềm sản phẩm (status=false)' })
    remove(@Param('id') id: string) {
        return this.adminProductsService.remove(id);
    }
}
