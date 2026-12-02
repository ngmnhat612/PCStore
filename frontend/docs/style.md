# PCStore – UI Style Guide & Design System

> **Mục đích:** Tài liệu quy chuẩn giao diện dùng chung cho toàn bộ PCStore, giúp giao diện khách hàng và trang quản trị nhất quán về màu sắc, kiểu chữ, bố cục, component và trải nghiệm sử dụng.
>
> **Phạm vi:** Frontend Next.js 14 (App Router), Tailwind CSS và shadcn/ui. Thành viên B phụ trách chính phần giao diện khách hàng; các thành viên khác sử dụng cùng quy chuẩn khi xây dựng hoặc tích hợp các phần liên quan.
>
> **Nguyên tắc sản phẩm:** PCStore chỉ kinh doanh **máy tính và linh kiện máy tính** (ví dụ: Laptop, PC, CPU, GPU, RAM, SSD, Mainboard, màn hình và thiết bị/linh kiện máy tính phù hợp). Không đưa điện thoại hoặc sản phẩm ngoài phạm vi này vào website.

---

## 1. Design Direction – Định hướng thiết kế

### 1.1. Phong cách tổng thể

**Modern Technology E-commerce** – hiện đại, chuyên nghiệp, gọn gàng và mang cảm giác công nghệ.

Các nguyên tắc thiết kế:

- Ưu tiên sản phẩm: hình ảnh, tên, giá, tình trạng hàng và hành động mua hàng phải dễ nhận biết.
- Bố cục thoáng, rõ cấp bậc thông tin; tránh nhồi nhét quá nhiều nội dung trong một khu vực.
- Dùng nền sáng trung tính, màu xanh dương làm màu nhận diện và màu nhấn cho hành động chính.
- Card và khu vực nội dung có đường viền nhẹ, bo góc vừa phải, đổ bóng tiết chế.
- Các trang cùng nhóm phải dùng chung Header, Footer, Container, Button, Input, Card và hệ thống thông báo.
- Thiết kế mobile-first, sau đó mở rộng lên tablet và desktop.

### 1.2. Trải nghiệm cần ưu tiên

1. Người dùng dễ tìm sản phẩm bằng danh mục, từ khóa và bộ lọc.
2. Người dùng dễ so sánh giá, biến thể và tình trạng tồn kho.
3. Người dùng có thể thêm sản phẩm vào giỏ, cập nhật số lượng và thanh toán với ít thao tác.
4. Trạng thái hệ thống luôn rõ ràng: đang tải, thành công, cảnh báo, lỗi, hết hàng.
5. Các biểu mẫu có nhãn, hướng dẫn và thông báo lỗi rõ ràng.

---

## 2. Color Palette – Hệ thống màu sắc

### 2.1. Bảng màu chính

| Token | HEX | Vai trò |
|---|---|---|
| `primary` | `#2563EB` | Màu nhận diện; nút chính, liên kết, trạng thái được chọn |
| `primary-hover` | `#1D4ED8` | Hover/focus cho hành động chính |
| `primary-soft` | `#EFF6FF` | Nền nhấn nhẹ, lựa chọn đang hoạt động |
| `secondary` | `#0F172A` | Heading, chữ đậm, khu vực điều hướng đậm khi cần |
| `background` | `#F8FAFC` | Nền tổng thể website |
| `surface` | `#FFFFFF` | Card, modal, dropdown, form |
| `surface-muted` | `#F1F5F9` | Khu vực phụ, nền phân tách |
| `border` | `#E2E8F0` | Viền card, input, bảng, divider |
| `text-primary` | `#0F172A` | Nội dung chính |
| `text-secondary` | `#475569` | Mô tả và nội dung phụ |
| `text-muted` | `#64748B` | Placeholder, metadata, chú thích |

### 2.2. Màu trạng thái

