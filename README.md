# Travel With Me - Hệ Sinh Thái Đặt Tour Du Lịch Trực Tuyến Đa Nền Tảng (Web & Mobile Expo)

> Hệ sinh thái đặt tour du lịch trực tuyến đa nền tảng trên **Web Portal (React 19 + Vite 8)** và **Ứng dụng Di động (React Native + Expo Go)**, kết nối du khách với **40+ hành trình chọn lọc khắp 3 miền Bắc – Trung – Nam**. Tích hợp thanh toán **VietQR EMVCo** & đối soát Webhook theo thời gian thực, vé điện tử **Boarding Pass QR Code**, công cụ **Soát vé QR Check-in Gatekeeper (`IN_TOUR`)**, quản lý giữ chỗ chống Overbooking & **Auto-Expiry Worker (15 phút)**, quản lý **Tour Đoàn B2B/MICE**, nhật ký kiểm toán bảo mật (**Audit Logs**), phân quyền **RBAC 3 cấp (`SUPER_ADMIN`, `STAFF`, `USER`)**, không gian Cộng đồng UGC, thông báo đa kênh (`Zalo ZNS`, `SMS`, `Email`, `In-App`), đa ngôn ngữ (`VI`/`EN`), đa tiền tệ (`VND`, `USD`, `EUR`, `JPY`), bộ nhớ đệm **Smart FastCache** và cơ sở dữ liệu **Microsoft SQL Server**.

---

## 🌟 Tính Năng Nổi Bật

### 1. Phân hệ Du khách trên Web (Client Portal - `client/`)
- **Trang chủ 11 phân khu & Danh mục 40 Tour Toàn Quốc:**
  - Hero Banner Slider, dải điểm đến yêu thích, lọc nhanh theo quỹ thời gian (`2 Ngày 1 Đêm`, `3N2Đ – 4N3Đ`, `Từ 5 Ngày trở lên`), Brand Story, đối tác liên kết, ưu đãi nhóm, FAQ và Nhật ký hành trình.
  - Danh mục **40 tour du lịch đặc sắc** khắp Bắc – Trung – Nam đồng bộ trực tiếp với Microsoft SQL Server.
- **Menu Sidebar thông minh bên trái (Collapsible Sidebar):** Thanh điều hướng dọc hỗ trợ thu gọn/mở rộng (`Ctrl + B`), hiển thị điểm Elo uy tín, vai trò RBAC và lối tắt truy cập nhanh.
- **Tìm kiếm & Bộ lọc thông minh:** Lọc theo điểm khởi hành, điểm đến, ngày đi, khoảng giá, quỹ thời gian và loại hình tour (Biển đảo, Nghỉ dưỡng, Trekking, Văn hóa, Gia đình).
- **Trang chi tiết tour hoàn chỉnh:**
  - Lịch trình Itinerary từng ngày kèm hoạt động, khách sạn và ẩm thực.
  - Bảng dịch vụ bao gồm/không bao gồm, chính sách hoàn hủy, hướng dẫn viên và đánh giá thực tế kèm phản hồi chính thức của Ban Quản Trị.
- **Đặt tour, Giữ chỗ chống Overbooking & Thanh toán VietQR Thực tế:**
  - Kiểm soát số suất khả dụng theo thời gian thực trên `dbo.tour_schedules` (`max_capacity`, `booked_slots`).
  - Đơn mới khởi tạo ở trạng thái `PENDING_PAYMENT` (giữ chỗ **15 phút**, **khóa vé QR** cho tới khi thanh toán hợp lệ).
  - Sinh mã **VietQR EMVCo** chuẩn nội dung `TWMPAY <Mã_đơn>`, tự động đối soát Webhook ngân hàng `/api/payments/webhook/vietqr` xử lý đủ 4 kịch bản (*Đúng tiền → Cấp vé QR*, *Lệch số tiền `AMOUNT_MISMATCH`*, *Chống giao dịch trùng Idempotency*, *Quá hạn `EXPIRED`*).
