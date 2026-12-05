import { BadRequestException, Injectable, Logger, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isMongoId } from 'class-validator';
import { Model, Types } from 'mongoose';
import { AppGateway } from '../gateway/app.gateway';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { CartOwnerInfo } from './cart-owner.decorator';
import { Cart, CartDocument } from './schemas/cart.schema';

@Injectable()
export class CartService {
    private readonly logger = new Logger(CartService.name);

    constructor(
        @InjectModel(Cart.name) private readonly cartModel: Model<CartDocument>,
        @InjectModel(Product.name) private readonly productModel: Model<ProductDocument>,
        private readonly gateway: AppGateway,
    ) { }

    // ===== Route =====

    async getCart(owner: CartOwnerInfo) {
        return this.buildView(await this.cartModel.findOne(this.filter(owner)));
    }

    async addItem(owner: CartOwnerInfo, variantId: string, quantity: number) {
        const { product, variant } = await this.findSellable(variantId);
        const cart = await this.getOrCreate(owner);

        const existing = cart.items.find((i) => i.variant_id.equals(variantId));
        const newQty = (existing?.quantity ?? 0) + quantity;
        this.assertStock(variant, newQty);

        if (existing) existing.quantity = newQty;
        else cart.items.push({ variant_id: new Types.ObjectId(variantId), product_id: product._id, quantity });
        await cart.save();
        return this.finish(owner, cart);
    }

    async updateItem(owner: CartOwnerInfo, variantId: string, quantity: number) {
        this.assertId(variantId);
        const cart = await this.cartModel.findOne(this.filter(owner));
        const item = cart?.items.find((i) => i.variant_id.equals(variantId));
        if (!cart || !item) throw new NotFoundException('Sản phẩm không có trong giỏ');

        const { variant } = await this.findSellable(variantId);
        this.assertStock(variant, quantity);
        item.quantity = quantity;
        await cart.save();
        return this.finish(owner, cart);
    }

    async removeItem(owner: CartOwnerInfo, variantId: string) {
        this.assertId(variantId);
        const cart = await this.cartModel.findOne(this.filter(owner));
        if (!cart || !cart.items.some((i) => i.variant_id.equals(variantId))) {
            throw new NotFoundException('Sản phẩm không có trong giỏ');
        }
        cart.items = cart.items.filter((i) => !i.variant_id.equals(variantId));
        await cart.save();
        return this.finish(owner, cart);
    }

    async clear(owner: CartOwnerInfo) {
        await this.cartModel.deleteOne(this.filter(owner));
        return this.finish(owner, null);
    }

    // Gộp giỏ khách vào giỏ user khi đăng nhập
    async merge(owner: CartOwnerInfo, sessionId: string) {
        if (!owner.userId) throw new UnauthorizedException('Cần đăng nhập để gộp giỏ hàng');

        const guestCart = await this.cartModel.findOne({ session_id: sessionId });
        if (!guestCart || guestCart.items.length === 0) {
            if (guestCart) await guestCart.deleteOne();
            return this.getCart(owner);
        }

        const cart = await this.getOrCreate(owner);
        for (const g of guestCart.items) {
            let variant;
            try {
                ({ variant } = await this.findSellable(String(g.variant_id)));
            } catch {
                continue; // variant không còn bán thì bỏ qua
            }
            const existing = cart.items.find((i) => i.variant_id.equals(g.variant_id));
            const qty = Math.min((existing?.quantity ?? 0) + g.quantity, variant.stock_quantity);
            if (qty <= 0) continue;
            if (existing) existing.quantity = qty;
            else cart.items.push({ variant_id: g.variant_id, product_id: g.product_id, quantity: qty });
        }
        await cart.save();
        await guestCart.deleteOne();
        return this.finish(owner, cart);
    }

    // ===== Nội bộ =====

    private filter(owner: CartOwnerInfo) {
        return owner.userId ? { user_id: new Types.ObjectId(owner.userId) } : { session_id: owner.sessionId };
    }

    private async getOrCreate(owner: CartOwnerInfo, retry = true): Promise<CartDocument> {
        try {
            const cart = await this.cartModel.findOneAndUpdate(
                this.filter(owner) as any,
                { $setOnInsert: { items: [] } } as any,
                { upsert: true, returnDocument: 'after' },
            );
            return cart as CartDocument;
        } catch (err: any) {
            // 2 request tạo giỏ cùng lúc: thử lại một lần
            if (err?.code === 11000 && retry) return this.getOrCreate(owner, false);
            throw err;
        }
    }

    private assertId(id: string) {
        if (!isMongoId(id)) throw new BadRequestException('ID variant không hợp lệ');
    }

    private async findSellable(variantId: string) {
        this.assertId(variantId);
        const product = await this.productModel
            .findOne({ 'variants._id': new Types.ObjectId(variantId), status: true })
            .lean();
        const variant = product?.variants.find((v: any) => String(v._id) === variantId);
        if (!product || !variant || !variant.status) {
            throw new NotFoundException('Sản phẩm không tồn tại hoặc đã ngừng bán');
        }
        return { product, variant };
    }

    private assertStock(variant: { stock_quantity: number }, qty: number) {
        if (variant.stock_quantity <= 0) throw new BadRequestException('Sản phẩm đã hết hàng');
        if (qty > variant.stock_quantity) {
            throw new BadRequestException(`Chỉ còn ${variant.stock_quantity} sản phẩm trong kho`);
        }
    }

    private async finish(owner: CartOwnerInfo, cart: CartDocument | null) {
        const view = await this.buildView(cart);
        try {
            this.gateway.emitCartUpdated(owner.userId, owner.sessionId, view.items, {
                total_quantity: view.total_quantity,
                subtotal: view.subtotal,
            });
        } catch (err: any) {
            this.logger.warn(`Không phát được cart:updated: ${err?.message}`);
        }
        return view;
    }

    // Ghép dữ liệu sản phẩm mới nhất vào từng dòng giỏ; giá luôn lấy từ DB
    private async buildView(cart: CartDocument | null) {
        const items = cart?.items ?? [];
        const ids = items.map((i) => i.variant_id);
        const products = ids.length ? await this.productModel.find({ 'variants._id': { $in: ids } }).lean() : [];

        const byVariant = new Map<string, { p: any; v: any }>();
        for (const p of products) for (const v of p.variants as any[]) byVariant.set(String(v._id), { p, v });

        const lines = items.map((i) => {
            const hit = byVariant.get(String(i.variant_id));
            if (!hit) {
                return {
                    product_id: i.product_id, variant_id: i.variant_id, quantity: i.quantity,
                    product_name: null, variant_name: null, brand_name: null, slug: null, image_path: null,
                    price: 0, original_price: 0, stock: 0, available: false,
                };
            }
            const { p, v } = hit;
            const image = [...p.images].sort((a: any, b: any) => a.sort_order - b.sort_order)[0];
            return {
                product_id: p._id,
                variant_id: v._id,
                product_name: p.name,
                variant_name: v.variant_name,
                brand_name: p.brand_name,
                slug: p.slug,
                image_path: image?.image_path ?? null,
                price: v.discount_price ?? v.selling_price,
                original_price: v.selling_price,
                quantity: i.quantity,
                stock: v.stock_quantity,
                available: Boolean(p.status && v.status && v.stock_quantity > 0),
            };
        });

        const sellable = lines.filter((l) => l.available);
        return {
            items: lines,
            total_quantity: lines.reduce((s, l) => s + l.quantity, 0),
            subtotal: sellable.reduce((s, l) => s + l.price * l.quantity, 0),
        };
    }
}