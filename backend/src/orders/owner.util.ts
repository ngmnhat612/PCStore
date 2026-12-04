import { ForbiddenException } from '@nestjs/common';
import { JwtPayload } from '../auth/jwt-payload.interface';
import { CartOwnerInfo } from '../cart/cart-owner.decorator';

// Dùng chung cho checkout và orders: không báo lỗi khi thiếu token lẫn header (có thể gửi items trong body)
export function ownerFromRequest(req: any): CartOwnerInfo {
    const user: JwtPayload | undefined = req.user;
    if (user) {
        if (user.role !== 'CUSTOMER') throw new ForbiddenException('Tài khoản admin không thể đặt hàng');
        return { userId: user.sub, sessionId: null };
    }
    const sid = req.headers['x-session-id'];
    const ok = typeof sid === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(sid);
    return { userId: null, sessionId: ok ? sid : null };
}