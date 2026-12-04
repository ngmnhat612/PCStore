import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import { Coupon, CouponDocument } from './schemas/coupon.schema';
import { Order, OrderDocument } from '../orders/schemas/order.schema';
import { CreateCouponDto } from './dto/create-coupon.dto';
import { UpdateCouponDto } from './dto/update-coupon.dto';
import { QueryCouponsDto } from './dto/query-coupons.dto';

function randomCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    return Array.from({ length: 5 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

@Injectable()
export class AdminDiscountsService {
    constructor(
        @InjectModel(Coupon.name) private readonly couponModel: Model<CouponDocument>,
        @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
    ) {}

    async findAll(q: QueryCouponsDto) {
        const page = q.page ?? 1;
        const limit = q.limit ?? 10;

        const [docs, total] = await Promise.all([
            this.couponModel
                .find()
                .sort({ created_at: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .lean(),
            this.couponModel.countDocuments(),
        ]);

        const items = docs.map((c: any) => ({
            _id: c._id,
            code: c.code,
            discount_percent: c.discount_percent,
            max_usage: c.max_usage,
            used_count: c.used_count,
            remaining_usage: c.max_usage - c.used_count,
            created_at: c.created_at,
        }));

        return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
    }

    async create(dto: CreateCouponDto) {
        // Auto-generate code if not provided
        let code = dto.code?.trim().toUpperCase();
        if (!code) {
            // Try up to 10 times to avoid collision
            for (let i = 0; i < 10; i++) {
                const candidate = randomCode();
                const exists = await this.couponModel.exists({ code: candidate });
                if (!exists) { code = candidate; break; }
            }
            if (!code) throw new ConflictException('Không thể tạo mã duy nhất, thử lại');
        }

        try {
            const coupon = await this.couponModel.create({
                code,
                discount_percent: dto.discount_percent,
                max_usage: dto.max_usage,
                used_count: 0,
            });
            return coupon.toObject();
        } catch (err: any) {
            if (err.code === 11000) throw new ConflictException('Mã giảm giá đã tồn tại');
            throw err;
        }
    }

    async update(id: string, dto: UpdateCouponDto) {
        this.assertId(id);
        const coupon = await this.couponModel.findById(id);
        if (!coupon) throw new NotFoundException('Không tìm thấy mã giảm giá');

        if (dto.discount_percent !== undefined) coupon.discount_percent = dto.discount_percent;
        if (dto.max_usage !== undefined) {
            if (dto.max_usage < coupon.used_count) {
                throw new BadRequestException(
                    `Giới hạn dùng không được thấp hơn số lượt đã dùng (${coupon.used_count})`,
                );
            }
            coupon.max_usage = dto.max_usage;
        }

        await coupon.save();
        return coupon.toObject();
    }

    async remove(id: string) {
        this.assertId(id);
        const coupon = await this.couponModel.findById(id);
        if (!coupon) throw new NotFoundException('Không tìm thấy mã giảm giá');

        if (coupon.used_count > 0) {
            throw new ConflictException(
                `Không thể xóa: mã đã được sử dụng ${coupon.used_count} lần`,
            );
        }

        // Double-check via Order collection
        const orderRef = await this.orderModel.exists({
            $or: [
                { coupon_id: new Types.ObjectId(id) },
                { coupon_code: coupon.code },
            ],
        });
        if (orderRef) {
            throw new ConflictException('Không thể xóa: mã đã có đơn hàng sử dụng');
        }

        await this.couponModel.deleteOne({ _id: coupon._id });
        return { message: 'Đã xóa mã giảm giá' };
    }

    async findOrders(id: string, page = 1, limit = 10) {
        this.assertId(id);
        const coupon = await this.couponModel.findById(id).lean();
        if (!coupon) throw new NotFoundException('Không tìm thấy mã giảm giá');

        const filter = {
            $or: [
                { coupon_id: new Types.ObjectId(id) },
                { coupon_code: coupon.code },
            ],
        };

        const [rows, total] = await Promise.all([
            this.orderModel
                .find(filter)
                .sort({ created_at: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .select('guest_email shipping total current_status items.quantity items.product_name created_at')
                .lean(),
            this.orderModel.countDocuments(filter),
        ]);

        const items = rows.map((o: any) => ({
            _id: o._id,
            guest_email: o.guest_email,
            recipient_name: o.shipping?.recipient_name,
            total: o.total,
            current_status: o.current_status,
            created_at: o.created_at,
            items: (o.items ?? []).map((i: any) => ({
                product_name: i.product_name,
                quantity: i.quantity,
            })),
        }));

        return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
    }

    private assertId(id: string) {
        if (!isValidObjectId(id)) throw new BadRequestException('ID không hợp lệ');
    }
}
