# PCStore — Hướng dẫn phát triển (môi trường dev bằng Docker)

Tài liệu này dành cho việc **code hằng ngày**: sửa mã nguồn là website tự cập nhật, không cần build lại image.
Khi cần chạy bản đóng gói để demo/nộp bài, xem mục [Quay lại chế độ production](#quay-lại-chế-độ-production).

## 1. Kiến trúc

```
Trình duyệt ──► nginx :80 ─┬─ /api/*, /socket.io/* ──► nestjs-api, nestjs-api-2 (cổng 3001, cân bằng tải)
                           └─ còn lại ───────────────► nextjs-web (cổng 3000)
nestjs-api* ──► mongodb (27017), redis (6379)
seed ──► nạp dữ liệu mẫu vào mongodb (chạy một lần rồi thoát)
```

Chỉ nginx mở cổng ra máy bạn (cổng `80`). Backend và frontend không truy cập trực tiếp qua `localhost:3001` / `localhost:3000`.

## 2. Yêu cầu

- Docker Desktop (bật WSL2 nếu dùng Windows)
- Git
- Node.js 20 (chỉ cần nếu muốn chạy `npx tsc` / `npm run build` ngoài Docker để kiểm tra lỗi)

## 3. Các file dùng cho dev

| File | Vai trò |
|---|---|
| `docker-compose.yml` | Cấu hình gốc (dùng chung cho production) |
| `docker-compose.dev.yml` | Phần ghi đè cho dev: chạy chế độ watch, mount mã nguồn |
| `backend/Dockerfile.dev` | Image dev của NestJS (`npm run start:dev`) |
| `frontend/Dockerfile.dev` | Image dev của Next.js (`npm run dev`) |
| `.env` | Biến môi trường (sao chép từ `.env.example`) |

> Không đặt tên file dev là `docker-compose.override.yml`, vì Compose sẽ tự nạp file đó cả khi chạy production.

## 4. Thiết lập lần đầu

1. Sao chép `.env.example` thành `.env` ở thư mục gốc và điền các giá trị cần thiết (JWT, SMTP, Google OAuth nếu dùng).
2. Đảm bảo hai biến frontend trỏ qua nginx (không dùng cổng 3001):

   ```dotenv
   NEXT_PUBLIC_API_URL=http://localhost/api
   NEXT_PUBLIC_SOCKET_URL=http://localhost
   ```

3. Tạo ba file dev: `docker-compose.dev.yml`, `backend/Dockerfile.dev`, `frontend/Dockerfile.dev` (nội dung ở [Phụ lục](#phụ-lục-nội-dung-các-file-dev)).

## 5. Chạy môi trường dev

Dùng hai file compose cùng lúc:

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d --build
docker compose -f docker-compose.yml -f docker-compose.dev.yml logs -f nestjs-api nextjs-web
```

Đợi log backend hiện `Nest application successfully started` (lần đầu có thể mất vài chục giây đến vài phút, mỗi trang Next.js cũng biên dịch chậm ở lần mở đầu tiên).

**Gõ lệnh ngắn hơn** bằng cách đặt biến `COMPOSE_FILE` trong phiên terminal hiện tại:

```bat
:: CMD (Windows)
set COMPOSE_FILE=docker-compose.yml;docker-compose.dev.yml
```

```powershell
# PowerShell
$env:COMPOSE_FILE = "docker-compose.yml;docker-compose.dev.yml"
```

```bash
# Linux / macOS
export COMPOSE_FILE=docker-compose.yml:docker-compose.dev.yml
```

Sau đó chỉ cần `docker compose up -d --build`, `docker compose logs -f ...`. Biến này mất khi đóng terminal; mở terminal mới thì đặt lại (hoặc quay về lệnh `-f` đầy đủ).

## 6. Địa chỉ truy cập

| Mục | URL |
|---|---|
| Website khách hàng | http://localhost |
| Đăng nhập quản trị | http://localhost/admin/login (`/admin` tự chuyển sang dashboard) |
| Swagger UI | http://localhost/api/docs |
| Health check | http://localhost/api/health |

Tài khoản mẫu do seed tạo:

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Admin | `admin@pcstore.vn` | `Admin@123456` |
| Khách | `user1@test.com` | `User@123456` |

## 7. Tự động cập nhật khi sửa code

| Phần | Thư mục được đồng bộ | Cơ chế |
|---|---|---|
| Frontend | toàn bộ `frontend/` | `next dev` (HMR, tải lại trang tự động) |
| Backend | chỉ `backend/src/` | `nest start --watch` (biên dịch lại và khởi động lại) |

Ảnh sản phẩm đặt trong `frontend/public/images/` có hiệu lực ngay, không cần build.

Biến `NEXT_PUBLIC_*` ở dev được nạp lúc chạy, nên đổi giá trị trong `docker-compose.dev.yml` chỉ cần `docker compose up -d` lại.

### Khi nào phải build lại image

Bạn phải chạy lại `up -d --build` khi sửa các file nằm ngoài `backend/src/`: `package.json`, `package-lock.json`, `tsconfig*.json`, `nest-cli.json`, hoặc các `Dockerfile*`.

Nếu thêm hoặc xóa thư viện, thêm `-V` để làm mới `node_modules` bên trong container (Compose mặc định giữ lại volume cũ):

```bash
docker compose up -d --build -V
```

## 8. Dữ liệu mẫu (seed)

- Service `seed` tự chạy mỗi lần `up`. Nếu DB **đã có sản phẩm**, nó bỏ qua để không xóa dữ liệu của bạn.
- Seed lại từ đầu (xóa và tạo lại users, admin, coupons, settings, categories, brands, products; giữ nguyên các dữ liệu khác như đơn hàng):

  ```bash
  docker compose run --rm -e SEED_FORCE=true seed

  docker compose run --rm seed npm run seed:orders
  ```

- Xem DB hiện có bao nhiêu sản phẩm:

  ```bash
  docker compose exec mongodb mongosh pcstore --quiet --eval "db.products.countDocuments()"
  ```

## 9. Ảnh sản phẩm

- Backend **không** phục vụ file ảnh. Đặt ảnh trong `frontend/public/images/products/`.
- Quy ước `image_path` (giống dữ liệu seed, không có dấu `/` đầu):

  ```
  images/products/{slug-sản-phẩm}-{slug-variant_name}/01-ten-file.jpg
  ```

  Ví dụ: `images/products/laptop-acer-aspire-go-15-115u-16gb-512gb-15-6/01-front.jpg`
- Slug: viết thường, bỏ dấu tiếng Việt, ký tự không phải chữ/số đổi thành `-`.
- Khi **tạo sản phẩm mới** ở trang admin, backend kiểm tra đúng quy ước này (URL `http(s)` bên ngoài vẫn được chấp nhận). Ảnh của sản phẩm mới được lưu là ảnh chung (không gắn variant).

## 10. Lệnh thường dùng

```bash
docker compose ps                              # trạng thái các container
docker compose logs -f nestjs-api              # log backend (thay bằng nextjs-web, nginx, seed...)
docker compose restart nextjs-web              # khởi động lại một service
docker compose exec nestjs-api sh              # mở shell trong container backend
docker compose stop                            # dừng, giữ nguyên dữ liệu
docker compose down                            # dừng và xóa container, vẫn giữ dữ liệu (volume)
docker compose down -v                         # XÓA CẢ DỮ LIỆU MongoDB/Redis (cẩn thận)
```

## 11. Kiểm tra trước khi commit

Chạy trên máy (cần Node.js 20) để thấy lỗi nhanh hơn build Docker:

```bash
cd frontend && npx tsc --noEmit && npm run build
cd ../backend && npx tsc --noEmit
```

Build production của Next.js kiểm tra kiểu rất chặt; một lỗi TypeScript là Docker build thất bại.

## 12. Xử lý sự cố

| Triệu chứng | Nguyên nhân và cách xử lý |
|---|---|
| `502 Bad Gateway` ở `/` | Next.js đang nghe sai cổng. Service `nextjs-web` phải có `PORT: 3000` (đè `PORT=3001` trong `.env`). Xem `docker compose logs nextjs-web`, phải thấy `localhost:3000`. |
| Container API `unhealthy` / `EBUSY ... rmdir '/app/dist'` | Không mount `dist` hay cả thư mục `backend`. Chỉ mount `./backend/src:/app/src` như trong `docker-compose.dev.yml`. |
| API `unhealthy` nhưng không có `EBUSY` | Xem `docker compose logs nestjs-api`; thường do thiếu biến trong `.env` hoặc MongoDB/Redis chưa sẵn sàng. |
| `404` ở `/admin` | Không có trang tại `/admin`. Dùng `/admin/login`; file `frontend/app/admin/page.tsx` sẽ chuyển hướng sang dashboard. |
| Ảnh sản phẩm không hiện (404) | Chưa có file trong `frontend/public/images/products/...` đúng tên thư mục như `image_path`. |
| Sửa code nhưng không tự cập nhật (Windows) | Dự án ở ổ `D:\` làm mất sự kiện thay đổi file. Dev compose đã bật polling; nếu vẫn chậm, đặt dự án trong ổ Linux của WSL2. |
| `npm ci` báo lock file không đồng bộ | `package-lock.json` chưa khớp `package.json`. Chạy `npm install` trong thư mục đó, commit lại lock file, rồi build lại. |
| Cổng 80 đã bị chiếm | Tắt chương trình đang dùng cổng 80 (IIS, Apache...) hoặc đổi `"80:80"` của nginx trong `docker-compose.yml`. |
| Build lỗi `useSearchParams() should be wrapped in a suspense boundary` | Bọc component dùng `useSearchParams()` bằng `<Suspense>` (xem `frontend/app/reset-password/page.tsx`). |

## Quay lại chế độ production

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml down
docker compose up -d --build
```

Bản production không mount mã nguồn, biên dịch sẵn và chạy `node` thường; thay đổi code chỉ có hiệu lực sau khi `--build` lại.

## Phụ lục: nội dung các file dev

### `backend/Dockerfile.dev`

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
EXPOSE 3001
CMD ["npm", "run", "start:dev"]
```

### `frontend/Dockerfile.dev`

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
EXPOSE 3000
CMD ["npm", "run", "dev"]
```

### `docker-compose.dev.yml`

```yaml
x-api-dev: &api-dev
  build:
    context: ./backend
    dockerfile: Dockerfile.dev
  command: ["npm", "run", "start:dev"]
  volumes:
    - ./backend/src:/app/src
  environment:
    TSC_WATCHFILE: PriorityPollingInterval
    TSC_WATCHDIRECTORY: RecursiveDirectoryUsingDynamicPriorityPolling
    CHOKIDAR_USEPOLLING: "true"
  healthcheck:
    start_period: 120s
    retries: 10

services:
  nestjs-api:
    <<: *api-dev

  nestjs-api-2:
    <<: *api-dev

  nextjs-web:
    build:
      context: ./frontend
      dockerfile: Dockerfile.dev
    command: ["npm", "run", "dev", "--", "-H", "0.0.0.0", "-p", "3000"]
    volumes:
      - ./frontend:/app
      - /app/node_modules
      - /app/.next
    environment:
      WATCHPACK_POLLING: "true"
      CHOKIDAR_USEPOLLING: "true"
      NEXT_TELEMETRY_DISABLED: "1"
      NEXT_PUBLIC_API_URL: http://localhost/api
      NEXT_PUBLIC_SOCKET_URL: http://localhost
```
