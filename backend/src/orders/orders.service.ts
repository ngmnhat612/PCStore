import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CartOwnerInfo } from '../cart/cart-owner.decorator';
import { Cart, CartDocument } from '../cart/schemas/cart.schema';
import { DiscountsService } from '../discounts/discounts.service';
import { AppGateway } from '../gateway/app.gateway';
import { MailService } from '../mail/mail.service';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import { CheckoutService } from './checkout.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { QueryMyOrdersDto } from './dto/query-my-orders.dto';
import { Order, OrderDocument } from './schemas/order.schema';

@Injectable()
export class OrdersService {
    private readonly logger = new Logger(OrdersService.name);

    constructor(
        @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
        @InjectModel(Product.name) private readonly productModel: Model<ProductDocument>,
        @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
        @InjectModel(Cart.name) private readonly cartModel: Model<CartDocument>,
        private readonly checkoutService: CheckoutService,
        private readonly discountsService: DiscountsService,
        private readonly mailService: MailService,
        // @Optional: unit test không cần dựng gateway
        @Optional() private readonly gateway?: AppGateway,
    ) { }

    async create(owner: CartOwnerInfo, dto: CreateOrderDto) {
        // Tính lại toàn bộ từ DB (không tin số tiền từ FE)
        const calc = await this.checkoutService.calculate(owner, dto);

        // Mongo standalone không có transaction: mỗi bước xong thì ghi sẵn hàm hoàn tác
        const undo: Array<() => Promise<unknown>> = [];
        let order: OrderDocument;

        try {
            // 1. Trừ tồn kho từng variant (nguyên tử: chỉ trừ khi còn đủ)
            for (const line of calc.items) {
                const res = await this.productModel.updateOne(
                    {
                        _id: line.product_id,
                        status: true,
                        variants: { $elemMatch: { _id: line.variant_id, status: true, stock_quantity: { $gte: line.quantity } } },
                    } as any,
                    { $inc: { 'variants.$.stock_quantity': -line.quantity } } as any,
                );
                if (res.modifiedCount !== 1) {
                    throw new ConflictException(
                        `${line.product_name} (${line.variant_name}) vừa hết hàng hoặc không đủ số lượng, vui lòng kiểm tra lại`,
                    );
                }
                undo.push(() =>
                    this.productModel.updateOne(
                        { _id: line.product_id, 'variants._id': line.variant_id } as any,
                        { $inc: { 'variants.$.stock_quantity': line.quantity } } as any,
                    ),
                );
            }

            // 2. Trừ điểm đã dùng (nguyên tử: chỉ trừ khi đủ điểm)
            if (calc.points_used > 0) {
                const res = await this.userModel.updateOne(
                    { _id: owner.userId, loyalty_points: { $gte: calc.points_used } } as any,
                    { $inc: { loyalty_points: -calc.points_used } } as any,
                );
                if (res.modifiedCount !== 1) throw new BadRequestException('Số điểm tích lũy không đủ');
                undo.push(() =>
                    this.userModel.updateOne({ _id: owner.userId } as any, { $inc: { loyalty_points: calc.points_used } } as any),
                );
            }

            // 3. Trừ 1 lượt mã giảm giá (nguyên tử, tối đa 10 lượt)
            let couponId: Types.ObjectId | null = null;
            if (calc.coupon) {
                const coupon = await this.discountsService.consume(calc.coupon.code);
                couponId = coupon._id as Types.ObjectId;
                undo.push(() => this.discountsService.release(calc.coupon!.code));
            }

            // 4. Lưu đơn (snapshot tên/giá/ảnh)
            order = await this.orderModel.create({
                user_id: owner.userId ? new Types.ObjectId(owner.userId) : null,
                guest_email: dto.email,
                coupon_id: couponId,
                coupon_code: calc.coupon?.code ?? null,
                loyalty_points_used: calc.points_used,
                loyalty_points_earned: calc.points_earned,
                items: calc.items.map((l) => ({
                    variant_id: l.variant_id,
                    product_name: l.product_name,
                    variant_name: l.variant_name,
                    color: l.color,
                    size: l.size,
                    image_path: l.image_path,
                    quantity: l.quantity,
                    unit_price: l.unit_price,
                    total_price: l.total_price,
                })),
                shipping: {
                    recipient_name: dto.shipping.recipient_name,
                    phone: dto.shipping.phone,
                    address_line: dto.shipping.address_line,
                    city: dto.shipping.city ?? '',
                },
                subtotal: calc.subtotal,
                shipping_charge: calc.shipping_charge,
                vat: calc.vat,
                discount_amount: calc.discount_amount,
                total: calc.total,
                current_status: 1,
                status_history: [{ status: 1, changed_at: new Date() }],
            });
        } catch (err) {
            // Hoàn tác theo thứ tự ngược lại
            for (const fn of undo.reverse()) {
                try { await fn(); } catch (e: any) { this.logger.error(`Hoàn tác thất bại: ${e?.message}`); }
            }
            throw err;
        }

        // Sau khi đơn đã lưu: lỗi ở đây chỉ ghi log, không làm hỏng đơn
        if (owner.userId && calc.points_earned > 0) {
            try {
                await this.userModel.updateOne({ _id: owner.userId } as any, { $inc: { loyalty_points: calc.points_earned } } as any);
            } catch (e: any) {
                this.logger.error(`Chưa cộng được ${calc.points_earned} điểm cho đơn ${order._id}: ${e?.message}`);
            }
        }
        await this.removePurchasedFromCart(owner, calc.items.map((l) => l.variant_id))
            .then(() => this.gateway?.emitCartInvalidated(owner.userId, owner.sessionId)) // các tab khác tải lại giỏ
            .catch((e: any) => this.logger.warn(`Không dọn được giỏ: ${e?.message}`));

        const saved = order.toObject();

        // Gửi mail xác nhận (không await): lỗi gửi chỉ ghi log, không làm hỏng đơn
        this.mailService
            .sendOrderConfirmation(saved.guest_email, saved)
            .catch((e: any) => this.logger.error(`Không gửi được mail xác nhận đơn ${saved._id}: ${e?.message}`));

        return saved;
    }

