import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { Category, CategoryDocument } from '../categories/schemas/category.schema';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { CreateAdminCategoryDto } from './dto/create-admin-category.dto';
import { UpdateAdminCategoryDto } from './dto/update-admin-category.dto';

function toSlug(text: string): string {
    return text
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, '')
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-');
}

@Injectable()
export class AdminCategoriesService {
    constructor(
        @InjectModel(Category.name) private readonly categoryModel: Model<CategoryDocument>,
        @InjectModel(Product.name) private readonly productModel: Model<ProductDocument>,
    ) {}

    async findAll() {
        const items = await this.categoryModel
            .find()
            .sort({ name: 1 })
            .collation({ locale: 'vi' })
            .lean();
        return { items };
    }

    async findOne(id: string) {
        this.assertValidId(id);
        const cat = await this.categoryModel.findById(id).lean();
        if (!cat) throw new NotFoundException('Không tìm thấy danh mục');
        return cat;
    }

    async create(dto: CreateAdminCategoryDto) {
        const name = dto.name.trim();
        if (!name) throw new BadRequestException('Tên danh mục không được để trống');

        const slug = toSlug(name);

        try {
            const created = await this.categoryModel.create({ name, slug });
            return created.toObject();
        } catch (err: any) {
            if (err.code === 11000) {
                throw new ConflictException('Tên hoặc slug danh mục đã tồn tại');
            }
            throw err;
        }
    }

    async update(id: string, dto: UpdateAdminCategoryDto) {
        this.assertValidId(id);
        const cat = await this.categoryModel.findById(id);
        if (!cat) throw new NotFoundException('Không tìm thấy danh mục');

        const name = dto.name?.trim();
        if (name === undefined || name === '') {
            throw new BadRequestException('Tên danh mục không được để trống');
        }

        const slug = toSlug(name);

        // Check duplicates (exclude self)
        const conflict = await this.categoryModel.findOne({
            _id: { $ne: new Types.ObjectId(id) },
            $or: [{ name }, { slug }],
        });
        if (conflict) {
            throw new ConflictException('Tên hoặc slug danh mục đã tồn tại');
        }

        const oldName = cat.name;
        cat.name = name;
        cat.slug = slug;

        try {
            await cat.save();
        } catch (err: any) {
            if (err.code === 11000) {
                throw new ConflictException('Tên hoặc slug danh mục đã tồn tại');
            }
            throw err;
        }

        // Sync category_name in Products
        if (oldName !== name) {
            await this.productModel.updateMany(
                { category_id: new Types.ObjectId(id) },
                { $set: { category_name: name } },
            );
        }

        return cat.toObject();
    }

    async remove(id: string) {
        this.assertValidId(id);
        const cat = await this.categoryModel.findById(id);
        if (!cat) throw new NotFoundException('Không tìm thấy danh mục');

        const count = await this.productModel.countDocuments({
            category_id: new Types.ObjectId(id),
        });
        if (count > 0) {
            throw new ConflictException(
                `Không thể xóa: có ${count} sản phẩm đang thuộc danh mục này`,
            );
        }

        await this.categoryModel.deleteOne({ _id: cat._id });
        return { message: 'Đã xóa danh mục thành công' };
    }

    private assertValidId(id: string) {
        if (!isValidObjectId(id)) throw new BadRequestException('ID không hợp lệ');
    }
}
