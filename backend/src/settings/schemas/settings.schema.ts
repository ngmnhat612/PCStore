import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type SettingsDocument = HydratedDocument<Settings>;

// Singleton: chỉ có 1 document (seed.ts của C đã tạo)
@Schema({ collection: 'settings' })
export class Settings {
    @Prop({ default: 10 })
    vat_percent: number;

    @Prop({ default: 30000 })
    shipping_charge: number;

    @Prop() shop_name: string;
    @Prop() contact_email: string;
    @Prop() contact_phone: string;
    @Prop() address: string;
    @Prop() logo_path: string;
}

export const SettingsSchema = SchemaFactory.createForClass(Settings);