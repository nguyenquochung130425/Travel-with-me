# Travel With Me - Hệ Sinh Thái Đặt Tour Du Lịch Trực Tuyến Đa Nền Tảng (Web & Mobile Expo)

> Hệ sinh thái đặt tour du lịch trực tuyến đa nền tảng trên **Web Portal (React 19 + Vite 8)** và **Ứng dụng Di động (React Native + Expo Go)** với giao diện **Horizon Dual-Menu Architecture (Ocean • Teal • Sand)**, kết nối du khách với **40+ hành trình chọn lọc khắp 3 miền Bắc – Trung – Nam**. Tích hợp thanh toán **VietQR EMVCo** & đối soát Webhook theo thời gian thực, vé điện tử **Boarding Pass QR Code**, công cụ **Soát vé QR Check-in Gatekeeper (`IN_TOUR`)**, quản lý giữ chỗ chống Overbooking & **Auto-Expiry Worker (15 phút)**, quản lý **Tour Đoàn B2B/MICE**, nhật ký kiểm toán bảo mật (**Audit Logs**), phân quyền **RBAC 3 cấp (`SUPER_ADMIN`, `STAFF`, `USER`)**, không gian Cộng đồng UGC, thông báo đa kênh (`Zalo ZNS`, `SMS`, `Email`, `In-App`), đa ngôn ngữ toàn diện (`VI`/`EN`), đa tiền tệ (`VND`, `USD`, `EUR`, `JPY`), bộ nhớ đệm **Smart FastCache** và cơ sở dữ liệu **Microsoft SQL Server**.

---

## 🌟 Tính Năng Nổi Bật

### 1. Phân hệ Du khách trên Web (Client Portal - `client/`)
- **Kiến trúc Header Kép Horizon Dual-Menu ([Navbar.jsx](client/src/components/Navbar.jsx)):**
  - **Thanh tiện ích trên cùng (`#top-utility-bar` — Deep Ocean Navy `#0A1F5C`):** Mega Menu *Dịch vụ Lữ hành*, chọn nhanh *Điểm khởi hành* (`TP.HCM`, `Hà Nội`, `Đà Nẵng`), cẩm nang thủ tục & khách đoàn MICE, mở modal **Thiết kế Tour riêng** & **Tra cứu Booking / Vé QR** ([HorizonModals.jsx](client/src/components/HorizonModals.jsx)), bộ chọn ngôn ngữ cờ SVG (`VI` / `EN`) và tiền tệ (`VND`, `USD`, `EUR`, `JPY`).
  - **Thanh điều hướng chính (`#main-domain-bar` — White Frosted):** Điều hướng điểm đến 3 miền, loại hình trải nghiệm, *Ưu đãi HOT*, *Nhật ký*, *Chuyến đi*, tìm kiếm nhanh (`QuickSearchModal`), thông báo, yêu thích, hồ sơ tài khoản; tự động chuyển sang dải điều hướng gọn khi truy cập Admin Portal và hỗ trợ Mobile Drawer 2 tab cho màn hình nhỏ.
- **Menu Sidebar Quản trị bên trái ([Sidebar.jsx](client/src/components/Sidebar.jsx)):** Chỉ hiển thị khi tài khoản **Admin (`SUPER_ADMIN` / `ADMIN`)** đăng nhập, hỗ trợ phím tắt thu gọn/mở rộng (`Ctrl + B`), cô lập khỏi giao diện khách hàng & nhân viên vận hành.
- **Hero Coastal & Hộp tìm kiếm 4 Tab chồng lớp ([HeroSection.jsx](client/src/components/HeroSection.jsx)):**
  - Chọn nhanh 4 chế độ (*Tour Trọn Gói*, *Combo Vé + Khách Sạn*, *Du Thuyền Hạ Long*, *Thiết Kế Tour Riêng*), lọc điểm khởi hành, từ khóa điểm đến và ngày dự kiến.
- **Quick Filter, Promo Banner Tự Động & Flash Sale Giờ Vàng ([HorizonPromoAndFlash.jsx](client/src/components/HorizonPromoAndFlash.jsx)):**
  - Dải bộ lọc nhanh (*Tour Khuyến Mãi*, *Flash Sale*, *Hành Trình Nổi Bật*, *Thiên Đường Biển Đảo*, *Nghỉ Dưỡng 5 Sao*).
  - Banner khuyến mãi 4 chủ đề tự động xoay vòng mỗi **4.5 giây** (tạm dừng khi rê chuột) với các mã ưu đãi `WELCOME2026`, `TRAVEL2026`, `SUMMER500K` hỗ trợ sao chép 1 chạm.
  - Khối **Flash Sale — Deal Giờ Chót** với đồng hồ đếm ngược thời gian thực và top 3 hành trình nổi bật từ SQL Server.