| Token | HEX | Sử dụng |
|---|---|---|
| `success` | `#16A34A` | Thành công, còn hàng, đơn hoàn tất |
| `success-soft` | `#F0FDF4` | Nền thông báo thành công |
| `warning` | `#F59E0B` | Sắp hết hàng, cần chú ý |
| `warning-soft` | `#FFFBEB` | Nền cảnh báo |
| `danger` | `#DC2626` | Lỗi, hết hàng, thao tác nguy hiểm |
| `danger-soft` | `#FEF2F2` | Nền thông báo lỗi |
| `info` | `#0C8599` | Thông tin trung tính, trạng thái đang xử lý |
| `info-soft` | `#ECFEFF` | Nền thông tin |

### 2.3. Quy tắc sử dụng màu

- Mỗi màn hình chỉ nên có **một hành động chính** dùng màu `primary` nổi bật nhất.
- Không dùng màu đỏ chỉ để trang trí; dành màu đỏ cho lỗi, xóa hoặc trạng thái nguy hiểm.
- Không chỉ dùng màu để biểu thị trạng thái. Luôn đi kèm chữ, icon hoặc nhãn, ví dụ: **Còn hàng**, **Sắp hết**, **Hết hàng**.
- Duy trì độ tương phản tốt giữa chữ và nền; tránh chữ xám quá nhạt trên nền trắng.
- Màu trạng thái đơn hàng phải nhất quán trên trang lịch sử, chi tiết đơn hàng và khu vực Admin.

---

## 3. Typography – Kiểu chữ

### 3.1. Font chữ

- Font chính: **Inter**.
- Font dự phòng: `system-ui`, `-apple-system`, `BlinkMacSystemFont`, `Segoe UI`, `sans-serif`.
- Không sử dụng quá hai họ font trong cùng website.

### 3.2. Thang kích thước chữ

| Vai trò | Kích thước desktop | Độ đậm gợi ý |
|---|---:|---|
| Display / Hero | 36–48px | 700 |
| H1 – tiêu đề trang | 30–36px | 700 |
| H2 – tiêu đề khu vực | 24–28px | 600–700 |
| H3 – tiêu đề card/nhóm | 18–20px | 600 |
| Body | 14–16px | 400 |
| Label | 13–14px | 500–600 |
| Caption / Metadata | 12px | 400–500 |
| Button | 14–15px | 600 |

### 3.3. Quy tắc nội dung

- Dùng câu ngắn, dễ hiểu, ưu tiên tiếng Việt nhất quán trong giao diện.
- Giá tiền phải định dạng dễ đọc, ví dụ: `75.299.000đ` hoặc `75,299,000đ` theo một định dạng thống nhất toàn hệ thống. Không hiển thị số tiền thô như `75299000`.
- Tiêu đề sản phẩm tối đa khoảng 2 dòng trên Product Card; nội dung dài đặt ở trang chi tiết.
- Không dùng viết hoa toàn bộ cho các đoạn văn dài.

---

## 4. Spacing, Radius & Shadow

### 4.1. Hệ thống khoảng cách

Ưu tiên thang spacing theo bội số 4px:

| Token | Giá trị | Sử dụng |
|---|---:|---|
| `space-1` | 4px | Khoảng cách rất nhỏ giữa icon và chữ |
| `space-2` | 8px | Khoảng cách trong nhóm nhỏ |
| `space-3` | 12px | Khoảng cách giữa label và control |
| `space-4` | 16px | Padding cơ bản của component |
| `space-5` | 20px | Khoảng cách giữa các thành phần |
| `space-6` | 24px | Khoảng cách giữa các card/nhóm |
| `space-8` | 32px | Khoảng cách giữa các khu vực |
| `space-10` | 40px | Khoảng cách section lớn |
| `space-12` | 48px | Khoảng cách section lớn trên desktop |

### 4.2. Bo góc

| Component | Border radius |
|---|---:|
| Input, Select | 8px |
| Button | 8px |
| Card | 12px |
| Modal / Dialog | 12–16px |
| Badge / Chip | 9999px hoặc dạng pill |
| Ảnh sản phẩm | 8–12px |

### 4.3. Shadow

- Mặc định: bóng nhẹ, không tạo cảm giác nặng.
- Card có thể dùng `shadow-sm`; hover tăng nhẹ độ nổi.
- Không dùng shadow đậm cho tất cả component.
- Ưu tiên border màu `#E2E8F0` để phân tách khu vực.

