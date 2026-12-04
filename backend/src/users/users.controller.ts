import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/jwt-payload.interface';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('CUSTOMER')
@Controller('users/me')
export class UsersController {
    constructor(private readonly usersService: UsersService) { }

    @Get()
    @ApiOperation({ summary: 'Xem thông tin cá nhân (profile)' })
    getProfile(@CurrentUser() user: JwtPayload) {
        return this.usersService.getProfile(user.sub);
    }

    @Patch()
    @ApiOperation({ summary: 'Sửa họ tên, số điện thoại' })
    updateProfile(@CurrentUser() user: JwtPayload, @Body() dto: UpdateProfileDto) {
        return this.usersService.updateProfile(user.sub, dto);
    }

    @Patch('password')
    @ApiOperation({ summary: 'Đổi mật khẩu (cần mật khẩu hiện tại)' })
    changePassword(@CurrentUser() user: JwtPayload, @Body() dto: ChangePasswordDto) {
        return this.usersService.changePassword(user.sub, dto);
    }

    @Get('addresses')
    @ApiOperation({ summary: 'Danh sách địa chỉ giao hàng' })
    listAddresses(@CurrentUser() user: JwtPayload) {
        return this.usersService.listAddresses(user.sub);
    }

    @Post('addresses')
    @ApiOperation({ summary: 'Thêm địa chỉ (địa chỉ đầu tiên tự là mặc định; tối đa 10)' })
    addAddress(@CurrentUser() user: JwtPayload, @Body() dto: CreateAddressDto) {
        return this.usersService.addAddress(user.sub, dto);
    }

    @Patch('addresses/:id')
    @ApiOperation({ summary: 'Sửa địa chỉ / đặt làm mặc định (is_default: true)' })
    updateAddress(@CurrentUser() user: JwtPayload, @Param('id') id: string, @Body() dto: UpdateAddressDto) {
        return this.usersService.updateAddress(user.sub, id, dto);
    }

    @Delete('addresses/:id')
    @ApiOperation({ summary: 'Xóa địa chỉ (xóa mặc định thì địa chỉ còn lại đầu tiên thành mặc định)' })
    removeAddress(@CurrentUser() user: JwtPayload, @Param('id') id: string) {
        return this.usersService.removeAddress(user.sub, id);
    }
}