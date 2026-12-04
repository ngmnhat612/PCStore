import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type CouponDocument = HydratedDocument<Coupon>;

// Collection `coupons` (khớp MongoDB.json). Chỉ có created_at
@Schema({ timestamps: { createdAt: 'created_at', updatedAt: false } })
export class Coupon {
    @Prop({ required: true, unique: true, uppercase: true, trim: true, match: /^[A-Z0-9]{5}$/ })
    code: string; // đúng 5 ký tự chữ-số, luôn chữ hoa

    @Prop({ required: true, min: 1, max: 100 })
    discount_percent: number;

    @Prop({ required: true, min: 1, max: 10 })
    max_usage: number; // tối đa 10 lượt

    @Prop({ default: 0, min: 0 })
    used_count: number;
}

export const CouponSchema = SchemaFactory.createForClass(Coupon);