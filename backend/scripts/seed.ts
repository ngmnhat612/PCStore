import mongoose, { Types } from 'mongoose';
import * as dotenv from 'dotenv';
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
function rand(min: number, max: number) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

async function main() {
  await mongoose.connect(MONGODB_URI);
  console.log('✅ Connected to MongoDB');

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

  // 2. CATEGORIES
  const cats = await Category.insertMany([
    { name: 'Laptop', slug: 'laptop' },
    { name: 'PC Gaming', slug: 'pc-gaming' },
    { name: 'CPU / Vi xử lý', slug: 'cpu' },
    { name: 'RAM', slug: 'ram' },
    { name: 'Ổ cứng SSD', slug: 'ssd' },
    { name: 'Card màn hình (GPU)', slug: 'gpu' },
    { name: 'Màn hình', slug: 'man-hinh' },
  ]);
  const catMap: Record<string, any> = {};
  cats.forEach(c => { catMap[c.slug] = c; });

  // 3. BRANDS — ← điểm 3: viết hoa đúng chuẩn khớp collection
  const brands = await Brand.insertMany([
    { name: 'ASUS', logo_path: '/images/brands/asus.png' },
    { name: 'MSI', logo_path: '/images/brands/msi.png' },
    { name: 'Intel', logo_path: '/images/brands/intel.png' },
    { name: 'AMD', logo_path: '/images/brands/amd.png' },
    { name: 'Samsung', logo_path: '/images/brands/samsung.png' },
    { name: 'Kingston', logo_path: '/images/brands/kingston.png' },
    { name: 'WD', logo_path: '/images/brands/wd.png' },
    { name: 'Nvidia', logo_path: '/images/brands/nvidia.png' },
    { name: 'LG', logo_path: '/images/brands/lg.png' },
    { name: 'Dell', logo_path: '/images/brands/dell.png' },
  ]);
  const brandMap: Record<string, any> = {};
  brands.forEach(b => { brandMap[b.name] = b; });

  // helper tạo variants với _id tự gán
  function makeVariants(list: any[]) {
    return list.map((v, i) => ({
      _id: new Types.ObjectId(),            // ← điểm 1
      sku: v.sku,
      variant_name: v.name,
      color: v.color,
      size: v.size || '',
      selling_price: v.price,
      discount_price: v.discount ?? null,
      stock_quantity: v.stock,
      status: true,
    }));
  }

  function makeImages(slugStr: string, count = 3) {
    return Array.from({ length: count }, (_, i) => ({
      variant_id: null,
      image_path: `/images/products/${slugStr}-${i + 1}.jpg`,
      sort_order: i,
    }));
  }

  // 4. PRODUCTS — dùng Model.create() từng cái, tự điền created_at/updated_at
  const productsData = [
    // === LAPTOP ===
    {
      name: 'ASUS ROG Strix G16 2024', cat: 'laptop', brand: 'ASUS',
      desc: 'Laptop gaming cao cấp với chip Intel Core i9 thế hệ 14 và RTX 4070 mạnh mẽ.\nMàn hình 165Hz QHD cho trải nghiệm hình ảnh sắc nét, mượt mà.\nHệ thống tản nhiệt ROG vượt trội với 4 ống dẫn nhiệt và 2 quạt lớn.\nBàn phím RGB per-key tùy chỉnh từng phím qua Armoury Crate.\nPin 90Wh với sạc nhanh 100W, dùng được 6–8 tiếng văn phòng.',
      tags: ['gaming', 'laptop', 'rog'], is_new: true, is_best_seller: true,
      variants: [
        { sku: 'ROG-G16-I9-4070', name: 'Core i9 / RTX 4070 / 16GB / 1TB', color: 'Eclipse Gray', size: '16"', price: 45990000, discount: 42990000, stock: 15 },
        { sku: 'ROG-G16-I7-4060', name: 'Core i7 / RTX 4060 / 16GB / 512GB', color: 'Eclipse Gray', size: '16"', price: 35990000, discount: 33490000, stock: 20 },
      ],
    },
    {
      name: 'MSI Titan GT77 HX', cat: 'laptop', brand: 'MSI',
      desc: 'Laptop gaming đỉnh cao với Intel Core i9-13980HX và RTX 4090 laptop GPU.\nMàn hình 4K 144Hz Mini LED với độ sáng đỉnh 1000 nits, màu sắc chuẩn DCI-P3.\nHệ thống làm mát Cooler Boost Titan với 2 quạt và 10 ống dẫn nhiệt.\nBàn phím cơ Cherry MX Ultra Low Profile tích hợp RGB per-key.\nKết nối đầy đủ: Thunderbolt 4, HDMI 2.1, WiFi 6E, Bluetooth 5.3.',
      tags: ['gaming', 'laptop', '4k'], is_new: true, is_best_seller: false,
      variants: [
        { sku: 'MSI-GT77-I9-4090', name: 'i9 / RTX 4090 / 64GB / 4TB', color: 'Black', size: '17.3"', price: 89990000, discount: null, stock: 5 },
        { sku: 'MSI-GT77-I9-4080', name: 'i9 / RTX 4080 / 32GB / 2TB', color: 'Black', size: '17.3"', price: 69990000, discount: 65990000, stock: 8 },
      ],
    },
    {
      name: 'Dell XPS 15 9530', cat: 'laptop', brand: 'Dell',
      desc: 'Laptop đa năng cao cấp với thiết kế nhôm mỏng nhẹ chỉ 1.86kg.\nMàn hình OLED 3.5K cảm ứng với độ chính xác màu Delta E < 2.\nIntel Core i7-13700H kết hợp RTX 4060 cho hiệu năng đồ họa mạnh mẽ.\nPin 86Wh với sạc nhanh 130W, đầy từ 0–80% trong 60 phút.\nLý tưởng cho đồ họa, video editing và làm việc chuyên nghiệp di động.',
      tags: ['ultrabook', 'oled', 'dell'], is_new: false, is_best_seller: true,
      variants: [
        { sku: 'XPS15-I7-16-512', name: 'i7 / RTX 4060 / 16GB / 512GB / OLED', color: 'Platinum Silver', size: '15.6"', price: 52990000, discount: 49990000, stock: 12 },
        { sku: 'XPS15-I7-32-1TB', name: 'i7 / RTX 4060 / 32GB / 1TB / OLED', color: 'Platinum Silver', size: '15.6"', price: 61990000, discount: null, stock: 7 },
      ],
    },
    {
      name: 'ASUS Zenbook 14 OLED', cat: 'laptop', brand: 'ASUS',
      desc: 'Ultrabook siêu mỏng nhẹ chỉ 1.2kg với thiết kế Ceraluminum độc quyền.\nMàn hình OLED 2.8K 90Hz với tỉ lệ 90% màn hình trên mặt trước.\nAMD Ryzen 7 7745HX mang lại hiệu năng vượt trội tiết kiệm điện.\nPin 75Wh với sạc nhanh 65W qua USB-C, hỗ trợ Thunderbolt 4.\nCổng kết nối đầy đủ: 2x USB-A, 2x Thunderbolt 4, HDMI 2.1, SD card.',
      tags: ['ultrabook', 'oled', 'amd'], is_new: true, is_best_seller: false,
      variants: [
        { sku: 'ZB14-R7-16-512', name: 'Ryzen 7 / 16GB / 512GB', color: 'Sandstone Beige', size: '14"', price: 24990000, discount: 22990000, stock: 25 },
        { sku: 'ZB14-R7-32-1TB', name: 'Ryzen 7 / 32GB / 1TB', color: 'Ponder Blue', size: '14"', price: 29990000, discount: 27490000, stock: 18 },
      ],
    },
    {
      name: 'MSI Modern 15 B13M', cat: 'laptop', brand: 'MSI',
      desc: 'Laptop văn phòng mỏng nhẹ 1.7kg với thiết kế tinh tế chuyên nghiệp.\nIntel Core i5-1335U 10 nhân tiết kiệm điện, hiệu năng đa nhiệm tốt.\nMàn hình IPS FHD 60Hz chống chói, góc nhìn rộng 178 độ.\nBàn phím full-size thoải mái với hành trình phím 1.5mm.\nPin 53Wh dùng được cả ngày làm việc, sạc qua USB-C tiện lợi.',
      tags: ['vanphong', 'mong-nhe'], is_new: false, is_best_seller: true,
      variants: [
        { sku: 'MOD15-I5-8-512', name: 'i5 / 8GB / 512GB', color: 'Classic Black', size: '15.6"', price: 14990000, discount: 13490000, stock: 30 },
        { sku: 'MOD15-I7-16-512', name: 'i7 / 16GB / 512GB', color: 'Urban Silver', size: '15.6"', price: 18990000, discount: 17490000, stock: 22 },
      ],
    },

    // === CPU ===
    {
      name: 'Intel Core i9-14900K', cat: 'cpu', brand: 'Intel',
      desc: 'CPU flagship Intel thế hệ 14 với 24 nhân (8P+16E) và 32 luồng xử lý.\nXung nhịp boost lên đến 6.0GHz — kỷ lục hiệu năng đơn nhân.\nTiến trình Intel 7 (10nm ESF) tối ưu hiệu năng trên mỗi watt.\nHỗ trợ DDR4 và DDR5, PCIe 5.0 x16, Thunderbolt 4 tích hợp.\nLý tưởng cho gaming 4K, streaming đồng thời và workstation chuyên nghiệp.',
      tags: ['cpu', 'intel', 'flagship'], is_new: true, is_best_seller: true,
      variants: [
        { sku: 'I9-14900K-BOX', name: 'Core i9-14900K (Box)', color: 'N/A', size: 'LGA1700', price: 12990000, discount: 11990000, stock: 20 },
        { sku: 'I9-14900KS-BOX', name: 'Core i9-14900KS (Box)', color: 'N/A', size: 'LGA1700', price: 15490000, discount: null, stock: 10 },
      ],
    },
    {
      name: 'AMD Ryzen 9 7950X', cat: 'cpu', brand: 'AMD',
      desc: 'CPU workstation AMD với 16 nhân 32 luồng, xung nhịp boost 5.7GHz.\nKiến trúc Zen 4 trên tiến trình TSMC 5nm mang lại IPC tăng 13%.\nHỗ trợ DDR5-5200MHz và PCIe 5.0 cho băng thông tối đa.\nTDP 170W với khả năng ép xung linh hoạt qua AMD Precision Boost.\nHiệu năng đa nhân hàng đầu cho render 3D, compile code và AI workload.',
      tags: ['cpu', 'amd', 'workstation'], is_new: false, is_best_seller: true,
      variants: [
        { sku: 'R9-7950X-TRAY', name: 'Ryzen 9 7950X (Tray)', color: 'N/A', size: 'AM5', price: 14990000, discount: 13490000, stock: 15 },
        { sku: 'R9-7950X3D-BOX', name: 'Ryzen 9 7950X3D (Box)', color: 'N/A', size: 'AM5', price: 17490000, discount: null, stock: 8 },
      ],
    },
    {
      name: 'Intel Core i5-13600K', cat: 'cpu', brand: 'Intel',
      desc: 'CPU tầm trung tốt nhất phân khúc với 14 nhân (6P+8E) 20 luồng.\nXung nhịp boost 5.1GHz, hiệu năng gaming ngang ngửa thế hệ trước flagship.\nTDP 125W (PL1), hỗ trợ Intel Turbo Boost Max Technology 3.0.\nTích hợp Intel UHD Graphics 770 cho xuất hình ảnh khi không có GPU rời.\nGiá thành hợp lý, lý tưởng cho build PC gaming mid-range mạnh mẽ.',
      tags: ['cpu', 'intel', 'gaming'], is_new: false, is_best_seller: true,
      variants: [
        { sku: 'I5-13600K-BOX', name: 'Core i5-13600K (Box)', color: 'N/A', size: 'LGA1700', price: 7490000, discount: 6990000, stock: 35 },
        { sku: 'I5-13600KF-BOX', name: 'Core i5-13600KF (Box)', color: 'N/A', size: 'LGA1700', price: 6990000, discount: 6490000, stock: 28 },
      ],
    },
    {
      name: 'AMD Ryzen 5 7600X', cat: 'cpu', brand: 'AMD',
      desc: 'CPU gaming hiệu năng cao với 6 nhân 12 luồng, boost 5.3GHz.\nZen 4 trên TSMC 5nm mang lại hiệu năng vượt bậc so với thế hệ trước.\nHỗ trợ DDR5-5200 và PCIe 5.0 — nền tảng AM5 đảm bảo nâng cấp lâu dài.\nTDP 105W, hiệu quả nhiệt tốt với tản nhiệt tầm trung.\nLựa chọn hoàn hảo cho gaming 1080p và 1440p với ngân sách hợp lý.',
      tags: ['cpu', 'amd', 'gaming'], is_new: false, is_best_seller: false,
      variants: [
        { sku: 'R5-7600X-BOX', name: 'Ryzen 5 7600X (Box)', color: 'N/A', size: 'AM5', price: 5490000, discount: 4990000, stock: 40 },
        { sku: 'R5-7600-BOX', name: 'Ryzen 5 7600 (Box)', color: 'N/A', size: 'AM5', price: 4790000, discount: 4490000, stock: 32 },
      ],
    },

    // === GPU ===
    {
      name: 'ASUS ROG Strix RTX 4090 OC', cat: 'gpu', brand: 'ASUS',
      desc: 'Card đồ họa flagship với 24GB GDDR6X và boost clock 2640MHz.\nHệ thống tản nhiệt 3 quạt Axial-tech với buồng ngăn kép hiệu quả cao.\nHỗ trợ DLSS 3.5, Frame Generation và ray tracing thế hệ 3.\nKết nối 3x DisplayPort 1.4a và 2x HDMI 2.1, xuất hình đến 4 màn hình.\nLý tưởng cho gaming 4K 120fps, rendering và AI workload chuyên nghiệp.',
      tags: ['gpu', 'nvidia', 'flagship', '4k'], is_new: true, is_best_seller: false,
      variants: [
        { sku: 'RTX4090-ROG-OC', name: 'ROG-STRIX-RTX4090-O24G OC', color: 'Black', size: '24GB GDDR6X', price: 42990000, discount: 39990000, stock: 8 },
        { sku: 'RTX4090-ROG-STD', name: 'ROG-STRIX-RTX4090-24G', color: 'Black', size: '24GB GDDR6X', price: 39990000, discount: null, stock: 5 },
      ],
    },
    {
      name: 'MSI Gaming RTX 4070 Ti Super', cat: 'gpu', brand: 'MSI',
      desc: 'RTX 4070 Ti Super 16GB GDDR6X với kiến trúc Ada Lovelace tiên tiến.\nHỗ trợ DLSS 3.5 và Frame Generation tăng FPS lên đến 2–4 lần.\nTản nhiệt TWIN FROZR 9 với 2 quạt Torx 5.0 siêu êm ái.\nBoost clock 2670MHz, hiệu năng gaming 1440p và 4K xuất sắc.\nMức giá hợp lý hơn RTX 4080 nhưng hiệu năng chênh lệch không đáng kể.',
      tags: ['gpu', 'nvidia', 'gaming'], is_new: true, is_best_seller: true,
      variants: [
        { sku: 'RTX4070TIS-MSI-X', name: 'RTX 4070 Ti Super 16G Gaming X Slim', color: 'Black/Red', size: '16GB GDDR6X', price: 22990000, discount: 21490000, stock: 15 },
        { sku: 'RTX4070TIS-MSI-V', name: 'RTX 4070 Ti Super 16G Ventus 3X OC', color: 'Black', size: '16GB GDDR6X', price: 20990000, discount: 19990000, stock: 20 },
      ],
    },
    {
      name: 'AMD Radeon RX 7900 XTX', cat: 'gpu', brand: 'AMD',
      desc: 'Card đồ họa flagship AMD với 24GB GDDR6 bus 384-bit băng thông cao.\nKiến trúc RDNA 3 với Infinity Cache thế hệ 2 giảm độ trễ bộ nhớ.\nHỗ trợ FSR 3 với Frame Generation tương tự DLSS 3 của Nvidia.\nRay tracing cải tiến với Ray Accelerator thế hệ 2 trên mỗi CU.\nGiá thành cạnh tranh, hiệu năng ngang ngửa RTX 4080 ở nhiều tựa game.',
      tags: ['gpu', 'amd', 'rdna3'], is_new: false, is_best_seller: false,
      variants: [
        { sku: 'RX7900XTX-REF', name: 'RX 7900 XTX 24GB Reference', color: 'Black/Red', size: '24GB GDDR6', price: 24990000, discount: 22990000, stock: 10 },
        { sku: 'RX7900XT-REF', name: 'RX 7900 XT 20GB', color: 'Black/Red', size: '20GB GDDR6', price: 18990000, discount: 17490000, stock: 12 },
      ],
    },

    // === RAM ===
    {
      name: 'Kingston Fury Beast DDR5 RGB', cat: 'ram', brand: 'Kingston',
      desc: 'RAM DDR5 hiệu năng cao với tản nhiệt nhôm nguyên khối và đèn RGB Infrared Sync.\nHỗ trợ Intel XMP 3.0 và AMD EXPO — plug & play tự động overclock.\nDung lượng lớn, lý tưởng cho workstation, gaming và content creation.\nTần số 5200–6000MHz với độ trễ CL36–CL40 cân bằng tối ưu.\nBảo hành lifetime, chứng nhận tương thích với các bo mạch chủ DDR5 hàng đầu.',
      tags: ['ram', 'ddr5', 'rgb'], is_new: true, is_best_seller: true,
      variants: [
        { sku: 'FURY-DDR5-16G-5200', name: '16GB (2x8GB) DDR5-5200MHz', color: 'Black', size: '16GB Kit', price: 1890000, discount: 1690000, stock: 50 },
        { sku: 'FURY-DDR5-32G-5200', name: '32GB (2x16GB) DDR5-5200MHz', color: 'Black', size: '32GB Kit', price: 3490000, discount: 3190000, stock: 35 },
      ],
    },
    {
      name: 'Samsung DDR5 4800MHz SODIMM', cat: 'ram', brand: 'Samsung',
      desc: 'RAM laptop DDR5 chính hãng Samsung với chip DRAM sản xuất bởi Samsung.\nTiêu chuẩn JEDEC DDR5-4800 đảm bảo tương thích tối đa mọi laptop DDR5.\nDung lượng 8GB và 16GB phù hợp nâng cấp hoặc bổ sung RAM slot trống.\nĐiện áp 1.1V tiết kiệm điện hơn DDR4, giảm nhiệt độ hoạt động.\nBảo hành chính hãng Samsung Việt Nam, an tâm sử dụng lâu dài.',
      tags: ['ram', 'ddr5', 'laptop', 'sodimm'], is_new: false, is_best_seller: false,
      variants: [
        { sku: 'SAM-DDR5-8G-SO', name: '8GB DDR5-4800 SODIMM', color: 'Green PCB', size: '8GB', price: 690000, discount: 629000, stock: 60 },
        { sku: 'SAM-DDR5-16G-SO', name: '16GB DDR5-4800 SODIMM', color: 'Green PCB', size: '16GB', price: 1290000, discount: 1190000, stock: 45 },
      ],
    },

    // === SSD ===
    {
      name: 'Samsung 990 Pro NVMe M.2', cat: 'ssd', brand: 'Samsung',
      desc: 'SSD NVMe PCIe 4.0 hàng đầu với tốc độ đọc tuần tự 7450MB/s.\nGhi tuần tự 6900MB/s — nhanh nhất phân khúc PCIe 4.0 hiện tại.\nChip Samsung V-NAND TLC thế hệ 7 với DRAM cache tối ưu độ trễ.\nTản nhiệt nickel coating tích hợp giữ nhiệt độ hoạt động ổn định.\nBảo hành 5 năm, TBW lên đến 1200TB (2TB), lý tưởng cho dùng lâu dài.',
      tags: ['ssd', 'nvme', 'pcie4', 'samsung'], is_new: false, is_best_seller: true,
      variants: [
        { sku: '990PRO-1TB', name: '1TB M.2 NVMe PCIe 4.0', color: 'Black', size: '1TB', price: 2290000, discount: 1990000, stock: 45 },
        { sku: '990PRO-2TB', name: '2TB M.2 NVMe PCIe 4.0', color: 'Black', size: '2TB', price: 3990000, discount: 3590000, stock: 30 },
      ],
    },
    {
      name: 'WD Black SN850X NVMe', cat: 'ssd', brand: 'WD',
      desc: 'SSD gaming tối ưu hóa với tốc độ đọc 7300MB/s cho load game siêu nhanh.\nCông nghệ WD_BLACK Dashboard theo dõi hiệu năng và nhiệt độ realtime.\nGame Mode 2.0 tự động phát hiện và tối ưu tốc độ theo workload gaming.\nHỗ trợ PlayStation 5 chính thức — cắm vào là dùng không cần cấu hình.\nPhiên bản heatsink tích hợp giữ nhiệt tốt cho bo mạch không có M.2 cover.',
      tags: ['ssd', 'nvme', 'gaming', 'ps5'], is_new: true, is_best_seller: true,
      variants: [
        { sku: 'SN850X-1TB', name: '1TB M.2 NVMe (No Heatsink)', color: 'Black', size: '1TB', price: 2090000, discount: 1890000, stock: 40 },
        { sku: 'SN850X-2TB-HS', name: '2TB M.2 NVMe + Heatsink', color: 'Black', size: '2TB', price: 4290000, discount: 3990000, stock: 25 },
      ],
    },

    // === MÀN HÌNH ===
    {
      name: 'LG UltraGear 27GP950-B 4K 144Hz', cat: 'man-hinh', brand: 'LG',
      desc: 'Màn hình gaming 4K Nano IPS với tần số quét 144Hz mượt mà.\nHỗ trợ HDMI 2.1 48Gbps — cắm trực tiếp PS5/Xbox Series X full 4K 120fps.\nĐộ phủ màu 98% DCI-P3, HDR600 với 1000 nits peak brightness.\nResponse time 1ms GtG, NVIDIA G-Sync Compatible và AMD FreeSync Premium Pro.\nThiết kế vành mỏng 3 cạnh, chân đế điều chỉnh chiều cao/xoay/nghiêng.',
      tags: ['monitor', '4k', '144hz', 'gaming'], is_new: false, is_best_seller: true,
      variants: [
        { sku: 'LG-27GP950-27', name: '27" 4K 144Hz Nano IPS', color: 'Black', size: '27"', price: 15990000, discount: 13990000, stock: 20 },
        { sku: 'LG-27GP950-32', name: '32" 4K 144Hz (32GQ950)', color: 'Black', size: '32"', price: 18990000, discount: 16990000, stock: 15 },
      ],
    },
    {
      name: 'ASUS ROG Swift PG27AQDM OLED', cat: 'man-hinh', brand: 'ASUS',
      desc: 'Màn hình OLED gaming 27" đầu tiên của ROG với tần số 240Hz.\nĐộ tương phản vô cực và thời gian phản hồi 0.03ms — không blur motion.\nĐộ phủ màu 99% DCI-P3 và 100% sRGB, Delta E < 2 chính xác tuyệt đối.\nAuto Pixel Refresh và Pixel Shift Technology ngăn hiện tượng burn-in OLED.\nDisplayHDR True Black 400 với peak brightness 1000 nits cho HDR ấn tượng.',
      tags: ['monitor', 'oled', '240hz', 'rog'], is_new: true, is_best_seller: false,
      variants: [
        { sku: 'PG27AQDM-QHD', name: '27" QHD OLED 240Hz', color: 'Black', size: '27"', price: 22990000, discount: 20990000, stock: 10 },
        { sku: 'PG32UCDM-4K', name: '32" 4K OLED 240Hz (PG32UCDM)', color: 'Black', size: '32"', price: 32990000, discount: null, stock: 6 },
      ],
    },

    // === PC GAMING ===
    {
      name: 'PC Gaming ASUS ROG Huracan G21CX', cat: 'pc-gaming', brand: 'ASUS',
      desc: 'PC gaming compact thiết kế tháp siêu nhỏ chỉ 12.5 lít thể tích.\nIntel Core i9 và RTX 4080 mạnh mẽ trong form factor mini-ITX độc đáo.\nHệ thống làm mát IceBlade Cooler độc quyền ASUS cho nhiệt độ ổn định.\nĐèn Aura Sync RGB đồng bộ với hệ sinh thái ROG/ASUS toàn bộ.\nKết nối đầy đủ: Thunderbolt 4, USB 3.2 Gen2, WiFi 6E, Bluetooth 5.3.',
      tags: ['pc-gaming', 'rog', 'compact'], is_new: true, is_best_seller: false,
      variants: [
        { sku: 'ROG-G21-I9-4080', name: 'i9-13900K / RTX 4080 / 32GB / 2TB', color: 'Black', size: 'Mini-ITX', price: 65990000, discount: 61990000, stock: 5 },
        { sku: 'ROG-G21-I7-4070', name: 'i7-13700K / RTX 4070 Ti / 16GB / 1TB', color: 'Black', size: 'Mini-ITX', price: 42990000, discount: 39990000, stock: 8 },
      ],
    },
    {
      name: 'MSI Aegis RS 13th', cat: 'pc-gaming', brand: 'MSI',
      desc: 'PC gaming tower với side panel kính cường lực và RGB Mystic Light toàn thân.\nIntel Core i7-13700KF và RTX 4070 Super cho gaming 1440p/4K mượt mà.\nDDR5 32GB tốc độ cao, NVMe PCIe 4.0 2TB cho load game siêu nhanh.\nTool-free side panel và dễ nâng cấp — mở ra là thấy ngay tất cả linh kiện.\nCổng kết nối mặt trước: 2x USB-A, 1x USB-C, 1x headphone, 1x mic.',
      tags: ['pc-gaming', 'msi', 'tower'], is_new: false, is_best_seller: true,
      variants: [
        { sku: 'AEGIS-I7-4070S', name: 'i7-13700KF / RTX 4070 Super / 32GB / 2TB', color: 'Black', size: 'Mid Tower', price: 38990000, discount: 35990000, stock: 10 },
        { sku: 'AEGIS-I5-4060TI', name: 'i5-13600K / RTX 4060 Ti / 16GB / 1TB', color: 'Black', size: 'Mid Tower', price: 24990000, discount: 22990000, stock: 15 },
      ],
    },
  ];

  let count = 0;
  for (const p of productsData) {
    const cat = catMap[p.cat];
    const brand = brandMap[p.brand];
    await Product.create({
      category_id: cat._id, category_name: cat.name,
      brand_id: brand._id, brand_name: brand.name,
      name: p.name, slug: slug(p.name),
      short_description: p.desc,
      tags: p.tags, is_new: p.is_new, is_best_seller: p.is_best_seller,
      status: true,
      avg_rating: rand(35, 50) / 10,
      review_count: rand(5, 120),
      variants: makeVariants(p.variants),
      images: makeImages(slug(p.name)),
      created_at: now, updated_at: now,   // ← điểm 2
    });
    count++;
    console.log(`  ✅ [${count}] ${p.name}`);
  }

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

  console.log(`\n🎉 Seed hoàn tất: ${count} sản phẩm, 2 users, 1 admin, 5 coupons`);
  await mongoose.disconnect();
}

main().catch(err => { console.error(err); process.exit(1); });