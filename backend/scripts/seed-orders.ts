/**
 * Tạo đơn hàng mẫu để test danh sách đơn (phân trang, lọc theo trạng thái / khoảng thời gian).
 *
 *   npm run seed:orders            # thêm 35 đơn (mặc định)
 *   npm run seed:orders -- 60      # thêm 60 đơn
 *
 * - Chỉ THÊM đơn, không đụng tới dữ liệu khác. Chạy lại thì xóa các đơn mẫu cũ (gắn seed_tag) rồi tạo lại.
 * - Đơn rải đều trong 30 ngày gần nhất, đủ 4 trạng thái, gồm đơn của user1, user2 và khách vãng lai.
 * - Cần chạy sau `npm run seed` (cần có sản phẩm và user1@test.com / user2@test.com).
 */
import mongoose, { Types } from 'mongoose';
import * as dotenv from 'dotenv';
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/pcstore';
const TAG = 'demo-orders';
const COUNT = Number(process.argv[2]) > 0 ? Number(process.argv[2]) : 35;
const DAYS = 30;
const VAT_PERCENT = 10;
const SHIPPING_CHARGE = 30000;

// Schema lỏng (strict: false): chỉ cần đúng tên collection và field, giống cách seed.ts làm
const loose = (name: string) => mongoose.model(name, new mongoose.Schema({}, { strict: false }));
const Product = loose('Product');
const User = loose('User');
const Order = loose('Order');

// Bộ sinh số ngẫu nhiên có seed: chạy lại cho cùng kết quả
function rng(seed: number) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GUESTS = [
  { name: 'Lê Minh Khách', phone: '0987000001', email: 'khach1@example.com', address: '12 Nguyễn Huệ', city: 'TP. Hồ Chí Minh' },
  { name: 'Phạm Thu Hà', phone: '0987000002', email: 'khach2@example.com', address: '34 Hai Bà Trưng', city: 'Hà Nội' },
  { name: 'Võ Quốc Bảo', phone: '0987000003', email: 'khach3@example.com', address: '56 Bạch Đằng', city: 'Đà Nẵng' },
];

async function main() {
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected to MongoDB');

  const [products, user1, user2] = await Promise.all([
    Product.find({ status: true, 'variants.0': { $exists: true } }).lean<any[]>(),
    User.findOne({ email: 'user1@test.com' }).lean<any>(),
    User.findOne({ email: 'user2@test.com' }).lean<any>(),
  ]);
  if (!products.length || !user1 || !user2) {
    throw new Error('Chưa có sản phẩm hoặc user mẫu. Chạy `npm run seed` trước.');
  }

  const removed = await Order.deleteMany({ seed_tag: TAG });
  if (removed.deletedCount) console.log(`🗑️  Đã xóa ${removed.deletedCount} đơn mẫu cũ`);

  const rand = rng(20261205);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  const now = Date.now();
  const spanMs = DAYS * 24 * 3600 * 1000;
  const docs: any[] = [];

  for (let i = 0; i < COUNT; i++) {
    // Rải đều theo thời gian (cũ -> mới), lệch ngẫu nhiên trong ngày
    const created = new Date(now - spanMs + ((i + rand() * 0.8) / COUNT) * spanMs);

    // Chủ đơn: user1 (~40%), user2 (~30%), khách (~30%)
    const r = rand();
    let owner: { user_id: Types.ObjectId | null; email: string; name: string; phone: string; address: string; city: string };
    if (r < 0.4) {
      const a = user1.addresses?.[0] ?? {};
      owner = { user_id: user1._id, email: user1.email, name: a.recipient_name ?? user1.full_name, phone: a.phone ?? user1.phone, address: a.address_line ?? '456 Lê Lợi', city: a.city ?? 'TP. Hồ Chí Minh' };
    } else if (r < 0.7) {
      const a = user2.addresses?.[0] ?? {};
      owner = { user_id: user2._id, email: user2.email, name: a.recipient_name ?? user2.full_name, phone: a.phone ?? user2.phone, address: a.address_line ?? '789 Trần Hưng Đạo', city: a.city ?? 'Hà Nội' };
    } else {
      const g = pick(GUESTS);
      owner = { user_id: null, email: g.email, name: g.name, phone: g.phone, address: g.address, city: g.city };
    }

    // 1–3 dòng hàng
    const items: any[] = [];
    const used = new Set<string>();
    const lines = 1 + Math.floor(rand() * 3);
    for (let k = 0; k < lines; k++) {
      const p = pick(products);
      const v = pick<any>(p.variants);
      if (used.has(String(v._id))) continue;
      used.add(String(v._id));
      const quantity = 1 + Math.floor(rand() * 3);
      const unit = v.discount_price ?? v.selling_price;
      const img = (p.images ?? []).find((m: any) => String(m.variant_id) === String(v._id)) ?? (p.images ?? [])[0];
      items.push({
        variant_id: v._id, product_name: p.name, variant_name: v.variant_name ?? '', color: v.color ?? '', size: v.size ?? '',
        image_path: img?.image_path ?? null, quantity, unit_price: unit, total_price: unit * quantity,
      });
    }

    const subtotal = items.reduce((s, it) => s + it.total_price, 0);
    const vat = Math.round((subtotal * VAT_PERCENT) / 100);
    const total = subtotal + SHIPPING_CHARGE + vat;

    // Đơn càng cũ càng dễ ở trạng thái cuối: 1=Chờ, 2=Xác nhận, 3=Đang giao, 4=Đã giao
    const age = (now - created.getTime()) / spanMs; // 0 (mới) .. 1 (cũ)
    const status = rand() < age * 0.6 ? (rand() < 0.65 ? 4 : 3) : age < 0.35 && rand() < 0.5 ? 1 : 1 + Math.floor(rand() * 3);
    const history = [];
    for (let s = 1; s <= status; s++) history.push({ status: s, changed_at: new Date(created.getTime() + (s - 1) * 5 * 3600 * 1000) });

    docs.push({
      user_id: owner.user_id, guest_email: owner.email, coupon_id: null, coupon_code: null,
      loyalty_points_used: 0, loyalty_points_earned: 0, items,
      shipping: { recipient_name: owner.name, phone: owner.phone, address_line: owner.address, city: owner.city },
      subtotal, shipping_charge: SHIPPING_CHARGE, vat, discount_amount: 0, total,
      current_status: status, status_history: history, created_at: created, seed_tag: TAG,
    });
  }

  await Order.insertMany(docs);

  const byStatus = [1, 2, 3, 4].map((s) => `${s}: ${docs.filter((d) => d.current_status === s).length}`).join(' | ');
  console.log(`🎉 Đã tạo ${docs.length} đơn mẫu (trạng thái ${byStatus})`);
  console.log(`   Từ ${docs[0].created_at.toISOString().slice(0, 10)} đến ${docs[docs.length - 1].created_at.toISOString().slice(0, 10)}`);
  await mongoose.disconnect();
}

main().catch((err) => { console.error(err); process.exit(1); });
