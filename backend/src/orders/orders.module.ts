import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CartModule } from '../cart/cart.module';
import { DiscountsModule } from '../discounts/discounts.module';
import { GatewayModule } from '../gateway/gateway.module';
import { MailModule } from '../mail/mail.module';
import { ProductsModule } from '../products/products.module';
import { Settings, SettingsSchema } from '../settings/schemas/settings.schema';
import { UsersModule } from '../users/users.module';
import { AdminOrdersController } from './admin-orders.controller';
import { AdminOrdersService } from './admin-orders.service';
import { AdminStatsController } from './admin-stats.controller';
import { AdminStatsService } from './admin-stats.service';
import { CheckoutController } from './checkout.controller';
import { CheckoutService } from './checkout.service';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { Order, OrderSchema } from './schemas/order.schema';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Order.name, schema: OrderSchema },
            { name: Settings.name, schema: SettingsSchema },
        ]),
        CartModule,      // export MongooseModule → model Cart
        UsersModule,     // export MongooseModule → model User
        ProductsModule,  // export MongooseModule → model Product
        DiscountsModule, // export DiscountsService
        MailModule,      // export MailService (email xác nhận đơn)
        GatewayModule,   // export AppGateway (báo giỏ đã đổi sau khi đặt hàng)
    ],
    controllers: [CheckoutController, OrdersController, AdminOrdersController, AdminStatsController],
    providers: [CheckoutService, OrdersService, AdminOrdersService, AdminStatsService],
    exports: [CheckoutService, OrdersService],
})
export class OrdersModule { }