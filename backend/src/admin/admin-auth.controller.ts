import { Body, Controller, Get, HttpCode, Post, Req, UseGuards } from '@nestjs/common';
import { ApiOperation, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { LoginDto } from '../auth/dto/login.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { AdminAuthService } from './admin-auth.service';
import { JwtPayload } from '../auth/jwt-payload.interface';

@ApiTags('admin-auth')
@Controller('admin/auth')
export class AdminAuthController {
    constructor(private readonly adminAuthService: AdminAuthService) { }

    @Post('login')
    @HttpCode(200)
    @ApiOperation({ summary: '[ADMIN] Đăng nhập admin (collection admins, token role=ADMIN)' })
    login(@Body() dto: LoginDto) {
        return this.adminAuthService.login(dto);
    }

    @Get('me')
    @ApiBearerAuth()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles('ADMIN')
    @ApiOperation({ summary: '[ADMIN] Xác minh phiên: trả payload JWT nếu token hợp lệ và role=ADMIN' })
    me(@Req() req: { user: JwtPayload }) {
        // JwtAuthGuard đã xác minh chữ ký và hạn token
        // RolesGuard đã xác minh role=ADMIN
        // Trả payload an toàn (không có password)
        const { sub, email, role } = req.user;
        return { sub, email, role };
    }
}