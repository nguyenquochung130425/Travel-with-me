import { getDbPool } from '../src/db.js';
import { fileURLToPath } from 'url';

export async function runWeek7Migration() {
  console.log('[Migration 005] Bắt đầu chạy migration Tuần 7 (B2B Custom Tours, Audit Logs, QR Check-in & Indexes)...');
  const pool = await getDbPool();

  await pool.request().query(`
    -- 1. Bảng yêu cầu Thiết kế Tour Đoàn, Teambuilding & Gala Dinner
    IF OBJECT_ID('dbo.custom_tour_requests', 'U') IS NULL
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
        request_status VARCHAR(30) NOT NULL DEFAULT 'NEW',
        staff_notes NVARCHAR(MAX) NULL,
        handled_by BIGINT NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETDATE()
      );
    END;

    -- 2. Bảng Nhật ký Kiểm toán Bảo mật & Phân quyền RBAC
    IF OBJECT_ID('dbo.audit_logs', 'U') IS NULL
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
        created_at DATETIME2 NOT NULL DEFAULT GETDATE()
      );
    END;

    -- 3. Đảm bảo bảng đối soát giao dịch VietQR tồn tại
    IF OBJECT_ID('dbo.payment_transactions', 'U') IS NULL
    BEGIN
      CREATE TABLE dbo.payment_transactions (
        transaction_id BIGINT IDENTITY(1,1) PRIMARY KEY,
        gateway_tx_id VARCHAR(120) NOT NULL UNIQUE,
        booking_id BIGINT NULL,
        booking_code VARCHAR(100) NOT NULL,
        expected_amount DECIMAL(18,2) NOT NULL DEFAULT 0,
        paid_amount DECIMAL(18,2) NOT NULL DEFAULT 0,
        transfer_content NVARCHAR(255) NULL,
        bank_code VARCHAR(50) NULL,
        account_number VARCHAR(50) NULL,
        tx_status VARCHAR(40) NOT NULL,
        note NVARCHAR(500) NULL,
        raw_payload NVARCHAR(MAX) NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETDATE()
      );
    END;

    -- 4. Cột Check-in QR cho dbo.bookings
    IF COL_LENGTH('dbo.bookings', 'checked_in_at') IS NULL
      ALTER TABLE dbo.bookings ADD checked_in_at DATETIME2 NULL;

    IF COL_LENGTH('dbo.bookings', 'checked_in_by') IS NULL
      ALTER TABLE dbo.bookings ADD checked_in_by NVARCHAR(150) NULL;
  `);

  // 5. Non-clustered indexes tối ưu truy vấn
  await pool.request().query(`
    IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_bookings_user_status' AND object_id = OBJECT_ID('dbo.bookings'))
      CREATE NONCLUSTERED INDEX IX_bookings_user_status
      ON dbo.bookings(user_id, booking_status, payment_status)
      INCLUDE (booking_code, total_amount, qr_ticket_code);

    IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_bookings_code' AND object_id = OBJECT_ID('dbo.bookings'))
      CREATE NONCLUSTERED INDEX IX_bookings_code
      ON dbo.bookings(booking_code)
      INCLUDE (booking_status, payment_status, qr_ticket_code, total_amount);

    IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_payment_tx_booking_code' AND object_id = OBJECT_ID('dbo.payment_transactions'))
      CREATE NONCLUSTERED INDEX IX_payment_tx_booking_code
      ON dbo.payment_transactions(booking_code, tx_status);

    IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_tours_active_cat_dest' AND object_id = OBJECT_ID('dbo.tours'))
      CREATE NONCLUSTERED INDEX IX_tours_active_cat_dest
      ON dbo.tours(is_active, category_id, destination_id);

    IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_audit_logs_created_action' AND object_id = OBJECT_ID('dbo.audit_logs'))
      CREATE NONCLUSTERED INDEX IX_audit_logs_created_action
      ON dbo.audit_logs(created_at DESC, action_type);

    IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_custom_tour_requests_status' AND object_id = OBJECT_ID('dbo.custom_tour_requests'))
      CREATE NONCLUSTERED INDEX IX_custom_tour_requests_status
      ON dbo.custom_tour_requests(request_status, created_at DESC);
  `);

  // Seed 2 yêu cầu tour đoàn mẫu nếu bảng còn trống
  const existingCustom = await pool.request().query('SELECT COUNT(*) AS cnt FROM dbo.custom_tour_requests;');
  if (Number(existingCustom.recordset[0]?.cnt) === 0) {
    await pool.request().query(`
      INSERT INTO dbo.custom_tour_requests (
        request_code, user_id, contact_name, contact_phone, destination,
        guest_count, departure_date, estimated_budget, special_requirements,
        request_status, staff_notes
      ) VALUES
      (
        'REQ-20261128-1001', 3, N'Công ty Công Nghệ Sao Việt', '0912345678', N'Vịnh Hạ Long',
        N'45 khách', '2026-12-18', N'4.200.000đ / khách',
        N'Teambuilding bãi biển Bãi Cháy + Gala Dinner sân khấu âm thanh ánh sáng + quay Flycam.',
        'QUOTED', N'Đã gửi báo giá trọn gói Du thuyền 5 sao + Gala Dinner 4.150.000đ/khách.'
      ),
      (
        'REQ-20261129-1002', 4, N'Gia đình Chị Trần Thị Mai', '0905123456', N'Phú Quốc',
        N'18 khách', '2026-12-26', N'6.500.000đ / khách',
        N'Nghỉ dưỡng Resort 5 sao Nam Đảo, xe riêng đưa đón sân bay và vé VinWonders cho trẻ em.',
        'NEW', NULL
      );
    `);
  }

  // Seed 2 nhật ký audit ban đầu nếu bảng còn trống
  const existingAudit = await pool.request().query('SELECT COUNT(*) AS cnt FROM dbo.audit_logs;');
  if (Number(existingAudit.recordset[0]?.cnt) === 0) {
    await pool.request().query(`
      INSERT INTO dbo.audit_logs (actor_user_id, actor_email, actor_role, action_type, target_ref, status_code, detail_message)
      VALUES
      (1, 'admin@travelwithme.vn', 'SUPER_ADMIN', 'SYSTEM_MIGRATION_WEEK7', 'dbo.audit_logs', 200, N'Khởi tạo hệ thống Nhật ký Kiểm toán Bảo mật & Phân quyền RBAC Tuần 7.'),
      (2, 'staff@travelwithme.vn', 'STAFF', 'STAFF_SESSION_READY', 'AdminPortal', 200, N'Kích hoạt phân hệ Soát vé QR Check-in và Đối soát VietQR cho Nhân viên Vận hành.');
    `);
  }

  console.log('[Migration 005] ✅ Hoàn tất migration & tối ưu chỉ mục SQL Server Tuần 7!');
}

const isDirectRun = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isDirectRun) {
  runWeek7Migration()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('[Migration 005] ❌ Lỗi:', err.message);
      process.exit(1);
    });
}
