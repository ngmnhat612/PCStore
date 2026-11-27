import { ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { UsersService } from '../users/users.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

const BCRYPT_ROUNDS = 10; // khớp seed.ts của C

@Injectable()
export class AuthService {
    constructor(
        private readonly usersService: UsersService,
        private readonly jwtService: JwtService,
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

    private async buildAuthResponse(user: {
        _id: unknown; email: string; full_name: string; phone: string | null; loyalty_points: number;
    }) {
        const payload = { sub: String(user._id), email: user.email, role: 'CUSTOMER' };
        return {
            access_token: await this.jwtService.signAsync(payload),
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