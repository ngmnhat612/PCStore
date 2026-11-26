import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type BrandDocument = HydratedDocument<Brand>;

@Schema()
export class Brand {
    @Prop({ required: true, trim: true, unique: true })
    name: string;

    @Prop({ default: '' })
    logo_path: string;
}

export const BrandSchema = SchemaFactory.createForClass(Brand);