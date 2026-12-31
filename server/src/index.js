import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { getDbPool, sql } from './db.js';
import authRouter, {
  optionalAuth,
  requireAuth,
  requireStaffOrAdmin,
  requireAdmin
} from './auth.js';
import { cache, cacheMiddleware } from './cache.js';
import { writeAuditLog, readAuditLogs } from './audit.js';
import {
  mockCategories,
  mockTours,
  mockCoupons,
  mockReviews
} from './mockData.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Security headers & CORS allowlist
const allowedOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      if (/^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
    credentials: true
  })
);
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-DNS-Prefetch-Control', 'off');
  next();
});
app.use(express.json({ limit: '2mb' }));

// Rate limit nhẹ cho Auth để ngăn brute-force nhưng vẫn thoải mái cho kiểm thử & thao tác thường
const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 150,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Quá nhiều yêu cầu xác thực, vui lòng thử lại sau ít phút.' }
});

// ── Authentication (register, login, forgot/reset password) ──
app.use('/api/auth/login', authRateLimiter);
app.use('/api/auth/register', authRateLimiter);
app.use('/api/auth/forgot-password', authRateLimiter);
app.use('/api/auth', authRouter);

// In-memory data store for live state changes
let toursData = JSON.parse(JSON.stringify(mockTours));
let bookingsData = [];
let reviewsData = JSON.parse(JSON.stringify(mockReviews));
let couponsData = JSON.parse(JSON.stringify(mockCoupons));

function createSlug(value) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function mapSqlTourRows(tourRows, scheduleRows, imageRows, itineraryRows) {
  return tourRows.map((row) => ({
    id: `dbtour-${row.tour_id}`,
    source: 'database',
    title: row.title,
    slug: row.slug,
    categoryId: `dbcat-${row.category_id}`,
    categoryName: row.category_name,
    departureCity: row.departure_location,
    destinationCity: row.destination_name,
    durationDays: row.duration_days,
    durationNights: row.duration_nights,
    transportType: row.transportation,
    tourType: row.tour_type,
    ratingAverage: Number(row.rating_avg),
    reviewCount: row.total_reviews,
    isFeatured: Boolean(row.is_featured),
    isActive: Boolean(row.is_active),
    thumbnailUrl: row.thumbnail_url || '',
    albumImages: imageRows
      .filter((image) => image.tour_id === row.tour_id)
      .map((image) => image.image_url),
    overviewDescription: row.overview_description || '',
    inclusions: row.inclusions || '',
    exclusions: row.exclusions || '',
    cancellationPolicy: row.cancellation_policy || '',
    schedules: scheduleRows
      .filter((schedule) => schedule.tour_id === row.tour_id)
      .map((schedule) => ({
        id: `dbsch-${schedule.schedule_id}`,
        departureDate: schedule.departure_date.toISOString().slice(0, 10),
        returnDate: schedule.return_date.toISOString().slice(0, 10),
        adultPrice: Number(schedule.adult_price),
        childPrice: Number(schedule.child_price),
        infantPrice: Number(schedule.infant_price),
        maxCapacity: schedule.max_capacity,
        minCapacity: schedule.min_capacity,
        bookedSlots: schedule.booked_slots,
        status: schedule.status
      })),
    itineraries: itineraryRows
      .filter((itinerary) => itinerary.tour_id === row.tour_id)
      .map((itinerary) => ({
        dayNumber: itinerary.day_number,
        title: itinerary.day_title,
        description: itinerary.description,
        activities: (() => {
          if (!itinerary.activities) return [];
          try {
            return JSON.parse(itinerary.activities);
          } catch {
            return String(itinerary.activities).split(',').map((s) => s.trim()).filter(Boolean);
          }
        })(),
        meals: itinerary.meals || '',
        hotel: itinerary.hotel || ''
      }))
  }));
}

async function getSqlTours(includeInactive = false) {
  const pool = await getDbPool();
  const tourResult = await pool.request()
    .input('includeInactive', sql.Bit, includeInactive)
    .query(`
      SELECT t.tour_id, t.title, t.slug, t.category_id, c.category_name,
             t.destination_id, d.destination_name, t.duration_days, t.duration_nights,
             t.departure_location, t.transportation, t.inclusions, t.exclusions,
             t.cancellation_policy, t.thumbnail_url, t.rating_avg, t.total_reviews,
             t.is_active, t.overview_description, t.tour_type, t.is_featured
      FROM dbo.tours t
      INNER JOIN dbo.categories c ON c.category_id = t.category_id
      INNER JOIN dbo.destinations d ON d.destination_id = t.destination_id
      WHERE @includeInactive = 1 OR t.is_active = 1
      ORDER BY t.created_at DESC;
    `);

  if (tourResult.recordset.length === 0) return [];

  const ids = tourResult.recordset.map((tour) => tour.tour_id);
  const tourIdList = ids.map((_, index) => `@tourId${index}`).join(', ');
  const bindTourIds = (request) => {
    ids.forEach((id, index) => request.input(`tourId${index}`, sql.BigInt, id));
    return request;
  };
  const [scheduleResult, imageResult, itineraryResult] = await Promise.all([
    bindTourIds(pool.request())
      .query(`
        SELECT s.schedule_id, s.tour_id, s.departure_date, s.return_date,
               s.adult_price, s.child_price, s.infant_price, s.max_capacity,
               s.min_capacity, s.booked_slots, s.status
        FROM dbo.tour_schedules s
        WHERE s.tour_id IN (${tourIdList});
      `),
    bindTourIds(pool.request())
      .query(`
        SELECT image_id, tour_id, image_url
        FROM dbo.tour_images
        WHERE tour_id IN (${tourIdList})
        ORDER BY image_id;
      `),
    bindTourIds(pool.request())
      .query(`
        SELECT itinerary_id, tour_id, day_number, day_title, description, activities, meals, hotel
        FROM dbo.tour_itineraries
        WHERE tour_id IN (${tourIdList})
        ORDER BY day_number;
      `)
  ]);

  return mapSqlTourRows(
    tourResult.recordset,
    scheduleResult.recordset,
    imageResult.recordset,
    itineraryResult.recordset
  );
}

function validateTourPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return 'Dữ liệu tour không hợp lệ';
  }
  const requiredText = [
    'title', 'categoryName', 'destinationCity', 'departureCity',
    'transportType', 'overviewDescription', 'thumbnailUrl'
  ];
  if (requiredText.some((key) => typeof body[key] !== 'string' || !body[key].trim())) {
    return 'Vui lòng nhập đầy đủ tên tour, danh mục, điểm đến, điểm khởi hành, phương tiện, mô tả và ảnh đại diện';
  }
  if (body.title.trim().length > 200 || body.categoryName.trim().length > 100 ||
      body.destinationCity.trim().length > 100 || body.departureCity.trim().length > 150 ||
      body.thumbnailUrl.trim().length > 500) {
    return 'Một số nội dung vượt quá giới hạn độ dài cho phép';
  }
  if (!['BUS', 'PLANE', 'TRAIN', 'MIXED'].includes(body.transportType) ||
      !['RESORT', 'TREKKING', 'CULTURAL', 'FOOD', 'FAMILY'].includes(body.tourType || 'RESORT')) {
    return 'Phương tiện hoặc loại hình tour không hợp lệ';
  }
  if (!Number.isInteger(Number(body.durationDays)) || Number(body.durationDays) < 1 ||
      !Number.isInteger(Number(body.durationNights)) || Number(body.durationNights) < 0) {
    return 'Thời lượng tour không hợp lệ';
  }
  if (!Array.isArray(body.schedules) || body.schedules.length === 0) {
    return 'Tour cần có ít nhất một lịch khởi hành';
  }
  for (const schedule of body.schedules) {
    const departureDate = new Date(schedule.departureDate);
    const returnDate = new Date(schedule.returnDate);
    if (!schedule.departureDate || !schedule.returnDate ||
        Number.isNaN(departureDate.getTime()) || Number.isNaN(returnDate.getTime()) ||
        returnDate < departureDate ||
        !Number.isFinite(Number(schedule.adultPrice)) || Number(schedule.adultPrice) < 0 ||
        !Number.isFinite(Number(schedule.childPrice)) || Number(schedule.childPrice) < 0 ||
        !Number.isFinite(Number(schedule.infantPrice)) || Number(schedule.infantPrice) < 0 ||
        !Number.isInteger(Number(schedule.maxCapacity)) || Number(schedule.maxCapacity) < 1 ||
        !Number.isInteger(Number(schedule.minCapacity)) || Number(schedule.minCapacity) < 0 ||
        Number(schedule.minCapacity) > Number(schedule.maxCapacity)) {
      return 'Thông tin lịch khởi hành, giá hoặc sức chứa không hợp lệ';
    }
  }
  if (body.albumImages !== undefined &&
      (!Array.isArray(body.albumImages) || body.albumImages.some((image) => typeof image !== 'string' || image.length > 500))) {
    return 'Danh sách ảnh tour không hợp lệ';
  }
  if (body.itineraries !== undefined) {
    if (!Array.isArray(body.itineraries)) return 'Lịch trình tour không hợp lệ';
    const days = new Set();
    for (const itinerary of body.itineraries) {
      const dayNumber = Number(itinerary.dayNumber);
      if (!Number.isInteger(dayNumber) || dayNumber < 1 ||
          dayNumber > Number(body.durationDays) ||
          typeof itinerary.title !== 'string' || !itinerary.title.trim() || itinerary.title.length > 200 ||
          typeof itinerary.description !== 'string' || !itinerary.description.trim() ||
          (itinerary.activities !== undefined &&
            (!Array.isArray(itinerary.activities) || itinerary.activities.some((activity) => typeof activity !== 'string'))) ||
          days.has(dayNumber)) {
        return 'Thông tin ngày trong lịch trình không hợp lệ hoặc bị trùng';
      }
      days.add(dayNumber);
    }
  }
  return null;
}

async function ensureCategoryAndDestination(transaction, body) {
  const categoryName = body.categoryName.trim();
  const destinationName = body.destinationCity.trim();
  const category = await new sql.Request(transaction)
    .input('categoryName', sql.NVarChar(100), categoryName)
    .query(`
      SELECT category_id FROM dbo.categories WHERE category_name = @categoryName;
    `);
  let categoryId = category.recordset[0]?.category_id;
  if (!categoryId) {
    const categorySlug = createSlug(categoryName);
    const inserted = await new sql.Request(transaction)
      .input('categoryName', sql.NVarChar(100), categoryName)
      .input('categorySlug', sql.VarChar(120), `${categorySlug}-${Date.now().toString(36)}`)
      .query(`
        INSERT INTO dbo.categories (category_name, slug)
        OUTPUT INSERTED.category_id
        VALUES (@categoryName, @categorySlug);
      `);
    categoryId = inserted.recordset[0].category_id;
  }

  const destination = await new sql.Request(transaction)
    .input('destinationName', sql.NVarChar(100), destinationName)
    .query(`
      SELECT TOP 1 destination_id FROM dbo.destinations
      WHERE destination_name = @destinationName ORDER BY destination_id;
    `);
  let destinationId = destination.recordset[0]?.destination_id;
  if (!destinationId) {
    const inserted = await new sql.Request(transaction)
      .input('destinationName', sql.NVarChar(100), destinationName)
      .query(`
        INSERT INTO dbo.destinations (destination_name, region)
        OUTPUT INSERTED.destination_id
        VALUES (@destinationName, N'Toàn quốc');
      `);
    destinationId = inserted.recordset[0].destination_id;
  }

  return { categoryId, destinationId };
}

async function saveTourSchedules(transaction, tourId, schedules) {
  const existingResult = await new sql.Request(transaction)
    .input('tourId', sql.BigInt, tourId)
    .query('SELECT schedule_id, booked_slots, hold_slots, status FROM dbo.tour_schedules WHERE tour_id = @tourId;');
  const existing = new Map(existingResult.recordset.map((row) => [String(row.schedule_id), row]));
  const retainedIds = new Set();

  for (const schedule of schedules) {
    const rawId = schedule.id ? String(schedule.id).replace(/^(dbsch-|sch-)/, '') : '';
    const cleanId = /^\d+$/.test(rawId) ? rawId : '';
    const current = cleanId ? existing.get(cleanId) : null;
    const maxCapacity = Number(schedule.maxCapacity) || 20;
    if (current && maxCapacity < (current.booked_slots || 0) + (current.hold_slots || 0)) {
      throw Object.assign(new Error('Sức chứa không thể thấp hơn số chỗ đã đặt hoặc đang giữ'), { statusCode: 409 });
    }
    const request = new sql.Request(transaction)
      .input('tourId', sql.BigInt, tourId)
      .input('departureDate', sql.Date, schedule.departureDate)
      .input('returnDate', sql.Date, schedule.returnDate)
      .input('adultPrice', sql.Decimal(18, 2), Number(schedule.adultPrice))
      .input('childPrice', sql.Decimal(18, 2), Number(schedule.childPrice))
      .input('infantPrice', sql.Decimal(18, 2), Number(schedule.infantPrice))
      .input('maxCapacity', sql.Int, maxCapacity)
      .input('minCapacity', sql.Int, Number(schedule.minCapacity));

    if (current) {
      retainedIds.add(cleanId);
      await request
        .input('scheduleId', sql.BigInt, cleanId)
        .query(`
          UPDATE dbo.tour_schedules
          SET departure_date = @departureDate, return_date = @returnDate,
              adult_price = @adultPrice, child_price = @childPrice, infant_price = @infantPrice,
              max_capacity = @maxCapacity, min_capacity = @minCapacity,
              status = CASE
                WHEN status IN ('COMPLETED', 'CANCELLED') THEN status
                WHEN booked_slots + hold_slots >= @maxCapacity THEN 'SOLD_OUT'
                ELSE 'AVAILABLE'
              END
          WHERE schedule_id = @scheduleId AND tour_id = @tourId;
        `);
    } else {
      await request.query(`
        INSERT INTO dbo.tour_schedules (
          tour_id, departure_date, return_date, adult_price, child_price, infant_price,
          max_capacity, min_capacity, booked_slots, hold_slots, status
        )
        VALUES (
          @tourId, @departureDate, @returnDate, @adultPrice, @childPrice, @infantPrice,
          @maxCapacity, @minCapacity, 0, 0, 'AVAILABLE'
        );
      `);
    }
  }

  for (const [id] of existing) {
    if (retainedIds.has(id)) continue;
    const bookingResult = await new sql.Request(transaction)
      .input('scheduleId', sql.BigInt, id)
      .query('SELECT COUNT_BIG(*) AS booking_count FROM dbo.bookings WHERE schedule_id = @scheduleId;');
    if (Number(bookingResult.recordset[0].booking_count) > 0) {
      throw Object.assign(new Error('Không thể xóa lịch khởi hành đã có đơn đặt tour'), { statusCode: 409 });
    }
    await new sql.Request(transaction)
      .input('scheduleId', sql.BigInt, id)
      .query('DELETE FROM dbo.tour_schedules WHERE schedule_id = @scheduleId;');
  }
}

async function saveTourImages(transaction, tourId, images) {
  await new sql.Request(transaction)
    .input('tourId', sql.BigInt, tourId)
    .query('DELETE FROM dbo.tour_images WHERE tour_id = @tourId;');
  for (const imageUrl of images || []) {
    if (!imageUrl.trim()) continue;
    await new sql.Request(transaction)
      .input('tourId', sql.BigInt, tourId)
      .input('imageUrl', sql.NVarChar(500), imageUrl.trim())
      .query(`
        INSERT INTO dbo.tour_images (tour_id, image_url, is_thumbnail)
        VALUES (@tourId, @imageUrl, 0);
      `);
  }
}

async function saveTourItineraries(transaction, tourId, itineraries) {
  await new sql.Request(transaction)
    .input('tourId', sql.BigInt, tourId)
    .query('DELETE FROM dbo.tour_itineraries WHERE tour_id = @tourId;');
  for (const itinerary of itineraries || []) {
    const dayNumber = Number(itinerary.dayNumber) || 1;
    const dayTitle = (itinerary.title || itinerary.dayTitle || `Ngày ${dayNumber}`).trim();
    const description = (itinerary.description || '').trim();
    let activitiesStr = '[]';
    if (Array.isArray(itinerary.activities)) {
      activitiesStr = JSON.stringify(itinerary.activities);
    } else if (typeof itinerary.activitiesText === 'string' && itinerary.activitiesText.trim()) {
      activitiesStr = JSON.stringify(itinerary.activitiesText.split(',').map((s) => s.trim()).filter(Boolean));
    }

    await new sql.Request(transaction)
      .input('tourId', sql.BigInt, tourId)
      .input('dayNumber', sql.Int, dayNumber)
      .input('dayTitle', sql.NVarChar(200), dayTitle)
      .input('description', sql.NVarChar(sql.MAX), description)
      .input('activities', sql.NVarChar(sql.MAX), activitiesStr)
      .input('meals', sql.NVarChar(100), itinerary.meals || '')
      .input('hotel', sql.NVarChar(200), itinerary.hotel || '')
      .query(`
        INSERT INTO dbo.tour_itineraries (tour_id, day_number, day_title, description, activities, meals, hotel)
        VALUES (@tourId, @dayNumber, @dayTitle, @description, @activities, @meals, @hotel);
      `);
  }
}

async function executeTourWrite(req, res, operation, auditAction = 'SAVE_TOUR') {
  const validationMessage = validateTourPayload(req.body);
  if (validationMessage) {
    return res.status(400).json({ success: false, message: validationMessage });
  }

  let transaction;
  let transactionStarted = false;
  try {
    transaction = new sql.Transaction(await getDbPool());
    await transaction.begin();
    transactionStarted = true;
    const { categoryId, destinationId } = await ensureCategoryAndDestination(transaction, req.body);
    const firstSchedule = req.body.schedules[0];
    const tourId = await operation(transaction, categoryId, destinationId, firstSchedule);
    await saveTourSchedules(transaction, tourId, req.body.schedules);
    await saveTourImages(transaction, tourId, req.body.albumImages || []);
    await saveTourItineraries(transaction, tourId, req.body.itineraries || []);
    await transaction.commit();
    cache.del('tours'); // Xóa cache danh sách tour sau khi cập nhật
    void writeAuditLog({
      actorUserId: req.user?.userId,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      actionType: auditAction,
      targetRef: `dbtour-${tourId}`,
      statusCode: 200,
      detailMessage: `${auditAction === 'CREATE_TOUR' ? 'Tạo tour mới' : 'Cập nhật tour'}: "${req.body.title.trim()}"`
    });
    return res.json({ success: true, message: 'Lưu tour thành công', data: { tourId } });
  } catch (err) {
    if (transactionStarted) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error('[Admin tours] Lỗi rollback transaction:', rollbackError.message);
      }
    }
    console.error('[Admin tours] Lỗi lưu tour:', err.message);
    return res.status(err.statusCode || 500).json({ success: false, message: err.message || 'Không thể lưu tour vào SQL Server' });
  }
}

// Helper khởi tạo cấu hình thanh toán VietQR tiêu chuẩn EMVCo (2.1 Thanh toán QR thực tế)
const VIETQR_BANK_CONFIG = {
  bankId: '970436',
  bankCode: 'VCB',
  bankName: 'Vietcombank - Ngân hàng TMCP Ngoại thương Việt Nam',
  accountNo: '1027250930',
  accountName: 'CONG TY DU LICH TRAVEL WITH ME'
};

export function buildVietQrPaymentInfo(bookingCode, finalAmount) {
  const amount = Math.max(0, Number(finalAmount) || 0);
  const transferContent = `TWMPAY ${bookingCode}`;
  const qrImageUrl = `https://img.vietqr.io/image/${VIETQR_BANK_CONFIG.bankId}-${VIETQR_BANK_CONFIG.accountNo}-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(
    transferContent
  )}&accountName=${encodeURIComponent(VIETQR_BANK_CONFIG.accountName)}`;

  return {
    ...VIETQR_BANK_CONFIG,
    expectedAmount: amount,
    transferContent,
    qrImageUrl
  };
}

// Helper chuyển đổi dòng dữ liệu từ SQL Server dbo.bookings sang đối tượng chuẩn
export function mapDbBookingRow(row) {
  let passengers = [];
  if (row.passengers_json) {
    try {
      passengers = typeof row.passengers_json === 'string' ? JSON.parse(row.passengers_json) : row.passengers_json;
    } catch {
      passengers = [];
    }
  }

  let departureDateStr = row.departure_date;
  if (row.departure_date instanceof Date) {
    departureDateStr = row.departure_date.toISOString().slice(0, 10);
  }
  let returnDateStr = row.return_date;
  if (row.return_date instanceof Date) {
    returnDateStr = row.return_date.toISOString().slice(0, 10);
  }

  const paymentStatus = String(row.payment_status || 'PENDING').toUpperCase();
  const bookingStatus = String(row.booking_status || 'PENDING_PAYMENT').toUpperCase();
  const isPaymentVerified =
    paymentStatus === 'PAID' &&
    ['PAID', 'CONFIRMED', 'COMPLETED', 'IN_TOUR'].includes(bookingStatus);

  const finalAmount = Number(row.total_amount) || 0;

  return {
    id: `bk-${row.booking_id}`,
    bookingId: row.booking_id,
    bookingCode: row.booking_code,
    userId: row.user_id,
    tourId: row.tour_id,
    tourTitle: row.tour_title,
    tourImage: row.tour_image,
    scheduleId: row.schedule_id ? `sch-${row.schedule_id}` : null,
    departureDate: departureDateStr,
    returnDate: returnDateStr,
    numAdults: row.num_adults,
    numChildren: row.num_children,
    numInfants: row.num_infants,
    totalPassengers: (row.num_adults || 0) + (row.num_children || 0) + (row.num_infants || 0),
    baseAmount: Number(row.subtotal),
    discountAmount: Number(row.discount_amount),
    finalAmount,
    paymentMethod: row.payment_method,
    paymentStatus,
    status: bookingStatus,
    contactName: row.contact_name,
    contactEmail: row.contact_email,
    contactPhone: row.contact_phone,
    specialNotes: row.special_requests,
    passengers,
    // Chỉ cấp vé QR sau khi thanh toán đã được xác nhận hợp lệ (PAID)
    qrCodeToken: isPaymentVerified ? row.qr_ticket_code : null,
    expiresAt: row.expires_at || null,
    checkedInAt: row.checked_in_at || null,
    checkedInBy: row.checked_in_by || null,
    vietqrPayment: buildVietQrPaymentInfo(row.booking_code, finalAmount),
    createdAt: row.created_at
  };
}

