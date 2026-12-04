import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdminOrdersService } from './admin-orders.service';
import { QueryAdminOrdersDto, UpdateOrderStatusDto } from './dto/admin-orders.dto';

@ApiTags('admin-orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/orders')
export class AdminOrdersController {
    constructor(private readonly adminOrdersService: AdminOrdersService) { }

    @Get()
    @ApiOperation({ summary: '[ADMIN] Danh sách đơn: phân trang, lọc status và khoảng thời gian (from, to)' })
    findAll(@Query() query: QueryAdminOrdersDto) {
        return this.adminOrdersService.findAll(query);
    }

    @Get(':id')
    @ApiOperation({ summary: '[ADMIN] Chi tiết đơn (items, shipping, status_history)' })
    findOne(@Param('id') id: string) {
        return this.adminOrdersService.findOne(id);
    }

    @Patch(':id/status')
    @ApiOperation({ summary: '[ADMIN] Đổi trạng thái đơn, chỉ tiến 1 bước: Pending → Confirmed → Shipping → Delivered' })
    updateStatus(@Param('id') id: string, @Body() dto: UpdateOrderStatusDto) {
        return this.adminOrdersService.updateStatus(id, dto.status);
    }
}