---

## 5. Layout & Grid – Bố cục

### 5.1. Container

- Chiều rộng nội dung tối đa: **1280px**.
- Container căn giữa theo chiều ngang.
- Padding ngang desktop: 24px.
- Padding ngang tablet: 20px.
- Padding ngang mobile: 16px.
- Các trang khách hàng phải dùng cùng quy tắc container để tránh lệch lề giữa các trang.

### 5.2. Grid sản phẩm

| Kích thước màn hình | Số cột gợi ý |
|---|---:|
| Mobile nhỏ | 2 cột nếu card vẫn đủ dễ đọc; nếu không dùng 1 cột |
| Tablet | 2–3 cột |
| Desktop | 4 cột |
| Desktop rộng | 4–5 cột tùy không gian và kích thước card |

### 5.3. Product Catalog

- Desktop: sidebar bộ lọc bên trái, danh sách sản phẩm bên phải.
- Tablet: sidebar có thể thu gọn thành Drawer/Sheet.
- Mobile: bộ lọc và sắp xếp mở bằng nút riêng; danh sách không bị tràn ngang.
- Thanh tìm kiếm cần dễ thấy và có thể dùng lại ở Header.
- Pagination phải đặt ở cuối danh sách và giữ trạng thái trang hiện tại rõ ràng.

### 5.4. Checkout

- Desktop: form các bước ở vùng chính, tóm tắt đơn hàng ở cột phụ.
- Mobile: xếp thành một cột; tóm tắt đơn hàng có thể thu gọn.
- Luôn thể hiện bước hiện tại và các bước còn lại.

---

## 6. Navigation – Điều hướng

### 6.1. Header khách hàng

Header dùng chung cho các trang khách hàng, gồm:

- Logo PCStore.
- Thanh tìm kiếm sản phẩm.
- Điều hướng danh mục chính.
- Tài khoản/đăng nhập.
- Biểu tượng giỏ hàng kèm số lượng sản phẩm.

Quy tắc:

- Header desktop rõ ràng, không quá cao.
- Trên mobile, ưu tiên logo, tìm kiếm và giỏ hàng; các mục còn lại đưa vào menu phù hợp.
- Trạng thái active của mục điều hướng dùng `primary` hoặc `primary-soft`.
- Không để Header che nội dung khi cuộn; nếu dùng sticky header cần kiểm tra chiều cao và vị trí anchor.

### 6.2. Footer

Footer dùng chung, có thể gồm:

- Thông tin PCStore.
- Các danh mục máy tính và linh kiện.
- Hỗ trợ khách hàng/chính sách liên quan.
- Thông tin liên hệ và liên kết mạng xã hội nếu dự án có dữ liệu.

Không tự tạo thông tin liên hệ hoặc chính sách không có thật; nội dung phải được nhóm xác nhận.

### 6.3. Breadcrumb

- Dùng cho Product Catalog, Product Detail và các trang cấp sâu.
- Hiển thị đường dẫn phân cấp, giúp quay lại danh mục trước.
- Mục hiện tại không cần là liên kết.
- Không hiển thị breadcrumb quá dài trên mobile; có thể rút gọn các cấp trung gian.

---

## 7. Component Guidelines – Quy chuẩn component

### 7.1. Button

Các biến thể chuẩn:

| Variant | Mục đích |
|---|---|
| Primary | Hành động chính: Thêm vào giỏ, Thanh toán, Lưu |
| Secondary / Outline | Hành động phụ |
| Ghost | Hành động ít nổi bật, điều hướng phụ |
| Destructive | Xóa, hủy hoặc thao tác không thể hoàn tác |
| Link | Điều hướng dạng liên kết |

Quy tắc:

- Button phải có trạng thái default, hover, focus, disabled và loading khi phù hợp.
- Có nhãn rõ ràng, bắt đầu bằng động từ: `Thêm vào giỏ`, `Tiếp tục`, `Xác nhận đặt hàng`.
- Không dùng nhiều nút Primary cạnh nhau nếu không thực sự cần thiết.
- Khi đang xử lý, khóa thao tác gửi lặp và thể hiện loading.

