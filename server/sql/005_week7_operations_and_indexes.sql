-- ============================================================================
-- TRAVEL WITH ME - WEEK 7 (PHASE 7) DATABASE MIGRATION & PERFORMANCE INDEXES
-- Custom B2B Tour Requests, Security Audit Logs, Check-in Metadata & Indexes
-- ============================================================================

USE TravelWithMe;
GO

-- 1. Bảng lưu trữ yêu cầu Thiết kế Tour Đoàn, Teambuilding & Gala Dinner (B2B/MICE)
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
        request_status VARCHAR(30) NOT NULL DEFAULT 'NEW', -- NEW, CONTACTED, QUOTED, CONFIRMED, CANCELLED
        staff_notes NVARCHAR(MAX) NULL,
        handled_by BIGINT NULL,
        created_at DATETIME2 NOT NULL DEFAULT GETDATE(),
        updated_at DATETIME2 NOT NULL DEFAULT GETDATE()
    );
END;
GO

-- 2. Bảng Nhật ký Kiểm toán Bảo mật & Phân quyền RBAC (Security Audit Logs)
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
GO

-- 3. Đảm bảo bảng đối soát giao dịch VietQR (dbo.payment_transactions) tồn tại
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
GO

-- 4. Bổ sung cột thông tin Check-in QR cho dbo.bookings (nếu chưa có)
IF COL_LENGTH('dbo.bookings', 'checked_in_at') IS NULL
BEGIN
    ALTER TABLE dbo.bookings ADD checked_in_at DATETIME2 NULL;
END;
GO

IF COL_LENGTH('dbo.bookings', 'checked_in_by') IS NULL
BEGIN
    ALTER TABLE dbo.bookings ADD checked_in_by NVARCHAR(150) NULL;
END;
GO

-- 5. Các Chỉ mục (Non-Clustered Indexes) tối ưu hiệu năng truy vấn 40+ Tours & VietQR
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_bookings_user_status' AND object_id = OBJECT_ID('dbo.bookings'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_bookings_user_status
    ON dbo.bookings(user_id, booking_status, payment_status)
    INCLUDE (booking_code, total_amount, qr_ticket_code);
END;
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_bookings_code' AND object_id = OBJECT_ID('dbo.bookings'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_bookings_code
    ON dbo.bookings(booking_code)
    INCLUDE (booking_status, payment_status, qr_ticket_code, total_amount);
END;
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_payment_tx_booking_code' AND object_id = OBJECT_ID('dbo.payment_transactions'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_payment_tx_booking_code
    ON dbo.payment_transactions(booking_code, tx_status);
END;
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_tours_active_cat_dest' AND object_id = OBJECT_ID('dbo.tours'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_tours_active_cat_dest
    ON dbo.tours(is_active, category_id, destination_id);
END;
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_audit_logs_created_action' AND object_id = OBJECT_ID('dbo.audit_logs'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_audit_logs_created_action
    ON dbo.audit_logs(created_at DESC, action_type);
END;
GO

IF NOT EXISTS (SELECT * FROM sys.indexes WHERE name = 'IX_custom_tour_requests_status' AND object_id = OBJECT_ID('dbo.custom_tour_requests'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_custom_tour_requests_status
    ON dbo.custom_tour_requests(request_status, created_at DESC);
END;
GO