// Helper cập nhật giữ chỗ & hoàn trả chỗ trống đồng bộ giữa SQL Server và bộ nhớ đệm
async function reserveScheduleSlots(poolOrTx, scheduleId, seatsNeeded) {
  const seats = Math.max(0, Number(seatsNeeded) || 0);
  if (!seats) return { ok: true };
  const cleanId = scheduleId ? Number(String(scheduleId).replace(/\D/g, '')) : NaN;
  if (!poolOrTx || !Number.isInteger(cleanId) || cleanId <= 0) return { ok: true };

  const checkRes = await new sql.Request(poolOrTx)
    .input('scheduleId', sql.BigInt, cleanId)
    .query('SELECT schedule_id, max_capacity, booked_slots, hold_slots FROM dbo.tour_schedules WHERE schedule_id = @scheduleId;');
  if (checkRes.recordset.length === 0) return { ok: true };

  const sch = checkRes.recordset[0];
  const available = Number(sch.max_capacity) - Number(sch.booked_slots || 0) - Number(sch.hold_slots || 0);
  if (available < seats) {
    return {
      ok: false,
      available,
      message: `Rất tiếc! Tour này chỉ còn ${Math.max(0, available)} chỗ trống trên SQL Server, không đủ cho ${seats} hành khách.`
    };
  }

  const upd = await new sql.Request(poolOrTx)
    .input('scheduleId', sql.BigInt, cleanId)
    .input('seats', sql.Int, seats)
    .query(`
      UPDATE dbo.tour_schedules
      SET booked_slots = booked_slots + @seats,
          status = CASE WHEN booked_slots + hold_slots + @seats >= max_capacity THEN 'SOLD_OUT' ELSE 'AVAILABLE' END
      WHERE schedule_id = @scheduleId
        AND booked_slots + hold_slots + @seats <= max_capacity;
    `);
  if (upd.rowsAffected[0] === 0) {
    return {
      ok: false,
      available: 0,
      message: 'Rất tiếc! Suất đặt vừa hết chỗ trong quá trình xử lý đồng thời.'
    };
  }
  cache.del('tours');
  return { ok: true };
}

async function releaseScheduleSlots(pool, tourId, scheduleId, seatsToRelease) {
  const seats = Math.max(0, Number(seatsToRelease) || 0);
  if (!seats) return;

  // Cập nhật bộ nhớ đệm in-memory
  const memTour = toursData.find((t) => t.id === tourId || String(t.id) === String(tourId));
  if (memTour && Array.isArray(memTour.schedules)) {
    const memSch = memTour.schedules.find(
      (s) => s.id === scheduleId || String(s.id).replace(/\D/g, '') === String(scheduleId || '').replace(/\D/g, '')
    );
    if (memSch) {
      memSch.bookedSlots = Math.max(0, (memSch.bookedSlots || 0) - seats);
      if (memSch.bookedSlots < memSch.maxCapacity) {
        memSch.status = 'AVAILABLE';
      }
    }
  }

  const cleanId = scheduleId ? Number(String(scheduleId).replace(/\D/g, '')) : NaN;
  if (pool && Number.isInteger(cleanId) && cleanId > 0) {
    await pool.request()
      .input('scheduleId', sql.BigInt, cleanId)
      .input('seats', sql.Int, seats)
      .query(`
        UPDATE dbo.tour_schedules
        SET booked_slots = CASE WHEN booked_slots - @seats < 0 THEN 0 ELSE booked_slots - @seats END,
            status = CASE
              WHEN status IN ('COMPLETED', 'CANCELLED') THEN status
              WHEN (CASE WHEN booked_slots - @seats < 0 THEN 0 ELSE booked_slots - @seats END) + hold_slots < max_capacity THEN 'AVAILABLE'
              ELSE status
            END
        WHERE schedule_id = @scheduleId;
      `).catch(() => {});
  }
  cache.del('tours');
}

// Bộ nhớ chống giao dịch Webhook trùng lặp (Idempotency Store) + In-flight Concurrency Lock
const processedGatewayTransactions = new Map();
const inFlightGatewayTransactions = new Set();

// Khởi tạo bảng Tuần 6-7 và nạp dữ liệu ban đầu từ SQL Server
getDbPool().then(async (pool) => {
  if (pool) {
    try {
      await pool.request().query(`
        IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'payment_transactions')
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
            created_at DATETIME DEFAULT GETDATE()
          );
        END;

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

        IF COL_LENGTH('dbo.bookings', 'checked_in_at') IS NULL
          ALTER TABLE dbo.bookings ADD checked_in_at DATETIME2 NULL;

        IF COL_LENGTH('dbo.bookings', 'checked_in_by') IS NULL
          ALTER TABLE dbo.bookings ADD checked_in_by NVARCHAR(150) NULL;
      `);

      const res = await pool.request().query('SELECT * FROM dbo.bookings ORDER BY created_at DESC');
      if (res.recordset && res.recordset.length > 0) {
        bookingsData = res.recordset.map(mapDbBookingRow);
        console.log(`[SQL Server] Đã nạp ${bookingsData.length} đơn đặt tour từ database TravelWithMe`);
      }
    } catch (e) {
      console.error('[SQL Server] Lỗi nạp bookings ban đầu:', e.message);
    }
  }
}).catch(() => {});

// 1. Lấy danh sách danh mục (Áp dụng Cache 5 phút)
app.get('/api/categories', cacheMiddleware(300, 'categories'), async (req, res) => {
  try {
    const pool = await getDbPool();
    const result = await pool.request().query(`
      SELECT category_id, category_name, slug, description
      FROM dbo.categories
      ORDER BY category_id;
    `);
    const databaseCategories = result.recordset.map((row) => ({
      id: `dbcat-${row.category_id}`,
      name: row.category_name,
      slug: row.slug,
      description: row.description || '',
      region: 'Toàn quốc'
    }));
    const dbCatNames = new Set(databaseCategories.map((c) => c.name.toLowerCase().trim()));
    const nonDupMockCategories = mockCategories.filter((m) => !dbCatNames.has(m.name.toLowerCase().trim()));
    res.json({ success: true, data: [...databaseCategories, ...nonDupMockCategories] });
  } catch (err) {
    console.error('[GET /api/categories] Không tải được danh mục từ SQL Server:', err.message);
    res.json({ success: true, data: mockCategories });
  }
});

// 2. Lấy danh sách Tours (Áp dụng Cache 60s, hỗ trợ lọc & sắp xếp, ưu tiên SQL Server, loại bỏ trùng lặp)
app.get('/api/tours', cacheMiddleware(60, 'tours'), async (req, res) => {
  const {
    keyword,
    departureCity,
    destinationCity,
    categoryId,
    tourType,
    transportType,
    minPrice,
    maxPrice,
    sortBy
  } = req.query;

  let databaseTours = [];
  try {
    databaseTours = await getSqlTours();
  } catch (err) {
    console.error('[GET /api/tours] Không tải được tour từ SQL Server:', err.message);
  }
  
  let results = [];
  if (databaseTours.length > 0) {
    const dbTitles = new Set(databaseTours.map((t) => (t.title || '').toLowerCase().trim()));
    const dbSlugs = new Set(databaseTours.map((t) => t.slug));
    const nonDuplicatedMock = toursData.filter(
      (m) => !dbTitles.has((m.title || '').toLowerCase().trim()) && !dbSlugs.has(m.slug)
    );
    results = [...databaseTours, ...nonDuplicatedMock];
  } else {
    results = [...toursData];
  }

  // Lọc theo từ khóa
  if (keyword) {
    const kw = keyword.toLowerCase().trim();
    results = results.filter(
      (t) =>
        t.title.toLowerCase().includes(kw) ||
        t.destinationCity.toLowerCase().includes(kw) ||
        t.departureCity.toLowerCase().includes(kw)
    );
  }

  // Lọc theo điểm đi
  if (departureCity && departureCity !== 'all') {
    results = results.filter((t) =>
      t.departureCity.toLowerCase().includes(departureCity.toLowerCase())
    );
  }

  // Lọc theo điểm đến
  if (destinationCity && destinationCity !== 'all') {
    results = results.filter((t) =>
      t.destinationCity.toLowerCase().includes(destinationCity.toLowerCase())
    );
  }

  // Lọc theo danh mục
  if (categoryId && categoryId !== 'all') {
    results = results.filter((t) => t.categoryId === categoryId);
  }

  // Lọc theo loại hình tour
  if (tourType && tourType !== 'all') {
    results = results.filter((t) => t.tourType === tourType);
  }

  // Lọc theo phương tiện
  if (transportType && transportType !== 'all') {
    results = results.filter((t) => t.transportType === transportType);
  }

  // Lọc theo khoảng giá (dựa trên giá người lớn thấp nhất của các schedule)
  if (minPrice || maxPrice) {
    const min = minPrice ? Number(minPrice) : 0;
    const max = maxPrice ? Number(maxPrice) : Infinity;

    results = results.filter((t) => {
      const minTourPrice = Math.min(
        ...t.schedules.map((s) => Number(s.adultPrice))
      );
      return minTourPrice >= min && minTourPrice <= max;
    });
  }

  // Sắp xếp
  if (sortBy === 'price_asc') {
    results.sort((a, b) => {
      const minA = Math.min(...a.schedules.map((s) => Number(s.adultPrice)));
      const minB = Math.min(...b.schedules.map((s) => Number(s.adultPrice)));
      return minA - minB;
    });
  } else if (sortBy === 'price_desc') {
    results.sort((a, b) => {
      const minA = Math.min(...a.schedules.map((s) => Number(s.adultPrice)));
      const minB = Math.min(...b.schedules.map((s) => Number(s.adultPrice)));
      return minB - minA;
    });
  } else if (sortBy === 'rating') {
    results.sort((a, b) => b.ratingAverage - a.ratingAverage);
  } else {
    // Mặc định: Phổ biến (số lượng review)
    results.sort((a, b) => b.reviewCount - a.reviewCount);
  }

  res.json({
    success: true,
    total: results.length,
    data: results
  });
});

app.get('/api/admin/tours', requireAdmin, async (req, res) => {
  try {
    const tours = await getSqlTours(true);
    res.json({ success: true, data: tours });
  } catch (err) {
    console.error('[GET /api/admin/tours] Lỗi:', err.message);
    res.status(500).json({ success: false, message: 'Không thể tải danh sách tour từ SQL Server' });
  }
});

app.post('/api/admin/tours', requireAdmin, async (req, res) => {
  return executeTourWrite(req, res, async (transaction, categoryId, destinationId, firstSchedule) => {
    const result = await new sql.Request(transaction)
      .input('title', sql.NVarChar(200), req.body.title.trim())
      .input('slug', sql.VarChar(220), `${createSlug(req.body.title)}-${Date.now().toString(36)}`)
      .input('categoryId', sql.Int, categoryId)
      .input('destinationId', sql.Int, destinationId)
      .input('durationDays', sql.Int, Number(req.body.durationDays))
      .input('durationNights', sql.Int, Number(req.body.durationNights))
      .input('departureLocation', sql.NVarChar(150), req.body.departureCity.trim())
      .input('transportation', sql.NVarChar(100), req.body.transportType)
      .input('adultPrice', sql.Decimal(18, 2), Number(firstSchedule.adultPrice))
      .input('childPrice', sql.Decimal(18, 2), Number(firstSchedule.childPrice))
      .input('infantPrice', sql.Decimal(18, 2), Number(firstSchedule.infantPrice))
      .input('overviewDescription', sql.NVarChar(sql.MAX), req.body.overviewDescription.trim())
      .input('inclusions', sql.NVarChar(sql.MAX), req.body.inclusions || '')
      .input('exclusions', sql.NVarChar(sql.MAX), req.body.exclusions || '')
      .input('cancellationPolicy', sql.NVarChar(sql.MAX), req.body.cancellationPolicy || '')
      .input('thumbnailUrl', sql.NVarChar(500), req.body.thumbnailUrl.trim())
      .input('tourType', sql.VarChar(30), req.body.tourType || 'RESORT')
      .input('isFeatured', sql.Bit, Boolean(req.body.isFeatured))
      .query(`
        INSERT INTO dbo.tours (
          title, slug, category_id, destination_id, duration_days, duration_nights,
          departure_location, transportation, adult_price, child_price, infant_price,
          overview_description, inclusions, exclusions, cancellation_policy,
          thumbnail_url, tour_type, is_featured
        )
        OUTPUT INSERTED.tour_id
        VALUES (
          @title, @slug, @categoryId, @destinationId, @durationDays, @durationNights,
          @departureLocation, @transportation, @adultPrice, @childPrice, @infantPrice,
          @overviewDescription, @inclusions, @exclusions, @cancellationPolicy,
          @thumbnailUrl, @tourType, @isFeatured
        );
      `);
    return result.recordset[0].tour_id;
  }, 'CREATE_TOUR');
});

app.put('/api/admin/tours/:id', requireAdmin, async (req, res) => {
  const tourId = String(req.params.id).replace(/^(dbtour-|tour-)/, '');
  if (!/^\d+$/.test(tourId)) {
    return res.status(400).json({ success: false, message: 'Mã tour không hợp lệ' });
  }
  return executeTourWrite(req, res, async (transaction, categoryId, destinationId, firstSchedule) => {
    const result = await new sql.Request(transaction)
      .input('tourId', sql.BigInt, tourId)
      .input('title', sql.NVarChar(200), req.body.title.trim())
      .input('categoryId', sql.Int, categoryId)
      .input('destinationId', sql.Int, destinationId)
      .input('durationDays', sql.Int, Number(req.body.durationDays))
      .input('durationNights', sql.Int, Number(req.body.durationNights))
      .input('departureLocation', sql.NVarChar(150), req.body.departureCity.trim())
      .input('transportation', sql.NVarChar(100), req.body.transportType)
      .input('adultPrice', sql.Decimal(18, 2), Number(firstSchedule.adultPrice))
      .input('childPrice', sql.Decimal(18, 2), Number(firstSchedule.childPrice))
      .input('infantPrice', sql.Decimal(18, 2), Number(firstSchedule.infantPrice))
      .input('overviewDescription', sql.NVarChar(sql.MAX), req.body.overviewDescription.trim())
      .input('inclusions', sql.NVarChar(sql.MAX), req.body.inclusions || '')
      .input('exclusions', sql.NVarChar(sql.MAX), req.body.exclusions || '')
      .input('cancellationPolicy', sql.NVarChar(sql.MAX), req.body.cancellationPolicy || '')
      .input('thumbnailUrl', sql.NVarChar(500), req.body.thumbnailUrl.trim())
      .input('tourType', sql.VarChar(30), req.body.tourType || 'RESORT')
      .input('isFeatured', sql.Bit, Boolean(req.body.isFeatured))
      .query(`
        UPDATE dbo.tours
        SET title = @title, category_id = @categoryId, destination_id = @destinationId,
            duration_days = @durationDays, duration_nights = @durationNights,
            departure_location = @departureLocation, transportation = @transportation,
            adult_price = @adultPrice, child_price = @childPrice, infant_price = @infantPrice,
            overview_description = @overviewDescription, inclusions = @inclusions,
            exclusions = @exclusions, cancellation_policy = @cancellationPolicy,
            thumbnail_url = @thumbnailUrl, tour_type = @tourType, is_featured = @isFeatured,
            updated_at = GETDATE()
        OUTPUT INSERTED.tour_id
        WHERE tour_id = @tourId;
      `);
    if (result.recordset.length === 0) {
      throw Object.assign(new Error('Không tìm thấy tour trong hệ thống SQL Server'), { statusCode: 404 });
    }
    return result.recordset[0].tour_id;
  }, 'UPDATE_TOUR');
});

app.delete('/api/admin/tours/:id', requireAdmin, async (req, res) => {
  const tourId = String(req.params.id).replace(/^(dbtour-|tour-)/, '');
  if (!/^\d+$/.test(tourId)) {
    return res.status(400).json({ success: false, message: 'Mã tour không hợp lệ' });
  }
  try {
    const pool = await getDbPool();
    const result = await pool.request()
      .input('tourId', sql.BigInt, tourId)
      .query(`
        UPDATE dbo.tours
        SET is_active = 0, updated_at = GETDATE()
        WHERE tour_id = @tourId AND is_active = 1;
      `);
    if (result.rowsAffected[0] === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tour đang hoạt động' });
    }
    cache.del('tours');
    void writeAuditLog({
      actorUserId: req.user?.userId,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      actionType: 'DELETE_TOUR',
      targetRef: `dbtour-${tourId}`,
      statusCode: 200,
      detailMessage: `Ngừng kinh doanh tour #${tourId}`
    });
    res.json({ success: true, message: 'Đã ngừng kinh doanh tour' });
  } catch (err) {
    console.error('[DELETE /api/admin/tours/:id] Lỗi:', err.message);
    res.status(500).json({ success: false, message: 'Không thể ngừng kinh doanh tour trong SQL Server' });
  }
});

// 3. Lấy chi tiết 1 Tour (Ưu tiên SQL Server)
app.get('/api/tours/:id', async (req, res) => {
  let tour = null;
  try {
    const databaseTours = await getSqlTours(true);
    const target = String(req.params.id);
    const targetNum = target.replace(/^(dbtour-|tour-)/, '');
    tour = databaseTours.find(
      (t) =>
        t.id === target ||
        t.slug === target ||
        t.id === `dbtour-${targetNum}` ||
        String(t.tourId) === targetNum
    );
  } catch (err) {
    console.error('[GET /api/tours/:id] Không tải được tour từ SQL Server:', err.message);
  }

  if (!tour) {
    tour = toursData.find(
      (t) => t.id === req.params.id || t.slug === req.params.id
    );
  }
  if (!tour) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy tour du lịch' });
  }

  const tourReviews = reviewsData.filter((r) => r.tourId === tour.id);
  res.json({
    success: true,
    data: {
      ...tour,
      reviews: tourReviews
    }
  });
});

// 4. Quản lý & Kiểm tra mã giảm giá (SQL Server dbo.coupons + fallback)
function buildCouponDescription(row) {
  const type = String(row.discount_type || row.discountType || 'PERCENTAGE').toUpperCase();
  const val = Number(row.discount_value ?? row.discountValue ?? 0);
  const minOrd = Number(row.min_order_amount ?? row.minOrder ?? 0);
  const maxDisc = Number(row.max_discount_amount ?? row.maxDiscount ?? 0);
  if (row.description) return row.description;
  const base = type === 'PERCENTAGE' ? `Giảm ${val}%` : `Giảm ${val.toLocaleString('vi-VN')} đ`;
  const cap = type === 'PERCENTAGE' && maxDisc > 0 ? ` (Tối đa ${maxDisc.toLocaleString('vi-VN')} đ)` : '';
  const minText = minOrd > 0 ? ` cho đơn từ ${minOrd.toLocaleString('vi-VN')} đ` : '';
  return `${base}${cap}${minText}`;
}

function formatCouponRow(row) {
  const memMatch = couponsData.find((c) => c.code.toUpperCase() === String(row.code || '').toUpperCase());
  return {
    couponId: row.coupon_id,
    code: String(row.code || '').toUpperCase(),
    description: memMatch?.description || buildCouponDescription(row),
    discountType: row.discount_type,
    discountValue: Number(row.discount_value || 0),
    minOrder: Number(row.min_order_amount || 0),
    maxDiscount: row.max_discount_amount !== null && row.max_discount_amount !== undefined ? Number(row.max_discount_amount) : null,
    usageLimit: Number(row.usage_limit || 100),
    usedCount: Number(row.used_count || 0),
    startDate: row.start_date ? new Date(row.start_date).toISOString().slice(0, 10) : null,
    endDate: row.end_date ? new Date(row.end_date).toISOString().slice(0, 10) : null,
    isActive: Boolean(row.is_active)
  };
}

async function ensureSqlCoupons(pool) {
  const existing = await pool.request().query('SELECT COUNT(*) AS cnt FROM dbo.coupons;');
  if (Number(existing.recordset[0]?.cnt || 0) === 0) {
    for (const c of mockCoupons) {
      await pool.request()
        .input('code', sql.VarChar(50), c.code.toUpperCase())
        .input('discountType', sql.VarChar(20), c.discountType)
        .input('discountValue', sql.Decimal(18, 2), Number(c.discountValue))
        .input('minOrder', sql.Decimal(18, 2), Number(c.minOrder || 0))
        .input('maxDiscount', sql.Decimal(18, 2), c.maxDiscount != null ? Number(c.maxDiscount) : null)
        .input('usageLimit', sql.Int, Number(c.usageLimit || 200))
        .input('usedCount', sql.Int, Number(c.usedCount || 0))
        .input('startDate', sql.DateTime2, new Date(c.startDate || '2026-01-01'))
        .input('endDate', sql.DateTime2, new Date(c.endDate || '2027-12-31'))
        .input('isActive', sql.Bit, c.isActive !== false ? 1 : 0)
        .query(`
          IF NOT EXISTS (SELECT 1 FROM dbo.coupons WHERE UPPER(code) = @code)
          INSERT INTO dbo.coupons (code, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, used_count, start_date, end_date, is_active)
          VALUES (@code, @discountType, @discountValue, @minOrder, @maxDiscount, @usageLimit, @usedCount, @startDate, @endDate, @isActive);
        `).catch(() => {});
    }
  }
}

async function resolveCoupon(code) {
  const normalizedCode = String(code || '').toUpperCase().trim();
  if (!normalizedCode) return null;
  try {
    const pool = await getDbPool();
    if (pool) {
      await ensureSqlCoupons(pool);
      const res = await pool.request()
        .input('code', sql.VarChar(50), normalizedCode)
        .query('SELECT TOP 1 * FROM dbo.coupons WHERE UPPER(code) = @code;');
      if (res.recordset.length > 0) {
        return { coupon: formatCouponRow(res.recordset[0]), fromSql: true };
      }
    }
  } catch (err) {
    console.warn('[resolveCoupon SQL fallback]:', err.message);
  }
  const mem = couponsData.find((c) => c.code.toUpperCase() === normalizedCode);
  return mem ? { coupon: mem, fromSql: false } : null;
}

app.get('/api/coupons', cacheMiddleware(60, 'coupons'), async (req, res) => {
  try {
    const pool = await getDbPool();
    if (pool) {
      await ensureSqlCoupons(pool);
      const result = await pool.request().query('SELECT * FROM dbo.coupons WHERE is_active = 1 ORDER BY coupon_id DESC;');
      return res.json({ success: true, data: result.recordset.map(formatCouponRow) });
    }
  } catch (err) {
    console.warn('[GET /api/coupons]:', err.message);
  }
  res.json({ success: true, data: couponsData.filter((c) => c.isActive) });
});

app.get('/api/admin/coupons', requireStaffOrAdmin, async (req, res) => {
  try {
    const pool = await getDbPool();
    if (pool) {
      await ensureSqlCoupons(pool);
      const result = await pool.request().query('SELECT * FROM dbo.coupons ORDER BY coupon_id DESC;');
      return res.json({ success: true, data: result.recordset.map(formatCouponRow) });
    }
  } catch (err) {
    console.error('[GET /api/admin/coupons]:', err.message);
  }
  res.json({ success: true, data: couponsData });
});