### 7.2. Input, Select & Form

- Mỗi input phải có label hiển thị; không chỉ dùng placeholder thay cho label.
- Có trạng thái default, focus, error, disabled.
- Hiển thị thông báo lỗi gần trường nhập liệu.
- Kiểm tra dữ liệu ở cả giao diện và backend; frontend không thay thế validation phía server.
- Nhóm trường liên quan nên có tiêu đề hoặc mô tả ngắn.

### 7.3. Card

- Nền trắng, border nhẹ, radius 12px.
- Padding thống nhất trong cùng loại card.
- Nội dung cần có thứ bậc rõ: tiêu đề → nội dung → hành động.
- Chỉ sử dụng hover effect khi card có thể click hoặc có hành động liên quan.

### 7.4. Badge & Status

- Badge dùng cho nhãn ngắn: trạng thái đơn hàng, tình trạng tồn kho, nhãn sản phẩm.
- Không dùng badge thay thế đoạn mô tả dài.
- Màu sắc phải đồng nhất ở tất cả màn hình.

### 7.5. Dialog, Modal, Drawer & Toast

- Modal/Dialog dùng cho xác nhận hoặc biểu mẫu ngắn; không nhồi nhiều nội dung.
- Drawer/Sheet phù hợp với bộ lọc trên mobile.
- Toast dùng cho kết quả thao tác ngắn như thêm giỏ thành công hoặc cập nhật thất bại.
- Thao tác xóa hoặc hủy đơn cần xác nhận khi có nguy cơ mất dữ liệu.

### 7.6. Table

- Dùng cho dữ liệu dạng hàng/cột như lịch sử đơn hàng.
- Header cột rõ ràng, căn lề nhất quán.
- Giá tiền căn phải hoặc hiển thị có phân cấp phù hợp.
- Trạng thái dùng Badge kèm chữ.
- Mobile có thể chuyển sang card list hoặc cho phép cuộn ngang có kiểm soát.

---

## 8. Product UI – Quy chuẩn giao diện sản phẩm

### 8.1. Product Card

Thứ tự thông tin gợi ý:

1. Hình ảnh sản phẩm.
2. Badge cần thiết (Mới, Bán chạy, Giảm giá nếu dữ liệu có).
3. Tên sản phẩm.
4. Thương hiệu hoặc thông tin ngắn.
5. Giá bán và giá gốc nếu có khuyến mãi.
6. Đánh giá sao và số lượt đánh giá nếu có dữ liệu.
7. Tình trạng còn hàng/hết hàng.
8. Nút xem chi tiết hoặc thêm vào giỏ.

Quy tắc hình ảnh:

- Dùng ảnh có tỷ lệ thống nhất trong cùng danh sách.
- Ảnh dùng `object-fit: contain` khi cần giữ trọn hình sản phẩm trên nền sạch.
- Không để ảnh bị kéo méo hoặc crop mất sản phẩm.
- Có placeholder/fallback khi ảnh lỗi hoặc chưa có ảnh.

### 8.2. Product Detail

Bố cục desktop gợi ý:

- Cột trái: gallery hình ảnh.
- Cột phải: tên, thương hiệu, giá, tình trạng hàng, lựa chọn biến thể, số lượng và nút mua.
- Phần dưới: mô tả, thông số kỹ thuật, đánh giá và bình luận.

Các yêu cầu nội dung theo project rubric:

- Tên, giá, thương hiệu.
- Ít nhất **3 hình ảnh minh họa** cho mỗi sản phẩm trong phần trình bày đánh giá.
- Mô tả ngắn tối thiểu **5 dòng**.
- Mỗi sản phẩm có ít nhất **2 biến thể** để trình diễn.
- Tồn kho được theo dõi độc lập theo từng biến thể.
- Có khu vực bình luận và đánh giá sao bên dưới thông tin sản phẩm.

### 8.3. Variant Selector

- Biến thể phải thể hiện rõ giá trị đang chọn.
- Các lựa chọn không còn hàng phải được thể hiện là không khả dụng, không khiến người dùng hiểu nhầm.
- Khi đổi biến thể, cập nhật tồn kho và thông tin giá tương ứng theo dữ liệu backend.
- Không mặc định rằng tất cả biến thể có cùng tồn kho.

