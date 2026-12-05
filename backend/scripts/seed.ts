import mongoose, { Types } from 'mongoose';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/pcstore';

const CategorySchema = new mongoose.Schema({ name: String, slug: String });
const BrandSchema = new mongoose.Schema({ name: String, logo_path: String });
const ProductSchema = new mongoose.Schema({
  category_id: mongoose.Schema.Types.ObjectId,
  category_name: String,
  brand_id: mongoose.Schema.Types.ObjectId,
  brand_name: String,
  name: String, slug: String,
  short_description: String,
  tags: [String],
  is_new: Boolean, is_best_seller: Boolean, status: Boolean,
  avg_rating: { type: Number, default: 0 },
  review_count: { type: Number, default: 0 },
  variants: [{
    _id: mongoose.Schema.Types.ObjectId,   // ← điểm 1: tự gán _id
    sku: String, variant_name: String, color: String, size: String,
    selling_price: Number, discount_price: Number,
    stock_quantity: Number, status: Boolean,
  }],
  images: [{
    variant_id: mongoose.Schema.Types.ObjectId,
    image_path: String, sort_order: Number,
  }],
  created_at: Date, updated_at: Date,       // ← điểm 2: khai báo thủ công
}, { timestamps: false });                  // tắt auto timestamps khi seed trực tiếp

const Category = mongoose.model('Category', CategorySchema);
const Brand = mongoose.model('Brand', BrandSchema);
const Product = mongoose.model('Product', ProductSchema);
const User = mongoose.model('User', new mongoose.Schema({
  email: String, full_name: String, phone: String,
  password: String, provider: String, account_source: Number,
  loyalty_points: { type: Number, default: 0 },
  is_banned: { type: Boolean, default: false },
  addresses: Array,
  created_at: Date, updated_at: Date,
}));
const Admin = mongoose.model('Admin', new mongoose.Schema({
  name: String, email: String, password: String, created_at: Date,
}));
const Coupon = mongoose.model('Coupon', new mongoose.Schema({
  code: String, discount_percent: Number, max_usage: Number,
  used_count: { type: Number, default: 0 }, created_at: Date,
}));
const Settings = mongoose.model('Settings', new mongoose.Schema({
  vat_percent: Number, shipping_charge: Number, shop_name: String,
  contact_email: String, contact_phone: String, address: String, logo_path: String,
}));

function slug(str: string) {
  return str.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}
const SEED_DIR = process.env.SEED_DIR || path.join(__dirname, '..', 'seed');
const STRICT = process.env.SEED_STRICT === 'true';

// Đọc file Extended JSON ($oid, $date) bằng bộ BSON đi kèm mongoose để _id đúng kiểu ObjectId
function readSeed(file: string): any[] {
  const p = path.join(SEED_DIR, file);
  if (!fs.existsSync(p)) {
    throw new Error(`Không tìm thấy ${p}. Đặt categories.json, brands.json, products.json vào backend/seed/`);
  }
  const data = mongoose.mongo.BSON.EJSON.parse(fs.readFileSync(p, 'utf-8'), { relaxed: true });
  if (!Array.isArray(data)) throw new Error(`${file} phải là một mảng JSON`);
  return data as any[];
}

// Lỗi dữ liệu làm app hỏng: dừng seed và nói rõ sản phẩm nào
function validateSeed(cats: any[], brands: any[], products: any[]) {
  const catIds = new Set(cats.map((c) => String(c._id)));
  const brandIds = new Set(brands.map((b) => String(b._id)));
  const slugs = new Set<string>();
  for (const p of products) {
    if (!catIds.has(String(p.category_id))) throw new Error(`"${p.name}": category_id không có trong categories.json`);
    if (!brandIds.has(String(p.brand_id))) throw new Error(`"${p.name}": brand_id không có trong brands.json`);
    if (slugs.has(p.slug)) throw new Error(`Slug trùng: ${p.slug}`);
    slugs.add(p.slug);
    if (!Array.isArray(p.variants) || p.variants.length < 2) {
      throw new Error(`\"${p.name}\": cần ít nhất 2 biến thể`);
    }
    for (const v of p.variants) {
      if (!v.color || !String(v.color).trim()) throw new Error(`\"${p.name}\": biến thể ${v.sku} thiếu màu sắc`);
      if (!Number.isFinite(v.stock_quantity) || v.stock_quantity < 0) throw new Error(`\"${p.name}\": biến thể ${v.sku} có tồn kho không hợp lệ`);
      if (!Number.isFinite(v.selling_price) || v.selling_price <= 0) throw new Error(`\"${p.name}\": biến thể ${v.sku} có giá không hợp lệ`);
    }
    const variantIds = new Set((p.variants ?? []).map((v: any) => String(v._id)));
    for (const img of p.images ?? []) {
      if (img.variant_id && !variantIds.has(String(img.variant_id))) {
        throw new Error(`"${p.name}": ảnh trỏ tới variant_id không tồn tại`);
      }
    }
  }
}

