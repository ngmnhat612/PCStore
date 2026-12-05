import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Product, ProductDocument } from '../products/schemas/product.schema';
import { User, UserDocument } from '../users/schemas/user.schema';
import { CompareMode, Granularity, QueryRevenueStatsDto, StatsRange } from './dto/admin-stats.dto';
import { Order, OrderDocument } from './schemas/order.schema';

const VN_OFFSET_MS = 7 * 60 * 60 * 1000; // UTC+7
const VN_TZ = 'Asia/Ho_Chi_Minh';
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_BUCKETS = 366;
const LOW_STOCK_THRESHOLD = 5; // trùng ngưỡng ở trang /admin/inventory

@Injectable()
export class AdminStatsService {
    constructor(
        @InjectModel(Order.name) private readonly orderModel: Model<OrderDocument>,
        @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
        @InjectModel(Product.name) private readonly productModel: Model<ProductDocument>,
    ) { }

    async getStats(range: StatsRange = StatsRange.D7) {
        const monthly = range === StatsRange.M12;
        const { start, keys } = this.buildBuckets(range);

        const [rows, pendingOrders, totalUsers, totalProducts, allOrdersCount, topProductsRaw, newUsersRows, stockRows] = await Promise.all([
            // Doanh thu từ đơn Delivered theo bucket
            this.orderModel.aggregate<{ _id: string; revenue: number; orders: number }>([
                { $match: { current_status: 4, created_at: { $gte: start } } },
                {
                    $group: {
                        _id: {
                            $dateToString: {
                                format: monthly ? '%Y-%m' : '%Y-%m-%d',
                                date: '$created_at',
                                timezone: VN_TZ,
                            },
                        },
                        revenue: { $sum: '$total' },
                        orders: { $sum: 1 },
                    },
                },
            ]),
            // Đơn Pending
            this.orderModel.countDocuments({ current_status: 1 }),
            // Tổng user
            this.userModel.countDocuments(),
            // Sản phẩm đang hoạt động
            this.productModel.countDocuments({ status: true }),
            // Tổng đơn mọi trạng thái trong khoảng range
            this.orderModel.countDocuments({ created_at: { $gte: start } }),
            // Top 5 sản phẩm bán chạy (chỉ đơn Delivered)
            this.orderModel.aggregate<{ _id: string; quantity_sold: number; revenue: number }>([
                { $match: { current_status: 4, created_at: { $gte: start } } },
                { $unwind: '$items' },
                {
                    $group: {
                        _id: '$items.product_name',
                        quantity_sold: { $sum: '$items.quantity' },
                        revenue: { $sum: '$items.total_price' },
                    },
                },
                { $sort: { quantity_sold: -1, revenue: -1 } },
                { $limit: 5 },
            ]),
            // Người dùng đăng ký mới theo bucket (giờ VN)
            this.userModel.aggregate<{ _id: string; count: number }>([
                { $match: { created_at: { $gte: start } } },
                {
                    $group: {
                        _id: {
                            $dateToString: {
                                format: monthly ? '%Y-%m' : '%Y-%m-%d',
                                date: '$created_at',
                                timezone: VN_TZ,
                            },
                        },
                        count: { $sum: 1 },
                    },
                },
            ]),
            // Cảnh báo tồn kho: variant đang bán của sản phẩm đang hiển thị
            this.productModel.aggregate<{ _id: null; out_of_stock: number; low_stock: number }>([
                { $match: { status: true } },
                { $unwind: '$variants' },
                { $match: { 'variants.status': { $ne: false } } },
                {
                    $group: {
                        _id: null,
                        out_of_stock: { $sum: { $cond: [{ $lte: ['$variants.stock_quantity', 0] }, 1, 0] } },
                        low_stock: {
                            $sum: {
                                $cond: [
                                    {
                                        $and: [
                                            { $gt: ['$variants.stock_quantity', 0] },
                                            { $lte: ['$variants.stock_quantity', LOW_STOCK_THRESHOLD] },
                                        ],
                                    },
                                    1,
                                    0,
                                ],
                            },
                        },
                    },
                },
            ]),
        ]);

        const newUsersByKey = new Map(newUsersRows.map((r) => [r._id, r.count]));
        const newUsersByDay = keys.map((date) => ({ date, count: newUsersByKey.get(date) ?? 0 }));

        const byKey = new Map(rows.map((r) => [r._id, r]));
        const revenueByDay = keys.map((date) => ({ date, revenue: byKey.get(date)?.revenue ?? 0 }));

        const topProducts = topProductsRaw.map((p) => ({
            product_name: p._id,
            quantity_sold: p.quantity_sold,
            revenue: p.revenue,
        }));

        return {
            range,
            total_orders: rows.reduce((s, r) => s + r.orders, 0),
            total_revenue: rows.reduce((s, r) => s + r.revenue, 0),
            total_users: totalUsers,
            total_products: totalProducts,
            pending_orders: pendingOrders,
            revenue_by_day: revenueByDay,
            // Trường mới: tổng đơn mọi trạng thái
            all_orders: allOrdersCount,
            // Trường mới: top 5 sản phẩm bán chạy
            top_products: topProducts,
            new_users: newUsersByDay.reduce((sum, d) => sum + d.count, 0),
            new_users_by_day: newUsersByDay,
            out_of_stock_variants: stockRows[0]?.out_of_stock ?? 0,
            low_stock_variants: stockRows[0]?.low_stock ?? 0,
        };
    }