### 8.4. Search, Filter, Sort & Pagination

- Search: tìm theo từ khóa, có trạng thái đang tìm và kết quả rỗng.
- Filter: tối thiểu thương hiệu, giá thấp nhất/cao nhất và ít nhất một tiêu chí khác như danh mục hoặc rating.
- Sort: tối thiểu Tên A–Z, Tên Z–A, Giá tăng dần, Giá giảm dần.
- Pagination: phải xuất hiện ở mọi nơi hiển thị danh sách sản phẩm có phân trang; hiển thị số trang kể cả khi chỉ có một trang.
- Khi thay đổi filter/sort/search, cần đồng bộ kết quả và trạng thái phân trang; tránh giữ người dùng ở trang không còn tồn tại.

---

## 9. Customer Pages – Quy chuẩn các trang khách hàng

### 9.1. Landing Page

Các khu vực nên có:

- Hero/banner chính.
- Danh mục sản phẩm nổi bật.
- New Products.
- Best Sellers.
- Ít nhất 3 khu vực danh mục riêng biệt, ví dụ Laptop, PC và Linh kiện.
- Product Card dùng chung với Catalog.

### 9.2. Authentication

Các trang Login, Register, Forgot Password và Reset Password phải:

- Có layout tập trung, dễ hiểu.
- Có label và validation.
- Có hiển thị/ẩn mật khẩu khi phù hợp.
- Có loading và thông báo lỗi/thành công.
- Hỗ trợ nút đăng nhập Google theo luồng xác thực do backend cung cấp.
- Không đưa thông tin bí mật hoặc token vào giao diện/log không cần thiết.

### 9.3. Account & Address Book

- Profile hiển thị và cho phép cập nhật thông tin cá nhân phù hợp với API.
- Change Password có trường mật khẩu hiện tại, mật khẩu mới và xác nhận mật khẩu.
- Address Book hỗ trợ nhiều địa chỉ; có thể thêm, sửa, xóa và chọn mặc định.
- Các thao tác cập nhật cần có phản hồi rõ ràng.

### 9.4. Shopping Cart

Các thông tin cần hiển thị:

- Sản phẩm, hình ảnh và biến thể.
- Đơn giá, số lượng và thành tiền.
- Tạm tính, thuế và phí vận chuyển.
- Tổng tiền.
- Hành động tăng/giảm số lượng, xóa sản phẩm và tiếp tục thanh toán.

Yêu cầu trải nghiệm:

- Thay đổi số lượng và giá trị giỏ hàng cập nhật realtime, không cần tải lại toàn trang.
- Có trạng thái giỏ hàng trống.
- Có trạng thái cập nhật đang xử lý và xử lý lỗi.

### 9.5. Checkout & Guest Checkout

Luồng giao diện đề xuất:

1. Địa chỉ giao hàng.
2. Mã giảm giá và điểm tích lũy.
3. Xem lại và xác nhận đơn hàng.

Quy tắc:

- Khách đã đăng nhập: điền trước địa chỉ mặc định nếu có và cho phép đổi địa chỉ.
- Khách chưa đăng nhập: vẫn có thể hoàn tất mua hàng theo yêu cầu Guest Checkout.
- Tóm tắt đơn hàng phải hiển thị rõ sản phẩm, số lượng, tạm tính, thuế, vận chuyển, giảm giá, điểm sử dụng và tổng thanh toán.
- Chỉ hiển thị kết quả áp dụng voucher sau khi backend xác nhận hợp lệ.
- Ngăn gửi đơn hàng nhiều lần do click liên tục.

### 9.6. Order Success, History & Detail

- Order Success hiển thị rõ kết quả, mã đơn và thông tin tổng quan của đơn vừa tạo.
- Order History hiển thị mã đơn, ngày mua, tổng tiền, trạng thái và thông tin sản phẩm cần thiết.
- Order Detail hiển thị người mua, sản phẩm, số lượng, tổng tiền, giảm giá và địa chỉ giao hàng.
- Tracking hiển thị trạng thái hiện tại và lịch sử trạng thái kèm thời gian; trạng thái mới nhất cần dễ nhận biết.
- Cùng một trạng thái đơn hàng phải dùng cùng tên và màu ở mọi trang.

