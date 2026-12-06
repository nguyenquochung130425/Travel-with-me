# KẾ HOẠCH TRIỂN KHAI CHI TIẾT TUẦN 8
# TỐI ƯU HÓA TOÀN DIỆN HỆ THỐNG & PHÂN QUYỀN SIDEBAR ADMIN — TRAVEL WITH ME
**Phiên bản mục tiêu:** v1.8.0 (Architecture Refactoring, Security Hardening, Bugfixes & Performance Optimization)  
**Trạng thái:** Đề xuất Kế hoạch (Chuẩn bị triển khai ngay sau Tuần 7)  
**Phạm vi kiểm toán mã nguồn:** Toàn bộ 86 file trong workspace (`client/`, `server/`, `mobile/`, `server/sql/`, `docs/`, `baocao*.md`)  
**Kho lưu trữ GitHub:** [Travel-with-me](https://github.com/nguyenquochung130425/Travel-with-me.git)

---

## MỤC LỤC
1. [BỐI CẢNH & KẾT QUẢ KIỂM TOÁN TOÀN BỘ MÃ NGUỒN](#1-bối-cảnh--kết-quả-kiểm-toán-toàn-bộ-mã-nguồn)
2. [KIẾN TRÚC MỤC TIÊU TUẦN 8 (MERMAID DIAGRAMS)](#2-kiến-trúc-mục-tiêu-tuần-8-mermaid-diagrams)
3. [CHI TIẾT 10 HẠNG MỤC TỐI ƯU HÓA TUẦN 8 (MỤC 8.1 – 8.10)](#3-chi-tiết-10-hạng-mục-tối-ưu-hóa-tuần-8-mục-81--810)
   - [8.1. Phân quyền Menu Sidebar Bên Trái Chỉ Hiện Khi Admin Đăng Nhập & Đồng bộ Điều hướng Navbar](#81-phân-quyền-menu-sidebar-bên-trái-chỉ-hiện-khi-admin-đăng-nhập--đồng-bộ-điều-hướng-navbar)
   - [8.2. Khắc Phục Toàn Bộ Lỗi Liên Thông Nghiệp Vụ Frontend ↔ Backend (Data Contract & UX Bugfixes)](#82-khắc-phục-toàn-bộ-lỗi-liên-thông-nghiệp-vụ-frontend--backend-data-contract--ux-bugfixes)
   - [8.3. Siết Chặt Bảo Mật API, Đóng Lỗ Hổng `optionalAuth` & Xóa Route Trùng Lặp / Rò Rỉ PII](#83-siết-chặt-bảo-mật-api-đóng-lỗ-hổng-optionalauth--xóa-route-trùng-lặp--rò-rỉ-pii)
   - [8.4. Tái Cấu Trúc Modularization Backend (`index.js`) & Frontend (`AdminDashboard.jsx`) + Hoàn Thiện CRUD](#84-tái-cấu-trúc-modularization-backend-indexjs--frontend-admindashboardjsx--hoàn-thiện-crud)
   - [8.5. Tối Ưu Hiệu Năng Bundle Web (`React.lazy` / Code Splitting), Xóa Dead Code & Xử Lý 73 Cảnh Báo Oxlint](#85-tối-ưu-hiệu-năng-bundle-web-reactlazy--code-splitting-xóa-dead-code--xử-lý-73-cảnh-báo-oxlint)
   - [8.6. Tối Ưu Cơ Sở Dữ Liệu SQL Server, SQL Transactions & Đồng Bộ Cache Invalidation](#86-tối-ưu-cơ-sở-dữ-liệu-sql-server-sql-transactions--đồng-bộ-cache-invalidation)
   - [8.7. Tối Ưu & Đồng Bộ Hóa Ứng Dụng Di Động React Native (Expo Go)](#87-tối-ưu--đồng-bộ-hóa-ứng-dụng-di-động-react-native-expo-go)
   - [8.8. Tối Ưu Hệ Thống CSS (`App.css`), Responsive Layout & Khả Năng Tiếp Cận (WCAG Accessibility)](#88-tối-ưu-hệ-thống-css-appcss-responsive-layout--khả-năng-tiếp-cận-wcag-accessibility)
   - [8.9. Nâng Cấp Trợ Lý AI Chatbot, Tìm Kiếm/Lọc URL State & Trải Nghiệm Tải Dữ Liệu (Skeleton UI)](#89-nâng-cấp-trợ-lý-ai-chatbot-tìm-kiếmlọc-url-state--trải-nghiệm-tải-dữ-liệu-skeleton-ui)
   - [8.10. Bộ Kiểm Thử Tự Động Toàn Diện Tuần 8 (`test_week8_optimization.js`) & Cổng Chất Lượng CI](#810-bộ-kiểm-thử-tự-động-toàn-diện-tuần-8-test_week8_optimizationjs--cổng-chất-lượng-ci)
4. [DANH MỤC API & FILE CẦN CẬP NHẬT / TẠO MỚI](#4-danh-muc-api--file-cần-cập-nhật--tạo-mới)
5. [BẢNG KẾ HOẠCH KIỂM THỬ NGHIỆM THU TUẦN 8 (12 TEST CASES)](#5-bảng-kế-hoạch-kiểm-thử-nghiệm-thu-tuần-8-12-test-cases)
6. [MA TRẬN QUẢN LÝ RỦI RO KHI TÁI CẤU TRÚC](#6-ma-trận-quản-lý-rủi-ro-khi-tái-cấu-trúc)
7. [LỊCH TRÌNH TRIỂN KHAI ĐỀ XUẤT TRONG TUẦN 8](#7-lịch-trình-triển-khai-đề-xuất-trong-tuần-8)

---

## 1. BỐI CẢNH & KẾT QUẢ KIỂM TOÁN TOÀN BỘ MÃ NGUỒN

Sau khi hoàn thành đầy đủ **Tuần 1 → Tuần 7** (25 bảng trên Microsoft SQL Server `TravelWithMe`, 40 tour du lịch không trùng lặp, cổng thanh toán VietQR + Webhook đối soát tự động, Check-in QR Gatekeeper, Tour đoàn B2B/MICE, Audit Logs bảo mật và Mobile App Expo Go), quá trình **kiểm toán toàn bộ 86 file** trong dự án chỉ ra rằng hệ thống đã đủ tính năng lõi nhưng đang mang **"nợ kỹ thuật" (technical debt)** lớn về cấu trúc, liên thông dữ liệu, phân quyền giao diện và bảo mật endpoint.

### Các phát hiện thực tế quan trọng từ mã nguồn hiện tại:

| Nhóm vấn đề | Hiện trạng quan sát trực tiếp trong code | Mức độ |
| :--- | :--- | :--- |
| **1. Menu Sidebar bên trái hiển thị sai đối tượng** | [App.jsx](file:///D:/Projects/Travel-with-me/client/src/App.jsx#L663-L774), [Sidebar.jsx](file:///D:/Projects/Travel-with-me/client/src/components/Sidebar.jsx#L29-L31) và [Navbar.jsx](file:///D:/Projects/Travel-with-me/client/src/components/Navbar.jsx#L81-L91) đang hiển thị thanh Sidebar bên trái, nút `"Ẩn Menu / Hiện Menu"` và phím tắt `Ctrl+B` cho **mọi người dùng kể cả Khách vãng lai và User**. Đồng thời, [Navbar.jsx](file:///D:/Projects/Travel-with-me/client/src/components/Navbar.jsx#L5-L21) khai báo prop `openMyTrips` nhưng **chưa render nút `"Chuyến Đi Của Tôi"`**, nên nếu ẩn Sidebar mà không bổ sung nút lên Navbar, khách hàng sẽ mất lối vào lịch sử đặt vé. | Cao (UX/UI) |
| **2. Lỗ hổng bảo mật RBAC/PII ở Backend** | Trong [server/src/index.js](file:///D:/Projects/Travel-with-me/server/src/index.js), nhiều route dùng `optionalAuth` kèm `if (req.user && ...)` (`/api/admin/bookings`, `/api/admin/dashboard`, `/api/admin/bookings/:id/status`, `/api/cache/flush`) khiến request không gửi Token **vượt qua kiểm tra quyền**; nhóm `/api/admin/reviews*` chưa gắn middleware xác thực; `GET /api/auth/users` ([index.js#L3191](file:///D:/Projects/Travel-with-me/server/src/index.js#L3191)) công khai danh sách email/SĐT/role toàn bộ người dùng; và tồn tại route `POST /api/auth/login` trùng lặp bị che ở [index.js#L3216](file:///D:/Projects/Travel-with-me/server/src/index.js#L3216). | Nghiêm trọng |
| **3. Lỗi không khớp trường dữ liệu (Data Mismatch)** | • [TourDetailModal.jsx#L319-L333](file:///D:/Projects/Travel-with-me/client/src/components/TourDetailModal.jsx#L319-L333) đọc `rev.admin_reply` / `rev.admin_reply_at` trong khi Backend trả về `adminReply` / `adminReplyAt`.<br>• [CommunitySection.jsx#L9-L15](file:///D:/Projects/Travel-with-me/client/src/components/CommunitySection.jsx#L9-L15) nhận prop `authUser`, `showToast`, `openAuth` và gọi `onSelectTour({ id, title })`, còn [App.jsx#L968-L982](file:///D:/Projects/Travel-with-me/client/src/App.jsx#L968-L982) truyền `currentUser` và mong đợi `tourId` dạng chuỗi.<br>• [App.jsx#L183-L221](file:///D:/Projects/Travel-with-me/client/src/App.jsx#L183-L221) kiểm tra `!n.is_read` & `notif.action_url` và gửi `{ bookingId }`, còn `/api/notifications` trả về `isRead`, `data: { bookingCode }` và đọc `bookingCode`. | Cao |
| **4. Lệch logic Đặt tour, Coupon & Like cộng đồng** | • [BookingModal.jsx#L67-L96](file:///D:/Projects/Travel-with-me/client/src/components/BookingModal.jsx#L67-L96) hardcode mã `TRAVEL2026`/`WELCOME500K` ở client (bỏ qua `/api/coupons/validate`), thiếu header `Authorization` khi gọi `POST /api/bookings`, preview QR dùng nội dung `TWM DAT TOUR` / `TWM TOUR <SĐT>` khác với `TWMPAY <bookingCode>` ở [TicketModal.jsx#L165](file:///D:/Projects/Travel-with-me/client/src/components/TicketModal.jsx#L165).<br>• [AuthModal.jsx#L24](file:///D:/Projects/Travel-with-me/client/src/components/AuthModal.jsx#L24) kiểm tra độ dài `>= 6` nhưng thông báo lỗi ghi `"tối thiểu 8 ký tự, phải có cả chữ và số"`.<br>• `POST /api/community/posts/:id/like` ([index.js#L2504](file:///D:/Projects/Travel-with-me/server/src/index.js#L2504)) chỉ `+1` không ghi bảng `dbo.blog_likes`. | Cao |
| **5. Mã nguồn đơn khối, trùng lặp & cảnh báo Lint** | • [server/src/index.js](file:///D:/Projects/Travel-with-me/server/src/index.js): `4.098 dòng` (`164,5 KB`).<br>• [AdminDashboard.jsx](file:///D:/Projects/Travel-with-me/client/src/components/AdminDashboard.jsx): `2.325 dòng` (`105 KB`).<br>• [client/src/App.css](file:///D:/Projects/Travel-with-me/client/src/App.css): `8.564 dòng` (`197,5 KB`).<br>• Trùng lặp 100% file `1.000 dòng` giữa [client/src/data/mockData.js](file:///D:/Projects/Travel-with-me/client/src/data/mockData.js) và [server/src/mockData.js](file:///D:/Projects/Travel-with-me/server/src/mockData.js).<br>• Dead code: [CountUpPreloader.jsx](file:///D:/Projects/Travel-with-me/client/src/components/CountUpPreloader.jsx) / `.css` và [schema.prisma](file:///D:/Projects/Travel-with-me/server/prisma/schema.prisma) (`postgresql`).<br>• `oxlint`: **73 cảnh báo** (52 `no-unused-vars`, 12 `set-state-in-effect`, 3 `immutability`, 2 `only-export-components`, 2 `purity`, 1 `preserve-manual-memoization`). | Trung bình – Cao |
| **6. Mobile App Expo Go cần tinh chỉnh đồng bộ** | • [ExploreScreen.js#L341](file:///D:/Projects/Travel-with-me/mobile/src/screens/ExploreScreen.js#L341) sót ký tự tiếng Trung `"hành trình精选"`; chọn `departureDate` nhưng vẫn gửi `firstSchedule.id`; hardcode Coupon.<br>• [CommunityScreen.js#L330](file:///D:/Projects/Travel-with-me/mobile/src/screens/CommunityScreen.js#L330) truyền `targetTourId` nhưng [mobile/App.js#L308](file:///D:/Projects/Travel-with-me/mobile/App.js#L308) bỏ qua tham số.<br>• [NotificationsScreen.js#L39](file:///D:/Projects/Travel-with-me/mobile/src/screens/NotificationsScreen.js#L39) gửi `bookingId` thay vì `bookingCode` và đọc `!item.is_read`. | Trung bình |

---

## 2. KIẾN TRÚC MỤC TIÊU TUẦN 8 (MERMAID DIAGRAMS)

### 2.1. Luồng Hiển Thị Điều Hướng Theo Vai Trò (Admin-Only Left Sidebar)

```mermaid
flowchart TD
    A["Trình duyệt truy cập Web App"] --> B{"Kiểm tra JWT authUser"}
    B -- "GUEST hoặc role USER" --> C["Ẩn hoàn toàn Left Sidebar"]
    C --> C1["layout-sidebar-closed margin-left 0 width 100pct"]
    C1 --> C2["Ẩn nút Ẩn/Hiện Menu và khóa phím tắt Ctrl+B"]
    C2 --> C3["Điều hướng qua Top Navbar: Khám phá, Cộng đồng, Chuyến đi của tôi, Yêu thích, Thông báo"]

    B -- "Admin đăng nhập (SUPER_ADMIN / ADMIN)" --> D["Kích hoạt Admin Sidebar Session"]
    D --> D1["Hiển thị Left Sidebar Admin + nút Toggle trên Navbar"]
    D1 --> D2["Quản lý điều hướng nhanh Kênh Quản Trị, Phân quyền RBAC, Audit Logs"]

    B -- "Tùy chọn STAFF" --> E{"Quyết định phạm vi"}
    E -- "Chỉ Admin cấp cao" --> C
    E -- "Hoặc STAFF điều hành" --> D
```

### 2.2. Kiến Trúc Tái Cấu Trúc Modularization & Bảo Mật Tuần 8

```mermaid
flowchart LR
    subgraph Client ["Web Frontend Code-Split (React 19 + Vite)"]
        AppShell["App.jsx (Thin Shell)"]
        NavBar["Navbar + Admin Sidebar"]
        LazyAdmin["React.lazy: admin/* tabs"]
        LazyModals["React.lazy: Booking / Ticket / Detail / Community"]
    end

    subgraph Backend ["Modular Express Backend (server/src)"]
        MW["Middleware: requireAuth / requireStaffOrAdmin / requireAdmin / rateLimiter"]
        Routes["routes/: auth, tours, bookings, payments, reviews, community, admin"]
        Services["services/: bookingTx, paymentWebhook, cacheManager, cronSweep"]
    end

    subgraph Storage ["SQL Server & FastCache"]
        SQL["Microsoft SQL Server (dbo.* + Transactions + Pagination)"]
        Cache["FastCache / Redis (Auto Invalidation + TTL Sweep)"]
    end

    Client -- "HTTPS + Authorization: Bearer JWT" --> MW
    MW --> Routes
    Routes --> Services
    Services --> SQL
    Services --> Cache
```

---

## 3. CHI TIẾT 10 HẠNG MỤC TỐI ƯU HÓA TUẦN 8 (MỤC 8.1 – 8.10)

### 8.1. Phân quyền Menu Sidebar Bên Trái Chỉ Hiện Khi Admin Đăng Nhập & Đồng bộ Điều hướng Navbar
- **Mục tiêu:** Đảm bảo thanh menu dọc bên trái (`app-sidebar`) **chỉ xuất hiện sau khi tài khoản Quản trị (Admin) đăng nhập thành công**, trả lại giao diện toàn màn hình sạch sẽ, tập trung cho Khách vãng lai (`GUEST`) và Khách hàng (`USER`).
- **Phân tích nguyên nhân ở mã nguồn hiện tại:**
  - [client/src/App.jsx#L44-L73](file:///D:/Projects/Travel-with-me/client/src/App.jsx#L44-L73) khởi tạo mặc định `isSidebarOpen = true` và bắt phím tắt `Ctrl+B` cho tất cả người dùng.
  - [client/src/App.jsx#L663-L725](file:///D:/Projects/Travel-with-me/client/src/App.jsx#L663-L725) luôn gắn class `layout-sidebar-open` (khiến [App.css#L24-L27](file:///D:/Projects/Travel-with-me/client/src/App.css#L24-L27) đẩy `.app-main-viewport` sang phải `margin-left: 270px` trên desktop `>= 1024px`) và luôn render `<Sidebar />`.
  - [client/src/components/Navbar.jsx#L81-L91](file:///D:/Projects/Travel-with-me/client/src/components/Navbar.jsx#L81-L91) luôn hiển thị nút `<button className="sidebar-toggle-trigger">` (`Ẩn Menu` / `Hiện Menu`) ngay cả khi chưa đăng nhập.
  - [client/src/components/Navbar.jsx#L5-L21](file:///D:/Projects/Travel-with-me/client/src/components/Navbar.jsx#L5-L21) có khai báo prop `openMyTrips` nhưng **chưa render nút bấm `"Chuyến Đi Của Tôi"` trên thanh Navbar**, khiến người dùng thường chỉ mở được *"Chuyến Đi Của Tôi"* thông qua Sidebar.
- **Giải pháp triển khai chi tiết:**
  1. **Xác định điều kiện hiển thị Admin thực thụ tại [App.jsx](file:///D:/Projects/Travel-with-me/client/src/App.jsx):**
     - Chỉ căn cứ vào phiên đăng nhập JWT thực (`authUser`), **không** dùng fallback state `currentUser` mặc định:
       ```javascript
       const isAuthenticatedAdmin = Boolean(
         authUser && ['SUPER_ADMIN', 'ADMIN'].includes(authUser.role)
       );
       ```
       *(Ghi chú làm rõ với chủ dự án: mặc định chỉ `SUPER_ADMIN` / `ADMIN` thấy menu bên trái; nếu muốn cho phép thêm `STAFF` vận hành dùng menu bên trái thì mở rộng mảng thành `['SUPER_ADMIN', 'ADMIN', 'STAFF']`).*
     - Khi `!isAuthenticatedAdmin`:
       - Không render component `<Sidebar />`.
       - Ép `.travel-app-root` nhận class `layout-sidebar-closed` để `.app-main-viewport` luôn chiếm `width: 100%; margin-left: 0`, không bị chừa khoảng trống 270px.
       - Chặn phím tắt `Ctrl+B` / `Cmd+B` khi `!isAuthenticatedAdmin`.
     - Khi Admin vừa đăng xuất (`handleLogout`): tự động đóng Sidebar (`currentView` về `'client'`).
  2. **Cập nhật [Navbar.jsx](file:///D:/Projects/Travel-with-me/client/src/components/Navbar.jsx):**
     - Truyền prop `canShowSidebar={isAuthenticatedAdmin}` từ `App.jsx` xuống `Navbar.jsx`.
     - Chỉ render `<button className="sidebar-toggle-trigger">` khi `canShowSidebar` là `true`.
     - **Bổ sung nút điều hướng `"Chuyến Đi Của Tôi"`** (sử dụng prop `openMyTrips` sẵn có kèm badge số lượng đơn `bookingsCount`) ngay bên cạnh `"Cộng Đồng Du Lịch"` và biểu tượng `"Yêu Thích"` trên Navbar để Khách hàng (`USER`) và Khách vãng lai vẫn truy cập đầy đủ mọi chức năng dù Sidebar đã ẩn.
  3. **Tinh gọn [Sidebar.jsx](file:///D:/Projects/Travel-with-me/client/src/components/Sidebar.jsx):**
     - Chỉ render khi được Admin đăng nhập, ưu tiên đưa nhóm điều hướng **Kênh Quản Trị / Phân quyền RBAC / Audit / Giao diện Khách** lên vị trí nổi bật trong menu bên trái của Admin.

---

### 8.2. Khắc Phục Toàn Bộ Lỗi Liên Thông Nghiệp Vụ Frontend ↔ Backend (Data Contract & UX Bugfixes)
Tập trung xử lý 5 nhóm lỗi sai lệch hợp đồng dữ liệu (API Contract Mismatch) đã được phát hiện trực tiếp khi đọc code:

1. **Sửa hiển thị Phản hồi chính thức của Admin trong chi tiết Tour ([TourDetailModal.jsx#L319-L333](file:///D:/Projects/Travel-with-me/client/src/components/TourDetailModal.jsx#L319-L333)):**
   - **Lỗi:** Server `GET /api/reviews` trả về `adminReply` và chuỗi ngày `adminReplyAt`, nhưng UI đọc `rev.admin_reply` và chạy `new Date(rev.admin_reply_at)` dẫn đến ẩn phản hồi Admin hoặc hiển thị `Invalid Date`.
   - **Sửa:** Chuẩn hóa đọc `const adminReply = rev.adminReply || rev.admin_reply;` và hiển thị an toàn chuỗi ngày `rev.adminReplyAt || rev.admin_reply_at` không ép `new Date(...)` lên chuỗi `vi-VN`.
2. **Sửa chuyển hướng "Đặt Chuyến Đi Tương Tự" & Props trong Cộng Đồng ([CommunitySection.jsx](file:///D:/Projects/Travel-with-me/client/src/components/CommunitySection.jsx) & [App.jsx#L968-L983](file:///D:/Projects/Travel-with-me/client/src/App.jsx#L968-L983)):**
   - **Lỗi:** `App.jsx` truyền `currentUser` và `bookings`, còn `CommunitySection` destructure `authUser`, `openAuth`, `showToast`, `completedBookings` (làm `showToast` / `openAuth` là `undefined` khi được gọi lúc thả tim/bình luận!). Ngoài ra, `CommunitySection` gọi `onSelectTour({ id, title })` trong khi `App.jsx` so sánh `t.id === tourId`.
   - **Sửa:** Truyền đủ `{ authUser, openAuth: () => setShowAuth(true), showToast, completedBookings }` từ `App.jsx`, chuẩn hóa `onSelectTour` nhận `tourId` (hoặc hỗ trợ cả object `target?.id || target`), kèm gửi header `Authorization` khi đăng bài / thả tim / bình luận.
3. **Sửa Đồng bộ Thông báo Đa kênh & Nhắc lịch 24h ([App.jsx#L148-L221](file:///D:/Projects/Travel-with-me/client/src/App.jsx#L148-L221) & [NotificationHub.jsx](file:///D:/Projects/Travel-with-me/client/src/components/NotificationHub.jsx)):**
   - **Lỗi:** `/api/notifications` trả về `{ id, isRead, data: { bookingCode, action }, time }`, nhưng `App.jsx` lọc `!n.is_read` (đếm sai badge chưa đọc), set `is_read: 1`, check `if (!notif.action_url) return;` (bấm vào thông báo không điều hướng), và gửi `{ bookingId }` thay vì `{ bookingCode }` tới `/api/notifications/simulate-reminder`.
   - **Sửa:** Dùng helper chuẩn `isNotifUnread(n)` thống nhất trong `App.jsx` và `NotificationHub.jsx`; hỗ trợ đọc `notif.data?.action` + `notif.data?.bookingCode` để mở thẳng `TicketModal` / `ReviewModal` / `CommunitySection`; gửi đúng `{ bookingCode, channel }` khi mô phỏng nhắc lịch và trả đầy đủ object thông báo mới từ Backend (`id`, `type`, `channel`, `title`, `message`, `data`, `isRead: false`, `time`).
4. **Sửa Form Đặt Tour ([BookingModal.jsx](file:///D:/Projects/Travel-with-me/client/src/components/BookingModal.jsx)):**
   - Thay `setTimeout` hardcode `TRAVEL2026`/`WELCOME500K` bằng gọi thật `POST /api/coupons/validate` để hỗ trợ đầy đủ các mã trong DB (`WELCOME2026`, `SUMMER500K`, `FAMILY15`).
   - Gửi header `Authorization: Bearer ${token}` khi gọi `POST /api/bookings`.
   - Đồng bộ nội dung VietQR preview (`TWMPAY <tên/SĐT tạm>` kèm ghi chú rõ mã `TWMPAY <BookingCode>` sẽ sinh ở bước thanh toán tiếp theo trong `TicketModal`) thay vì hiển thị chuỗi `TWM DAT TOUR` / `TWM TOUR <SĐT>` gây hiểu nhầm.
   - Bỏ dữ liệu giả hardcode (`Nguyễn Quốc Hùng`, `0912345678`, `hung.nguyen@example.com`, CCCD giả `001095012345`) khi trường trên `authUser` trống; thêm trạng thái hết giờ giữ chỗ (`timeLeft === 0`) tự động khóa nút submit và nhắc tải lại suất đặt.
5. **Đồng bộ Thông báo Quy tắc Mật khẩu ([AuthModal.jsx#L24](file:///D:/Projects/Travel-with-me/client/src/components/AuthModal.jsx#L24)):**
   - Thống nhất quy tắc mật khẩu giữa Web UI (`AuthModal.jsx`), Mobile UI (`ProfileAdminScreen.js`) và Backend (`auth.js`): đồng bộ nhãn hiển thị và thông báo lỗi chính xác (`"tối thiểu 6 ký tự"`, hoặc siết chung 8 ký tự trên cả 3 nơi — khuyến nghị thống nhất tối thiểu 6–8 ký tự đồng bộ hoàn toàn trên tất cả tài khoản demo & validation), đồng thời thay `alert('OAuth Google...')` bằng thông báo UI gọn gàng trong modal.

---

### 8.3. Siết Chặt Bảo Mật API, Đóng Lỗ Hổng `optionalAuth` & Xóa Route Trùng Lặp / Rò Rỉ PII

| Endpoint hiện tại ([server/src/index.js](file:///D:/Projects/Travel-with-me/server/src/index.js)) | Lỗ hổng / Vấn đề thực tế | Hành động chuẩn hóa Tuần 8 |
| :--- | :--- | :--- |
| `GET /api/auth/users` (`L3191`) | Công khai không cần token, trả về toàn bộ `email`, `phone_number`, `full_name`, `role_name` của hệ thống. | **Xóa bỏ hoàn toàn** endpoint công khai này (đã có `GET /api/admin/users` bảo vệ bằng `requireAdmin` ở `L3092`). |
| `POST /api/auth/login` (`L3216`) | Route trùng lặp bị `authRouter` (`L30`) che khuất; bản thân route thừa này không kiểm tra mật khẩu. | **Xóa bỏ hoàn toàn** route thừa trong `index.js`, chỉ giữ duy nhất `server/src/auth.js`. |
| `POST /api/cache/flush` (`L2750`) & `GET /api/admin/dashboard` (`L2816`) | Dùng `optionalAuth` + `if (req.user && ...)` → request không kèm token vẫn vượt qua và thực thi được! | Chuyển sang middleware bắt buộc **`requireAdmin`** (chỉ `SUPER_ADMIN` / `ADMIN`). |
| `GET /api/admin/bookings` (`L2781`) & `PATCH /api/admin/bookings/:id/status` (`L2961`) | Dùng `optionalAuth` → khách vãng lai không gửi token đọc được toàn bộ đơn hoặc tự sửa trạng thái đơn! | Chuyển sang middleware bắt buộc **`requireStaffOrAdmin`**. |
| `GET /api/admin/reviews` (`L2168`), `PATCH .../visibility` (`L2218`), `POST .../reply` (`L2249`) | Không có bất kỳ middleware xác thực nào! | Gắn **`requireStaffOrAdmin`** cho xem danh sách & trả lời đánh giá; gắn **`requireAdmin`** (hoặc theo `RBAC_MATRIX` ở [auth.js#L104](file:///D:/Projects/Travel-with-me/server/src/auth.js#L104)) cho ẩn/hiện đánh giá. |
| `POST /api/bookings` (`L1032`), `GET /api/bookings/my-trips` (`L1701`), `GET /api/bookings/:id` (`L1767`), `POST .../cancel` (`L1824`), `GET /api/payments/qr/:bookingCode` (`L1265`), `POST /api/reviews` (`L2015`) | Dùng `optionalAuth` hoặc không auth; client (`BookingModal`, `App.jsx` cancel/review) chưa luôn đính kèm Bearer JWT. | Đồng bộ Web + Mobile luôn gửi `Authorization: Bearer <token>`, nâng cấp các route cá nhân lên **`requireAuth`**, lấy `userId` từ `req.user.userId` (trừ Admin/Staff tra cứu theo quyền), bảo đảm 100% chống IDOR ngay cả khi thiếu header. |
| `POST /api/community/posts/:id/like` (`L2504`), `posts`, `comments`, `/api/notifications/*` (`L2587-L2670`) | Không ràng buộc `requireAuth`; `like` không ghi bảng `dbo.blog_likes`; `notifications/:id/read` không check chủ sở hữu. | Gắn **`requireAuth`**, ghi nhận `dbo.blog_likes (post_id, user_id)` với xử lý Toggle Like/Unlike chống spam, kiểm tra quyền sở hữu thông báo khi đánh dấu đã đọc. |
| Cấu hình Express Server (`L26`) | `app.use(cors())` mở toàn bộ nguồn; chưa có HTTP security headers và rate limiter cho login/booking. | Bổ sung CORS allowlist theo `ENV`, security headers chuẩn (`X-Content-Type-Options`, `X-Frame-Options` hoặc `helmet`), và rate limiting nhẹ cho `/api/auth/*`, `/api/bookings`. |

---

### 8.4. Tái Cấu Trúc Modularization Backend (`index.js`) & Frontend (`AdminDashboard.jsx`) + Hoàn Thiện CRUD
1. **Chia nhỏ Backend [server/src/index.js](file:///D:/Projects/Travel-with-me/server/src/index.js) (4.098 dòng → kiến trúc module):**
   - `server/src/app.js` & `server/src/server.js`: khởi tạo Express app, middleware, scheduler.
   - `server/src/routes/`: tách riêng `tours.routes.js`, `bookings.routes.js`, `payments.routes.js`, `reviews.routes.js`, `community.routes.js`, `notifications.routes.js`, `customTours.routes.js`, `admin.routes.js`.
   - `server/src/services/`: `booking.service.js`, `payment.service.js`, `expirySweep.service.js`, `tour.service.js`.
   - `server/src/utils/mappers.js`: tập trung toàn bộ hàm chuẩn hóa DB rows (`mapDbBookingRow`, `normalizeTour`).
2. **Chia nhỏ [client/src/components/AdminDashboard.jsx](file:///D:/Projects/Travel-with-me/client/src/components/AdminDashboard.jsx) (2.325 dòng → sub-components):**
   - Tách thành thư mục `client/src/components/admin/` gồm:
     - `AdminDashboard.jsx` (shell ~250 dòng điều phối tab & `useAdminData` hook)
     - `BookingsTab.jsx` & `BookingDetailModal.jsx`
     - `ToursTab.jsx` (kết hợp `AdminTourForm.jsx`)
     - `InventoryTab.jsx` & `CouponsTab.jsx`
     - `ReviewsModerationTab.jsx`, `VietQrReconcileTab.jsx`, `QrCheckinTab.jsx`, `CustomToursTab.jsx`, `UsersRbacAuditTab.jsx`
3. **Hoàn thiện tính năng CRUD thật trên Admin Portal:**
   - **Tab Khuyến mãi & Coupons (`CouponsTab.jsx`):** Hiện chỉ đọc mảng `coupons` tĩnh (`L1591-1609`); bổ sung API SQL `GET/POST/PUT/PATCH /api/admin/coupons` thao tác trực tiếp bảng `dbo.coupons` (tạo mã mới, bật/tắt `is_active`, đặt ngày hết hạn).
   - **Tab Kiểm soát Suất đặt (`InventoryTab.jsx`):** Hiện chỉ xem bảng (`L1531-1588`); bổ sung thao tác nhanh tăng/giảm `max_capacity` hoặc đóng/mở bán (`CLOSED` / `AVAILABLE`) trên bảng `dbo.tour_schedules`.
4. **Dọn dẹp cấu trúc thừa:**
   - Gỡ bỏ sự trùng lặp 100% (1.000 dòng giống hệt nhau, SHA-256 `136223491b00`) giữa `client/src/data/mockData.js` và `server/src/mockData.js` (chỉ giữ danh mục fallback tối giản ở client khi offline).
   - Cập nhật hoặc loại bỏ [server/prisma/schema.prisma](file:///D:/Projects/Travel-with-me/server/prisma/schema.prisma) đang khai báo nhầm `provider = "postgresql"` gây hiểu nhầm cho đội ngũ phát triển (dự án vận hành 100% trên Microsoft SQL Server qua thư viện `mssql`).

---

### 8.5. Tối Ưu Hiệu Năng Bundle Web (`React.lazy` / Code Splitting), Xóa Dead Code & Xử Lý 73 Cảnh Báo Oxlint
- **Hiện trạng `oxlint` đo được:** `73 warnings, 0 errors` trên 24 file client:
  - `eslint(no-unused-vars)`: **52 cảnh báo** (nổi bật: `AdminDashboard.jsx` 10, `CommunitySection.jsx` 8, `Sidebar.jsx` 7, `TicketModal.jsx` 6, `NotificationHub.jsx` 5, `BookingModal.jsx` 4, `App.jsx` 3).
  - `react(set-state-in-effect)`: **12 cảnh báo** (`App.jsx` 5, `AdminDashboard.jsx` 4, `TicketModal.jsx` 2, `CommunitySection.jsx` 1).
  - `react(immutability)`: **3 cảnh báo** (`App.jsx` 3).
  - `react(only-export-components)`: **2 cảnh báo** (`LocaleContext.jsx` 2 — export cả `translations` và `LocaleProvider`).
  - `react(purity)`: **2 cảnh báo** (`ChatbotWidget.jsx` 1, `TicketModal.jsx` 1 — gọi `Date.now()` trực tiếp trong khởi tạo).
  - `react(preserve-manual-memoization)`: **1 cảnh báo** (`TicketModal.jsx` 1).
- **Mục tiêu Tuần 8:**
  1. Xử lý triệt để toàn bộ **73 cảnh báo về `0 warnings, 0 errors`** trên `npm --prefix client run lint`.
  2. Xóa bỏ dead code không sử dụng: [CountUpPreloader.jsx](file:///D:/Projects/Travel-with-me/client/src/components/CountUpPreloader.jsx) (133 dòng) và [CountUpPreloader.css](file:///D:/Projects/Travel-with-me/client/src/components/CountUpPreloader.css) (396 dòng).
  3. **Code Splitting trong [App.jsx](file:///D:/Projects/Travel-with-me/client/src/App.jsx) & [vite.config.js](file:///D:/Projects/Travel-with-me/client/vite.config.js):**
     - Chuyển `AdminDashboard`, `CommunitySection`, `BookingModal`, `TicketModal`, `TourDetailModal`, `MyTripsModal`, `ReviewModal`, `RoleModal`, `NotificationHub` sang `React.lazy(() => import(...))` bọc bởi `<Suspense>` + fallback gọn nhẹ → khách truy cập trang chủ không phải tải `AdminDashboard` (105 KB) ngay lần đầu.
     - Cấu hình `build.rollupOptions.output.manualChunks` tách `vendor-react`, `vendor-icons`, và `admin-chunk` để giữ mỗi JS chunk `< 500 kB`.

---

### 8.6. Tối Ưu Cơ Sở Dữ Liệu SQL Server, SQL Transactions & Đồng Bộ Cache Invalidation
1. **SQL Transaction an toàn cho quy trình Đặt tour (`POST /api/bookings`):**
   - Hiện tại ở [index.js#L1154-L1213](file:///D:/Projects/Travel-with-me/server/src/index.js#L1154-L1213), `reserveScheduleSlots` chạy tách khỏi `INSERT INTO dbo.bookings`; nếu câu `INSERT` lỗi thì chỉ hoàn trả biến RAM chứ chưa rollback DB. Chuyển cả 2 bước vào `new sql.Transaction(pool)` để đảm bảo **Atomicity (ACID)**.
2. **Làm sạch N+1 query & bổ sung Phân trang (Pagination):**
   - Ở `GET /api/admin/reviews` ([index.js#L2180](file:///D:/Projects/Travel-with-me/server/src/index.js#L2180)), thay việc query toàn bộ `dbo.review_images` rồi filter trong JS bằng truy vấn có điều kiện hoặc `STRING_AGG` / `FOR JSON PATH`.
   - Hỗ trợ query params `page`, `limit`, `search`, `status` (`OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY`) cho `/api/admin/bookings`, `/api/admin/audit-logs`, `/api/notifications`, `/api/tours`.
3. **Nâng cấp [server/src/cache.js](file:///D:/Projects/Travel-with-me/server/src/cache.js) & Cache Invalidation:**
   - Thêm cơ chế dọn key hết hạn tự động (TTL periodic cleanup) và giới hạn số entry tối đa (LRU eviction ví dụ `MAX_KEYS = 500`) để tránh phình RAM theo thời gian.
   - Đảm bảo **mọi điểm ghi (mutations)** đều invalidate đúng key liên quan:
     - Tạo/Hủy/Cập nhật booking/Webhook VietQR → xóa cache `tours`, `dashboard`, `admin_bookings`.
     - Kiểm duyệt/Trả lời/Đăng Review → xóa `reviews`, `tours`.
     - Tạo/Sửa/Xóa Tour hoặc Coupon → xóa `tours`, `categories`, `coupons`.
   - Sửa `POST /api/notifications/simulate-reminder` ([index.js#L2679](file:///D:/Projects/Travel-with-me/server/src/index.js#L2679)) bỏ mệnh đề `OR booking_status = 'CONFIRMED'` dễ chọn nhầm đơn của người khác; chỉ tìm chính xác `booking_code = @code` (hoặc đơn gần nhất của đúng `req.user.userId`).

---

### 8.7. Tối Ưu & Đồng Bộ Hóa Ứng Dụng Di Động React Native (Expo Go)
- **[mobile/src/screens/ExploreScreen.js](file:///D:/Projects/Travel-with-me/mobile/src/screens/ExploreScreen.js):**
  - Sửa chuỗi văn bản sót chữ Trung Quốc tại dòng `341` (`"Hiển thị ... hành trình精选"` → `"Hiển thị ... hành trình chọn lọc"`).
  - Thay ô nhập text `departureDate` tự do + lấy cứng `firstSchedule = bookingTour.schedules?.[0]` bằng **bộ chọn danh sách lịch khởi hành thực tế (`tour.schedules`)** hiển thị số chỗ còn trống giống Web, tránh đặt nhầm ngày hoặc đặt vào lịch đã `SOLD_OUT`.
  - Bổ sung ô nhập `Email nhận vé`, bỏ mặc định dữ liệu demo `'Nguyễn Quốc Hùng'`, `'0912345678'`, `'hung@example.com'`.
  - Thay map `COUPONS` tĩnh ở dòng `26-29` bằng nút **"Áp dụng"** gọi thật `POST /api/coupons/validate` và cập nhật danh sách tours ngay sau khi đặt vé thành công (`BookedSlots`).
- **[mobile/src/screens/CommunityScreen.js](file:///D:/Projects/Travel-with-me/mobile/src/screens/CommunityScreen.js) & [mobile/App.js](file:///D:/Projects/Travel-with-me/mobile/App.js):**
  - Đấu nối tham số `targetTourId` trong `onJumpToTour` ([App.js#L308](file:///D:/Projects/Travel-with-me/mobile/App.js#L308)) để bấm `"Đặt Chuyến Đi Tương Tự"` tự động chuyển tab `Explore` và mở thẳng modal chi tiết tour tương ứng.
  - Bắt buộc kiểm tra `currentUser` trước khi Like / Bình luận / Đăng nhật ký mới và gửi `userId` đúng từ `currentUser.userId || currentUser.id`.
- **[mobile/src/screens/NotificationsScreen.js](file:///D:/Projects/Travel-with-me/mobile/src/screens/NotificationsScreen.js):**
  - Sửa payload `/api/notifications/simulate-reminder` dùng `bookingCode` thay `bookingId` (`L39`), và kiểm tra thống nhất `item.isRead !== undefined ? !item.isRead : !item.is_read` (`L141`).
- **[mobile/src/screens/MyTripsScreen.js](file:///D:/Projects/Travel-with-me/mobile/src/screens/MyTripsScreen.js):**
  - Bổ sung nút **Hủy vé & Tính hoàn tiền** trên thẻ đơn `PENDING_PAYMENT` / `CONFIRMED` gọi `POST /api/bookings/:code/cancel` đồng bộ với Web.
- **[mobile/src/config/api.js](file:///D:/Projects/Travel-with-me/mobile/src/config/api.js):**
  - Bổ sung cơ chế timeout (`AbortController`, ví dụ `10s`) cho các request mạng tránh treo vô tận khi đổi Wi-Fi LAN hoặc server offline, và tự động nhận diện `401 AUTH_REQUIRED` để nhắc đăng nhập lại sạch sẽ.

---

### 8.8. Tối Ưu Hệ Thống CSS (`App.css`), Responsive Layout & Khả Năng Tiếp Cận (WCAG Accessibility)
1. **Chia tách [client/src/App.css](file:///D:/Projects/Travel-with-me/client/src/App.css) (8.564 dòng / ~197,5 KB):**
   - Tách thành các stylesheet chuyên biệt theo miền (`styles/layout.css`, `styles/home.css`, `styles/modals.css`, `styles/admin.css`, `styles/community.css`), dọn dẹp các selector trùng lặp hoặc mồ côi từ những phiên bản trước.
2. **Đảm bảo bố cục khi Sidebar chỉ dành cho Admin:**
   - Kiểm tra `.travel-app-root`, `.navbar-wrapper`, `.home-hero-wrapper`, `.container`, `.footer-wrapper` hiển thị cân đối 100% trên Desktop (`1440px`, `1280px`), Tablet (`768px–1024px`) và Mobile (`375px`) khi **không có Sidebar** đối với Khách/User và khi **có Sidebar** đối với Admin.
3. **Cải thiện Accessibility (WCAG 2.1):**
   - Xem xét nới bỏ khóa zoom cực đoan (`user-scalable=no`, `maximum-scale=1.0` ở [client/index.html#L6](file:///D:/Projects/Travel-with-me/client/index.html#L6) và chặn phím `Ctrl +` ở [client/src/main.jsx#L8-L68](file:///D:/Projects/Travel-with-me/client/src/main.jsx#L8-L68)) bằng bố cục responsive fluid CSS thay thế, bảo đảm người dùng có thể phóng to văn bản theo chuẩn tiếp cận web.
   - Bổ sung đóng modal bằng phím `Escape`, `aria-label` đầy đủ cho nút icon và độ tương phản tối thiểu `4.5:1`.

---

### 8.9. Nâng Cấp Trợ Lý AI Chatbot, Tìm Kiếm/Lọc URL State & Trải Nghiệm Tải Dữ Liệu (Skeleton UI)
- **Tối ưu Trang chủ & Trải nghiệm tải (`App.jsx`, `FilterBar.jsx`, `TourCard.jsx`):**
  - Đồng bộ trạng thái lọc (`cat`, `dest`, `q`, `dur`, `sort`) với URL query string (`window.history.replaceState`) để tải lại trang hoặc chia sẻ link vẫn giữ đúng danh sách tour đang lọc.
  - Hiển thị **Loading Skeleton cards** trong lúc `GET /api/tours` đang nạp dữ liệu lần đầu từ SQL Server thay vì render chớp nhoáng dữ liệu `mockTours` rồi thay đổi vị trí thẻ.
- **Nâng cấp [ChatbotWidget.jsx](file:///D:/Projects/Travel-with-me/client/src/components/ChatbotWidget.jsx):**
  - Tối ưu bộ máy gợi ý nhận diện đồng thời nhiều điều kiện trong 1 câu hỏi (VD: *"tour Phú Quốc dưới 6 triệu 4 ngày cho gia đình"*) kết hợp kiểm tra trực tiếp lịch còn chỗ trống (`bookedSlots < maxCapacity`).
  - Hỗ trợ tra cứu nhanh đơn đặt vé khi người dùng đã đăng nhập (chỉ trong phạm vi `bookings` của tài khoản đang đăng nhập).

---

### 8.10. Bộ Kiểm Thử Tự Động Toàn Diện Tuần 8 (`test_week8_optimization.js`) & Cổng Chất Lượng CI
- Tạo kịch bản `server/test_week8_optimization.js` (chạy bằng `npm run test:w8` trong `package.json`) tự động kiểm chứng toàn bộ các mục tối ưu 8.1–8.7:
  - Bảo mật API: kiểm thử từ chối `401/403` với request không token / sai role trên toàn bộ `/api/admin/*`, `/api/cache/flush`, `/api/auth/users` đã xóa.
  - Chức năng nghiệp vụ: `POST /api/coupons/validate`, `POST /api/community/posts/:id/like` chống like lặp SQL `dbo.blog_likes`, `/api/reviews` trả về `adminReply` đồng bộ, `/api/notifications/simulate-reminder` đúng `bookingCode`, phân trang & SQL Transaction rollback.
- Kiểm tra chất lượng Build & Lint đầu ra:
  - `npm --prefix client run lint`: `0 errors, 0 warnings`.
  - `npm --prefix client run build`: thành công, tách chunks sạch.
  - `npx expo export --platform android`: đóng gói không lỗi.

---

## 4. DANH MỤC API & FILE CẦN CẬP NHẬT / TẠO MỚI

### 4.1. Thay đổi API & Hợp đồng dữ liệu Backend
| Phương thức & Route | Thay đổi Tuần 8 | Middleware / Bảo mật |
| :--- | :--- | :--- |
| `GET /api/auth/users` | **Xóa** endpoint công khai rò rỉ PII (dùng `GET /api/admin/users`) | Đã gỡ bỏ |
| `POST /api/auth/login` (trong `index.js`) | **Xóa** route trùng lặp tại `L3216`, chỉ dùng `authRouter` | `auth.js` |
| `GET/PATCH /api/admin/bookings*`, `POST /api/cache/flush`, `GET /api/admin/dashboard` | Bỏ `optionalAuth`, thay bằng middleware bắt buộc | `requireStaffOrAdmin` / `requireAdmin` |
| `GET /api/admin/reviews`, `PATCH .../visibility`, `POST .../reply` | Bổ sung xác thực & phân quyền chặt | `requireStaffOrAdmin` / `requireAdmin` |
| `GET/POST/PUT/PATCH /api/admin/coupons*` | **Mới:** CRUD mã giảm giá trong SQL `dbo.coupons` | `requireAdmin` |
| `PATCH /api/admin/schedules/:id` | **Mới:** Cập nhật suất tối đa / trạng thái đóng mở lịch | `requireAdmin` |
| `POST /api/community/posts/:id/like` | Lưu bảng `dbo.blog_likes`, hỗ trợ Like/Unlike chống trùng | `requireAuth` |
| `POST /api/notifications/simulate-reminder` | Nhận chính xác `bookingCode`, trả về full object Notification chuẩn | `requireAuth` |

### 4.2. File Frontend & Mobile dự kiến chỉnh sửa / tách module
- **Cốt lõi Sidebar & Điều hướng:** [App.jsx](file:///D:/Projects/Travel-with-me/client/src/App.jsx), [Sidebar.jsx](file:///D:/Projects/Travel-with-me/client/src/components/Sidebar.jsx), [Navbar.jsx](file:///D:/Projects/Travel-with-me/client/src/components/Navbar.jsx).
- **Sửa lỗi liên thông & UI:** [TourDetailModal.jsx](file:///D:/Projects/Travel-with-me/client/src/components/TourDetailModal.jsx), [CommunitySection.jsx](file:///D:/Projects/Travel-with-me/client/src/components/CommunitySection.jsx), [NotificationHub.jsx](file:///D:/Projects/Travel-with-me/client/src/components/NotificationHub.jsx), [BookingModal.jsx](file:///D:/Projects/Travel-with-me/client/src/components/BookingModal.jsx), [AuthModal.jsx](file:///D:/Projects/Travel-with-me/client/src/components/AuthModal.jsx), [LocaleContext.jsx](file:///D:/Projects/Travel-with-me/client/src/context/LocaleContext.jsx).
- **Tách module Admin & Dọn Dead Code:** Tách [AdminDashboard.jsx](file:///D:/Projects/Travel-with-me/client/src/components/AdminDashboard.jsx) → `client/src/components/admin/*`; xóa `CountUpPreloader.jsx` & `.css`; tách [App.css](file:///D:/Projects/Travel-with-me/client/src/App.css) → `client/src/styles/*`; cấu hình [vite.config.js](file:///D:/Projects/Travel-with-me/client/vite.config.js).
- **Backend Modularization:** Tách [server/src/index.js](file:///D:/Projects/Travel-with-me/server/src/index.js) → `server/src/routes/*`, `server/src/services/*`, `server/src/utils/*`; nâng cấp [cache.js](file:///D:/Projects/Travel-with-me/server/src/cache.js); dọn `server/prisma/schema.prisma`.
- **Mobile Expo Go:** [mobile/App.js](file:///D:/Projects/Travel-with-me/mobile/App.js), [ExploreScreen.js](file:///D:/Projects/Travel-with-me/mobile/src/screens/ExploreScreen.js), [CommunityScreen.js](file:///D:/Projects/Travel-with-me/mobile/src/screens/CommunityScreen.js), [NotificationsScreen.js](file:///D:/Projects/Travel-with-me/mobile/src/screens/NotificationsScreen.js), [MyTripsScreen.js](file:///D:/Projects/Travel-with-me/mobile/src/screens/MyTripsScreen.js), [api.js](file:///D:/Projects/Travel-with-me/mobile/src/config/api.js).

---

## 5. BẢNG KẾ HOẠCH KIỂM THỬ NGHIỆM THU TUẦN 8 (12 TEST CASES)

| Mã TC | Hạng mục | Kịch bản kiểm thử | Kết quả kỳ vọng |
| :--- | :--- | :--- | :--- |
| **W8-TC01** | **8.1 Admin Sidebar** | Truy cập ở trạng thái Khách (`GUEST`) và đăng nhập `hung@example.com` (`USER`). | Không tồn tại `<aside class="app-sidebar">`, nút `"Ẩn Menu/Hiện Menu"` ẩn khỏi Navbar, `Ctrl+B` vô hiệu, viewport full 100%, Navbar vẫn có nút `"Chuyến Đi Của Tôi"`. |
| **W8-TC02** | **8.1 Admin Sidebar** | Đăng nhập `admin@travelwithme.vn` (`SUPER_ADMIN`) rồi bấm Đăng xuất. | Đăng nhập xong → Left Sidebar & nút Toggle xuất hiện mượt mà; Đăng xuất xong → Left Sidebar biến mất ngay và chuyển về giao diện Khách `client`. |
| **W8-TC03** | **8.2 Data Sync** | Admin phản hồi 1 đánh giá, sau đó mở `TourDetailModal` ở Client. | Hiển thị đúng khối *"Phản hồi chính thức từ Travel With Me"* với nội dung `adminReply` và ngày hợp lệ (không `Invalid Date`). |
| **W8-TC04** | **8.2 Community Link** | Trên Web & Mobile Community, bấm `"Đặt Chuyến Đi Tương Tự"`. | Chuyển đúng sang chi tiết của tour được gắn trong bài viết và mở sẵn luồng đặt vé. |
| **W8-TC05** | **8.2 Notifications** | Bấm nút `"Test Nhắc Lịch 24h"`, đóng/mở `NotificationHub`, bấm vào thông báo mới. | Badge đếm đúng số lượng chưa đọc theo `isRead`, API nhận đúng `bookingCode`, bấm vào thông báo mở đúng `TicketModal` của đơn đó. |
| **W8-TC06** | **8.2 Booking & Coupon** | Nhập mã `SUMMER500K` và `WELCOME2026` trên `BookingModal` Web & Mobile. | Cả hai nền tảng gọi `POST /api/coupons/validate`, áp giảm đúng từ DB, QR preview hiển thị nhất quán quy tắc `TWMPAY`. |
| **W8-TC07** | **8.3 Security RBAC** | Gửi request không có token tới `/api/admin/bookings`, `/api/admin/dashboard`, `/api/admin/reviews`, `/api/cache/flush`, `/api/auth/users`. | `GET /api/auth/users` trả `404`; tất cả các route admin/cache không token trả `401 AUTH_REQUIRED`; token `USER` trả `403`. |
| **W8-TC08** | **8.3 Like Idempotency** | Cùng 1 tài khoản bấm Like 2 lần liên tiếp vào 1 bài viết cộng đồng. | Lần 1 lưu `dbo.blog_likes` (`likes_count + 1`), lần 2 toggle Unlike hoặc không cho cộng dồn vô hạn. |
| **W8-TC09** | **8.4 Admin CRUD** | Admin tạo mới / bật tắt Coupon trên tab Khuyến mãi và sửa `maxCapacity` trên tab Inventory. | Dữ liệu lưu SQL Server bền vững (`dbo.coupons`, `dbo.tour_schedules`), áp dụng ngay cho giao dịch mới. |
| **W8-TC10** | **8.5 Quality & Build** | Chạy `npm --prefix client run lint` và `npm --prefix client run build`. | `oxlint` đạt **0 errors, 0 warnings**; Vite build thành công với `React.lazy` tách chunk sạch dưới ngưỡng 500 kB. |
| **W8-TC11** | **8.6 SQL Transaction** | Giả lập đặt tour vượt quá chỗ trống hoặc lỗi giữa chừng giao dịch SQL. | `sql.Transaction` rollback sạch sẽ, `booked_slots` không bị rò rỉ âm/dương. |
| **W8-TC12** | **8.7 Mobile Expo Go** | Đăng nhập trên Mobile, chọn lịch khởi hành cụ thể, áp `SUMMER500K`, Hủy vé hoặc Check Community/Alerts. | Không còn text ngoại lai (`精选`), lịch khởi hành & số lượng chỗ khớp SQL Server, `npx expo export --platform android` pass 100%. |

---

## 6. MA TRẬN QUẢN LÝ RỦI RO KHI TÁI CẤU TRÚC

| Rủi ro tiềm ẩn | Tác động | Biện pháp giảm thiểu |
| :--- | :--- | :--- |
| **1. Người dùng thường mất lối vào chức năng sau khi ẩn Sidebar** | Người dùng đã đăng nhập (`USER`) không thấy nút mở *"Chuyến Đi Của Tôi"* hoặc *"Yêu Thích"*. | Đưa đầy đủ nút **Chuyến Đi Của Tôi** (kèm badge số đơn), **Cộng Đồng**, **Yêu Thích**, **Thông Báo** lên Top Navbar & menu Responsive trước khi ẩn Sidebar cho non-admin. |
| **2. Chặn `optionalAuth` làm gãy script test hoặc luồng cũ quên gửi JWT** | Test Tuần 5/6/7 hoặc request từ `BookingModal` / `AdminDashboard` bị `401`. | Cập nhật đồng bộ header `Authorization` tại tất cả `fetch` trong Frontend trước; sau đó chạy lại toàn bộ bộ test `test_payment_and_rbac.js`, `test_e2e_features.js`, `test_week7_operations.js` và `test_week8_optimization.js`. |
| **3. Tách file `server/src/index.js` & `AdminDashboard.jsx` phát sinh lỗi import/circular dependency** | Server không khởi động hoặc giao diện Admin trắng trang. | Tách từng lớp nhỏ (`utils` → `services` → `routes`), chạy `node -c` / `vite build` / smoke tests sau mỗi bước tách thay vì refactor một lần quá lớn. |
| **4. Mất biến môi trường / khác biệt cấu hình `STAFF` với Left Sidebar** | Nhân viên vận hành (`STAFF`) không mở được Sidebar nếu họ thuộc đội vận hành. | Tách rõ hằng cấu hình quyền Sidebar (chỉ Admin `['SUPER_ADMIN', 'ADMIN']` theo yêu cầu hiện tại, sẵn sàng bật thêm `'STAFF'` bằng 1 dòng cấu hình nếu Ban quản trị yêu cầu). |

---

## 7. LỊCH TRÌNH TRIỂN KHAI ĐỀ XUẤT TRONG TUẦN 8

- **Ngày 1 — Phân quyền Left Sidebar & Dọn Navbar (Mục 8.1):** Hoàn thiện hiển thị Sidebar chỉ dành cho Admin đăng nhập, bổ sung nút *"Chuyến Đi Của Tôi"* lên Navbar, xử lý layout full-width cho Guest/User và xóa dead code `CountUpPreloader.*`.
- **Ngày 2 — Vá toàn bộ lỗi liên thông Client ↔ Server (Mục 8.2):** Sửa `TourDetailModal` (`adminReply`), `CommunitySection` (`onSelectTour` & props), `NotificationHub` (`isRead`, `data`, `bookingCode`), `BookingModal` (Coupon API, Auth header, QR preview) và `AuthModal`.
- **Ngày 3 — Bảo mật API & Tối ưu SQL / Cache (Mục 8.3 & 8.6):** Loại bỏ `optionalAuth` ở route admin/cá nhân, xóa `/api/auth/users` & login trùng, bảo vệ `like`/`review` moderation, nâng cấp SQL Transaction đặt vé & Cache LRU/Invalidation.
- **Ngày 4 — Tái cấu trúc Modularization Backend & Admin Dashboard (Mục 8.4):** Chia nhỏ `server/src/index.js` và `AdminDashboard.jsx`, bổ sung CRUD thật cho Coupon & Schedule Inventory.
- **Ngày 5 — Code Splitting, CSS Cleanup, Accessibility & Xử lý 73 Cảnh báo Oxlint (Mục 8.5 & 8.8):** Áp dụng `React.lazy`, tách `App.css`, đưa `oxlint` về `0 warnings`, khôi phục khả năng tiếp cận WCAG.
- **Ngày 6 — Tối ưu Mobile Expo Go, Chatbot & URL Filter/Skeleton (Mục 8.7 & 8.9):** Vá lỗi `ExploreScreen`, `CommunityScreen`, `NotificationsScreen`, bổ sung hủy vé & timeout mạng trên Mobile.
- **Ngày 7 — Kiểm thử Toàn diện Tuần 8 & Đóng gói (Mục 8.10):** Chạy toàn bộ regression tests (`test_payment_and_rbac.js`, `test_week7_operations.js`, `test_week8_optimization.js`), kiểm tra `lint` / `build` / `expo export` và cập nhật báo cáo nghiệm thu.
