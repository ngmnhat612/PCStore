import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Product, ProductSchema } from './schemas/product.schema';
import { ProductsController } from './products.controller';
import { AdminProductsController } from './admin-products.controller';
import { ProductsService } from './products.service';
import { CategoriesModule } from '../categories/categories.module';
import { BrandsModule } from '../brands/brands.module';

@Module({
    imports: [
        MongooseModule.forFeature([{ name: Product.name, schema: ProductSchema }]),
        CategoriesModule, // để ProductsService inject được model Category
        BrandsModule,     // để inject được model Brand
    ],
    controllers: [ProductsController, AdminProductsController],
    providers: [ProductsService],
    exports: [MongooseModule, ProductsService],
})
export class ProductsModule { }