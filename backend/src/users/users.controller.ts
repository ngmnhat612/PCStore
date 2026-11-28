import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { JwtPayload } from '../auth/jwt-payload.interface';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';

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
}