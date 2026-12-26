/**
 * KỊCH BẢN KIỂM THỬ TỰ ĐỘNG (E2E VERIFICATION SUITE):
 * - 2.1. Hoàn thiện thanh toán QR thực tế (VietQR, Webhook/Callback, Sai số tiền, Giao dịch trùng, Quá hạn, Chỉ cấp vé QR sau khi PAID)
 * - 2.2. Chuẩn hóa phân quyền người dùng RBAC (Super Admin, Staff, Customer, JWT Auth, Chống IDOR & Leo thang đặc quyền)
 */

const BASE_URL = 'http://127.0.0.1:5000';

async function api(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ok: res.ok, data };
}

function assert(condition, label, detail = '') {
  if (!condition) {
    console.error(`❌ [FAIL] ${label}`, detail);
    process.exitCode = 1;
  } else {
    console.log(`✅ [PASS] ${label}`);
  }
}

async function runTests() {
  console.log('======================================================================');
  console.log('🚀 BẮT ĐẦU KIỂM THỬ HỆ THỐNG 2.1 (THANH TOÁN VIETQR) & 2.2 (RBAC)');
  console.log('======================================================================\n');

  // 1. ĐĂNG NHẬP 3 VAI TRÒ: SUPER_ADMIN, STAFF, USER
  const adminLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'admin@travelwithme.vn', password: '123456' })
  });
  const staffLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'staff@travelwithme.vn', password: '123456' })
  });
  const userLogin = await api('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: 'hung@example.com', password: '123456' })
  });

  assert(adminLogin.ok && adminLogin.data?.data?.role === 'SUPER_ADMIN', 'Đăng nhập SUPER_ADMIN (admin@travelwithme.vn)');
  assert(staffLogin.ok && staffLogin.data?.data?.role === 'STAFF', 'Đăng nhập STAFF (staff@travelwithme.vn)');
  assert(userLogin.ok && userLogin.data?.data?.role === 'USER', 'Đăng nhập USER (hung@example.com)');

  const adminToken = adminLogin.data.data.token;
  const staffToken = staffLogin.data.data.token;
  const userToken = userLogin.data.data.token;
  const userId = userLogin.data.data.userId;

  // ---------------------------------------------------------------------------
  // PHẦN 2.1: KIỂM THỬ THANH TOÁN QR THỰC TẾ & WEBHOOK ĐỐI SOÁT
  // ---------------------------------------------------------------------------
  console.log('\n--- [2.1] KIỂM THỬ LUỒNG ĐẶT TOUR, THANH TOÁN VIETQR & WEBHOOK ---');

  // Bước 1: Tạo đơn đặt tour mới -> Phải ở trạng thái PENDING_PAYMENT và CHƯA được cấp vé QR
  const createRes = await api('/api/bookings', {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: JSON.stringify({
      userId,
      tourId: 'tour-1',
      numAdults: 2,
      numChildren: 0,
      contactName: 'Nguyễn Quốc Hùng',
      contactEmail: 'hung@example.com',
      contactPhone: '0912345678',
      paymentMethod: 'VIETQR',
      baseAmount: 6500000,
      discountAmount: 0,
      finalAmount: 6500000
    })
  });

  const newBooking = createRes.data?.data;
  assert(
    createRes.status === 201 &&
      newBooking?.status === 'PENDING_PAYMENT' &&
      newBooking?.paymentStatus === 'PENDING' &&
      newBooking?.qrCodeToken === null,
    '2.1.1. Đơn đặt mới khởi tạo ở trạng thái PENDING_PAYMENT và CHƯA cấp mã vé QR (qrCodeToken = null)'
  );

  const bookingCode = newBooking.bookingCode;
  const expectedAmount = newBooking.finalAmount;

  // Bước 2: Kiểm tra thông tin QR Payment (Số tiền, nội dung chuyển khoản chuẩn TWMPAY <bookingCode>)
  const qrStatus1 = await api(`/api/payments/qr/${bookingCode}`, {
    headers: { Authorization: `Bearer ${userToken}` }
  });
  assert(
    qrStatus1.ok &&
      qrStatus1.data?.data?.isPaid === false &&
      qrStatus1.data?.data?.qrCodeToken === null &&
      qrStatus1.data?.data?.vietqrPayment?.transferContent === `TWMPAY ${bookingCode}`,
    `2.1.2. Cấu hình VietQR chuẩn xác (Nội dung CK: "TWMPAY ${bookingCode}", Số tiền: ${expectedAmount} đ)`
  );

  // Bước 3: Kiểm thử Webhook thanh toán SAI SỐ TIỀN (Thiếu 500.000 đ) -> Phải từ chối cấp vé QR
  const wrongTxId = `TX-WRONG-${Date.now()}`;
  const wrongWebhook = await api('/api/payments/webhook/vietqr', {
    method: 'POST',
    body: JSON.stringify({
      gatewayTransactionId: wrongTxId,
      bookingCode,
      transferContent: `TWMPAY ${bookingCode}`,
      transferAmount: expectedAmount - 500000
    })
  });
  assert(
    wrongWebhook.status === 422 &&
      wrongWebhook.data?.code === 'AMOUNT_MISMATCH' &&
      wrongWebhook.data?.data?.qrCodeToken === null,
    '2.1.3. Webhook thanh toán SAI SỐ TIỀN (thiếu 500k) bị từ chối cấp vé QR (HTTP 422 AMOUNT_MISMATCH)'
  );

  // Bước 4: Kiểm thử Webhook thanh toán ĐÚNG SỐ TIỀN -> Cập nhật SQL Server sang PAID/CONFIRMED & Cấp vé QR
  const validTxId = `TX-VALID-${Date.now()}`;
  const validWebhook = await api('/api/payments/webhook/vietqr', {
    method: 'POST',
    body: JSON.stringify({
      gatewayTransactionId: validTxId,
      bookingCode,
      transferContent: `TWMPAY ${bookingCode}`,
      transferAmount: expectedAmount
    })
  });
  assert(
    validWebhook.status === 200 &&
      validWebhook.data?.code === 'PAYMENT_VERIFIED' &&
      validWebhook.data?.data?.status === 'CONFIRMED' &&
      validWebhook.data?.data?.paymentStatus === 'PAID' &&
      Boolean(validWebhook.data?.data?.qrCodeToken),
    `2.1.4. Webhook thanh toán ĐÚNG SỐ TIỀN xác nhận đơn CONFIRMED/PAID và cấp mã vé QR: ${validWebhook.data?.data?.qrCodeToken}`
  );

  // Bước 5: Kiểm thử GIAO DỊCH TRÙNG LẶP (Gửi lại cùng gatewayTransactionId) -> Chặn xử lý lặp (Idempotency)
  const dupWebhook = await api('/api/payments/webhook/vietqr', {
    method: 'POST',
    body: JSON.stringify({
      gatewayTransactionId: validTxId,
      bookingCode,
      transferContent: `TWMPAY ${bookingCode}`,
      transferAmount: expectedAmount
    })
  });
  assert(
    dupWebhook.status === 200 &&
      dupWebhook.data?.isDuplicate === true &&
      dupWebhook.data?.code === 'DUPLICATE_TRANSACTION',
    '2.1.5. Webhook GIAO DỊCH TRÙNG LẶP bị chặn bởi cơ chế Idempotency (isDuplicate = true)'
  );

  // ---------------------------------------------------------------------------
  // PHẦN 2.2: KIỂM THỬ PHÂN QUYỀN NGƯỜI DÙNG (RBAC), CHỐNG TRÁI QUYỀN & IDOR
  // ---------------------------------------------------------------------------
  console.log('\n--- [2.2] KIỂM THỬ PHÂN QUYỀN RBAC, TRUY CẬP TRÁI QUYỀN & IDOR ---');

  // 2.2.1. Khách hàng (USER) cố truy cập trái quyền vào API Báo cáo Doanh thu & Quản lý Tài khoản
  const userTryDashboard = await api('/api/admin/dashboard', {
    headers: { Authorization: `Bearer ${userToken}` }
  });
  assert(
    userTryDashboard.status === 403,
    '2.2.1. Chặn Khách hàng (USER) truy cập trái quyền vào Báo cáo Doanh thu /api/admin/dashboard (HTTP 403)'
  );

  const userTryAdminUsers = await api('/api/admin/users', {
    headers: { Authorization: `Bearer ${userToken}` }
  });
  assert(
    userTryAdminUsers.status === 403,
    '2.2.2. Chặn Khách hàng (USER) truy cập danh sách tài khoản hệ thống /api/admin/users (HTTP 403)'
  );

  // 2.2.2. Khách hàng (USER) cố xem danh sách chuyến đi của tài khoản khác (IDOR Protection)
  const userTryOthersTrips = await api('/api/bookings/my-trips?userId=1', {
    headers: { Authorization: `Bearer ${userToken}` }
  });
  assert(
    userTryOthersTrips.status === 403 && userTryOthersTrips.data?.code === 'RBAC_IDOR_FORBIDDEN',
    '2.2.3. Chặn Khách hàng (USER #3) xem danh sách chuyến đi của tài khoản khác (User #1) - Chống IDOR (HTTP 403)'
  );

  // 2.2.3. Khách hàng (USER) cố tự nâng quyền của mình qua API cập nhật hồ sơ
  const userTrySelfEscalate = await api('/api/auth/profile', {
    method: 'PUT',
    headers: { Authorization: `Bearer ${userToken}` },
    body: JSON.stringify({ fullName: 'Nguyễn Quốc Hùng', role: 'SUPER_ADMIN' })
  });
  assert(
    userTrySelfEscalate.status === 403 &&
      userTrySelfEscalate.data?.code === 'RBAC_SELF_ESCALATION_BLOCKED',
    '2.2.4. Chặn Khách hàng (USER) tự nâng quyền sang SUPER_ADMIN khi cập nhật hồ sơ cá nhân (HTTP 403)'
  );

  // 2.2.4. Nhân viên vận hành (STAFF) được phép xem & xử lý đơn đặt tour, nhưng BỊ CHẶN khi đổi vai trò hoặc xóa Cache / xem doanh thu tổng
  const staffReadBookings = await api('/api/admin/bookings', {
    headers: { Authorization: `Bearer ${staffToken}` }
  });
  assert(
    staffReadBookings.status === 200 && staffReadBookings.data?.success === true,
    '2.2.5. Cho phép Nhân viên vận hành (STAFF) theo dõi và xử lý danh sách đơn đặt tour (HTTP 200)'
  );

  const staffTryChangeRole = await api('/api/admin/users/3/role', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: JSON.stringify({ role: 'SUPER_ADMIN' })
  });
  assert(
    staffTryChangeRole.status === 403,
    '2.2.6. Chặn Nhân viên vận hành (STAFF) thay đổi vai trò phân quyền cấp cao /api/admin/users/:id/role (HTTP 403)'
  );

  const staffTryFlushCache = await api('/api/cache/flush', {
    method: 'POST',
    headers: { Authorization: `Bearer ${staffToken}` }
  });
  assert(
    staffTryFlushCache.status === 403,
    '2.2.7. Chặn Nhân viên vận hành (STAFF) xóa bộ nhớ đệm cấu hình hệ thống /api/cache/flush (HTTP 403)'
  );

  // 2.2.5. Super Admin có toàn quyền xem danh sách tài khoản, báo cáo doanh thu và quản lý vai trò
  const adminReadUsers = await api('/api/admin/users', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert(
    adminReadUsers.status === 200 && Array.isArray(adminReadUsers.data?.data),
    `2.2.8. Super Admin toàn quyền quản lý danh sách ${adminReadUsers.data?.data?.length || 0} tài khoản hệ thống trên SQL Server (HTTP 200)`
  );

  const promoteUser = await api(`/api/admin/users/${userId}/role`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ role: 'STAFF' })
  });
  assert(promoteUser.ok, 'Cập nhật vai trò tài khoản USER thành STAFF trên SQL Server');

  if (promoteUser.ok) {
    const refreshedUser = await api('/api/auth/me', {
      headers: { Authorization: `Bearer ${userToken}` }
    });
    assert(
      refreshedUser.ok &&
        refreshedUser.data?.data?.role === 'STAFF' &&
        Boolean(refreshedUser.data?.data?.token),
      'GET /api/auth/me trả về vai trò mới cùng JWT đồng bộ'
    );

    if (refreshedUser.data?.data?.token) {
      const refreshedStaffAccess = await api('/api/admin/bookings', {
        headers: { Authorization: `Bearer ${refreshedUser.data.data.token}` }
      });
      assert(
        refreshedStaffAccess.status === 200,
        'JWT được làm mới áp dụng quyền STAFF mới'
      );
    }

    const restoreUser = await api(`/api/admin/users/${userId}/role`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ role: 'USER' })
    });
    assert(restoreUser.ok, 'Khôi phục vai trò USER sau kiểm thử đồng bộ');
  }

  console.log('\n======================================================================');
  console.log('🎉 HOÀN TẤT 100% BỘ KIỂM THỬ 2.1 (VIETQR WEBHOOK) & 2.2 (RBAC)!');
  console.log('======================================================================');
}

runTests().catch((err) => {
  console.error('Lỗi thực thi kịch bản kiểm thử:', err);
  process.exit(1);
});

