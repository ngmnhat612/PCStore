import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isMongoId } from 'class-validator';
import { Model, PipelineStage, Types } from 'mongoose';
import { Product, ProductDocument, Variant } from './schemas/product.schema';
import { Category, CategoryDocument } from '../categories/schemas/category.schema';
import { Brand, BrandDocument } from '../brands/schemas/brand.schema';
import { ProductSort, QueryProductsDto } from './dto/query-products.dto';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { toSlug } from './utils/slug.util';

// Variant nhúng đã lưu thì có _id (class Variant không khai báo _id)
type VariantDoc = Variant & { _id: Types.ObjectId };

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

        // Bộ lọc trên field có sẵn trong DB
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const match: Record<string, any> = { status: true };
        // Tìm theo tên sản phẩm lẫn từ khóa (tags, thương hiệu, danh mục): mỗi từ phải khớp ít nhất
        // một trường, khớp một phần (vd. "lap" ra "Laptop"); không phân biệt hoa thường/dấu tiếng Việt.
        const tokens = (search ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 8);
        if (tokens.length) {
            match.$and = tokens.map((token) => {
                const text = new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
                const folded = toSlug(token); // bỏ dấu: "máy" -> "may", khớp với slug
                const conditions: Record<string, unknown>[] = [
                    { name: text },
                    { brand_name: text },
                    { category_name: text },
                    { tags: text },
                ];
                if (folded) conditions.push({ slug: new RegExp(folded.replace(/-/g, '-?'), 'i') });
                return { $or: conditions };
            });
        }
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
        // Collation tiếng Việt cho sort A-Z/Z-A
        agg.collation({ locale: 'vi' });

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
        this.assertDescription(dto.short_description);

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

    // Mô tả tối thiểu 5 dòng (rubrik #11)
    private assertDescription(text: string) {
        const lines = text.split('\n').filter((l) => l.trim() !== '');
        if (lines.length < 5) {
            throw new BadRequestException('Mô tả cần tối thiểu 5 dòng (ngăn cách bằng ký tự xuống dòng)');
        }
    }

    async update(id: string, dto: UpdateProductDto) {
        if (!isMongoId(id)) throw new BadRequestException('ID sản phẩm không hợp lệ');
        if (Object.values(dto).every((v) => v === undefined)) {
            throw new BadRequestException('Không có dữ liệu để cập nhật');
        }

        // Admin được sửa cả sản phẩm đang ẩn (status=false) nên không lọc status
        const product = await this.productModel.findById(id);
        if (!product) throw new NotFoundException('Không tìm thấy sản phẩm');

        // 1. Đổi danh mục / hãng: cập nhật luôn tên denormalized
        if (dto.category_id) {
            const category = await this.categoryModel.findById(dto.category_id).lean();
            if (!category) throw new BadRequestException('Danh mục không tồn tại');
            product.category_id = category._id;
            product.category_name = category.name;
        }
        if (dto.brand_id) {
            const brand = await this.brandModel.findById(dto.brand_id).lean();
            if (!brand) throw new BadRequestException('Hãng không tồn tại');
            product.brand_id = brand._id;
            product.brand_name = brand.name;
        }

        // 2. Đổi tên: sinh lại slug, không được trùng sản phẩm khác
        if (dto.name !== undefined) {
            const name = dto.name.trim();
            if (name !== product.name) {
                const slug = toSlug(name);
                if (await this.productModel.exists({ slug, _id: { $ne: product._id } })) {
                    throw new ConflictException('Tên sản phẩm đã tồn tại (slug trùng)');
                }
                product.name = name;
                product.slug = slug;
            }
        }

        // 3. Các field đơn giản
        if (dto.short_description !== undefined) {
            this.assertDescription(dto.short_description);
            product.short_description = dto.short_description;
        }
        if (dto.tags !== undefined) product.tags = dto.tags;
        if (dto.is_new !== undefined) product.is_new = dto.is_new;
        if (dto.is_best_seller !== undefined) product.is_best_seller = dto.is_best_seller;
        if (dto.status !== undefined) product.status = dto.status;

        // 4. Variants: có _id = sửa, không có _id = thêm mới
        if (dto.variants) {
            const variants = product.variants as VariantDoc[];
            for (const v of dto.variants) {
                if (v._id) {
                    const target = variants.find((x) => x._id.equals(v._id!));
                    if (!target) throw new BadRequestException(`Variant ${v._id} không thuộc sản phẩm này`);
                    if (v.sku !== undefined) target.sku = v.sku.trim();
                    if (v.variant_name !== undefined) target.variant_name = v.variant_name;
                    if (v.color !== undefined) target.color = v.color;
                    if (v.size !== undefined) target.size = v.size;
                    if (v.selling_price !== undefined) target.selling_price = v.selling_price;
                    if (v.discount_price !== undefined) target.discount_price = v.discount_price;
                    if (v.stock_quantity !== undefined) target.stock_quantity = v.stock_quantity;
                    if (v.status !== undefined) target.status = v.status;
                } else {
                    // Variant mới: bắt buộc đủ 4 field
                    if (!v.sku || !v.variant_name || v.selling_price === undefined || v.stock_quantity === undefined) {
                        throw new BadRequestException(
                            'Variant mới cần đủ: sku, variant_name, selling_price, stock_quantity',
                        );
                    }
                    product.variants.push({
                        sku: v.sku.trim(),
                        variant_name: v.variant_name,
                        color: v.color ?? '',
                        size: v.size ?? '',
                        selling_price: v.selling_price,
                        discount_price: v.discount_price ?? null,
                        stock_quantity: v.stock_quantity,
                        status: v.status ?? true,
                    });
                }
            }
        }

        // 5. Kiểm tra lại toàn bộ variants sau khi gộp (rubrik #12)
        const allVariants = product.variants as VariantDoc[];
        const skus = allVariants.map((v) => v.sku);
        if (new Set(skus).size !== skus.length) {
            throw new BadRequestException('SKU của các variant bị trùng nhau');
        }
        for (const v of allVariants) {
            if (v.discount_price != null && v.discount_price >= v.selling_price) {
                throw new BadRequestException(`Variant ${v.sku}: giá giảm phải nhỏ hơn giá bán`);
            }
        }
        if (allVariants.filter((v) => v.status).length < 2) {
            throw new BadRequestException('Sản phẩm phải có tối thiểu 2 variant đang bán');
        }
        if (await this.productModel.exists({ _id: { $ne: product._id }, 'variants.sku': { $in: skus } })) {
            throw new ConflictException('Có SKU đã tồn tại ở sản phẩm khác');
        }

        // 6. Ảnh: thay toàn bộ; variant_id (nếu có) phải thuộc sản phẩm
        if (dto.images) {
            const variantIds = new Set(allVariants.map((v) => v._id.toString()));
            for (const img of dto.images) {
                if (img.variant_id && !variantIds.has(img.variant_id)) {
                    throw new BadRequestException(`Ảnh gắn variant ${img.variant_id} không thuộc sản phẩm này`);
                }
            }
            product.images = dto.images.map((img, i) => ({
                variant_id: img.variant_id ? new Types.ObjectId(img.variant_id) : null,
                image_path: img.image_path,
                sort_order: img.sort_order ?? i,
            }));
        }

        try {
            await product.save();
            return product.toObject();
        } catch (err: any) {
            if (err?.code === 11000) throw new ConflictException('Tên sản phẩm đã tồn tại (slug trùng)');
            throw err;
        }

    }

    // Xóa mềm: ẩn sản phẩm (status=false), giữ dữ liệu cho đơn hàng cũ
    async remove(id: string) {
        if (!isMongoId(id)) throw new BadRequestException('ID sản phẩm không hợp lệ');

        const product = await this.productModel
            .findByIdAndUpdate(id, { status: false }, { new: true })
            .select('_id name status')
            .lean();
        if (!product) throw new NotFoundException('Không tìm thấy sản phẩm');

        return { _id: product._id, name: product.name, status: product.status };
    }
}