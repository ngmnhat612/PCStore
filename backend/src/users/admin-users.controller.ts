import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';

import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { AdminUsersService } from './admin-users.service';
import { QueryAdminUsersDto, UpdateAdminUserDto, UpdateBanDto } from './dto/admin-users.dto';

@ApiTags('admin-users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/users')
export class AdminUsersController {
    constructor(private readonly adminUsersService: AdminUsersService) { }

    @Get()
    @ApiOperation({ summary: '[ADMIN] Danh sách người dùng: phân trang, tìm theo email/họ tên' })
    findAll(@Query() query: QueryAdminUsersDto) {
        return this.adminUsersService.findAll(query);
    }

    @Get(':id')
    @ApiOperation({ summary: '[ADMIN] Chi tiết người dùng' })
    findOne(@Param('id') id: string) {
        return this.adminUsersService.findOne(id);
    }

    @Patch(':id')
    @ApiOperation({ summary: '[ADMIN] Cập nhật thông tin người dùng (họ tên, điện thoại, điểm)' })
    updateUser(@Param('id') id: string, @Body() dto: UpdateAdminUserDto) {
        return this.adminUsersService.updateUser(id, dto);
    }

    @Patch(':id/ban')
    @ApiOperation({ summary: '[ADMIN] Khóa/mở khóa tài khoản người dùng' })
    setBan(@Param('id') id: string, @Body() dto: UpdateBanDto) {
        return this.adminUsersService.setBan(id, dto.is_banned);
    }
}