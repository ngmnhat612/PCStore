import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { promises as fs } from 'fs';
import { join } from 'path';
import { isMongoId } from 'class-validator';
import { Model, Types } from 'mongoose';
import { Brand, BrandDocument } from '../brands/schemas/brand.schema';
import { Category, CategoryDocument } from '../categories/schemas/category.schema';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { UpdateStockDto } from './dto/update-stock.dto';
import { UploadImagesDto } from './dto/upload-images.dto';
import { Product, ProductDocument, Variant } from './schemas/product.schema';
import { toSlug } from './utils/slug.util';

type VariantSubdocument = Variant & { _id: Types.ObjectId };
type PopulatedReference = {
    _id: Types.ObjectId | string;
    name?: string;
    slug?: string;
    logo_path?: string;
};

export type UploadedImageFile = {
    originalname: string;
    mimetype: string;
    size: number;
    buffer: Buffer;
};

/** Định dạng ảnh cho phép, nhận diện bằng magic bytes (không tin Content-Type/đuôi file do client gửi). */
const IMAGE_SIGNATURES: Array<{ ext: string; mime: string; match: (b: Buffer) => boolean }> = [
    { ext: '.jpg', mime: 'image/jpeg', match: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
    {
        ext: '.png',
        mime: 'image/png',
        match: (b) => b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    },
    { ext: '.gif', mime: 'image/gif', match: (b) => b.length > 6 && ['GIF87a', 'GIF89a'].includes(b.subarray(0, 6).toString('latin1')) },
    {
        ext: '.webp',
        mime: 'image/webp',
        match: (b) => b.length > 12 && b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP',
    },
    {
        ext: '.avif',
        mime: 'image/avif',
        match: (b) => b.length > 12 && b.subarray(4, 8).toString('latin1') === 'ftyp' &&
            ['avif', 'avis'].includes(b.subarray(8, 12).toString('latin1')),
    },
];

export const MAX_UPLOAD_IMAGES = 10;
export const MAX_UPLOAD_IMAGE_BYTES = 5 * 1024 * 1024;

/** Thư mục gốc lưu ảnh upload; trong Docker là volume dùng chung giữa các instance API và nginx. */
export const UPLOAD_ROOT = process.env.UPLOAD_DIR ?? join(process.cwd(), 'uploads');

@Injectable()
export class AdminProductsService {
    constructor(
        @InjectModel(Product.name) private readonly productModel: Model<ProductDocument>,
        @InjectModel(Category.name) private readonly categoryModel: Model<CategoryDocument>,
        @InjectModel(Brand.name) private readonly brandModel: Model<BrandDocument>,
    ) { }

    /** Admin sees both active and hidden products. */
    async findAll(query: { search?: string; page?: string; limit?: string }) {
        const page = this.parsePositiveInteger(query.page, 1);
        const limit = Math.min(this.parsePositiveInteger(query.limit, 20), 100);
        const search = query.search?.trim();
        const filter: Record<string, unknown> = {};

        if (search) {
            const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const matcher = new RegExp(escaped, 'i');
            filter.$or = [
                { name: matcher },
                { brand_name: matcher },
                { category_name: matcher },
            ];
        }

        const [rows, total] = await Promise.all([
            this.productModel
                .find(filter)
                .sort({ created_at: -1, _id: 1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .populate('brand_id', 'name logo_path')
                .populate('category_id', 'name slug')
                .lean()
                .exec(),
            this.productModel.countDocuments(filter).exec(),
        ]);

        return {
            items: rows.map((row) => this.withReferenceDetails(row as unknown as Record<string, unknown>)),
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        };
    }

    /**
     * Lưu file ảnh lên đĩa theo quy ước images/products/{slug}-{variant-slug}/NN-ten-file.ext
     * và trả về image_path để client gửi tiếp trong POST/PATCH sản phẩm (đường dẫn này mới được lưu vào DB).
     */
    async uploadImages(files: UploadedImageFile[] | undefined, dto: UploadImagesDto) {
        if (!files || files.length === 0) throw new BadRequestException('Chưa chọn file ảnh nào');
        if (files.length > MAX_UPLOAD_IMAGES) {
            throw new BadRequestException(`Mỗi lần chỉ upload tối đa ${MAX_UPLOAD_IMAGES} ảnh`);
        }

        const productSlug = toSlug(dto.name);
        const variantSlug = toSlug(dto.variant_name);
        if (!productSlug) throw new BadRequestException('Tên sản phẩm không hợp lệ để tạo thư mục ảnh');
        if (!variantSlug) throw new BadRequestException('Tên variant không hợp lệ để tạo thư mục ảnh');

        // Kiểm tra toàn bộ file trước khi ghi để không để lại file dở dang.
        const detected = files.map((file) => {
            if (file.size > MAX_UPLOAD_IMAGE_BYTES) {
                throw new BadRequestException(`Ảnh "${file.originalname}" vượt quá 5MB`);
            }
            const type = IMAGE_SIGNATURES.find((signature) => signature.match(file.buffer));
            if (!type) {
                throw new BadRequestException(
                    `File "${file.originalname}" không phải ảnh hợp lệ (chỉ nhận JPG, PNG, WEBP, AVIF, GIF)`,
                );
            }
            return type;
        });

        const folder = `${productSlug}-${variantSlug}`;
        const relativeDir = `images/products/${folder}`;
        const absoluteDir = join(UPLOAD_ROOT, 'images', 'products', folder);
        await fs.mkdir(absoluteDir, { recursive: true });

        const start = dto.start_index ?? 0;
        const saved: Array<{ image_path: string; original_name: string; size: number }> = [];

        for (let index = 0; index < files.length; index++) {
            const file = files[index];
            const baseName = file.originalname.replace(/\.[^.]*$/, '');
            const base = toSlug(baseName) || 'image';
            const number = String(start + index + 1).padStart(2, '0');

            let fileName = `${number}-${base}${detected[index].ext}`;
            for (let attempt = 0; ; attempt++) {
                try {
                    // 'wx': không ghi đè file đã có (vd. ảnh cũ của sản phẩm khi thêm ảnh mới).
                    await fs.writeFile(join(absoluteDir, fileName), file.buffer, { flag: 'wx' });
                    break;
                } catch (error: unknown) {
                    const code = (error as { code?: string }).code;
                    if (code !== 'EEXIST' || attempt >= 5) throw error;
                    fileName = `${number}-${base}-${Date.now().toString(36)}${attempt}${detected[index].ext}`;
                }
            }
            saved.push({
                image_path: `${relativeDir}/${fileName}`,
                original_name: file.originalname,
                size: file.size,
            });
        }

        return { images: saved };
    }

    /** Cập nhật nhanh tồn kho của một variant (dùng cho trang quản lý kho). */
    async updateVariantStock(id: string, variantId: string, dto: UpdateStockDto) {
        this.assertMongoId(id, 'ID sản phẩm');
        this.assertMongoId(variantId, 'ID variant');
        const updated = await this.productModel
            .findOneAndUpdate(
                { _id: id, 'variants._id': variantId },
                { $set: { 'variants.$.stock_quantity': dto.stock_quantity } },
                { new: true },
            )
            .select('variants')
            .lean()
            .exec();
        if (!updated) throw new NotFoundException('Không tìm thấy sản phẩm hoặc variant');
        return {
            product_id: id,
            variant_id: variantId,
            stock_quantity: dto.stock_quantity,
        };
    }

    async findOne(id: string) {
        this.assertMongoId(id, 'ID sản phẩm');
        const product = await this.productModel
            .findById(id)
            .populate('brand_id', 'name logo_path')
            .populate('category_id', 'name slug')
            .lean()
            .exec();

        if (!product) throw new NotFoundException('Không tìm thấy sản phẩm');
        return this.withReferenceDetails(product as unknown as Record<string, unknown>);
    }

    async create(dto: CreateProductDto) {
        this.assertMongoId(dto.category_id, 'ID danh mục');
        this.assertMongoId(dto.brand_id, 'ID thương hiệu');
        this.assertDescription(dto.short_description);
        this.assertMinimumImages(dto.images);
        this.assertMinimumActiveVariants(dto.variants);

        const [category, brand] = await Promise.all([
            this.categoryModel.findById(dto.category_id).lean().exec(),
            this.brandModel.findById(dto.brand_id).lean().exec(),
        ]);
        if (!category) throw new BadRequestException('Danh mục không tồn tại');
        if (!brand) throw new BadRequestException('Thương hiệu không tồn tại');

        const variants = dto.variants.map((variant) => ({
            sku: variant.sku.trim(),
            variant_name: variant.variant_name.trim(),
            color: variant.color?.trim() ?? '',
            size: variant.size?.trim() ?? '',
            selling_price: variant.selling_price,
            discount_price: variant.discount_price ?? null,
            stock_quantity: variant.stock_quantity,
            status: variant.status ?? true,
        }));
        this.assertVariantValues(variants);
        this.assertUniqueSkusInPayload(variants.map((variant) => variant.sku));

        const skus = variants.map((variant) => variant.sku);
        if (await this.productModel.exists({ 'variants.sku': { $in: skus } })) {
            throw new ConflictException('Có SKU đã tồn tại ở sản phẩm khác');
        }

        const name = dto.name.trim();
        const slug = toSlug(name) || 'product';
        if (await this.productModel.exists({ slug })) {
            throw new ConflictException('Tên sản phẩm đã tồn tại (slug trùng)');
        }

        // Ảnh nội bộ phải theo quy ước images/products/{slug}-{variant-slug}/NN-ten-file.ext
        const images = dto.images.map((image, index) => ({
            variant_id: null,
            image_path: this.normalizeImagePath(image.image_path, slug),
            sort_order: image.sort_order ?? index,
        }));

        try {
            const created = await this.productModel.create({
                category_id: category._id,
                category_name: category.name,
                brand_id: brand._id,
                brand_name: brand.name,
                name,
                slug,
                short_description: dto.short_description.trim(),
                tags: dto.tags ?? [],
                is_new: dto.is_new ?? false,
                is_best_seller: dto.is_best_seller ?? false,
                status: dto.status ?? true,
                variants,
                // CreateImageDto chưa hỗ trợ gắn variant; ảnh tạo mới được lưu là ảnh chung.
                images,
            });
            return created.toObject();
        } catch (error: unknown) {
            if (this.isDuplicateKeyError(error)) {
                throw new ConflictException('Tên sản phẩm đã tồn tại (slug trùng)');
            }
            throw error;
        }
    }

    async update(id: string, dto: UpdateProductDto) {
        this.assertMongoId(id, 'ID sản phẩm');
        if (Object.values(dto).every((value) => value === undefined)) {
            throw new BadRequestException('Không có dữ liệu để cập nhật');
        }

        // Không lọc status: Admin phải sửa được cả sản phẩm đã ẩn.
        const product = await this.productModel.findById(id).exec();
        if (!product) throw new NotFoundException('Không tìm thấy sản phẩm');

        if (dto.category_id !== undefined) {
            this.assertMongoId(dto.category_id, 'ID danh mục');
            const category = await this.categoryModel.findById(dto.category_id).lean().exec();
            if (!category) throw new BadRequestException('Danh mục không tồn tại');
            product.category_id = category._id;
            product.category_name = category.name;
        }

        if (dto.brand_id !== undefined) {
            this.assertMongoId(dto.brand_id, 'ID thương hiệu');
            const brand = await this.brandModel.findById(dto.brand_id).lean().exec();
            if (!brand) throw new BadRequestException('Thương hiệu không tồn tại');
            product.brand_id = brand._id;
            product.brand_name = brand.name;
        }

        if (dto.name !== undefined) {
            const name = dto.name.trim();
            if (name !== product.name) {
                const slug = toSlug(name) || 'product';
                const slugExists = await this.productModel.exists({
                    slug,
                    _id: { $ne: product._id },
                });
                if (slugExists) throw new ConflictException('Tên sản phẩm đã tồn tại (slug trùng)');
                product.name = name;
                product.slug = slug;
            }
        }

        if (dto.short_description !== undefined) {
            this.assertDescription(dto.short_description);
            product.short_description = dto.short_description.trim();
        }
        if (dto.tags !== undefined) product.tags = dto.tags;
        if (dto.is_new !== undefined) product.is_new = dto.is_new;
        if (dto.is_best_seller !== undefined) product.is_best_seller = dto.is_best_seller;
        if (dto.status !== undefined) product.status = dto.status;

        // Merge variants by _id. Omitted old variants are intentionally retained.
        const variants = product.variants as unknown as VariantSubdocument[];
        if (dto.variants !== undefined) {
            for (const incoming of dto.variants) {
                if (incoming._id) {
                    this.assertMongoId(incoming._id, 'ID variant');
                    const current = variants.find((variant) => variant._id.toString() === incoming._id);
                    if (!current) {
                        throw new BadRequestException(`Variant ${incoming._id} không thuộc sản phẩm này`);
                    }
                    if (incoming.sku !== undefined) current.sku = incoming.sku.trim();
                    if (incoming.variant_name !== undefined) current.variant_name = incoming.variant_name.trim();
                    if (incoming.color !== undefined) current.color = incoming.color.trim();
                    if (incoming.size !== undefined) current.size = incoming.size.trim();
                    if (incoming.selling_price !== undefined) current.selling_price = incoming.selling_price;
                    if (incoming.discount_price !== undefined) current.discount_price = incoming.discount_price;
                    if (incoming.stock_quantity !== undefined) current.stock_quantity = incoming.stock_quantity;
                    if (incoming.status !== undefined) current.status = incoming.status;
                } else {
                    if (
                        !incoming.sku?.trim() ||
                        !incoming.variant_name?.trim() ||
                        incoming.selling_price === undefined ||
                        incoming.stock_quantity === undefined
                    ) {
                        throw new BadRequestException(
                            'Variant mới cần đủ: sku, variant_name, selling_price, stock_quantity',
                        );
                    }
                    product.variants.push({
                        sku: incoming.sku.trim(),
                        variant_name: incoming.variant_name.trim(),
                        color: incoming.color?.trim() ?? '',
                        size: incoming.size?.trim() ?? '',
                        selling_price: incoming.selling_price,
                        discount_price: incoming.discount_price ?? null,
                        stock_quantity: incoming.stock_quantity,
                        status: incoming.status ?? true,
                    });
                }
            }
        }

        const mergedVariants = product.variants as unknown as VariantSubdocument[];
        this.assertMinimumActiveVariants(mergedVariants);
        this.assertVariantValues(mergedVariants);
        const skus = mergedVariants.map((variant) => variant.sku.trim());
        this.assertUniqueSkusInPayload(skus);

        if (await this.productModel.exists({
            _id: { $ne: product._id },
            'variants.sku': { $in: skus },
        })) {
            throw new ConflictException('Có SKU đã tồn tại ở sản phẩm khác');
        }

        // Không gửi images => giữ nguyên ảnh hiện tại. Có gửi => thay toàn bộ danh sách.
        if (dto.images !== undefined) {
            this.assertMinimumImages(dto.images);
            const variantIds = new Set(mergedVariants.map((variant) => variant._id.toString()));
            for (const image of dto.images) {
                if (image.variant_id && !variantIds.has(image.variant_id)) {
                    throw new BadRequestException(
                        `Ảnh gắn variant ${image.variant_id} không thuộc sản phẩm này`,
                    );
                }
            }
            product.images = dto.images.map((image, index) => ({
                variant_id: image.variant_id ? new Types.ObjectId(image.variant_id) : null,
                image_path: image.image_path.trim(),
                sort_order: image.sort_order ?? index,
            }));
        }

        try {
            await product.save();
            return product.toObject();
        } catch (error: unknown) {
            if (this.isDuplicateKeyError(error)) {
                throw new ConflictException('Tên sản phẩm đã tồn tại (slug trùng)');
            }
            throw error;
        }
    }

    /** Soft-delete only: order history can continue referencing this product. */
    async remove(id: string) {
        this.assertMongoId(id, 'ID sản phẩm');
        const product = await this.productModel
            .findByIdAndUpdate(id, { $set: { status: false } }, { new: true })
            .select('_id name status')
            .lean()
            .exec();
        if (!product) throw new NotFoundException('Không tìm thấy sản phẩm');
        return { _id: product._id, name: product.name, status: product.status };
    }

    private withReferenceDetails(product: Record<string, unknown>) {
        const brandRef = product.brand_id as PopulatedReference | Types.ObjectId | null;
        const categoryRef = product.category_id as PopulatedReference | Types.ObjectId | null;
        const brand = this.isPopulatedReference(brandRef) ? brandRef : null;
        const category = this.isPopulatedReference(categoryRef) ? categoryRef : null;

        return {
            ...product,
            brand_id: brand?._id?.toString() ?? brandRef?.toString() ?? null,
            category_id: category?._id?.toString() ?? categoryRef?.toString() ?? null,
            brand: brand ? { ...brand, _id: brand._id.toString() } : null,
            category: category ? { ...category, _id: category._id.toString() } : null,
        };
    }

    private isPopulatedReference(
        value: PopulatedReference | Types.ObjectId | null,
    ): value is PopulatedReference {
        return !!value && typeof value === 'object' && '_id' in value &&
            'name' in value && typeof (value as PopulatedReference).name === 'string';
    }

    private parsePositiveInteger(value: string | undefined, fallback: number) {
        if (value === undefined || value.trim() === '') return fallback;
        const parsed = Number.parseInt(value, 10);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
    }

    private assertMongoId(value: string, label: string) {
        if (!isMongoId(value)) throw new BadRequestException(`${label} không hợp lệ`);
    }

    private assertDescription(value: string) {
        const lines = value.split(/\r?\n/).filter((line) => line.trim().length > 0);
        if (lines.length < 5) {
            throw new BadRequestException(
                'Mô tả cần tối thiểu 5 dòng (ngăn cách bằng ký tự xuống dòng)',
            );
        }
    }

    /**
     * Quy ước giống seed: images/products/{slug}-{slug(variant_name)}/NN-ten-file.ext
     * (không có dấu "/" ở đầu). URL http(s) bên ngoài được giữ nguyên.
     */
    private normalizeImagePath(raw: string, slug: string): string {
        const path = raw.trim();
        if (/^https?:\/\//i.test(path)) return path;
        const relative = path.replace(/^\/+/, '');
        const pattern = new RegExp(
            `^images/products/${slug}-[a-z0-9]+(?:-[a-z0-9]+)*/[^/\\s]+\\.(?:jpe?g|png|webp|avif|gif|svg)$`,
            'i',
        );
        if (!pattern.test(relative)) {
            throw new BadRequestException(
                `Đường dẫn ảnh "${raw}" phải có dạng images/products/${slug}-<tên-variant-dạng-slug>/<số>-<tên-file>.jpg`,
            );
        }
        return relative;
    }

    private assertMinimumImages(images: { image_path: string }[] | undefined) {
        if (!images || images.length < 3) {
            throw new BadRequestException('Sản phẩm phải có tối thiểu 3 hình ảnh');
        }
        if (images.some((image) => !image.image_path?.trim() || image.image_path.trim().startsWith('data:'))) {
            throw new BadRequestException('Đường dẫn ảnh không hợp lệ; không lưu ảnh Base64');
        }
    }

    private assertMinimumActiveVariants(variants: Array<{ status?: boolean }>) {
        if (!variants || variants.filter((variant) => variant.status !== false).length < 2) {
            throw new BadRequestException('Sản phẩm phải có tối thiểu 2 variant đang bán');
        }
    }

    private assertVariantValues(variants: Array<{
        sku: string;
        selling_price: number;
        discount_price?: number | null;
        stock_quantity: number;
    }>) {
        for (const variant of variants) {
            if (!variant.sku?.trim()) throw new BadRequestException('SKU không được để trống');
            if (!Number.isFinite(variant.selling_price) || variant.selling_price < 0) {
                throw new BadRequestException(`Variant ${variant.sku}: giá bán không hợp lệ`);
            }
            if (!Number.isInteger(variant.stock_quantity) || variant.stock_quantity < 0) {
                throw new BadRequestException(`Variant ${variant.sku}: tồn kho phải là số nguyên không âm`);
            }
            if (variant.discount_price != null) {
                if (!Number.isFinite(variant.discount_price) || variant.discount_price < 0) {
                    throw new BadRequestException(`Variant ${variant.sku}: giá giảm không hợp lệ`);
                }
                if (variant.discount_price >= variant.selling_price) {
                    throw new BadRequestException(`Variant ${variant.sku}: giá giảm phải nhỏ hơn giá bán`);
                }
            }
        }
    }

    private assertUniqueSkusInPayload(skus: string[]) {
        if (new Set(skus).size !== skus.length) {
            throw new ConflictException('SKU của các variant bị trùng nhau');
        }
    }

    private isDuplicateKeyError(error: unknown): boolean {
        return typeof error === 'object' && error !== null && 'code' in error &&
            (error as { code?: number }).code === 11000;
    }
}
