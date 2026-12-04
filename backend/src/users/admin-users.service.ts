import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { isMongoId } from 'class-validator';
import { QueryAdminUsersDto } from './dto/admin-users.dto';
import { User, UserDocument } from './schemas/user.schema';

const LIST_FIELDS = '_id email full_name phone provider loyalty_points is_banned created_at';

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