    // Doanh thu (chỉ đơn Delivered) theo khoảng thời gian và độ chi tiết, giờ VN; compare = thêm kỳ so sánh
    async getRevenue(q: QueryRevenueStatsDto) {
        const g = q.granularity;
        const fromT = this.parseDay(q.from);
        const toT = this.parseDay(q.to);
        if (toT < fromT) throw new BadRequestException('to phải lớn hơn hoặc bằng from');

        const [current, categories] = await Promise.all([
            this.revenueSeries(g, fromT, toT),
            this.categoryBreakdown(fromT, toT),
        ]);
        // Số loại sản phẩm tính trên cả khoảng (không cộng dồn theo bucket nên không đếm trùng)
        const totals = {
            ...this.totals(current),
            total_product_types: categories.reduce((sum, c) => sum + c.product_types, 0),
        };
        const base = { granularity: g, from: q.from, to: q.to, ...totals, categories };
        if (!q.compare) return { ...base, buckets: current };

        const [pFromT, pToT] = this.previousRange(fromT, toT, q.compare);
        const [prev, prevCategories] = await Promise.all([
            this.revenueSeries(g, pFromT, pToT),
            this.categoryBreakdown(pFromT, pToT),
        ]);
        const prevTotals = {
            ...this.totals(prev),
            total_product_types: prevCategories.reduce((sum, c) => sum + c.product_types, 0),
        };

        return {
            ...base,
            compare: q.compare,
            previous: { from: this.dayKey(pFromT), to: this.dayKey(pToT), ...prevTotals },
            growth: {
                revenue_percent: this.growth(totals.total_revenue, prevTotals.total_revenue),
                orders_percent: this.growth(totals.total_orders, prevTotals.total_orders),
                units_percent: this.growth(totals.total_units, prevTotals.total_units),
                product_types_percent: this.growth(totals.total_product_types, prevTotals.total_product_types),
            },
            // Ghép theo thứ tự bucket; kỳ trước ít bucket hơn thì phần thiếu là null
            buckets: current.map((b, i) => ({ ...b, previous: prev[i] ?? null })),
        };
    }

