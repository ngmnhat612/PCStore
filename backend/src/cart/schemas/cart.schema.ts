import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

@Schema({ _id: false })
export class CartItem {
    @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
    variant_id: Types.ObjectId;

    @Prop({ type: MongooseSchema.Types.ObjectId, required: true })
    product_id: Types.ObjectId; // denormalized

    @Prop({ required: true, min: 1 })
    quantity: number;
}
export const CartItemSchema = SchemaFactory.createForClass(CartItem);

export type CartDocument = HydratedDocument<Cart>;

// Collection `carts` (khớp MongoDB.json): user_id HOẶC session_id
@Schema({ timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } })
export class Cart {
    @Prop({ type: MongooseSchema.Types.ObjectId, default: null })
    user_id: Types.ObjectId | null;

    @Prop({ type: String, default: null })
    session_id: string | null;

    @Prop({ type: [CartItemSchema], default: [] })
    items: CartItem[];
}

export const CartSchema = SchemaFactory.createForClass(Cart);

// Mỗi user / mỗi session chỉ có 1 giỏ (partial: bỏ qua giá trị null)
CartSchema.index({ user_id: 1 }, { unique: true, partialFilterExpression: { user_id: { $type: 'objectId' } } });
CartSchema.index({ session_id: 1 }, { unique: true, partialFilterExpression: { session_id: { $type: 'string' } } });