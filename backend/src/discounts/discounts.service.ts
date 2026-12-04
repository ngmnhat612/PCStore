import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomInt } from 'crypto';
import { Model } from 'mongoose';
import { Coupon, CouponDocument } from './schemas/coupon.schema';
import { CreateCouponDto } from './dto/create-coupon.dto';
import { QueryCouponsDto } from './dto/query-coupons.dto';

// Bỏ các ký tự dễ nhầm (0/O, 1/I) khi tự sinh mã
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomCode() {
    let s = '';
    for (let i = 0; i < 5; i++) s += CODE_CHARS[randomInt(CODE_CHARS.length)];
    return s;
}

@Injectable()
export class DiscountsService {
    constructor(@InjectModel(Coupon.name) private readonly couponModel: Model<CouponDocument>) { }

    // ===== Admin =====

    async create(dto: CreateCouponDto) {
        let code = dto.code;
        if (!code) {
            // Tự sinh, thử lại nếu trùng
            for (let i = 0; i < 10; i++) {
                const candidate = randomCode();
                if (!(await this.couponModel.exists({ code: candidate }))) { code = candidate; break; }
            }
            if (!code) throw new ConflictException('Không sinh được mã duy nhất, thử lại');
        } else if (await this.couponModel.exists({ code })) {
            throw new ConflictException('Mã giảm giá đã tồn tại');
        }

        try {
            const created = await this.couponModel.create({
                code,
                discount_percent: dto.discount_percent,
                max_usage: dto.max_usage,
                used_count: 0,
            });
            return this.toView(created.toObject());
        } catch (err: any) {
            if (err?.code === 11000) throw new ConflictException('Mã giảm giá đã tồn tại');
            throw err;
        }
    }

    async findAll(query: QueryCouponsDto) {
        const { page = 1, limit = 10 } = query;
        const [items, total] = await Promise.all([
            this.couponModel.find().sort({ created_at: -1, _id: 1 }).skip((page - 1) * limit).limit(limit).lean(),
            this.couponModel.countDocuments(),
        ]);
        return { items: items.map((c) => this.toView(c)), total, page, limit, totalPages: Math.ceil(total / limit) };
    }

    // ===== Công khai: xem trước, KHÔNG trừ lượt =====

    async validate(code: string, subtotal?: number) {
        const coupon = await this.couponModel.findOne({ code: code.trim().toUpperCase() }).lean();
        if (!coupon) throw new NotFoundException('Mã giảm giá không tồn tại');
        if (coupon.used_count >= coupon.max_usage) throw new BadRequestException('Mã giảm giá đã hết lượt sử dụng');

        return {
            code: coupon.code,
            discount_percent: coupon.discount_percent,
            remaining_usage: coupon.max_usage - coupon.used_count,
            ...(subtotal !== undefined && {
                discount_amount: Math.round((subtotal * coupon.discount_percent) / 100),
            }),
        };
    }

    // ===== Dùng ở Checkout/Order (bước sau): trừ 1 lượt NGUYÊN TỬ =====
    // Một lệnh duy nhất kiểm tra used_count < max_usage rồi tăng, nên 2 request cùng lúc không vượt được giới hạn.
    async consume(code: string) {
        const updated = await this.couponModel
            .findOneAndUpdate(
                { code: code.trim().toUpperCase(), $expr: { $lt: ['$used_count', '$max_usage'] } },
                { $inc: { used_count: 1 } },
                { new: true },
            )
            .lean();
        if (!updated) throw new BadRequestException('Mã giảm giá không tồn tại hoặc đã hết lượt');
        return updated; // có _id, code, discount_percent để lưu vào đơn
    }

    // Hoàn lại 1 lượt khi tạo đơn thất bại sau khi đã consume()
    async release(code: string) {
        await this.couponModel.updateOne(
            { code: code.trim().toUpperCase(), used_count: { $gt: 0 } },
            { $inc: { used_count: -1 } },
        );
    }

    private toView(c: { _id: unknown; code: string; discount_percent: number; max_usage: number; used_count: number; created_at?: Date }) {
        return {
            _id: c._id,
            code: c.code,
            discount_percent: c.discount_percent,
            max_usage: c.max_usage,
            used_count: c.used_count,
            remaining_usage: c.max_usage - c.used_count,
            created_at: c.created_at,
        };
    }
}