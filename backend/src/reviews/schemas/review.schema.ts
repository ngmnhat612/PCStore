import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema, Types } from 'mongoose';

export type ReviewDocument = HydratedDocument<Review>;

@Schema({ timestamps: { createdAt: 'created_at', updatedAt: false } })
export class Review {
    @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'Product', required: true })
    product_id: Types.ObjectId;

    // null = khách (chỉ bình luận)
    @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', default: null })
    user_id: Types.ObjectId | null;

    // Tên hiển thị: khách tự nhập; user đăng nhập thì snapshot full_name
    @Prop({ type: String, default: null, trim: true })
    guest_name: string | null;

    @Prop({ type: String, default: null, trim: true })
    comment: string | null;

    // 1-5; null = chỉ bình luận, không chấm sao
    @Prop({ type: Number, default: null, min: 1, max: 5 })
    rating: number | null;
}

export const ReviewSchema = SchemaFactory.createForClass(Review);

// Danh sách review của một sản phẩm, mới nhất trước
ReviewSchema.index({ product_id: 1, created_at: -1 });

// Mỗi user chỉ chấm sao 1 lần/sản phẩm (bình luận không kèm sao thì không bị giới hạn)
ReviewSchema.index(
    { product_id: 1, user_id: 1 },
    {
        unique: true,
        partialFilterExpression: { user_id: { $type: 'objectId' }, rating: { $type: 'number' } },
    },
);