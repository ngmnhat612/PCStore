import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { DiscountsService } from './discounts.service';
import { CreateCouponDto } from './dto/create-coupon.dto';
import { QueryCouponsDto } from './dto/query-coupons.dto';

@ApiTags('admin-discounts')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/discounts')
export class AdminDiscountsController {
    constructor(private readonly discountsService: DiscountsService) { }

    @Post()
    @ApiOperation({ summary: '[ADMIN] Tạo mã giảm giá (5 ký tự chữ-số, tối đa 10 lượt; bỏ trống code = tự sinh)' })
    create(@Body() dto: CreateCouponDto) {
        return this.discountsService.create(dto);
    }

    @Get()
    @ApiOperation({ summary: '[ADMIN] Danh sách mã + theo dõi lượt dùng (used_count, remaining_usage), có phân trang' })
    findAll(@Query() query: QueryCouponsDto) {
        return this.discountsService.findAll(query);
    }
}