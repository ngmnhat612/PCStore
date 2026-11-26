import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isMongoId } from 'class-validator';
import { Model, PipelineStage, Types } from 'mongoose';
import { Product, ProductDocument } from './schemas/product.schema';
import { Category, CategoryDocument } from '../categories/schemas/category.schema';
import { Brand, BrandDocument } from '../brands/schemas/brand.schema';
import { ProductSort, QueryProductsDto } from './dto/query-products.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { toSlug } from './utils/slug.util';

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
    constructor(
        @InjectModel(Product.name) private readonly productModel: Model<ProductDocument>,
        @InjectModel(Category.name) private readonly categoryModel: Model<CategoryDocument>,
        @InjectModel(Brand.name) private readonly brandModel: Model<BrandDocument>,
    ) { }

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

    async create(dto: CreateProductDto) {
        // 1. Danh mục và hãng phải tồn tại (lấy tên để lưu denormalized)
        const [category, brand] = await Promise.all([
            this.categoryModel.findById(dto.category_id).lean(),
            this.brandModel.findById(dto.brand_id).lean(),
        ]);
        if (!category) throw new BadRequestException('Danh mục không tồn tại');
        if (!brand) throw new BadRequestException('Hãng không tồn tại');

        // 2. Mô tả tối thiểu 5 dòng (rubrik #11)
        const lines = dto.short_description.split('\n').filter((l) => l.trim() !== '');
        if (lines.length < 5) {
            throw new BadRequestException('Mô tả cần tối thiểu 5 dòng (ngăn cách bằng ký tự xuống dòng)');
        }

        // 3. Kiểm tra variants: SKU không trùng, giá giảm phải nhỏ hơn giá bán
        const skus = dto.variants.map((v) => v.sku.trim());
        if (new Set(skus).size !== skus.length) {
            throw new BadRequestException('SKU của các variant bị trùng nhau');
        }
        for (const v of dto.variants) {
            if (v.discount_price != null && v.discount_price >= v.selling_price) {
                throw new BadRequestException(`Variant ${v.sku}: giá giảm phải nhỏ hơn giá bán`);
            }
        }
        if (await this.productModel.exists({ 'variants.sku': { $in: skus } })) {
            throw new ConflictException('Có SKU đã tồn tại ở sản phẩm khác');
        }

        // 4. Slug tự sinh từ tên, phải duy nhất
        const slug = toSlug(dto.name);
        if (await this.productModel.exists({ slug })) {
            throw new ConflictException('Tên sản phẩm đã tồn tại (slug trùng)');
        }

        try {
            const created = await this.productModel.create({
                category_id: category._id,
                category_name: category.name,
                brand_id: brand._id,
                brand_name: brand.name,
                name: dto.name.trim(),
                slug,
                short_description: dto.short_description,
                tags: dto.tags ?? [],
                is_new: dto.is_new ?? false,
                is_best_seller: dto.is_best_seller ?? false,
                status: true,
                variants: dto.variants.map((v) => ({
                    sku: v.sku.trim(),
                    variant_name: v.variant_name,
                    color: v.color ?? '',
                    size: v.size ?? '',
                    selling_price: v.selling_price,
                    discount_price: v.discount_price ?? null,
                    stock_quantity: v.stock_quantity,
                    status: true,
                })),
                images: dto.images.map((img, i) => ({
                    variant_id: null,
                    image_path: img.image_path,
                    sort_order: img.sort_order ?? i,
                })),
            });
            return created.toObject();
        } catch (err: any) {
            // 11000 = vi phạm unique (2 request cùng lúc cùng slug)
            if (err?.code === 11000) throw new ConflictException('Tên sản phẩm đã tồn tại (slug trùng)');
            throw err;
        }
    }
}