### 9.7. Review & Rating

- Khu vực Review nằm trên Product Detail.
- Cho phép gửi bình luận mà không bắt buộc đăng nhập.
- Chỉ người đăng nhập mới được đánh giá sao.
- Phân biệt rõ phần nhập bình luận và phần chọn số sao.
- Cập nhật bình luận/đánh giá realtime bằng WebSocket theo tích hợp backend.
- Có trạng thái loading, lỗi gửi và danh sách chưa có đánh giá.

### 9.8. Loyalty Points

- Hiển thị số điểm hiện có ở khu vực tài khoản và Checkout khi phù hợp.
- Hiển thị rõ giá trị quy đổi và số tiền được giảm.
- Cho phép người dùng sử dụng điểm ở đơn tiếp theo theo logic backend.
- Không tự tính hoặc tự xác nhận số điểm cuối cùng khác với dữ liệu server.

---

## 10. Responsive Design – Thiết kế đa thiết bị

### 10.1. Breakpoints

Sử dụng breakpoint mặc định của Tailwind CSS trừ khi nhóm thống nhất cấu hình khác:

| Tên | Kích thước | Thiết bị tham chiếu |
|---|---:|---|
| `sm` | 640px | Điện thoại lớn |
| `md` | 768px | Tablet |
| `lg` | 1024px | Laptop nhỏ |
| `xl` | 1280px | Desktop |
| `2xl` | 1536px | Màn hình lớn |

### 10.2. Quy tắc responsive

- Không để trang xuất hiện thanh cuộn ngang ngoài các vùng được thiết kế để cuộn.
- Header, menu và thao tác chính phải sử dụng được trên màn hình nhỏ.
- Product Catalog chuyển bộ lọc sang Drawer/Sheet trên mobile.
- Product grid giảm số cột theo chiều rộng màn hình.
- Form Checkout chuyển thành một cột trên mobile.
- Bảng dữ liệu cần có cách hiển thị phù hợp trên mobile.
- Button và vùng tương tác phải đủ lớn để thao tác bằng cảm ứng.
- Kiểm tra ít nhất ở các kích thước tham chiếu: **375px, 768px và 1280px**.

---

## 11. Interaction & Feedback – Tương tác và phản hồi

Mọi component tương tác cần xác định các trạng thái phù hợp:

- **Default:** trạng thái bình thường.
- **Hover:** phản hồi khi rê chuột trên desktop.
- **Focus:** nhìn thấy rõ khi điều hướng bằng bàn phím.
- **Active/Selected:** trạng thái được chọn.
- **Disabled:** không thể thao tác.
- **Loading:** đang xử lý; tránh gửi lặp.
- **Success:** thao tác hoàn tất.
- **Error:** thao tác thất bại, có hướng xử lý nếu phù hợp.
- **Empty:** chưa có dữ liệu.

Quy tắc:

- Mỗi thao tác quan trọng phải có phản hồi cho người dùng.
- Không chỉ đổi màu mà không thể hiện lý do khi một hành động bị vô hiệu hóa.
- Không dùng alert mặc định của trình duyệt cho mọi tình huống; ưu tiên Toast, Dialog hoặc inline message thống nhất.
- Với dữ liệu tải bất đồng bộ, ưu tiên Skeleton hoặc Loading Indicator phù hợp.

---

## 12. Icons & Images – Icon và hình ảnh

### 12.1. Icons

- Sử dụng một bộ icon thống nhất, ưu tiên Lucide hoặc bộ icon đã được dự án lựa chọn.
- Icon cùng chức năng phải có cùng hình dạng và kích thước trên các trang.
- Icon chỉ mang tính trang trí có thể ẩn khỏi screen reader; icon truyền tải ý nghĩa cần có nhãn hỗ trợ.
- Không trộn nhiều phong cách icon (outline, filled, 3D) trong cùng giao diện.

