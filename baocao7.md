# BÁO CÁO KẾ HOẠCH TRIỂN KHAI CHI TIẾT TUẦN 7 (GIAI ĐOẠN 7)
# HỆ THỐNG ĐẶT TOUR DU LỊCH TRỰC TUYẾN & ĐA NỀN TẢNG - TRAVEL WITH ME
**Thời gian lập kế hoạch:** 29/11/2026  
**Phiên bản mục tiêu:** v1.7.0 (Production-Ready Enterprise & Cross-Platform Edition)  
**Kho lưu trữ GitHub:** [Travel-with-me](https://github.com/nguyenquochung130425/Travel-with-me.git)

---

## MỤC LỤC
1. [TỔNG QUAN BỐI CẢNH & MỤC TIÊU CHIẾN LƯỢC TUẦN 7](#1-tổng-quan-bối-cảnh--mục-tiêu-chiến-lược-tuần-7)
2. [KIẾN TRÚC LUỒNG NGHIỆP VỤ & ĐỐI SOÁT KHÉP KÍN TUẦN 7](#2-kiến-trúc-luồng-nghiệp-vụ--đối-soát-khép-kín-tuần-7)
   - [2.1. Sơ đồ Tuần tự (Sequence Diagram) Đối soát VietQR Webhook & Soát vé Check-in QR](#21-sơ-đồ-tuần-tự-sequence-diagram-đối-soát-vietqr-webhook--soát-vé-check-in-qr)
   - [2.2. Sơ đồ Luồng Xử lý Yêu cầu Thiết kế Tour Đoàn & Báo giá Doanh nghiệp (B2B/MICE)](#22-sơ-đồ-luồng-xử-lý-yêu-cầu-thiết-kế-tour-đoàn--báo-giá-doanh-nghiệp-b2bmice)
3. [CHI TIẾT 10 HẠNG MỤC CÔNG VIỆC TRỌNG TÂM TUẦN 7 (7.1 – 7.10)](#3-chi-tiết-10-hạng-mục-công-việc-trọng-tâm-tuần-7-71--710)
   - [7.1. Hệ thống Quản trị Đối soát Giao dịch Ngân hàng & Xử lý Lệch tiền (`dbo.payment_transactions`)](#71-hệ-thống-quản-trị-đối-soát-giao-dịch-ngân-hàng--xử-lý-lệch-tiền-dbopayment_transactions)
   - [7.2. Phân hệ Soát vé & Check-in QR tại Điểm khởi hành cho Nhân viên Vận hành (`STAFF`)](#72-phân-hệ-soát-vé--check-in-qr-tại-điểm-khởi-hành-cho-nhân-viên-vận-hành-staff)
   - [7.3. Quản lý Yêu cầu Thiết kế Tour Đoàn, Teambuilding & Gala Dinner (`dbo.custom_tour_requests`)](#73-quản-lý-yêu-cầu-thiết-kế-tour-đoàn-teambuilding--gala-dinner-dbocustom_tour_requests)
   - [7.4. Cơ chế Tự động Thu hồi Giữ chỗ Đơn Quá hạn Thanh toán (Auto-Expiry & Slot Release Worker)](#74-cơ-chế-tự-động-thu-hồi-giữ-chỗ-đơn-quá-hạn-thanh-toán-auto-expiry--slot-release-worker)
   - [7.5. Nâng cấp Trợ lý Ảo AI Tư vấn Lịch trình & Gợi ý Cá nhân hóa trên 40 Tour](#75-nâng-cấp-trợ-lý-ảo-ai-tư-vấn-lịch-trình--gợi-ý-cá-nhân-hóa-trên-40-tour)
   - [7.6. Hệ thống Nhật ký Kiểm toán Bảo mật & Lịch sử Thao tác Quản trị (`dbo.audit_logs`)](#76-hệ-thống-nhật-ký-kiểm-toán-bảo-mật--lịch-sử-thao-tác-quản-trị-dboaudit_logs)
   - [7.7. Xuất Báo cáo Tài chính Đa định dạng (CSV / PDF Hóa đơn Điện tử & Danh sách Đoàn)](#77-xuất-báo-cáo-tài-chính-đa-định-dạng-csv--pdf-hóa-đơn-điện-tử--danh-sách-đoàn)
   - [7.8. Tối ưu hóa Cơ sở Dữ liệu SQL Server (Indexing, Query Tuning) & Chịu tải 40+ Tour](#78-tối-ưu-hóa-cơ-sở-dữ-liệu-sql-server-indexing-query-tuning--chịu-tải-40-tour)
   - [7.9. Kiểm thử Tích hợp Liên nền tảng (Cross-Platform E2E: Web ↔ Mobile Expo Go ↔ SQL Server)](#79-kiểm-thử-tích-hợp-liên-nền-tảng-cross-platform-e2e-web--mobile-expo-go--sql-server)
   - [7.10. Đóng gói Triển khai (1-Click Setup), Hoàn thiện Tài liệu & Kịch bản Live Demo Nghiệm thu](#710-đóng-gói-triển-khai-1-click-setup-hoàn-thiện-tài-liệu--kịch-bản-live-demo-nghiệm-thu)
4. [THIẾT KẾ MỞ RỘNG CƠ SỞ DỮ LIỆU & CHỈ MỤC SQL SERVER TUẦN 7](#4-thiết-kế-mở-rộng-cơ-sở-dữ-liệu--chỉ-mục-sql-server-tuần-7)
5. [ĐẶC TẢ CÁC RESTFUL API MỚI DỰ KIẾN BỔ SUNG TRONG TUẦN 7](#5-đặc-tả-các-restful-api-mới-dự-kiến-bổ-sung-trong-tuần-7)
6. [KẾ HOẠCH KIỂM THỬ NGHIỆM THU TOÀN DIỆN TUẦN 7 (12 TEST CASES)](#6-kế-hoạch-kiểm-thử-nghiệm-thu-toàn-diện-tuần-7-12-test-cases)
7. [QUẢN TRỊ RỦI RO & PHƯƠNG ÁN DỰ PHÒNG KỸ THUẬT](#7-quản-trị-rủi-ro--phương-án-dự-phòng-kỹ-thuật)
8. [LỊCH TRÌNH PHÂN CÔNG CHI TIẾT 7 NGÀY & KỊCH BẢN DEMO BẢO VỆ ĐỒ ÁN](#8-lịch-trình-phân-công-chi-tiết-7-ngày--kịch-bản-demo-bảo-vệ-đồ-án)

---

## 1. TỔNG QUAN BỐI CẢNH & MỤC TIÊU CHIẾN LƯỢC TUẦN 7

Sau 6 tuần phát triển liên tục, dự án **Travel With Me** đã hoàn thiện bộ khung chức năng đa nền tảng (Web React + Vite, Mobile React Native + Expo Go, Backend Node.js/Express và cơ sở dữ liệu Microsoft SQL Server):
- **Giai đoạn 1 – 5:** Hoàn thành luồng đặt tour chống Overbooking, quản trị Bento Dashboard, đánh giá minh bạch từ đơn `COMPLETED`, cộng đồng du lịch UGC, trung tâm thông báo đa kênh (`Zalo ZNS`, `SMS`, `Email`, `In-App`), đa ngôn ngữ (`VI/EN`), đa tiền tệ (`VND/USD/EUR/JPY`), bộ nhớ đệm `FastCache` và ứng dụng di động trên **Expo Go**.
- **Giai đoạn 6 (Vừa hoàn tất):**
  1. Thiết kế lại toàn diện giao diện **Trang chủ (Client Portal)** với 11 phân khu hiện đại, giữ nguyên thanh điều hướng `Sidebar` và `Navbar`.
  2. Mở rộng quy mô dữ liệu lên **40 tour du lịch đặc sắc** khắp 3 miền Bắc – Trung – Nam trên SQL Server.
  3. **Hoàn thiện thanh toán QR thực tế (2.1):** Chuẩn hóa VietQR EMVCo (`TWMPAY <bookingCode>`), khởi tạo đơn ở trạng thái `PENDING_PAYMENT` (khóa vé QR khi chưa thanh toán), xây dựng bảng `dbo.payment_transactions` và cổng Webhook `/api/payments/webhook/vietqr` xử lý 4 kịch bản (*Đúng số tiền, Sai số tiền, Giao dịch trùng Idempotency, Quá hạn*).
  4. **Chuẩn hóa phân quyền người dùng RBAC (2.2):** Thiết lập ma trận quyền nghiêm ngặt cho 3 nhóm tài khoản (`SUPER_ADMIN`, `STAFF`, `USER`), kiểm tra JWT tại từng API, chống truy cập trái quyền (`HTTP 403`) và chống truy cập dữ liệu chéo tài khoản (`IDOR Protection`).

### Mục tiêu Chiến lược của Tuần 7:
**Tuần 7** là giai đoạn **Hoàn thiện Vận hành Doanh nghiệp (Enterprise Operations), Tối ưu hóa Hiệu năng – Bảo mật & Đóng gói Nghiệm thu Tổng thể**, tập trung giải quyết 4 bài toán cuối cùng để đưa sản phẩm đạt độ chín thực tế cao nhất:
1. **Khép kín luồng Hậu thanh toán & Vận hành hiện trường:** Quản lý đối soát giao dịch Webhook trên Admin, xử lý đơn chuyển khoản lệch số tiền, tự động thu hồi ghế các đơn quá hạn 15 phút và trang bị công cụ **Soát vé QR Check-in** cho Hướng dẫn viên (`STAFF`) tại điểm đón khách.
2. **Số hóa luồng Khách hàng Doanh nghiệp (B2B / Tour Đoàn):** Lưu trữ và quản lý toàn bộ yêu cầu *"Thiết kế Tour đoàn, Teambuilding & Gala Dinner"* từ Trang chủ vào SQL Server để nhân viên điều hành tiếp nhận và báo giá.
3. **Kiểm toán Bảo mật (Audit Logs) & Tối ưu Hiệu năng SQL Server:** Ghi nhận lịch sử thao tác nhạy cảm của Admin/Staff, đánh chỉ mục (Indexing) tối ưu hóa truy vấn cho 40+ tour và hàng nghìn bản ghi giao dịch.
4. **Kiểm thử Liên nền tảng & Chuẩn bị Bảo vệ Đồ án:** Kiểm thử đồng bộ tức thời giữa Web và Mobile Expo Go, hoàn thiện kịch bản 1-Click Setup và kịch bản thuyết trình Live Demo.

---

## 2. KIẾN TRÚC LUỒNG NGHIỆP VỤ & ĐỐI SOÁT KHÉP KÍN TUẦN 7

### 2.1. Sơ đồ Tuần tự (Sequence Diagram) Đối soát VietQR Webhook & Soát vé Check-in QR

```mermaid
sequenceDiagram
    autonumber
    actor Customer as 👤 Khách hàng (Web / Expo Go)
    participant API as ⚡ Backend API (Port 5000)
    participant SQL as 🗄️ SQL Server (TravelWithMe)
    participant Bank as 🏦 Cổng VietQR / Webhook
    actor Staff as 💼 Nhân viên Vận hành (STAFF)

    Customer->>API: POST /api/bookings (Đặt tour, giữ chỗ 15 phút)
    API->>SQL: INSERT dbo.bookings (status='PENDING_PAYMENT', qr_ticket_code=NULL)
    API-->>Customer: Trả về Mã đơn + Mã VietQR (Nội dung: TWMPAY TWM-...)
    Note over Customer,SQL: 🔒 Vé điện tử QR đang KHÓA (Chưa thanh toán)

    Customer->>Bank: Quét mã VietQR chuyển khoản trên App Ngân hàng
    Bank->>API: POST /api/payments/webhook/vietqr (Callback giao dịch)
    API->>SQL: Kiểm tra trùng gateway_tx_id trong dbo.payment_transactions

    alt Thanh toán ĐÚNG số tiền (paid_amount == expected_amount)
        API->>SQL: UPDATE dbo.bookings SET status='CONFIRMED', payment_status='PAID', qr_ticket_code='QR-...-VERIFIED'
        API->>SQL: INSERT dbo.payment_transactions (tx_status='SUCCESS')
        API->>SQL: INSERT dbo.notifications (TICKET_ISSUED qua Zalo ZNS)
        API-->>Customer: 🔓 Mở khóa & Hiển thị Vé Điện Tử Boarding Pass QR
    else Thanh toán SAI số tiền (paid_amount != expected_amount)
        API->>SQL: UPDATE dbo.bookings SET payment_status='AMOUNT_MISMATCH', qr_ticket_code=NULL
        API->>SQL: INSERT dbo.payment_transactions (tx_status='AMOUNT_MISMATCH')
        API-->>Customer: ⚠️ Cảnh báo lệch số tiền - Từ chối cấp vé QR
        Staff->>API: Đối soát & Xác nhận thu bổ sung trên Admin Portal
    end

    Note over Customer,Staff: 🚌 Ngày khởi hành: Check-in tại điểm đón
    Customer->>Staff: Xuất trình mã QR Vé điện tử trên điện thoại Expo Go
    Staff->>API: POST /api/admin/tickets/verify-checkin (Mã QR + JWT Staff)
    API->>SQL: Kiểm tra hiệu lực vé & UPDATE dbo.bookings SET status='IN_TOUR'
    API-->>Staff: ✅ Xác nhận Check-in hợp lệ (Hiển thị danh sách hành khách)
```

### 2.2. Sơ đồ Luồng Xử lý Yêu cầu Thiết kế Tour Đoàn & Báo giá Doanh nghiệp (B2B/MICE)

```mermaid
flowchart LR
    A["🌐 Khách hàng gửi Form\n'Thiết kế Tour Đoàn & Gala'\ntrên Trang chủ"] -->|"POST /api/custom-tours"| B[("🗄️ SQL Server\ndbo.custom_tour_requests\n(status = 'NEW')")]
    B -->|"Thông báo tức thời"| C["💼 Nhân viên Vận hành (STAFF)\nhoặc Super Admin"]
    C -->|"Liên hệ tư vấn\ntrong 30 phút"| D["📋 Cập nhật báo giá & Lịch trình\n(status = 'QUOTED')"]
    D -->|"Khách đồng ý chốt đoàn"| E["🎫 Chuyển đổi thành Đơn đặt tour\ndbo.bookings (status = 'CONFIRMED')"]
```

---

## 3. CHI TIẾT 10 HẠNG MỤC CÔNG VIỆC TRỌNG TÂM TUẦN 7 (7.1 – 7.10)

### 7.1. Hệ thống Quản trị Đối soát Giao dịch Ngân hàng & Xử lý Lệch tiền (`dbo.payment_transactions`)
- **Mục tiêu:** Cung cấp công cụ minh bạch cho bộ phận kế toán và vận hành theo dõi toàn bộ dòng tiền chuyển khoản qua VietQR và xử lý các trường hợp ngoại lệ.
- **Nội dung thực hiện:**
  - Xây dựng tab **"Đối soát Giao dịch VietQR"** trên Kênh Quản Trị (`AdminDashboard.jsx` & `ProfileAdminScreen.js`):
    - Hiển thị danh sách giao dịch từ bảng `dbo.payment_transactions` kèm bộ lọc theo trạng thái: *Tất cả*, *Thành công (`SUCCESS`)*, *Lệch số tiền (`AMOUNT_MISMATCH`)*, *Giao dịch trùng (`DUPLICATE`)*, *Quá hạn (`EXPIRED`)*.
    - Thống kê nhanh: Tổng số giao dịch Webhook nhận được, Tổng số tiền thực nhận qua cổng VietQR, Số đơn đang treo do chuyển khoản thiếu/dư tiền.
  - **Quy trình xử lý đơn `AMOUNT_MISMATCH` (Chuyển khoản sai số tiền):**
    - Khi khách chuyển thiếu tiền (ví dụ: đơn `6.500.000 đ` nhưng chuyển `6.000.000 đ`), hệ thống giữ đơn ở trạng thái khóa vé QR và hiển thị số tiền còn thiếu (`-500.000 đ`).
    - Trang bị chức năng **"Xác nhận Thu bổ sung / Cân đối Công nợ"** (`POST /api/admin/payments/:bookingCode/reconcile` – yêu cầu quyền `STAFF` hoặc `SUPER_ADMIN`): sau khi khách chuyển khoản bù phần thiếu, nhân viên bấm đối soát để hệ thống ghi nhận giao dịch bổ sung, chuyển đơn sang `PAID` / `CONFIRMED` và phát hành mã vé QR chính thức.

### 7.2. Phân hệ Soát vé & Check-in QR tại Điểm khởi hành cho Nhân viên Vận hành (`STAFF`)
- **Mục tiêu:** Ứng dụng thực tế mã vé điện tử `QR-<bookingCode>-VERIFIED-<txId>` vào khâu đón khách khởi hành, ngăn chặn vé giả, vé chưa thanh toán hoặc vé đã hủy.
- **Nội dung thực hiện:**
  - Xây dựng công cụ **"Soát Vé & Check-in Khởi Hành (QR Gatekeeper)"** cho tài khoản `STAFF` và `SUPER_ADMIN` trên cả Web và Mobile Expo Go:
    - Cho phép nhập hoặc quét chuỗi mã QR trên vé điện tử của hành khách (`POST /api/admin/tickets/verify-checkin`).
    - Hệ thống thực hiện 4 bước kiểm tra bảo mật trong SQL Server:
      1. Mã vé có tồn tại trong `dbo.bookings` không?
      2. Đơn hàng đã được thanh toán hợp lệ (`payment_status === 'PAID'`) chưa? (Nếu đơn `PENDING_PAYMENT`, `AMOUNT_MISMATCH` hoặc `EXPIRED` → cảnh báo đỏ **"VÉ CHƯA THANH TOÁN / KHÔNG HỢP LỆ"**).
      3. Đơn hàng có bị hủy hoặc hoàn tiền (`CANCELLED` / `REFUNDED`) không?
      4. Vé đã được check-in trước đó chưa (chống sử dụng 1 vé QR cho 2 đoàn khác nhau)?
    - Khi vé hợp lệ: Hiển thị đầy đủ danh sách hành khách đi cùng (Người lớn, Trẻ em, CCCD/Ngày sinh), cập nhật trạng thái đơn sang **`IN_TOUR` (Đang đi tour)** và gửi thông báo chào mừng lên hành trình cho du khách.

### 7.3. Quản lý Yêu cầu Thiết kế Tour Đoàn, Teambuilding & Gala Dinner (`dbo.custom_tour_requests`)
- **Mục tiêu:** Hoàn thiện luồng dữ liệu thật cho phân khu *"Thiết kế Tour đoàn, Teambuilding & Gala Dinner theo yêu cầu"* trên giao diện Trang chủ mới.
- **Nội dung thực hiện:**
  - Khởi tạo bảng `dbo.custom_tour_requests` trong SQL Server để lưu trữ toàn bộ thông tin biểu mẫu báo giá đoàn từ khách hàng.
  - Khi khách hàng điền form trên Trang chủ và nhấn **"Gửi yêu cầu thiết kế tour ngay"**:
    - Gửi request `POST /api/custom-tours` lưu trực tiếp vào SQL Server kèm mã yêu cầu định danh (ví dụ: `REQ-20261129-1042`).
    - Tự động tạo thông báo trong Notification Hub xác nhận đã tiếp nhận yêu cầu thiết kế tour riêng.
  - Trên Kênh Quản Trị (`STAFF` & `SUPER_ADMIN`):
    - Bổ sung danh sách quản lý **Yêu cầu Tour Đoàn (B2B/MICE)** cho phép nhân viên vận hành xem chi tiết yêu cầu (số lượng khách, ngân sách dự kiến, yêu cầu Gala Dinner/Flycam), ghi chú phương án báo giá và cập nhật trạng thái (`NEW` → `CONTACTED` → `QUOTED` → `CONFIRMED` / `CANCELLED`).

### 7.4. Cơ chế Tự động Thu hồi Giữ chỗ Đơn Quá hạn Thanh toán (Auto-Expiry & Slot Release Worker)
- **Mục tiêu:** Đảm bảo các đơn đặt tour giữ chỗ nhưng khách không thanh toán sau thời gian quy định (15 phút) sẽ tự động được giải phóng ghế (`booked_slots`) để khách hàng khác có thể đặt.
- **Nội dung thực hiện:**
  - Xây dựng tiến trình nền (Background Worker / Scheduled Job chạy định kỳ mỗi 60 giây trên Backend Express) hoặc API kích hoạt quét đơn quá hạn (`POST /api/admin/bookings/sweep-expired`):
    - Truy vấn các đơn trong `dbo.bookings` có `booking_status = 'PENDING_PAYMENT'` và `payment_status = 'PENDING'` đã vượt quá thời hạn giữ chỗ.
    - Tự động chuyển trạng thái sang `booking_status = 'EXPIRED'`, `payment_status = 'EXPIRED'`, `qr_ticket_code = NULL`.
    - Hoàn trả lại đúng số lượng ghế (`num_adults + num_children`) vào bảng `dbo.tour_schedules` (`booked_slots = booked_slots - @seats`, mở lại trạng thái `AVAILABLE` nếu trước đó lịch trình bị `SOLD_OUT`).
    - Ghi nhận vào bảng `dbo.payment_transactions` và gửi thông báo nhắc khách hàng nếu muốn đặt lại.

### 7.5. Nâng cấp Trợ lý Ảo AI Tư vấn Lịch trình & Gợi ý Cá nhân hóa trên 40 Tour
- **Mục tiêu:** Nâng cấp `ChatbotWidget.jsx` để tận dụng tối đa bộ dữ liệu **40 tour du lịch** khắp 3 miền vừa được bổ sung vào SQL Server.
- **Nội dung thực hiện:**
  - Huấn luyện bộ quy tắc tư vấn thông minh của Chatbot theo:
    - **Quỹ thời gian:** Gợi ý ngay các tour `2 Ngày 1 Đêm` (Hạ Long, Lan Hạ, Ninh Bình, Mộc Châu, Tà Xùa, Pù Luông, Mai Châu, Tam Đảo, Yên Tử, Cù Lao Chàm, Tà Đùng, Cần Thơ, Châu Đốc, Tây Ninh, Hồ Tràm), `3N2Đ – 4N3Đ` (Đà Nẵng, Phú Quốc, Sa Pa, Hà Giang, Bản Giốc, Mù Cang Chải, Cô Tô, Huế, Quảng Bình, Quy Nhơn, Phú Yên, Nha Trang, Đà Lạt, Măng Đen, Côn Đảo, Nam Du), hoặc `5–6 Ngày` (Liên tuyến Miền Trung, Nha Trang – Đà Lạt, Lục tỉnh Miền Tây, Grand Tour Xuyên Việt).
    - **Ngân sách & Sở thích:** Gợi ý tour dưới 3 triệu, từ 3–6 triệu, hoặc tour nghỉ dưỡng 5 sao cao cấp kèm nút bấm mở trực tiếp cửa sổ đặt tour ngay trong khung chat.
    - **Hỗ trợ tra cứu nhanh mã đơn & hướng dẫn thanh toán VietQR:** Khách nhập mã đơn `TWM-...` vào khung chat sẽ được trả về trạng thái thanh toán và hướng dẫn nội dung chuyển khoản `TWMPAY <Mã_đơn>`.

### 7.6. Hệ thống Nhật ký Kiểm toán Bảo mật & Lịch sử Thao tác Quản trị (`dbo.audit_logs`)
- **Mục tiêu:** Nâng cao tính an toàn và trách nhiệm giải trình trong mô hình phân quyền RBAC (`2.2`), ghi vết mọi thao tác quan trọng hoặc các lần truy cập trái quyền bị hệ thống chặn.
- **Nội dung thực hiện:**
  - Tạo bảng `dbo.audit_logs` trên SQL Server lưu trữ: `log_id`, `actor_user_id`, `actor_email`, `actor_role`, `action_type` (`CHANGE_USER_ROLE`, `UPDATE_BOOKING_STATUS`, `CREATE_TOUR`, `DELETE_TOUR`, `VERIFY_QR_WEBHOOK`, `RBAC_UNAUTHORIZED_ATTEMPT`, `IDOR_BLOCKED`), `target_entity`, `ip_address`, `detail_message`, `created_at`.
  - Tự động ghi log khi:
    - `SUPER_ADMIN` thay đổi vai trò của tài khoản khác (`USER` ↔ `STAFF` ↔ `SUPER_ADMIN`).
    - `STAFF` hoặc `SUPER_ADMIN` cập nhật trạng thái đơn đặt tour hoặc đối soát thanh toán.
    - Hệ thống phát hiện và chặn một yêu cầu truy cập trái quyền (`HTTP 403 Forbidden` hoặc `IDOR`).
  - Hiển thị bảng **"Nhật ký Bảo mật & Kiểm toán (Security Audit Logs)"** trong tab Phân quyền RBAC của `SUPER_ADMIN`.

### 7.7. Xuất Báo cáo Tài chính Đa định dạng (CSV / PDF Hóa đơn Điện tử & Danh sách Đoàn)
- **Mục tiêu:** Hỗ trợ công tác kế toán và điều hành tour xuất chứng từ chuyên nghiệp từ dữ liệu SQL Server.
- **Nội dung thực hiện:**
  - Nâng cấp tính năng xuất dữ liệu cho `SUPER_ADMIN` và `STAFF`:
    - **Đối với `STAFF` (Nhân viên vận hành):** Xuất danh sách hành khách theo từng lịch khởi hành (Manifest Đoàn đi tour gồm Họ tên, Năm sinh, CCCD, SĐT, Ghi chú ăn chay/dị ứng, Trạng thái Check-in QR) ra file CSV chuẩn UTF-8 BOM (mở trực tiếp trên Microsoft Excel không lỗi font tiếng Việt).
    - **Đối với `SUPER_ADMIN`:** Xuất báo cáo tổng hợp doanh thu & đối soát giao dịch VietQR theo tháng, kèm mẫu in **Hóa đơn / Xác nhận Thanh toán Điện tử** trên trình duyệt.

### 7.8. Tối ưu hóa Cơ sở Dữ liệu SQL Server (Indexing, Query Tuning) & Chịu tải 40+ Tour
- **Mục tiêu:** Đảm bảo tốc độ truy vấn SQL Server luôn đạt `< 15ms` (và `< 5ms` qua tầng FastCache) ngay cả khi dữ liệu mở rộng lên 40 tour, hàng trăm lịch khởi hành và hàng nghìn giao dịch.
- **Nội dung thực hiện:**
  - Xây dựng script tối ưu hóa CSDL `server/sql/005_week7_operations_and_indexes.sql`:
    - Tạo các chỉ mục tăng tốc tìm kiếm và đối soát:
      - `IX_bookings_user_status` trên `dbo.bookings(user_id, booking_status, payment_status)`
      - `IX_bookings_code` trên `dbo.bookings(booking_code)`
      - `IX_payment_tx_booking` trên `dbo.payment_transactions(booking_code, tx_status)`
      - `IX_tours_active_cat_dest` trên `dbo.tours(is_active, category_id, destination_id)`
  - Thực hiện kiểm thử tải (Benchmark / Stress Test) với 50–100 request đồng thời vào `/api/tours`, `/api/bookings` và `/api/payments/webhook/vietqr` để kiểm chứng cơ chế chống Overbooking và chống giao dịch trùng (Idempotency) dưới áp lực đồng thời (Concurrency).

### 7.9. Kiểm thử Tích hợp Liên nền tảng (Cross-Platform E2E: Web ↔ Mobile Expo Go ↔ SQL Server)
- **Mục tiêu:** Đảm bảo trải nghiệm xuyên suốt, không có độ lệch trạng thái giữa Web Portal và Mobile App trên **Expo Go**.
- **Nội dung thực hiện:**
  - Thực hiện chuỗi kiểm thử liên thông 4 bước trên thiết bị thật:
    1. Khách hàng đăng ký tài khoản mới trên **điện thoại (Expo Go)** → kiểm tra danh sách chuyến đi trống (`0` đơn) và tài khoản xuất hiện ngay trong tab **Tài khoản & Phân quyền (RBAC)** của `SUPER_ADMIN` trên **Web**.
    2. Khách đặt 1 tour trong danh mục 40 tour trên **Expo Go** → đơn xuất hiện ở trạng thái `PENDING_PAYMENT` (khóa vé QR) trên cả Mobile và Web.
    3. Kích hoạt Webhook thanh toán VietQR đúng số tiền → vé điện tử QR tự động mở khóa đồng thời trên cả màn hình điện thoại **Expo Go** và trình duyệt **Web**.
    4. Nhân viên vận hành (`STAFF`) xác nhận hoàn thành chuyến đi (`COMPLETED`) → khách hàng mở **Expo Go** gửi đánh giá 5 sao kèm ảnh thực tế → đánh giá hiển thị ngay trên trang chi tiết tour của Web và Mobile.

### 7.10. Đóng gói Triển khai (1-Click Setup), Hoàn thiện Tài liệu & Kịch bản Live Demo Nghiệm thu
- **Mục tiêu:** Sẵn sàng 100% cho buổi báo cáo và chấm điểm nghiệm thu đồ án.
- **Nội dung thực hiện:**
  - Tạo script hợp nhất `npm run setup:all` (tự động kiểm tra kết nối SQL Server, chạy toàn bộ migrations `001` → `005`, nạp đủ 40 tour, tài khoản 3 cấp `SUPER_ADMIN` / `STAFF` / `USER`, đơn hàng mẫu và bài viết cộng đồng).
  - Hoàn thiện báo cáo tổng kết và bộ kịch bản trình diễn **Live Demo 10 phút** theo từng vai trò.

---

## 4. THIẾT KẾ MỞ RỘNG CƠ SỞ DỮ LIỆU & CHỈ MỤC SQL SERVER TUẦN 7

Dự kiến bổ sung script migration `server/sql/005_week7_operations_and_indexes.sql` với cấu trúc DDL sau:

```sql
-- 1. Bảng lưu trữ yêu cầu Thiết kế Tour Đoàn, Teambuilding & Gala Dinner (B2B/MICE)
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'custom_tour_requests')
BEGIN
    CREATE TABLE dbo.custom_tour_requests (
        request_id BIGINT IDENTITY(1,1) PRIMARY KEY,
        request_code VARCHAR(50) NOT NULL UNIQUE,
        user_id BIGINT NULL,
        contact_name NVARCHAR(150) NOT NULL,
        contact_phone VARCHAR(30) NOT NULL,
        destination NVARCHAR(150) NULL,
        guest_count NVARCHAR(50) NULL,
        departure_date VARCHAR(40) NULL,
        estimated_budget NVARCHAR(100) NULL,
        special_requirements NVARCHAR(MAX) NULL,
        request_status VARCHAR(30) NOT NULL DEFAULT 'NEW', -- NEW, CONTACTED, QUOTED, CONFIRMED, CANCELLED
        staff_notes NVARCHAR(MAX) NULL,
        handled_by BIGINT NULL,
        created_at DATETIME DEFAULT GETDATE(),
        updated_at DATETIME DEFAULT GETDATE()
    );
END;

-- 2. Bảng Nhật ký Kiểm toán Bảo mật & Phân quyền RBAC (Security Audit Logs)
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'audit_logs')
BEGIN
    CREATE TABLE dbo.audit_logs (
        log_id BIGINT IDENTITY(1,1) PRIMARY KEY,
        actor_user_id BIGINT NULL,
        actor_email NVARCHAR(150) NULL,
        actor_role VARCHAR(40) NULL,
        action_type VARCHAR(60) NOT NULL,
        target_ref VARCHAR(120) NULL,
        status_code INT NOT NULL DEFAULT 200,
        detail_message NVARCHAR(500) NULL,
        created_at DATETIME DEFAULT GETDATE()
    );
END;

-- 3. Các Chỉ mục (Non-Clustered Indexes) tối ưu hiệu năng truy vấn 40+ Tours & VietQR
IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_bookings_user_status')
    CREATE NONCLUSTERED INDEX IX_bookings_user_status
    ON dbo.bookings(user_id, booking_status, payment_status) INCLUDE (booking_code, total_amount, qr_ticket_code);

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_payment_tx_booking_code')
    CREATE NONCLUSTERED INDEX IX_payment_tx_booking_code
    ON dbo.payment_transactions(booking_code, tx_status);
```

---

## 5. ĐẶC TẢ CÁC RESTFUL API MỚI DỰ KIẾN BỔ SUNG TRONG TUẦN 7

| STT | Phương thức & Endpoint | Phân quyền (RBAC) | Mô tả chức năng nghiệp vụ |
| :---: | :--- | :---: | :--- |
| **1** | `GET /api/admin/payments/transactions` | `STAFF`, `SUPER_ADMIN` | Lấy toàn bộ lịch sử giao dịch Webhook VietQR từ bảng `dbo.payment_transactions` kèm bộ lọc trạng thái. |
| **2** | `POST /api/admin/payments/:bookingCode/reconcile` | `STAFF`, `SUPER_ADMIN` | Xác nhận thu bổ sung / cân đối công nợ cho đơn chuyển khoản sai số tiền (`AMOUNT_MISMATCH`) và cấp vé QR. |
| **3** | `POST /api/admin/tickets/verify-checkin` | `STAFF`, `SUPER_ADMIN` | Quét và kiểm tra hiệu lực mã vé điện tử `QR-<bookingCode>-VERIFIED-...`, chuyển trạng thái đơn sang `IN_TOUR`. |
| **4** | `POST /api/admin/bookings/sweep-expired` | `STAFF`, `SUPER_ADMIN` | Quét các đơn `PENDING_PAYMENT` quá hạn giữ chỗ 15 phút, chuyển sang `EXPIRED` và thu hồi ghế trống. |
| **5** | `POST /api/custom-tours` | Công khai / `USER` | Gửi yêu cầu thiết kế Tour Đoàn, Teambuilding & Gala Dinner từ Trang chủ lưu vào `dbo.custom_tour_requests`. |
| **6** | `GET /api/admin/custom-tours` | `STAFF`, `SUPER_ADMIN` | Xem danh sách yêu cầu thiết kế Tour Đoàn của khách hàng doanh nghiệp / gia đình. |
| **7** | `PATCH /api/admin/custom-tours/:id/status` | `STAFF`, `SUPER_ADMIN` | Cập nhật trạng thái xử lý & ghi chú báo giá cho yêu cầu Tour Đoàn (`CONTACTED`, `QUOTED`, `CONFIRMED`). |
| **8** | `GET /api/admin/audit-logs` | Chỉ `SUPER_ADMIN` | Truy xuất nhật ký kiểm toán bảo mật, lịch sử đổi vai trò RBAC và các lần chặn truy cập trái quyền (`403`). |

---

## 6. KẾ HOẠCH KIỂM THỬ NGHIỆM THU TOÀN DIỆN TUẦN 7 (12 TEST CASES)

| Mã TC | Nhóm chức năng | Kịch bản kiểm thử chi tiết | Kết quả kỳ vọng (Expected Result) |
| :---: | :--- | :--- | :--- |
| **W7-TC01** | **Thanh toán QR (2.1)** | Tạo đơn đặt tour mới qua VietQR, kiểm tra dữ liệu trả về trước khi gọi Webhook | Đơn ở trạng thái `PENDING_PAYMENT`, `paymentStatus = 'PENDING'`, `qrCodeToken = null`, sinh đúng nội dung `TWMPAY <Mã_đơn>`. |
| **W7-TC02** | **Thanh toán QR (2.1)** | Gửi Webhook thanh toán **thiếu 500.000 đ** so với tổng tiền đơn | Trả về `HTTP 422 AMOUNT_MISMATCH`, ghi log vào `dbo.payment_transactions`, giữ nguyên khóa vé QR (`qrCodeToken = null`). |
| **W7-TC03** | **Thanh toán QR (2.1)** | Nhân viên vận hành (`STAFF`) thực hiện đối soát thu bổ sung phần tiền thiếu hoặc khách chuyển đủ tiền | Đơn chuyển sang `CONFIRMED` + `PAID`, hệ thống sinh mã vé `QR-<bookingCode>-VERIFIED-...` và gửi thông báo Zalo ZNS. |
| **W7-TC04** | **Thanh toán QR (2.1)** | Gửi lặp lại 2 lần cùng một `gatewayTransactionId` vào cổng Webhook | Lần thứ 2 trả về `isDuplicate: true` (`DUPLICATE_TRANSACTION`), không tạo bản ghi trùng trong SQL Server. |
| **W7-TC05** | **Quá hạn & Thu hồi ghế** | Đơn `PENDING_PAYMENT` quá thời hạn giữ chỗ hoặc nhận sự kiện `EXPIRED` | Đơn chuyển sang `EXPIRED`, số ghế tạm giữ được cộng trả lại vào `dbo.tour_schedules`, từ chối cấp vé QR. |
| **W7-TC06** | **Soát vé QR Check-in** | `STAFF` quét mã vé QR hợp lệ vs mã vé của đơn chưa thanh toán / đã hủy | Vé hợp lệ hiển thị danh sách khách & chuyển đơn sang `IN_TOUR`; vé chưa thanh toán hoặc đã hủy bị từ chối kèm cảnh báo đỏ. |
| **W7-TC07** | **Phân quyền RBAC (2.2)** | Tài khoản `USER` gọi API `/api/admin/dashboard`, `/api/admin/users`, `/api/admin/bookings` | Toàn bộ request bị chặn với mã `HTTP 403 Forbidden`, ghi nhận vào bảng `dbo.audit_logs`. |
| **W7-TC08** | **Chống IDOR (2.2)** | Tài khoản `USER` (ID `#3`) cố tình truyền `?userId=1` hoặc gọi API hủy đơn của User `#1` | Hệ thống chặn ngay với mã `HTTP 403 RBAC_IDOR_FORBIDDEN`, bảo vệ tuyệt đối dữ liệu cá nhân từng khách hàng. |
| **W7-TC09** | **Giới hạn quyền `STAFF`** | Tài khoản `STAFF` xử lý đơn hàng (`/api/admin/bookings`) vs cố đổi vai trò tài khoản (`/api/admin/users/:id/role`) hoặc xóa tour | Xử lý đơn hàng thành công (`HTTP 200`); thao tác đổi quyền hoặc xóa tour/xóa cache bị chặn (`HTTP 403`). |
| **W7-TC10** | **Quyền `SUPER_ADMIN`** | `SUPER_ADMIN` nâng quyền 1 tài khoản từ `USER` lên `STAFF` trên bảng Phân quyền SQL Server | Cập nhật `role_id` thành công trong `dbo.users`, ghi nhận vào `dbo.audit_logs`. |
| **W7-TC11** | **Nghiệp vụ Tour Đoàn** | Khách gửi form *"Nhận lịch trình & báo giá đoàn"* trên Trang chủ mới | Lưu bản ghi vào `dbo.custom_tour_requests`; `STAFF` nhìn thấy ngay yêu cầu trên Kênh Quản Trị và cập nhật trạng thái báo giá. |
| **W7-TC12** | **Đồng bộ 40 Tour Web & Expo** | Kiểm tra danh mục 40 tour trên Trang chủ Web và ứng dụng di động **Expo Go** | Hiển thị đủ 40 tour không trùng lặp ảnh, lọc theo điểm đến/thời lượng chính xác, tốc độ phản hồi `< 15ms`. |

---

## 7. QUẢN TRỊ RỦI RO & PHƯƠNG ÁN DỰ PHÒNG KỸ THUẬT

| STT | Rủi ro kỹ thuật / Vận hành | Mức độ | Giải pháp phòng ngừa & Dự phòng trong Tuần 7 |
| :---: | :--- | :---: | :--- |
| **1** | **Mất kết nối mạng hoặc độ trễ khi chờ Webhook ngân hàng trên trình duyệt / điện thoại** | Cao | Tích hợp cơ chế **Auto-Polling 4 giây/lần** kết hợp nút **"Kiểm tra kết quả giao dịch SQL"** thủ công; giữ nguyên trạng thái đơn trong `dbo.bookings` để khách mở lại bất cứ lúc nào cũng không mất giao dịch. |
| **2** | **Khách hàng chuyển khoản sai số tiền hoặc quên ghi mã đơn `TWMPAY TWM-...`** | Trung bình | Cung cấp nút **"Sao chép"** 1 chạm cho cả Số tài khoản và Nội dung chuyển khoản; bổ sung chức năng **Đối soát thủ công (`Reconcile`)** cho `STAFF` và `SUPER_ADMIN` trên Kênh Quản Trị. |
| **3** | **Khác biệt mạng Wi-Fi / Tường lửa chặn kết nối giữa điện thoại Expo Go và Laptop khi thuyết trình bảo vệ** | Cao | Chuẩn bị sẵn 2 chế độ: **Chế độ 1 (Mobile Hotspot nội bộ)** với bộ tự động nhận diện IP LAN và **Chế độ 2 (`npx expo start --tunnel`)** kèm ô nhập nhanh Server URL ngay trên màn hình Tài khoản của ứng dụng. |
| **4** | **Xung đột IPv4 / IPv6 (`localhost` vs `127.0.0.1`) trên Windows làm Vite Proxy báo lỗi `HTTP 502`** | Trung bình | Đã cấu hình Backend chạy chế độ **Dual-stack (`app.listen(PORT)`)** hỗ trợ đồng thời IPv4, IPv6 và LAN, kết hợp cơ chế tự động retry trực tiếp về `http://127.0.0.1:5000` trong `AuthModal.jsx`. |

---

## 8. LỊCH TRÌNH PHÂN CÔNG CHI TIẾT 7 NGÀY & KỊCH BẢN DEMO BẢO VỆ ĐỒ ÁN

### 8.1. Lịch trình 7 ngày trong Tuần 7

| Ngày | Hạng mục triển khai | Sản phẩm bàn giao (Deliverables) |
| :---: | :--- | :--- |
| **Ngày 1** | Thiết kế & chạy migration `005_week7_operations_and_indexes.sql` (`dbo.custom_tour_requests`, `dbo.audit_logs`, SQL Indexes). | Cơ sở dữ liệu SQL Server cập nhật đủ bảng & chỉ mục tối ưu. |
| **Ngày 2** | Xây dựng API & Giao diện quản lý **Yêu cầu Thiết kế Tour Đoàn** từ Trang chủ lên Kênh Quản Trị. | Form báo giá Tour Đoàn trên Trang chủ kết nối trực tiếp SQL Server. |
| **Ngày 3** | Xây dựng tab **Đối soát Giao dịch VietQR (`dbo.payment_transactions`)** và chức năng xử lý đơn lệch tiền (`Reconcile`). | Bảng theo dõi lịch sử giao dịch Webhook & nút đối soát công nợ trên Admin. |
| **Ngày 4** | Xây dựng công cụ **Soát vé QR Check-in (`QR Gatekeeper`)** cho `STAFF` và tiến trình tự động thu hồi ghế đơn quá hạn (`Auto-Expiry`). | Màn hình quét/kiểm tra mã vé QR chuyển trạng thái `IN_TOUR`. |
| **Ngày 5** | Bổ sung bảng **Nhật ký Kiểm toán Bảo mật (`dbo.audit_logs`)** và nâng cấp **Chatbot AI** tư vấn trên bộ dữ liệu 40 tour. | Tab Security Audit Logs cho `SUPER_ADMIN` & Chatbot gợi ý 40 tour. |
| **Ngày 6** | Thực thi toàn bộ 12 kịch bản kiểm thử tích hợp **Web ↔ Mobile Expo Go ↔ SQL Server**; sửa lỗi và tinh chỉnh giao diện. | Biên bản nghiệm thu E2E đạt 100% PASS (`test_payment_and_rbac.js`). |
| **Ngày 7** | Đóng gói script `setup:all`, đồng bộ GitHub (`main`), hoàn thiện slide báo cáo và tổng duyệt **Live Demo**. | Phiên bản `v1.7.0` sẵn sàng bảo vệ đồ án. |

### 8.2. Kịch bản Trình diễn Live Demo Nghiệm thu (10 Phút)
1. **Phút 01 – 02 (Trang chủ Mới & 40 Tour):** Giới thiệu giao diện Trang chủ mới (11 phân khu), lọc nhanh trong danh mục **40 tour** theo điểm đến, thời lượng (`2N1Đ`, `3N2Đ–4N3Đ`, `5N+`), chuyển đổi song ngữ `VI/EN` và đa tiền tệ `VND/USD/EUR/JPY`, gửi thử 1 yêu cầu **Thiết kế Tour Đoàn & Gala Dinner**.
2. **Phút 03 – 05 (Đặt tour & Đối soát Thanh toán VietQR Thực tế 2.1):**
   - Đăng nhập tài khoản Khách hàng (`USER`), đặt 1 tour → chỉ ra đơn mới ở trạng thái `PENDING_PAYMENT` và **vé điện tử QR đang bị khóa**.
   - Bấm thử kịch bản **Webhook Sai số tiền (Thiếu 500k)** → hệ thống cảnh báo đỏ `AMOUNT_MISMATCH` và từ chối cấp vé.
   - Bấm kịch bản **Webhook Đúng số tiền** → hệ thống đối soát thành công trên SQL Server, tự động mở khóa **Vé Điện Tử Boarding Pass QR** và chặn khi gửi lại **Giao dịch trùng (Idempotency)**.
3. **Phút 06 – 08 (Phân quyền RBAC 3 Vai trò 2.2):**
   - Thử dùng tài khoản `USER` truy cập trái quyền hoặc xem đơn của người khác → hệ thống chặn `HTTP 403`.
   - Đăng nhập tài khoản **Nhân viên vận hành (`STAFF` - `staff@travelwithme.vn`)**: mở Kênh Quản Trị (chỉ thấy đơn đặt, kiểm soát suất đặt, xuất CSV đoàn và soát vé QR Check-in; không thấy doanh thu tổng, không thể sửa/xóa tour hay đổi vai trò).
   - Đăng nhập tài khoản **Super Admin (`admin@travelwithme.vn`)**: xem toàn bộ biểu đồ doanh thu Bento Grid, quản lý 40 tour, xóa Cache và thay đổi trực tiếp vai trò người dùng trong tab **Tài khoản & Phân quyền (RBAC)**.
4. **Phút 09 – 10 (Đồng bộ Di động trên Expo Go):** Mở điện thoại chạy **Expo Go**, hiển thị danh sách chuyến đi, vé điện tử QR và thông báo đa kênh (`Zalo ZNS`) đồng bộ 100% theo thời gian thực với SQL Server.

---
*Báo cáo Kế hoạch Triển khai Chi tiết Tuần 7 (Giai đoạn 7) được lập và cập nhật ngày 29/11/2026 - Dự án Travel With Me.*
