import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

// Variant nhúng trong Product; mỗi variant có tồn kho (stock) riêng
@Schema()
export class Variant {
    @Prop({ required: true })
    sku: string;

    @Prop({ required: true })
    name: string; // ví dụ: "16GB / 512GB / Đen"

    @Prop({ type: Object, default: {} })
    attributes: Record<string, string>; // ví dụ: { color: 'Đen', ram: '16GB', ssd: '512GB' }

    @Prop({ required: true, min: 0 })
    price: number;

    @Prop({ required: true, min: 0, default: 0 })
    stock: number;
}
export const VariantSchema = SchemaFactory.createForClass(Variant);

export type ProductDocument = HydratedDocument<Product>;

@Schema({ timestamps: true })
export class Product {
    @Prop({ required: true, trim: true })
    name: string;

    @Prop({ required: true, unique: true })
    slug: string;

    @Prop({ required: true, index: true })
    brand: string;

    @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Category', required: true, index: true })
    category: Types.ObjectId;

    @Prop({ required: true })
    description: string; // rubrik: ≥5 dòng

    @Prop({ type: [String], default: [] })
    images: string[]; // rubrik: ≥3 ảnh

    @Prop({ type: [VariantSchema], default: [] })
    variants: Variant[]; // rubrik: ≥2 variants/sản phẩm

    @Prop({ default: 0 })
    minPrice: number; // giá thấp nhất trong các variants, dùng để sort/lọc theo giá

    @Prop({ default: 0 })
    ratingAvg: number;

    @Prop({ default: 0 })
    ratingCount: number;

    @Prop({ default: 0 })
    soldCount: number; // dùng cho "Best Sellers"

    @Prop({ default: true })
    isActive: boolean;
}

export const ProductSchema = SchemaFactory.createForClass(Product);

// Tự tính minPrice mỗi khi save/create
ProductSchema.pre('save', async function (this: ProductDocument) {
    if (this.variants?.length) {
        this.minPrice = Math.min(...this.variants.map((v) => v.price));
    }
});

// Index tìm kiếm theo từ khóa (không dùng stemming tiếng Anh cho tiếng Việt)
ProductSchema.index(
    { name: 'text', brand: 'text', description: 'text' },
    { default_language: 'none' },
);