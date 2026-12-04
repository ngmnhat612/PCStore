import { BadRequestException, ConflictException, ForbiddenException, Injectable, Logger, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomBytes } from 'crypto';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { isMongoId } from 'class-validator';
import { MailService } from '../mail/mail.service';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './jwt-payload.interface';
import { UserDocument } from '../users/schemas/user.schema';

const BCRYPT_ROUNDS = 10; // khớp seed.ts của C

@Injectable()
export class AuthService {
    constructor(
        private readonly usersService: UsersService,
        private readonly jwtService: JwtService,
        private readonly config: ConfigService,
        private readonly mailService: MailService,
    ) { }

    private readonly logger = new Logger(AuthService.name);

    async register(dto: RegisterDto) {
        if (await this.usersService.findByEmail(dto.email)) {
            throw new ConflictException('Email đã được sử dụng');
        }

        const password = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
        try {
            const user = await this.usersService.create({
                email: dto.email,
                full_name: dto.full_name.trim(),
                phone: dto.phone ?? null,
                password,
                provider: 'local',
                account_source: 1,
            });
            return this.buildAuthResponse(user);
        } catch (err: any) {
            // 11000 = trùng email do 2 request cùng lúc
            if (err?.code === 11000) throw new ConflictException('Email đã được sử dụng');
            throw err;
        }
    }

    async login(dto: LoginDto) {
        const user = await this.usersService.findByEmail(dto.email, true);
        // Cùng một thông báo cho "không có email" và "sai mật khẩu"
        const invalid = new UnauthorizedException('Email hoặc mật khẩu không đúng');
        if (!user || !user.password) throw invalid;
        if (!(await bcrypt.compare(dto.password, user.password))) throw invalid;
        if (user.is_banned) throw new ForbiddenException('Tài khoản đã bị khóa');

        return this.buildAuthResponse(user);
    }

    async refresh(refreshToken: string) {
        let payload: JwtPayload & { type?: string };
        try {
            payload = await this.jwtService.verifyAsync(refreshToken, {
                secret: this.config.get<string>('JWT_REFRESH_SECRET'),
                algorithms: ['HS256'],
            });
        } catch (err: any) {
            throw new UnauthorizedException('Refresh token không hợp lệ hoặc đã hết hạn');
        }
        if (payload.type !== 'refresh' || payload.role !== 'CUSTOMER') {
            throw new UnauthorizedException('Refresh token không hợp lệ');
        }

        // Tải lại user: bị xóa hoặc bị ban thì không cấp token mới
        const user = await this.usersService.findById(payload.sub);
        if (!user) throw new UnauthorizedException('Tài khoản không tồn tại');
        if (user.is_banned) throw new ForbiddenException('Tài khoản đã bị khóa');

        return this.buildAuthResponse(user);
    }

    // Stateless: server không lưu refresh token, FE tự xóa token. Xem mục Hạn chế trong báo cáo.
    logout() {
        return { message: 'Đăng xuất thành công' };
    }

    // Secret của link đặt lại mật khẩu có kèm hash mật khẩu hiện tại: đổi mật khẩu xong thì link cũ hết hiệu lực
    private resetSecret(passwordHash: string) {
        return `${this.config.get<string>('JWT_SECRET')}:reset:${passwordHash}`;
    }

    async forgotPassword(email: string) {
        const generic = { message: 'Nếu email tồn tại, chúng tôi đã gửi link đặt lại mật khẩu' };

        const user = await this.usersService.findByEmail(email, true);
        // Không báo lỗi cho email không tồn tại / tài khoản Google / bị ban (tránh lộ tài khoản)
        if (!user || !user.password || user.is_banned) return generic;

        const token = await this.jwtService.signAsync(
            { sub: String(user._id), type: 'reset' },
            { secret: this.resetSecret(user.password), expiresIn: '15m' },
        );
        const frontend = this.config.get<string>('FRONTEND_URL') ?? 'http://localhost:3000';
        const link = `${frontend}/reset-password?token=${token}`;

        try {
            await this.mailService.sendPasswordReset(user.email, user.full_name, link);
        } catch (err: any) {
            // Vẫn trả thông báo chung; lỗi SMTP chỉ ghi log
            this.logger.error(`Gửi mail đặt lại mật khẩu thất bại: ${err?.message}`);
        }
        return generic;
    }

    async resetPassword(token: string, newPassword: string) {
        const invalid = new BadRequestException('Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn');

        // Đọc sub (chưa tin cậy) để tìm user và lấy hash dựng secret; chữ ký được verify ngay sau đó
        let decoded: { sub?: string; type?: string } | null = null;
        try {
            decoded = this.jwtService.decode(token) as { sub?: string; type?: string } | null;
        } catch {
            throw invalid; // payload hỏng, không phải JSON hợp lệ
        }
        if (!decoded?.sub || decoded.type !== 'reset' || !isMongoId(decoded.sub)) throw invalid;

        const user = await this.usersService.findByIdWithPassword(decoded.sub);
        if (!user || !user.password || user.is_banned) throw invalid;

        try {
            await this.jwtService.verifyAsync(token, {
                secret: this.resetSecret(user.password),
                algorithms: ['HS256'],
            });
        } catch {
            throw invalid;
        }

        user.password = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
        await user.save();
        return { message: 'Đặt lại mật khẩu thành công' };
    }