    // GET /orders: đơn của tôi, mới nhất trước
    async findMine(userId: string, q: QueryMyOrdersDto) {
        const page = q.page ?? 1;
        const limit = q.limit ?? 10;
        const filter = { user_id: new Types.ObjectId(userId) };

        const [rows, total] = await Promise.all([
            this.orderModel
                .find(filter as any)
                .sort({ created_at: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .select('total current_status items created_at')
                .lean(),
            this.orderModel.countDocuments(filter as any),
        ]);

        const items = rows.map((o: any) => ({
            _id: o._id,
            total: o.total,
            current_status: o.current_status,
            item_count: (o.items ?? []).reduce((s: number, i: any) => s + i.quantity, 0),
            first_item: o.items?.[0]
                ? { product_name: o.items[0].product_name, image_path: o.items[0].image_path }
                : null,
            created_at: o.created_at,
        }));

        return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
    }

    // GET /orders/:id: chỉ chủ đơn; đơn người khác hoặc đơn khách đều trả 404
    async findMineById(userId: string, id: string) {
        if (!Types.ObjectId.isValid(id)) throw new NotFoundException('Không tìm thấy đơn hàng');
        const order = await this.orderModel
            .findOne({ _id: new Types.ObjectId(id), user_id: new Types.ObjectId(userId) } as any)
            .lean();
        if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');
        return order;
    }

    // POST /orders/guest/lookup: tra cứu đơn không cần JWT
    // Điều kiện: _id khớp VÀ guest_email khớp (lowercase)
    async findByGuest(orderId: string, email: string) {
        if (!Types.ObjectId.isValid(orderId)) throw new NotFoundException('Không tìm thấy đơn hàng');
        const order = await this.orderModel
            .findOne({
                _id: new Types.ObjectId(orderId),
                guest_email: email.trim().toLowerCase(),
            } as any)
            .lean();
        if (!order) throw new NotFoundException('Không tìm thấy đơn hàng');
        return order;
    }

    // Bỏ các variant vừa mua khỏi giỏ phía server (nếu có)
    private async removePurchasedFromCart(owner: CartOwnerInfo, variantIds: Types.ObjectId[]) {
        const filter = owner.userId
            ? { user_id: new Types.ObjectId(owner.userId) }
            : owner.sessionId
                ? { session_id: owner.sessionId }
                : null;
        if (!filter) return;
        await this.cartModel.updateOne(filter as any, { $pull: { items: { variant_id: { $in: variantIds } } } } as any);
    }
}