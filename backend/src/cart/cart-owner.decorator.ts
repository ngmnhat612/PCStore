import { BadRequestException, createParamDecorator, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { JwtPayload } from '../auth/jwt-payload.interface';

export type CartOwnerInfo = { userId: string | null; sessionId: string | null };

// Có user (đã qua OptionalJwtGuard) thì là giỏ user; không thì dùng header X-Session-Id
export const CartOwner = createParamDecorator((_d: unknown, ctx: ExecutionContext): CartOwnerInfo => {
    const req = ctx.switchToHttp().getRequest();
    const user: JwtPayload | undefined = req.user;
    if (user) {
        if (user.role !== 'CUSTOMER') throw new ForbiddenException('Tài khoản admin không có giỏ hàng');
        return { userId: user.sub, sessionId: null };
    }
    const sid = req.headers['x-session-id'];
    if (typeof sid !== 'string' || !/^[A-Za-z0-9-]{8,64}$/.test(sid)) {
        throw new BadRequestException('Cần đăng nhập hoặc gửi header X-Session-Id hợp lệ');
    }
    return { userId: null, sessionId: sid };
});