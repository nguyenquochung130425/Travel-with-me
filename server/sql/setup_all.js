import { getDbPool, sql } from '../src/db.js';
import bcrypt from 'bcryptjs';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import path from 'path';
import { runWeek7Migration } from './005_run_migration.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function ensureRolesAndSampleUsers(pool) {
  await pool.request().query(`
    IF NOT EXISTS (SELECT 1 FROM dbo.roles WHERE role_name = 'SUPER_ADMIN')
      INSERT INTO dbo.roles (role_name, description) VALUES ('SUPER_ADMIN', N'Quản trị viên cấp cao');
    IF NOT EXISTS (SELECT 1 FROM dbo.roles WHERE role_name = 'STAFF')
      INSERT INTO dbo.roles (role_name, description) VALUES ('STAFF', N'Nhân viên vận hành');
    IF NOT EXISTS (SELECT 1 FROM dbo.roles WHERE role_name = 'USER')
      INSERT INTO dbo.roles (role_name, description) VALUES ('USER', N'Khách hàng thành viên');
  `);

  const sampleUsers = [
    { email: 'admin@travelwithme.vn', fullName: 'Quản Trị Viên Hệ Thống', role: 'SUPER_ADMIN', pass: 'Admin@123456' },
    { email: 'staff@travelwithme.vn', fullName: 'Nguyễn Điều Hành (Staff)', role: 'STAFF', pass: 'Staff@123456' },
    { email: 'hung@example.com', fullName: 'Nguyễn Quốc Hùng', role: 'USER', pass: '123456' }
  ];

  for (const u of sampleUsers) {
    const existing = await pool.request()
      .input('email', sql.NVarChar(150), u.email)
      .query('SELECT user_id FROM dbo.users WHERE LOWER(email) = @email;');

    if (existing.recordset.length === 0) {
      const roleRes = await pool.request()
        .input('roleName', sql.NVarChar(50), u.role)
        .query('SELECT role_id FROM dbo.roles WHERE role_name = @roleName;');
      const roleId = roleRes.recordset[0]?.role_id || 3;
      const hash = await bcrypt.hash(u.pass, 10);
      await pool.request()
        .input('roleId', sql.Int, roleId)
        .input('fullName', sql.NVarChar(100), u.fullName)
        .input('email', sql.NVarChar(150), u.email)
        .input('hash', sql.VarChar(255), hash)
        .query(`
          INSERT INTO dbo.users (role_id, full_name, email, password_hash, auth_provider, is_active, is_verified)
          VALUES (@roleId, @fullName, @email, @hash, 'LOCAL', 1, 1);
        `);
      console.log(`[Setup] Đã tạo tài khoản mẫu ${u.email} (${u.role})`);
    }
  }
}

async function ensureSchema001Fields(pool) {
  await pool.request().query(`
    IF COL_LENGTH('dbo.tours', 'overview_description') IS NULL
      ALTER TABLE dbo.tours ADD overview_description NVARCHAR(MAX) NULL;
    IF COL_LENGTH('dbo.tours', 'tour_type') IS NULL
      ALTER TABLE dbo.tours ADD tour_type VARCHAR(30) NOT NULL CONSTRAINT df_tours_tour_type_setup DEFAULT 'RESORT';
    IF COL_LENGTH('dbo.tours', 'is_featured') IS NULL
      ALTER TABLE dbo.tours ADD is_featured BIT NOT NULL CONSTRAINT df_tours_is_featured_setup DEFAULT 0;
    IF COL_LENGTH('dbo.tour_schedules', 'adult_price') IS NULL
      ALTER TABLE dbo.tour_schedules ADD adult_price DECIMAL(18,2) NOT NULL CONSTRAINT df_sch_adult_setup DEFAULT 0;
    IF COL_LENGTH('dbo.tour_schedules', 'child_price') IS NULL
      ALTER TABLE dbo.tour_schedules ADD child_price DECIMAL(18,2) NOT NULL CONSTRAINT df_sch_child_setup DEFAULT 0;
    IF COL_LENGTH('dbo.tour_schedules', 'infant_price') IS NULL
      ALTER TABLE dbo.tour_schedules ADD infant_price DECIMAL(18,2) NOT NULL CONSTRAINT df_sch_infant_setup DEFAULT 0;
    IF COL_LENGTH('dbo.tour_itineraries', 'activities') IS NULL
      ALTER TABLE dbo.tour_itineraries ADD activities NVARCHAR(MAX) NULL;
    IF COL_LENGTH('dbo.tour_itineraries', 'hotel') IS NULL
      ALTER TABLE dbo.tour_itineraries ADD hotel NVARCHAR(200) NULL;
  `);
}