- **Danh Sách Tour Chọn Lọc — Top 8 Tiêu Biểu & Mở Rộng Đủ 40 Tour ([App.jsx](client/src/App.jsx), [FilterBar.jsx](client/src/components/FilterBar.jsx), [TourCard.jsx](client/src/components/TourCard.jsx)):**
  - Sắp xếp thông minh ưu tiên các tour có **lượt đi (`bookedSlots`) và lượt đánh giá (`reviewCount`) cao nhất**, mặc định hiển thị **8 tour tiêu biểu** (`Hiển thị 8 / 40`) kèm nút **Xem tất cả tour (40 hành trình)** / **Thu gọn** ngay phía dưới.
  - Thanh lọc Mist hỗ trợ chọn danh mục, khoảng giá (`< 4 triệu`, `4 – 6 triệu`, `> 6 triệu`), tìm từ khóa nội tuyến và sắp xếp (*Bán chạy*, *Nổi bật 5★*, *Giá thấp*, *Giá cao*).
- **Bento Điểm Đến Yêu Thích, 4 Trụ Cột Niềm Tin & Đánh Giá ([HorizonDiscoverySections.jsx](client/src/components/HorizonDiscoverySections.jsx)):**
  - Lưới Bento 5 điểm đến nổi bật (*Phú Quốc*, *Đà Nẵng — Hội An — Huế*, *Vịnh Hạ Long*, *Sa Pa*, *Hà Giang*) tự đếm số lượng hành trình thực tế và lọc 1-chạm.
- **Đặt tour, Giữ chỗ chống Overbooking & Thanh toán VietQR Vietcombank Thực tế ([BookingModal.jsx](client/src/components/BookingModal.jsx), [TicketModal.jsx](client/src/components/TicketModal.jsx)):**
  - Kiểm soát số suất khả dụng theo thời gian thực trên `dbo.tour_schedules` (`max_capacity`, `booked_slots`).
  - Đơn mới khởi tạo ở trạng thái `PENDING_PAYMENT` (giữ chỗ **15 phút**, **khóa vé QR** cho tới khi thanh toán hợp lệ).
  - Sinh mã **VietQR EMVCo** qua tài khoản **Vietcombank (`VCB` • BIN `970436` • STK `1027250930`)** chuẩn nội dung `TWMPAY <Mã_đơn>`, tự động đối soát Webhook ngân hàng `/api/payments/webhook/vietqr` xử lý đủ 4 kịch bản (*Đúng tiền → Cấp vé QR*, *Lệch số tiền `AMOUNT_MISMATCH`*, *Chống giao dịch trùng Idempotency*, *Quá hạn `EXPIRED`*).
- **Yêu cầu Thiết kế Tour Đoàn & B2B/MICE:** Gửi yêu cầu trực tiếp qua `POST /api/custom-tours` lưu vào `dbo.custom_tour_requests` kèm mã hồ sơ `REQ-...`.
- **Lịch sử chuyến đi & Đánh giá Minh bạch ([MyTripsModal.jsx](client/src/components/MyTripsModal.jsx), [ReviewModal.jsx](client/src/components/ReviewModal.jsx)):** Cô lập dữ liệu theo từng `userId` (chống IDOR), xem E-Ticket QR, hủy/hoàn tiền theo mốc chính sách và chỉ cho phép đánh giá đối với đơn `COMPLETED`.
- **Cộng đồng UGC, Thông báo Đa kênh & Trợ lý AI ([CommunitySection.jsx](client/src/components/CommunitySection.jsx), [NotificationHub.jsx](client/src/components/NotificationHub.jsx), [ChatbotWidget.jsx](client/src/components/ChatbotWidget.jsx)):** Đăng bài, thả tim, bình luận, đa ngôn ngữ `VI` / `EN` hoàn chỉnh trên mọi thành phần ([LocaleContext.jsx](client/src/context/LocaleContext.jsx)), và trợ lý AI tư vấn 40 tour + tra cứu mã đơn `TWM-...`.

---

