import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdminStatsService } from './admin-stats.service';
import { QueryAdminStatsDto, QueryRevenueStatsDto } from './dto/admin-stats.dto';

@ApiTags('admin-stats')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/stats')
export class AdminStatsController {
    constructor(private readonly adminStatsService: AdminStatsService) { }

    @Get()
    @ApiOperation({ summary: '[ADMIN] Thống kê dashboard (chỉ đơn Delivered): range=7d|30d|12m' })
    getStats(@Query() query: QueryAdminStatsDto) {
        return this.adminStatsService.getStats(query.range);
    }

    @Get('revenue')
    @ApiOperation({ summary: '[ADMIN] Doanh thu (đơn Delivered) theo day|week|month|quarter|year và khoảng from–to' })
    getRevenue(@Query() query: QueryRevenueStatsDto) {
        return this.adminStatsService.getRevenue(query);
    }
}