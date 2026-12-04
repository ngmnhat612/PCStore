import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CartOwnerInfo } from '../cart/cart-owner.decorator';
import { Cart, CartDocument } from '../cart/schemas/cart.schema';
import { DiscountsService } from '../discounts/discounts.service';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { Settings, SettingsDocument } from '../settings/schemas/settings.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import { CheckoutItemDto, CheckoutPreviewDto } from './dto/checkout-preview.dto';

const POINT_VALUE = 1000;      // 1 điểm = 1.000đ
const EARN_STEP = 10000;       // 10% giá trị đơn = điểm  =>  floor(total / 10.000)

@Injectable()
export class CheckoutService {
    constructor(
        @InjectModel(Product.name) private readonly productModel: Model<ProductDocument>,
        @InjectModel(Cart.name) private readonly cartModel: Model<CartDocument>,
        @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
        @InjectModel(Settings.name) private readonly settingsModel: Model<SettingsDocument>,
        private readonly discountsService: DiscountsService,
    ) { }

    // POST /checkout/preview. Hàm calculate() sẽ được POST /orders (5.3c) dùng lại.
    preview(owner: CartOwnerInfo, dto: CheckoutPreviewDto) {
        return this.calculate(owner, dto);
    }

    async calculate(owner: CartOwnerInfo, dto: CheckoutPreviewDto) {
        const raw = await this.loadRawLines(owner, dto.items);
        const lines = await this.buildLines(raw);

        const subtotal = lines.reduce((s, l) => s + l.total_price, 0);
        const settings = await this.settingsModel.findOne().lean();
        const vatPercent = settings?.vat_percent ?? 10;
        const shippingCharge = settings?.shipping_charge ?? 30000;
        const vat = Math.round((subtotal * vatPercent) / 100);

        // Mã giảm giá: chỉ xem trước, KHÔNG trừ lượt (consume() gọi ở POST /orders)
        let coupon: { code: string; discount_percent: number } | null = null;
        let discountAmount = 0;
        if (dto.coupon_code) {
            const c = await this.discountsService.validate(dto.coupon_code, subtotal);
            coupon = { code: c.code, discount_percent: c.discount_percent };
            discountAmount = c.discount_amount ?? 0;
        }

        // Điểm tích lũy
        const pointsUsed = dto.points_used ?? 0;
        let pointsBalance: number | null = null;
        if (owner.userId) {
            const user = await this.userModel.findById(owner.userId).select('loyalty_points').lean();
            pointsBalance = user?.loyalty_points ?? 0;
        }
        if (pointsUsed > 0) {
            if (pointsBalance === null) throw new BadRequestException('Cần đăng nhập để dùng điểm tích lũy');
            if (pointsUsed > pointsBalance) throw new BadRequestException(`Bạn chỉ có ${pointsBalance} điểm`);
        }

        const payable = subtotal + shippingCharge + vat - discountAmount;
        const pointsDiscount = pointsUsed * POINT_VALUE;
        if (pointsDiscount > payable) throw new BadRequestException('Số điểm sử dụng vượt quá giá trị đơn hàng');

        const total = payable - pointsDiscount;
        return {
            items: lines,
            subtotal,
            vat_percent: vatPercent,
            vat,
            shipping_charge: shippingCharge,
            coupon,
            discount_amount: discountAmount,
            points_used: pointsUsed,
            points_discount: pointsDiscount,
            points_balance: pointsBalance, // null nếu là khách
            total,
            points_earned: owner.userId ? Math.floor(total / EARN_STEP) : 0, // khách không có tài khoản nên không tích điểm
        };
    }

    // ===== Nội bộ =====

    // Lấy danh sách {variant_id, quantity}: ưu tiên body, không có thì đọc giỏ
    private async loadRawLines(owner: CartOwnerInfo, items?: CheckoutItemDto[]) {
        const merged = new Map<string, number>();

        if (items && items.length > 0) {
            for (const i of items) merged.set(i.variant_id, (merged.get(i.variant_id) ?? 0) + i.quantity);
        } else {
            if (!owner.userId && !owner.sessionId) {
                throw new BadRequestException('Gửi danh sách items, hoặc đăng nhập / gửi header X-Session-Id để dùng giỏ hàng');
            }
            const filter = owner.userId
                ? { user_id: new Types.ObjectId(owner.userId) }
                : { session_id: owner.sessionId };
            const cart = await this.cartModel.findOne(filter as any).lean();
            for (const i of cart?.items ?? []) {
                merged.set(String(i.variant_id), (merged.get(String(i.variant_id)) ?? 0) + i.quantity);
            }
        }

        if (merged.size === 0) throw new BadRequestException('Giỏ hàng trống');
        return [...merged.entries()].map(([variant_id, quantity]) => ({ variant_id, quantity }));
    }

    // Giá, tên, ảnh lấy từ DB; kiểm tra còn bán và đủ tồn kho
    private async buildLines(raw: { variant_id: string; quantity: number }[]) {
        const ids = raw.map((r) => new Types.ObjectId(r.variant_id));
        const products = await this.productModel.find({ 'variants._id': { $in: ids } }).lean();

        const byVariant = new Map<string, { p: any; v: any }>();
        for (const p of products) for (const v of p.variants as any[]) byVariant.set(String(v._id), { p, v });

        return raw.map((r) => {
            const hit = byVariant.get(r.variant_id);
            if (!hit || !hit.p.status || !hit.v.status) {
                throw new BadRequestException(`Sản phẩm (variant ${r.variant_id}) không tồn tại hoặc đã ngừng bán`);
            }
            const { p, v } = hit;
            const label = `${p.name} (${v.variant_name})`;
            if (v.stock_quantity <= 0) throw new BadRequestException(`${label} đã hết hàng`);
            if (r.quantity > v.stock_quantity) {
                throw new BadRequestException(`${label} chỉ còn ${v.stock_quantity} sản phẩm trong kho`);
            }
            const image = [...p.images].sort((a: any, b: any) => a.sort_order - b.sort_order)[0];
            const unitPrice = v.discount_price ?? v.selling_price;
            return {
                product_id: p._id,
                variant_id: v._id,
                product_name: p.name,
                variant_name: v.variant_name,
                color: v.color ?? '',
                size: v.size ?? '',
                brand_name: p.brand_name,
                slug: p.slug,
                image_path: image?.image_path ?? null,
                quantity: r.quantity,
                unit_price: unitPrice,
                original_price: v.selling_price,
                total_price: unitPrice * r.quantity,
            };
        });
    }
}