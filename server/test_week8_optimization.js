/**
 * BỘ KIỂM THỬ NGHIỆM THU TUẦN 8: BẢO MẬT API, HIỆU NĂNG, LIÊN THÔNG DỮ LIỆU & CRUD
 */

const BASE_URL = process.env.API_BASE_URL || 'http://127.0.0.1:5000';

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
    console.error(`❌ [FAIL] ${label}`, detail ? `\n   -> ${detail}` : '');
    process.exitCode = 1;
  } else {
    console.log(`✅ [PASS] ${label}`);
  }
}

async function runWeek8Tests() {
  console.log('======================================================================');
  console.log('🚀 BẮT ĐẦU KIỂM THỬ TUẦN 8 (SECURITY, CONTRACTS, COUPONS & CACHE)');
  console.log('======================================================================\n');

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

  assert(adminLogin.ok && staffLogin.ok && userLogin.ok, 'Auth: Đăng nhập 3 vai trò RBAC thành công');
  const adminToken = adminLogin.data.data.token;
  const staffToken = staffLogin.data.data.token;
  const userToken = userLogin.data.data.token;

  // 1. Endpoint công khai rò rỉ PII phải bị xóa (404)
  const leakedUsersRes = await api('/api/auth/users');
  assert(leakedUsersRes.status === 404, 'W8-SEC-01: Endpoint công khai GET /api/auth/users đã bị gỡ bỏ (HTTP 404)');

  // 2. Chặn toàn bộ request không token trên các endpoint Admin / Cache / Cá nhân
  const anonAdminBookings = await api('/api/admin/bookings');
  const anonDashboard = await api('/api/admin/dashboard');
  const anonReviews = await api('/api/admin/reviews');
  const anonFlush = await api('/api/cache/flush', { method: 'POST' });
  const anonMyTrips = await api('/api/bookings/my-trips?userId=1');
  const anonNotifs = await api('/api/notifications?userId=3');
  assert(
    anonAdminBookings.status === 401 &&
      anonDashboard.status === 401 &&
      anonReviews.status === 401 &&
      anonFlush.status === 401 &&
      anonMyTrips.status === 401 &&
      anonNotifs.status === 401,
    'W8-SEC-02: Đóng hoàn toàn lỗ hổng optionalAuth — mọi endpoint Admin/Cache/Cá nhân thiếu token trả HTTP 401'
  );

  // 3. RBAC cho Review Moderation, Coupons CRUD, Schedules Inventory
  const staffHideReview = await api('/api/admin/reviews/rev-1/visibility', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: JSON.stringify({ isVisible: false })
  });
  const staffListReviews = await api('/api/admin/reviews', {
    headers: { Authorization: `Bearer ${staffToken}` }
  });
  const staffCreateCoupon = await api('/api/admin/coupons', {
    method: 'POST',
    headers: { Authorization: `Bearer ${staffToken}` },
    body: JSON.stringify({ code: 'STAFFTRY', discountType: 'PERCENTAGE', discountValue: 5 })
  });
  assert(
    staffHideReview.status === 403 && staffListReviews.ok && staffCreateCoupon.status === 403,
    'W8-RBAC-03: STAFF xem được reviews (200) nhưng bị chặn ẩn đánh giá & tạo coupon (HTTP 403)'
  );

  // 3b. Admin không được tự hạ/đổi vai trò của chính mình (chỉ phân quyền cho tài khoản khác)
  const adminSelfId = adminLogin.data?.data?.userId ?? adminLogin.data?.data?.user?.userId;
  const adminSelfRoleChange = await api(`/api/admin/users/${adminSelfId}/role`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ role: 'USER' })
  });
  assert(
    Boolean(adminSelfId) && adminSelfRoleChange.status === 403,
    'W8-RBAC-03b: Chặn Admin tự thay đổi vai trò của chính mình (HTTP 403 — chỉ phân quyền cho tài khoản khác)',
    `adminSelfId=${adminSelfId}, status=${adminSelfRoleChange.status}`
  );

  // 4. Coupon Validation SQL Server + Admin Coupon CRUD
  const couponCodeTest = `W8TEST${Date.now().toString().slice(-5)}`;
  const createCouponRes = await api('/api/admin/coupons', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({
      code: couponCodeTest,
      discountType: 'FIXED_AMOUNT',
      discountValue: 350000,
      minOrder: 2000000,
      usageLimit: 50
    })
  });
  const validateNewCoupon = await api('/api/coupons/validate', {
    method: 'POST',
    body: JSON.stringify({ code: couponCodeTest, orderAmount: 4000000 })
  });
  const toggleCouponOff = await api(`/api/admin/coupons/${couponCodeTest}`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ isActive: false })
  });
  const validateDisabledCoupon = await api('/api/coupons/validate', {
    method: 'POST',
    body: JSON.stringify({ code: couponCodeTest, orderAmount: 4000000 })
  });
  assert(
    createCouponRes.status === 201 &&
      validateNewCoupon.ok &&
      validateNewCoupon.data?.data?.discountAmount === 350000 &&
      toggleCouponOff.ok &&
      validateDisabledCoupon.status === 404,
    `W8-CRUD-04: Tạo, kiểm tra (350.000đ) và tạm tắt Coupon ${couponCodeTest} trên SQL Server`
  );

  // 5. Community Like Toggle (Chống spam +1 vô hạn)
  const postsRes = await api('/api/community/posts');
  const firstPost = postsRes.data?.data?.[0];
  if (firstPost) {
    const like1 = await api(`/api/community/posts/${firstPost.id}/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` }
    });
    const like2 = await api(`/api/community/posts/${firstPost.id}/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` }
    });
    assert(
      like1.ok &&
        like2.ok &&
        like1.data?.liked !== like2.data?.liked &&
        Math.abs(Number(like1.data?.likesCount) - Number(like2.data?.likesCount)) === 1,
      `W8-COMM-05: Toggle Like/Unlike chuẩn xác trên dbo.blog_likes (${like1.data?.likesCount} ↔ ${like2.data?.likesCount})`
    );
  }

  // 6. Notification Hub Simulate Reminder Contract
  const simRes = await api('/api/notifications/simulate-reminder', {
    method: 'POST',
    headers: { Authorization: `Bearer ${userToken}` },
    body: JSON.stringify({ channel: 'ZALO' })
  });
  assert(
    simRes.ok &&
      simRes.data?.data?.id &&
      simRes.data?.data?.isRead === false &&
      Boolean(simRes.data?.data?.time),
    `W8-NOTIF-06: Simulate-reminder trả về đầy đủ Notification object chuẩn (${simRes.data?.data?.id})`
  );

  // 7. Reviews Data Contract (adminReply camelCase & Cache Stats)
  const pubRevRes = await api('/api/reviews');
  const cacheStatsRes = await api('/api/cache/stats', {
    headers: { Authorization: `Bearer ${adminToken}` }
  });
  assert(
    pubRevRes.ok &&
      Array.isArray(pubRevRes.data?.data) &&
      cacheStatsRes.ok &&
      cacheStatsRes.data?.data?.maxKeysLimit === 500,
    'W8-DATA-07: API Reviews & FastCache LRU (limit 500 keys) hoạt động ổn định'
  );

  console.log('\n======================================================================');
  if (process.exitCode === 1) {
    console.error('❌ CÓ TEST CASE THẤT BẠI TRONG BỘ KIỂM THỬ TUẦN 8!');
  } else {
    console.log('🎉 HOÀN TẤT 100% BỘ KIỂM THỬ NGHIỆM THU TUẦN 8!');
  }
  console.log('======================================================================');
}

runWeek8Tests().catch((err) => {
  console.error('❌ Lỗi thực thi test Week 8:', err);
  process.exit(1);
});

