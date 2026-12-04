import { Body, Controller, Get, Param, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiHeader, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OptionalJwtGuard } from '../auth/guards/optional-jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import type { JwtPayload } from '../auth/jwt-payload.interface';
import { CreateOrderDto } from './dto/create-order.dto';
import { GuestLookupOrderDto } from './dto/guest-lookup-order.dto';
import { QueryMyOrdersDto } from './dto/query-my-orders.dto';
import { ownerFromRequest } from './owner.util';
import { OrdersService } from './orders.service';

@ApiTags('orders')
@ApiBearerAuth()
@ApiHeader({ name: 'X-Session-Id', required: false, description: 'UUID giỏ khách (chỉ cần khi không gửi items)' })
@UseGuards(OptionalJwtGuard)
@Controller('orders')
export class OrdersController {
    constructor(private readonly ordersService: OrdersService) { }

    @Post()
    @ApiOperation({ summary: 'Đặt hàng (khách hoặc user): trừ tồn kho, dùng mã, dùng/cộng điểm, lưu đơn' })
    create(@Req() req: any, @Body() dto: CreateOrderDto) {
        return this.ordersService.create(ownerFromRequest(req), dto);
    }

    /**
     * Tra cứu đơn hàng cho guest (không cần JWT).
     * Điều kiện: order_id khớp + email (guest_email) khớp.
     * Route này phải đứng TRƯỚC :id để NestJS không hiểu "guest" là param.
     */
    @Post('guest/lookup')
    @ApiOperation({ summary: 'Tra cứu đơn hàng cho khách (không cần đăng nhập)' })
    guestLookup(@Body() dto: GuestLookupOrderDto) {
        return this.ordersService.findByGuest(dto.order_id, dto.email);
    }

    // Guard cấp class (Optional) chạy trước, rồi guard cấp method bắt buộc đăng nhập + role CUSTOMER
    @Get()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('CUSTOMER')
    @ApiOperation({ summary: 'Lịch sử đơn hàng của tôi (cần đăng nhập), phân trang' })
    findMine(@CurrentUser() user: JwtPayload, @Query() query: QueryMyOrdersDto) {
        return this.ordersService.findMine(user.sub, query);
    }

    @Get(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('CUSTOMER')
    @ApiOperation({ summary: 'Chi tiết đơn của tôi (items, shipping, status_history)' })
    findMineById(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
        return this.ordersService.findMineById(user.sub, id);
    }
}