    // ===== Đăng nhập Google (OAuth2 Authorization Code, stateless) =====

    private googleConfig() {
        const clientId = this.config.get<string>('GOOGLE_CLIENT_ID');
        const clientSecret = this.config.get<string>('GOOGLE_CLIENT_SECRET');
        const redirectUri = this.config.get<string>('GOOGLE_CALLBACK_URL');
        if (!clientId || !clientSecret || !redirectUri) {
            throw new ServiceUnavailableException('Đăng nhập Google chưa được cấu hình');
        }
        return { clientId, clientSecret, redirectUri };
    }

    private oauthStateSecret() {
        return `${this.config.get<string>('JWT_SECRET')}:oauth-state`;
    }

    // Tạo URL chuyển sang Google; nonce được controller đặt vào cookie để đối chiếu ở callback
    async googleAuthUrl() {
        const { clientId, redirectUri } = this.googleConfig();
        const nonce = randomBytes(16).toString('hex');
        const state = await this.jwtService.signAsync(
            { type: 'oauth_state', nonce },
            { secret: this.oauthStateSecret(), expiresIn: '10m' },
        );
        const params = new URLSearchParams({
            client_id: clientId,
            redirect_uri: redirectUri,
            response_type: 'code',
            scope: 'openid email profile',
            state,
            prompt: 'select_account',
        });
        return { url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`, nonce };
    }

    async googleLogin(code: string, state: string, cookieNonce?: string) {
        const { clientId, clientSecret, redirectUri } = this.googleConfig();

        // 1. Kiểm tra state: chữ ký hợp lệ, chưa hết hạn, nonce khớp cookie của trình duyệt này
        let payload: { type?: string; nonce?: string };
        try {
            payload = await this.jwtService.verifyAsync(state, { secret: this.oauthStateSecret(), algorithms: ['HS256'] });
        } catch {
            throw new BadRequestException('State không hợp lệ hoặc đã hết hạn');
        }
        if (payload.type !== 'oauth_state' || !cookieNonce || payload.nonce !== cookieNonce) {
            throw new BadRequestException('State không khớp');
        }

        // 2. Đổi code lấy access token của Google
        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                code,
                client_id: clientId,
                client_secret: clientSecret,
                redirect_uri: redirectUri,
                grant_type: 'authorization_code',
            }),
        });
        if (!tokenRes.ok) throw new UnauthorizedException('Google từ chối mã đăng nhập');
        const { access_token: googleToken } = (await tokenRes.json()) as { access_token?: string };
        if (!googleToken) throw new UnauthorizedException('Không lấy được token từ Google');

        // 3. Lấy thông tin người dùng
        const infoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
            headers: { Authorization: `Bearer ${googleToken}` },
        });
        if (!infoRes.ok) throw new UnauthorizedException('Không lấy được thông tin từ Google');
        const info = (await infoRes.json()) as { sub?: string; email?: string; email_verified?: boolean; name?: string };
        if (!info.sub || !info.email || info.email_verified !== true) {
            throw new UnauthorizedException('Email Google chưa được xác minh');
        }

        // 4. Tìm hoặc tạo user; email đã có (đăng ký thường) thì liên kết vào tài khoản đó
        let user: UserDocument | null = await this.usersService.findByEmail(info.email);
        if (user) {
            if (user.is_banned) throw new ForbiddenException('Tài khoản đã bị khóa');
            if (user.provider_id && user.provider_id !== info.sub) {
                throw new UnauthorizedException('Email này đã liên kết với tài khoản Google khác');
            }
            if (!user.provider_id || !user.email_verified_at) {
                user.provider_id = info.sub;
                user.email_verified_at = user.email_verified_at ?? new Date();
                await user.save();
            }
        } else {
            try {
                user = await this.usersService.create({
                    email: info.email,
                    full_name: (info.name ?? info.email.split('@')[0]).trim(),
                    password: null,
                    provider: 'google',
                    provider_id: info.sub,
                    account_source: 1,
                    email_verified_at: new Date(),
                });
            } catch (err: any) {
                // 11000 = hai callback cùng lúc tạo trùng email
                if (err?.code !== 11000) throw err;
                user = await this.usersService.findByEmail(info.email);
            }
            if (!user) throw new UnauthorizedException('Không tạo được tài khoản');
        }

        return this.buildAuthResponse(user);
    }
    
    private async buildAuthResponse(user: {
        _id: unknown; email: string; full_name: string; phone: string | null; loyalty_points: number;
    }) {
        const base = { sub: String(user._id), email: user.email, role: 'CUSTOMER' };
        const [access_token, refresh_token] = await Promise.all([
            this.jwtService.signAsync(base),
            this.jwtService.signAsync(
                { ...base, type: 'refresh' },
                {
                    secret: this.config.get<string>('JWT_REFRESH_SECRET'),
                    expiresIn: (this.config.get<string>('JWT_REFRESH_EXPIRES_IN') ?? '7d') as any,
                },
            ),
        ]);
        return {
            access_token,
            refresh_token,
            user: {
                _id: user._id,
                email: user.email,
                full_name: user.full_name,
                phone: user.phone,
                loyalty_points: user.loyalty_points,
            },
        };
    }
}