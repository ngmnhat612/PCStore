import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ProductsService } from './products.service';
import { QueryProductsDto } from './dto/query-products.dto';
import { LimitQueryDto } from './dto/limit-query.dto';

@ApiTags('products')
@Controller('products')
export class ProductsController {
    constructor(private readonly productsService: ProductsService) { }

    @Get()
    @ApiOperation({ summary: 'Danh sách sản phẩm: tìm kiếm, lọc, sắp xếp, phân trang' })
    findAll(@Query() query: QueryProductsDto) {
        return this.productsService.findAll(query);
    }

    // Route cố định (new, best-sellers) PHẢI đứng trước ':id'
    @Get('new')
    @ApiOperation({ summary: 'Sản phẩm mới (is_new = true)' })
    findNew(@Query() query: LimitQueryDto) {
        return this.productsService.findNew(query.limit);
    }

    @Get('best-sellers')
    @ApiOperation({ summary: 'Sản phẩm bán chạy (is_best_seller = true)' })
    findBestSellers(@Query() query: LimitQueryDto) {
        return this.productsService.findBestSellers(query.limit);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Chi tiết sản phẩm kèm variants' })
    findOne(@Param('id') id: string) {
        return this.productsService.findOne(id);
    }
}