import { ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtPayload } from './jwt-payload.interface';

const BCRYPT_ROUNDS = 10; // khớp seed.ts của C

@Injectable()
export class AuthService {
    constructor(
        private readonly usersService: UsersService,
        private readonly jwtService: JwtService,
        private readonly config: ConfigService,
    ) { }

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