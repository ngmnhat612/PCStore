import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { JwtPayload } from '../jwt-payload.interface';

// Không có header Authorization = khách (cho qua). Có header mà token sai/hết hạn = 401.
@Injectable()
export class OptionalJwtGuard implements CanActivate {
    constructor(private readonly jwtService: JwtService) { }

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const req = context.switchToHttp().getRequest();
        const header = req.headers['authorization'];
        if (!header) return true;

        const [type, token] = String(header).split(' ');
        if (type !== 'Bearer' || !token) throw new UnauthorizedException('Token không hợp lệ');
        try {
            req.user = await this.jwtService.verifyAsync<JwtPayload>(token, { algorithms: ['HS256'] });
        } catch {
            throw new UnauthorizedException('Token không hợp lệ hoặc đã hết hạn');
        }
        return true;
    }
}