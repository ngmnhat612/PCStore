import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isMongoId } from 'class-validator';
import { Model, PipelineStage, Types } from 'mongoose';
import { Product, ProductDocument } from './schemas/product.schema';
import { ProductSort, QueryProductsDto } from './dto/query-products.dto';

const SORT_MAP: Record<ProductSort, Record<string, 1 | -1>> = {
    [ProductSort.NAME_ASC]: { name: 1, _id: 1 },
    [ProductSort.NAME_DESC]: { name: -1, _id: 1 },
    [ProductSort.PRICE_ASC]: { min_price: 1, _id: 1 },
    [ProductSort.PRICE_DESC]: { min_price: -1, _id: 1 },
    [ProductSort.NEWEST]: { created_at: -1, _id: 1 },
    // DB chốt không có số lượng đã bán, nên dùng cờ is_best_seller
    [ProductSort.BESTSELLER]: { is_best_seller: -1, review_count: -1, _id: 1 },
};

// min_price = giá thấp nhất trong các variant còn bán (discount_price nếu có, không thì selling_price)
const MIN_PRICE_STAGE: PipelineStage = {
    $addFields: {
        min_price: {
            $min: {
                $map: {
                    input: { $filter: { input: '$variants', as: 'v', cond: '$$v.status' } },
                    as: 'v',
                    in: { $ifNull: ['$$v.discount_price', '$$v.selling_price'] },
                },
            },
        },
    },
};

@Injectable()
export class ProductsService {
    constructor(@InjectModel(Product.name) private readonly productModel: Model<ProductDocument>) { }

    async findAll(query: QueryProductsDto) {
        const {
            search, category, brand, priceMin, priceMax, rating,
            sort = ProductSort.NEWEST, page = 1, limit = 12,
        } = query;

        // Bộ lọc trên field có sẵn trong DB ($text phải nằm ở stage $match đầu tiên)
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const match: Record<string, any> = { status: true };
        if (search) match.$text = { $search: search };
        if (category) match.category_id = new Types.ObjectId(category);
        if (brand) match.brand_name = new RegExp(`^${brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
        if (rating !== undefined) match.avg_rating = { $gte: rating };

        const pipeline: PipelineStage[] = [
            { $match: match },
            MIN_PRICE_STAGE,
        ];

        // Lọc theo giá phải đặt SAU $addFields vì min_price được tính ở đó
        if (priceMin !== undefined || priceMax !== undefined) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const price: Record<string, any> = {};
            if (priceMin !== undefined) price.$gte = priceMin;
            if (priceMax !== undefined) price.$lte = priceMax;
            pipeline.push({ $match: { min_price: price } });
        }

        pipeline.push({
            $facet: {
                items: [{ $sort: SORT_MAP[sort] }, { $skip: (page - 1) * limit }, { $limit: limit }],
                total: [{ $count: 'count' }],
            },
        });

        const agg = this.productModel.aggregate<{ items: unknown[]; total: { count: number }[] }>(pipeline);
        // Collation tiếng Việt cho sort A-Z/Z-A; $text không dùng chung được với collation
        if (!search) agg.collation({ locale: 'vi' });

        const [result] = await agg;
        const total = result?.total[0]?.count ?? 0;

        return { items: result?.items ?? [], total, page, limit, totalPages: Math.ceil(total / limit) };

    }

    async findNew(limit = 8) {
        const items = await this.productModel.aggregate([
            { $match: { status: true, is_new: true } },
            MIN_PRICE_STAGE,
            { $sort: { created_at: -1, _id: 1 } },
            { $limit: limit },
        ]);
        return { items };
    }

    async findBestSellers(limit = 8) {
        const items = await this.productModel.aggregate([
            { $match: { status: true, is_best_seller: true } },
            MIN_PRICE_STAGE,
            { $sort: { review_count: -1, avg_rating: -1, _id: 1 } },
            { $limit: limit },
        ]);
        return { items };
    }

    async findOne(id: string) {
        if (!isMongoId(id)) throw new BadRequestException('ID sản phẩm không hợp lệ');

        const [product] = await this.productModel.aggregate([
            { $match: { _id: new Types.ObjectId(id), status: true } },
            // Khách chỉ thấy variant còn bán
            { $addFields: { variants: { $filter: { input: '$variants', as: 'v', cond: '$$v.status' } } } },
            MIN_PRICE_STAGE,
        ]);
        if (!product) throw new NotFoundException('Không tìm thấy sản phẩm');

        return product;
    }
}