### 2. Phân hệ Quản trị & Vận hành Doanh nghiệp (Admin & Staff Portal - Web & Mobile)
- **Phân quyền RBAC 3 cấp độ nghiêm ngặt (`SUPER_ADMIN`, `STAFF`, `USER`) & Bảo mật Quản trị ([RoleModal.jsx](client/src/components/RoleModal.jsx)):**
  - `SUPER_ADMIN`: Toàn quyền Kênh Quản Trị ([AdminDashboard.jsx](client/src/components/AdminDashboard.jsx)), Bento KPI doanh thu, biểu đồ tăng trưởng doanh thu theo tháng, CRUD 40 tour, phân quyền cho các tài khoản khác qua API `PATCH /api/admin/users/:id/role` (**khóa an toàn không cho phép Admin tự đổi vai trò của chính mình** ở cả Frontend và Backend HTTP `403`), xóa bộ nhớ đệm (`Flush Cache`), xem **Nhật ký Kiểm toán Bảo mật (`dbo.audit_logs`)** và xuất báo cáo tài chính.
  - `STAFF` (Nhân viên vận hành): Xem/xử lý đơn đặt tour, kiểm soát suất đặt, đối soát VietQR lệch tiền, **Soát vé Check-in QR**, xử lý **Tour Đoàn B2B**, xuất **Manifest Đoàn (CSV)** và phản hồi đánh giá; bị chặn (`HTTP 403`) khi xem doanh thu tổng, sửa/xóa tour, xóa Cache hoặc đổi vai trò.
- **Hệ thống Đối soát Giao dịch VietQR (`dbo.payment_transactions`):** Theo dõi lịch sử Webhook (`SUCCESS`, `AMOUNT_MISMATCH`, `EXPIRED`, `FAILED`) và **Xác nhận Thu bổ sung / Cân đối Công nợ** để mở khóa vé QR.
- **Phân hệ Soát vé & Check-in QR Gatekeeper (`IN_TOUR`):** Kiểm tra 4 bước trên SQL Server và chuyển trạng thái hành khách sang `IN_TOUR`.
- **Cơ chế Tự động Thu hồi Giữ chỗ Quá hạn (`Auto-Expiry Worker`):** Quét mỗi 60 giây (kèm nút *Thu hồi quá hạn 15p* trên Admin) để giải phóng ghế từ các đơn `PENDING_PAYMENT` quá hạn sang `EXPIRED`.
- **Quản lý Yêu cầu Tour Đoàn B2B/MICE (`dbo.custom_tour_requests`):** Cập nhật báo giá & tiến độ (`NEW` → `CONTACTED` → `QUOTED` → `CONFIRMED` / `CANCELLED`).
- **Xuất Chứng từ & Báo cáo Đa định dạng:** Manifest Đoàn Hành Khách (CSV UTF-8 BOM), Báo cáo Tài chính VietQR (CSV) và In Hóa đơn Điện tử (PDF Print View).
- **Giám sát Bộ nhớ đệm (`Smart FastCache`):** Theo dõi tỷ lệ `HIT/MISS`, độ trễ (`< 10ms`) và làm sạch cache tức thì (`Flush Cache`).

---

### 3. Phân hệ Ứng dụng Di động Đa nền tảng (Mobile App - `mobile/` với Expo Go)
- **Giao diện Mobile Horizon Dual-Menu thống nhất ([App.js](mobile/App.js), [horizonTheme.js](mobile/src/theme/horizonTheme.js)):**
  - **Header 2 tầng Ocean Dark (`#06133B`) & Deep Ocean Navy (`#0A1F5C`):** Thanh chính chứa logo la bàn, đổi ngôn ngữ `VI/EN`, đổi tiền tệ, chuông thông báo; dải tiện ích bên dưới cho phép xoay vòng *Điểm khởi hành*, mở modal **Thiết kế Tour riêng** và **Tra cứu Booking** ([HorizonMobileModals.js](mobile/src/components/HorizonMobileModals.js)).
