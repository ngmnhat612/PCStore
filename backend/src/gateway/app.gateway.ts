import {
  WebSocketGateway, WebSocketServer,
  SubscribeMessage, MessageBody, ConnectedSocket,
  OnGatewayConnection, OnGatewayDisconnect,
  WsException,
} from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { JwtPayload } from './ws-auth.guard';

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
})
export class AppGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  constructor(private readonly jwtService: JwtService) { }

  handleConnection(client: Socket) {
    console.log(`WS connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`WS disconnected: ${client.id}`);
  }

  // Public: không cần đăng nhập
  @SubscribeMessage('join:product')
  handleJoinProduct(
    @MessageBody() data: { productId: string },
    @ConnectedSocket() client: Socket,
  ) {
    void client.join(`product:${data.productId}`);
  }

  @SubscribeMessage('leave:product')
  handleLeaveProduct(
    @MessageBody() data: { productId: string },
    @ConnectedSocket() client: Socket,
  ) {
    void client.leave(`product:${data.productId}`);
  }

  // Có token hợp lệ: room của user. Không có token: room của session (khách)
  @SubscribeMessage('join:cart')
  async handleJoinCart(
    @MessageBody() data: { sessionId?: string },
    @ConnectedSocket() client: Socket,
  ) {
    const token: string | undefined = client.handshake?.auth?.token;
    if (token) {
      let user: JwtPayload;
      try {
        user = await this.jwtService.verifyAsync<JwtPayload>(token, { algorithms: ['HS256'] });
      } catch {
        throw new WsException('Unauthorized: invalid or expired token');
      }
      if (user.role !== 'CUSTOMER') throw new WsException('Forbidden');
      void client.join(`cart:user:${user.sub}`);
      return;
    }
    const sid = data?.sessionId;
    if (typeof sid !== 'string' || !/^[A-Za-z0-9-]{8,64}$/.test(sid)) {
      throw new WsException('sessionId không hợp lệ');
    }
    void client.join(`cart:session:${sid}`);
  }

  // Emit helpers: A gọi từ ReviewService / CartService
  emitNewReview(productId: string, review: any) {
    this.server.to(`product:${productId}`).emit('review:new', { productId, review });
  }

  emitRatingUpdated(productId: string, avg_rating: number, review_count: number) {
    this.server.to(`product:${productId}`).emit('rating:updated', { productId, avg_rating, review_count });
  }

  // totals (tùy chọn): để client không phải tự tính lại tổng
  emitCartUpdated(
    userId: string | null,
    sessionId: string | null,
    items: any[],
    totals?: { total_quantity: number; subtotal: number },
  ) {
    const room = userId ? `cart:user:${userId}` : `cart:session:${sessionId}`;
    this.server.to(room).emit('cart:updated', { items, ...totals });
  }

  // Giỏ bị đổi từ nơi khác (vd: đặt hàng xong dọn giỏ): báo client tải lại GET /cart
  emitCartInvalidated(userId: string | null, sessionId: string | null) {
    const room = userId ? `cart:user:${userId}` : `cart:session:${sessionId}`;
    this.server.to(room).emit('cart:invalidate', {});
  }
}