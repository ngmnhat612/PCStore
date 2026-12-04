import { BadRequestException, ForbiddenException, Injectable, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { isMongoId } from 'class-validator';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { CreateAddressDto } from './dto/create-address.dto';
import { UpdateAddressDto } from './dto/update-address.dto';

const BCRYPT_ROUNDS = 10; // khớp AuthService và seed.ts
const MAX_ADDRESSES = 10;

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

    // Chỉ dùng khi đặt lại mật khẩu (cần hash hiện tại)
    findByIdWithPassword(id: string) {
        return this.userModel.findById(id).select('+password').exec();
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

    // ===== Địa chỉ giao hàng =====

    // Lấy user (bản đầy đủ, để sửa addresses rồi save); kiểm tra tồn tại và chưa bị ban
    private async loadUserForAddresses(id: string) {
        const user = await this.userModel.findById(id).exec();
        if (!user) throw new UnauthorizedException('Tài khoản không tồn tại');
        if (user.is_banned) throw new ForbiddenException('Tài khoản đã bị khóa');
        return user;
    }

    private assertAddressId(addressId: string) {
        if (!isMongoId(addressId)) throw new BadRequestException('ID địa chỉ không hợp lệ');
    }

    async listAddresses(id: string) {
        const user = await this.loadUserForAddresses(id);
        return { items: user.addresses };
    }

    async addAddress(id: string, dto: CreateAddressDto) {
        const user = await this.loadUserForAddresses(id);
        if (user.addresses.length >= MAX_ADDRESSES) {
            throw new BadRequestException(`Tối đa ${MAX_ADDRESSES} địa chỉ`);
        }

        // Địa chỉ đầu tiên luôn là mặc định
        const makeDefault = user.addresses.length === 0 || dto.is_default === true;
        if (makeDefault) user.addresses.forEach((a) => { a.is_default = false; });

        user.addresses.push({
            recipient_name: dto.recipient_name.trim(),
            phone: dto.phone.trim(),
            address_line: dto.address_line.trim(),
            city: dto.city.trim(),
            is_default: makeDefault,
        });
        await user.save();
        return { items: user.addresses };
    }

    async updateAddress(id: string, addressId: string, dto: UpdateAddressDto) {
        this.assertAddressId(addressId);
        if (Object.values(dto).every((v) => v === undefined)) {
            throw new BadRequestException('Không có dữ liệu để cập nhật');
        }

        const user = await this.loadUserForAddresses(id);
        const address = user.addresses.find((a) => String((a as any)._id) === addressId);
        if (!address) throw new NotFoundException('Không tìm thấy địa chỉ');

        if (dto.recipient_name !== undefined) address.recipient_name = dto.recipient_name.trim();
        if (dto.phone !== undefined) address.phone = dto.phone.trim();
        if (dto.address_line !== undefined) address.address_line = dto.address_line.trim();
        if (dto.city !== undefined) address.city = dto.city.trim();

        if (dto.is_default === true) {
            user.addresses.forEach((a) => { a.is_default = false; });
            address.is_default = true;
        } else if (dto.is_default === false && address.is_default) {
            throw new BadRequestException('Không thể bỏ mặc định; hãy đặt địa chỉ khác làm mặc định');
        }

        await user.save();
        return { items: user.addresses };
    }

    async removeAddress(id: string, addressId: string) {
        this.assertAddressId(addressId);
        const user = await this.loadUserForAddresses(id);

        const index = user.addresses.findIndex((a) => String((a as any)._id) === addressId);
        if (index === -1) throw new NotFoundException('Không tìm thấy địa chỉ');

        const wasDefault = user.addresses[index].is_default;
        user.addresses.splice(index, 1);
        // Xóa địa chỉ mặc định thì địa chỉ còn lại đầu tiên thành mặc định
        if (wasDefault && user.addresses.length > 0) user.addresses[0].is_default = true;

        await user.save();
        return { items: user.addresses };
    }
}