- **Yêu cầu Thiết kế Tour Đoàn, Teambuilding & Gala Dinner (B2B/MICE):**
  - Khách hàng cá nhân/doanh nghiệp gửi form báo giá đoàn ngay trên Trang chủ (`POST /api/custom-tours`), lưu trực tiếp vào bảng `dbo.custom_tour_requests` kèm mã hồ sơ `REQ-...` và thông báo xác nhận.
- **Lịch sử chuyến đi & Cô lập dữ liệu (My Trips + Bảo vệ IDOR):**
  - Quản lý chuyến đi cá nhân hóa theo từng `userId` (cô lập tuyệt đối giữa các tài khoản), xem **Vé điện tử E-Ticket QR** và hủy tour/hoàn tiền tự động (100%, 70%, 50%, 0%).
- **Đánh giá Chuyến đi Minh bạch (Verified Completed Reviews):** Chỉ cho phép đánh giá đối với đơn hàng đã hoàn thành (`COMPLETED`), chống spam (1 lần/đơn), hỗ trợ đính kèm ảnh thực tế.
- **Không gian Cộng đồng (Travel Blog UGC) & Trung tâm Thông báo Đa kênh:** Đăng bài, thả tim, bình luận, đặt tour tương tự 1-chạm và nhận thông báo `In-App`, `Email`, `SMS Brandname`, `Zalo ZNS`.
- **Đa ngôn ngữ (`VI` / `EN`) & Đa tiền tệ (`VND`, `USD`, `EUR`, `JPY`):** Quy đổi giá tour tức thì theo tỷ giá ngoại hối.
- **Trợ lý Du Lịch AI (Nâng cấp 40 Tour):** Tư vấn lịch trình cá nhân hóa theo quỹ thời gian, ngân sách, địa danh/chủ đề kèm thẻ bấm mở chi tiết tour ngay trong khung chat, và tra cứu nhanh trạng thái thanh toán VietQR theo mã đơn `TWM-...`.

---

### 2. Phân hệ Quản trị & Vận hành Doanh nghiệp (Admin & Staff Portal - Web & Mobile)
- **Phân quyền RBAC 3 cấp độ nghiêm ngặt (`SUPER_ADMIN`, `STAFF`, `USER`):**
  - `SUPER_ADMIN`: Toàn quyền Bento KPI doanh thu, biểu đồ tăng trưởng 6 tháng, CRUD 40 tour, phân quyền người dùng, xóa bộ nhớ đệm (`Flush Cache`), xem **Nhật ký Kiểm toán Bảo mật (`dbo.audit_logs`)** và xuất báo cáo tài chính.
  - `STAFF` (Nhân viên vận hành): Xem/xử lý đơn đặt tour, kiểm soát suất đặt, đối soát VietQR lệch tiền, **Soát vé Check-in QR**, xử lý **Tour Đoàn B2B**, xuất **Manifest Đoàn (CSV)** và phản hồi đánh giá; bị chặn (`HTTP 403`) khi xem doanh thu tổng, sửa/xóa tour, xóa Cache hoặc đổi vai trò.
- **Hệ thống Đối soát Giao dịch VietQR (`dbo.payment_transactions`):**
  - Theo dõi lịch sử Webhook theo trạng thái (`SUCCESS`, `AMOUNT_MISMATCH`, `EXPIRED`, `FAILED`) và thực hiện **Xác nhận Thu bổ sung / Cân đối Công nợ** cho đơn lệch số tiền để mở khóa vé QR.
- **Phân hệ Soát vé & Check-in QR Gatekeeper (`IN_TOUR`):**
  - Quét/nhập mã vé QR tại điểm khởi hành, thực hiện 4 bước kiểm tra SQL Server (tồn tại đơn, đã thanh toán `PAID`, chưa hủy/quá hạn, chống check-in trùng), hiển thị danh sách hành khách và chuyển trạng thái sang `IN_TOUR`.
