/**
 * BỘ KIỂM THỬ NGHIỆM THU TOÀN DIỆN TUẦN 7 (W7-TC01 ĐẾN W7-TC12 + STRESS TEST)
 * Bao phủ:
 * - W7-TC01..TC04: Thanh toán VietQR, Lệch số tiền, Đối soát thu bổ sung (Reconcile), Idempotency
 * - W7-TC05: Thu hồi giữ chỗ đơn quá hạn thanh toán (Auto-Expiry & Slot Release)
 * - W7-TC06: Soát vé & Check-in QR Gatekeeper (hợp lệ -> IN_TOUR, chưa thanh toán, đã hủy, trùng lặp)
 * - W7-TC07..TC10: Phân quyền RBAC 3 cấp (USER, STAFF, SUPER_ADMIN), Chống IDOR & Security Audit Logs
 * - W7-TC11: Nghiệp vụ Tour Đoàn B2B/MICE (dbo.custom_tour_requests)
 * - W7-TC12: Đồng bộ đủ 40 tour không trùng lặp + Tốc độ phản hồi FastCache & SQL Indexing
 * - W7-STRESS: Kiểm thử chịu tải đồng thời 50 request /api/tours & 20 webhook trùng lặp đồng thời
 */

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:5000';

async function api(path, options = {}) {
  const start = Date.now();
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  const elapsedMs = Date.now() - start;
  const data = await res.json().catch(() => ({}));
  return {
    status: res.status,
    ok: res.ok,
    data,
    elapsedMs,
    cacheHeader: res.headers.get('x-cache')
  };
}

function assert(condition, label, detail = '') {
  if (!condition) {
    console.error(`❌ [FAIL] ${label}`, detail ? `\n   -> ${detail}` : '');
    process.exitCode = 1;
  } else {
    console.log(`✅ [PASS] ${label}`);
  }
}

