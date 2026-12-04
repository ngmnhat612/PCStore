import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

// Địa chỉ giao hàng nhúng trong User; mỗi địa chỉ có _id riêng (Mongoose tự sinh)
@Schema()
export class Address {
    @Prop({ required: true, trim: true })
    recipient_name: string;

    @Prop({ required: true, trim: true })
    phone: string;

    @Prop({ required: true, trim: true })
    address_line: string;

    @Prop({ required: true, trim: true })
    city: string;

    @Prop({ default: false })
    is_default: boolean;
}
export const AddressSchema = SchemaFactory.createForClass(Address);

export type AuthProvider = 'local' | 'google' | 'facebook';

export type UserDocument = HydratedDocument<User>;

@Schema({ timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } })
export class User {
    @Prop({ required: true, unique: true, lowercase: true, trim: true })
    email: string;

    @Prop({ required: true, trim: true })
    full_name: string;

    @Prop({ type: String, default: null })
    phone: string | null;

    // null với tài khoản Google; select:false = mặc định không trả ra, login phải select('+password')
    @Prop({ type: String, default: null, select: false })
    password: string | null;

    @Prop({ type: String, default: null })
    provider: AuthProvider | null;

    @Prop({ type: String, default: null })
    provider_id: string | null;

    @Prop({ default: 1 })
    account_source: number; // 1 = tự đăng ký, 2 = tạo từ guest checkout

    @Prop({ default: 0, min: 0 })
    loyalty_points: number;

    @Prop({ default: false })
    is_banned: boolean;

    @Prop({ type: [AddressSchema], default: [] })
    addresses: Address[];

    @Prop({ type: Date, default: null })
    email_verified_at: Date | null;
}

export const UserSchema = SchemaFactory.createForClass(User);