### 12.2. Images

- Ưu tiên ảnh sản phẩm rõ nét, nền và tỷ lệ nhất quán.
- Không kéo méo ảnh.
- Có ảnh fallback khi URL ảnh lỗi.
- Dùng `alt` mô tả sản phẩm có ý nghĩa; ảnh trang trí có thể dùng alt rỗng.
- Tối ưu kích thước ảnh và lazy-load ảnh ngoài vùng nhìn ban đầu khi phù hợp.

---

## 13. Accessibility – Khả năng tiếp cận

- Dùng semantic HTML đúng mục đích: `header`, `nav`, `main`, `section`, `footer`, `button`, `form`.
- Mọi trường nhập liệu cần label liên kết đúng với input.
- Các nút chỉ có icon cần accessible name/aria-label.
- Có focus indicator rõ ràng khi dùng bàn phím.
- Không dùng màu sắc làm cách duy nhất để truyền đạt trạng thái.
- Giữ độ tương phản đủ tốt và không đặt chữ nhỏ khó đọc.
- Thông báo lỗi nên gắn với trường dữ liệu liên quan khi có thể.

---

## 14. Technical Conventions – Quy ước triển khai

### 14.1. Công nghệ giao diện

- Framework: Next.js 14 – App Router.
- Language: TypeScript nếu cấu hình dự án đang sử dụng TypeScript.
- Styling: Tailwind CSS.
- Component primitives: shadcn/ui.
- HTTP client và data fetching: Axios/React Query theo cấu hình dự án.
- Cart state: dùng cơ chế quản lý state thống nhất của dự án (ví dụ Zustand) nếu nhóm đã chọn.

### 14.2. Nguyên tắc tổ chức code

- Tách component dùng chung khỏi component đặc thù từng trang.
- Không viết lại Header/Footer/Product Card độc lập ở từng page.
- Component dùng chung nên có props và kiểu dữ liệu rõ ràng.
- Không hard-code dữ liệu sản phẩm, giá, tồn kho, mã giảm giá hoặc trạng thái đơn hàng trong UI chính thức; lấy từ API hoặc dữ liệu seed của dự án.
- Không đặt logic nghiệp vụ nhạy cảm chỉ ở frontend. Backend là nguồn xác nhận cuối cùng cho giá, tồn kho, voucher, điểm và đơn hàng.
- Dùng tên component, biến và hàm nhất quán; tránh component quá lớn chứa toàn bộ trang và nghiệp vụ.
- Kiểm tra giao diện ở trạng thái có dữ liệu, không có dữ liệu, lỗi API và loading.

### 14.3. Quy ước cấu trúc component gợi ý

```text
components/
├── layout/
│   ├── site-header.tsx
│   ├── site-footer.tsx
│   ├── page-container.tsx
│   └── breadcrumb.tsx
├── ui/
│   └── ...                 # shadcn/ui components
├── product/
│   ├── product-card.tsx
│   ├── product-grid.tsx
│   ├── product-gallery.tsx
│   ├── variant-selector.tsx
│   ├── product-filters.tsx
│   └── product-sort.tsx
├── cart/
│   ├── cart-item.tsx
│   └── cart-summary.tsx
├── checkout/
│   ├── checkout-steps.tsx
│   ├── shipping-form.tsx
│   └── order-review.tsx
└── account/
    ├── account-sidebar.tsx
    └── address-card.tsx
```

Đây là cấu trúc tham khảo; điều chỉnh theo cấu trúc thực tế của repository nhưng cần giữ nguyên nguyên tắc tái sử dụng component.

### 14.4. Design tokens trong CSS

Có thể khai báo token ở file CSS toàn cục, sau đó ánh xạ vào Tailwind/shadcn theo cấu hình dự án:

```css
:root {
  --color-primary: #2563EB;
  --color-primary-hover: #1D4ED8;
  --color-primary-soft: #EFF6FF;

  --color-secondary: #0F172A;
  --color-background: #F8FAFC;
  --color-surface: #FFFFFF;
  --color-surface-muted: #F1F5F9;
  --color-border: #E2E8F0;

  --color-text-primary: #0F172A;
  --color-text-secondary: #475569;
  --color-text-muted: #64748B;

  --color-success: #16A34A;
  --color-warning: #F59E0B;
  --color-danger: #DC2626;
  --color-info: #0C8599;

  --radius-control: 8px;
  --radius-card: 12px;
}
```

