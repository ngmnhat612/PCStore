import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

// Dòng hàng: snapshot tên/giá/ảnh tại thời điểm đặt (không phụ thuộc sản phẩm sau này)
@Schema({ _id: false })
export class OrderItem {
    @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
    variant_id: Types.ObjectId;

    @Prop({ required: true }) product_name: string;
    @Prop({ default: '' }) variant_name: string;
    @Prop({ default: '' }) color: string;
    @Prop({ default: '' }) size: string;
    @Prop({ type: String, default: null }) image_path: string | null;

    @Prop({ required: true, min: 1 }) quantity: number;
    @Prop({ required: true, min: 0 }) unit_price: number;
    @Prop({ required: true, min: 0 }) total_price: number;
}
export const OrderItemSchema = SchemaFactory.createForClass(OrderItem);

@Schema({ _id: false })
export class OrderShipping {
    @Prop({ required: true, trim: true }) recipient_name: string;
    @Prop({ required: true, trim: true }) phone: string;
    @Prop({ required: true, trim: true }) address_line: string;
    @Prop({ default: '', trim: true }) city: string;
}
export const OrderShippingSchema = SchemaFactory.createForClass(OrderShipping);

@Schema({ _id: false })
export class StatusHistory {
    @Prop({ required: true }) status: number;
    @Prop({ type: Date, required: true }) changed_at: Date;
}
export const StatusHistorySchema = SchemaFactory.createForClass(StatusHistory);

export type OrderDocument = HydratedDocument<Order>;

@Schema({ timestamps: { createdAt: 'created_at', updatedAt: false } })
export class Order {
    // null = khách (guest checkout)
    @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', default: null, index: true })
    user_id: Types.ObjectId | null;

    // Email liên hệ/nhận mail xác nhận (cả guest lẫn user)
    @Prop({ required: true, lowercase: true, trim: true })
    guest_email: string;

    @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Coupon', default: null })
    coupon_id: Types.ObjectId | null;

    @Prop({ type: String, default: null })
    coupon_code: string | null;

    @Prop({ default: 0, min: 0 }) loyalty_points_used: number;
    @Prop({ default: 0, min: 0 }) loyalty_points_earned: number;

    @Prop({ type: [OrderItemSchema], default: [] })
    items: OrderItem[];

    @Prop({ type: OrderShippingSchema, required: true })
    shipping: OrderShipping;

    @Prop({ required: true, min: 0 }) subtotal: number;
    @Prop({ required: true, min: 0 }) shipping_charge: number;
    @Prop({ required: true, min: 0 }) vat: number;
    @Prop({ default: 0, min: 0 }) discount_amount: number;
    @Prop({ required: true, min: 0 }) total: number;

    // 1=Pending, 2=Confirmed, 3=Shipping, 4=Delivered
    @Prop({ default: 1 })
    current_status: number;

    @Prop({ type: [StatusHistorySchema], default: [] })
    status_history: StatusHistory[];
}

export const OrderSchema = SchemaFactory.createForClass(Order);
OrderSchema.index({ user_id: 1, created_at: -1 });