async function runWeek7Tests() {
  console.log('======================================================================');
  console.log('🚀 BẮT ĐẦU KIỂM THỬ NGHIỆM THU TUẦN 7 (W7-TC01 .. W7-TC12 + STRESS)');
  console.log('======================================================================\n');

  // Đăng nhập 3 vai trò RBAC
  const [adminLogin, staffLogin, userLogin] = await Promise.all([
    api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@travelwithme.vn', password: '123456' })
    }),
    api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'staff@travelwithme.vn', password: '123456' })
    }),
    api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'hung@example.com', password: '123456' })
    })
  ]);

  assert(adminLogin.ok && adminLogin.data?.data?.role === 'SUPER_ADMIN', 'Auth: Đăng nhập SUPER_ADMIN');
  assert(staffLogin.ok && staffLogin.data?.data?.role === 'STAFF', 'Auth: Đăng nhập STAFF');
  assert(userLogin.ok && userLogin.data?.data?.role === 'USER', 'Auth: Đăng nhập USER');

  const adminToken = adminLogin.data.data.token;
  const staffToken = staffLogin.data.data.token;
  const userToken = userLogin.data.data.token;
  const userId = userLogin.data.data.userId;

  // W7-TC12: Đồng bộ 40 tour & tốc độ phản hồi
  await api('/api/cache/flush', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  const toursMiss = await api('/api/tours');
  const toursHit = await api('/api/tours');
  const allTours = toursHit.data?.data || [];
  const uniqueTitles = new Set(allTours.map((t) => (t.title || '').trim().toLowerCase()));
  assert(
    toursMiss.ok && allTours.length >= 40 && uniqueTitles.size === allTours.length,
    `W7-TC12: Danh mục trả về ${allTours.length} tour không trùng lặp tên (Cache HIT latency: ${toursHit.elapsedMs}ms, header: ${toursHit.cacheHeader})`
  );

  // Chọn 1 tour SQL thực tế có chỗ trống để kiểm thử đồng thời booking & slot release
  const targetTour = allTours.find((t) => t.schedules?.length > 0 && t.schedules[0].maxCapacity - (t.schedules[0].bookedSlots || 0) >= 4) || allTours[0];
  const targetSchedule = targetTour.schedules[0];

  // W7-TC01: Tạo đơn mới qua VietQR -> PENDING_PAYMENT, qrCodeToken = null, TWMPAY <bookingCode>
  const bkCreate = await api('/api/bookings', {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: JSON.stringify({
      userId,
      tourId: targetTour.id,
      scheduleId: targetSchedule.id,
      numAdults: 2,
      numChildren: 0,
      contactName: 'Nguyễn Quốc Hùng',
      contactEmail: 'hung@example.com',
      contactPhone: '0912345678',
      paymentMethod: 'VIETQR',
      passengers: [
        { fullName: 'Nguyễn Quốc Hùng', type: 'ADULT', idCard: '079099001234', notes: 'Không ăn cay' },
        { fullName: 'Trần Minh Anh', type: 'ADULT', idCard: '079099005678', notes: 'Ăn chay' }
      ]
    })
  });
  const bk1 = bkCreate.data?.data;
  assert(
    bkCreate.status === 201 &&
      bk1?.status === 'PENDING_PAYMENT' &&
      bk1?.paymentStatus === 'PENDING' &&
      bk1?.qrCodeToken === null &&
      bk1?.vietqrPayment?.transferContent === `TWMPAY ${bk1?.bookingCode}`,
    `W7-TC01: Tạo đơn ${bk1?.bookingCode} ở trạng thái PENDING_PAYMENT, khóa vé QR & đúng nội dung TWMPAY`
  );

  // W7-TC02: Webhook thanh toán thiếu 500.000đ -> HTTP 422 AMOUNT_MISMATCH
  const wrongTxId = `W7-WRONG-${Date.now()}`;
  const wrongAmt = Math.max(100000, Number(bk1.finalAmount) - 500000);
  const wrongRes = await api('/api/payments/webhook/vietqr', {
    method: 'POST',
    body: JSON.stringify({
      gatewayTransactionId: wrongTxId,
      bookingCode: bk1.bookingCode,
      transferContent: `TWMPAY ${bk1.bookingCode}`,
      transferAmount: wrongAmt
    })
  });
  assert(
    wrongRes.status === 422 &&
      wrongRes.data?.code === 'AMOUNT_MISMATCH' &&
      wrongRes.data?.data?.qrCodeToken === null,
    'W7-TC02: Webhook thiếu 500k trả về HTTP 422 AMOUNT_MISMATCH & tiếp tục khóa vé QR'
  );

  // Kiểm tra API danh sách giao dịch đối soát VietQR cho STAFF
  const txListRes = await api('/api/admin/payments/transactions', {
    headers: { Authorization: `Bearer ${staffToken}` }
  });
  assert(
    txListRes.ok &&
      txListRes.data?.data?.transactions?.some((t) => t.gatewayTxId === wrongTxId && t.txStatus === 'AMOUNT_MISMATCH'),
    'W7-TC02b: Giao dịch AMOUNT_MISMATCH hiển thị trên API Đối soát VietQR cho STAFF'
  );

  // W7-TC03: STAFF thực hiện đối soát thu bổ sung -> CONFIRMED + PAID + cấp vé QR
  const reconcileRes = await api(`/api/admin/payments/${encodeURIComponent(bk1.bookingCode)}/reconcile`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: JSON.stringify({ supplementaryAmount: 500000, note: 'Đã nhận bù 500k tiền mặt/chuyển khoản bổ sung' })
  });
  const reconciledBk = reconcileRes.data?.data;
  assert(
    reconcileRes.ok &&
      reconcileRes.data?.code === 'PAYMENT_RECONCILED' &&
      reconciledBk?.status === 'CONFIRMED' &&
      reconciledBk?.paymentStatus === 'PAID' &&
      Boolean(reconciledBk?.qrCodeToken),
    `W7-TC03: STAFF đối soát thu bổ sung mở khóa vé QR thành công (${reconciledBk?.qrCodeToken})`
  );

  // W7-TC04: Gửi trùng gatewayTransactionId -> Idempotent DUPLICATE_TRANSACTION
  const dupRes = await api('/api/payments/webhook/vietqr', {
    method: 'POST',
    body: JSON.stringify({
      gatewayTransactionId: wrongTxId,
      bookingCode: bk1.bookingCode,
      transferContent: `TWMPAY ${bk1.bookingCode}`,
      transferAmount: bk1.finalAmount
    })
  });
  assert(
    dupRes.ok && dupRes.data?.isDuplicate === true && dupRes.data?.code === 'DUPLICATE_TRANSACTION',
    'W7-TC04: Chặn giao dịch Webhook trùng lặp (Idempotency)'
  );

  // W7-TC05: Tạo đơn giữ chỗ thứ 2 chưa thanh toán -> Thu hồi giữ chỗ quá hạn & giải phóng chỗ trống
  const bk2Create = await api('/api/bookings', {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: JSON.stringify({
      userId,
      tourId: targetTour.id,
      scheduleId: targetSchedule.id,
      numAdults: 2,
      numChildren: 0,
      contactName: 'Khách Quá Hạn',
      contactEmail: 'hung@example.com',
      contactPhone: '0912000111',
      paymentMethod: 'VIETQR'
    })
  });
  const bk2 = bk2Create.data?.data;
  const sweepRes = await api('/api/admin/bookings/sweep-expired', {
    method: 'POST',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: JSON.stringify({ bookingCode: bk2.bookingCode, forceExpire: true })
  });
  assert(
    sweepRes.ok &&
      sweepRes.data?.data?.expiredCount >= 1 &&
      sweepRes.data?.data?.releasedSeats >= 2,
    `W7-TC05: Thu hồi đơn quá hạn ${bk2?.bookingCode} thành EXPIRED & giải phóng ${sweepRes.data?.data?.releasedSeats} ghế trống`
  );

  // W7-TC06: Soát vé QR Check-in Gatekeeper (Unpaid, Expired, Valid -> IN_TOUR, Duplicate)
  const bkUnpaidCreate = await api('/api/bookings', {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: JSON.stringify({
      userId,
      tourId: targetTour.id,
      scheduleId: targetSchedule.id,
      numAdults: 1,
      contactName: 'Khách Chưa TT',
      contactEmail: 'hung@example.com',
      contactPhone: '0912000222',
      paymentMethod: 'VIETQR'
    })
  });
  const bkUnpaid = bkUnpaidCreate.data?.data;

  const checkinUnpaid = await api('/api/admin/tickets/verify-checkin', {
    method: 'POST',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: JSON.stringify({ qrCodeToken: bkUnpaid.bookingCode })
  });
  assert(
    checkinUnpaid.status === 403 && checkinUnpaid.data?.code === 'TICKET_UNPAID_OR_INVALID',
    'W7-TC06a: QR Gatekeeper từ chối vé chưa thanh toán (HTTP 403 TICKET_UNPAID_OR_INVALID)'
  );

  const checkinExpired = await api('/api/admin/tickets/verify-checkin', {
    method: 'POST',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: JSON.stringify({ qrCodeToken: bk2.bookingCode })
  });
  assert(
    checkinExpired.status === 400 && checkinExpired.data?.code === 'TICKET_CANCELLED_OR_EXPIRED',
    'W7-TC06b: QR Gatekeeper từ chối vé đã quá hạn EXPIRED (HTTP 400)'
  );

  const checkinValid = await api('/api/admin/tickets/verify-checkin', {
    method: 'POST',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: JSON.stringify({ qrCodeToken: reconciledBk.qrCodeToken })
  });
  assert(
    checkinValid.status === 200 &&
      checkinValid.data?.code === 'CHECKIN_VERIFIED' &&
      checkinValid.data?.data?.status === 'IN_TOUR' &&
      Array.isArray(checkinValid.data?.data?.passengers) &&
      checkinValid.data.data.passengers.length === 2,
    'W7-TC06c: QR Gatekeeper xác nhận vé hợp lệ, hiển thị 2 hành khách & chuyển đơn sang IN_TOUR'
  );

  const checkinDup = await api('/api/admin/tickets/verify-checkin', {
    method: 'POST',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: JSON.stringify({ qrCodeToken: reconciledBk.qrCodeToken })
  });
  assert(
    checkinDup.status === 409 && checkinDup.data?.code === 'ALREADY_CHECKED_IN',
    'W7-TC06d: QR Gatekeeper chặn quét lặp lại cùng 1 mã vé (HTTP 409 ALREADY_CHECKED_IN)'
  );

  // Dọn đơn unpaid test qua sweep
  await api('/api/admin/bookings/sweep-expired', {
    method: 'POST',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: JSON.stringify({ bookingCode: bkUnpaid.bookingCode, forceExpire: true })
  });

  // W7-TC07: Chặn USER truy cập API Admin/Staff -> 403 + Audit Log
  const userBlocks = await Promise.all([
    api('/api/admin/dashboard', { headers: { Authorization: `Bearer ${userToken}` } }),
    api('/api/admin/users', { headers: { Authorization: `Bearer ${userToken}` } }),
    api('/api/admin/bookings', { headers: { Authorization: `Bearer ${userToken}` } }),
    api('/api/admin/audit-logs', { headers: { Authorization: `Bearer ${userToken}` } }),
    api('/api/admin/payments/transactions', { headers: { Authorization: `Bearer ${userToken}` } })
  ]);
  assert(
    userBlocks.every((r) => r.status === 403),
    'W7-TC07: Chặn toàn bộ truy cập trái quyền từ tài khoản USER (HTTP 403)'
  );

  // W7-TC08: Chống IDOR khi USER #3 xem chuyến đi của User #1
  const idorRes = await api('/api/bookings/my-trips?userId=1', {
    headers: { Authorization: `Bearer ${userToken}` }
  });
  assert(
    idorRes.status === 403 && idorRes.data?.code === 'RBAC_IDOR_FORBIDDEN',
    'W7-TC08: Chặn IDOR khi USER #3 cố xem chuyến đi của User #1 (HTTP 403)'
  );

  // W7-TC09: Giới hạn quyền STAFF (Đọc bookings/custom-tours = 200; Đổi role / Xóa tour / Xóa cache / Audit logs = 403)
  const [staffOk1, staffOk2, staffDenyRole, staffDenyTour, staffDenyCache, staffDenyAudit] = await Promise.all([
    api('/api/admin/bookings', { headers: { Authorization: `Bearer ${staffToken}` } }),
    api('/api/admin/custom-tours', { headers: { Authorization: `Bearer ${staffToken}` } }),
    api('/api/admin/users/3/role', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${staffToken}` },
      body: JSON.stringify({ role: 'SUPER_ADMIN' })
    }),
    api('/api/admin/tours/1', { method: 'DELETE', headers: { Authorization: `Bearer ${staffToken}` } }),
    api('/api/cache/flush', { method: 'POST', headers: { Authorization: `Bearer ${staffToken}` } }),
    api('/api/admin/audit-logs', { headers: { Authorization: `Bearer ${staffToken}` } })
  ]);
  assert(
    staffOk1.status === 200 &&
      staffOk2.status === 200 &&
      staffDenyRole.status === 403 &&
      staffDenyTour.status === 403 &&
      staffDenyCache.status === 403 &&
      staffDenyAudit.status === 403,
    'W7-TC09: Quyền STAFF chuẩn xác (Xử lý đơn/tour đoàn = 200; Đổi role/Xóa tour/Flush Cache/Audit Logs = 403)'
  );

  // W7-TC10: SUPER_ADMIN đổi role USER #5 (hoặc #3 rồi trả về USER) + kiểm tra Audit Logs
  const usersRes = await api('/api/admin/users', { headers: { Authorization: `Bearer ${adminToken}` } });
  const testUser = usersRes.data?.data?.find((u) => u.email === 'hung@example.com');
  const promoteRes = await api(`/api/admin/users/${testUser.userId}/role`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ role: 'STAFF' })
  });
  const restoreRes = await api(`/api/admin/users/${testUser.userId}/role`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ role: 'USER' })
  });
  const auditRes = await api('/api/admin/audit-logs?limit=50', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  const logs = auditRes.data?.data?.logs || [];
  assert(
    promoteRes.ok &&
      restoreRes.ok &&
      auditRes.ok &&
      logs.some((l) => l.actionType === 'CHANGE_USER_ROLE') &&
      logs.some((l) => l.actionType === 'RBAC_UNAUTHORIZED_ATTEMPT') &&
      logs.some((l) => l.actionType === 'IDOR_BLOCKED'),
    `W7-TC10: SUPER_ADMIN đổi vai trò RBAC & truy xuất Security Audit Logs (${logs.length} bản ghi gồm CHANGE_USER_ROLE, RBAC 403, IDOR 403)`
  );

  // W7-TC11: Khách gửi form Tour Đoàn B2B -> STAFF tiếp nhận & báo giá
  const customCreate = await api('/api/custom-tours', {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: JSON.stringify({
      contactName: 'Tập đoàn Test W7',
      contactPhone: '0988112233',
      destination: 'Đà Nẵng - Hội An',
      guestCount: '60 khách',
      departureDate: '2026-12-30',
      estimatedBudget: '5.000.000đ / khách',
      specialRequirements: 'Gala Dinner + Teambuilding bãi biển Mỹ Khê'
    })
  });
  const reqCreated = customCreate.data?.data;
  const customList = await api('/api/admin/custom-tours', {
    headers: { Authorization: `Bearer ${staffToken}` }
  });
  const customUpdate = await api(`/api/admin/custom-tours/${reqCreated.requestId}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: JSON.stringify({
      requestStatus: 'QUOTED',
      staffNotes: 'Đã gửi báo giá 4.850.000đ/khách kèm kịch bản Gala.'
    })
  });
  assert(
    customCreate.status === 201 &&
      reqCreated?.requestCode?.startsWith('REQ-') &&
      customList.ok &&
      customList.data?.data?.some((r) => r.requestCode === reqCreated.requestCode) &&
      customUpdate.ok &&
      customUpdate.data?.data?.requestStatus === 'QUOTED',
    `W7-TC11: Luồng Tour Đoàn B2B (${reqCreated?.requestCode}) lưu SQL Server & STAFF cập nhật QUOTED thành công`
  );

  // W7-STRESS: Kiểm thử chịu tải đồng thời 50 request /api/tours & 20 webhook trùng lặp đồng thời
  const stressTourReqs = Array.from({ length: 50 }, () => api('/api/tours'));
  const stressTourResults = await Promise.all(stressTourReqs);
  const maxTourLatency = Math.max(...stressTourResults.map((r) => r.elapsedMs));
  const avgTourLatency = Math.round(
    stressTourResults.reduce((s, r) => s + r.elapsedMs, 0) / stressTourResults.length
  );
  assert(
    stressTourResults.every((r) => r.ok && r.data?.data?.length >= 40),
    `W7-STRESS-1: 50 request đồng thời tới /api/tours thành công 100% (Avg: ${avgTourLatency}ms, Max: ${maxTourLatency}ms)`
  );

  // 20 Webhook đồng thời cùng 1 gatewayTransactionId trên đơn vừa tạo để kiểm tra Idempotency dưới tải đồng thời
  const bkStress = (
    await api('/api/bookings', {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
      body: JSON.stringify({
        userId,
        tourId: targetTour.id,
        scheduleId: targetSchedule.id,
        numAdults: 1,
        contactName: 'Stress Test',
        contactEmail: 'hung@example.com',
        contactPhone: '0912345678',
        paymentMethod: 'VIETQR'
      })
    })
  ).data?.data;

  const raceTxId = `RACE-${Date.now()}`;
  const raceResults = await Promise.all(
    Array.from({ length: 20 }, () =>
      api('/api/payments/webhook/vietqr', {
        method: 'POST',
        body: JSON.stringify({
          gatewayTransactionId: raceTxId,
          bookingCode: bkStress.bookingCode,
          transferContent: `TWMPAY ${bkStress.bookingCode}`,
          transferAmount: bkStress.finalAmount
        })
      })
    )
  );
  const verifiedCount = raceResults.filter((r) => r.data?.code === 'PAYMENT_VERIFIED').length;
  const dupCount = raceResults.filter((r) => r.data?.code === 'DUPLICATE_TRANSACTION').length;
  assert(
    verifiedCount === 1 && dupCount === 19,
    `W7-STRESS-2: 20 Webhook đồng thời cùng TxID (${verifiedCount} xử lý thật, ${dupCount} chặn Idempotency)`
  );

  console.log('\n======================================================================');
  if (process.exitCode === 1) {
    console.error('❌ CÓ TEST CASE BỊ LỖI TRONG BỘ KIỂM THỬ TUẦN 7!');
  } else {
    console.log('🎉 HOÀN TẤT 100% TẤT CẢ 12 TEST CASES TUẦN 7 + CONCURRENCY STRESS TEST!');
  }
  console.log('======================================================================');
}

runWeek7Tests().catch((err) => {
  console.error('❌ Lỗi chạy kiểm thử Tuần 7:', err);
  process.exit(1);
});
