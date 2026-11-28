import { BadRequestException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';

const BCRYPT_ROUNDS = 10; // khớp AuthService và seed.ts

@Injectable()
export class UsersService {
    constructor(@InjectModel(User.name) private readonly userModel: Model<UserDocument>) { }

    // withPassword = true chỉ dùng khi đăng nhập / đổi mật khẩu
    findByEmail(email: string, withPassword = false) {
        const q = this.userModel.findOne({ email: email.trim().toLowerCase() });
        if (withPassword) q.select('+password');
        return q.exec();
    }

    findById(id: string) {
        return this.userModel.findById(id).exec();
    }

    create(data: Partial<User>) {
        return this.userModel.create(data);
    }

    async getProfile(id: string) {
        const user = await this.userModel.findById(id).lean();
        if (!user) throw new UnauthorizedException('Tài khoản không tồn tại');
        if (user.is_banned) throw new ForbiddenException('Tài khoản đã bị khóa');
        return user; // password có select:false nên không bị trả ra
    }

    async updateProfile(id: string, dto: UpdateProfileDto) {
        if (Object.values(dto).every((v) => v === undefined)) {
            throw new BadRequestException('Không có dữ liệu để cập nhật');
        }
        await this.getProfile(id); // kiểm tra tồn tại và chưa bị ban

        const set: Partial<User> = {};
        if (dto.full_name !== undefined) set.full_name = dto.full_name.trim();
        if (dto.phone !== undefined) set.phone = dto.phone.trim();

        const updated = await this.userModel
            .findByIdAndUpdate(id, { $set: set }, { new: true, runValidators: true })
            .lean();
        if (!updated) throw new UnauthorizedException('Tài khoản không tồn tại');
        return updated;
    }

    async changePassword(id: string, dto: ChangePasswordDto) {
        const user = await this.userModel.findById(id).select('+password').exec();
        if (!user) throw new UnauthorizedException('Tài khoản không tồn tại');
        if (user.is_banned) throw new ForbiddenException('Tài khoản đã bị khóa');
        if (!user.password) {
            throw new BadRequestException('Tài khoản đăng nhập bằng Google, chưa có mật khẩu để đổi');
        }
        if (!(await bcrypt.compare(dto.current_password, user.password))) {
            throw new BadRequestException('Mật khẩu hiện tại không đúng');
        }
        if (dto.current_password === dto.new_password) {
            throw new BadRequestException('Mật khẩu mới phải khác mật khẩu hiện tại');
        }

        user.password = await bcrypt.hash(dto.new_password, BCRYPT_ROUNDS);
        await user.save();
        return { message: 'Đổi mật khẩu thành công' };
    }
}