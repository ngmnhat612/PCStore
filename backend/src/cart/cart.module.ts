import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { GatewayModule } from '../gateway/gateway.module';
import { ProductsModule } from '../products/products.module';
import { CartController } from './cart.controller';
import { CartService } from './cart.service';
import { Cart, CartSchema } from './schemas/cart.schema';

@Module({
    imports: [
        MongooseModule.forFeature([{ name: Cart.name, schema: CartSchema }]),
        ProductsModule, // export MongooseModule nên inject được model Product
        GatewayModule,  // để inject AppGateway
    ],
    controllers: [CartController],
    providers: [CartService],
    exports: [CartService, MongooseModule], // Checkout/Order dùng lại
})
export class CartModule { }