- **Cơ chế Tự động Thu hồi Giữ chỗ Quá hạn (`Auto-Expiry Worker`):**
  - Worker chạy định kỳ mỗi 60 giây (kèm nút kích hoạt thủ công trên Admin) để quét đơn `PENDING_PAYMENT` quá hạn 15 phút, chuyển sang `EXPIRED` và hoàn trả chỗ trống vào `dbo.tour_schedules`.
- **Quản lý Yêu cầu Tour Đoàn B2B/MICE (`dbo.custom_tour_requests`):**
  - Tiếp nhận yêu cầu từ Trang chủ, ghi chú phương án báo giá và cập nhật trạng thái (`NEW` → `CONTACTED` → `QUOTED` → `CONFIRMED` / `CANCELLED`).
- **Nhật ký Kiểm toán Bảo mật (`dbo.audit_logs`):**
  - Ghi vết tự động mọi thao tác đổi quyền RBAC, đối soát, soát vé QR, cập nhật tour/đơn và các lần chặn truy cập trái quyền (`HTTP 403` / `IDOR_BLOCKED`).
- **Xuất Chứng từ & Báo cáo Đa định dạng:**
  - **Manifest Đoàn Hành Khách (CSV UTF-8 BOM):** Xuất danh sách từng hành khách kèm CCCD, ngày sinh, ghi chú ăn chay/dị ứng và mã vé QR.
  - **Báo cáo Tài chính & Đối soát VietQR (CSV):** Tổng hợp giao dịch ngân hàng (`SUPER_ADMIN`).
  - **In Hóa đơn / Xác nhận Thanh toán Điện tử (PDF Print View):** Xuất chứng từ thanh toán trực tiếp từ chi tiết đơn hàng.
- **Giám sát Bộ nhớ đệm Hiệu năng cao (`Smart FastCache`):** Theo dõi tỷ lệ `HIT/MISS`, độ trễ (`< 10ms` khi hit cache) và xóa cache (`Flush Cache`).

---

### 3. Phân hệ Ứng dụng Di động Đa nền tảng (Mobile App - `mobile/` với Expo Go)
- **Kiến trúc Native 5 Tab dưới đáy màn hình (`Bottom Tab Bar`):**
  1. **Khám phá ([ExploreScreen.js](mobile/src/screens/ExploreScreen.js)):** Tìm kiếm từ khóa, lọc danh mục ngang trên bộ 40 tour, kéo để đồng bộ SQL Server (`Pull-to-Refresh`), quy đổi đa tiền tệ, xem lịch trình & đánh giá xác thực và đặt tour.
  2. **Chuyến đi & Vé QR ([MyTripsScreen.js](mobile/src/screens/MyTripsScreen.js)):** Quản lý đơn đặt chỗ (`PENDING_PAYMENT`, `CONFIRMED`, `IN_TOUR`, `COMPLETED`, `EXPIRED`), đối soát thanh toán VietQR, hiển thị thẻ **E-Boarding Pass QR Code** và gửi đánh giá 1–5 sao kèm ảnh cho đơn `COMPLETED`.
  3. **Cộng đồng UGC ([CommunityScreen.js](mobile/src/screens/CommunityScreen.js)):** Đọc nhật ký hành trình, lọc theo địa danh, thả tim, bình luận, đăng bài mới và đặt tour tương tự.
  4. **Thông báo 24h ([NotificationsScreen.js](mobile/src/screens/NotificationsScreen.js)):** Nhận thông báo đa kênh (`ZALO ZNS`, `SMS`, `EMAIL`, `IN-APP`) và kích hoạt **Test Nhắc Lịch 24h**.
  5. **Tài khoản & Vận hành Mobile ([ProfileAdminScreen.js](mobile/src/screens/ProfileAdminScreen.js)):** Đăng nhập/đăng ký JWT, chuyển đổi nhanh quyền RBAC Demo, cấu hình Server IP Expo Go, **Soát vé QR Gatekeeper**, **Đối soát đơn lệch tiền VietQR**, xem **Yêu cầu Tour Đoàn B2B**, Bento KPI (`SUPER_ADMIN`), Xóa Cache và kiểm duyệt/phản hồi đánh giá.
