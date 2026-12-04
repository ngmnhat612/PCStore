import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { isMongoId } from 'class-validator';
import { QueryAdminUsersDto, UpdateAdminUserDto } from './dto/admin-users.dto';
import { User, UserDocument } from './schemas/user.schema';

const LIST_FIELDS = '_id email full_name phone provider loyalty_points is_banned created_at';
const DETAIL_FIELDS = '_id email full_name phone provider account_source loyalty_points is_banned email_verified_at created_at updated_at';

@Injectable()
export class AdminUsersService {
    constructor(@InjectModel(User.name) private readonly userModel: Model<UserDocument>) { }

    // GET /admin/users: phân trang, tìm theo email/họ tên, mới nhất trước
    async findAll(q: QueryAdminUsersDto) {
        const page = q.page ?? 1;
        const limit = q.limit ?? 10;

        const filter: Record<string, any> = {};
        if (q.search) {
            // Escape ký tự đặc biệt của regex để tìm đúng chuỗi người dùng gõ
            const kw = q.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            filter.$or = [
                { email: { $regex: kw, $options: 'i' } },
                { full_name: { $regex: kw, $options: 'i' } },
            ];
        }

        const [items, total] = await Promise.all([
            this.userModel
                .find(filter as any)
                .sort({ created_at: -1, _id: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .select(LIST_FIELDS)
                .lean(),
            this.userModel.countDocuments(filter as any),
        ]);

        return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
    }

    // GET /admin/users/:id: chi tiết user, không trả password/provider_id
    async findOne(id: string) {
        if (!isMongoId(id)) throw new BadRequestException('ID người dùng không hợp lệ');
        const user = await this.userModel.findById(id).select(DETAIL_FIELDS).lean();
        if (!user) throw new NotFoundException('Không tìm thấy người dùng');
        return user;
    }

    // PATCH /admin/users/:id: cập nhật full_name, phone, loyalty_points (whitelist)
    async updateUser(id: string, dto: UpdateAdminUserDto) {
        if (!isMongoId(id)) throw new BadRequestException('ID người dùng không hợp lệ');

        const patch: Record<string, unknown> = {};
        if (dto.full_name !== undefined) {
            if (dto.full_name.trim() === '') throw new BadRequestException('Họ tên không được để trống');
            patch.full_name = dto.full_name.trim();
        }
        if (dto.phone !== undefined) patch.phone = dto.phone;
        if (dto.loyalty_points !== undefined) patch.loyalty_points = dto.loyalty_points;

        if (Object.keys(patch).length === 0) {
            throw new BadRequestException('Không có trường hợp lệ để cập nhật');
        }

        const user = await this.userModel
            .findByIdAndUpdate(id, { $set: patch }, { returnDocument: 'after', projection: DETAIL_FIELDS })
            .lean();
        if (!user) throw new NotFoundException('Không tìm thấy người dùng');
        return user;
    }

    // PATCH /admin/users/:id/ban: khóa hoặc mở khóa (gọi lại với cùng giá trị vẫn thành công)
    async setBan(id: string, isBanned: boolean) {
        if (!isMongoId(id)) throw new BadRequestException('ID người dùng không hợp lệ');

        const user = await this.userModel
            .findByIdAndUpdate(
                id,
                { $set: { is_banned: isBanned } },
                { returnDocument: 'after', projection: LIST_FIELDS },
            )
            .lean();
        if (!user) throw new NotFoundException('Không tìm thấy người dùng');
        return user;
    }
}