app.post('/api/admin/coupons', requireAdmin, async (req, res) => {
  const {
    code,
    discountType = 'PERCENTAGE',
    discountValue,
    minOrder = 0,
    maxDiscount = null,
    usageLimit = 200,
    startDate = new Date().toISOString().slice(0, 10),
    endDate = '2027-12-31',
    isActive = true
  } = req.body || {};

  const cleanCode = String(code || '').toUpperCase().trim();
  const numericValue = Number(discountValue);
  if (!cleanCode || !/^[A-Z0-9_-]{3,40}$/.test(cleanCode) || !Number.isFinite(numericValue) || numericValue <= 0) {
    return res.status(400).json({ success: false, message: 'Mã coupon (chữ/số 3-40 ký tự) hoặc giá trị giảm không hợp lệ' });
  }
  const type = String(discountType).toUpperCase() === 'FIXED_AMOUNT' ? 'FIXED_AMOUNT' : 'PERCENTAGE';
  if (type === 'PERCENTAGE' && numericValue > 100) {
    return res.status(400).json({ success: false, message: 'Giảm theo phần trăm không được vượt quá 100%' });
  }

  try {
    const pool = await getDbPool();
    if (pool) {
      const dup = await pool.request().input('code', sql.VarChar(50), cleanCode).query('SELECT coupon_id FROM dbo.coupons WHERE UPPER(code) = @code;');
      if (dup.recordset.length > 0) {
        return res.status(409).json({ success: false, message: `Mã giảm giá "${cleanCode}" đã tồn tại` });
      }
      const inserted = await pool.request()
        .input('code', sql.VarChar(50), cleanCode)
        .input('discountType', sql.VarChar(20), type)
        .input('discountValue', sql.Decimal(18, 2), numericValue)
        .input('minOrder', sql.Decimal(18, 2), Math.max(0, Number(minOrder) || 0))
        .input('maxDiscount', sql.Decimal(18, 2), maxDiscount ? Number(maxDiscount) : null)
        .input('usageLimit', sql.Int, Math.max(1, Number(usageLimit) || 200))
        .input('startDate', sql.DateTime2, new Date(startDate))
        .input('endDate', sql.DateTime2, new Date(`${endDate}T23:59:59`))
        .input('isActive', sql.Bit, isActive ? 1 : 0)
        .query(`
          INSERT INTO dbo.coupons (code, discount_type, discount_value, min_order_amount, max_discount_amount, usage_limit, used_count, start_date, end_date, is_active)
          OUTPUT INSERTED.*
          VALUES (@code, @discountType, @discountValue, @minOrder, @maxDiscount, @usageLimit, 0, @startDate, @endDate, @isActive);
        `);
      const formatted = formatCouponRow(inserted.recordset[0]);
      cache.del('coupons');
      void writeAuditLog({
        actorUserId: req.user?.userId,
        actorEmail: req.user?.email,
        actorRole: req.user?.role,
        actionType: 'CREATE_COUPON',
        targetRef: cleanCode,
        statusCode: 201,
        detailMessage: `Tạo mã khuyến mãi ${cleanCode} (${formatted.description}).`
      });
      return res.status(201).json({ success: true, message: `Đã tạo mã ${cleanCode} thành công!`, data: formatted });
    }
  } catch (err) {
    console.error('[POST /api/admin/coupons]:', err.message);
    return res.status(500).json({ success: false, message: 'Không thể lưu coupon vào SQL Server: ' + err.message });
  }
  const fallbackCoupon = {
    code: cleanCode,
    description: buildCouponDescription({ discountType: type, discountValue: numericValue, minOrder, maxDiscount }),
    discountType: type,
    discountValue: numericValue,
    minOrder: Number(minOrder) || 0,
    maxDiscount: maxDiscount ? Number(maxDiscount) : null,
    usageLimit: Number(usageLimit) || 200,
    usedCount: 0,
    startDate,
    endDate,
    isActive: Boolean(isActive)
  };
  couponsData.unshift(fallbackCoupon);
  cache.del('coupons');
  return res.status(201).json({ success: true, message: `Đã tạo mã ${cleanCode}!`, data: fallbackCoupon });
});

app.patch('/api/admin/coupons/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { isActive, usageLimit, discountValue } = req.body || {};
  try {
    const pool = await getDbPool();
    if (pool) {
      const isNumericId = /^\d+$/.test(String(id));
      const reqSql = pool.request();
      if (isNumericId) reqSql.input('id', sql.Int, Number(id));
      else reqSql.input('code', sql.VarChar(50), String(id).toUpperCase().trim());

      const sets = [];
      if (typeof isActive === 'boolean') {
        reqSql.input('isActive', sql.Bit, isActive ? 1 : 0);
        sets.push('is_active = @isActive');
      }
      if (usageLimit !== undefined && Number(usageLimit) >= 1) {
        reqSql.input('usageLimit', sql.Int, Number(usageLimit));
        sets.push('usage_limit = @usageLimit');
      }
      if (discountValue !== undefined && Number(discountValue) > 0) {
        reqSql.input('discountValue', sql.Decimal(18, 2), Number(discountValue));
        sets.push('discount_value = @discountValue');
      }
      if (sets.length === 0) {
        return res.status(400).json({ success: false, message: 'Không có trường nào để cập nhật' });
      }
      const result = await reqSql.query(`
        UPDATE dbo.coupons SET ${sets.join(', ')}
        OUTPUT INSERTED.*
        WHERE ${isNumericId ? 'coupon_id = @id' : 'UPPER(code) = @code'};
      `);
      if (result.recordset.length === 0) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy mã khuyến mãi' });
      }
      cache.del('coupons');
      return res.json({ success: true, message: 'Đã cập nhật mã khuyến mãi', data: formatCouponRow(result.recordset[0]) });
    }
  } catch (err) {
    console.error('[PATCH /api/admin/coupons/:id]:', err.message);
    return res.status(500).json({ success: false, message: 'Lỗi cập nhật coupon' });
  }
  const found = couponsData.find((c) => c.code.toUpperCase() === String(id).toUpperCase());
  if (!found) return res.status(404).json({ success: false, message: 'Không tìm thấy mã khuyến mãi' });
  if (typeof isActive === 'boolean') found.isActive = isActive;
  cache.del('coupons');
  return res.json({ success: true, message: 'Đã cập nhật mã khuyến mãi', data: found });
});

app.patch('/api/admin/schedules/:id', requireAdmin, async (req, res) => {
  const rawId = String(req.params.id || '').replace(/^(dbsch-|sch-)/, '');
  const { maxCapacity, status } = req.body || {};
  if (!/^\d+$/.test(rawId)) {
    return res.status(400).json({ success: false, message: 'Mã lịch khởi hành không hợp lệ' });
  }

  try {
    const pool = await getDbPool();
    if (!pool) {
      return res.status(503).json({ success: false, message: 'SQL Server chưa sẵn sàng' });
    }
    const existingRes = await pool.request()
      .input('scheduleId', sql.BigInt, rawId)
      .query('SELECT * FROM dbo.tour_schedules WHERE schedule_id = @scheduleId;');
    if (existingRes.recordset.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy lịch khởi hành' });
    }
    const current = existingRes.recordset[0];
    const nextCap = maxCapacity !== undefined ? Number(maxCapacity) : Number(current.max_capacity);
    const usedSlots = Number(current.booked_slots || 0) + Number(current.hold_slots || 0);
    if (!Number.isInteger(nextCap) || nextCap < usedSlots || nextCap < 1) {
      return res.status(409).json({
        success: false,
        message: `Sức chứa tối đa (${nextCap}) không thể nhỏ hơn số chỗ đã giữ/đặt (${usedSlots})!`
      });
    }

    const allowedStatuses = ['AVAILABLE', 'SOLD_OUT', 'CANCELLED'];
    let nextStatus = status ? String(status).toUpperCase() : current.status;
    if (!allowedStatuses.includes(nextStatus)) {
      return res.status(400).json({ success: false, message: 'Trạng thái lịch khởi hành không hợp lệ' });
    }
    if (!status && nextStatus !== 'CANCELLED') {
      nextStatus = usedSlots >= nextCap ? 'SOLD_OUT' : 'AVAILABLE';
    }

    const upd = await pool.request()
      .input('scheduleId', sql.BigInt, rawId)
      .input('maxCapacity', sql.Int, nextCap)
      .input('status', sql.VarChar(20), nextStatus)
      .query(`
        UPDATE dbo.tour_schedules
        SET max_capacity = @maxCapacity, status = @status
        OUTPUT INSERTED.*
        WHERE schedule_id = @scheduleId;
      `);
    cache.del('tours');
    void writeAuditLog({
      actorUserId: req.user?.userId,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      actionType: 'UPDATE_SCHEDULE_INVENTORY',
      targetRef: `dbsch-${rawId}`,
      statusCode: 200,
      detailMessage: `Cập nhật lịch #${rawId}: sức chứa=${nextCap}, trạng thái=${nextStatus}.`
    });
    const r = upd.recordset[0];
    return res.json({
      success: true,
      message: 'Đã cập nhật lịch khởi hành thành công!',
      data: {
        id: `dbsch-${r.schedule_id}`,
        maxCapacity: Number(r.max_capacity),
        bookedSlots: Number(r.booked_slots),
        status: r.status
      }
    });
  } catch (err) {
    console.error('[PATCH /api/admin/schedules/:id]:', err.message);
    return res.status(500).json({ success: false, message: 'Lỗi cập nhật lịch khởi hành: ' + err.message });
  }
});

// 4.1. Kiểm tra mã giảm giá (Coupon validation - đọc DB thật)
app.post('/api/coupons/validate', async (req, res) => {
  const { code, orderAmount } = req.body;
  if (!code) {
    return res.status(400).json({ success: false, message: 'Vui lòng nhập mã coupon' });
  }

  const found = await resolveCoupon(code);
  const coupon = found?.coupon;

  if (!coupon || !coupon.isActive) {
    return res.status(404).json({ success: false, message: 'Mã giảm giá không tồn tại hoặc đã ngừng áp dụng' });
  }
  if (coupon.endDate && new Date(`${coupon.endDate}T23:59:59`) < new Date()) {
    return res.status(400).json({ success: false, message: 'Mã giảm giá đã hết hạn sử dụng' });
  }
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return res.status(400).json({ success: false, message: 'Mã giảm giá đã hết lượt sử dụng' });
  }

  const amount = Number(orderAmount) || 0;
  if (amount < coupon.minOrder) {
    return res.status(400).json({
      success: false,
      message: `Đơn hàng tối thiểu phải từ ${coupon.minOrder.toLocaleString('vi-VN')} đ để áp dụng mã này`
    });
  }

  let discount = 0;
  if (coupon.discountType === 'PERCENTAGE') {
    discount = Math.round((amount * coupon.discountValue) / 100);
    if (coupon.maxDiscount && discount > coupon.maxDiscount) {
      discount = coupon.maxDiscount;
    }
  } else {
    discount = coupon.discountValue;
  }

  res.json({
    success: true,
    data: {
      code: coupon.code,
      description: coupon.description,
      discountAmount: discount,
      finalAmount: Math.max(0, amount - discount)
    }
  });
});