- **Tự động nhận diện IP LAN & Smart Offline Fallback ([api.js](mobile/src/config/api.js)):** Tự đọc IPv4 LAN từ `expo-constants` để kết nối cổng `5000`, tự động đính kèm JWT Token (`twm_token`) và chuyển sang dữ liệu dự phòng khi mất mạng.

---

## 🛠️ Kiến Trúc Công Nghệ & Cấu Trúc Dự Án

| Thành phần | Công nghệ / Đường dẫn |
| :--- | :--- |
| **Web Client (`client/`)** | React 19, Vite 8, Vanilla CSS (Luxury Travel Design System, Glassmorphism, Bento Grid), Lucide Icons |
| **Mobile App (`mobile/`)** | React Native 0.88, Expo SDK 58, `@react-native-async-storage/async-storage`, `expo-constants`, `@expo/vector-icons` (chạy trên **Expo Go**) |
| **Backend Server (`server/`)** | Node.js (ES Modules), Express.js (`0.0.0.0:5000`), JWT Authentication, Bcryptjs, CORS, Audit Logger, Auto-Expiry Worker |
| **Cơ sở dữ liệu (`server/sql/`)** | **Microsoft SQL Server** (`mssql` pool), **25 bảng quan hệ**, migrations `001` → `005` & Non-Clustered Indexes |
| **Bộ nhớ đệm & Đa ngôn ngữ** | Smart In-Memory FastCache (`< 10ms` hit latency), Context i18n (`VI`/`EN`) & Multi-Currency (`VND`/`USD`/`EUR`/`JPY`) |
| **Tài liệu & Báo cáo** | [baocao.md](baocao.md), [baocao2.md](baocao2.md), [baocao3.md](baocao3.md), [baocao4.md](baocao4.md), [baocao5.md](baocao5.md), [baocao7.md](baocao7.md), [docs/SPECIFICATION.md](docs/SPECIFICATION.md) |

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

### 5. Kiểm thử Tự động (Automated E2E & Stress Tests):
*(Đảm bảo Backend Server đang chạy ở cổng `5000`)*
```bash
# Kiểm thử toàn diện 12 Test Cases Tuần 7 + Stress Test (50 concurrent /api/tours & 20 webhook Idempotency)
npm run test:week7

# Kiểm thử luồng Thanh toán VietQR (2.1) & Phân quyền RBAC/IDOR (2.2)
npm --prefix server run test:rbac

# Kiểm thử tính năng nâng cao (Reviews, Cộng đồng UGC, Thông báo, Tỷ giá, Cache)
node server/test_e2e_features.js
```

---

## 👤 Tài Khoản Đăng Nhập Mẫu (RBAC 3 Cấp)

| Vai trò | Email | Mật khẩu | Quyền hạn |
| :--- | :--- | :--- | :--- |
| **Quản trị viên (Super Admin)** | `admin@travelwithme.vn` | `Admin@123456` | Toàn quyền Kênh Quản Trị, cấu hình vai trò RBAC, Audit Logs, quản lý 40 tour, đối soát VietQR, xóa Cache, xuất báo cáo tài chính |
| **Nhân viên vận hành (Staff)** | `staff@travelwithme.vn` | `Staff@123456` | Xử lý đơn đặt tour, đối soát VietQR lệch tiền, soát vé Check-in QR (`IN_TOUR`), quản lý Tour Đoàn B2B, xuất Manifest CSV |
| **Khách hàng (User)** | `hung@example.com` | `123456` | Đặt tour, thanh toán VietQR, xem vé điện tử QR, gửi yêu cầu Tour Đoàn, đánh giá đơn `COMPLETED`, đăng bài Cộng đồng |

*(Trên cả Web và Mobile App đều tích hợp sẵn bộ chuyển đổi nhanh quyền Demo RBAC 1-chạm giúp kiểm thử thuận tiện).*

---

## 📄 Bản Quyền
Dự án được phát triển và phát hành theo giấy phép MIT License - Xem chi tiết tại [LICENSE](LICENSE).
