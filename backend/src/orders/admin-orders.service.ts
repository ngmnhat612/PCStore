import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { QueryAdminOrdersDto } from './dto/admin-orders.dto';
import { Order, OrderDocument } from './schemas/order.schema';

const STATUS_LABEL: Record<number, string> = {
    1: 'Pending (chờ xác nhận)',
    2: 'Confirmed (đã xác nhận)',
    3: 'Shipping (đang giao)',
    4: 'Delivered (đã giao)',
};

@Injectable()
export class AdminOrdersService {
    constructor(@InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>) { }

    // GET /admin/orders: phân trang + lọc trạng thái + lọc khoảng thời gian
    async findAll(q: QueryAdminOrdersDto) {
        const page = q.page ?? 1;
        const limit = q.limit ?? 10;

        const filter: Record<string, any> = {};
        if (q.status) filter.current_status = q.status;
        if (q.from || q.to) {
            filter.created_at = {};
            if (q.from) filter.created_at.$gte = new Date(q.from);
            if (q.to) {
                // Chỉ có ngày (YYYY-MM-DD) thì lấy đến hết ngày đó
                filter.created_at.$lte = q.to.length <= 10 ? new Date(`${q.to}T23:59:59.999Z`) : new Date(q.to);
            }
        }

        const [rows, total] = await Promise.all([
            this.orderModel
                .find(filter)
                .sort({ created_at: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .select('user_id guest_email shipping.recipient_name shipping.phone total current_status items.quantity created_at')
                .lean(),
            this.orderModel.countDocuments(filter),
        ]);

        const items = rows.map((o: any) => ({
            _id: o._id,
            user_id: o.user_id,
            guest_email: o.guest_email,
            recipient_name: o.shipping?.recipient_name,
            phone: o.shipping?.phone,
            total: o.total,
            current_status: o.current_status,
            item_count: (o.items ?? []).reduce((s: number, i: any) => s + i.quantity, 0),
            created_at: o.created_at,
        }));

        return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
    }

    // GET /admin/orders/:id: đầy đủ items, shipping, status_history
    async findOne(id: string) {
        if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Không tìm thấy đơn hàng');
        const order = await this.orderModel.findById(id).lean();
        if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');
        return order;
    }

    // PATCH /admin/orders/:id/status: chỉ tiến đúng 1 bước, nguyên tử (điều kiện nằm ngay trong updateOne)
    async updateStatus(id: string, status: number) {
        if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Không tìm thấy đơn hàng');
        const _id = new Types.ObjectId(id);

        const res = await this.orderModel.updateOne(
            { _id, current_status: status - 1 } as any,
            {
                $set: { current_status: status },
                $push: { status_history: { status, changed_at: new Date() } },
            } as any,
        );

        if (res.modifiedCount !== 1) {
            const cur = await this.orderModel.findById(_id).select('current_status').lean();
            if (!cur) throw new NotFoundException('Không tìm thấy đơn hàng');
            if (cur.current_status >= 4) throw new BadRequestException('Đơn đã giao, không thể đổi trạng thái');
            throw new BadRequestException(
                `Đơn đang ở trạng thái ${STATUS_LABEL[cur.current_status]}, chỉ được chuyển sang ${STATUS_LABEL[cur.current_status + 1]}`,
            );
        }
        return this.findOne(id);
    }
}