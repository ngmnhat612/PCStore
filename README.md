# 🖥️ PCStore — E-Commerce Website

Dự án web thương mại điện tử bán linh kiện máy tính, xây dựng với **NestJS**, **Next.js**, **MongoDB**, **Redis** và **Nginx**.

---

## 📋 Yêu cầu

| Công cụ | Phiên bản tối thiểu |
|---|---|
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | 24+ |
| Docker Compose | v2 (đi kèm Docker Desktop) |

> Đảm bảo cổng **80** chưa bị ứng dụng khác chiếm dụng.

---

## 🚀 Khởi chạy nhanh (Docker — khuyên dùng)

```bash
# 1. Clone repository
git clone https://github.com/ngmnhat612/PCStore.git
cd PCStore

# 2. Tạo file biến môi trường
cp .env.example .env        # Linux / macOS
# copy .env.example .env   # Windows CMD

# 3. Khởi động toàn bộ hệ thống
docker compose up -d
```

Lần đầu build sẽ mất vài phút. Dữ liệu mẫu được nạp tự động sau khi các container sẵn sàng.

**Dừng hệ thống:**
```bash
docker compose down
```

---

## 🌐 Địa chỉ truy cập

| Dịch vụ | URL |
|---|---|
| Website khách hàng | http://localhost |
| Trang quản trị | http://localhost/admin |
| API + Swagger UI | http://localhost/api/docs |

---

## 👤 Tài khoản mặc định

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Admin | admin@pcstore.vn | Admin@123456 |
| User 1 | user1@test.com | User@123456 |
| User 2 | user2@test.com | User@123456 |
| Khách | _(không cần đăng nhập)_ | — |

> Khách vẫn có thể thêm vào giỏ hàng và đặt hàng mà không cần tài khoản.

---

## 🎟️ Mã giảm giá để thử nghiệm

| Mã | Giảm | Lượt tối đa |
|---|---|---|
| `SAVE1` | 10% | 10 |
| `TEST2` | 15% | 5 |
| `PCST3` | 20% | 3 |
| `VIP4X` | 25% | 2 |
| `SALE5` | 5% | 10 |

---

## ⚙️ Cấu hình môi trường (`.env`)

Các biến quan trọng trong file `.env`:

| Biến | Mô tả |
|---|---|
| `MONGODB_URI` | URI kết nối MongoDB |
| `REDIS_HOST` / `REDIS_PORT` | Kết nối Redis |
| `JWT_SECRET` | Khóa bí mật cho JWT |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Cấu hình gửi email (Mailtrap / Gmail App Password) |
| `NEXT_PUBLIC_API_URL` | URL API dùng phía client |
| `NEXT_PUBLIC_SOCKET_URL` | URL WebSocket |

> **Lưu ý:** Mặc định SMTP để trống nên email không được gửi, nhưng đơn hàng vẫn tạo bình thường. Điền thông tin SMTP và chạy lại `docker compose up -d --force-recreate` để kích hoạt email.

---

## 🛠️ Chạy thủ công (Development)

### Backend (NestJS)

```bash
cd backend
npm install

# Tạo file .env trong thư mục backend (xem .env.example)
# Đảm bảo MongoDB và Redis đang chạy

npm run start:dev        # Chế độ watch (tự reload)
# hoặc
npm run start            # Chế độ bình thường
```

API mặc định chạy tại: http://localhost:3001

### Frontend (Next.js)

```bash
cd frontend
npm install

npm run dev              # http://localhost:3000
```

---

## 🏗️ Kiến trúc dự án

```
PCStore/
├── backend/          # NestJS REST API
│   ├── src/
│   │   ├── auth/         # Xác thực JWT + Google OAuth
│   │   ├── products/     # Quản lý sản phẩm
│   │   ├── orders/       # Đơn hàng
│   │   ├── cart/         # Giỏ hàng
│   │   ├── users/        # Người dùng
│   │   ├── admin/        # Quản trị
│   │   ├── discounts/    # Mã giảm giá
│   │   ├── reviews/      # Đánh giá
│   │   ├── mail/         # Gửi email
│   │   └── gateway/      # WebSocket (Socket.IO)
│   └── scripts/      # Seed dữ liệu mẫu
├── frontend/         # Next.js App Router
│   ├── app/          # Pages & layouts
│   ├── components/   # UI components (Radix UI + Tailwind)
│   └── lib/          # Utilities, API client
├── nginx/            # Cấu hình reverse proxy (cổng 80)
└── docker-compose.yml
```

**Tech stack:**

| Lớp | Công nghệ |
|---|---|
| Backend | NestJS, Mongoose, JWT, Socket.IO, Swagger |
| Frontend | Next.js 14, React Query, Tailwind CSS, Recharts |
| Database | MongoDB 7, Redis 7 |
| Infra | Docker, Nginx (load balancing 2 API instance) |

---

## 🔄 Seed dữ liệu thủ công

Nếu cần nạp lại dữ liệu mẫu (50 sản phẩm, 2 user, 1 admin, 5 mã giảm giá):

```bash
cd backend
npm run seed
```

---

## 🔐 Đăng nhập Google

Chức năng đăng nhập Google đang ở chế độ **Testing** (chỉ chạy được trên localhost, chỉ tài khoản có trong danh sách Test users). Nếu không dùng được, hãy đăng nhập bằng email và mật khẩu ở bảng tài khoản trên.

---

## 📝 Lưu ý khác

- Backend dùng JWT + MongoDB, **không lưu session trong RAM** → có thể scale nhiều instance (docker-compose chạy 2 instance mặc định).
- Sau khi sửa `.env`, cần chạy lại: `docker compose up -d --force-recreate`
- Xem API docs đầy đủ tại: http://localhost/api/docs
