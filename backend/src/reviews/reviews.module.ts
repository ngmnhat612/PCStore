import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { GatewayModule } from '../gateway/gateway.module';
import { ProductsModule } from '../products/products.module';
import { UsersModule } from '../users/users.module';
import { ReviewsController } from './reviews.controller';
import { ReviewsService } from './reviews.service';
import { Review, ReviewSchema } from './schemas/review.schema';

@Module({
    imports: [
        MongooseModule.forFeature([{ name: Review.name, schema: ReviewSchema }]),
        ProductsModule, // export MongooseModule → model Product
        UsersModule,    // export MongooseModule → model User
        GatewayModule,  // để inject AppGateway
    ],
    controllers: [ReviewsController],
    providers: [ReviewsService],
})
export class ReviewsModule { }