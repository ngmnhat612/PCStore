PCSTORE - E-COMMERCE WEBSITE (NodeJS / NestJS / Next.js / MongoDB)
Nhóm: 52300276_52300277_52300280

1. CHẠY HỆ THỐNG (cần Docker Desktop, các cổng 80 trống)
   Bước 1: Sao chép file cấu hình (chạy ở thư mục chứa docker-compose.yml)
       Windows (CMD):  copy .env.example .env
       Linux/macOS:    cp .env.example .env
   Bước 2: docker compose up -d
   Lần đầu build mất vài phút. Dữ liệu mẫu (50 sản phẩm, mỗi sản phẩm >= 2
   variants, 2 user, 1 admin, 5 mã giảm giá) được nạp tự động.
   Dừng hệ thống: docker compose down

2. ĐỊA CHỈ
   Website khách hàng : http://localhost
   Trang quản trị     : <http://localhost/admin>
   API + Swagger      : <http://localhost/api/docs>

3. TÀI KHOẢN
   Admin         : admin@pcstore.vn  / Admin@123456
   User test 1   : user1@test.com    / User@123456
   User test 2   : user2@test.com    / User@123456
   Khách (guest) : không cần đăng nhập, vẫn thêm giỏ và đặt hàng được

4. MÃ GIẢM GIÁ ĐỂ THỬ (5 ký tự chữ-số, tối đa 10 lượt dùng)
   SAVE1 (10%, 10 lượt), TEST2 (15%, 5 lượt), PCST3 (20%, 3 lượt),
   VIP4X (25%, 2 lượt), SALE5 (5%, 10 lượt)

5. LƯU Ý
   - Email xác nhận đơn, email đặt lại mật khẩu gửi qua SMTP cấu hình trong
     .env (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS). Mặc định để trống nên
     email không được gửi (đơn vẫn tạo bình thường). Muốn nhận email: điền
     thông tin Mailtrap hoặc Gmail App Password vào .env rồi chạy lại
     docker compose up -d.
   - Backend không lưu session trong RAM (JWT + MongoDB), có thể chạy nhiều
     instance cùng một cơ sở dữ liệu.
   - Đổi .env xong cần: docker compose up -d --force-recreate
   - Đăng nhập Google: app Google đang ở chế độ Testing (chạy localhost), chỉ
      tài khoản trong danh sách Test users đăng nhập được. Tài khoản demo:
      <email> / <mật khẩu>. Xem video demo: <đường dẫn file trong ZIP>.
      Nếu không dùng được, đăng nhập bằng email và mật khẩu ở mục 3.

6. CẤU TRÚC
   backend/   NestJS API (Swagger tại /api/docs)
   frontend/  Next.js
   nginx/     Reverse proxy (cổng 80)
   docker-compose.yml, .env.example