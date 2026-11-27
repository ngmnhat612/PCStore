import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './schemas/user.schema';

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
}