    private async revenueSeries(g: Granularity, fromT: number, toT: number) {
        // Mốc bắt đầu của từng bucket, đủ cả bucket không có đơn
        const starts: number[] = [];
        for (let t = this.bucketStart(fromT, g); t <= toT; t = this.nextBucket(t, g)) {
            starts.push(t);
            if (starts.length > MAX_BUCKETS) {
                throw new BadRequestException(`Tối đa ${MAX_BUCKETS} mốc: hãy thu hẹp khoảng thời gian hoặc chọn độ chi tiết lớn hơn`);
            }
        }

        const rows = await this.orderModel.aggregate<{ _id: string; revenue: number; orders: number }>([
            {
                $match: {
                    current_status: 4,
                    created_at: { $gte: new Date(fromT - VN_OFFSET_MS), $lt: new Date(toT + DAY_MS - VN_OFFSET_MS) },
                },
            },
            {
                $group: {
                    _id: {
                        $dateToString: {
                            format: '%Y-%m-%d',
                            date: { $dateTrunc: { date: '$created_at', unit: g, timezone: VN_TZ, startOfWeek: 'monday' } },
                            timezone: VN_TZ,
                        },
                    },
                    revenue: { $sum: '$total' },
                    orders: { $sum: 1 },
                },
            },
        ]);

        // Số sản phẩm bán ra và số loại sản phẩm (theo tên sản phẩm, không tính riêng từng variant) theo bucket
        const itemRows = await this.orderModel.aggregate<{ _id: string; units: number; product_types: number }>([
            {
                $match: {
                    current_status: 4,
                    created_at: { $gte: new Date(fromT - VN_OFFSET_MS), $lt: new Date(toT + DAY_MS - VN_OFFSET_MS) },
                },
            },
            { $unwind: '$items' },
            {
                $group: {
                    _id: {
                        bucket: {
                            $dateToString: {
                                format: '%Y-%m-%d',
                                date: { $dateTrunc: { date: '$created_at', unit: g, timezone: VN_TZ, startOfWeek: 'monday' } },
                                timezone: VN_TZ,
                            },
                        },
                        product: '$items.product_name',
                    },
                    units: { $sum: '$items.quantity' },
                },
            },
            { $group: { _id: '$_id.bucket', units: { $sum: '$units' }, product_types: { $sum: 1 } } },
        ]);

        const byKey = new Map(rows.map((r) => [r._id, r]));
        const itemsByKey = new Map(itemRows.map((r) => [r._id, r]));
        return starts.map((t) => {
            const start = this.dayKey(t);
            const row = byKey.get(start);
            const item = itemsByKey.get(start);
            return {
                start,
                label: this.label(t, g),
                revenue: row?.revenue ?? 0,
                orders: row?.orders ?? 0,
                units: item?.units ?? 0,
                product_types: item?.product_types ?? 0,
            };
        });
    }

    // Loại sản phẩm (danh mục) đã bán trong khoảng thời gian: số lượng, doanh thu, số sản phẩm khác nhau
    private async categoryBreakdown(fromT: number, toT: number) {
        const rows = await this.orderModel.aggregate<{
            _id: string; units: number; revenue: number; products: string[];
        }>([
            {
                $match: {
                    current_status: 4,
                    created_at: { $gte: new Date(fromT - VN_OFFSET_MS), $lt: new Date(toT + DAY_MS - VN_OFFSET_MS) },
                },
            },
            { $unwind: '$items' },
            {
                $lookup: {
                    from: this.productModel.collection.name,
                    localField: 'items.variant_id',
                    foreignField: 'variants._id',
                    pipeline: [{ $project: { category_name: 1 } }],
                    as: 'product',
                },
            },
            {
                $group: {
                    _id: { $ifNull: [{ $arrayElemAt: ['$product.category_name', 0] }, 'Khác'] },
                    units: { $sum: '$items.quantity' },
                    revenue: { $sum: '$items.total_price' },
                    products: { $addToSet: '$items.product_name' },
                },
            },
            { $sort: { units: -1, revenue: -1 } },
        ]);
        return rows.map((r) => ({
            category: r._id,
            units: r.units,
            revenue: r.revenue,
            product_types: r.products.length,
        }));
    }

    private totals(buckets: { revenue: number; orders: number; units: number; product_types: number }[]) {
        return {
            total_revenue: buckets.reduce((s, b) => s + b.revenue, 0),
            total_orders: buckets.reduce((s, b) => s + b.orders, 0),
            total_units: buckets.reduce((s, b) => s + b.units, 0),
            total_product_types: 0, // được getRevenue tính lại trên cả khoảng
        };
    }

    private dayKey(t: number) {
        return new Date(t).toISOString().slice(0, 10);
    }