// 5. Đặt tour (Booking Creation với SQL Transaction ACID & Kiểm soát Overbooking)
app.post('/api/bookings', requireAuth, async (req, res) => {
  try {
    const {
      userId: bodyUserId,
      tourId,
      scheduleId,
      numAdults,
      numChildren,
      numInfants,
      contactName,
      contactEmail,
      contactPhone,
      specialNotes,
      couponCode,
      paymentMethod,
      passengers,
      baseAmount: clientBaseAmount,
      discountAmount: clientDiscountAmount,
      finalAmount: clientFinalAmount
    } = req.body;

    // Bảo vệ IDOR: Khách hàng (USER) chỉ được đặt đơn cho chính mình
    if (req.user.role === 'USER' && bodyUserId && String(bodyUserId) !== String(req.user.userId)) {
      return res.status(403).json({
        success: false,
        code: 'RBAC_IDOR_FORBIDDEN',
        message: 'Không được phép tạo đơn đặt tour thay cho tài khoản khác'
      });
    }
    const userId = ['SUPER_ADMIN', 'ADMIN', 'STAFF'].includes(req.user.role) && bodyUserId
      ? bodyUserId
      : req.user.userId;

    // Tìm tour & schedule
    let tour = toursData.find((t) => t.id === tourId);
    if (!tour && /^dbtour-\d+$/.test(String(tourId))) {
      try {
        tour = (await getSqlTours()).find((item) => item.id === tourId);
      } catch (err) {
        console.error('[POST /api/bookings] Không tải được tour từ SQL Server:', err.message);
        return res.status(500).json({ success: false, message: 'Không thể tải thông tin tour để đặt chỗ' });
      }
    }
    if (!tour) {
      return res.status(404).json({ success: false, message: 'Tour không tồn tại' });
    }

    const schedule = (tour.schedules && tour.schedules.find((s) => s.id === scheduleId)) || (tour.schedules && tour.schedules[0]) || {
      id: 'sch-default',
      departureDate: new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10),
      returnDate: new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10),
      adultPrice: tour.adultPrice || 3500000,
      childPrice: tour.childPrice || 2500000,
      infantPrice: 0,
      bookedSlots: 0,
      maxCapacity: 30
    };

    const adultCount = Math.max(1, Number(numAdults) || 1);
    const childCount = Math.max(0, Number(numChildren) || 0);
    const infantCount = Math.max(0, Number(numInfants) || 0);
    const totalSeatsNeeded = adultCount + childCount;

    // Kiểm tra overbooking sơ bộ trên cache in-memory
    let reservedMemSlots = false;
    if (schedule && schedule.maxCapacity) {
      const availableSlots = schedule.maxCapacity - (schedule.bookedSlots || 0);
      if (availableSlots < totalSeatsNeeded) {
        return res.status(400).json({
          success: false,
          message: `Rất tiếc! Tour này chỉ còn ${availableSlots} chỗ trống, không đủ cho ${totalSeatsNeeded} hành khách.`
        });
      }
      schedule.bookedSlots = (schedule.bookedSlots || 0) + totalSeatsNeeded;
      if (schedule.bookedSlots >= schedule.maxCapacity) {
        schedule.status = 'SOLD_OUT';
      }
      reservedMemSlots = true;
    }

    const computedScheduleTotal =
      adultCount * (schedule.adultPrice || 0) +
      childCount * (schedule.childPrice || 0) +
      infantCount * (schedule.infantPrice || 0);
    const baseAmount = computedScheduleTotal > 0 ? computedScheduleTotal : (Number(clientBaseAmount) || 0);

    let discountAmount = 0;
    let validatedCouponCode = null;
    if (couponCode) {
      const found = await resolveCoupon(couponCode);
      const coupon = found?.coupon;
      const isValidUsage = !coupon?.usageLimit || coupon.usedCount < coupon.usageLimit;
      const isNotExpired = !coupon?.endDate || new Date(`${coupon.endDate}T23:59:59`) >= new Date();
      if (coupon && coupon.isActive && isValidUsage && isNotExpired && baseAmount >= coupon.minOrder) {
        validatedCouponCode = coupon.code;
        if (coupon.discountType === 'PERCENTAGE') {
          discountAmount = Math.round((baseAmount * coupon.discountValue) / 100);
          if (coupon.maxDiscount && discountAmount > coupon.maxDiscount) {
            discountAmount = coupon.maxDiscount;
          }
        } else {
          discountAmount = coupon.discountValue;
        }
      }
    } else if (clientBaseAmount && clientDiscountAmount && Number(clientDiscountAmount) <= Number(clientBaseAmount)) {
      discountAmount = Number(clientDiscountAmount);
    }

    const finalAmount = (!couponCode && clientFinalAmount && computedScheduleTotal === 0)
      ? Number(clientFinalAmount)
      : Math.max(0, baseAmount - discountAmount);

    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const bookingCode = `TWM-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${randomSuffix}`;
    const qrTicketCode = null;
    const departureDate = schedule.departureDate || new Date().toISOString().slice(0, 10);
    const returnDate = schedule.returnDate || new Date().toISOString().slice(0, 10);
    const paymentStatus = 'PENDING';
    const status = 'PENDING_PAYMENT';
    const passengersJson = JSON.stringify(passengers || []);
    const vietqrPayment = buildVietQrPaymentInfo(bookingCode, finalAmount);
    const expiresAtDate = new Date(Date.now() + 15 * 60 * 1000);

    let dbBookingId = null;

    const pool = await getDbPool();
    if (pool) {
      const effectiveScheduleRef = scheduleId || schedule.id;
      const cleanScheduleId = effectiveScheduleRef && !isNaN(Number(String(effectiveScheduleRef).replace(/\D/g, '')))
        ? Number(String(effectiveScheduleRef).replace(/\D/g, ''))
        : null;

      const transaction = new sql.Transaction(pool);
      let txStarted = false;
      try {
        await transaction.begin();
        txStarted = true;

        if (cleanScheduleId && String(effectiveScheduleRef).startsWith('dbsch-')) {
          const reserveRes = await reserveScheduleSlots(transaction, cleanScheduleId, totalSeatsNeeded);
          if (!reserveRes.ok) {
            await transaction.rollback();
            txStarted = false;
            if (reservedMemSlots) {
              schedule.bookedSlots = Math.max(0, (schedule.bookedSlots || 0) - totalSeatsNeeded);
              if (schedule.bookedSlots < schedule.maxCapacity) schedule.status = 'AVAILABLE';
            }
            return res.status(400).json({ success: false, message: reserveRes.message });
          }
        }

        const result = await new sql.Request(transaction)
          .input('bookingCode', bookingCode)
          .input('userId', Number(userId))
          .input('scheduleId', cleanScheduleId)
          .input('numAdults', adultCount)
          .input('numChildren', childCount)
          .input('numInfants', infantCount)
          .input('subtotal', baseAmount)
          .input('discountAmount', discountAmount)
          .input('totalAmount', finalAmount)
          .input('bookingStatus', status)
          .input('paymentStatus', paymentStatus)
          .input('qrTicketCode', qrTicketCode)
          .input('specialRequests', specialNotes || '')
          .input('tourId', tour.id || tourId)
          .input('tourTitle', tour.title)
          .input('tourImage', tour.thumbnailUrl || tour.image || '')
          .input('departureDate', departureDate)
          .input('returnDate', returnDate)
          .input('contactName', contactName || '')
          .input('contactEmail', contactEmail || '')
          .input('contactPhone', contactPhone || '')
          .input('paymentMethod', paymentMethod || 'VIETQR')
          .input('passengersJson', passengersJson)
          .input('expiresAt', sql.DateTime2, expiresAtDate)
          .query(`
            INSERT INTO dbo.bookings (
              booking_code, user_id, schedule_id, num_adults, num_children, num_infants,
              subtotal, discount_amount, total_amount, booking_status, payment_status,
              qr_ticket_code, special_requests, tour_id, tour_title, tour_image,
              departure_date, return_date, contact_name, contact_email, contact_phone,
              payment_method, passengers_json, expires_at, created_at, updated_at
            )
            OUTPUT INSERTED.booking_id
            VALUES (
              @bookingCode, @userId, @scheduleId, @numAdults, @numChildren, @numInfants,
              @subtotal, @discountAmount, @totalAmount, @bookingStatus, @paymentStatus,
              @qrTicketCode, @specialRequests, @tourId, @tourTitle, @tourImage,
              @departureDate, @returnDate, @contactName, @contactEmail, @contactPhone,
              @paymentMethod, @passengersJson, @expiresAt, GETDATE(), GETDATE()
            )
          `);

        if (result.recordset && result.recordset.length > 0) {
          dbBookingId = result.recordset[0].booking_id;
        }

        if (validatedCouponCode) {
          await new sql.Request(transaction)
            .input('couponCode', sql.VarChar(50), validatedCouponCode)
            .query(`
              UPDATE dbo.coupons
              SET used_count = used_count + 1
              WHERE UPPER(code) = @couponCode AND used_count < usage_limit;
            `).catch(() => {});
          cache.del('coupons');
        }

        await transaction.commit();
        txStarted = false;
      } catch (sqlErr) {
        if (txStarted) {
          await transaction.rollback().catch(() => {});
        }
        if (reservedMemSlots) {
          schedule.bookedSlots = Math.max(0, (schedule.bookedSlots || 0) - totalSeatsNeeded);
          if (schedule.bookedSlots < schedule.maxCapacity) schedule.status = 'AVAILABLE';
        }
        console.error('[SQL Transaction POST /api/bookings] Rollback:', sqlErr.message);
        return res.status(500).json({
          success: false,
          message: 'Không thể hoàn tất giao dịch đặt tour trên SQL Server. Suất đặt đã được hoàn trả an toàn.'
        });
      }
    }

    const newBooking = {
      id: dbBookingId ? `bk-${dbBookingId}` : `bk-${Date.now()}`,
      bookingId: dbBookingId,
      bookingCode,
      userId: Number(userId),
      tourId: tour.id,
      tourTitle: tour.title,
      tourImage: tour.thumbnailUrl || tour.image || '',
      scheduleId: schedule.id,
      departureDate,
      returnDate,
      numAdults: adultCount,
      numChildren: childCount,
      numInfants: infantCount,
      totalPassengers: adultCount + childCount + infantCount,
      baseAmount,
      discountAmount,
      finalAmount,
      paymentMethod: paymentMethod || 'VIETQR',
      paymentStatus,
      status,
      contactName,
      contactEmail,
      contactPhone,
      specialNotes: specialNotes || '',
      passengers: passengers || [],
      qrCodeToken: null,
      expiresAt: expiresAtDate.toISOString(),
      vietqrPayment,
      createdAt: new Date().toISOString()
    };

    bookingsData.unshift(newBooking);

    return res.status(201).json({
      success: true,
      message: 'Đã khởi tạo đơn đặt tour (Trạng thái: Chờ thanh toán VietQR). Vé điện tử QR sẽ được cấp ngay sau khi hệ thống xác nhận giao dịch!',
      data: newBooking
    });
  } catch (err) {
    console.error('[POST /api/bookings] Lỗi:', err);
    return res.status(500).json({ success: false, message: 'Lỗi xử lý đặt tour: ' + err.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 5.1. CỔNG THANH TOÁN VIETQR & WEBHOOK ĐỐI SOÁT GIAO DỊCH THỰC TẾ (2.1)
// ─────────────────────────────────────────────────────────────────────────────

// Tra cứu thông tin thanh toán QR & trạng thái đối soát của đơn hàng
app.get('/api/payments/qr/:bookingCode', requireAuth, async (req, res) => {
  const { bookingCode } = req.params;
  let booking = null;
  let transactions = [];

  try {
    const pool = await getDbPool();
    if (pool) {
      const bkRes = await pool.request()
        .input('code', sql.VarChar(100), bookingCode)
        .query(`
          SELECT TOP 1 * FROM dbo.bookings
          WHERE booking_code = @code OR CAST(booking_id AS VARCHAR(50)) = @code;
        `);
      if (bkRes.recordset.length > 0) {
        booking = mapDbBookingRow(bkRes.recordset[0]);
      }

      if (booking) {
        const txRes = await pool.request()
          .input('code', sql.VarChar(100), booking.bookingCode)
          .query(`
            SELECT * FROM dbo.payment_transactions
            WHERE booking_code = @code
            ORDER BY created_at DESC;
          `);
        transactions = txRes.recordset;
      }
    }
  } catch (err) {
    console.error('[GET /api/payments/qr/:bookingCode] Lỗi:', err.message);
  }

  if (!booking) {
    booking = bookingsData.find((b) => b.bookingCode === bookingCode || b.id === bookingCode);
  }
  if (!booking) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy đơn đặt tour để thanh toán' });
  }

  // Bảo vệ IDOR: Khách hàng (USER) không được xem thông tin thanh toán/vé của tài khoản khác
  if (
    req.user &&
    req.user.role === 'USER' &&
    String(booking.userId) !== String(req.user.userId)
  ) {
    void writeAuditLog({
      actorUserId: req.user?.userId,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      actionType: 'IDOR_BLOCKED',
      targetRef: `GET /api/payments/qr/${bookingCode}`,
      statusCode: 403,
      detailMessage: `Chặn USER #${req.user.userId} xem thông tin VietQR của đơn ${booking.bookingCode} (chủ đơn #${booking.userId}).`
    });
    return res.status(403).json({
      success: false,
      code: 'RBAC_IDOR_FORBIDDEN',
      message: 'Truy cập trái quyền: Bạn không được phép xem thông tin thanh toán của tài khoản khác!'
    });
  }

  const isPaid =
    booking.paymentStatus === 'PAID' &&
    ['PAID', 'CONFIRMED', 'COMPLETED', 'IN_TOUR'].includes(booking.status);

  return res.json({
    success: true,
    data: {
      bookingCode: booking.bookingCode,
      bookingStatus: booking.status,
      paymentStatus: booking.paymentStatus,
      isPaid,
      // Chỉ cấp mã vé QR khi đã xác nhận thanh toán hợp lệ
      qrCodeToken: isPaid ? booking.qrCodeToken : null,
      vietqrPayment: buildVietQrPaymentInfo(booking.bookingCode, booking.finalAmount),
      transactions,
      booking
    }
  });
});

// Webhook / Callback nhận thông báo giao dịch từ Cổng thanh toán / Ngân hàng (VietQR / SePay / Casso / PayOS)
app.post('/api/payments/webhook/vietqr', async (req, res) => {
  const txId = String(req.body?.gatewayTransactionId || `BANKTX-${Date.now()}`).trim();

  // 1. KIỂM TRA GIAO DỊCH TRÙNG LẶP ĐỒNG THỜI (ATOMIC IDEMPOTENCY CHECK)
  if (processedGatewayTransactions.has(txId) || inFlightGatewayTransactions.has(txId)) {
    return res.status(200).json({
      success: true,
      isDuplicate: true,
      code: 'DUPLICATE_TRANSACTION',
      message: `Giao dịch ngân hàng #${txId} đã được đối soát hoặc đang xử lý (Chống cộng tiền/cấp vé trùng lặp).`,
      previousResult: processedGatewayTransactions.get(txId) || null
    });
  }
  inFlightGatewayTransactions.add(txId);

  try {
    const {
      bookingCode: rawBookingCode,
      transferContent = '',
      transferAmount,
      bankCode = VIETQR_BANK_CONFIG.bankCode,
      accountNumber = VIETQR_BANK_CONFIG.accountNo,
      eventType = 'TRANSFER_SUCCESS' // 'TRANSFER_SUCCESS' | 'EXPIRED' | 'FAILED'
    } = req.body;

    const pool = await getDbPool();
    if (pool) {
      const dupCheck = await pool.request()
        .input('txId', sql.VarChar(120), txId)
        .query('SELECT TOP 1 * FROM dbo.payment_transactions WHERE gateway_tx_id = @txId;');
      if (dupCheck.recordset.length > 0) {
        return res.status(200).json({
          success: true,
          isDuplicate: true,
          code: 'DUPLICATE_TRANSACTION',
          message: `Giao dịch ngân hàng #${txId} đã tồn tại trong bảng dbo.payment_transactions (Idempotent - Bỏ qua xử lý trùng).`
        });
      }
    }

    // 2. TÁCH MÃ ĐƠN ĐẶT TOUR TỪ NỘI DUNG CHUYỂN KHOẢN HOẶC PAYLOAD
    let extractedCode = rawBookingCode ? String(rawBookingCode).trim() : null;
    if (!extractedCode && transferContent) {
      const match = String(transferContent).match(/TWM-\d{8}-\d{3,6}/i);
      if (match) extractedCode = match[0].toUpperCase();
    }

    if (!extractedCode) {
      return res.status(400).json({
        success: false,
        code: 'MISSING_BOOKING_CODE',
        message: 'Không tìm thấy mã đơn đặt tour (TWM-...) trong nội dung chuyển khoản VietQR!'
      });
    }

    // 3. TÌM ĐƠN ĐẶT TOUR TRONG SQL SERVER
    let booking = null;
    if (pool) {
      const bkRes = await pool.request()
        .input('code', sql.VarChar(100), extractedCode)
        .query('SELECT TOP 1 * FROM dbo.bookings WHERE booking_code = @code;');
      if (bkRes.recordset.length > 0) {
        booking = mapDbBookingRow(bkRes.recordset[0]);
      }
    }
    if (!booking) {
      booking = bookingsData.find((b) => b.bookingCode === extractedCode || b.id === extractedCode);
    }
    if (!booking) {
      return res.status(404).json({
        success: false,
        code: 'BOOKING_NOT_FOUND',
        message: `Không tìm thấy đơn đặt tour có mã ${extractedCode} trong hệ thống SQL Server`
      });
    }

    const expectedAmt = Number(booking.finalAmount) || 0;
    const paidAmt = Number(transferAmount ?? expectedAmt);

    // 4. TRƯỜNG HỢP GIAO DỊCH QUÁ HẠN (EXPIRED) HOẶC THẤT BẠI (FAILED)
    if (eventType === 'EXPIRED' || eventType === 'FAILED') {
      const nextBookingStatus = eventType === 'EXPIRED' ? 'EXPIRED' : 'PAYMENT_FAILED';
      const nextPaymentStatus = eventType === 'EXPIRED' ? 'EXPIRED' : 'FAILED';
      const noteMsg =
        eventType === 'EXPIRED'
          ? 'Đơn đặt tour đã quá thời hạn chờ thanh toán 15 phút. Đã thu hồi giữ chỗ, không cấp vé QR.'
          : 'Giao dịch thanh toán thất bại từ cổng ngân hàng. Không cấp vé QR.';

      if (pool) {
        await pool.request()
          .input('code', sql.VarChar(100), booking.bookingCode)
          .input('bStatus', sql.VarChar(40), nextBookingStatus)
          .input('pStatus', sql.VarChar(40), nextPaymentStatus)
          .query(`
            UPDATE dbo.bookings
            SET booking_status = @bStatus,
                payment_status = @pStatus,
                qr_ticket_code = NULL,
                updated_at = GETDATE()
            WHERE booking_code = @code;
          `);

        await pool.request()
          .input('txId', sql.VarChar(120), txId)
          .input('bookingId', sql.BigInt, booking.bookingId || null)
          .input('code', sql.VarChar(100), booking.bookingCode)
          .input('expected', sql.Decimal(18, 2), expectedAmt)
          .input('paid', sql.Decimal(18, 2), 0)
          .input('content', sql.NVarChar(255), transferContent || `TWMPAY ${booking.bookingCode}`)
          .input('bank', sql.VarChar(50), bankCode)
          .input('acc', sql.VarChar(50), accountNumber)
          .input('status', sql.VarChar(40), nextPaymentStatus)
          .input('note', sql.NVarChar(500), noteMsg)
          .input('raw', sql.NVarChar(sql.MAX), JSON.stringify(req.body))
          .query(`
            INSERT INTO dbo.payment_transactions (
              gateway_tx_id, booking_id, booking_code, expected_amount, paid_amount,
              transfer_content, bank_code, account_number, tx_status, note, raw_payload
            )
            VALUES (
              @txId, @bookingId, @code, @expected, @paid,
              @content, @bank, @acc, @status, @note, @raw
            );
          `);
      }

      const memBk = bookingsData.find((b) => b.bookingCode === booking.bookingCode);
      if (memBk) {
        memBk.status = nextBookingStatus;
        memBk.paymentStatus = nextPaymentStatus;
        memBk.qrCodeToken = null;
      }

      // Thu hồi chỗ trống khi giao dịch quá hạn / thất bại
      await releaseScheduleSlots(
        pool,
        booking.tourId,
        booking.scheduleId,
        (booking.numAdults || 0) + (booking.numChildren || 0)
      );

      processedGatewayTransactions.set(txId, { code: nextPaymentStatus, bookingCode: booking.bookingCode });

      void writeAuditLog({
        actorEmail: 'VietQR-Webhook',
        actorRole: 'GATEWAY',
        actionType: 'VERIFY_QR_WEBHOOK',
        targetRef: booking.bookingCode,
        statusCode: 400,
        detailMessage: `${nextPaymentStatus}: ${noteMsg}`
      });

      return res.status(400).json({
        success: false,
        code: nextPaymentStatus,
        message: noteMsg,
        data: {
          ...booking,
          status: nextBookingStatus,
          paymentStatus: nextPaymentStatus,
          qrCodeToken: null
        }
      });
    }

    // 5. KIỂM TRA SAI LỆCH SỐ TIỀN CHUYỂN KHOẢN (AMOUNT MISMATCH)
    if (Math.abs(paidAmt - expectedAmt) >= 1) {
      const diff = paidAmt - expectedAmt;
      const mismatchNote =
        diff < 0
          ? `Thanh toán thiếu ${Math.abs(diff).toLocaleString('vi-VN')} đ (Cần: ${expectedAmt.toLocaleString('vi-VN')} đ, Thực nhận: ${paidAmt.toLocaleString('vi-VN')} đ). Từ chối cấp vé QR.`
          : `Thanh toán dư ${diff.toLocaleString('vi-VN')} đ so với giá trị đơn (${expectedAmt.toLocaleString('vi-VN')} đ). Cần đối soát bổ sung trước khi cấp vé QR.`;

      if (pool) {
        await pool.request()
          .input('code', sql.VarChar(100), booking.bookingCode)
          .query(`
            UPDATE dbo.bookings
            SET booking_status = 'PENDING_PAYMENT',
                payment_status = 'AMOUNT_MISMATCH',
                qr_ticket_code = NULL,
                updated_at = GETDATE()
            WHERE booking_code = @code;
          `);

        await pool.request()
          .input('txId', sql.VarChar(120), txId)
          .input('bookingId', sql.BigInt, booking.bookingId || null)
          .input('code', sql.VarChar(100), booking.bookingCode)
          .input('expected', sql.Decimal(18, 2), expectedAmt)
          .input('paid', sql.Decimal(18, 2), paidAmt)
          .input('content', sql.NVarChar(255), transferContent || `TWMPAY ${booking.bookingCode}`)
          .input('bank', sql.VarChar(50), bankCode)
          .input('acc', sql.VarChar(50), accountNumber)
          .input('status', sql.VarChar(40), 'AMOUNT_MISMATCH')
          .input('note', sql.NVarChar(500), mismatchNote)
          .input('raw', sql.NVarChar(sql.MAX), JSON.stringify(req.body))
          .query(`
            INSERT INTO dbo.payment_transactions (
              gateway_tx_id, booking_id, booking_code, expected_amount, paid_amount,
              transfer_content, bank_code, account_number, tx_status, note, raw_payload
            )
            VALUES (
              @txId, @bookingId, @code, @expected, @paid,
              @content, @bank, @acc, @status, @note, @raw
            );
          `);
      }

      const memBk = bookingsData.find((b) => b.bookingCode === booking.bookingCode);
      if (memBk) {
        memBk.status = 'PENDING_PAYMENT';
        memBk.paymentStatus = 'AMOUNT_MISMATCH';
        memBk.qrCodeToken = null;
      }

      processedGatewayTransactions.set(txId, { code: 'AMOUNT_MISMATCH', bookingCode: booking.bookingCode });

      void writeAuditLog({
        actorEmail: 'VietQR-Webhook',
        actorRole: 'GATEWAY',
        actionType: 'VERIFY_QR_WEBHOOK',
        targetRef: booking.bookingCode,
        statusCode: 422,
        detailMessage: mismatchNote
      });

      return res.status(422).json({
        success: false,
        code: 'AMOUNT_MISMATCH',
        expectedAmount: expectedAmt,
        paidAmount: paidAmt,
        difference: diff,
        message: mismatchNote,
        data: {
          ...booking,
          status: 'PENDING_PAYMENT',
          paymentStatus: 'AMOUNT_MISMATCH',
          qrCodeToken: null
        }
      });
    }

    // 6. THANH TOÁN ĐÚNG SỐ TIỀN & NỘI DUNG HỢP LỆ -> XÁC NHẬN ĐƠN & CẤP VÉ ĐIỆN TỬ QR
    const verifiedQrTicket = `QR-${booking.bookingCode}-VERIFIED-${txId.slice(-6).toUpperCase()}`;
    const successNote = `Đối soát Webhook VietQR thành công (#${txId}). Đã nhận đủ ${paidAmt.toLocaleString('vi-VN')} đ và cấp vé QR.`;

    let updatedBooking = {
      ...booking,
      status: 'CONFIRMED',
      paymentStatus: 'PAID',
      qrCodeToken: verifiedQrTicket
    };

    if (pool) {
      const upRes = await pool.request()
        .input('code', sql.VarChar(100), booking.bookingCode)
        .input('qr', sql.VarChar(150), verifiedQrTicket)
        .query(`
          UPDATE dbo.bookings
          SET booking_status = 'CONFIRMED',
              payment_status = 'PAID',
              qr_ticket_code = @qr,
              updated_at = GETDATE()
          OUTPUT INSERTED.*
          WHERE booking_code = @code;
        `);
      if (upRes.recordset.length > 0) {
        updatedBooking = mapDbBookingRow(upRes.recordset[0]);
      }

      await pool.request()
        .input('txId', sql.VarChar(120), txId)
        .input('bookingId', sql.BigInt, booking.bookingId || null)
        .input('code', sql.VarChar(100), booking.bookingCode)
        .input('expected', sql.Decimal(18, 2), expectedAmt)
        .input('paid', sql.Decimal(18, 2), paidAmt)
        .input('content', sql.NVarChar(255), transferContent || `TWMPAY ${booking.bookingCode}`)
        .input('bank', sql.VarChar(50), bankCode)
        .input('acc', sql.VarChar(50), accountNumber)
        .input('status', sql.VarChar(40), 'SUCCESS')
        .input('note', sql.NVarChar(500), successNote)
        .input('raw', sql.NVarChar(sql.MAX), JSON.stringify(req.body))
        .query(`
          INSERT INTO dbo.payment_transactions (
            gateway_tx_id, booking_id, booking_code, expected_amount, paid_amount,
            transfer_content, bank_code, account_number, tx_status, note, raw_payload
          )
          VALUES (
            @txId, @bookingId, @code, @expected, @paid,
            @content, @bank, @acc, @status, @note, @raw
          );
        `);

      // Ghi thông báo phát hành vé điện tử QR vào Notification Hub
      await pool.request()
        .input('userId', sql.VarChar(100), String(booking.userId || '3'))
        .input('type', sql.VarChar(50), 'TICKET_ISSUED')
        .input('channel', sql.VarChar(20), 'ZALO')
        .input('title', sql.NVarChar(200), `🎫 Đã xác nhận thanh toán & Cấp vé QR #${booking.bookingCode}`)
        .input(
          'message',
          sql.NVarChar(sql.MAX),
          `Hệ thống đã đối soát giao dịch VietQR #${txId} (${paidAmt.toLocaleString('vi-VN')} đ) cho tour "${booking.tourTitle}". Mã vé QR chính thức: ${verifiedQrTicket}.`
        )
        .input('dataPayload', sql.NVarChar(sql.MAX), JSON.stringify({ bookingCode: booking.bookingCode, qrTicketCode: verifiedQrTicket }))
        .query(`
          INSERT INTO dbo.notifications (user_id, type, channel, title, message, data_payload, is_read, created_at)
          VALUES (@userId, @type, @channel, @title, @message, @dataPayload, 0, GETDATE());
        `).catch(() => {});
    }

    const memIdx = bookingsData.findIndex((b) => b.bookingCode === booking.bookingCode);
    if (memIdx !== -1) {
      bookingsData[memIdx] = updatedBooking;
    } else {
      bookingsData.unshift(updatedBooking);
    }

    processedGatewayTransactions.set(txId, {
      code: 'PAYMENT_VERIFIED',
      bookingCode: booking.bookingCode,
      qrCodeToken: verifiedQrTicket
    });

    void writeAuditLog({
      actorEmail: 'VietQR-Webhook',
      actorRole: 'GATEWAY',
      actionType: 'VERIFY_QR_WEBHOOK',
      targetRef: booking.bookingCode,
      statusCode: 200,
      detailMessage: successNote
    });

    return res.status(200).json({
      success: true,
      code: 'PAYMENT_VERIFIED',
      gatewayTransactionId: txId,
      message: successNote,
      data: updatedBooking
    });
  } catch (err) {
    console.error('[POST /api/payments/webhook/vietqr] Lỗi:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Lỗi xử lý Webhook thanh toán: ' + err.message
    });
  } finally {
    inFlightGatewayTransactions.delete(txId);
  }
});

// 6. Lấy danh sách chuyến đi của khách hàng (Được lọc theo userId từ SQL Server & Bảo vệ IDOR 2.2)
app.get('/api/bookings/my-trips', requireAuth, async (req, res) => {
  const requestedUserId = req.query.userId || req.headers['x-user-id'] || req.user?.userId;

  // Nếu không có tài khoản đăng nhập, trả về danh sách rỗng []
  if (!requestedUserId) {
    return res.json({
      success: true,
      data: []
    });
  }

  // 2.2 Bảo vệ chống truy cập dữ liệu của tài khoản khác (IDOR Protection)
  if (
    req.user &&
    req.user.role === 'USER' &&
    String(requestedUserId) !== String(req.user.userId)
  ) {
    void writeAuditLog({
      actorUserId: req.user?.userId,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      actionType: 'IDOR_BLOCKED',
      targetRef: `GET /api/bookings/my-trips?userId=${requestedUserId}`,
      statusCode: 403,
      detailMessage: `Chặn USER #${req.user.userId} truy vấn danh sách chuyến đi của user #${requestedUserId}.`
    });
    return res.status(403).json({
      success: false,
      code: 'RBAC_IDOR_FORBIDDEN',
      message: 'Truy cập trái quyền: Khách hàng (USER) không được phép truy cập danh sách chuyến đi của tài khoản khác!'
    });
  }

  const userId = requestedUserId;

  try {
    const pool = await getDbPool();
    if (pool) {
      const result = await pool.request()
        .input('userId', Number(userId))
        .query(`
          SELECT * FROM dbo.bookings
          WHERE user_id = @userId
          ORDER BY created_at DESC
        `);

      const formattedTrips = result.recordset.map(mapDbBookingRow);

      return res.json({
        success: true,
        data: formattedTrips
      });
    }
  } catch (sqlErr) {
    console.error('[SQL Server] Lỗi truy vấn my-trips:', sqlErr.message);
  }

  // Fallback: Lọc từ in-memory theo đúng userId của tài khoản đó
  const userBookings = bookingsData.filter((b) => String(b.userId) === String(userId));
  return res.json({
    success: true,
    data: userBookings
  });
});

// 7. Xem chi tiết vé điện tử / Đơn đặt (Bảo vệ IDOR & Kiểm tra trạng thái thanh toán trước khi cấp vé QR)
app.get('/api/bookings/:id', requireAuth, async (req, res) => {
  let booking = bookingsData.find(
    (b) => b.id === req.params.id || b.bookingCode === req.params.id
  );
  if (!booking) {
    try {
      const pool = await getDbPool();
      if (pool) {
        const bkRes = await pool.request()
          .input('code', sql.VarChar(100), req.params.id)
          .query('SELECT TOP 1 * FROM dbo.bookings WHERE booking_code = @code;');
        if (bkRes.recordset.length > 0) {
          booking = mapDbBookingRow(bkRes.recordset[0]);
        }
      }
    } catch {}
  }
  if (!booking) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy vé đặt tour' });
  }

  // 2.2 Bảo vệ IDOR: Khách hàng không được xem đơn hoặc vé QR của người khác
  if (
    req.user &&
    req.user.role === 'USER' &&
    String(booking.userId) !== String(req.user.userId)
  ) {
    void writeAuditLog({
      actorUserId: req.user?.userId,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      actionType: 'IDOR_BLOCKED',
      targetRef: `GET /api/bookings/${req.params.id}`,
      statusCode: 403,
      detailMessage: `Chặn USER #${req.user.userId} xem đơn ${booking.bookingCode} của user #${booking.userId}.`
    });
    return res.status(403).json({
      success: false,
      code: 'RBAC_IDOR_FORBIDDEN',
      message: 'Truy cập trái quyền: Bạn không được phép xem đơn đặt tour hoặc vé điện tử của tài khoản khác!'
    });
  }

  const isPaid =
    booking.paymentStatus === 'PAID' &&
    ['PAID', 'CONFIRMED', 'COMPLETED', 'IN_TOUR'].includes(booking.status);

  res.json({
    success: true,
    data: {
      ...booking,
      qrCodeToken: isPaid ? booking.qrCodeToken : null
    }
  });
});

