# Frontend handoff – PCStore

## Phân chia tích hợp

- Thành viên B: giao diện khách hàng, state phía client và trải nghiệm responsive.
- Thành viên A: Auth, Product, Order, Coupon, Loyalty và Email API.
- Thành viên C: Socket.IO/WebSocket server, Cart realtime, Review realtime, Docker/infra và Admin.

## API contract cần thống nhất trước khi tích hợp

### Product

- `GET /products` – hỗ trợ `q`, `category`, `brand`, `minPrice`, `maxPrice`, `minRating`, `sort`, `page`, `limit`.
- `GET /products/:id` – trả về product, images, variants và stock của từng variant.

### Auth & User

- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/google` hoặc endpoint OAuth tương ứng
- `POST /auth/forgot-password`
- `POST /auth/reset-password`
- `GET /users/me`, `PATCH /users/me`
- `PATCH /users/me/password`
- CRUD địa chỉ giao hàng theo user.

### Cart & Checkout

- API Cart phải hỗ trợ guest/session cart và user cart; thống nhất cách merge cart khi khách đăng nhập.
- Checkout nhận địa chỉ, sản phẩm/variant, coupon (đúng 5 ký tự chữ/số, tối đa 10 lượt dùng, không ngày hết hạn) và loyalty points; backend xác nhận giá, tồn kho, giảm giá, phí và tổng tiền.
- Không tin giá hoặc discount do client gửi lên.

### Order

- `POST /orders` tạo đơn sau khi backend xác nhận giao dịch.
- `GET /orders` lấy lịch sử đơn theo user, có phân trang.
- `GET /orders/:id` lấy thông tin và status history.
- Email xác nhận đơn gửi từ backend sau khi tạo đơn thành công.

### Review / Rating / Realtime

- Comment không yêu cầu đăng nhập theo rubric.
- Rating sao yêu cầu user đã xác thực.
- Thống nhất event Socket.IO, gợi ý `review:new` và `rating:update`, payload có `productId` và bản ghi review/rating.
- Xác định room theo product trước khi triển khai để tránh phát sự kiện sai sản phẩm.

## Quy tắc bảo mật

- Backend là nguồn xác nhận cuối cùng cho danh tính, quyền, giá, stock, coupon, loyalty và đơn hàng.
- Không xem trạng thái user trong localStorage là bằng chứng đã đăng nhập thật.
- Không đưa secret, private key hoặc credential vào biến `NEXT_PUBLIC_*`.
- Các form frontend cần validation để cải thiện UX; backend vẫn phải validation lại.