- **Kiến trúc Native 5 Tab dưới đáy màn hình (`Bottom Tab Bar`):**
  1. **Khám phá ([ExploreScreen.js](mobile/src/screens/ExploreScreen.js)):** Coastal Hero 4 tab tìm kiếm, dải Quick Pills, Banner khuyến mãi tự động chuyển slide mỗi 4.5s (`WELCOME2026`, `TRAVEL2026`, `SUMMER500K`), **Flash Sale Giờ Chót** đếm ngược, thanh lọc Mist, **hiển thị mặc định 8 tour được đi & đánh giá cao kèm nút "Xem tất cả tour (40 hành trình)" / "Thu gọn"**, Bento Điểm đến, 4 Trụ cột Niềm tin, đánh giá xác thực và đặt vé VietQR.
  2. **Chuyến đi & Vé QR ([MyTripsScreen.js](mobile/src/screens/MyTripsScreen.js)):** Quản lý đơn đặt chỗ, đối soát thanh toán **VietQR Vietcombank (`970436` / STK `1027250930`)**, thẻ **E-Boarding Pass QR Code** và gửi đánh giá kèm ảnh cho đơn `COMPLETED`.
  3. **Nhật ký / Cộng đồng UGC ([CommunityScreen.js](mobile/src/screens/CommunityScreen.js)):** Đọc nhật ký hành trình, lọc địa danh, thả tim, bình luận, đăng bài và đặt tour tương tự.
  4. **Thông báo 24h ([NotificationsScreen.js](mobile/src/screens/NotificationsScreen.js)):** Nhận thông báo đa kênh (`ZALO ZNS`, `SMS`, `EMAIL`, `IN-APP`) và mô phỏng nhắc lịch 24h.
  5. **Tài khoản & Vận hành ([ProfileAdminScreen.js](mobile/src/screens/ProfileAdminScreen.js)):** Đăng nhập/đăng ký JWT, đồng bộ phiên & làm mới JWT theo vai trò thực qua `GET /api/auth/me`, phân quyền RBAC SQL Server cho các tài khoản khác (chỉ Admin), cấu hình URL máy chủ Expo Go kèm nút **Tự động / Kết nối**, **Soát vé QR Gatekeeper**, đối soát đơn lệch tiền, xem yêu cầu Tour Đoàn B2B, Bento KPI (`SUPER_ADMIN`), Xóa Cache và kiểm duyệt đánh giá.
- **Đa ngôn ngữ `VI`/`EN` & Tự động nhận diện IP LAN ([MobileLocaleContext.js](mobile/src/context/MobileLocaleContext.js), [api.js](mobile/src/config/api.js), [App.js](mobile/App.js)):** Tự động bám theo IPv4 LAN từ Expo `hostUri` (tự làm sạch IP Wi-Fi cũ lệch mạng trong `AsyncStorage`), kết nối Backend cổng `5000`, đính kèm JWT Token (`twm_token`), tự chuyển sang dữ liệu dự phòng khi mất mạng và chuẩn hóa bố cục tương thích React Native 0.88.

---

## 🛠️ Kiến Trúc Công Nghệ & Cấu Trúc Dự Án

| Thành phần | Công nghệ / Đường dẫn |
| :--- | :--- |
| **Web Client (`client/`)** | React 19, Vite 8, Custom Horizon CSS System (`Ocean #0A1F5C`, `Teal #0D9488`, `Sand #F8FAFC`), Lucide Icons, `oxlint` |
| **Mobile App (`mobile/`)** | React Native 0.88, Expo SDK 58, `@react-native-async-storage/async-storage`, `expo-constants`, `@expo/vector-icons` (chạy trên **Expo Go**) |
| **Backend Server (`server/`)** | Node.js (ES Modules), Express.js (`0.0.0.0:5000`), JWT Authentication, Bcryptjs, CORS, Rate Limiter, Audit Logger, Auto-Expiry Worker |
| **Cơ sở dữ liệu (`server/sql/`)** | **Microsoft SQL Server** (`mssql` pool), **25 bảng quan hệ**, migrations `001` → `005` & Non-Clustered Indexes |
| **Bộ nhớ đệm & Đa ngôn ngữ** | Smart In-Memory FastCache (`< 10ms` hit latency), `LocaleContext` (`VI`/`EN` toàn phần) & Multi-Currency (`VND`/`USD`/`EUR`/`JPY`) |
| **Tài liệu & Đặc tả** | [docs/SPECIFICATION.md](docs/SPECIFICATION.md), [TRAVEL WITH ME.sql](TRAVEL%20WITH%20ME.sql) |

---

## 🚀 Hướng Dẫn Cài Đặt & Khởi Chạy Dự Án

### Yêu cầu tiên quyết:
- **Node.js** >= 18.x & **npm** >= 9.x
- **Microsoft SQL Server** (local port `1433`, database `TravelWithMe`)
- Ứng dụng **Expo Go** trên iOS / Android nếu kiểm thử trên thiết bị di động thật.

### 1. Cấu hình Cơ sở dữ liệu & 1-Click Setup:
Cấu hình thông tin kết nối CSDL trong file `server/.env`:
```env
PORT=5000
JWT_SECRET=your_jwt_secret_key_travelwithme_2026
DB_SERVER=localhost
DB_PORT=1433
DB_USER=sa
DB_PASSWORD=your_password
DB_NAME=TravelWithMe
```