> Nếu shadcn/ui trong dự án đang dùng các CSS variable HSL như `--primary`, `--background`, `--foreground`, hãy ánh xạ bảng màu trên vào đúng định dạng hiện có thay vì tạo hai hệ thống token song song.

---

## 15. Quality Checklist – Checklist kiểm tra giao diện

### Toàn website

- [ ] Tất cả trang dùng cùng font, màu sắc, spacing và quy chuẩn radius.
- [ ] Header, Footer, Container và các component dùng chung nhất quán.
- [ ] Không có trang bị tràn ngang hoặc vỡ bố cục.
- [ ] Giá tiền và ngày tháng được định dạng dễ đọc, thống nhất.
- [ ] Có trạng thái Loading, Empty, Error và Success phù hợp.
- [ ] Các nút và biểu mẫu có hover/focus/disabled/loading phù hợp.
- [ ] Responsive đã được kiểm tra ở 375px, 768px và 1280px.

### Sản phẩm

- [ ] Trang chủ có New Products, Best Sellers và ít nhất 3 danh mục.
- [ ] Catalog hỗ trợ tìm kiếm, lọc, sắp xếp và phân trang.
- [ ] Bộ lọc có thương hiệu, khoảng giá min/max và ít nhất một tiêu chí khác.
- [ ] Sắp xếp có Tên A–Z, Tên Z–A, Giá tăng dần và Giá giảm dần.
- [ ] Pagination hiển thị số trang kể cả khi chỉ có một trang.
- [ ] Product Detail có ít nhất 3 ảnh minh họa và mô tả ít nhất 5 dòng.
- [ ] Mỗi sản phẩm có ít nhất 2 biến thể; tồn kho tách riêng theo biến thể.

### Giỏ hàng và Checkout

- [ ] Người dùng có thể xem, thêm, xóa và cập nhật số lượng sản phẩm.
- [ ] Giỏ hàng cập nhật realtime, không cần tải lại trang.
- [ ] Checkout có nhiều bước và hỗ trợ Guest Checkout.
- [ ] Địa chỉ mặc định được điền trước với người dùng đã đăng nhập nếu có.
- [ ] Người dùng thấy hiệu lực và mức giảm của voucher trước khi xác nhận.
- [ ] Điểm tích lũy được hiển thị và sử dụng theo dữ liệu backend.
- [ ] Có trang xác nhận đặt hàng thành công.

### Tài khoản, đơn hàng và đánh giá

- [ ] Có Login, Register, Google Sign-in và khôi phục mật khẩu.
- [ ] Có Profile, Change Password và quản lý nhiều địa chỉ.
- [ ] Có Order History, Order Detail và lịch sử trạng thái đơn.
- [ ] Khách có thể bình luận mà không cần đăng nhập.
- [ ] Chỉ người đăng nhập mới được đánh giá sao.
- [ ] Review/Rating cập nhật realtime theo tích hợp WebSocket.

---

## 16. Quy trình thay đổi Design System

1. Thành viên đề xuất thay đổi nêu rõ lý do và các màn hình bị ảnh hưởng.
2. Thống nhất thay đổi trong nhóm trước khi cập nhật component dùng chung.
3. Cập nhật `docs/style.md` và design token tương ứng trong source code.
4. Kiểm tra lại các trang khách hàng và Admin có sử dụng token/component liên quan.
5. Ghi nhận thay đổi trong Git commit để cả nhóm theo dõi.

**Nguyên tắc cuối cùng:** `style.md` là nguồn quy chuẩn thiết kế chung. Các trang mới và component mới phải tuân theo tài liệu này; nếu cần thay đổi, cập nhật quy chuẩn trước hoặc đồng thời với code để tránh giao diện bị phân mảnh.

---

*Tài liệu nội bộ của dự án PCStore – E-commerce Website.*
