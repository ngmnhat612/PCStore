import { Module } from '@nestjs/common';
import { AppGateway } from './app.gateway';
import { WsAuthGuard } from './ws-auth.guard';

@Module({
  // Bỏ JwtModule.register() — dùng JwtModule global của A
  providers: [AppGateway, WsAuthGuard],
  exports: [AppGateway],
})
export class GatewayModule {}