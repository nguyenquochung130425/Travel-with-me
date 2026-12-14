# KẾ HOẠCH TRIỂN KHAI CHI TIẾT TUẦN 9
# CHUẨN HÓA KIẾN TRÚC MODULE, HOÀN THIỆN NGHIỆP VỤ DOANH NGHIỆP & SẴN SÀNG TRIỂN KHAI PRODUCTION — TRAVEL WITH ME
**Phiên bản mục tiêu:** v1.9.0 (Modular Architecture, Full Payment Sandboxes, Account Lifecycle, Media Upload, Maps, Cron Automation & CI/CD)  
**Trạng thái:** Kế hoạch Triển khai (Giai đoạn tiếp theo sau Commit `b48e248` Tuần 8)  
**Cơ sở kiểm toán mã nguồn hiện tại:** Toàn bộ 87 file trong workspace sau khi hoàn thành Tuần 8 (`client/`, `server/`, `mobile/`, `server/sql/`, `docs/`, `baocao*.md`)  
**Kho lưu trữ GitHub:** [Travel-with-me](https://github.com/nguyenquochung130425/Travel-with-me.git)

---

## MỤC LỤC
1. [BỐI CẢNH & ĐÁNH GIÁ HIỆN TRẠNG SAU TUẦN 8](#1-bối-cảnh--đánh-giá-hiện-trạng-sau-tuần-8)
2. [KIẾN TRÚC MỤC TIÊU TUẦN 9 (MERMAID DIAGRAMS)](#2-kiến-trúc-mục-tiêu-tuần-9-mermaid-diagrams)
3. [CHI TIẾT 7 HẠNG MỤC TRIỂN KHAI TRỌNG TÂM TUẦN 9 (MỤC 9.1 – 9.7)](#3-chi-tiết-7-hạng-mục-triển-khai-trọng-tâm-tuần-9-mục-91--97)
   - [9.1. Tái Cấu Trúc Modularization Thực Sự Cho Backend (`index.js`), Admin Portal (`AdminDashboard.jsx`) & CSS (`App.css`)](#91-tái-cấu-trúc-modularization-thực-sự-cho-backend-indexjs-admin-portal-admindashboardjsx--css-appcss)
   - [9.2. Khôi Phục & Hoàn Thiện Luồng Thiết Kế Tour Đoàn (B2B/MICE) & Phân Khu Điểm Đến Trên Trang Chủ](#92-khôi-phục--hoàn-thiện-luồng-thiết-kế-tour-đoàn-b2bmice--phân-khu-điểm-đến-trên-trang-chủ)
   - [9.3. Hoàn Thiện Vòng Đời Tài Khoản: Hồ Sơ Cá Nhân, Khóa Tài Khoản Admin, Refresh Token & Google OAuth2](#93-hoàn-thiện-vòng-đời-tài-khoản-hồ-sơ-cá-nhân-khóa-tài-khoản-admin-refresh-token--google-oauth2)
   - [9.4. Cổng Thanh Toán Sandbox Đa Kênh (`VNPay` / `MoMo` Checksum IPN), Email Xác Nhận Vé Tự Động & Xuất Vé PDF](#94-cổng-thanh-toán-sandbox-đa-kênh-vnpay--momo-checksum-ipn-email-xác-nhận-vé-tự-động--xuất-vé-pdf)
   - [9.5. Dịch Vụ Upload Ảnh Thực Tế (`POST /api/upload`) & Bản Đồ Lộ Trình Tương Tác (`Leaflet` / `OpenStreetMap`)](#95-dịch-vụ-upload-ảnh-thực-tế-post-apiupload--bản-đồ-lộ-trình-tương-tác-leaflet--openstreetmap)
   - [9.6. Tự Động Hóa Cron Jobs Đầy Đủ (Nhắc Lịch 24h & Hoàn Thành Tour) & Trợ Lý AI Backend](#96-tự-động-hóa-cron-jobs-đầy-đủ-nhắc-lịch-24h--hoàn-thành-tour--trợ-lý-ai-backend)
   - [9.7. Offline Boarding Pass Trên Mobile Expo Go, Đóng Gói Docker, CI/CD GitHub Actions & Bộ Kiểm Thử Tuần 9](#97-offline-boarding-pass-trên-mobile-expo-go-đóng-gói-docker-cicd-github-actions--bộ-kiểm-thử-tuần-9)
4. [DANH MỤC API & FILE CẦN TẠO MỚI / CẬP NHẬT](#4-danh-mục-api--file-cần-tạo-mới--cập-nhật)
5. [BẢNG KẾ HOẠCH KIỂM THỬ NGHIỆM THU TUẦN 9 (12 TEST CASES)](#5-bảng-kế-hoạch-kiểm-thử-nghiệm-thu-tuần-9-12-test-cases)
6. [MA TRẬN QUẢN LÝ RỦI RO & PHƯƠNG ÁN DỰ PHÒNG](#6-ma-trận-quản-lý-rủi-ro--phương-án-dự-phòng)
7. [LỊCH TRÌNH TRIỂN KHAI ĐỀ XUẤT TRONG TUẦN 9](#7-lịch-trình-triển-khai-đề-xuất-trong-tuần-9)

---

## 1. BỐI CẢNH & ĐÁNH GIÁ HIỆN TRẠNG SAU TUẦN 8

Trong Tuần 8 (commit `b48e248`), dự án **Travel With Me** đã hoàn thành xuất sắc nhóm nhiệm vụ ổn định hóa nền tảng cốt lõi:
- Phân quyền hiển thị **Left Sidebar chỉ khi Admin (`SUPER_ADMIN`/`ADMIN`) đăng nhập** (`Sidebar.jsx`, `Navbar.jsx`, `App.jsx`), bổ sung nút *"Chuyến Đi Của Tôi"* lên Navbar.
- Đóng toàn bộ lỗ hổng `optionalAuth` và xóa endpoint công khai `/api/auth/users`; áp dụng `express-rate-limit`, CORS allowlist, security headers, CRUD SQL cho Coupons/Schedules, SQL Transaction đặt vé, FastCache LRU (`maxKeysLimit: 500`), đồng bộ Web/Mobile và đưa **`oxlint` về 0 errors / 0 warnings** (`vite build` đạt `2.00s` với code splitting `React.lazy`).
- Ban hành bộ kiểm thử tự động [server/test_week8_optimization.js](file:///D:/Projects/Travel-with-me/server/test_week8_optimization.js).

Tuy nhiên, quá trình **kiểm toán toàn bộ mã nguồn sau commit `b48e248`** cho thấy vẫn còn **7 khoảng trống kiến trúc, nghiệp vụ và vận hành thực tế** so với đặc tả [SPECIFICATION.md](file:///D:/Projects/Travel-with-me/docs/SPECIFICATION.md) và tiêu chuẩn Production:

| Nhóm tồn đọng | Hiện trạng quan sát trực tiếp trong mã nguồn sau `b48e248` | Tác động |
| :--- | :--- | :--- |
| **1. Tệp đơn khối quá lớn chưa tách module** | • [server/src/index.js](file:///D:/Projects/Travel-with-me/server/src/index.js) đã tăng lên **`4.518 dòng` (`185.068 bytes`)**.<br>• [AdminDashboard.jsx](file:///D:/Projects/Travel-with-me/client/src/components/AdminDashboard.jsx) tăng lên **`2.612 dòng` (`118.563 bytes`)**.<br>• [client/src/App.css](file:///D:/Projects/Travel-with-me/client/src/App.css) vẫn dài **`8.713 dòng` (`174.781 bytes`)** (`index-*.css` `132,50 kB`).<br>• [client/src/data/mockData.js](file:///D:/Projects/Travel-with-me/client/src/data/mockData.js) và [server/src/mockData.js](file:///D:/Projects/Travel-with-me/server/src/mockData.js) vẫn trùng lặp `1.000 dòng` (`43.797 bytes`); [server/prisma/schema.prisma](file:///D:/Projects/Travel-with-me/server/prisma/schema.prisma) (`postgresql`) vẫn tồn tại. | Khó bảo trì, rủi ro xung đột khi phát triển song song |
| **2. Mất form Thiết kế Tour Đoàn (B2B) trên Client** | Trong commit `b48e248`, `HomeLandingSections.jsx` bị gỡ bỏ nên `client/src/` **không còn bất kỳ form nào gửi `POST /api/custom-tours`** (chỉ còn phần quản trị nhận đơn tại [AdminDashboard.jsx](file:///D:/Projects/Travel-with-me/client/src/components/AdminDashboard.jsx#L27)). | Gián đoạn luồng khách hàng doanh nghiệp MICE trên Web |
| **3. Vòng đời tài khoản chưa khép kín** | • `PUT /api/auth/profile` đã có tại [server/src/auth.js#L567](file:///D:/Projects/Travel-with-me/server/src/auth.js#L567) nhưng **`client/src/` chưa có giao diện Hồ sơ cá nhân** nào gọi API này.<br>• Admin chưa có API/nút **Khóa/Mở khóa tài khoản (`is_active`)** (`ADM-USER-02`).<br>• Chưa dùng bảng `dbo.refresh_tokens`, chưa kích hoạt khóa tạm sau 5 lần đăng nhập sai (`CLI-AUTH-02`), vẫn còn fallback `'123456'` trong `auth.js` (`L362-L379`), và nút Google OAuth ở [AuthModal.jsx#L226](file:///D:/Projects/Travel-with-me/client/src/components/AuthModal.jsx#L226) vẫn chỉ hiện thông báo chờ cấu hình. | Thiếu tính năng tự phục vụ & kiểm soát an toàn tài khoản |
| **4. Thanh toán VNPay/MoMo, Email vé & PDF thật** | • [BookingModal.jsx](file:///D:/Projects/Travel-with-me/client/src/components/BookingModal.jsx#L71) cho chọn `VNPAY`, `MOMO`, `STRIPE` nhưng Backend **chưa có handler Sandbox IPN (HMAC-SHA512)** nào ngoài `/api/payments/webhook/vietqr`.<br>• `nodemailer` chưa tự động gửi **Email HTML xác nhận + Vé QR** khi thanh toán thành công (`CLI-BOOK-04`).<br>• [TicketModal.jsx](file:///D:/Projects/Travel-with-me/client/src/components/TicketModal.jsx) mới gọi `window.print()`, chưa xuất tệp PDF vé chuẩn. | Nghiệp vụ đa cổng thanh toán và vé điện tử chưa khép kín |
| **5. Chưa có Upload ảnh thật & Bản đồ tương tác** | • `server/src/` chưa có `multer`/upload endpoint (`POST /api/upload`); `AdminTourForm.jsx`, `ReviewModal.jsx` (3 ảnh preset cứng) và `CommunitySection.jsx` đều phụ thuộc dán URL.<br>• [TourDetailModal.jsx#L258-L285](file:///D:/Projects/Travel-with-me/client/src/components/TourDetailModal.jsx#L258-L285) vẫn dùng khối CSS mô phỏng bản đồ tĩnh, chưa tích hợp `Leaflet` / `OpenStreetMap`. | Hạn chế trải nghiệm quản trị nội dung và xem lộ trình |
| **6. Cron Automation & AI Assistant còn cục bộ** | • Server mới chỉ có `autoExpiryTimer` 60s ([index.js#L4503](file:///D:/Projects/Travel-with-me/server/src/index.js#L4503)), **chưa có Cron tự động nhắc lịch 24h (CRON-02) và Cron tự động hoàn thành đơn `COMPLETED` (CRON-03)**.<br>• [ChatbotWidget.jsx](file:///D:/Projects/Travel-with-me/client/src/components/ChatbotWidget.jsx) vẫn lọc từ khóa hoàn toàn phía client. | Cần tự động hóa backend và nâng trí tuệ gợi ý |
| **7. Thiếu hạ tầng Deploy, CI/CD & Offline E-Ticket Mobile** | • Kho lưu trữ chưa có `Dockerfile`, `docker-compose.yml` và `.github/workflows/` CI tự động.<br>• Mobile Expo Go chưa cache **Vé QR đã thanh toán vào `AsyncStorage`** để dùng ngoại tuyến khi ra sân bay/bến tàu, và chưa có màn hình sửa Hồ sơ cá nhân & đặt Tour Đoàn B2B. | Chưa sẵn sàng triển khai môi trường Staging/Production |

---

## 2. KIẾN TRÚC MỤC TIÊU TUẦN 9 (MERMAID DIAGRAMS)

### 2.1. Kiến Trúc Phân Lớp Backend & Hạ Tầng Production Tuần 9

```mermaid
flowchart TB
    subgraph Clients ["Web React 19 & Mobile Expo Go (Offline QR Cache)"]
        Web["Web Portal (Admin Modular + B2B + Profile + Leaflet Map)"]
        Mob["Expo Go Mobile (Explore + Offline E-Ticket + Profile)"]
    end

    subgraph Edge ["Cổng API & Bảo Mật"]
        Express["app.js (CORS, Helmet Headers, Rate Limit, Multer Upload)"]
        Auth["Auth & Refresh Token Service (JWT 15m + Refresh Rotation + Lockout)"]
    end

    subgraph Modules ["server/src/routes & server/src/services"]
        Routes["routes/: auth, tours, bookings, payments, reviews, community, customTours, assistant, admin"]
        Pay["payment.service: VietQR + VNPay/MoMo HMAC Sandbox + Auto Email"]
        Cron["cron.service: Expiry Sweep (60s) + 24h Reminder + Auto Complete"]
    end

    subgraph Infra ["Dữ liệu & Triển khai Docker Compose"]
        SQL["Microsoft SQL Server (25+ bảng + dbo.refresh_tokens)"]
        Cache["FastCache / Redis"]
        Store["Local /uploads hoặc Cloudinary CDN"]
    end

    Web --> Express
    Mob --> Express
    Express --> Auth --> Routes
    Routes --> Pay --> SQL
    Routes --> Store
    Cron --> SQL
    Cron --> Pay
    Routes --> Cache
```

### 2.2. Luồng Tự Động Hóa Thanh Toán Đa Kênh, Email Vé & Hoàn Thành Tour

```mermaid
sequenceDiagram
    autonumber
    actor K as Khách hàng
    participant UI as Web / Mobile
    participant API as Payments & Mail Service
    participant DB as SQL Server
    participant CRON as Cron Scheduler

    K->>UI: Chọn VietQR / VNPay / MoMo Sandbox & thanh toán
    UI->>API: Gửi xác nhận / Callback IPN kèm chữ ký HMAC-SHA512
    API->>DB: Kiểm tra Idempotency & đối chiếu số tiền khớp
    DB-->>API: Cập nhật booking = PAID, sinh qr_ticket_code, lưu payment_transactions
    API-->>K: Tự động gửi Email HTML xác nhận kèm Mã Vé QR (Nodemailer)
    K->>UI: Tải PDF Vé Điện Tử hoặc lưu Offline trên Expo Go
    CRON->>DB: Quét hằng ngày (CRON-02): gửi nhắc lịch 24h trước departure_date
    CRON->>DB: Quét hằng ngày (CRON-03): chuyển đơn qua return_date -> COMPLETED & mời đánh giá
```

---

## 3. CHI TIẾT 7 HẠNG MỤC TRIỂN KHAI TRỌNG TÂM TUẦN 9 (MỤC 9.1 – 9.7)

### 9.1. Tái Cấu Trúc Modularization Thực Sự Cho Backend (`index.js`), Admin Portal (`AdminDashboard.jsx`) & CSS (`App.css`)
- **Mục tiêu:** Giải quyết dứt điểm tình trạng 3 tệp lõi khổng lồ chưa kịp tách trong Tuần 8 để kiến trúc mã nguồn sạch sẽ, dễ kiểm thử đơn vị và mở rộng nhanh.
- **Kế hoạch thực thi chi tiết:**
  1. **Tách [server/src/index.js](file:///D:/Projects/Travel-with-me/server/src/index.js) (`4.518` dòng / `185 KB`) thành cấu trúc chuẩn:**
     - `server/src/app.js` (cấu hình Express, middleware, mount router) và `server/src/server.js` (khởi động HTTP & Cron).
     - `server/src/routes/`: `tours.routes.js`, `bookings.routes.js`, `payments.routes.js`, `reviews.routes.js`, `community.routes.js`, `notifications.routes.js`, `customTours.routes.js`, `upload.routes.js`, `assistant.routes.js`, `admin.routes.js`.
     - `server/src/services/`: `tour.service.js`, `booking.service.js`, `payment.service.js`, `mail.service.js`, `cron.service.js`.
     - `server/src/utils/mappers.js` & `server/src/utils/slug.js`.
  2. **Tách [client/src/components/AdminDashboard.jsx](file:///D:/Projects/Travel-with-me/client/src/components/AdminDashboard.jsx) (`2.612` dòng / `118,5 KB`):**
     - Tổ chức lại thành `client/src/components/admin/` với shell `AdminDashboard.jsx` (~280 dòng), hook `useAdminDashboardData.js` và 9 component tab độc lập (`BookingsTab.jsx`, `ToursTab.jsx`, `InventoryTab.jsx`, `CouponsTab.jsx`, `ReviewsTab.jsx`, `PaymentsTab.jsx`, `CheckinTab.jsx`, `CustomToursTab.jsx`, `UsersAuditTab.jsx`).
  3. **Chia nhỏ [client/src/App.css](file:///D:/Projects/Travel-with-me/client/src/App.css) (`8.713` dòng / `174,8 KB`) & Dọn tệp thừa:**
     - Phân tách CSS theo miền (`styles/layout.css`, `styles/home.css`, `styles/modals.css`, `styles/community.css`, `styles/admin.css`) để tối ưu tải theo route.
     - Rút gọn `client/src/data/mockData.js` chỉ còn fallback danh mục nhẹ khi mất kết nối server (loại bỏ trùng lặp `1.000` dòng với `server/src/mockData.js`), và lưu trữ/xóa tệp [server/prisma/schema.prisma](file:///D:/Projects/Travel-with-me/server/prisma/schema.prisma) khai báo nhầm `postgresql`.

---

### 9.2. Khôi Phục & Hoàn Thiện Luồng Thiết Kế Tour Đoàn (B2B/MICE) & Phân Khu Điểm Đến Trên Trang Chủ
- **Mục tiêu:** Đưa trở lại phần nội dung giúp tỷ lệ chuyển đổi cao và khép kín quy trình B2B vốn đang bị đứt gãy phía Client từ sau `b48e248`.
- **Kế hoạch thực thi chi tiết:**
  1. **Xây dựng mới `client/src/components/B2BCustomTourSection.jsx` & `DestinationSpotlight.jsx`:**
     - Khôi phục lưới khám phá **Điểm đến nổi bật theo vùng miền** & bộ lọc **Quỹ thời gian (`2N1Đ`, `3N2Đ–4N3Đ`, `5+ ngày`)** tích hợp mượt với `FilterBar` trên trang chủ [App.jsx](file:///D:/Projects/Travel-with-me/client/src/App.jsx).
     - Xây dựng **Form Thiết kế Tour Đoàn / Teambuilding / Gala Dinner** gửi thật tới `POST /api/custom-tours` (đính kèm Bearer JWT nếu đã đăng nhập, validation đầy đủ số khách, ngân sách dự kiến, thời gian, dịch vụ MICE), hiển thị mã yêu cầu `REQ-...` và kích hoạt làm mới `NotificationHub`.
  2. **Theo dõi yêu cầu Tour Đoàn cho Khách hàng:**
     - Bổ sung endpoint `GET /api/custom-tours/my-requests` (`requireAuth`) và một tab **"Tour Đoàn B2B"** bên trong `MyTripsModal.jsx` để khách doanh nghiệp tự theo dõi trạng thái xử lý (`NEW` → `CONTACTED` → `QUOTED` → `CONFIRMED`) và ghi chú báo giá từ nhân viên điều hành.

---

### 9.3. Hoàn Thiện Vòng Đời Tài Khoản: Hồ Sơ Cá Nhân, Khóa Tài Khoản Admin, Refresh Token & Google OAuth2
- **Mục tiêu:** Hoàn thiện trọn vẹn phân hệ Quản lý Tài khoản & Bảo mật phiên theo đặc tả SRS (`CLI-AUTH-02`, `CLI-PROF-01`, `ADM-USER-02`).
- **Kế hoạch thực thi chi tiết:**
  1. **Xây dựng UI Hồ sơ Cá nhân & Đổi mật khẩu (`ProfileModal.jsx`):**
     - Kết nối trực tiếp `PUT /api/auth/profile` ([auth.js#L567](file:///D:/Projects/Travel-with-me/server/src/auth.js#L567)) trên Web (mở từ tên/avatar user trên `Navbar.jsx` và `Sidebar.jsx`) và trên Mobile (`ProfileAdminScreen.js`), cho phép cập nhật họ tên, số điện thoại, ảnh đại diện (qua `/api/upload`) và đổi mật khẩu khi đã đăng nhập (`POST /api/auth/change-password`).
  2. **Quản lý Khóa / Mở khóa Tài khoản Admin (`PATCH /api/admin/users/:id/status`):**
     - Cho phép `SUPER_ADMIN` khóa/mở khóa `is_active` ngay trong tab **Tài khoản & RBAC** trên `AdminDashboard` (kèm bảo vệ không cho tự khóa chính mình và ghi vết `dbo.audit_logs`), tự động thu hồi mọi Refresh Token đang hoạt động của tài khoản bị khóa.
  3. **Nâng cấp Bảo mật Phiên & Chống Brute-Force:**
     - Sử dụng bảng `dbo.refresh_tokens` cấp **Access Token (15–60 phút)** + **Refresh Token rotation (7 ngày)** tại `/api/auth/refresh` và thu hồi thực sự khi `/api/auth/logout`.
     - Bổ sung đếm số lần đăng nhập sai theo Email/IP (tạm khóa 15 phút nếu sai liên tiếp 5 lần), gỡ bỏ mật khẩu fallback plain-text yếu `'123456'` khỏi code login bằng việc seed bcrypt hash chuẩn trong `setup_all.js`.
     - Bổ sung endpoint `POST /api/auth/google` kiểm chứng Google ID Token (`google_id`, cấu hình an toàn bằng `GOOGLE_CLIENT_ID` trong `.env`) kết nối với nút *"Đăng nhập với Google"* tại [AuthModal.jsx](file:///D:/Projects/Travel-with-me/client/src/components/AuthModal.jsx).

---

### 9.4. Cổng Thanh Toán Sandbox Đa Kênh (`VNPay` / `MoMo` Checksum IPN), Email Xác Nhận Vé Tự Động & Xuất Vé PDF
- **Mục tiêu:** Đưa 100% các phương thức thanh toán đang hiển thị trong `BookingModal.jsx` vào vận hành thực tế ở mức Sandbox có đối soát, kèm phát hành Email & PDF vé điện tử tự động.
- **Kế hoạch thực thi chi tiết:**
  1. **Sandbox Gateway & Kiểm chứng Chữ ký Số (`HMAC-SHA512`) cho VNPay & MoMo:**
     - Xây dựng `POST /api/payments/vnpay/create` & `POST /api/payments/vnpay/ipn` (cùng `POST /api/payments/momo/ipn`) dùng thuật toán `crypto.createHmac('sha512', ...)` xác minh chữ ký gói tin IPN, kiểm tra số tiền và ghi nhận vào `dbo.payment_transactions` với idempotency tương tự VietQR.
     - Trang bị giao diện **Mô phỏng Cổng Thanh toán Sandbox** ngay trong `TicketModal.jsx` tương ứng theo `booking.paymentMethod` (`VIETQR`, `VNPAY`, `MOMO`, `STRIPE`, `CASH`) thay vì mọi phương thức đều chỉ hiện giao diện VietQR như hiện tại.
  2. **Tự động gửi Email HTML Xác nhận & Vé QR (`CLI-BOOK-04`):**
     - Mở rộng [server/src/auth.js](file:///D:/Projects/Travel-with-me/server/src/auth.js#L56) thành `services/mail.service.js` dùng chung `Nodemailer`: ngay khi đơn chuyển sang `PAID`/`CONFIRMED` (qua Webhook VietQR, IPN VNPay/MoMo hoặc đối soát thu bổ sung `reconcile`), tự động gửi Email HTML chứa mã đặt chỗ, lịch trình khởi hành, danh sách hành khách và link ảnh mã QR check-in.
  3. **Xuất Hóa đơn / Vé Điện Tử PDF Độc lập (`CLI-PROF-03`):**
     - Nâng cấp `TicketModal.jsx` cho phép tải về tệp **E-Ticket PDF** bố cục chuẩn Boarding Pass (gồm QR code vector/canvas độ phân giải cao, mã xác thực, bảng hành khách và thông tin VAT), không phụ thuộc vào hộp thoại `window.print()`.

---

### 9.5. Dịch Vụ Upload Ảnh Thực Tế (`POST /api/upload`) & Bản Đồ Lộ Trình Tương Tác (`Leaflet` / `OpenStreetMap`)
- **Mục tiêu:** Thay thế toàn bộ thao tác nhập URL thủ công / ảnh mẫu tĩnh và sơ đồ bản đồ giả lập bằng tải tệp thật và bản đồ địa lý tương tác.
- **Kế hoạch thực thi chi tiết:**
  1. **Backend Upload Service (`multer` + Static / Cloudinary Adapter):**
     - Tạo `POST /api/upload` (`requireAuth`) cho phép tải ảnh (`image/jpeg`, `image/png`, `image/webp`, tối đa `5 MB/tệp`, tối đa 5 tệp/lần), tự động lưu vào `server/uploads/` phục vụ qua `/uploads/*` (hoặc đẩy thẳng lên Cloudinary nếu cấu hình `CLOUDINARY_URL`).
     - Tích hợp nút **Chọn/Kéo thả ảnh từ thiết bị** vào `AdminTourForm.jsx` (ảnh đại diện & album tour), `ReviewModal.jsx` (thay cho 3 ảnh preset cứng) và `CommunitySection.jsx` (ảnh bìa nhật ký hành trình).
  2. **Bản đồ Lộ trình Tương tác (`Leaflet` + `OpenStreetMap`):**
     - Cài đặt `leaflet` (không yêu cầu API key trả phí) và xây dựng `TourRouteMap.jsx` hiển thị trong tab **"Bản đồ lộ trình"** của [TourDetailModal.jsx](file:///D:/Projects/Travel-with-me/client/src/components/TourDetailModal.jsx#L258) và màn hình chi tiết tour trên Mobile: đánh dấu các chặng dừng (`Day 1 → Day N`) theo tọa độ điểm đến Việt Nam (`latitude`, `longitude`), vẽ tuyến đường nối và tự động `fitBounds`.

---

### 9.6. Tự Động Hóa Cron Jobs Đầy Đủ (Nhắc Lịch 24h & Hoàn Thành Tour) & Trợ Lý AI Backend
- **Mục tiêu:** Tự động hóa hoàn toàn quy trình hậu đặt tour theo SRS mục 4.3 và nâng cấp Chatbot thành dịch vụ gợi ý thông minh phía Backend.
- **Kế hoạch thực thi chi tiết:**
  1. **Mở rộng `cron.service.js` từ 1 lên 3 tiến trình nền tự động:**
     - **CRON-01 (Mỗi 60 giây):** Quét hủy giữ chỗ đơn quá hạn 15 phút (`PENDING_PAYMENT` → `EXPIRED`), giải phóng `booked_slots` (đã có).
     - **CRON-02 (Tự động Nhắc lịch trước 24h):** Quét các đơn `PAID`/`CONFIRMED` có `departure_date` trong vòng 24 giờ tới (chưa từng gửi nhắc lịch) → ghi `dbo.notifications` (`TRIP_REMINDER_24H`) + gửi Email nhắc giờ tập trung & thông tin hướng dẫn viên.
     - **CRON-03 (Tự động Hoàn thành Tour & Mời Đánh giá):** Quét các đơn `PAID`/`CONFIRMED`/`IN_TOUR` có `return_date < CAST(GETDATE() AS DATE)` → cập nhật `COMPLETED`, ghi nhận Elo thưởng và tạo thông báo + Email mời viết đánh giá xác thực (`REVIEW_INVITATION`).
     - Cung cấp nút/API `POST /api/admin/cron/run-daily` cho Admin kích hoạt kiểm thử trực tiếp trên Dashboard.
  2. **Nâng cấp Trợ lý Du lịch AI (`POST /api/assistant/recommend`):**
     - Chuyển logic lọc & chấm điểm tour từ client [ChatbotWidget.jsx](file:///D:/Projects/Travel-with-me/client/src/components/ChatbotWidget.jsx) lên Backend `assistant.routes.js` kết hợp truy vấn SQL trực tiếp chỗ trống, khoảng giá, số ngày, điểm đến và tra cứu tình trạng đơn cá nhân (`requireOptional/auth`); hỗ trợ tùy chọn kết nối mô hình LLM (`GEMINI_API_KEY`) để trả lời hội thoại tự nhiên hơn khi có cấu hình.

---

### 9.7. Offline Boarding Pass Trên Mobile Expo Go, Đóng Gói Docker, CI/CD GitHub Actions & Bộ Kiểm Thử Tuần 9
- **Mục tiêu:** Đưa hệ sinh thái Web – Server – SQL Server – Mobile lên mức sẵn sàng đóng gói, kiểm thử liên tục (CI) và sử dụng mượt mà ngay cả khi di chuyển thực tế.
- **Kế hoạch thực thi chi tiết:**
  1. **Nâng cấp Mobile Expo Go (`mobile/`):**
     - **Offline E-Ticket Cache (`MyTripsScreen.js`):** Tự động lưu các đơn đã thanh toán (`paymentStatus === 'PAID'`) và `qrCodeToken` vào `AsyncStorage` (`@twm_offline_tickets_<userId>`) giúp du khách mở màn hình Vé QR check-in ngay cả khi thiết bị mất mạng tại sân bay/cảng tàu.
     - **Hồ sơ Cá nhân & Tour Đoàn B2B trên Mobile (`ProfileAdminScreen.js` & `ExploreScreen.js`):** Cho phép người dùng cập nhật họ tên/SĐT qua `PUT /api/auth/profile` và gửi form Thiết kế Tour Đoàn (`POST /api/custom-tours`) trực tiếp từ điện thoại.
  2. **Hạ tầng Docker & CI/CD Pipeline:**
     - Tạo `Dockerfile` (Multi-stage build `client/dist` phục vụ cùng Express API hoặc Reverse Proxy Nginx) và `docker-compose.yml` khởi chạy đồng bộ 3 container (`app`, `sqlserver`, `redis`).
     - Bổ sung endpoint `GET /api/health` chuẩn readiness/liveness (kiểm tra trạng thái Server, SQL Server Pool, FastCache/Redis và các Cron Workers).
     - Tạo `.github/workflows/ci.yml` tự động chạy trên mỗi lần push: cài phụ thuộc → `npm --prefix client run lint` → `npm --prefix client run build` → kiểm tra cú pháp Server & `npx expo export --platform android`.
  3. **Bộ Kiểm thử Nghiệm thu Tuần 9 & Tài liệu:**
     - Tạo `server/test_week9_production.js` (kèm script `npm run test:week9` ở root & server) kiểm chứng 12 kịch bản mới của Tuần 9, chạy lại toàn bộ `test:week7`, `test:week8`, `test:rbac` và cập nhật [README.md](file:///D:/Projects/Travel-with-me/README.md).

---

## 4. DANH MỤC API & FILE CẦN TẠO MỚI / CẬP NHẬT

### 4.1. Các API Bổ Sung / Nâng Cấp Trong Tuần 9
| Phương thức & Endpoint | Chức năng Tuần 9 | Phân quyền |
| :--- | :--- | :--- |
| `POST /api/auth/refresh` | Đổi Access Token mới bằng Refresh Token lưu tại `dbo.refresh_tokens` | Public (Refresh Token) |
| `POST /api/auth/google` | Xác thực Google ID Token & tự động tạo/liên kết tài khoản | Public |
| `POST /api/auth/change-password` | Đổi mật khẩu khi đang đăng nhập (kiểm tra mật khẩu cũ) | `requireAuth` |
| `PATCH /api/admin/users/:id/status` | Khóa / Mở khóa tài khoản (`is_active`), thu hồi refresh tokens | `requireAdmin` |
| `GET /api/custom-tours/my-requests` | Xem danh sách yêu cầu Tour Đoàn B2B của tài khoản hiện tại | `requireAuth` |
| `POST /api/payments/vnpay/create`, `.../vnpay/ipn`, `.../momo/ipn` | Tạo URL & xử lý Callback/IPN chữ ký `HMAC-SHA512` đa cổng + tự gửi Email vé | `requireAuth` / HMAC Check |
| `POST /api/upload` | Tải ảnh thực tế lên `/uploads` (hoặc Cloudinary) với `multer` (`< 5MB`) | `requireAuth` |
| `POST /api/assistant/recommend` | Gợi ý tour thông minh & tra cứu trạng thái đơn phía Backend | `optionalAuth` |
| `POST /api/admin/cron/run-daily` | Kích hoạt chạy thử CRON-02 (nhắc 24h) & CRON-03 (auto-complete) | `requireAdmin` |
| `GET /api/health` | Endpoint kiểm tra sức khỏe container (Server + SQL Pool + Cache + Cron) | Public |

### 4.2. Cấu Trúc Thư Mục & Tệp Dự Kiến Tạo Mới / Tái Cấu Trúc
- **Backend (`server/src/`):** `app.js`, `server.js`, `routes/*.routes.js` (10 file), `services/*.service.js` (5 file), `utils/mappers.js`, `sql/006_week9_tokens_and_cron_flags.sql`, `test_week9_production.js`.
- **Frontend (`client/src/`):** `components/admin/*` (9 tab + hook), `components/B2BCustomTourSection.jsx`, `components/DestinationSpotlight.jsx`, `components/ProfileModal.jsx`, `components/TourRouteMap.jsx`, `styles/*.css` (5 file); tối giản `client/src/data/mockData.js`; gỡ bỏ `server/prisma/schema.prisma`.
- **Mobile (`mobile/src/`):** Cập nhật `MyTripsScreen.js` (Offline QR Cache), `ProfileAdminScreen.js` (Edit Profile), `ExploreScreen.js` (B2B Request modal + bản đồ tóm tắt).
- **DevOps & CI:** `Dockerfile`, `docker-compose.yml`, `.dockerignore`, `.github/workflows/ci.yml`, cập nhật `README.md` & `package.json`.

---

## 5. BẢNG KẾ HOẠCH KIỂM THỬ NGHIỆM THU TUẦN 9 (12 TEST CASES)

| Mã TC | Hạng mục | Kịch bản kiểm thử | Kết quả kỳ vọng |
| :--- | :--- | :--- | :--- |
| **W9-TC01** | **9.1 Modular Refactor** | Khởi động Server sau khi tách `index.js` → `routes/` & `services/`; chạy toàn bộ `test:week7` & `test:week8`. | Server khởi động 0 lỗi, 100% test cases Tuần 7 & Tuần 8 vượt qua, không gãy route cũ. |
| **W9-TC02** | **9.2 B2B Custom Tour** | Khách điền form Thiết kế Tour Đoàn trên Trang chủ và gửi báo giá (`POST /api/custom-tours`). | Sinh mã `REQ-...`, lưu SQL `dbo.custom_tour_requests`, hiển thị trong *"Yêu cầu của tôi"* và trên tab B2B Admin. |
| **W9-TC03** | **9.3 Profile & Change Pw** | Người dùng mở `ProfileModal` trên Web & Mobile, sửa `fullName`/`phone` và đổi mật khẩu. | `PUT /api/auth/profile` & `POST /api/auth/change-password` lưu thành công SQL Server, đăng nhập lại bằng mật khẩu mới OK. |
| **W9-TC04** | **9.3 Lockout & Ban** | Nhập sai mật khẩu 5 lần liên tiếp; và Super Admin bấm khóa `is_active = 0` một tài khoản `USER`. | Sai 5 lần trả `429`/khóa tạm 15p; tài khoản bị Admin khóa bị từ chối đăng nhập (`403`) và thu hồi token ở `dbo.refresh_tokens`. |
| **W9-TC05** | **9.3 Refresh Token** | Gửi `POST /api/auth/refresh` bằng Refresh Token hợp lệ, sau đó thử dùng lại token cũ đã xoay vòng. | Token mới cấp Access Token thành công; token cũ tái sử dụng bị từ chối chống đánh cắp phiên. |
| **W9-TC06** | **9.4 VNPay/MoMo IPN** | Gửi IPN giả mạo chữ ký sai và IPN đúng chữ ký `HMAC-SHA512` cho đơn `PENDING_PAYMENT`. | Sai chữ ký bị từ chối `400/403`; đúng chữ ký chuyển đơn sang `PAID`, cấp `qrCodeToken` và ghi `dbo.payment_transactions`. |
| **W9-TC07** | **9.4 Email & PDF Vé** | Kiểm tra log `Nodemailer` sau khi thanh toán thành công và bấm *"Tải Vé PDF"* trong `TicketModal`. | Mail HTML xác nhận vé tự động phát đi; trình tải xuất tệp `.pdf` chứa QR Code và đầy đủ tên khách. |
| **W9-TC08** | **9.5 Image Upload** | Tải lên file ảnh PNG/JPG `< 5MB` qua `POST /api/upload` và thử tải file `.exe` / quá `5MB`. | File ảnh hợp lệ trả URL `/uploads/...` hiển thị ngay trên Tour/Review/Community; file sai định dạng bị chặn `400`. |
| **W9-TC09** | **9.5 Interactive Map** | Mở tab *"Bản đồ lộ trình"* trong `TourDetailModal`. | Bản đồ Leaflet + OpenStreetMap hiển thị điểm đón, trạm dừng và đích đến với marker tương tác. |
| **W9-TC10** | **9.6 Cron Daily** | Tạo 1 đơn `CONFIRMED` khởi hành ngày mai và 1 đơn có `return_date` hôm qua, gọi `CRON-02` & `CRON-03`. | Đơn khởi hành ngày mai nhận thông báo `TRIP_REMINDER_24H`; đơn quá ngày về tự chuyển `COMPLETED` và nhận lời mời đánh giá. |
| **W9-TC11** | **9.6 AI Assistant API** | Gửi câu hỏi kết hợp nhiều điều kiện tới `POST /api/assistant/recommend`. | Trả về danh sách tour xếp hạng phù hợp còn chỗ trống từ SQL Server với thời gian phản hồi `< 150ms`. |
| **W9-TC12** | **9.7 Offline Mobile & CI** | Bật chế độ Offline trên Mobile sau khi đã sync vé `PAID`; chạy `oxlint`, `vite build`, `expo export` & build Docker. | Mobile mở được Vé QR từ cache ngoại tuyến; `oxlint` 0 lỗi/0 cảnh báo; Docker & CI pipeline build xanh 100%. |

---

## 6. MA TRẬN QUẢN LÝ RỦI RO & PHƯƠNG ÁN DỰ PHÒNG

| Rủi ro tiềm ẩn | Tác động | Biện pháp giảm thiểu |
| :--- | :--- | :--- |
| **1. Tách `index.js` (`4.518` dòng) & `AdminDashboard.jsx` (`2.612` dòng) gây lỗi thiếu biến dùng chung hoặc circular import** | API trả lỗi runtime `500` hoặc Admin Dashboard trắng màn hình. | Chuyển biến in-memory dùng chung (`toursData`, `bookingsData`, `processedGatewayTransactions`) sang module state tập trung (`store/memoryStore.js`), tách từng route một và chạy ngay `test:week7` + `test:week8` sau mỗi bước. |
| **2. Chuyển sang mật khẩu bcrypt chuẩn không còn fallback `'123456'` làm hỏng bộ test tự động cũ** | Kịch bản `test_week7` / `test_week8` đăng nhập thất bại nếu DB chưa re-seed. | Cập nhật `server/sql/setup_all.js` tự động hash và cập nhật mật khẩu chuẩn cho 3 tài khoản mẫu ngay trong bước migration Tuần 9 trước khi gỡ fallback trong `auth.js`. |
| **3. Tích hợp `leaflet` và thư viện xuất PDF làm tăng kích thước JS bundle tải lần đầu** | Chunk chính vượt ngưỡng `500 kB` hoặc tải chậm trên 3G. | Tiếp tục áp dụng `React.lazy` & dynamic `import()` cho `TourRouteMap` (chỉ tải khi bấm tab Bản đồ) và thư viện tạo PDF (chỉ tải khi bấm nút tải PDF trong `TicketModal`). |
| **4. Thư mục `uploads/` cục bộ mất dữ liệu khi chạy container Docker mới** | Ảnh tour/review biến mất khi rebuild container. | Khai báo Docker named volume ánh xạ `/app/server/uploads` trong `docker-compose.yml` và hỗ trợ cấu hình Cloudinary CDN qua biến môi trường để dùng ở Production. |

---

## 7. LỊCH TRÌNH TRIỂN KHAI ĐỀ XUẤT TRONG TUẦN 9

- **Ngày 1 — Chia Tách Modularization Backend & Dọn Dẹp Dữ Liệu Thừa (Mục 9.1):** Tách `server/src/index.js` thành `routes/`, `services/`, `utils/`; dọn `mockData.js` trùng lặp & `prisma/schema.prisma`, xác minh toàn bộ `test:week7` và `test:week8` xanh.
- **Ngày 2 — Tách `AdminDashboard.jsx`, Tách `App.css` & Khôi Phục Tour Đoàn B2B (Mục 9.1 & 9.2):** Modular hóa 9 tab quản trị, tách CSS theo phân hệ, khôi phục phân khu Điểm đến + Form gửi yêu cầu B2B `POST /api/custom-tours` và màn hình theo dõi báo giá khách hàng.
- **Ngày 3 — Vòng Đời Tài Khoản, Refresh Token, Account Lock & Google OAuth (Mục 9.3):** Hoàn thiện `ProfileModal`, đổi mật khẩu, `PATCH /api/admin/users/:id/status`, bảng `dbo.refresh_tokens`, giới hạn 5 lần sai và seed bcrypt chuẩn.
- **Ngày 4 — Thanh Toán Sandbox VNPay/MoMo HMAC, Auto Email & PDF Vé (Mục 9.4):** Cài đặt adapter chữ ký số IPN đa cổng, tự động phát Email HTML xác nhận qua `Nodemailer` và xuất tệp PDF Boarding Pass độc lập.
- **Ngày 5 — Upload Ảnh Thực Tế (`multer`) & Bản Đồ Tương Tác Leaflet (Mục 9.5):** Tích hợp `POST /api/upload` cho Tour/Review/Community và tích hợp bản đồ OpenStreetMap theo tọa độ từng chặng hành trình.
- **Ngày 6 — Cron Automation (`CRON-02`, `CRON-03`), AI Backend & Offline Mobile (Mục 9.6 & 9.7):** Hoàn thiện nhắc lịch 24h & tự động `COMPLETED`, API gợi ý `/api/assistant/recommend`, Offline E-Ticket cache + Profile trên Expo Go.
- **Ngày 7 — Docker Compose, GitHub Actions CI, Kiểm Thử Tuần 9 & Bàn Giao (Mục 9.7):** Hoàn thiện `Dockerfile`, `docker-compose.yml`, `.github/workflows/ci.yml`, chạy đủ 12 ca `test_week9_production.js` cùng toàn bộ regression tests và cập nhật `README.md`.
