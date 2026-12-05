/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  output: 'standalone',
  images: {
    // Ảnh sản phẩm do admin upload không nằm trong public/ của Next (nginx phục vụ từ volume),
    // nên bộ tối ưu ảnh của Next không tự lấy được. Để trình duyệt tải trực tiếp /images/products/...
    unoptimized: true,
  },
  eslint: {
    // ESLint warnings/errors không block production build
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
