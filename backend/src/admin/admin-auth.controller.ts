import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { LoginDto } from '../auth/dto/login.dto';
import { AdminAuthService } from './admin-auth.service';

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
}