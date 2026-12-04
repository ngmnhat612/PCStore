import { Body, Controller, ForbiddenException, Get, HttpCode, Logger, Post, Query, Req, Res, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';

const GOOGLE_COOKIE = 'g_oauth';
const GOOGLE_COOKIE_PATH = '/api/auth/google';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
    private readonly logger = new Logger(AuthController.name);

    constructor(
        private readonly authService: AuthService,
        private readonly config: ConfigService,
    ) { }

    private frontendUrl() {
        return this.config.get<string>('FRONTEND_URL') ?? 'http://localhost:3000';
    }

    @Post('register')
    @ApiOperation({ summary: 'Đăng ký tài khoản (trả access_token + refresh_token)' })
    register(@Body() dto: RegisterDto) {
        return this.authService.register(dto);
    }

    @Post('login')
    @HttpCode(200)
    @ApiOperation({ summary: 'Đăng nhập (email + mật khẩu), trả access_token + refresh_token' })
    login(@Body() dto: LoginDto) {
        return this.authService.login(dto);
    }

    @Post('refresh')
    @HttpCode(200)
    @ApiOperation({ summary: 'Đổi refresh_token lấy access_token mới (và refresh_token mới)' })
    refresh(@Body() dto: RefreshTokenDto) {
        return this.authService.refresh(dto.refresh_token);
    }

    @Post('logout')
    @HttpCode(200)
    @ApiOperation({ summary: 'Đăng xuất (stateless: FE xóa token)' })
    logout() {
        return this.authService.logout();
    }

    @Post('forgot-password')
    @HttpCode(200)
    @ApiOperation({ summary: 'Quên mật khẩu: gửi link đặt lại qua email (luôn trả thông báo chung)' })
    forgotPassword(@Body() dto: ForgotPasswordDto) {
        return this.authService.forgotPassword(dto.email);
    }

    @Post('reset-password')
    @HttpCode(200)
    @ApiOperation({ summary: 'Đặt lại mật khẩu bằng token trong link email' })
    resetPassword(@Body() dto: ResetPasswordDto) {
        return this.authService.resetPassword(dto.token, dto.new_password);
    }

    @Get('google')
    @ApiOperation({ summary: 'Bắt đầu đăng nhập Google: chuyển hướng sang Google (mở bằng trình duyệt, không gọi bằng fetch)' })
    async google(@Res() res: Response) {
        try {
            const { url, nonce } = await this.authService.googleAuthUrl();
            res.cookie(GOOGLE_COOKIE, nonce, {
                httpOnly: true,
                sameSite: 'lax',
                maxAge: 10 * 60 * 1000,
                path: GOOGLE_COOKIE_PATH,
            });
            return res.redirect(url);
        } catch (err) {
            return res.redirect(`${this.frontendUrl()}/login?error=${this.googleErrorCode(err)}`);
        }
    }

    @Get('google/callback')
    @ApiOperation({ summary: 'Google gọi về sau khi đăng nhập: chuyển hướng về FE kèm token trong phần # của URL' })
    async googleCallback(
        @Req() req: Request,
        @Res() res: Response,
        @Query('code') code?: string,
        @Query('state') state?: string,
        @Query('error') error?: string,
    ) {
        const frontend = this.frontendUrl();
        res.clearCookie(GOOGLE_COOKIE, { path: GOOGLE_COOKIE_PATH });

        if (error || !code || !state) {
            return res.redirect(`${frontend}/login?error=google_cancelled`);
        }
        try {
            const nonce = /(?:^|;\s*)g_oauth=([^;]+)/.exec(req.headers.cookie ?? '')?.[1];
            const auth = await this.authService.googleLogin(code, state, nonce);
            // Token đặt sau dấu # để không bị ghi vào log server / header Referer
            const hash = new URLSearchParams({
                access_token: auth.access_token,
                refresh_token: auth.refresh_token,
            }).toString();
            return res.redirect(`${frontend}/auth/google/callback#${hash}`);
        } catch (err: any) {
            this.logger.warn(`Đăng nhập Google thất bại: ${err?.message}`);
            return res.redirect(`${frontend}/login?error=${this.googleErrorCode(err)}`);
        }
    }

    private googleErrorCode(err: unknown) {
        if (err instanceof ForbiddenException) return 'banned';
        if (err instanceof ServiceUnavailableException) return 'google_not_configured';
        return 'google_failed';
    }
}