Chạy **1-Click Setup** (tự động kiểm tra kết nối SQL Server, chạy migrations `001` → `005`, khởi tạo 25 bảng, chỉ mục, 40 tour, tài khoản RBAC 3 cấp và dữ liệu mẫu):
```bash
npm run setup:all
```

### 2. Khởi chạy Backend Server (Cổng 5000 - Hỗ trợ cả Web & Mobile LAN):
```bash
cd server
npm install
npm run dev
# Server hoạt động tại: http://localhost:5000 (và mạng LAN: http://<LAN_IP>:5000)
```

### 3. Khởi chạy Web Frontend Client (Cổng 5173):
```bash
cd client
npm install
npm run dev
# Ứng dụng Web hoạt động tại: http://localhost:5173
```

### 4. Khởi chạy & Kiểm thử Ứng dụng Di động trên Expo Go (Cổng 8081):
```bash
cd mobile
npm install

# Cách 1: Chạy qua mạng Wi-Fi nội bộ (Khuyên dùng khi điện thoại cùng Wi-Fi)
npm run start:lan

# Cách 2: Chạy qua chế độ Tunnel (Dùng khi khác mạng Wi-Fi, 4G hoặc mạng chặn LAN)
npm run start:tunnel
```
- **Trên iPhone (iOS):** Mở ứng dụng **Camera** → Quét mã QR trên Terminal → Chọn **"Mở trong Expo Go"**.
- **Trên Android:** Mở ứng dụng **Expo Go** → Chọn **"Scan QR Code"** (hoặc nhập trực tiếp địa chỉ `exp://<LAN_IP>:8081`).
- **Kết nối API trên điện thoại:** Expo Go tự nhận diện IP máy chạy Metro. Với APK cài độc lập, đặt `EXPO_PUBLIC_API_URL=http://<LAN_IP>:5000` khi build hoặc cập nhật URL máy chủ trong tab **Tài Khoản**; điện thoại và máy chủ cần truy cập được cùng mạng.

### 5. Kiểm thử Tự động, Lint & Production Build:
*(Đảm bảo Backend Server đang chạy ở cổng `5000` khi chạy các test E2E)*
```bash
# Kiểm thử E2E Tuần 8 (Admin-only RBAC, ngăn tự hạ quyền, tối ưu bảo mật & hiệu năng)
npm run test:week8

# Kiểm thử toàn diện 12 Test Cases Tuần 7 + Stress Test (50 concurrent /api/tours & 20 webhook Idempotency)
npm run test:week7

# Kiểm thử luồng Thanh toán VietQR (2.1) & Phân quyền RBAC/IDOR (2.2)
npm --prefix server run test:rbac

# Kiểm thử tính năng nâng cao (Reviews, Cộng đồng UGC, Thông báo, Tỷ giá, Cache)
node server/test_e2e_features.js

# Kiểm tra chất lượng mã nguồn (oxlint) & Build Web Production (Vite 8)
npm --prefix client run lint
npm run build:client
```

---

## 👤 Tài Khoản Đăng Nhập Mẫu (RBAC 3 Cấp)

| Vai trò | Email | Mật khẩu | Quyền hạn |
| :--- | :--- | :--- | :--- |
| **Quản trị viên (Super Admin)** | `admin@travelwithme.vn` | `Admin@123456` | Toàn quyền Kênh Quản Trị, mở Sidebar Admin & bảng phân quyền RBAC cho các tài khoản khác, Audit Logs, quản lý 40 tour, đối soát VietQR, xóa Cache, xuất báo cáo tài chính |
| **Nhân viên vận hành (Staff)** | `staff@travelwithme.vn` | `Staff@123456` | Xử lý đơn đặt tour, đối soát VietQR lệch tiền, soát vé Check-in QR (`IN_TOUR`), quản lý Tour Đoàn B2B, xuất Manifest CSV |
| **Khách hàng (User)** | `hung@example.com` | `123456` | Đặt tour, thanh toán VietQR, xem vé điện tử QR, gửi yêu cầu Tour Đoàn, đánh giá đơn `COMPLETED`, đăng bài Cộng đồng |

*(Vì lý do bảo mật RBAC, trên Web bảng phân quyền `RoleModal` chỉ hiển thị cho tài khoản **Admin** đã đăng nhập và chặn tự thay đổi vai trò của chính mình).*

---

## 📄 Bản Quyền
Dự án được phát triển và phát hành theo giấy phép MIT License - Xem chi tiết tại [LICENSE](LICENSE).