// Cảnh báo các mục chưa đạt rubrik; SEED_STRICT=true thì dừng nếu còn cảnh báo
function reportSeed(products: any[], brands: any[]) {
  const warns: string[] = [];
  const count = (fn: (p: any) => boolean) => products.filter(fn).length;
  if (products.length < 50) warns.push(`Chỉ có ${products.length} sản phẩm (rubrik: 50+)`);
  const lt2 = count((p) => (p.variants?.length ?? 0) < 2);
  if (lt2) warns.push(`${lt2} sản phẩm có dưới 2 variants (rubrik: ≥2)`);
  const lt3 = count((p) => (p.images?.length ?? 0) < 3);
  if (lt3) console.log(`  ℹ️  ${lt3} sản phẩm chưa đủ 3 ảnh; nhóm sẽ bổ sung ảnh thật sau`);
  const lt5 = count((p) => String(p.short_description ?? '').split('\n').filter(Boolean).length < 5);
  if (lt5) warns.push(`${lt5} sản phẩm có mô tả dưới 5 dòng`);
  const missingColor = products.reduce((n, p) => n + (p.variants ?? []).filter((v: any) => !String(v.color ?? '').trim()).length, 0);
  if (missingColor) warns.push(`${missingColor} biến thể thiếu màu sắc`);

  if (!products.some((p) => p.is_best_seller)) warns.push('Không có sản phẩm nào is_best_seller');
  if (!products.some((p) => p.is_new)) warns.push('Không có sản phẩm nào is_new');
  const samePrice = products.flatMap((p) => p.variants ?? []).filter((v: any) => v.selling_price === 1000000).length;
  if (samePrice > 5) warns.push(`${samePrice} variant giá đúng 1.000.000 (có thể là giá giả)`);

  warns.forEach((w) => console.log(`  ⚠️  ${w}`));
  if (STRICT && warns.length) throw new Error(`SEED_STRICT: còn ${warns.length} cảnh báo, sửa dữ liệu rồi chạy lại`);
}

async function main() {
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected to MongoDB');

  // Chạy trong Docker mỗi lần `up`: bỏ qua nếu đã có dữ liệu để không xóa dữ liệu thật.
  if (process.env.SEED_FORCE !== 'true' && (await Product.countDocuments()) > 0) {
    console.log('⏭️  DB đã có dữ liệu, bỏ qua seed (đặt SEED_FORCE=true để seed lại)');
    await mongoose.disconnect();
    return;
  }

  await Promise.all([
    Category.deleteMany({}), Brand.deleteMany({}), Product.deleteMany({}),
    User.deleteMany({}), Admin.deleteMany({}), Coupon.deleteMany({}), Settings.deleteMany({}),
  ]);
  console.log('🗑️  Cleared existing data');

  const now = new Date(); // ← điểm 2: dùng chung cho tất cả

  // 1. SETTINGS
  await Settings.create({
    vat_percent: 10, shipping_charge: 30000, shop_name: 'PCStore',
    contact_email: 'support@pcstore.vn', contact_phone: '1900 1234',
    address: '123 Nguyễn Văn Linh, Q.7, TP.HCM', logo_path: '/images/logo.png',
  });

  // 2–4. CATEGORIES, BRANDS, PRODUCTS: đọc từ backend/seed/*.json (giữ nguyên _id)
  const categoriesData = readSeed('categories.json');
  const brandsData = readSeed('brands.json');
  const productsData = readSeed('products.json');

  validateSeed(categoriesData, brandsData, productsData);
  reportSeed(productsData, brandsData);

  await Category.insertMany(categoriesData);
  await Brand.insertMany(brandsData);
  await Product.insertMany(productsData);
  const count = productsData.length;
  console.log(`  ✅ ${categoriesData.length} danh mục, ${brandsData.length} thương hiệu, ${count} sản phẩm`);

  // 5. ADMIN
  const bcrypt = await import('bcrypt');
  const hashedAdmin = await bcrypt.hash('Admin@123456', 10);
  await Admin.create({
    name: 'Admin PCStore', email: 'admin@pcstore.vn',
    password: hashedAdmin, created_at: now,
  });

  // 6. USERS
  const hashedUser = await bcrypt.hash('User@123456', 10);
  await User.create({
    email: 'user1@test.com', full_name: 'Nguyễn Văn Test',
    phone: '0901234567', password: hashedUser,
    provider: 'local', account_source: 1, loyalty_points: 150,
    is_banned: false,
    addresses: [{
      _id: new Types.ObjectId(),
      recipient_name: 'Nguyễn Văn Test', phone: '0901234567',
      address_line: '456 Lê Lợi', city: 'TP. Hồ Chí Minh', is_default: true,
    }],
    created_at: now, updated_at: now,
  });
  await User.create({
    email: 'user2@test.com', full_name: 'Trần Thị Demo',
    phone: '0912345678', password: hashedUser,
    provider: 'local', account_source: 1, loyalty_points: 0,
    is_banned: false,
    addresses: [{
      _id: new Types.ObjectId(),
      recipient_name: 'Trần Thị Demo', phone: '0912345678',
      address_line: '789 Trần Hưng Đạo', city: 'Hà Nội', is_default: true,
    }],
    created_at: now, updated_at: now,
  });

  // 7. COUPONS
  await Coupon.insertMany([
    { code: 'SAVE1', discount_percent: 10, max_usage: 10, used_count: 0, created_at: now },
    { code: 'TEST2', discount_percent: 15, max_usage: 5,  used_count: 0, created_at: now },
    { code: 'PCST3', discount_percent: 20, max_usage: 3,  used_count: 0, created_at: now },
    { code: 'VIP4X', discount_percent: 25, max_usage: 2,  used_count: 0, created_at: now },
    { code: 'SALE5', discount_percent: 5,  max_usage: 10, used_count: 3, created_at: now },
  ]);

  console.log(`\n🎉 Seed hoàn tất: ${count} sản phẩm, ${productsData.reduce((n, p) => n + p.variants.length, 0)} biến thể, 2 users, 1 admin, 5 coupons`);
  await mongoose.disconnect();
}

main().catch(err => { console.error(err); process.exit(1); });