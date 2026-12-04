import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { AdminDiscountsService } from './admin-discounts.service';
import { CreateCouponDto } from './dto/create-coupon.dto';
import { UpdateCouponDto } from './dto/update-coupon.dto';
import { QueryCouponsDto } from './dto/query-coupons.dto';

@ApiTags('admin-discounts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/discounts')
export class AdminDiscountsController {
    constructor(private readonly adminDiscountsService: AdminDiscountsService) {}

    @Get()
    @ApiOperation({ summary: '[ADMIN] Danh sách mã + used_count + remaining_usage' })
    findAll(@Query() query: QueryCouponsDto) {
        return this.adminDiscountsService.findAll(query);
    }

    @Post()
    @ApiOperation({ summary: '[ADMIN] Tạo mã giảm giá (5 ký tự; bỏ trống = tự sinh)' })
    create(@Body() dto: CreateCouponDto) {
        return this.adminDiscountsService.create(dto);
    }

    @Get(':id/orders')
    @ApiOperation({ summary: '[ADMIN] Danh sách đơn đã sử dụng mã' })
    findOrders(
        @Param('id') id: string,
        @Query('page') page?: string,
        @Query('limit') limit?: string,
    ) {
        return this.adminDiscountsService.findOrders(id, Number(page) || 1, Number(limit) || 10);
    }

    @Patch(':id')
    @ApiOperation({ summary: '[ADMIN] Sửa discount_percent và max_usage' })
    update(@Param('id') id: string, @Body() dto: UpdateCouponDto) {
        return this.adminDiscountsService.update(id, dto);
    }

    @Delete(':id')
    @ApiOperation({ summary: '[ADMIN] Xóa mã (chỉ khi used_count = 0)' })
    remove(@Param('id') id: string) {
        return this.adminDiscountsService.remove(id);
    }
}
