import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { JwtPayload } from '../jwt-payload.interface';

@Injectable()
export class JwtAuthGuard implements CanActivate {
    constructor(private readonly jwtService: JwtService) { }

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const req = context.switchToHttp().getRequest();
        const [type, token] = (req.headers['authorization'] ?? '').split(' ');
        if (type !== 'Bearer' || !token) {
            throw new UnauthorizedException('Thiếu token đăng nhập');
        }
        try {
            req.user = await this.jwtService.verifyAsync<JwtPayload>(token, { algorithms: ['HS256'] });
        } catch {
            throw new UnauthorizedException('Token không hợp lệ hoặc đã hết hạn');
        }
        return true;
    }
}