    // previous = khoảng liền trước, dài bằng nhau; year_ago = cùng ngày của năm trước
    private previousRange(fromT: number, toT: number, mode: CompareMode): [number, number] {
        if (mode === CompareMode.YEAR_AGO) {
            const f = new Date(fromT);
            const t = new Date(toT);
            return [
                Date.UTC(f.getUTCFullYear() - 1, f.getUTCMonth(), f.getUTCDate()),
                Date.UTC(t.getUTCFullYear() - 1, t.getUTCMonth(), t.getUTCDate()),
            ];
        }
        const days = (toT - fromT) / DAY_MS + 1;
        const pTo = fromT - DAY_MS;
        return [pTo - (days - 1) * DAY_MS, pTo];
    }

    // % tăng giảm so với kỳ trước, làm tròn 1 chữ số; kỳ trước = 0 thì không tính được (null)
    private growth(cur: number, prev: number): number | null {
        return prev > 0 ? Math.round(((cur - prev) / prev) * 1000) / 10 : null;
    }

    // 'YYYY-MM-DD' -> mốc nửa đêm (biểu diễn như UTC); báo lỗi nếu ngày không có thật (VD 2026-02-31)
    private parseDay(s: string): number {
        const [y, m, d] = s.split('-').map(Number);
        const t = Date.UTC(y, m - 1, d);
        const back = new Date(t);
        if (back.getUTCFullYear() !== y || back.getUTCMonth() !== m - 1 || back.getUTCDate() !== d) {
            throw new BadRequestException(`Ngày không hợp lệ: ${s}`);
        }
        return t;
    }

    // Đầu bucket chứa ngày t (tuần bắt đầu thứ Hai, khớp startOfWeek của MongoDB)
    private bucketStart(t: number, g: Granularity): number {
        const dt = new Date(t);
        const y = dt.getUTCFullYear(), m = dt.getUTCMonth(), d = dt.getUTCDate();
        switch (g) {
            case Granularity.WEEK: return Date.UTC(y, m, d - ((dt.getUTCDay() + 6) % 7));
            case Granularity.MONTH: return Date.UTC(y, m, 1);
            case Granularity.QUARTER: return Date.UTC(y, m - (m % 3), 1);
            case Granularity.YEAR: return Date.UTC(y, 0, 1);
            default: return t;
        }
    }

    private nextBucket(t: number, g: Granularity): number {
        const dt = new Date(t);
        const y = dt.getUTCFullYear(), m = dt.getUTCMonth(), d = dt.getUTCDate();
        switch (g) {
            case Granularity.WEEK: return Date.UTC(y, m, d + 7);
            case Granularity.MONTH: return Date.UTC(y, m + 1, 1);
            case Granularity.QUARTER: return Date.UTC(y, m + 3, 1);
            case Granularity.YEAR: return Date.UTC(y + 1, 0, 1);
            default: return Date.UTC(y, m, d + 1);
        }
    }

    private label(t: number, g: Granularity): string {
        const key = new Date(t).toISOString().slice(0, 10);
        switch (g) {
            case Granularity.MONTH: return key.slice(0, 7);
            case Granularity.QUARTER: return `${key.slice(0, 4)}-Q${Math.floor(new Date(t).getUTCMonth() / 3) + 1}`;
            case Granularity.YEAR: return key.slice(0, 4);
            default: return key;
        }
    }

    // Tạo danh sách bucket (ngày hoặc tháng, giờ VN) và mốc bắt đầu (UTC) của range
    private buildBuckets(range: StatsRange) {
        const vnNow = new Date(Date.now() + VN_OFFSET_MS);
        const y = vnNow.getUTCFullYear();
        const m = vnNow.getUTCMonth();
        const d = vnNow.getUTCDate();

        const keys: string[] = [];
        let startVn: number; // nửa đêm VN, biểu diễn như UTC

        if (range === StatsRange.M12) {
            for (let i = 11; i >= 0; i--) keys.push(new Date(Date.UTC(y, m - i, 1)).toISOString().slice(0, 7));
            startVn = Date.UTC(y, m - 11, 1);
        } else {
            const n = range === StatsRange.D30 ? 30 : 7;
            for (let i = n - 1; i >= 0; i--) keys.push(new Date(Date.UTC(y, m, d - i)).toISOString().slice(0, 10));
            startVn = Date.UTC(y, m, d - (n - 1));
        }
        return { start: new Date(startVn - VN_OFFSET_MS), keys };
    }
}