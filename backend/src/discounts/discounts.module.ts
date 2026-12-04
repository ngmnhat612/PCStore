import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Coupon, CouponSchema } from './schemas/coupon.schema';
import { DiscountsService } from './discounts.service';
import { DiscountsController } from './discounts.controller';
import { AdminDiscountsController } from './admin-discounts.controller';

@Module({
    imports: [MongooseModule.forFeature([{ name: Coupon.name, schema: CouponSchema }])],
    controllers: [DiscountsController, AdminDiscountsController],
    providers: [DiscountsService],
    // OrdersModule (bước sau) import DiscountsModule để gọi consume()
    exports: [DiscountsService, MongooseModule],
})
export class DiscountsModule { }