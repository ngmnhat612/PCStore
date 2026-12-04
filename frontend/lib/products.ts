import type { Product } from "@/lib/types";

export const products: Product[] = [
  {
    id: "p001", slug: "acer-nitro-v-15", tags: ["gaming", "học tập"], name: "Laptop Acer Nitro V 15 ANV15", brand: "Acer", category: "laptop", categoryLabel: "Laptop",
    price: 23990000, originalPrice: 25990000, rating: 4.8, reviewCount: 126, image: "/products/laptop.svg", images: ["/products/laptop.svg", "/products/laptop-2.svg", "/products/laptop-3.svg"], badge: "Bán chạy", isNew: true, isBestSeller: true,
    shortDescription: "Laptop gaming hiệu năng mạnh mẽ cho học tập, làm việc và giải trí.",
    description: ["Acer Nitro V 15 là lựa chọn dành cho người dùng cần một chiếc laptop gaming cân bằng giữa hiệu năng và tính di động.", "Bộ xử lý Intel Core thế hệ mới đáp ứng tốt các tác vụ đa nhiệm và phần mềm sáng tạo.", "Card đồ họa NVIDIA GeForce hỗ trợ chơi game phổ biến và tăng tốc các ứng dụng đồ họa.", "Màn hình tần số quét cao mang lại chuyển động mượt mà khi chơi game và làm việc.", "Hệ thống tản nhiệt được thiết kế để duy trì hiệu năng ổn định trong những phiên sử dụng dài.", "Máy có thể nâng cấp bộ nhớ và lưu trữ tùy theo cấu hình biến thể."],
    specs: [{ label: "CPU", value: "Intel Core i7" }, { label: "GPU", value: "NVIDIA GeForce RTX" }, { label: "Màn hình", value: "15.6 inch, 144Hz" }, { label: "Bảo hành", value: "24 tháng" }],
    variants: [{ id: "v1", label: "16GB RAM · 512GB SSD", price: 23990000, stock: 12 }, { id: "v2", label: "32GB RAM · 1TB SSD", price: 26990000, stock: 5 }]
  },
  {
    id: "p002", slug: "asus-rog-strix-g16", tags: ["gaming", "cao cấp"], name: "Laptop ASUS ROG Strix G16", brand: "ASUS", category: "laptop", categoryLabel: "Laptop",
    price: 42990000, rating: 4.9, reviewCount: 84, image: "/products/laptop-2.svg", images: ["/products/laptop-2.svg", "/products/laptop.svg", "/products/laptop-3.svg"], badge: "Hiệu năng cao", isBestSeller: true,
    shortDescription: "Laptop gaming cao cấp với hiệu năng mạnh và màn hình tốc độ cao.",
    description: ["ROG Strix G16 được thiết kế cho game thủ và nhà sáng tạo nội dung chuyên nghiệp.", "Cấu hình hiệu năng cao hỗ trợ xử lý các tựa game hiện đại và ứng dụng nặng.", "Màn hình lớn với tần số quét cao đem lại trải nghiệm hình ảnh mượt mà.", "Bàn phím tối ưu cho chơi game, có đèn nền giúp sử dụng thuận tiện trong môi trường thiếu sáng.", "Thiết kế tản nhiệt đa vùng giúp máy hoạt động ổn định khi tải cao.", "Các tùy chọn bộ nhớ và lưu trữ đáp ứng nhiều nhu cầu sử dụng."],
    specs: [{ label: "CPU", value: "Intel Core i9" }, { label: "GPU", value: "GeForce RTX 4070" }, { label: "Màn hình", value: "16 inch, 240Hz" }, { label: "Bảo hành", value: "24 tháng" }],
    variants: [{ id: "v1", label: "16GB RAM · 1TB SSD", price: 42990000, stock: 7 }, { id: "v2", label: "32GB RAM · 1TB SSD", price: 45990000, stock: 3 }]
  },
  {
    id: "p003", slug: "gigabyte-rtx-4070-super", tags: ["gaming", "đồ họa"], name: "VGA Gigabyte GeForce RTX 4070 SUPER", brand: "Gigabyte", category: "gpu", categoryLabel: "Card đồ họa",
    price: 16990000, originalPrice: 17990000, rating: 4.7, reviewCount: 63, image: "/products/gpu.svg", images: ["/products/gpu.svg", "/products/gpu-2.svg", "/products/gpu-3.svg"], badge: "Giảm giá", isNew: true, isBestSeller: true,
    shortDescription: "Card đồ họa thế hệ mới dành cho PC gaming và sáng tạo nội dung.",
    description: ["Gigabyte GeForce RTX 4070 SUPER mang đến hiệu năng đồ họa mạnh mẽ cho dàn PC hiện đại.", "Kiến trúc GPU mới hỗ trợ các công nghệ dựng hình và tăng tốc đồ họa tiên tiến.", "Bộ nhớ đồ họa dung lượng lớn phù hợp với game độ phân giải cao và ứng dụng sáng tạo.", "Hệ thống quạt làm mát được thiết kế để cân bằng nhiệt độ và độ ồn.", "Phần mềm điều khiển cho phép theo dõi và tinh chỉnh hoạt động của card.", "Người dùng cần kiểm tra công suất nguồn và kích thước case trước khi lắp đặt."],
    specs: [{ label: "GPU", value: "GeForce RTX 4070 SUPER" }, { label: "VRAM", value: "12GB GDDR6X" }, { label: "Giao tiếp", value: "PCI Express" }, { label: "Bảo hành", value: "36 tháng" }],
    variants: [{ id: "v1", label: "Windforce 2X", price: 16990000, stock: 9 }, { id: "v2", label: "Gaming OC 3X", price: 17990000, stock: 4 }]
  },
  {
    id: "p004", slug: "amd-ryzen-7-7800x3d", tags: ["gaming", "AM5"], name: "CPU AMD Ryzen 7 7800X3D", brand: "AMD", category: "cpu", categoryLabel: "Bộ vi xử lý",
    price: 9990000, rating: 4.9, reviewCount: 98, image: "/products/cpu.svg", images: ["/products/cpu.svg", "/products/cpu-2.svg", "/products/cpu-3.svg"], isBestSeller: true,
    shortDescription: "Bộ vi xử lý Ryzen tối ưu cho hệ thống PC gaming hiệu năng cao.",
    description: ["AMD Ryzen 7 7800X3D là bộ vi xử lý dành cho người dùng ưu tiên hiệu năng chơi game.", "Công nghệ bộ nhớ đệm 3D V-Cache giúp cải thiện hiệu năng trong nhiều tựa game.", "Kiến trúc đa nhân hỗ trợ tốt các tác vụ đa nhiệm hàng ngày.", "Nền tảng AM5 cho phép kết hợp với nhiều bo mạch chủ thế hệ mới.", "Người dùng cần lựa chọn tản nhiệt và bo mạch chủ tương thích trước khi lắp ráp.", "Sản phẩm phù hợp cho cấu hình gaming và workstation cá nhân."],
    specs: [{ label: "Nhân / Luồng", value: "8 / 16" }, { label: "Socket", value: "AM5" }, { label: "Cache", value: "3D V-Cache" }, { label: "Bảo hành", value: "36 tháng" }],
    variants: [{ id: "v1", label: "Tray", price: 9990000, stock: 15 }, { id: "v2", label: "Box chính hãng", price: 10490000, stock: 8 }]
  },
  {
    id: "p005", slug: "kingston-fury-beast-32gb", tags: ["DDR5", "nâng cấp"], name: "RAM Kingston Fury Beast 32GB DDR5", brand: "Kingston", category: "ram", categoryLabel: "RAM",
    price: 2890000, rating: 4.6, reviewCount: 51, image: "/products/ram.svg", images: ["/products/ram.svg", "/products/ram-2.svg", "/products/ram-3.svg"], isNew: true,
    shortDescription: "Bộ nhớ DDR5 tốc độ cao cho máy tính để bàn thế hệ mới.",
    description: ["Kingston Fury Beast DDR5 được thiết kế cho các hệ thống máy tính hiện đại.", "Dung lượng 32GB hỗ trợ đa nhiệm, làm việc và giải trí.", "Thiết kế tản nhiệt thấp giúp tương thích với nhiều loại tản CPU.", "Hỗ trợ cấu hình bộ nhớ phù hợp trên các nền tảng tương thích.", "Người dùng nên kiểm tra chuẩn RAM và bo mạch chủ trước khi nâng cấp.", "Sản phẩm có nhiều lựa chọn tốc độ và cấu hình bộ nhớ."],
    specs: [{ label: "Dung lượng", value: "32GB (2x16GB)" }, { label: "Chuẩn", value: "DDR5" }, { label: "Tốc độ", value: "6000MT/s" }, { label: "Bảo hành", value: "36 tháng" }],
    variants: [{ id: "v1", label: "DDR5 5600 · Black", price: 2890000, stock: 20 }, { id: "v2", label: "DDR5 6000 · RGB", price: 3290000, stock: 11 }]
  },
  {
    id: "p006", slug: "samsung-990-pro-2tb", tags: ["NVMe", "lưu trữ"], name: "SSD Samsung 990 PRO 2TB NVMe", brand: "Samsung", category: "ssd", categoryLabel: "Ổ cứng SSD",
    price: 4990000, rating: 4.8, reviewCount: 42, image: "/products/ssd.svg", images: ["/products/ssd.svg", "/products/ssd-2.svg", "/products/ssd-3.svg"], isBestSeller: true,
    shortDescription: "Ổ cứng NVMe tốc độ cao giúp tăng tốc khởi động và tải dữ liệu.",
    description: ["Samsung 990 PRO là ổ cứng SSD NVMe dành cho máy tính hiệu năng cao.", "Chuẩn kết nối PCIe hỗ trợ tốc độ truyền tải dữ liệu nhanh.", "Dung lượng 2TB cung cấp không gian lưu trữ cho hệ điều hành, ứng dụng và trò chơi.", "Thiết kế nhỏ gọn phù hợp với máy tính để bàn và laptop có khe M.2 tương thích.", "Phần mềm quản lý hỗ trợ theo dõi tình trạng và cập nhật firmware.", "Cần kiểm tra chuẩn PCIe và kích thước M.2 trước khi mua."],
    specs: [{ label: "Dung lượng", value: "2TB" }, { label: "Chuẩn", value: "M.2 NVMe" }, { label: "Giao tiếp", value: "PCIe 4.0" }, { label: "Bảo hành", value: "60 tháng" }],
    variants: [{ id: "v1", label: "1TB", price: 2990000, stock: 18 }, { id: "v2", label: "2TB", price: 4990000, stock: 6 }]
  },
  {
    id: "p007", slug: "msi-pro-b650m-a-wifi", tags: ["AM5", "DDR5"], name: "Mainboard MSI PRO B650M-A WIFI", brand: "MSI", category: "mainboard", categoryLabel: "Bo mạch chủ",
    price: 4290000, rating: 4.5, reviewCount: 29, image: "/products/mainboard.svg", images: ["/products/mainboard.svg", "/products/mainboard-2.svg", "/products/mainboard-3.svg"],
    shortDescription: "Bo mạch chủ AM5 hỗ trợ xây dựng cấu hình PC AMD hiện đại.",
    description: ["MSI PRO B650M-A WIFI là bo mạch chủ chuẩn mATX dành cho nền tảng AMD AM5.", "Sản phẩm hỗ trợ các bộ vi xử lý Ryzen tương thích với chipset B650.", "Khe RAM DDR5 và khe M.2 đáp ứng nhu cầu nâng cấp hệ thống.", "Kết nối Wi-Fi tích hợp giúp giảm phụ thuộc vào cáp mạng.", "Thiết kế linh kiện hướng đến sự ổn định trong quá trình sử dụng lâu dài.", "Vui lòng kiểm tra kích thước case và CPU tương thích trước khi mua."],
    specs: [{ label: "Socket", value: "AM5" }, { label: "Chipset", value: "AMD B650" }, { label: "Kích thước", value: "mATX" }, { label: "Bảo hành", value: "36 tháng" }],
    variants: [{ id: "v1", label: "Bản WiFi", price: 4290000, stock: 7 }, { id: "v2", label: "Bản WiFi + phụ kiện", price: 4490000, stock: 4 }]
  },
  {
    id: "p008", slug: "lg-ultragear-27gn800", tags: ["gaming", "144Hz"], name: "Màn hình LG UltraGear 27GN800 27 inch", brand: "LG", category: "monitor", categoryLabel: "Màn hình",
    price: 5990000, rating: 4.7, reviewCount: 37, image: "/products/monitor.svg", images: ["/products/monitor.svg", "/products/monitor-2.svg", "/products/monitor-3.svg"], badge: "Nổi bật", isNew: true,
    shortDescription: "Màn hình gaming 27 inch với độ phân giải QHD và tần số quét cao.",
    description: ["LG UltraGear 27GN800 hướng đến game thủ cần màn hình rộng và hình ảnh sắc nét.", "Độ phân giải QHD hiển thị nhiều chi tiết hơn so với màn hình Full HD.", "Tấm nền tốc độ cao hỗ trợ trải nghiệm chơi game mượt mà.", "Chân đế và thiết kế viền mỏng phù hợp với góc làm việc hiện đại.", "Màn hình có các chế độ hiển thị hỗ trợ nhiều thể loại nội dung.", "Kiểm tra cổng kết nối tương thích với card đồ họa trước khi mua."],
    specs: [{ label: "Kích thước", value: "27 inch" }, { label: "Độ phân giải", value: "2560 x 1440" }, { label: "Tần số quét", value: "144Hz" }, { label: "Bảo hành", value: "24 tháng" }],
    variants: [{ id: "v1", label: "144Hz · Standard", price: 5990000, stock: 10 }, { id: "v2", label: "144Hz · Ergo stand", price: 6490000, stock: 4 }]
  }
];

export const categories = [
  { slug: "laptop", name: "Laptop", description: "Laptop học tập, văn phòng và gaming", image: "/products/laptop.svg" },
  { slug: "gpu", name: "Card đồ họa", description: "GPU cho gaming và sáng tạo nội dung", image: "/products/gpu.svg" },
  { slug: "cpu", name: "Bộ vi xử lý", description: "CPU Intel và AMD", image: "/products/cpu.svg" },
  { slug: "ram", name: "RAM", description: "Bộ nhớ cho máy tính", image: "/products/ram.svg" },
  { slug: "ssd", name: "Ổ cứng SSD", description: "Lưu trữ tốc độ cao", image: "/products/ssd.svg" },
  { slug: "mainboard", name: "Bo mạch chủ", description: "Mainboard cho CPU Intel và AMD", image: "/products/mainboard.svg" },
  { slug: "monitor", name: "Màn hình", description: "Màn hình làm việc và gaming", image: "/products/monitor.svg" }
];

export function getProductBySlug(slug: string) {
  return products.find((product) => product.slug === slug || product.id === slug);
}
