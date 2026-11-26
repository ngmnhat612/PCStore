import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Brand, BrandDocument } from './schemas/brand.schema';

@Injectable()
export class BrandsService {
    constructor(
        @InjectModel(Brand.name) private readonly brandModel: Model<BrandDocument>,
    ) { }

    async findAll() {
        const items = await this.brandModel
            .find()
            .sort({ name: 1 })
            .collation({ locale: 'vi' })
            .lean();
        return { items };
    }
}