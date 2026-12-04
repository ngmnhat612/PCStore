import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Coupon, CouponSchema } from './schemas/coupon.schema';
import { Order, OrderSchema } from '../orders/schemas/order.schema';
import { DiscountsService } from './discounts.service';
import { DiscountsController } from './discounts.controller';
import { AdminDiscountsController } from './admin-discounts.controller';
import { AdminDiscountsService } from './admin-discounts.service';

@Module({
    imports: [
        MongooseModule.forFeature([
            { name: Coupon.name, schema: CouponSchema },
            { name: Order.name, schema: OrderSchema },
        ]),
    ],
    controllers: [DiscountsController, AdminDiscountsController],
    providers: [DiscountsService, AdminDiscountsService],
    exports: [DiscountsService, MongooseModule],
})
export class DiscountsModule {}