// 8. Hủy tour & Tính toán hoàn tiền (Cập nhật SQL Server & Bảo vệ IDOR 2.2)
app.post('/api/bookings/:id/cancel', requireAuth, async (req, res) => {
  let booking = bookingsData.find((b) => b.id === req.params.id || b.bookingCode === req.params.id);
  if (!booking) {
    try {
      const pool = await getDbPool();
      if (pool) {
        const bkRes = await pool.request()
          .input('code', sql.VarChar(100), req.params.id)
          .query('SELECT TOP 1 * FROM dbo.bookings WHERE booking_code = @code;');
        if (bkRes.recordset.length > 0) {
          booking = mapDbBookingRow(bkRes.recordset[0]);
        }
      }
    } catch {}
  }
  if (!booking) {
    return res.status(404).json({ success: false, message: 'Không tìm thấy đơn đặt tour' });
  }

  // 2.2 Bảo vệ IDOR: Khách hàng (USER) chỉ được hủy đơn của chính bản thân mình
  if (
    req.user &&
    req.user.role === 'USER' &&
    String(booking.userId) !== String(req.user.userId)
  ) {
    void writeAuditLog({
      actorUserId: req.user?.userId,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      actionType: 'IDOR_BLOCKED',
      targetRef: `POST /api/bookings/${req.params.id}/cancel`,
      statusCode: 403,
      detailMessage: `Chặn USER #${req.user.userId} hủy đơn ${booking.bookingCode} của user #${booking.userId}.`
    });
    return res.status(403).json({
      success: false,
      code: 'RBAC_IDOR_FORBIDDEN',
      message: 'Truy cập trái quyền: Bạn không thể hủy đơn đặt tour thuộc về tài khoản khác!'
    });
  }

  if (booking.status === 'CANCELLED' || booking.status === 'REFUNDED') {
    return res.status(400).json({ success: false, message: 'Đơn này đã bị hủy trước đó' });
  }

  // Tính số ngày trước khi khởi hành
  const depDate = new Date(booking.departureDate);
  const now = new Date();
  const diffDays = Math.ceil((depDate - now) / (1000 * 60 * 60 * 24));

  let refundPercent = 0;
  let penaltyPercent = 100;

  if (diffDays >= 15) {
    refundPercent = 100;
    penaltyPercent = 0;
  } else if (diffDays >= 7) {
    refundPercent = 70;
    penaltyPercent = 30;
  } else if (diffDays >= 3) {
    refundPercent = 50;
    penaltyPercent = 50;
  } else {
    refundPercent = 0;
    penaltyPercent = 100;
  }

  const refundAmount = (booking.finalAmount * refundPercent) / 100;

  // Cập nhật trạng thái booking
  booking.status = refundPercent > 0 ? 'REFUNDED' : 'CANCELLED';
  booking.refundAmount = refundAmount;
  booking.penaltyPercent = penaltyPercent;

  // Cập nhật vào SQL Server & Hoàn trả chỗ trống
  try {
    const pool = await getDbPool();
    if (pool) {
      await pool.request()
        .input('code', booking.bookingCode)
        .input('status', booking.status)
        .query(`
          UPDATE dbo.bookings 
          SET booking_status = @status, updated_at = GETDATE()
          WHERE booking_code = @code
        `);
      await releaseScheduleSlots(
        pool,
        booking.tourId,
        booking.scheduleId,
        (booking.numAdults || 0) + (booking.numChildren || 0)
      );
    }
  } catch (sqlErr) {
    console.error('[SQL Server] Lỗi cập nhật hủy booking:', sqlErr.message);
  }

  // Hoàn trả lại số chỗ trống (Inventory) trên in-memory
  await releaseScheduleSlots(
    null,
    booking.tourId,
    booking.scheduleId,
    (booking.numAdults || 0) + (booking.numChildren || 0)
  );

  res.json({
    success: true,
    message: 'Yêu cầu hủy đơn đã được xử lý theo chính sách',
    data: {
      bookingCode: booking.bookingCode,
      daysBeforeDeparture: diffDays,
      refundPercent,
      penaltyPercent,
      refundAmount,
      status: booking.status
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// 9. PHÂN HỆ ĐÁNH GIÁ & KIỂM DUYỆT (ADVANCED REVIEWS & MODERATION)
// ─────────────────────────────────────────────────────────────────────────────

// 9.1. Lấy danh sách đánh giá của Tour (Chỉ trả về các đánh giá đã kiểm duyệt is_visible = 1)
app.get('/api/reviews', async (req, res) => {
  const { tourId } = req.query;
  try {
    const pool = await getDbPool();
    if (pool) {
      let query = `
        SELECT r.review_id, r.tour_id, r.booking_id, r.user_id, r.author_name, r.author_avatar,
               r.rating, r.comment, r.is_visible, r.admin_reply, r.admin_reply_at, r.created_at
        FROM dbo.reviews r
        WHERE r.is_visible = 1
      `;
      if (tourId) {
        query += ` AND (r.tour_id = @tourId OR r.tour_id = @rawTourId)`;
      }
      query += ` ORDER BY r.created_at DESC;`;

      const request = pool.request();
      if (tourId) {
        const rawId = String(tourId).replace(/^(dbtour-|tour-)/, '');
        request.input('tourId', sql.VarChar(100), String(tourId));
        request.input('rawTourId', sql.VarChar(100), rawId);
      }

      const revResult = await request.query(query);
      const revIds = revResult.recordset.map((r) => Number(r.review_id)).filter((n) => Number.isInteger(n) && n > 0);
      let imageRows = [];
      if (revIds.length > 0) {
        const imagesResult = await pool.request().query(`SELECT review_id, image_url FROM dbo.review_images WHERE review_id IN (${revIds.join(',')});`);
        imageRows = imagesResult.recordset;
      }

      const sqlReviews = revResult.recordset.map((r) => {
        const photos = imageRows
          .filter((img) => img.review_id === r.review_id)
          .map((img) => img.image_url);

        return {
          id: `rev-${r.review_id}`,
          reviewId: r.review_id,
          tourId: r.tour_id,
          bookingId: r.booking_id,
          userId: r.user_id,
          authorName: r.author_name,
          authorAvatar: r.author_avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
          rating: Number(r.rating),
          comment: r.comment,
          photos,
          adminReply: r.admin_reply || null,
          adminReplyAt: r.admin_reply_at ? new Date(r.admin_reply_at).toLocaleDateString('vi-VN') : null,
          date: new Date(r.created_at).toLocaleDateString('vi-VN'),
          isVisible: Boolean(r.is_visible),
          isVerifiedCompleted: true
        };
      });

      if (sqlReviews.length > 0) {
        return res.json({ success: true, data: sqlReviews });
      }
    }
  } catch (err) {
    console.error('[GET /api/reviews] Lỗi SQL Server:', err.message);
  }

  // Fallback in-memory
  let list = reviewsData.filter((r) => r.isVisible !== false);
  if (tourId) {
    list = list.filter((r) => r.tourId === tourId);
  }
  res.json({ success: true, data: list });
});

// 9.2. Du khách gửi đánh giá (Chính sách minh bạch: Bắt buộc đăng nhập & đơn COMPLETED & chống spam)
app.post('/api/reviews', requireAuth, async (req, res) => {
  const { bookingId, tourId, rating, comment, photos, authorName, authorAvatar } = req.body;
  const userId = req.user.userId;

  if (!bookingId || !rating || !comment) {
    return res.status(400).json({ success: false, message: 'Vui lòng cung cấp đầy đủ mã đơn đặt chỗ, số sao và nhận xét.' });
  }

  // 1. Kiểm tra đơn đặt tour
  let booking = bookingsData.find(
    (b) => b.id === bookingId || b.bookingCode === bookingId || String(b.bookingId) === String(bookingId)
  );

  try {
    const pool = await getDbPool();
    if (!booking && pool) {
      const cleanBkId = String(bookingId).replace(/^bk-/, '');
      const bkRes = await pool.request()
        .input('bkId', sql.VarChar(100), cleanBkId)
        .input('bkCode', sql.VarChar(100), String(bookingId))
        .query(`SELECT * FROM dbo.bookings WHERE booking_id = @bkId OR booking_code = @bkCode;`);
      if (bkRes.recordset.length > 0) {
        booking = mapDbBookingRow(bkRes.recordset[0]);
      }
    }
  } catch (e) {
    console.warn('[Check Booking Review] Lỗi tra cứu:', e.message);
  }

  if (!booking) {
    return res.status(404).json({
      success: false,
      message: 'Không tìm thấy đơn đặt tour tương ứng để đánh giá.'
    });
  }

  // Bảo vệ IDOR: Chỉ chủ đơn hoặc Admin/Staff mới được gửi đánh giá cho đơn này
  if (req.user.role === 'USER' && String(booking.userId) !== String(req.user.userId)) {
    return res.status(403).json({
      success: false,
      code: 'RBAC_IDOR_FORBIDDEN',
      message: 'Bạn không thể gửi đánh giá cho đơn hàng của tài khoản khác.'
    });
  }

  // Bắt buộc trạng thái COMPLETED
  if (booking.status !== 'COMPLETED') {
    return res.status(403).json({
      success: false,
      message: 'Chính sách minh bạch: Chỉ những chuyến đi ở trạng thái ĐÃ HOÀN THÀNH (Completed) mới được phép gửi đánh giá nhằm ngăn chặn đánh giá giả mạo.'
    });
  }

  // 2. Chống spam: 1 booking chỉ được đánh giá 1 lần
  try {
    const pool = await getDbPool();
    if (pool) {
      const targetBkId = String(booking.bookingId || booking.id);
      const targetBkCode = String(booking.bookingCode || '');
      const dupCheck = await pool.request()
        .input('bookingId', sql.VarChar(100), targetBkId)
        .input('bookingCode', sql.VarChar(100), targetBkCode)
        .query(`SELECT review_id FROM dbo.reviews WHERE booking_id = @bookingId OR booking_id = @bookingCode;`);
      
      if (dupCheck.recordset.length > 0) {
        return res.status(400).json({
          success: false,
          message: 'Đơn đặt tour này đã gửi đánh giá trước đó. Mỗi chuyến đi chỉ được đánh giá duy nhất 1 lần.'
        });
      }

      const effectiveTourId = String(tourId || booking.tourId || 'tour-1');
      const effectiveUserId = String(userId || booking.userId || '3');
      const effectiveAuthor = authorName || booking.contactName || 'Du khách thân thiết';
      const effectiveAvatar = authorAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80';

      const insRes = await pool.request()
        .input('tourId', sql.VarChar(100), effectiveTourId)
        .input('userId', sql.VarChar(100), effectiveUserId)
        .input('bookingId', sql.VarChar(100), targetBkId)
        .input('rating', sql.Int, Number(rating) || 5)
        .input('comment', sql.NVarChar(sql.MAX), String(comment).trim())
        .input('authorName', sql.NVarChar(150), effectiveAuthor)
        .input('authorAvatar', sql.NVarChar(500), effectiveAvatar)
        .query(`
          INSERT INTO dbo.reviews (tour_id, user_id, booking_id, rating, comment, is_visible, author_name, author_avatar, created_at)
          OUTPUT INSERTED.review_id
          VALUES (@tourId, @userId, @bookingId, @rating, @comment, 1, @authorName, @authorAvatar, GETDATE());
        `);

      const newRevId = insRes.recordset[0].review_id;

      if (Array.isArray(photos)) {
        for (const p of photos) {
          if (p && typeof p === 'string' && p.trim()) {
            await pool.request()
              .input('revId', sql.BigInt, newRevId)
              .input('imgUrl', sql.NVarChar(500), p.trim())
              .query(`INSERT INTO dbo.review_images (review_id, image_url) VALUES (@revId, @imgUrl);`);
          }
        }
      }

      // Tạo thông báo trong Notification Hub
      await pool.request()
        .input('userId', sql.VarChar(100), effectiveUserId)
        .input('type', sql.VarChar(50), 'REVIEW_SUCCESS')
        .input('channel', sql.VarChar(20), 'IN_APP')
        .input('title', sql.NVarChar(200), 'Đánh giá chuyến đi thành công!')
        .input('message', sql.NVarChar(sql.MAX), `Cảm ơn bạn đã gửi đánh giá ${rating}★ cho chuyến đi "${booking.tourTitle}". Đánh giá của bạn đã được xuất bản công khai!`)
        .input('dataPayload', sql.NVarChar(sql.MAX), JSON.stringify({ reviewId: newRevId, tourId: effectiveTourId }))
        .query(`
          INSERT INTO dbo.notifications (user_id, type, channel, title, message, data_payload, is_read, created_at)
          VALUES (@userId, @type, @channel, @title, @message, @dataPayload, 0, GETDATE());
        `);

      cache.del('reviews');
      cache.del('tours');

      return res.status(201).json({
        success: true,
        message: 'Cảm ơn bạn đã gửi đánh giá chuyến đi! Đánh giá đã được lưu vào hệ thống.',
        data: {
          id: `rev-${newRevId}`,
          reviewId: newRevId,
          tourId: effectiveTourId,
          rating: Number(rating),
          comment,
          authorName: effectiveAuthor,
          photos: photos || [],
          date: new Date().toLocaleDateString('vi-VN'),
          isVerifiedCompleted: true
        }
      });
    }
  } catch (err) {
    console.error('[POST /api/reviews] Lỗi lưu review SQL Server:', err.message);
  }

  // Fallback in-memory
  const newReview = {
    id: `rev-${Date.now()}`,
    tourId: tourId || booking.tourId,
    bookingId: booking.id,
    authorName: authorName || booking.contactName,
    authorAvatar: authorAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
    rating: Number(rating) || 5,
    date: new Date().toLocaleDateString('vi-VN'),
    comment,
    photos: photos || [],
    isVisible: true,
    isVerifiedCompleted: true
  };
  reviewsData.unshift(newReview);

  res.status(201).json({
    success: true,
    message: 'Cảm ơn bạn đã gửi đánh giá chuyến đi!',
    data: newReview
  });
});

// 9.3. Admin/Staff: Lấy toàn bộ danh sách đánh giá phục vụ kiểm duyệt (Review Moderation)
app.get('/api/admin/reviews', requireStaffOrAdmin, async (req, res) => {
  try {
    const pool = await getDbPool();
    if (pool) {
      const result = await pool.request().query(`
        SELECT r.review_id, r.tour_id, r.booking_id, r.user_id, r.author_name, r.author_avatar,
               r.rating, r.comment, r.is_visible, r.admin_reply, r.admin_reply_at, r.created_at,
               b.tour_title, b.booking_code
        FROM dbo.reviews r
        LEFT JOIN dbo.bookings b ON (r.booking_id = CAST(b.booking_id AS VARCHAR(100)) OR r.booking_id = b.booking_code)
        ORDER BY r.created_at DESC;
      `);
      const revIds = result.recordset.map((r) => Number(r.review_id)).filter((n) => Number.isInteger(n) && n > 0);
      let imageRows = [];
      if (revIds.length > 0) {
        const imagesResult = await pool.request().query(`SELECT review_id, image_url FROM dbo.review_images WHERE review_id IN (${revIds.join(',')});`);
        imageRows = imagesResult.recordset;
      }

      const reviews = result.recordset.map((r) => {
        const photos = imageRows
          .filter((img) => img.review_id === r.review_id)
          .map((img) => img.image_url);

        return {
          id: `rev-${r.review_id}`,
          reviewId: r.review_id,
          tourId: r.tour_id,
          tourTitle: r.tour_title || 'Tour du lịch Travel With Me',
          bookingId: r.booking_id,
          bookingCode: r.booking_code || r.booking_id,
          userId: r.user_id,
          authorName: r.author_name,
          authorAvatar: r.author_avatar,
          rating: Number(r.rating),
          comment: r.comment,
          isVisible: Boolean(r.is_visible),
          adminReply: r.admin_reply || null,
          adminReplyAt: r.admin_reply_at ? new Date(r.admin_reply_at).toLocaleString('vi-VN') : null,
          photos,
          date: new Date(r.created_at).toLocaleDateString('vi-VN')
        };
      });

      return res.json({ success: true, data: reviews });
    }
  } catch (err) {
    console.error('[GET /api/admin/reviews] Lỗi SQL Server:', err.message);
  }

  // Fallback
  res.json({ success: true, data: reviewsData });
});

// 9.4. Super Admin: Kiểm duyệt ẩn / hiện đánh giá
app.patch('/api/admin/reviews/:id/visibility', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { isVisible } = req.body;
  const cleanId = String(id).replace(/^rev-/, '');

  try {
    const pool = await getDbPool();
    if (pool) {
      await pool.request()
        .input('revId', sql.BigInt, cleanId)
        .input('visible', sql.Bit, Boolean(isVisible))
        .query(`UPDATE dbo.reviews SET is_visible = @visible WHERE review_id = @revId;`);

      cache.del('reviews');
      cache.del('tours');
      void writeAuditLog({
        actorUserId: req.user?.userId,
        actorEmail: req.user?.email,
        actorRole: req.user?.role,
        actionType: 'MODERATE_REVIEW_VISIBILITY',
        targetRef: `rev-${cleanId}`,
        statusCode: 200,
        detailMessage: isVisible ? 'Hiển thị công khai đánh giá' : 'Ẩn đánh giá kiểm duyệt'
      });
      return res.json({
        success: true,
        message: isVisible ? 'Đã hiển thị đánh giá công khai' : 'Đã ẩn đánh giá khỏi giao diện website'
      });
    }
  } catch (err) {
    console.error('[PATCH /api/admin/reviews/:id/visibility] Lỗi:', err.message);
  }

  // Fallback in-memory
  const found = reviewsData.find((r) => r.id === id || String(r.reviewId) === cleanId);
  if (found) found.isVisible = Boolean(isVisible);
  res.json({ success: true, message: isVisible ? 'Đã hiển thị đánh giá' : 'Đã ẩn đánh giá' });
});

// 9.5. Admin / Staff: Phản hồi đánh giá của khách hàng (Official Admin Reply)
app.post('/api/admin/reviews/:id/reply', requireStaffOrAdmin, async (req, res) => {
  const { id } = req.params;
  const replyContent = req.body.reply || req.body.adminReply;
  const cleanId = String(id).replace(/^rev-/, '');

  if (!replyContent || !String(replyContent).trim()) {
    return res.status(400).json({ success: false, message: 'Nội dung phản hồi không được để trống' });
  }

  try {
    const pool = await getDbPool();
    if (pool) {
      await pool.request()
        .input('revId', sql.BigInt, cleanId)
        .input('reply', sql.NVarChar(sql.MAX), String(replyContent).trim())
        .query(`
          UPDATE dbo.reviews
          SET admin_reply = @reply, admin_reply_at = GETDATE()
          WHERE review_id = @revId;
        `);

      cache.del('reviews');
      cache.del('tours');
      return res.json({
        success: true,
        message: 'Đã gửi phản hồi chính thức từ Ban Quản Trị thành công!',
        data: { adminReply: String(replyContent).trim(), adminReplyAt: new Date().toLocaleDateString('vi-VN') }
      });
    }
  } catch (err) {
    console.error('[POST /api/admin/reviews/:id/reply] Lỗi:', err.message);
  }

  // Fallback
  const found = reviewsData.find((r) => r.id === id || String(r.reviewId) === cleanId);
  if (found) {
    found.adminReply = String(replyContent).trim();
    found.adminReplyAt = new Date().toLocaleDateString('vi-VN');
  }
  res.json({ success: true, message: 'Đã gửi phản hồi' });
});

// ─────────────────────────────────────────────────────────────────────────────
// 10. PHÂN HỆ CỘNG ĐỒNG DU LỊCH & NHẬT KÝ HÀNH TRÌNH (TRAVEL BLOG UGC)
// ─────────────────────────────────────────────────────────────────────────────

// 10.1. Lấy danh sách bài viết nhật ký hành trình cộng đồng
app.get('/api/community/posts', cacheMiddleware(20, 'community'), async (req, res) => {
  const { tag, tourId, keyword } = req.query;
  try {
    const pool = await getDbPool();
    if (pool) {
      let query = `
        SELECT p.post_id, p.author_id, p.author_name, p.author_avatar, p.tour_id,
               p.title, p.slug, p.summary, p.content, p.thumbnail_url, p.trip_badge,
               p.travel_tips, p.location_tags, p.likes_count, p.comments_count,
               p.published_at, p.created_at,
               t.title AS tour_title, t.departure_location, t.adult_price, t.duration_days, t.duration_nights
        FROM dbo.blog_posts p
        LEFT JOIN dbo.tours t ON (p.tour_id = CAST(t.tour_id AS VARCHAR(100)) OR p.tour_id = ('tour-' + CAST(t.tour_id AS VARCHAR(100))))
        WHERE p.is_published = 1
      `;

      if (tourId) {
        query += ` AND p.tour_id = @tourId`;
      }
      if (keyword) {
        query += ` AND (p.title LIKE @kw OR p.summary LIKE @kw OR p.location_tags LIKE @kw)`;
      }
      query += ` ORDER BY p.created_at DESC;`;

      const request = pool.request();
      if (tourId) request.input('tourId', sql.VarChar(100), String(tourId));
      if (keyword) request.input('kw', sql.NVarChar(200), `%${keyword.trim()}%`);

      const result = await request.query(query);
      const posts = result.recordset.map((row) => ({
        id: `post-${row.post_id}`,
        postId: row.post_id,
        authorId: row.author_id,
        authorName: row.author_name,
        authorAvatar: row.author_avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80',
        tourId: row.tour_id,
        tourInfo: row.tour_title ? {
          title: row.tour_title,
          departureLocation: row.departure_location,
          price: Number(row.adult_price),
          duration: `${row.duration_days}N${row.duration_nights}Đ`
        } : null,
        title: row.title,
        slug: row.slug,
        summary: row.summary,
        content: row.content,
        thumbnailUrl: row.thumbnail_url,
        tripBadge: row.trip_badge,
        travelTips: row.travel_tips,
        locationTags: row.location_tags ? row.location_tags.split(',').map((s) => s.trim()) : [],
        likesCount: Number(row.likes_count || 0),
        commentsCount: Number(row.comments_count || 0),
        date: new Date(row.published_at || row.created_at).toLocaleDateString('vi-VN')
      }));

      return res.json({ success: true, data: posts });
    }
  } catch (err) {
    console.error('[GET /api/community/posts] Lỗi:', err.message);
  }

  res.json({ success: true, data: [] });
});

// 10.2. Lấy chi tiết bài viết kèm danh sách bình luận
app.get('/api/community/posts/:id', async (req, res) => {
  const { id } = req.params;
  const cleanId = String(id).replace(/^post-/, '');

  try {
    const pool = await getDbPool();
    if (pool) {
      const postRes = await pool.request()
        .input('postId', sql.BigInt, cleanId)
        .query(`
          SELECT p.*, t.title AS tour_title, t.departure_location, t.adult_price
          FROM dbo.blog_posts p
          LEFT JOIN dbo.tours t ON (p.tour_id = CAST(t.tour_id AS VARCHAR(100)) OR p.tour_id = ('tour-' + CAST(t.tour_id AS VARCHAR(100))))
          WHERE p.post_id = @postId;
        `);

      if (postRes.recordset.length === 0) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết' });
      }

      const p = postRes.recordset[0];
      const commRes = await pool.request()
        .input('postId', sql.BigInt, cleanId)
        .query(`
          SELECT * FROM dbo.blog_comments
          WHERE post_id = @postId
          ORDER BY created_at DESC;
        `);

      const comments = commRes.recordset.map((c) => ({
        id: `comm-${c.comment_id}`,
        authorName: c.author_name,
        authorAvatar: c.author_avatar,
        content: c.content,
        date: new Date(c.created_at).toLocaleDateString('vi-VN')
      }));

      return res.json({
        success: true,
        data: {
          id: `post-${p.post_id}`,
          postId: p.post_id,
          title: p.title,
          summary: p.summary,
          content: p.content,
          thumbnailUrl: p.thumbnail_url,
          authorName: p.author_name,
          authorAvatar: p.author_avatar,
          tripBadge: p.trip_badge,
          travelTips: p.travel_tips,
          locationTags: p.location_tags ? p.location_tags.split(',').map((s) => s.trim()) : [],
          likesCount: Number(p.likes_count),
          commentsCount: Number(p.comments_count),
          tourId: p.tour_id,
          tourTitle: p.tour_title,
          date: new Date(p.created_at).toLocaleDateString('vi-VN'),
          comments
        }
      });
    }
  } catch (err) {
    console.error('[GET /api/community/posts/:id] Lỗi:', err.message);
  }

  res.status(500).json({ success: false, message: 'Lỗi tải bài viết' });
});

// 10.3. Du khách đăng tải bài viết nhật ký hành trình UGC
app.post('/api/community/posts', requireAuth, async (req, res) => {
  const { title, summary, content, thumbnailUrl, tourId, travelTips, locationTags, authorName, authorAvatar, tripBadge } = req.body;
  const userId = req.user.userId;

  if (!title || !content) {
    return res.status(400).json({ success: false, message: 'Tiêu đề và nội dung nhật ký hành trình không được để trống' });
  }

  const slug = `${createSlug(title)}-${Date.now().toString(36)}`;
  const effectiveAuthor = authorName || req.user.email?.split('@')[0] || 'Du khách đam mê xê dịch';
  const effectiveAvatar = authorAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80';
  const effectiveBadge = tripBadge || 'Chuyến đi thực tế đã xác thực';

  try {
    const pool = await getDbPool();
    if (pool) {
      const result = await pool.request()
        .input('authorId', sql.VarChar(100), String(userId || '3'))
        .input('authorName', sql.NVarChar(150), effectiveAuthor)
        .input('authorAvatar', sql.NVarChar(500), effectiveAvatar)
        .input('tourId', sql.VarChar(100), tourId ? String(tourId) : null)
        .input('title', sql.NVarChar(255), title.trim())
        .input('slug', sql.VarChar(270), slug)
        .input('summary', sql.NVarChar(500), summary ? summary.trim() : title.trim())
        .input('content', sql.NVarChar(sql.MAX), content.trim())
        .input('thumbnailUrl', sql.NVarChar(500), thumbnailUrl || 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80')
        .input('tripBadge', sql.NVarChar(150), effectiveBadge)
        .input('travelTips', sql.NVarChar(sql.MAX), travelTips ? travelTips.trim() : null)
        .input('locationTags', sql.NVarChar(255), locationTags || 'Du lịch Việt Nam, Trải nghiệm')
        .query(`
          INSERT INTO dbo.blog_posts (
            author_id, author_name, author_avatar, tour_id, title, slug, summary, content,
            thumbnail_url, trip_badge, travel_tips, location_tags, likes_count, comments_count, is_published, published_at, created_at
          )
          OUTPUT INSERTED.post_id
          VALUES (
            @authorId, @authorName, @authorAvatar, @tourId, @title, @slug, @summary, @content,
            @thumbnailUrl, @tripBadge, @travelTips, @locationTags, 0, 0, 1, GETDATE(), GETDATE()
          );
        `);

      const newPostId = result.recordset[0].post_id;

      // Tạo thông báo trong Notification Hub
      await pool.request()
        .input('userId', sql.VarChar(100), String(userId || '3'))
        .input('type', sql.VarChar(50), 'COMMUNITY')
        .input('channel', sql.VarChar(20), 'IN_APP')
        .input('title', sql.NVarChar(200), 'Nhật ký hành trình đã được xuất bản!')
        .input('message', sql.NVarChar(sql.MAX), `Bài viết "${title}" của bạn đã được xuất bản lên không gian cộng đồng Travel With Me. Hãy cùng chia sẻ để lan tỏa cảm hứng du lịch nhé!`)
        .input('dataPayload', sql.NVarChar(sql.MAX), JSON.stringify({ postId: newPostId }))
        .query(`
          INSERT INTO dbo.notifications (user_id, type, channel, title, message, data_payload, is_read, created_at)
          VALUES (@userId, @type, @channel, @title, @message, @dataPayload, 0, GETDATE());
        `);

      cache.del('community');

      return res.status(201).json({
        success: true,
        message: 'Đăng tải nhật ký hành trình lên cộng đồng thành công!',
        data: {
          id: `post-${newPostId}`,
          postId: newPostId,
          title,
          slug
        }
      });
    }
  } catch (err) {
    console.error('[POST /api/community/posts] Lỗi:', err.message);
    res.status(500).json({ success: false, message: 'Không thể đăng tải bài viết lúc này' });
  }
});

// 10.3b. Lấy danh sách bài viết mà user hiện tại đã Like (dbo.blog_likes)
app.get('/api/community/my-likes', requireAuth, async (req, res) => {
  try {
    const pool = await getDbPool();
    if (pool) {
      const result = await pool.request()
        .input('userId', sql.VarChar(100), String(req.user.userId))
        .query('SELECT post_id FROM dbo.blog_likes WHERE user_id = @userId;');
      return res.json({ success: true, data: result.recordset.map((r) => `post-${r.post_id}`) });
    }
  } catch (err) {
    console.warn('[GET /api/community/my-likes]:', err.message);
  }
  return res.json({ success: true, data: [] });
});

// 10.4. Tương tác Thích / Bỏ Thích (Toggle Like & chống spam trên dbo.blog_likes)
app.post('/api/community/posts/:id/like', requireAuth, async (req, res) => {
  const { id } = req.params;
  const cleanId = String(id).replace(/^post-/, '');
  const userId = String(req.user.userId);

  try {
    const pool = await getDbPool();
    if (pool) {
      const existing = await pool.request()
        .input('postId', sql.BigInt, cleanId)
        .input('userId', sql.VarChar(100), userId)
        .query('SELECT like_id FROM dbo.blog_likes WHERE post_id = @postId AND user_id = @userId;');

      let liked = true;
      let upd;
      if (existing.recordset.length > 0) {
        liked = false;
        await pool.request()
          .input('postId', sql.BigInt, cleanId)
          .input('userId', sql.VarChar(100), userId)
          .query('DELETE FROM dbo.blog_likes WHERE post_id = @postId AND user_id = @userId;');
        upd = await pool.request()
          .input('postId', sql.BigInt, cleanId)
          .query(`
            UPDATE dbo.blog_posts
            SET likes_count = CASE WHEN likes_count > 0 THEN likes_count - 1 ELSE 0 END
            OUTPUT INSERTED.likes_count
            WHERE post_id = @postId;
          `);
      } else {
        await pool.request()
          .input('postId', sql.BigInt, cleanId)
          .input('userId', sql.VarChar(100), userId)
          .query('INSERT INTO dbo.blog_likes (post_id, user_id) VALUES (@postId, @userId);');
        upd = await pool.request()
          .input('postId', sql.BigInt, cleanId)
          .query(`
            UPDATE dbo.blog_posts
            SET likes_count = likes_count + 1
            OUTPUT INSERTED.likes_count
            WHERE post_id = @postId;
          `);
      }

      cache.del('community');
      const newLikes = upd.recordset[0]?.likes_count ?? 0;
      return res.json({ success: true, liked, likesCount: Number(newLikes) });
    }
  } catch (err) {
    console.error('[POST /api/community/posts/:id/like] Lỗi:', err.message);
    return res.status(500).json({ success: false, message: 'Không thể cập nhật lượt thích' });
  }
  res.json({ success: true, liked: true, likesCount: 1 });
});

// 10.5. Bình luận bài viết cộng đồng
app.post('/api/community/posts/:id/comments', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { content, authorName, authorAvatar } = req.body;
  const userId = req.user.userId;
  const cleanId = String(id).replace(/^post-/, '');

  if (!content || !content.trim()) {
    return res.status(400).json({ success: false, message: 'Nội dung bình luận không được để trống' });
  }

  const effectiveAuthor = authorName || 'Du khách thân thiết';
  const effectiveAvatar = authorAvatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80';

  try {
    const pool = await getDbPool();
    if (pool) {
      const insRes = await pool.request()
        .input('postId', sql.BigInt, cleanId)
        .input('userId', sql.VarChar(100), String(userId || '3'))
        .input('authorName', sql.NVarChar(150), effectiveAuthor)
        .input('authorAvatar', sql.NVarChar(500), effectiveAvatar)
        .input('content', sql.NVarChar(sql.MAX), content.trim())
        .query(`
          INSERT INTO dbo.blog_comments (post_id, user_id, author_name, author_avatar, content, created_at)
          OUTPUT INSERTED.comment_id
          VALUES (@postId, @userId, @authorName, @authorAvatar, @content, GETDATE());

          UPDATE dbo.blog_posts
          SET comments_count = comments_count + 1
          WHERE post_id = @postId;
        `);

      cache.del('community');

      return res.status(201).json({
        success: true,
        message: 'Đã gửi bình luận thành công',
        data: {
          id: `comm-${insRes.recordset[0].comment_id}`,
          authorName: effectiveAuthor,
          authorAvatar: effectiveAvatar,
          content: content.trim(),
          date: new Date().toLocaleDateString('vi-VN')
        }
      });
    }
  } catch (err) {
    console.error('[POST /api/community/posts/:id/comments] Lỗi:', err.message);
    res.status(500).json({ success: false, message: 'Lỗi gửi bình luận' });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// 11. PHÂN HỆ TRUNG TÂM THÔNG BÁO ĐA KÊNH (NOTIFICATION HUB)
// ─────────────────────────────────────────────────────────────────────────────

// 11.1. Lấy danh sách thông báo của tài khoản đang đăng nhập
app.get('/api/notifications', requireAuth, async (req, res) => {
  const isPrivileged = ['SUPER_ADMIN', 'ADMIN', 'STAFF'].includes(req.user.role);
  const targetUser = isPrivileged && req.query.userId ? String(req.query.userId) : String(req.user.userId);

  try {
    const pool = await getDbPool();
    if (pool) {
      const result = await pool.request()
        .input('userId', sql.VarChar(100), targetUser)
        .query(`
          SELECT * FROM dbo.notifications
          WHERE user_id = @userId OR user_id = 'all'
          ORDER BY created_at DESC;
        `);

      const notifications = result.recordset.map((n) => {
        let payload = null;
        if (n.data_payload) {
          try {
            payload = typeof n.data_payload === 'string' ? JSON.parse(n.data_payload) : n.data_payload;
          } catch {
            payload = {};
          }
        }
        return {
          id: `notif-${n.notification_id}`,
          notificationId: n.notification_id,
          type: n.type,
          channel: n.channel,
          title: n.title,
          message: n.message,
          data: payload,
          isRead: Boolean(n.is_read),
          time: new Date(n.created_at).toLocaleString('vi-VN')
        };
      });

      return res.json({ success: true, data: notifications });
    }
  } catch (err) {
    console.error('[GET /api/notifications] Lỗi:', err.message);
  }

  res.json({ success: true, data: [] });
});

// 11.2. Đánh dấu 1 thông báo đã đọc (Kiểm tra chủ sở hữu)
app.patch('/api/notifications/:id/read', requireAuth, async (req, res) => {
  const { id } = req.params;
  const cleanId = String(id).replace(/^notif-/, '');
  const isPrivileged = ['SUPER_ADMIN', 'ADMIN', 'STAFF'].includes(req.user.role);

  try {
    const pool = await getDbPool();
    if (pool) {
      await pool.request()
        .input('notifId', sql.BigInt, cleanId)
        .input('userId', sql.VarChar(100), String(req.user.userId))
        .input('isPrivileged', sql.Bit, isPrivileged ? 1 : 0)
        .query(`
          UPDATE dbo.notifications
          SET is_read = 1
          WHERE notification_id = @notifId
            AND (@isPrivileged = 1 OR user_id = @userId OR user_id = 'all');
        `);
    }
  } catch (err) {
    console.warn('[PATCH /api/notifications/:id/read] Lỗi:', err.message);
  }
  res.json({ success: true, message: 'Đã đánh dấu đã đọc' });
});

// 11.3. Đánh dấu tất cả thông báo đã đọc
app.post('/api/notifications/read-all', requireAuth, async (req, res) => {
  const targetUser = String(req.user.userId);

  try {
    const pool = await getDbPool();
    if (pool) {
      await pool.request()
        .input('userId', sql.VarChar(100), targetUser)
        .query(`UPDATE dbo.notifications SET is_read = 1 WHERE user_id = @userId;`);
    }
  } catch (err) {
    console.warn('[POST /api/notifications/read-all] Lỗi:', err.message);
  }
  res.json({ success: true, message: 'Đã đánh dấu tất cả đã đọc' });
});

// 11.4. Tự động hóa thông báo: Kích hoạt gửi nhắc lịch trước 24h cho đúng đơn của người dùng
app.post('/api/notifications/simulate-reminder', requireAuth, async (req, res) => {
  const { bookingCode, bookingId, channel } = req.body || {};
  const requestedCode = bookingCode || bookingId || null;
  const targetChannel = ['ZALO', 'SMS', 'EMAIL'].includes(String(channel || '').toUpperCase())
    ? String(channel).toUpperCase()
    : 'ZALO';
  const targetUser = String(req.user.userId);

  try {
    const pool = await getDbPool();
    if (pool) {
      let bk = null;
      if (requestedCode) {
        const bkRes = await pool.request()
          .input('code', sql.VarChar(100), String(requestedCode))
          .input('uid', sql.BigInt, Number(targetUser))
          .query(`SELECT TOP 1 * FROM dbo.bookings WHERE (booking_code = @code OR CAST(booking_id AS VARCHAR(50)) = @code) AND user_id = @uid;`);
        bk = bkRes.recordset[0] || null;
      }
      if (!bk) {
        const latestRes = await pool.request()
          .input('uid', sql.BigInt, Number(targetUser))
          .query(`SELECT TOP 1 * FROM dbo.bookings WHERE user_id = @uid ORDER BY created_at DESC;`);
        bk = latestRes.recordset[0] || null;
      }

      const tourTitle = bk ? bk.tour_title : 'Hành trình Du lịch Travel With Me';
      const reminderTitle = targetChannel === 'ZALO'
        ? 'Nhắc lịch khởi hành trước 24 giờ (Zalo ZNS tự động)'
        : (targetChannel === 'SMS' ? 'Nhắc lịch khởi hành (SMS Brandname)' : 'Thông báo lịch khởi hành & Hướng dẫn viên (Email)');

      const customerLabel = bk?.contact_name || req.user.email?.split('@')[0] || 'Quý khách';
      const reminderMsg = `Kính gửi ${customerLabel}! Chuyến đi "${tourTitle}"${bk?.booking_code ? ` (${bk.booking_code})` : ''} sẽ khởi hành vào 07:30 sáng mai. Hướng dẫn viên phụ trách: Lê Minh Quân (SĐT: 0912.888.999). Quý khách vui lòng chuẩn bị CCCD và xem vé điện tử đính kèm.`;
      const payloadData = { bookingCode: bk?.booking_code || null, action: bk?.booking_code ? 'VIEW_TICKET' : null };

      const insRes = await pool.request()
        .input('userId', sql.VarChar(100), targetUser)
        .input('type', sql.VarChar(50), 'TRIP_REMINDER_24H')
        .input('channel', sql.VarChar(20), targetChannel)
        .input('title', sql.NVarChar(200), reminderTitle)
        .input('message', sql.NVarChar(sql.MAX), reminderMsg)
        .input('dataPayload', sql.NVarChar(sql.MAX), JSON.stringify(payloadData))
        .query(`
          INSERT INTO dbo.notifications (user_id, type, channel, title, message, data_payload, is_read, created_at)
          OUTPUT INSERTED.notification_id, INSERTED.created_at
          VALUES (@userId, @type, @channel, @title, @message, @dataPayload, 0, GETDATE());
        `);

      const row = insRes.recordset[0];
      return res.json({
        success: true,
        message: `Đã gửi thông báo nhắc lịch khởi hành trước 24 giờ qua kênh ${targetChannel} thành công!`,
        data: {
          id: `notif-${row.notification_id}`,
          notificationId: row.notification_id,
          type: 'TRIP_REMINDER_24H',
          channel: targetChannel,
          title: reminderTitle,
          message: reminderMsg,
          data: payloadData,
          isRead: false,
          time: new Date(row.created_at).toLocaleString('vi-VN')
        }
      });
    }
  } catch (err) {
    console.error('[simulate-reminder] Lỗi:', err.message);
  }

  res.json({ success: true, message: 'Đã mô phỏng gửi nhắc lịch khởi hành thành công' });
});

// ─────────────────────────────────────────────────────────────────────────────
// 12. PHÂN HỆ ĐA TIỀN TỆ & TỶ GIÁ THỜI GIAN THỰC (MULTI-CURRENCY)
// ─────────────────────────────────────────────────────────────────────────────

app.get('/api/exchange-rates', cacheMiddleware(3600, 'rates'), (req, res) => {
  // Tỷ giá chuẩn theo thị trường ngoại hối quốc tế 2026 (Base VND)
  const rates = {
    base: 'VND',
    updatedAt: new Date().toISOString(),
    rates: {
      VND: 1,
      USD: 0.0000393,    // 1 USD ~ 25,450 VND
      EUR: 0.0000368,    // 1 EUR ~ 27,200 VND
      JPY: 0.00595       // 1 JPY ~ 168 VND
    },
    symbols: {
      VND: '₫',
      USD: '$',
      EUR: '€',
      JPY: '¥'
    }
  };

  res.json({ success: true, data: rates });
});

// ─────────────────────────────────────────────────────────────────────────────
// 13. GIÁM SÁT HIỆU NĂNG BỘ NHỚ ĐỆM (CACHE & REDIS PERFORMANCE)
// ─────────────────────────────────────────────────────────────────────────────

app.get('/api/cache/stats', requireStaffOrAdmin, (req, res) => {
  res.json({ success: true, data: cache.getStats() });
});

app.post('/api/cache/flush', requireAdmin, async (req, res) => {
  if (req.user && !['SUPER_ADMIN', 'ADMIN'].includes(req.user.role)) {
    void writeAuditLog({
      actorUserId: req.user?.userId,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      actionType: 'RBAC_UNAUTHORIZED_ATTEMPT',
      targetRef: 'POST /api/cache/flush',
      statusCode: 403,
      detailMessage: `Chặn ${req.user.role} thực hiện xóa bộ nhớ đệm hệ thống.`
    });
    return res.status(403).json({
      success: false,
      code: 'RBAC_FORBIDDEN_ADMIN_REQUIRED',
      message: 'Truy cập trái quyền: Chỉ Super Admin mới có quyền xóa bộ nhớ đệm hệ thống (Flush Cache)!'
    });
  }
  await cache.flush();
  void writeAuditLog({
    actorUserId: req.user?.userId,
    actorEmail: req.user?.email || 'system-admin',
    actorRole: req.user?.role || 'SUPER_ADMIN',
    actionType: 'FLUSH_CACHE',
    targetRef: 'FastCache',
    statusCode: 200,
    detailMessage: 'Dọn dẹp toàn bộ bộ nhớ đệm hệ thống.'
  });
  res.json({ success: true, message: 'Đã dọn dẹp toàn bộ bộ nhớ đệm (Flush Cache) thành công!' });
});

// 10. Admin / Staff: Lấy toàn bộ danh sách đơn đặt tour từ SQL Server (Bắt buộc JWT STAFF hoặc SUPER_ADMIN)
app.get('/api/admin/bookings', requireStaffOrAdmin, async (req, res) => {
  if (req.user && !['SUPER_ADMIN', 'ADMIN', 'STAFF'].includes(req.user.role)) {
    void writeAuditLog({
      actorUserId: req.user?.userId,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      actionType: 'RBAC_UNAUTHORIZED_ATTEMPT',
      targetRef: 'GET /api/admin/bookings',
      statusCode: 403,
      detailMessage: `Chặn USER #${req.user.userId} truy cập danh sách đơn đặt tour toàn hệ thống.`
    });
    return res.status(403).json({
      success: false,
      code: 'RBAC_FORBIDDEN_STAFF_REQUIRED',
      message: 'Truy cập trái quyền: Khách hàng (USER) không được phép truy cập danh sách đơn đặt tour của hệ thống!'
    });
  }
  try {
    const pool = await getDbPool();
    if (pool) {
      const result = await pool.request().query(`
        SELECT * FROM dbo.bookings
        ORDER BY created_at DESC;
      `);
      const bookings = result.recordset.map(mapDbBookingRow);
      bookingsData = bookings; // Đồng bộ in-memory
      return res.json({ success: true, data: bookings });
    }
  } catch (err) {
    console.error('[GET /api/admin/bookings] Lỗi SQL Server:', err.message);
  }
  return res.json({ success: true, data: bookingsData });
});

// 11. Super Admin: Thống kê & Báo cáo Dashboard tài chính (Bắt buộc JWT SUPER_ADMIN)
app.get('/api/admin/dashboard', requireAdmin, async (req, res) => {
  if (req.user && !['SUPER_ADMIN', 'ADMIN'].includes(req.user.role)) {
    void writeAuditLog({
      actorUserId: req.user?.userId,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      actionType: 'RBAC_UNAUTHORIZED_ATTEMPT',
      targetRef: 'GET /api/admin/dashboard',
      statusCode: 403,
      detailMessage: `Chặn ${req.user.role} truy cập báo cáo doanh thu tổng thể.`
    });
    return res.status(403).json({
      success: false,
      code: 'RBAC_FORBIDDEN_ADMIN_REQUIRED',
      message: 'Truy cập trái quyền: Chỉ Super Admin mới có quyền xem báo cáo doanh thu tài chính tổng thể!'
    });
  }
  try {
    const pool = await getDbPool();
    if (pool) {
      // 1. Thống kê tổng quan từ SQL Server dbo.bookings
      const summaryResult = await pool.request().query(`
        SELECT 
          COUNT(*) AS totalBookings,
          COUNT(CASE WHEN booking_status = 'COMPLETED' THEN 1 END) AS completedBookings,
          COUNT(CASE WHEN booking_status IN ('PAID', 'CONFIRMED', 'COMPLETED', 'IN_TOUR') THEN 1 END) AS paidOrConfirmedBookings,
          ISNULL(SUM(CASE WHEN booking_status IN ('PAID', 'CONFIRMED', 'COMPLETED', 'IN_TOUR') THEN total_amount ELSE 0 END), 0) AS totalRevenue,
          COUNT(CASE WHEN booking_status IN ('CANCELLED', 'REFUNDED') THEN 1 END) AS cancelledBookings
        FROM dbo.bookings;
      `);

      const s = summaryResult.recordset[0] || {};
      const totalBookings = Number(s.totalBookings) || 0;
      const totalRevenue = Number(s.totalRevenue) || 0;
      const completedBookings = Number(s.completedBookings) || 0;
      const cancelledBookings = Number(s.cancelledBookings) || 0;
      const cancellationRate = totalBookings > 0 ? Number(((cancelledBookings / totalBookings) * 100).toFixed(1)) : 0;

      // 2. Doanh thu 6 tháng gần nhất từ dbo.bookings trong SQL Server
      const chartResult = await pool.request().query(`
        SELECT 
          MONTH(created_at) AS month_num,
          YEAR(created_at) AS year_num,
          ISNULL(SUM(CASE WHEN booking_status IN ('PAID', 'CONFIRMED', 'COMPLETED', 'IN_TOUR') THEN total_amount ELSE 0 END), 0) AS revenue,
          COUNT(*) AS order_count
        FROM dbo.bookings
        GROUP BY YEAR(created_at), MONTH(created_at)
        ORDER BY year_num ASC, month_num ASC;
      `);

      let revenueChart = [];
      if (chartResult.recordset && chartResult.recordset.length > 0) {
        revenueChart = chartResult.recordset.map((row) => {
          const rev = Number(row.revenue);
          const millions = (rev / 1000000).toFixed(rev % 1000000 === 0 ? 0 : 1);
          return {
            month: `Tháng ${row.month_num}`,
            monthNum: row.month_num,
            year: row.year_num,
            revenue: rev,
            val: Number(millions),
            label: `${millions} triệu`
          };
        });
      }

      if (revenueChart.length === 0) {
        revenueChart = [
          { month: 'Tháng 5', revenue: 42500000, val: 42.5, label: '42.5 triệu' },
          { month: 'Tháng 6', revenue: 68000000, val: 68, label: '68 triệu' },
          { month: 'Tháng 7', revenue: 95200000, val: 95.2, label: '95.2 triệu' },
          { month: 'Tháng 8', revenue: 78400000, val: 78.4, label: '78.4 triệu' },
          { month: 'Tháng 9', revenue: 84100000, val: 84.1, label: '84.1 triệu' },
          { month: 'Tháng 10', revenue: 112800000, val: 112.8, label: '112.8 triệu' }
        ];
      }

      const tourCountResult = await pool.request().query('SELECT COUNT(*) AS activeTours FROM dbo.tours WHERE is_active = 1;');
      const activeTours = Number(tourCountResult.recordset[0]?.activeTours) || toursData.length || 4;

      return res.json({
        success: true,
        data: {
          summary: {
            totalRevenue,
            totalBookings,
            completedBookings,
            cancelledBookings,
            cancellationRate,
            activeTours
          },
          revenueChart,
          topTours: toursData.slice(0, 3).map((t) => ({
            id: t.id,
            title: t.title,
            bookingsCount: t.reviewCount,
            rating: t.ratingAverage
          }))
        }
      });
    }
  } catch (err) {
    console.error('[GET /api/admin/dashboard] Lỗi truy vấn SQL Server:', err.message);
  }

  // Fallback in-memory
  const totalBookings = bookingsData.length;
  const completedOrPaid = bookingsData.filter(
    (b) => b.status === 'CONFIRMED' || b.status === 'PAID' || b.status === 'COMPLETED' || b.status === 'IN_TOUR'
  );
  const totalRevenue = completedOrPaid.reduce((sum, b) => sum + Number(b.finalAmount), 0);
  const cancelledBookings = bookingsData.filter(
    (b) => b.status === 'CANCELLED' || b.status === 'REFUNDED'
  ).length;

  res.json({
    success: true,
    data: {
      summary: {
        totalRevenue,
        totalBookings,
        completedBookings: bookingsData.filter((b) => b.status === 'COMPLETED').length,
        cancelledBookings,
        cancellationRate: totalBookings ? Number(((cancelledBookings / totalBookings) * 100).toFixed(1)) : 0,
        activeTours: toursData.filter((t) => t.status === 'ACTIVE').length
      },
      revenueChart: [
        { month: 'Tháng 5', revenue: 42500000, val: 42.5, label: '42.5 triệu' },
        { month: 'Tháng 6', revenue: 68000000, val: 68, label: '68 triệu' },
        { month: 'Tháng 7', revenue: 95200000, val: 95.2, label: '95.2 triệu' },
        { month: 'Tháng 8', revenue: 78400000, val: 78.4, label: '78.4 triệu' },
        { month: 'Tháng 9', revenue: 84100000, val: 84.1, label: '84.1 triệu' },
        { month: 'Tháng 10', revenue: 112800000, val: 112.8, label: '112.8 triệu' }
      ],
      topTours: toursData.slice(0, 3).map((t) => ({
        id: t.id,
        title: t.title,
        bookingsCount: t.reviewCount,
        rating: t.ratingAverage
      }))
    }
  });
});

// 12. Admin / Staff: Cập nhật trạng thái đơn đặt (Bắt buộc JWT STAFF hoặc SUPER_ADMIN)
app.patch('/api/admin/bookings/:id/status', requireStaffOrAdmin, async (req, res) => {
  if (req.user && !['SUPER_ADMIN', 'ADMIN', 'STAFF'].includes(req.user.role)) {
    void writeAuditLog({
      actorUserId: req.user?.userId,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      actionType: 'RBAC_UNAUTHORIZED_ATTEMPT',
      targetRef: `PATCH /api/admin/bookings/${req.params.id}/status`,
      statusCode: 403,
      detailMessage: `Chặn USER #${req.user.userId} thay đổi trạng thái đơn hàng.`
    });
    return res.status(403).json({
      success: false,
      code: 'RBAC_FORBIDDEN_STAFF_REQUIRED',
      message: 'Truy cập trái quyền: Khách hàng (USER) không có quyền thay đổi trạng thái vận hành đơn hàng!'
    });
  }
  const { status } = req.body;
  const rawId = req.params.id;
  const numericId = rawId.startsWith('bk-') ? Number(rawId.replace('bk-', '')) : Number(rawId);

  if (!status) {
    return res.status(400).json({ success: false, message: 'Thiếu trạng thái cần cập nhật' });
  }

  let paymentStatus = null;
  let issueQrOnConfirm = false;
  if (['PAID', 'CONFIRMED', 'COMPLETED', 'IN_TOUR'].includes(status)) {
    paymentStatus = 'PAID';
    issueQrOnConfirm = true;
  } else if (['CANCELLED', 'REFUNDED'].includes(status)) {
    paymentStatus = 'REFUNDED';
  } else if (status === 'PENDING_PAYMENT') {
    paymentStatus = 'PENDING';
  }

  let updatedRow = null;

  try {
    const pool = await getDbPool();
    if (pool) {
      const request = pool.request().input('status', status);

      let query = '';
      if (!isNaN(numericId) && numericId > 0) {
        request.input('bookingId', numericId);
        query = `
          UPDATE dbo.bookings 
          SET booking_status = @status, 
              ${paymentStatus ? `payment_status = '${paymentStatus}',` : ''}
              ${
                issueQrOnConfirm
                  ? `qr_ticket_code = COALESCE(qr_ticket_code, 'QR-' + booking_code + '-VERIFIED'),`
                  : `qr_ticket_code = NULL,`
              }
              updated_at = GETDATE()
          OUTPUT INSERTED.*
          WHERE booking_id = @bookingId;
        `;
      } else {
        request.input('bookingCode', rawId);
        query = `
          UPDATE dbo.bookings 
          SET booking_status = @status, 
              ${paymentStatus ? `payment_status = '${paymentStatus}',` : ''}
              ${
                issueQrOnConfirm
                  ? `qr_ticket_code = COALESCE(qr_ticket_code, 'QR-' + booking_code + '-VERIFIED'),`
                  : `qr_ticket_code = NULL,`
              }
              updated_at = GETDATE()
          OUTPUT INSERTED.*
          WHERE booking_code = @bookingCode;
        `;
      }

      const result = await request.query(query);
      if (result.recordset && result.recordset.length > 0) {
        updatedRow = mapDbBookingRow(result.recordset[0]);
      }
    }
  } catch (err) {
    console.error('[PATCH /api/admin/bookings/:id/status] Lỗi SQL Server:', err.message);
  }

  // Cập nhật in-memory
  const bookingInMemory = bookingsData.find((b) => b.id === rawId || b.bookingCode === rawId || b.bookingId === numericId);
  if (bookingInMemory) {
    bookingInMemory.status = status;
    if (paymentStatus) bookingInMemory.paymentStatus = paymentStatus;
  }

  if (updatedRow) {
    const idx = bookingsData.findIndex((b) => b.id === updatedRow.id);
    if (idx !== -1) bookingsData[idx] = updatedRow;
    else bookingsData.unshift(updatedRow);

    void writeAuditLog({
      actorUserId: req.user?.userId,
      actorEmail: req.user?.email || 'admin-portal',
      actorRole: req.user?.role || 'STAFF',
      actionType: 'UPDATE_BOOKING_STATUS',
      targetRef: updatedRow.bookingCode,
      statusCode: 200,
      detailMessage: `Cập nhật trạng thái đơn ${updatedRow.bookingCode} -> ${status} (paymentStatus=${updatedRow.paymentStatus}).`
    });

    return res.json({
      success: true,
      message: `Cập nhật trạng thái đơn sang ${status} thành công trên SQL Server`,
      data: updatedRow
    });
  }

  if (bookingInMemory) {
    return res.json({
      success: true,
      message: `Cập nhật trạng thái đơn sang ${status} thành công`,
      data: bookingInMemory
    });
  }

  return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng' });
});

// ============================================================================
// PHÂN HỆ PHÂN QUYỀN – RBAC QUERIES (read-only, served by index.js)
// Full register/login/forgot/reset handled by /api/auth router above
// ============================================================================

// 12.1. Super Admin: Quản lý danh sách người dùng và cập nhật vai trò RBAC (2.2)
app.get('/api/admin/users', requireAdmin, async (req, res) => {
  try {
    const pool = await getDbPool();
    const result = await pool.request().query(`
      SELECT 
        u.user_id AS userId,
        u.full_name AS fullName,
        u.email,
        u.phone_number AS phone,
        r.role_id AS roleId,
        r.role_name AS role,
        r.description AS roleDescription,
        u.is_active AS isActive,
        u.created_at AS createdAt
      FROM dbo.users u
      INNER JOIN dbo.roles r ON u.role_id = r.role_id
      ORDER BY r.role_id ASC, u.user_id ASC;
    `);
    res.json({ success: true, data: result.recordset });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Lỗi tải danh sách tài khoản: ' + err.message });
  }
});

// Super Admin: Thay đổi vai trò tài khoản (USER <-> STAFF <-> SUPER_ADMIN) - Nghiêm cấm STAFF và USER gọi API này
app.patch('/api/admin/users/:id/role', requireAdmin, async (req, res) => {
  const targetUserId = Number(req.params.id);
  const { role } = req.body;

  const ROLE_NAME_TO_ID = {
    SUPER_ADMIN: 1,
    ADMIN: 1,
    STAFF: 2,
    USER: 3
  };

  const nextRoleId = ROLE_NAME_TO_ID[String(role || '').toUpperCase()];
  if (!targetUserId || !nextRoleId) {
    return res.status(400).json({
      success: false,
      message: 'Mã người dùng hoặc vai trò phân quyền không hợp lệ (Chỉ chấp nhận SUPER_ADMIN, STAFF, USER)'
    });
  }

  if (String(targetUserId) === String(req.user?.userId)) {
    void writeAuditLog({
      actorUserId: req.user?.userId,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      actionType: 'CHANGE_OWN_ROLE_DENIED',
      targetRef: `user-${targetUserId}`,
      statusCode: 403,
      detailMessage: 'Quản trị viên bị chặn tự thay đổi vai trò của chính mình — chỉ được phân quyền cho các tài khoản khác.'
    });
    return res.status(403).json({
      success: false,
      message: 'Quản trị viên không thể tự thay đổi vai trò của chính mình. Chỉ được phân quyền cho các tài khoản khác!'
    });
  }

  try {
    const pool = await getDbPool();
    const result = await pool.request()
      .input('uid', sql.BigInt, targetUserId)
      .input('roleId', sql.Int, nextRoleId)
      .query(`
        UPDATE dbo.users
        SET role_id = @roleId
        OUTPUT INSERTED.user_id, INSERTED.full_name, INSERTED.email, INSERTED.role_id
        WHERE user_id = @uid;
      `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy tài khoản trong SQL Server' });
    }

    const updated = result.recordset[0];
    void writeAuditLog({
      actorUserId: req.user?.userId,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      actionType: 'CHANGE_USER_ROLE',
      targetRef: `user-${updated.user_id} (${updated.email})`,
      statusCode: 200,
      detailMessage: `Chuyển vai trò của "${updated.full_name}" thành ${String(role).toUpperCase()}.`
    });
    return res.json({
      success: true,
      message: `Đã cập nhật vai trò của tài khoản "${updated.full_name}" thành ${String(role).toUpperCase()} trên SQL Server!`,
      data: {
        userId: updated.user_id,
        fullName: updated.full_name,
        email: updated.email,
        role: String(role).toUpperCase()
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Lỗi cập nhật phân quyền: ' + err.message });
  }
});

// Lấy danh sách vai trò hệ thống từ SQL Server
app.get('/api/auth/roles', async (req, res) => {
  try {
    const pool = await getDbPool();
    const result = await pool.request().query(`
      SELECT role_id, role_name, description FROM dbo.roles ORDER BY role_id ASC;
    `);
    res.json({ success: true, data: result.recordset });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// 12. Kiểm tra kết nối SQL Server
app.get('/api/db/health', async (req, res) => {
  try {
    const pool = await getDbPool();
    const result = await pool.request().query(`
      SELECT 
        DB_NAME() AS current_database,
        (SELECT COUNT(*) FROM sys.tables) AS total_tables
    `);
    res.json({
      success: true,
      status: 'CONNECTED',
      database: result.recordset[0].current_database,
      totalTables: result.recordset[0].total_tables,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      status: 'DISCONNECTED',
      error: err.message
    });
  }
});

// ============================================================================
// 14. PHÂN HỆ TUẦN 7: ĐỐI SOÁT VIETQR, SOÁT VÉ QR CHECK-IN, TOUR ĐOÀN B2B,
//     THU HỒI GIỮ CHỖ QUÁ HẠN (AUTO-EXPIRY WORKER) & NHẬT KÝ KIỂM TOÁN AUDIT LOGS
// ============================================================================

// Helper quét và thu hồi giữ chỗ các đơn PENDING_PAYMENT đã quá hạn thanh toán (15 phút)
async function sweepExpiredBookings({
  olderThanMinutes = 15,
  targetBookingCode = null,
  forceExpire = false,
  triggerBy = 'AUTO_WORKER',
  actorUser = null
} = {}) {
  const safeMinutes = Math.max(0, Number(olderThanMinutes) ?? 15);
  const expiredBookings = [];
  let releasedSeats = 0;

  try {
    const pool = await getDbPool();
    if (pool) {
      const reqFind = pool.request().input('mins', sql.Int, safeMinutes);
      let whereClause = `
        booking_status = 'PENDING_PAYMENT'
        AND payment_status IN ('PENDING', 'UNPAID')
        AND (
          (expires_at IS NOT NULL AND expires_at <= GETDATE())
          OR (expires_at IS NULL AND DATEDIFF(MINUTE, created_at, GETDATE()) >= @mins)
        )
      `;

      if (targetBookingCode && forceExpire) {
        reqFind.input('targetCode', sql.VarChar(100), String(targetBookingCode).trim());
        whereClause = `
          booking_code = @targetCode
          AND booking_status = 'PENDING_PAYMENT'
          AND payment_status IN ('PENDING', 'UNPAID', 'AMOUNT_MISMATCH')
        `;
      } else if (safeMinutes === 0 && forceExpire) {
        whereClause = `
          booking_status = 'PENDING_PAYMENT'
          AND payment_status IN ('PENDING', 'UNPAID')
        `;
      }

      const candidates = await reqFind.query(`
        SELECT * FROM dbo.bookings
        WHERE ${whereClause}
        ORDER BY created_at ASC;
      `);

      for (const row of candidates.recordset) {
        const mapped = mapDbBookingRow(row);
        const seats = (mapped.numAdults || 0) + (mapped.numChildren || 0);
        const upd = await pool.request()
          .input('id', sql.BigInt, mapped.bookingId)
          .query(`
            UPDATE dbo.bookings
            SET booking_status = 'EXPIRED',
                payment_status = 'EXPIRED',
                qr_ticket_code = NULL,
                updated_at = GETDATE()
            WHERE booking_id = @id AND booking_status = 'PENDING_PAYMENT';
          `);

        if (upd.rowsAffected[0] > 0) {
          await releaseScheduleSlots(pool, mapped.tourId, mapped.scheduleId, seats);
          releasedSeats += seats;

          const expTxId = `EXPIRE-${mapped.bookingCode}-${Date.now().toString().slice(-5)}`;
          const noteMsg = `Thu hồi giữ chỗ tự động (${triggerBy}): Quá hạn thanh toán 15 phút, đã hoàn trả ${seats} chỗ trống.`;

          await pool.request()
            .input('txId', sql.VarChar(120), expTxId)
            .input('bookingId', sql.BigInt, mapped.bookingId || null)
            .input('code', sql.VarChar(100), mapped.bookingCode)
            .input('expected', sql.Decimal(18, 2), mapped.finalAmount)
            .input('paid', sql.Decimal(18, 2), 0)
            .input('content', sql.NVarChar(255), `TWMPAY ${mapped.bookingCode}`)
            .input('bank', sql.VarChar(50), 'SYSTEM')
            .input('acc', sql.VarChar(50), 'AUTO-EXPIRY')
            .input('status', sql.VarChar(40), 'EXPIRED')
            .input('note', sql.NVarChar(500), noteMsg)
            .query(`
              INSERT INTO dbo.payment_transactions (
                gateway_tx_id, booking_id, booking_code, expected_amount, paid_amount,
                transfer_content, bank_code, account_number, tx_status, note
              )
              VALUES (
                @txId, @bookingId, @code, @expected, @paid,
                @content, @bank, @acc, @status, @note
              );
            `).catch(() => {});

          await pool.request()
            .input('userId', sql.VarChar(100), String(mapped.userId || '3'))
            .input('type', sql.VarChar(50), 'BOOKING_EXPIRED')
            .input('channel', sql.VarChar(20), 'IN_APP')
            .input('title', sql.NVarChar(200), `⏳ Đơn #${mapped.bookingCode} đã hết hạn giữ chỗ`)
            .input(
              'message',
              sql.NVarChar(sql.MAX),
              `Đơn đặt tour "${mapped.tourTitle}" đã quá thời hạn thanh toán 15 phút và được tự động giải phóng ${seats} chỗ. Bạn có thể đặt lại bất cứ lúc nào.`
            )
            .input('dataPayload', sql.NVarChar(sql.MAX), JSON.stringify({ bookingCode: mapped.bookingCode }))
            .query(`
              INSERT INTO dbo.notifications (user_id, type, channel, title, message, data_payload, is_read, created_at)
              VALUES (@userId, @type, @channel, @title, @message, @dataPayload, 0, GETDATE());
            `).catch(() => {});

          const memIdx = bookingsData.findIndex((b) => b.bookingCode === mapped.bookingCode);
          if (memIdx !== -1) {
            bookingsData[memIdx].status = 'EXPIRED';
            bookingsData[memIdx].paymentStatus = 'EXPIRED';
            bookingsData[memIdx].qrCodeToken = null;
          }
          expiredBookings.push({
            bookingCode: mapped.bookingCode,
            tourTitle: mapped.tourTitle,
            releasedSeats: seats
          });
        }
      }
    }
  } catch (err) {
    console.error('[Auto-Expiry Worker] Lỗi quét đơn quá hạn:', err.message);
  }

  if (expiredBookings.length > 0 || actorUser) {
    void writeAuditLog({
      actorUserId: actorUser?.userId || null,
      actorEmail: actorUser?.email || 'AutoExpiryWorker',
      actorRole: actorUser?.role || 'SYSTEM',
      actionType: 'SWEEP_EXPIRED_BOOKINGS',
      targetRef: targetBookingCode || 'dbo.bookings',
      statusCode: 200,
      detailMessage: `Quét đơn quá hạn (${triggerBy}): Thu hồi ${expiredBookings.length} đơn, giải phóng ${releasedSeats} ghế trống.`
    });
  }

  return { expiredCount: expiredBookings.length, releasedSeats, expiredBookings };
}

// 7.1. Admin / Staff: Lấy danh sách giao dịch đối soát VietQR & các đơn lệch tiền
app.get('/api/admin/payments/transactions', requireStaffOrAdmin, async (req, res) => {
  const { status = 'ALL', q = '' } = req.query;
  try {
    const pool = await getDbPool();
    const txRes = await pool.request().query(`
      SELECT
        t.transaction_id AS transactionId,
        t.gateway_tx_id AS gatewayTxId,
        t.booking_id AS bookingId,
        t.booking_code AS bookingCode,
        t.expected_amount AS expectedAmount,
        t.paid_amount AS paidAmount,
        t.transfer_content AS transferContent,
        t.bank_code AS bankCode,
        t.account_number AS accountNumber,
        t.tx_status AS txStatus,
        t.note,
        t.created_at AS createdAt,
        b.booking_status AS bookingStatus,
        b.payment_status AS bookingPaymentStatus,
        b.contact_name AS contactName,
        b.tour_title AS tourTitle
      FROM dbo.payment_transactions t
      LEFT JOIN dbo.bookings b ON t.booking_code = b.booking_code
      ORDER BY t.created_at DESC, t.transaction_id DESC;
    `);

    const allTx = txRes.recordset.map((r) => ({
      ...r,
      expectedAmount: Number(r.expectedAmount || 0),
      paidAmount: Number(r.paidAmount || 0)
    }));

    const mismatchRes = await pool.request().query(`
      SELECT b.*,
        ISNULL((
          SELECT SUM(pt.paid_amount)
          FROM dbo.payment_transactions pt
          WHERE pt.booking_code = b.booking_code AND pt.tx_status IN ('AMOUNT_MISMATCH', 'SUCCESS')
        ), 0) AS already_paid_amount
      FROM dbo.bookings b
      WHERE b.payment_status = 'AMOUNT_MISMATCH'
         OR (b.booking_status = 'PENDING_PAYMENT' AND b.payment_status IN ('PENDING', 'AMOUNT_MISMATCH'))
      ORDER BY b.created_at DESC;
    `);

    const mismatchBookings = mismatchRes.recordset.map((row) => {
      const mapped = mapDbBookingRow(row);
      const alreadyPaid = Number(row.already_paid_amount || 0);
      return {
        ...mapped,
        alreadyPaidAmount: alreadyPaid,
        shortfallAmount: Math.max(0, mapped.finalAmount - alreadyPaid)
      };
    });

    const summary = {
      totalTransactions: allTx.length,
      totalVerifiedAmount: allTx
        .filter((t) => t.txStatus === 'SUCCESS')
        .reduce((sum, t) => sum + Number(t.paidAmount || 0), 0),
      successCount: allTx.filter((t) => t.txStatus === 'SUCCESS').length,
      mismatchCount: allTx.filter((t) => t.txStatus === 'AMOUNT_MISMATCH').length,
      duplicateCount: allTx.filter((t) => t.txStatus === 'DUPLICATE').length,
      expiredCount: allTx.filter((t) => t.txStatus === 'EXPIRED' || t.txStatus === 'FAILED').length,
      pendingMismatchBookingsCount: mismatchBookings.filter((b) => b.paymentStatus === 'AMOUNT_MISMATCH').length
    };

    const filtered = allTx.filter((t) => {
      if (status && status !== 'ALL' && t.txStatus !== status) return false;
      if (q && String(q).trim()) {
        const kw = String(q).toLowerCase().trim();
        return (
          t.bookingCode?.toLowerCase().includes(kw) ||
          t.gatewayTxId?.toLowerCase().includes(kw) ||
          t.contactName?.toLowerCase().includes(kw) ||
          t.note?.toLowerCase().includes(kw)
        );
      }
      return true;
    });

    return res.json({
      success: true,
      data: {
        transactions: filtered,
        mismatchBookings,
        summary
      }
    });
  } catch (err) {
    console.error('[GET /api/admin/payments/transactions] Lỗi:', err.message);
    return res.status(500).json({ success: false, message: 'Lỗi tải lịch sử giao dịch VietQR: ' + err.message });
  }
});

// 7.1. Admin / Staff: Xác nhận thu bổ sung & cân đối công nợ đơn AMOUNT_MISMATCH / PENDING_PAYMENT
app.post('/api/admin/payments/:bookingCode/reconcile', requireStaffOrAdmin, async (req, res) => {
  const { bookingCode } = req.params;
  const { supplementaryAmount, note = '' } = req.body || {};

  try {
    const pool = await getDbPool();
    const bkRes = await pool.request()
      .input('code', sql.VarChar(100), bookingCode)
      .query('SELECT TOP 1 * FROM dbo.bookings WHERE booking_code = @code;');

    if (bkRes.recordset.length === 0) {
      return res.status(404).json({ success: false, message: `Không tìm thấy đơn hàng ${bookingCode}` });
    }

    const booking = mapDbBookingRow(bkRes.recordset[0]);
    if (booking.paymentStatus === 'PAID' && booking.qrCodeToken) {
      return res.status(400).json({
        success: false,
        code: 'ALREADY_PAID',
        message: `Đơn ${booking.bookingCode} đã thanh toán đủ và đã cấp vé QR trước đó.`
      });
    }

    const prevPaidRes = await pool.request()
      .input('code', sql.VarChar(100), booking.bookingCode)
      .query(`
        SELECT ISNULL(SUM(paid_amount), 0) AS sum_paid
        FROM dbo.payment_transactions
        WHERE booking_code = @code AND tx_status IN ('AMOUNT_MISMATCH', 'SUCCESS');
      `);
    const prevPaid = Number(prevPaidRes.recordset[0]?.sum_paid || 0);
    const expectedAmt = Number(booking.finalAmount || 0);
    const missingAmt = Math.max(0, expectedAmt - prevPaid);
    const collectedAmt =
      supplementaryAmount !== undefined && supplementaryAmount !== null && Number(supplementaryAmount) > 0
        ? Number(supplementaryAmount)
        : (missingAmt > 0 ? missingAmt : expectedAmt);

    const reconcileTxId = `RECON-${booking.bookingCode.slice(-4)}-${Date.now().toString().slice(-6)}`;
    const verifiedQrTicket = `QR-${booking.bookingCode}-VERIFIED-${reconcileTxId.slice(-6).toUpperCase()}`;
    const reconcileNote =
      note?.trim() ||
      `Đối soát thu bổ sung bởi ${req.user.email} (${collectedAmt.toLocaleString('vi-VN')} đ; tổng đã nhận ${(prevPaid + collectedAmt).toLocaleString('vi-VN')} / ${expectedAmt.toLocaleString('vi-VN')} đ). Đã mở khóa vé QR.`;

    const updRes = await pool.request()
      .input('code', sql.VarChar(100), booking.bookingCode)
      .input('qr', sql.VarChar(150), verifiedQrTicket)
      .query(`
        UPDATE dbo.bookings
        SET booking_status = 'CONFIRMED',
            payment_status = 'PAID',
            qr_ticket_code = @qr,
            updated_at = GETDATE()
        OUTPUT INSERTED.*
        WHERE booking_code = @code;
      `);

    const updatedBooking = mapDbBookingRow(updRes.recordset[0]);

    await pool.request()
      .input('txId', sql.VarChar(120), reconcileTxId)
      .input('bookingId', sql.BigInt, updatedBooking.bookingId || null)
      .input('code', sql.VarChar(100), updatedBooking.bookingCode)
      .input('expected', sql.Decimal(18, 2), expectedAmt)
      .input('paid', sql.Decimal(18, 2), collectedAmt)
      .input('content', sql.NVarChar(255), `RECONCILE ${updatedBooking.bookingCode}`)
      .input('bank', sql.VarChar(50), 'MANUAL_STAFF')
      .input('acc', sql.VarChar(50), req.user.email)
      .input('status', sql.VarChar(40), 'SUCCESS')
      .input('note', sql.NVarChar(500), reconcileNote)
      .input('raw', sql.NVarChar(sql.MAX), JSON.stringify({ reconciledBy: req.user.email, prevPaid, collectedAmt }))
      .query(`
        INSERT INTO dbo.payment_transactions (
          gateway_tx_id, booking_id, booking_code, expected_amount, paid_amount,
          transfer_content, bank_code, account_number, tx_status, note, raw_payload
        )
        VALUES (
          @txId, @bookingId, @code, @expected, @paid,
          @content, @bank, @acc, @status, @note, @raw
        );
      `);

    await pool.request()
      .input('userId', sql.VarChar(100), String(updatedBooking.userId || '3'))
      .input('type', sql.VarChar(50), 'TICKET_ISSUED')
      .input('channel', sql.VarChar(20), 'ZALO')
      .input('title', sql.NVarChar(200), `🎫 Đã đối soát công nợ & Cấp vé QR #${updatedBooking.bookingCode}`)
      .input(
        'message',
        sql.NVarChar(sql.MAX),
        `Nhân viên ${req.user.email} đã xác nhận thu bổ sung ${collectedAmt.toLocaleString('vi-VN')} đ cho đơn #${updatedBooking.bookingCode}. Vé điện tử QR đã được mở khóa: ${verifiedQrTicket}.`
      )
      .input('dataPayload', sql.NVarChar(sql.MAX), JSON.stringify({ bookingCode: updatedBooking.bookingCode, qrTicketCode: verifiedQrTicket }))
      .query(`
        INSERT INTO dbo.notifications (user_id, type, channel, title, message, data_payload, is_read, created_at)
        VALUES (@userId, @type, @channel, @title, @message, @dataPayload, 0, GETDATE());
      `).catch(() => {});

    const memIdx = bookingsData.findIndex((b) => b.bookingCode === updatedBooking.bookingCode);
    if (memIdx !== -1) bookingsData[memIdx] = updatedBooking;
    else bookingsData.unshift(updatedBooking);

    void writeAuditLog({
      actorUserId: req.user?.userId,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      actionType: 'RECONCILE_PAYMENT',
      targetRef: updatedBooking.bookingCode,
      statusCode: 200,
      detailMessage: reconcileNote
    });

    return res.json({
      success: true,
      code: 'PAYMENT_RECONCILED',
      message: reconcileNote,
      data: updatedBooking
    });
  } catch (err) {
    console.error('[POST /api/admin/payments/:bookingCode/reconcile] Lỗi:', err.message);
    return res.status(500).json({ success: false, message: 'Lỗi đối soát công nợ: ' + err.message });
  }
});

// 7.2. Admin / Staff: Soát vé & Check-in QR tại điểm khởi hành (QR Gatekeeper - 4 bước bảo mật)
app.post('/api/admin/tickets/verify-checkin', requireStaffOrAdmin, async (req, res) => {
  const rawInput = String(req.body?.qrCodeToken || req.body?.bookingCode || '').trim();
  if (!rawInput) {
    return res.status(400).json({
      success: false,
      code: 'MISSING_QR_CODE',
      message: 'Vui lòng nhập hoặc quét mã vé điện tử QR (VD: QR-TWM-... hoặc TWM-...).'
    });
  }

  try {
    const pool = await getDbPool();
    // Bước 1: Tìm đơn đặt tour theo mã vé QR hoặc mã đơn
    let bkRes = await pool.request()
      .input('token', sql.NVarChar(200), rawInput)
      .query(`
        SELECT TOP 1 * FROM dbo.bookings
        WHERE qr_ticket_code = @token OR booking_code = @token;
      `);

    if (bkRes.recordset.length === 0) {
      const codeMatch = rawInput.match(/TWM-\d{8}-\d{3,6}/i);
      if (codeMatch) {
        bkRes = await pool.request()
          .input('code', sql.VarChar(100), codeMatch[0].toUpperCase())
          .query('SELECT TOP 1 * FROM dbo.bookings WHERE booking_code = @code;');
      }
    }

    if (bkRes.recordset.length === 0) {
      void writeAuditLog({
        actorUserId: req.user?.userId,
        actorEmail: req.user?.email,
        actorRole: req.user?.role,
        actionType: 'VERIFY_QR_CHECKIN_FAILED',
        targetRef: rawInput,
        statusCode: 404,
        detailMessage: `Check-in thất bại: Không tìm thấy mã vé QR "${rawInput}" trong SQL Server.`
      });
      return res.status(404).json({
        success: false,
        code: 'TICKET_NOT_FOUND',
        message: 'KHÔNG TÌM THẤY VÉ: Mã QR không tồn tại trong hệ thống Travel With Me!'
      });
    }

    const booking = mapDbBookingRow(bkRes.recordset[0]);
    const rawRow = bkRes.recordset[0];

    // Bước 3 trước / đồng thời: Kiểm tra hủy hoặc quá hạn
    if (['CANCELLED', 'REFUNDED', 'EXPIRED', 'PAYMENT_FAILED'].includes(booking.status)) {
      void writeAuditLog({
        actorUserId: req.user?.userId,
        actorEmail: req.user?.email,
        actorRole: req.user?.role,
        actionType: 'VERIFY_QR_CHECKIN_FAILED',
        targetRef: booking.bookingCode,
        statusCode: 400,
        detailMessage: `Từ chối Check-in đơn ${booking.bookingCode} vì trạng thái hiện tại là ${booking.status}.`
      });
      return res.status(400).json({
        success: false,
        code: 'TICKET_CANCELLED_OR_EXPIRED',
        message: `VÉ ĐÃ HỦY HOẶC QUÁ HẠN (${booking.status}): Không hợp lệ để check-in lên xe/tàu!`,
        data: booking
      });
    }

    // Bước 2: Kiểm tra đơn hàng đã thanh toán hợp lệ chưa
    if (booking.paymentStatus !== 'PAID' || !rawRow.qr_ticket_code) {
      void writeAuditLog({
        actorUserId: req.user?.userId,
        actorEmail: req.user?.email,
        actorRole: req.user?.role,
        actionType: 'VERIFY_QR_CHECKIN_FAILED',
        targetRef: booking.bookingCode,
        statusCode: 403,
        detailMessage: `Từ chối Check-in đơn ${booking.bookingCode}: VÉ CHƯA THANH TOÁN (paymentStatus=${booking.paymentStatus}).`
      });
      return res.status(403).json({
        success: false,
        code: 'TICKET_UNPAID_OR_INVALID',
        message: `VÉ CHƯA THANH TOÁN / KHÔNG HỢP LỆ (Trạng thái thanh toán: ${booking.paymentStatus}). Vui lòng đối soát VietQR trước khi check-in!`,
        data: booking
      });
    }

    // Chống vé QR giả mạo nếu nhân viên quét chuỗi bắt đầu bằng QR- nhưng không khớp chữ ký trong SQL
    if (rawInput.toUpperCase().startsWith('QR-') && rawInput !== rawRow.qr_ticket_code) {
      void writeAuditLog({
        actorUserId: req.user?.userId,
        actorEmail: req.user?.email,
        actorRole: req.user?.role,
        actionType: 'VERIFY_QR_CHECKIN_FAILED',
        targetRef: booking.bookingCode,
        statusCode: 403,
        detailMessage: `Từ chối Check-in đơn ${booking.bookingCode}: Mã QR giả mạo hoặc không khớp (${rawInput}).`
      });
      return res.status(403).json({
        success: false,
        code: 'INVALID_QR_SIGNATURE',
        message: 'CẢNH BÁO VÉ GIẢ MẠO: Chuỗi mã QR không khớp với chữ ký xác thực trong SQL Server!'
      });
    }

    // Bước 4: Chống check-in lặp lại
    if (booking.status === 'IN_TOUR' || booking.status === 'COMPLETED') {
      return res.status(409).json({
        success: false,
        code: 'ALREADY_CHECKED_IN',
        message: `VÉ ĐÃ CHECK-IN TRƯỚC ĐÓ (${booking.status}): Hệ thống chặn sử dụng lại 1 vé QR cho nhiều lượt!`,
        data: booking
      });
    }

    // Hợp lệ -> Cập nhật sang IN_TOUR & lưu thông tin người soát vé
    const updRes = await pool.request()
      .input('code', sql.VarChar(100), booking.bookingCode)
      .input('staff', sql.NVarChar(150), req.user?.email || 'staff@travelwithme.vn')
      .query(`
        UPDATE dbo.bookings
        SET booking_status = 'IN_TOUR',
            checked_in_at = GETDATE(),
            checked_in_by = @staff,
            updated_at = GETDATE()
        OUTPUT INSERTED.*
        WHERE booking_code = @code;
      `);

    const checkedInBooking = mapDbBookingRow(updRes.recordset[0]);
    const memIdx = bookingsData.findIndex((b) => b.bookingCode === checkedInBooking.bookingCode);
    if (memIdx !== -1) bookingsData[memIdx] = checkedInBooking;

    await pool.request()
      .input('userId', sql.VarChar(100), String(checkedInBooking.userId || '3'))
      .input('type', sql.VarChar(50), 'TRIP_CHECKIN_SUCCESS')
      .input('channel', sql.VarChar(20), 'IN_APP')
      .input('title', sql.NVarChar(200), `🚌 Check-in thành công! Chúc bạn có chuyến đi tuyệt vời`)
      .input(
        'message',
        sql.NVarChar(sql.MAX),
        `Vé #${checkedInBooking.bookingCode} cho hành trình "${checkedInBooking.tourTitle}" đã được soát vé hợp lệ lúc khởi hành bởi ${req.user.email}.`
      )
      .input('dataPayload', sql.NVarChar(sql.MAX), JSON.stringify({ bookingCode: checkedInBooking.bookingCode }))
      .query(`
        INSERT INTO dbo.notifications (user_id, type, channel, title, message, data_payload, is_read, created_at)
        VALUES (@userId, @type, @channel, @title, @message, @dataPayload, 0, GETDATE());
      `).catch(() => {});

    void writeAuditLog({
      actorUserId: req.user?.userId,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      actionType: 'VERIFY_QR_CHECKIN',
      targetRef: checkedInBooking.bookingCode,
      statusCode: 200,
      detailMessage: `Check-in QR hợp lệ cho ${checkedInBooking.totalPassengers} hành khách (${checkedInBooking.contactName}). Chuyển trạng thái -> IN_TOUR.`
    });

    return res.json({
      success: true,
      code: 'CHECKIN_VERIFIED',
      message: `Check-in hợp lệ! Đã xác nhận ${checkedInBooking.totalPassengers} hành khách lên đoàn (Trạng thái: IN_TOUR).`,
      data: checkedInBooking
    });
  } catch (err) {
    console.error('[POST /api/admin/tickets/verify-checkin] Lỗi:', err.message);
    return res.status(500).json({ success: false, message: 'Lỗi soát vé QR: ' + err.message });
  }
});

// 7.4. Admin / Staff: Kích hoạt quét và thu hồi chỗ trống các đơn quá hạn giữ chỗ 15 phút
app.post('/api/admin/bookings/sweep-expired', requireStaffOrAdmin, async (req, res) => {
  const { olderThanMinutes = 15, bookingCode = null, forceExpire = false } = req.body || {};
  const result = await sweepExpiredBookings({
    olderThanMinutes,
    targetBookingCode: bookingCode,
    forceExpire: Boolean(forceExpire),
    triggerBy: 'MANUAL_STAFF',
    actorUser: req.user
  });
  return res.json({
    success: true,
    message:
      result.expiredCount > 0
        ? `Đã thu hồi ${result.expiredCount} đơn quá hạn và hoàn trả ${result.releasedSeats} chỗ trống!`
        : 'Hiện không có đơn chờ thanh toán nào quá hạn 15 phút.',
    data: result
  });
});

// 7.3. Công khai / USER: Gửi yêu cầu Thiết kế Tour Đoàn, Teambuilding & Gala Dinner (B2B/MICE)
app.post('/api/custom-tours', optionalAuth, async (req, res) => {
  const {
    contactName,
    fullName,
    contactPhone,
    phone,
    destination = '',
    guestCount,
    guests,
    departureDate = '',
    estimatedBudget,
    budget,
    specialRequirements,
    notes,
    userId
  } = req.body || {};

  const finalName = String(contactName || fullName || '').trim();
  const finalPhone = String(contactPhone || phone || '').trim();
  const finalGuests = String(guestCount || guests || '').trim();
  const finalBudget = String(estimatedBudget || budget || '').trim();
  const finalNotes = String(specialRequirements || notes || '').trim();
  const effectiveUserId = req.user?.userId || (userId ? Number(userId) || null : null);

  if (!finalName || !finalPhone) {
    return res.status(400).json({
      success: false,
      message: 'Vui lòng nhập đầy đủ Họ tên / Đơn vị và Số điện thoại liên hệ!'
    });
  }

  const requestCode = `REQ-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;

  try {
    const pool = await getDbPool();
    const ins = await pool.request()
      .input('requestCode', sql.VarChar(50), requestCode)
      .input('userId', sql.BigInt, effectiveUserId)
      .input('contactName', sql.NVarChar(150), finalName)
      .input('contactPhone', sql.VarChar(30), finalPhone)
      .input('destination', sql.NVarChar(150), destination || null)
      .input('guestCount', sql.NVarChar(50), finalGuests || null)
      .input('departureDate', sql.VarChar(40), departureDate || null)
      .input('estimatedBudget', sql.NVarChar(100), finalBudget || null)
      .input('specialRequirements', sql.NVarChar(sql.MAX), finalNotes || null)
      .query(`
        INSERT INTO dbo.custom_tour_requests (
          request_code, user_id, contact_name, contact_phone, destination,
          guest_count, departure_date, estimated_budget, special_requirements, request_status
        )
        OUTPUT INSERTED.*
        VALUES (
          @requestCode, @userId, @contactName, @contactPhone, @destination,
          @guestCount, @departureDate, @estimatedBudget, @specialRequirements, 'NEW'
        );
      `);

    const row = ins.recordset[0];

    if (effectiveUserId) {
      await pool.request()
        .input('userId', sql.VarChar(100), String(effectiveUserId))
        .input('type', sql.VarChar(50), 'CUSTOM_TOUR_REQUEST')
        .input('channel', sql.VarChar(20), 'IN_APP')
        .input('title', sql.NVarChar(200), `📋 Đã tiếp nhận yêu cầu Tour Đoàn #${requestCode}`)
        .input(
          'message',
          sql.NVarChar(sql.MAX),
          `Travel With Me đã nhận yêu cầu thiết kế tour đoàn của "${finalName}" (${destination || 'Theo yêu cầu'}). Chuyên viên B2B sẽ liên hệ SĐT ${finalPhone} trong 30 phút!`
        )
        .input('dataPayload', sql.NVarChar(sql.MAX), JSON.stringify({ requestCode }))
        .query(`
          INSERT INTO dbo.notifications (user_id, type, channel, title, message, data_payload, is_read, created_at)
          VALUES (@userId, @type, @channel, @title, @message, @dataPayload, 0, GETDATE());
        `).catch(() => {});
    }

    return res.status(201).json({
      success: true,
      message: `Đã ghi nhận yêu cầu thiết kế tour đoàn #${requestCode}! Chuyên viên sẽ liên hệ tư vấn trong 30 phút.`,
      data: {
        requestId: row.request_id,
        requestCode: row.request_code,
        contactName: row.contact_name,
        contactPhone: row.contact_phone,
        destination: row.destination,
        guestCount: row.guest_count,
        departureDate: row.departure_date,
        estimatedBudget: row.estimated_budget,
        specialRequirements: row.special_requirements,
        requestStatus: row.request_status,
        createdAt: row.created_at
      }
    });
  } catch (err) {
    console.error('[POST /api/custom-tours] Lỗi:', err.message);
    return res.status(500).json({ success: false, message: 'Không thể lưu yêu cầu tour đoàn: ' + err.message });
  }
});

// 7.3. Admin / Staff: Xem danh sách yêu cầu Tour Đoàn B2B/MICE
app.get('/api/admin/custom-tours', requireStaffOrAdmin, async (req, res) => {
  try {
    const pool = await getDbPool();
    const result = await pool.request().query(`
      SELECT
        request_id AS requestId,
        request_code AS requestCode,
        user_id AS userId,
        contact_name AS contactName,
        contact_phone AS contactPhone,
        destination,
        guest_count AS guestCount,
        departure_date AS departureDate,
        estimated_budget AS estimatedBudget,
        special_requirements AS specialRequirements,
        request_status AS requestStatus,
        staff_notes AS staffNotes,
        handled_by AS handledBy,
        created_at AS createdAt,
        updated_at AS updatedAt
      FROM dbo.custom_tour_requests
      ORDER BY created_at DESC, request_id DESC;
    `);
    return res.json({ success: true, data: result.recordset });
  } catch (err) {
    console.error('[GET /api/admin/custom-tours] Lỗi:', err.message);
    return res.status(500).json({ success: false, message: 'Lỗi tải danh sách yêu cầu tour đoàn: ' + err.message });
  }
});

// 7.3. Admin / Staff: Cập nhật trạng thái & báo giá cho yêu cầu Tour Đoàn
app.patch('/api/admin/custom-tours/:id/status', requireStaffOrAdmin, async (req, res) => {
  const rawId = req.params.id;
  const { requestStatus, status, staffNotes } = req.body || {};
  const nextStatus = String(requestStatus || status || '').toUpperCase();
  const allowed = ['NEW', 'CONTACTED', 'QUOTED', 'CONFIRMED', 'CANCELLED'];

  if (!allowed.includes(nextStatus)) {
    return res.status(400).json({
      success: false,
      message: 'Trạng thái không hợp lệ (Chỉ chấp nhận NEW, CONTACTED, QUOTED, CONFIRMED, CANCELLED)'
    });
  }

  try {
    const pool = await getDbPool();
    const numericId = Number(rawId);
    const request = pool.request()
      .input('status', sql.VarChar(30), nextStatus)
      .input('notes', sql.NVarChar(sql.MAX), staffNotes !== undefined ? String(staffNotes) : null)
      .input('handledBy', sql.BigInt, req.user?.userId ? Number(req.user.userId) : null);

    let whereSql = 'request_code = @code';
    if (!Number.isNaN(numericId) && numericId > 0) {
      request.input('reqId', sql.BigInt, numericId);
      whereSql = 'request_id = @reqId';
    } else {
      request.input('code', sql.VarChar(50), String(rawId));
    }

    const result = await request.query(`
      UPDATE dbo.custom_tour_requests
      SET request_status = @status,
          staff_notes = COALESCE(@notes, staff_notes),
          handled_by = COALESCE(@handledBy, handled_by),
          updated_at = GETDATE()
      OUTPUT INSERTED.*
      WHERE ${whereSql};
    `);

    if (result.recordset.length === 0) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy yêu cầu tour đoàn' });
    }

    const row = result.recordset[0];
    void writeAuditLog({
      actorUserId: req.user?.userId,
      actorEmail: req.user?.email,
      actorRole: req.user?.role,
      actionType: 'UPDATE_CUSTOM_TOUR_STATUS',
      targetRef: row.request_code,
      statusCode: 200,
      detailMessage: `Cập nhật yêu cầu Tour Đoàn ${row.request_code} -> ${nextStatus}.`
    });

    return res.json({
      success: true,
      message: `Đã cập nhật trạng thái yêu cầu #${row.request_code} sang ${nextStatus}!`,
      data: {
        requestId: row.request_id,
        requestCode: row.request_code,
        contactName: row.contact_name,
        contactPhone: row.contact_phone,
        destination: row.destination,
        guestCount: row.guest_count,
        departureDate: row.departure_date,
        estimatedBudget: row.estimated_budget,
        specialRequirements: row.special_requirements,
        requestStatus: row.request_status,
        staffNotes: row.staff_notes,
        updatedAt: row.updated_at
      }
    });
  } catch (err) {
    console.error('[PATCH /api/admin/custom-tours/:id/status] Lỗi:', err.message);
    return res.status(500).json({ success: false, message: 'Lỗi cập nhật yêu cầu tour đoàn: ' + err.message });
  }
});

// 7.6. Chỉ SUPER_ADMIN: Truy xuất Nhật ký Kiểm toán Bảo mật & Lịch sử Thao tác (Audit Logs)
app.get('/api/admin/audit-logs', requireAdmin, async (req, res) => {
  const { actionType = 'ALL', q = '', limit = 100 } = req.query;
  const logs = await readAuditLogs({ actionType, q, limit });
  const summary = {
    totalLogs: logs.length,
    blockedCount: logs.filter((l) => Number(l.statusCode) === 403 || l.actionType?.includes('BLOCKED') || l.actionType?.includes('UNAUTHORIZED')).length,
    roleChangeCount: logs.filter((l) => l.actionType === 'CHANGE_USER_ROLE').length,
    opsCount: logs.filter((l) => Number(l.statusCode) === 200).length
  };
  return res.json({
    success: true,
    data: {
      logs,
      summary
    }
  });
});

// Khởi động tiến trình nền tự động thu hồi giữ chỗ đơn quá hạn mỗi 60 giây
const autoExpiryTimer = setInterval(() => {
  void sweepExpiredBookings({ olderThanMinutes: 15, triggerBy: 'AUTO_WORKER' });
}, 60 * 1000);
if (typeof autoExpiryTimer.unref === 'function') {
  autoExpiryTimer.unref();
}

app.listen(PORT, async () => {
  console.log(`[Travel With Me API] Server running at http://localhost:${PORT} (Dual-stack IPv4/IPv6 & LAN :${PORT})`);
  try {
    const pool = await getDbPool();
    console.log('[Travel With Me API] ✅ Đã kết nối thành công với Microsoft SQL Server (Database: TravelWithMe)!');
  } catch (err) {
    console.warn('[Travel With Me API] ⚠️ Chưa thể kết nối SQL Server:', err.message);
  }
});