async function runSetupAll() {
  console.log('====================================================================');
  console.log('🚀 TRAVEL WITH ME - 1-CLICK SETUP (SQL SERVER + 40 TOURS + WEEK 7)');
  console.log('====================================================================');

  const pool = await getDbPool();
  await ensureSchema001Fields(pool);
  await ensureRolesAndSampleUsers(pool);

  // Kiểm tra số lượng tour hiện tại; chỉ seed lại nếu < 40 hoặc có cờ --reseed-tours
  const forceReseed = process.argv.includes('--reseed-tours');
  const tourCountRes = await pool.request().query('SELECT COUNT(*) AS cnt FROM dbo.tours WHERE is_active = 1;');
  const activeTours = Number(tourCountRes.recordset[0]?.cnt || 0);
  if (activeTours < 40 || forceReseed) {
    console.log(`[Setup] Hiện có ${activeTours} tour hoạt động -> Đang chạy 003_seed_tours.js...`);
    execFileSync(process.execPath, [path.join(__dirname, '003_seed_tours.js')], { stdio: 'inherit' });
  } else {
    console.log(`[Setup] Đã có đủ ${activeTours} tour hoạt động trên SQL Server.`);
  }

  // Kiểm tra bảng Giai đoạn 4 (reviews, blog_posts, notifications)
  const phase4Res = await pool.request().query(`
    SELECT
      CASE WHEN OBJECT_ID('dbo.reviews', 'U') IS NULL THEN 0 ELSE (SELECT COUNT(*) FROM dbo.reviews) END AS rev_cnt,
      CASE WHEN OBJECT_ID('dbo.blog_posts', 'U') IS NULL THEN 0 ELSE (SELECT COUNT(*) FROM dbo.blog_posts) END AS blog_cnt,
      CASE WHEN OBJECT_ID('dbo.notifications', 'U') IS NULL THEN 0 ELSE (SELECT COUNT(*) FROM dbo.notifications) END AS notif_cnt;
  `);
  const p4 = phase4Res.recordset[0];
  if (OBJECT_ID_MISSING(p4) || process.argv.includes('--reseed-phase4')) {
    console.log('[Setup] Đang khởi tạo/nạp dữ liệu Giai đoạn 4 (004_run_migration.js)...');
    execFileSync(process.execPath, [path.join(__dirname, '004_run_migration.js')], { stdio: 'inherit' });
  } else {
    console.log(`[Setup] Dữ liệu Giai đoạn 4 sẵn sàng (reviews=${p4.rev_cnt}, blogs=${p4.blog_cnt}, notifications=${p4.notif_cnt}).`);
  }

  // Chạy migration Tuần 7 (005)
  await runWeek7Migration();

  // Báo cáo tổng kết cuối cùng
  const statsRes = await pool.request().query(`
    SELECT
      (SELECT COUNT(*) FROM sys.tables) AS total_tables,
      (SELECT COUNT(*) FROM dbo.tours WHERE is_active = 1) AS active_tours,
      (SELECT COUNT(*) FROM dbo.users) AS total_users,
      (SELECT COUNT(*) FROM dbo.bookings) AS total_bookings,
      (SELECT COUNT(*) FROM dbo.custom_tour_requests) AS total_custom_tours,
      (SELECT COUNT(*) FROM dbo.audit_logs) AS total_audit_logs;
  `);
  const s = statsRes.recordset[0];
  console.log('\n📊 TRẠNG THÁI CSDL TRAVELWITHME SAU SETUP:');
  console.log(`   • Tổng số bảng: ${s.total_tables}`);
  console.log(`   • Tour đang mở bán: ${s.active_tours}`);
  console.log(`   • Tài khoản hệ thống (RBAC 3 cấp): ${s.total_users}`);
  console.log(`   • Đơn đặt tour: ${s.total_bookings}`);
  console.log(`   • Yêu cầu Tour Đoàn (B2B): ${s.total_custom_tours}`);
  console.log(`   • Bản ghi Audit Logs: ${s.total_audit_logs}`);
  console.log('✅ Hoàn tất 1-Click Setup toàn hệ thống!\n');
  process.exit(0);
}

function OBJECT_ID_MISSING(p4) {
  return !p4 || Number(p4.rev_cnt) === 0 || Number(p4.blog_cnt) === 0;
}

runSetupAll().catch((err) => {
  console.error('❌ [Setup] Lỗi:', err.message);
  process.exit(1);
});
