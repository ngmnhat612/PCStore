import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

// Variant nhúng trong Product; mỗi variant có tồn kho (stock_quantity) riêng
@Schema()
export class Variant {
    @Prop({ required: true, trim: true })
    sku: string;

    @Prop({ required: true, trim: true })
    variant_name: string; // ví dụ: "16GB / 512GB / Đen"

    @Prop({ default: '' })
    color: string;

    @Prop({ default: '' })
    size: string;

    @Prop({ required: true, min: 0 })
    selling_price: number;

    @Prop({ type: Number, min: 0, default: null })
    discount_price: number | null; // null = không giảm giá

    @Prop({ required: true, min: 0, default: 0 })
    stock_quantity: number;

    @Prop({ default: true })
    status: boolean;
}
export const VariantSchema = SchemaFactory.createForClass(Variant);

// Ảnh nhúng trong Product; variant_id = null nghĩa là ảnh chung của sản phẩm
@Schema({ _id: false })
export class ProductImage {
    @Prop({ type: MongooseSchema.Types.ObjectId, default: null })
    variant_id: Types.ObjectId | null;

    @Prop({ required: true })
    image_path: string;

    @Prop({ default: 0 })
    sort_order: number;
}
export const ProductImageSchema = SchemaFactory.createForClass(ProductImage);

export type ProductDocument = HydratedDocument<Product>;

@Schema({ timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } })
export class Product {
    @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Category', required: true, index: true })
    category_id: Types.ObjectId;

    @Prop({ required: true })
    category_name: string; // denormalized

    @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Brand', required: true, index: true })
    brand_id: Types.ObjectId;

    @Prop({ required: true })
    brand_name: string; // denormalized

    @Prop({ required: true, trim: true })
    name: string;

    @Prop({ required: true, unique: true })
    slug: string;

    @Prop({ default: '' })
    short_description: string;

    @Prop({ type: [String], default: [] })
    tags: string[];

    @Prop({ default: false })
    is_new: boolean;

    @Prop({ default: false })
    is_best_seller: boolean;

    @Prop({ default: true })
    status: boolean; // false = ẩn sản phẩm

    @Prop({ default: 0 })
    avg_rating: number;

    @Prop({ default: 0 })
    review_count: number;

    @Prop({ type: [VariantSchema], default: [] })
    variants: Variant[]; // rubrik: ≥2 variants/sản phẩm

    @Prop({ type: [ProductImageSchema], default: [] })
    images: ProductImage[]; // rubrik: ≥3 ảnh
}

export const ProductSchema = SchemaFactory.createForClass(Product);

// Index tìm kiếm theo từ khóa (default_language 'none': không stemming tiếng Anh cho tiếng Việt)
ProductSchema.index(
    { name: 'text', brand_name: 'text', tags: 'text', short_description: 'text' },
    { default_language: 'none' },
);