import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type AdminDocument = HydratedDocument<Admin>;

// Collection `admins` (khớp MongoDB.json). Chỉ có created_at, không có updated_at
@Schema({ timestamps: { createdAt: 'created_at', updatedAt: false } })
export class Admin {
    @Prop({ required: true, trim: true })
    name: string;

    @Prop({ required: true, unique: true, lowercase: true, trim: true })
    email: string;

    // select:false = mặc định không trả ra, login phải select('+password')
    @Prop({ required: true, select: false })
    password: string;
}

export const AdminSchema = SchemaFactory.createForClass(Admin);