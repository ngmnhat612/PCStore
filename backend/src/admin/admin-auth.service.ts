import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import * as bcrypt from 'bcrypt';
import { Model } from 'mongoose';
import { LoginDto } from '../auth/dto/login.dto';
import { Admin, AdminDocument } from './schemas/admin.schema';

@Injectable()
export class AdminAuthService {
    constructor(
        @InjectModel(Admin.name) private readonly adminModel: Model<AdminDocument>,
        private readonly jwtService: JwtService,
    ) { }

    async login(dto: LoginDto) {
        const admin = await this.adminModel.findOne({ email: dto.email }).select('+password').exec();
        // Cùng một thông báo cho "không có email" và "sai mật khẩu"
        const invalid = new UnauthorizedException('Email hoặc mật khẩu không đúng');
        if (!admin) throw invalid;
        if (!(await bcrypt.compare(dto.password, admin.password))) throw invalid;

        // DB không có field role: gán ADMIN ở đây
        const payload = { sub: String(admin._id), email: admin.email, role: 'ADMIN' };
        return {
            access_token: await this.jwtService.signAsync(payload),
            admin: { _id: admin._id, name: admin.name, email: admin.email },
        };
    }
}