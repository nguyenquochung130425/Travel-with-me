import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Users, ShoppingBag, AlertTriangle, Download,
  CheckCircle, Search, Filter, ShieldCheck, Tag, ArrowUpRight,
  Plus, Pencil, Trash2, RefreshCw, Eye, Calendar,
  CreditCard, Check, Copy, X, BarChart3, Compass,
  DollarSign, Activity, Star, MessageSquare, Zap, EyeOff,
  CornerDownRight, QrCode, FileSpreadsheet, Printer, ShieldAlert,
  Building2, TimerReset, BadgeCheck
} from 'lucide-react';
import { AdminTourForm } from './AdminTourForm';

async function fetchAdminSnapshot(isTourAdmin) {
  const token = localStorage.getItem('twm_token') || '';
  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};
  const requests = [
    fetch('/api/admin/bookings', { headers: authHeaders }).then((r) => r.json()).catch(() => ({})),
    isTourAdmin
      ? fetch('/api/admin/dashboard', { headers: authHeaders }).then((r) => r.json()).catch(() => ({}))
      : Promise.resolve({}),
    fetch('/api/admin/reviews', { headers: authHeaders }).then((r) => r.json()).catch(() => ({})),
    fetch('/api/cache/stats', { headers: authHeaders }).then((r) => r.json()).catch(() => ({})),
    isTourAdmin
      ? fetch('/api/admin/users', { headers: authHeaders }).then((r) => r.json()).catch(() => ({}))
      : Promise.resolve({}),
    fetch('/api/admin/payments/transactions', { headers: authHeaders }).then((r) => r.json()).catch(() => ({})),
    fetch('/api/admin/custom-tours', { headers: authHeaders }).then((r) => r.json()).catch(() => ({})),
    isTourAdmin
      ? fetch('/api/admin/audit-logs', { headers: authHeaders }).then((r) => r.json()).catch(() => ({}))
      : Promise.resolve({}),
    fetch('/api/admin/coupons', { headers: authHeaders }).then((r) => r.json()).catch(() => ({}))
  ];
  return Promise.all(requests);
}

export function AdminDashboard({
  tours = [],
  managedTours = [],
  bookings = [],
  coupons = [],
  onUpdateBookingStatus,
  isTourAdmin,
  onCreateTour,
  onUpdateTour,
  onDeleteTour,
  onRefreshTours,
  revenueChart,
  dashboardSummary
}) {
  const [activeTab, setActiveTab] = useState('bookings'); // 'bookings' | 'tours' | 'inventory' | 'coupons'
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editingTour, setEditingTour] = useState(null);
  const [showTourForm, setShowTourForm] = useState(false);
  const [tourActionError, setTourActionError] = useState('');
  const [selectedBookingDetail, setSelectedBookingDetail] = useState(null);
  const [copiedCode, setCopiedCode] = useState(null);

  // Dữ liệu nội bộ tự đồng bộ trực tiếp từ SQL Server
  const [localBookings, setLocalBookings] = useState([]);
  const [hasLoadedBookings, setHasLoadedBookings] = useState(false);
  const [localDashboard, setLocalDashboard] = useState(null);
  const [localChart, setLocalChart] = useState([]);
  const [adminCoupons, setAdminCoupons] = useState([]);
  const [hasLoadedCoupons, setHasLoadedCoupons] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Form tạo mã giảm giá (Coupons CRUD)
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    discountType: 'PERCENTAGE',
    discountValue: '10',
    minOrder: '0',
    maxDiscount: '1000000',
    usageLimit: '200',
    endDate: '2027-12-31'
  });
  const [couponSubmitting, setCouponSubmitting] = useState(false);
  const [updatingScheduleId, setUpdatingScheduleId] = useState('');
  const [scheduleCapDraft, setScheduleCapDraft] = useState({});

  // Phân hệ Đánh giá & Kiểm duyệt (Review Moderation)
  const [adminReviews, setAdminReviews] = useState([]);
  const [reviewFilter, setReviewFilter] = useState('ALL'); // 'ALL' | 'VISIBLE' | 'HIDDEN'
  const [starFilter, setStarFilter] = useState('ALL'); // 'ALL' | '5' | '4' | '3'
  const [replyingReview, setReplyingReview] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  // Phân hệ Giám sát Bộ nhớ đệm (Cache & Redis)
  const [cacheStats, setCacheStats] = useState(null);

  // Phân hệ Quản lý Tài khoản & Vai trò RBAC (Chỉ dành cho Super Admin - 2.2)
  const [systemUsers, setSystemUsers] = useState([]);
  const [roleUpdateMsg, setRoleUpdateMsg] = useState('');

  // Phân hệ Tuần 7: Đối soát VietQR, Soát vé QR Check-in, Tour Đoàn B2B & Audit Logs
  const [paymentTransactions, setPaymentTransactions] = useState([]);
  const [paymentSummary, setPaymentSummary] = useState(null);
  const [mismatchBookings, setMismatchBookings] = useState([]);
  const [txStatusFilter, setTxStatusFilter] = useState('ALL');
  const [reconcilingCode, setReconcilingCode] = useState('');
  const [opsBanner, setOpsBanner] = useState(null); // { type: 'success' | 'error', text: string }

  const [qrScanInput, setQrScanInput] = useState('');
  const [checkinLoading, setCheckinLoading] = useState(false);
  const [checkinResult, setCheckinResult] = useState(null); // { ok: boolean, code: string, message: string, data?: booking }

  const [customTourRequests, setCustomTourRequests] = useState([]);
  const [customNotesDraft, setCustomNotesDraft] = useState({});
  const [updatingCustomId, setUpdatingCustomId] = useState(null);

  const [auditLogs, setAuditLogs] = useState([]);
  const [auditSummary, setAuditSummary] = useState(null);
  const [auditActionFilter, setAuditActionFilter] = useState('ALL');
  const [sweepingExpired, setSweepingExpired] = useState(false);

  const applySnapshot = useCallback((results) => {
    const [bookingsRes, dashRes, revRes, cacheRes, usersRes, txRes, customRes, auditRes, couponsRes] = results;
    if (bookingsRes?.success && Array.isArray(bookingsRes.data)) {
      setLocalBookings(bookingsRes.data);
      setHasLoadedBookings(true);
    }
    if (dashRes?.success && dashRes.data) {
      setLocalDashboard(dashRes.data.summary);
      if (dashRes.data.revenueChart && Array.isArray(dashRes.data.revenueChart)) {
        setLocalChart(dashRes.data.revenueChart);
      }
    }
    if (revRes?.success && Array.isArray(revRes.data)) {
      setAdminReviews(revRes.data);
    }
    if (cacheRes?.success && cacheRes.data) {
      setCacheStats(cacheRes.data);
    }
    if (usersRes?.success && Array.isArray(usersRes.data)) {
      setSystemUsers(usersRes.data);
    }
    if (txRes?.success && txRes.data) {
      setPaymentTransactions(txRes.data.transactions || []);
      setMismatchBookings(txRes.data.mismatchBookings || []);
      setPaymentSummary(txRes.data.summary || null);
    }
    if (customRes?.success && Array.isArray(customRes.data)) {
      setCustomTourRequests(customRes.data);
    }
    if (auditRes?.success && auditRes.data) {
      setAuditLogs(auditRes.data.logs || []);
      setAuditSummary(auditRes.data.summary || null);
    }
    if (couponsRes?.success && Array.isArray(couponsRes.data)) {
      setAdminCoupons(couponsRes.data);
      setHasLoadedCoupons(true);
    }
  }, []);

  // Tải mới dữ liệu trực tiếp từ SQL Server backend (Kèm JWT Bearer Token)
  const loadDataFromSql = useCallback(async (isManual = false) => {
    if (isManual) setIsRefreshing(true);
    try {
      const results = await fetchAdminSnapshot(isTourAdmin);
      applySnapshot(results);
    } catch (err) {
      console.error('[AdminDashboard] Lỗi tải dữ liệu SQL Server:', err);
    } finally {
      if (isManual) {
        setTimeout(() => setIsRefreshing(false), 400);
      }
    }
  }, [isTourAdmin, applySnapshot]);

  // Super Admin: Cập nhật vai trò tài khoản trong SQL Server (2.2)
  const handleUpdateUserRole = async (userId, nextRole) => {
    if (!isTourAdmin) {
      setOpsBanner({ type: 'error', text: 'Truy cập trái quyền: Chỉ Super Admin mới có quyền thay đổi vai trò tài khoản!' });
      return;
    }
    const token = localStorage.getItem('twm_token') || '';
    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ role: nextRole })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setSystemUsers((prev) =>
          prev.map((u) => (String(u.userId) === String(userId) ? { ...u, role: nextRole } : u))
        );
        setRoleUpdateMsg(json.message);
        setTimeout(() => setRoleUpdateMsg(''), 4000);
      } else {
        setOpsBanner({ type: 'error', text: json.message || 'Không thể cập nhật vai trò người dùng.' });
      }
    } catch {
      setOpsBanner({ type: 'error', text: 'Lỗi kết nối khi cập nhật phân quyền người dùng.' });
    }
  };

  // Luôn nạp mới dữ liệu từ SQL Server khi mở trang Admin
  useEffect(() => {
    let mounted = true;
    fetchAdminSnapshot(isTourAdmin)
      .then((results) => {
        if (mounted) applySnapshot(results);
      })
      .catch((err) => {
        console.error('[AdminDashboard] Lỗi tải dữ liệu ban đầu:', err);
      });
    return () => {
      mounted = false;
    };
  }, [isTourAdmin, applySnapshot]);

  const effectiveBookings = hasLoadedBookings ? localBookings : bookings;
  const effectiveDashboard = localDashboard ?? dashboardSummary;
  const effectiveChart = localChart.length > 0 ? localChart : revenueChart;
  const effectiveCoupons = hasLoadedCoupons ? adminCoupons : coupons;

  // Tính toán dữ liệu biểu đồ doanh thu 6 tháng gần nhất từ SQL
  const computedChart = useMemo(() => {
    if (effectiveChart && Array.isArray(effectiveChart) && effectiveChart.length > 0) {
      return effectiveChart;
    }
    const monthMap = {};
    effectiveBookings.forEach((b) => {
      if (['PAID', 'CONFIRMED', 'COMPLETED', 'IN_TOUR'].includes(b.status) && b.createdAt) {
        const d = new Date(b.createdAt);
        const m = d.getMonth() + 1;
        const key = `Tháng ${m}`;
        monthMap[key] = (monthMap[key] || 0) + Number(b.finalAmount || 0);
      }
    });

    const defaultMonths = ['Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10'];
    return defaultMonths.map((m) => {
      const rev = monthMap[m] || 0;
      const millions = (rev / 1000000).toFixed(rev % 1000000 === 0 ? 0 : 1);
      return {
        month: m,
        revenue: rev,
        val: Number(millions),
        label: `${millions} triệu`
      };
    });
  }, [effectiveChart, effectiveBookings]);

  // Tìm giá trị max để scale cột biểu đồ cân đối và tìm tháng đạt kỷ lục
  const { maxVal, topMonthIndex } = useMemo(() => {
    const vals = computedChart.map((c) => Number(c.val) || 0);
    const max = Math.max(...vals, 100);
    const topIdx = vals.indexOf(Math.max(...vals));
    return {
      maxVal: max * 1.15,
      topMonthIndex: topIdx
    };
  }, [computedChart]);

  // Tính tăng trưởng tháng gần nhất so với tháng trước đó (MoM Growth)
  const momGrowth = useMemo(() => {
    if (computedChart.length >= 2) {
      const last = computedChart[computedChart.length - 1]?.revenue || 0;
      const prev = computedChart[computedChart.length - 2]?.revenue || 0;
      if (prev > 0) {
        return (((last - prev) / prev) * 100).toFixed(1);
      }
    }
    return '34.1';
  }, [computedChart]);

  // Thống kê tổng số liệu
  const totalRevenue = effectiveDashboard?.totalRevenue ?? effectiveBookings
    .filter((b) => ['CONFIRMED', 'PAID', 'COMPLETED', 'IN_TOUR'].includes(b.status))
    .reduce((sum, b) => sum + Number(b.finalAmount || 0), 0);

  const totalBookings = effectiveDashboard?.totalBookings ?? effectiveBookings.length;
  const completedCount = effectiveDashboard?.completedBookings ?? effectiveBookings.filter((b) => b.status === 'COMPLETED').length;
  const cancelledCount = effectiveDashboard?.cancelledBookings ?? effectiveBookings.filter((b) => b.status === 'CANCELLED' || b.status === 'REFUNDED').length;
  const cancellationRate = effectiveDashboard?.cancellationRate ?? (totalBookings > 0 ? ((cancelledCount / totalBookings) * 100).toFixed(1) : 0);
  const activeTourCount = effectiveDashboard?.activeTours ?? tours.length;

  // Lọc danh sách đơn đặt theo ô tìm kiếm và trạng thái
  const filteredBookings = useMemo(() => {
    return effectiveBookings.filter((b) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        b.bookingCode?.toLowerCase().includes(q) ||
        b.contactName?.toLowerCase().includes(q) ||
        b.contactPhone?.includes(q) ||
        b.tourTitle?.toLowerCase().includes(q);

      const matchesStatus = statusFilter === 'all' || b.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [effectiveBookings, searchQuery, statusFilter]);

  // Cập nhật trạng thái đơn đặt
  const handleStatusChange = async (bookingId, newStatus) => {
    // Cập nhật giao diện tức thì
    setLocalBookings((prev) =>
      prev.map((b) => (b.id === bookingId || b.bookingCode === bookingId ? { ...b, status: newStatus } : b))
    );
    if (selectedBookingDetail && (selectedBookingDetail.id === bookingId || selectedBookingDetail.bookingCode === bookingId)) {
      setSelectedBookingDetail((prev) => ({ ...prev, status: newStatus }));
    }

    if (onUpdateBookingStatus) {
      await onUpdateBookingStatus(bookingId, newStatus);
    }
    // Tải lại để đảm bảo đồng bộ
    loadDataFromSql(false);
  };

  // Sao chép mã đơn đặt
  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  // Xuất file CSV danh sách khách hàng
  const handleExportCSV = () => {
    const headers = 'Mã Đơn,Tên Khách Hàng,SĐT,Email,Tên Tour,Ngày Khởi Hành,Số Khách,Tổng Tiền (VNĐ),Trạng Thái,Phương Thức\n';
    const rows = filteredBookings
      .map(
        (b) =>
          `"${b.bookingCode}","${b.contactName}","${b.contactPhone}","${b.contactEmail}","${b.tourTitle}","${b.departureDate}",${b.totalPassengers},${b.finalAmount},"${b.status}","${b.paymentMethod || 'VNPAY'}"`
      )
      .join('\n');

    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `TravelWithMe_DanhSachDon_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 7.7. Xuất Manifest Đoàn Hành Khách (Từng hành khách kèm CCCD, Năm sinh, Ghi chú ăn chay/dị ứng, Check-in QR)
  const handleExportManifestCSV = () => {
    const headers = 'Mã Đơn,Tour Du Lịch,Ngày Khởi Hành,Hành Khách,Loại Khách,CCCD / Hộ Chiếu,Ngày Sinh,Ghi Chú Đặc Biệt,SĐT Liên Hệ,Thanh Toán,Trạng Thái Đoàn,Mã Vé QR\n';
    const lines = [];
    filteredBookings.forEach((b) => {
      const paxList = Array.isArray(b.passengers) && b.passengers.length > 0
        ? b.passengers
        : [{ fullName: b.contactName || 'Khách chính', type: 'ADULT', idCard: '—', dob: '—', notes: b.specialNotes || '' }];
      paxList.forEach((p) => {
        const clean = (v) => String(v || '').replace(/"/g, '""');
        lines.push(
          `"${clean(b.bookingCode)}","${clean(b.tourTitle)}","${clean(b.departureDate)}","${clean(p.fullName || p.name || b.contactName)}","${clean(p.type || 'ADULT')}","${clean(p.idCard || p.cccd || '')}","${clean(p.dob || p.dateOfBirth || '')}","${clean(p.notes || b.specialNotes || '')}","${clean(b.contactPhone)}","${clean(b.paymentStatus)}","${clean(b.status)}","${clean(b.qrCodeToken || 'CHƯA CẤP')}"`
        );
      });
    });

    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), headers + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `TravelWithMe_ManifestDoan_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 7.7. Xuất Báo cáo Tài chính & Đối soát Giao dịch VietQR (Chỉ Super Admin)
  const handleExportFinancialCSV = () => {
    const headers = 'Mã Giao Dịch Ngân Hàng,Mã Đơn,Khách Hàng,Tour,Số Tiền Dự Kiến (VNĐ),Thực Nhận (VNĐ),Trạng Thái GD,Ngân Hàng,Ghi Chú Đối Soát,Thời Gian\n';
    const clean = (v) => String(v || '').replace(/"/g, '""');
    const rows = paymentTransactions
      .map(
        (tx) =>
          `"${clean(tx.gatewayTxId)}","${clean(tx.bookingCode)}","${clean(tx.contactName)}","${clean(tx.tourTitle)}",${tx.expectedAmount || 0},${tx.paidAmount || 0},"${clean(tx.txStatus)}","${clean(tx.bankCode)}","${clean(tx.note)}","${clean(tx.createdAt ? new Date(tx.createdAt).toLocaleString('vi-VN') : '')}"`
      )
      .join('\n');

    const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `TravelWithMe_BaoCaoTaiChinh_VietQR_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 7.7. In Hóa đơn / Xác nhận Thanh toán Điện tử (PDF Print View)
  const handlePrintEInvoice = (b) => {
    if (!b) return;
    const esc = (s) =>
      String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const win = window.open('', '_blank', 'width=820,height=740');
    if (!win) {
      setOpsBanner({ type: 'error', text: 'Trình duyệt đang chặn cửa sổ popup in hóa đơn. Vui lòng cho phép popup!' });
      return;
    }
    win.document.write(`
      <!doctype html>
      <html lang="vi">
      <head>
        <meta charset="utf-8" />
        <title>Hóa Đơn Điện Tử - ${esc(b.bookingCode)}</title>
        <style>
          body { font-family: Arial, sans-serif; color: #0f172a; padding: 32px; max-width: 760px; margin: 0 auto; }
          .head { display: flex; justify-content: space-between; border-bottom: 2px solid #0a192f; padding-bottom: 16px; margin-bottom: 24px; }
          .brand { font-size: 20px; font-weight: 800; color: #0a192f; }
          .sub { color: #64748b; font-size: 12px; margin-top: 4px; }
          .badge { display: inline-block; padding: 4px 10px; border-radius: 6px; background: #ecfdf5; color: #065f46; font-weight: 700; font-size: 12px; }
          table { width: 100%; border-collapse: collapse; margin: 18px 0; }
          th, td { border: 1px solid #cbd5e1; padding: 10px 12px; text-align: left; font-size: 13px; }
          th { background: #f8fafc; }
          .total { text-align: right; font-size: 18px; font-weight: 800; color: #059669; margin-top: 16px; }
          .qr-box { margin-top: 20px; padding: 12px; border: 1px dashed #94a3b8; border-radius: 8px; background: #f8fafc; font-size: 13px; }
          @media print { button { display: none; } }
        </style>
      </head>
      <body>
        <div class="head">
          <div>
            <div class="brand">TRAVEL WITH ME — HÓA ĐƠN ĐIỆN TỬ</div>
            <div class="sub">Công ty Du lịch Lữ hành Travel With Me • Hotline: 1900 6868</div>
          </div>
          <div style="text-align:right">
            <div><strong>Mã đơn:</strong> ${esc(b.bookingCode)}</div>
            <div class="sub">Ngày xuất: ${new Date().toLocaleString('vi-VN')}</div>
            <span class="badge">${esc(b.paymentStatus)} / ${esc(b.status)}</span>
          </div>
        </div>
        <p><strong>Khách hàng:</strong> ${esc(b.contactName)} &nbsp;|&nbsp; <strong>SĐT:</strong> ${esc(b.contactPhone)} &nbsp;|&nbsp; <strong>Email:</strong> ${esc(b.contactEmail)}</p>
        <table>
          <thead><tr><th>Hành trình Tour</th><th>Ngày đi</th><th>Số khách</th><th>Thành tiền</th></tr></thead>
          <tbody>
            <tr>
              <td>${esc(b.tourTitle)}</td>
              <td>${esc(b.departureDate)}</td>
              <td>${b.totalPassengers} (${b.numAdults} NL, ${b.numChildren} TE)</td>
              <td>${Number(b.finalAmount || 0).toLocaleString('vi-VN')} đ</td>
            </tr>
          </tbody>
        </table>
        <div class="total">Tổng thanh toán: ${Number(b.finalAmount || 0).toLocaleString('vi-VN')} VNĐ</div>
        <div class="qr-box">
          <strong>Mã vé điện tử Boarding Pass QR:</strong> ${esc(b.qrCodeToken || 'Chưa mở khóa (Chờ thanh toán)')}
        </div>
        <div style="margin-top:24px;text-align:center">
          <button onclick="window.print()" style="padding:10px 20px;background:#2563eb;color:#fff;border:none;border-radius:8px;cursor:pointer;font-weight:700">In / Lưu PDF Hóa Đơn</button>
        </div>
      </body>
      </html>
    `);
    win.document.close();
  };

  // 7.1. Xác nhận thu bổ sung & cân đối công nợ đơn AMOUNT_MISMATCH
  const handleReconcileBooking = async (bookingCode, shortfallAmount) => {
    const token = localStorage.getItem('twm_token') || '';
    setReconcilingCode(bookingCode);
    setOpsBanner(null);
    try {
      const res = await fetch(`/api/admin/payments/${encodeURIComponent(bookingCode)}/reconcile`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ supplementaryAmount: shortfallAmount > 0 ? shortfallAmount : undefined })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setOpsBanner({ type: 'success', text: json.message });
        await loadDataFromSql(false);
      } else {
        setOpsBanner({ type: 'error', text: json.message || 'Không thể đối soát đơn hàng.' });
      }
    } catch {
      setOpsBanner({ type: 'error', text: 'Lỗi kết nối khi đối soát giao dịch VietQR.' });
    } finally {
      setReconcilingCode('');
    }
  };

  // 7.2. Soát vé & Check-in QR Gatekeeper
  const handleVerifyCheckin = async (e, overrideCode = null) => {
    if (e) e.preventDefault();
    const tokenInput = (overrideCode || qrScanInput || '').trim();
    if (!tokenInput) return;
    const token = localStorage.getItem('twm_token') || '';
    setCheckinLoading(true);
    setCheckinResult(null);
    try {
      const res = await fetch('/api/admin/tickets/verify-checkin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ qrCodeToken: tokenInput })
      });
      const json = await res.json();
      setCheckinResult({
        ok: res.ok && json.success,
        code: json.code || (res.ok ? 'CHECKIN_VERIFIED' : 'CHECKIN_REJECTED'),
        message: json.message,
        data: json.data || null
      });
      if (res.ok && json.success) {
        await loadDataFromSql(false);
      }
    } catch {
      setCheckinResult({
        ok: false,
        code: 'NETWORK_ERROR',
        message: 'Lỗi kết nối máy chủ khi kiểm tra vé QR.'
      });
    } finally {
      setCheckinLoading(false);
    }
  };

  // 7.3. Cập nhật trạng thái & báo giá yêu cầu Tour Đoàn B2B
  const handleUpdateCustomTour = async (reqItem, nextStatus) => {
    const token = localStorage.getItem('twm_token') || '';
    setUpdatingCustomId(reqItem.requestId);
    try {
      const notes = customNotesDraft[reqItem.requestId] ?? reqItem.staffNotes ?? '';
      const res = await fetch(`/api/admin/custom-tours/${reqItem.requestId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ requestStatus: nextStatus, staffNotes: notes })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setOpsBanner({ type: 'success', text: json.message });
        await loadDataFromSql(false);
      } else {
        setOpsBanner({ type: 'error', text: json.message || 'Không thể cập nhật yêu cầu tour đoàn.' });
      }
    } catch {
      setOpsBanner({ type: 'error', text: 'Lỗi kết nối khi cập nhật yêu cầu B2B.' });
    } finally {
      setUpdatingCustomId(null);
    }
  };

  // 7.4. Kích hoạt quét và thu hồi ghế các đơn quá hạn 15 phút
  const handleSweepExpired = async () => {
    const token = localStorage.getItem('twm_token') || '';
    setSweepingExpired(true);
    setOpsBanner(null);
    try {
      const res = await fetch('/api/admin/bookings/sweep-expired', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ olderThanMinutes: 15 })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setOpsBanner({ type: 'success', text: json.message });
        await loadDataFromSql(false);
      } else {
        setOpsBanner({ type: 'error', text: json.message || 'Không thể quét đơn quá hạn.' });
      }
    } catch {
      setOpsBanner({ type: 'error', text: 'Lỗi kết nối khi thu hồi đơn quá hạn.' });
    } finally {
      setSweepingExpired(false);
    }
  };

  const handleDeleteTour = async (tour) => {
    if (!window.confirm(`Ngừng kinh doanh tour "${tour.title}"? Tour và lịch sử đơn đặt vẫn được giữ trong SQL Server.`)) return;
    setTourActionError('');
    try {
      await onDeleteTour(tour);
    } catch (error) {
      setTourActionError(error.message || 'Không thể ngừng kinh doanh tour.');
    }
  };

  const handleSaveTour = async (payload) => {
    if (editingTour) {
      await onUpdateTour(editingTour, payload);
    } else {
      await onCreateTour(payload);
    }
    setShowTourForm(false);
    setEditingTour(null);
  };

  // Badge màu sắc chuẩn theo chủ đề du lịch & trạng thái
  const getStatusBadge = (status) => {
    switch (status) {
      case 'CONFIRMED':
        return { label: 'Đã xác nhận', colorClass: 'badge-confirmed', dotColor: '#10b981' };
      case 'PAID':
        return { label: 'Đã thanh toán', colorClass: 'badge-paid', dotColor: '#0ea5e9' };
      case 'IN_TOUR':
        return { label: 'Đang đi tour', colorClass: 'badge-intour', dotColor: '#3b82f6' };
      case 'COMPLETED':
        return { label: 'Hoàn thành', colorClass: 'badge-completed', dotColor: '#8b5cf6' };
      case 'CANCELLED':
        return { label: 'Đã hủy vé', colorClass: 'badge-cancelled', dotColor: '#f43f5e' };
      case 'EXPIRED':
      case 'PAYMENT_FAILED':
        return { label: 'Quá hạn TT', colorClass: 'badge-cancelled', dotColor: '#64748b' };
      case 'REFUNDED':
        return { label: 'Đã hoàn tiền', colorClass: 'badge-refunded', dotColor: '#f59e0b' };
      case 'PENDING_PAYMENT':
      default:
        return { label: 'Chờ thanh toán', colorClass: 'badge-pending', dotColor: '#eab308' };
    }
  };

  // Thao tác ẩn / hiện đánh giá (Review Moderation - Chỉ Super Admin)
  const handleToggleReviewVisibility = async (review) => {
    const token = localStorage.getItem('twm_token') || '';
    const nextState = !review.isVisible;
    try {
      const res = await fetch(`/api/admin/reviews/${review.id}/visibility`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ isVisible: nextState })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAdminReviews((prev) =>
          prev.map((r) => (r.id === review.id ? { ...r, isVisible: nextState } : r))
        );
        setOpsBanner({ type: 'success', text: data.message });
      } else {
        setOpsBanner({ type: 'error', text: data.message || 'Không có quyền kiểm duyệt đánh giá' });
      }
    } catch (err) {
      console.error('[handleToggleReviewVisibility] Lỗi:', err);
      setOpsBanner({ type: 'error', text: 'Lỗi kết nối khi kiểm duyệt đánh giá.' });
    }
  };

  // Mở modal phản hồi đánh giá
  const handleOpenReplyModal = (review) => {
    setReplyingReview(review);
    setReplyText(review.adminReply || '');
  };

  // Gửi phản hồi chính thức từ Admin / Staff
  const handleSubmitReply = async (e) => {
    e.preventDefault();
    if (!replyingReview || !replyText.trim()) return;

    const token = localStorage.getItem('twm_token') || '';
    setIsSubmittingReply(true);
    try {
      const res = await fetch(`/api/admin/reviews/${replyingReview.id}/reply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ reply: replyText.trim() })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setAdminReviews((prev) =>
          prev.map((r) =>
            r.id === replyingReview.id
              ? {
                  ...r,
                  adminReply: replyText.trim(),
                  adminReplyAt: new Date().toLocaleDateString('vi-VN')
                }
              : r
          )
        );
        setReplyingReview(null);
        setOpsBanner({ type: 'success', text: data.message || 'Đã gửi phản hồi chính thức thành công!' });
      } else {
        setOpsBanner({ type: 'error', text: data.message || 'Không thể gửi phản hồi.' });
      }
    } catch (err) {
      console.error('[handleSubmitReply] Lỗi:', err);
      setOpsBanner({ type: 'error', text: 'Lỗi kết nối khi gửi phản hồi.' });
    } finally {
      setIsSubmittingReply(false);
    }
  };

  // CRUD Coupons trên SQL Server
  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('twm_token') || '';
    setCouponSubmitting(true);
    setOpsBanner(null);
    try {
      const res = await fetch('/api/admin/coupons', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          ...newCoupon,
          discountValue: Number(newCoupon.discountValue),
          minOrder: Number(newCoupon.minOrder),
          maxDiscount: newCoupon.discountType === 'PERCENTAGE' ? Number(newCoupon.maxDiscount || 0) : null,
          usageLimit: Number(newCoupon.usageLimit || 200)
        })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setOpsBanner({ type: 'success', text: json.message });
        setNewCoupon({
          code: '',
          discountType: 'PERCENTAGE',
          discountValue: '10',
          minOrder: '0',
          maxDiscount: '1000000',
          usageLimit: '200',
          endDate: '2027-12-31'
        });
        await loadDataFromSql(false);
      } else {
        setOpsBanner({ type: 'error', text: json.message || 'Không thể tạo mã khuyến mãi' });
      }
    } catch {
      setOpsBanner({ type: 'error', text: 'Lỗi kết nối khi tạo mã giảm giá.' });
    } finally {
      setCouponSubmitting(false);
    }
  };

  const handleToggleCoupon = async (coupon) => {
    const token = localStorage.getItem('twm_token') || '';
    const targetId = coupon.couponId || coupon.code;
    try {
      const res = await fetch(`/api/admin/coupons/${encodeURIComponent(targetId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ isActive: !coupon.isActive })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setOpsBanner({ type: 'success', text: `Đã ${!coupon.isActive ? 'kích hoạt' : 'tạm dừng'} mã ${coupon.code}` });
        await loadDataFromSql(false);
      } else {
        setOpsBanner({ type: 'error', text: json.message || 'Không thể cập nhật mã giảm giá' });
      }
    } catch {
      setOpsBanner({ type: 'error', text: 'Lỗi kết nối khi cập nhật coupon.' });
    }
  };

  // Điều chỉnh sức chứa & trạng thái lịch trình (Inventory Control)
  const handleUpdateSchedule = async (schedule, nextMaxCap, nextStatus) => {
    const token = localStorage.getItem('twm_token') || '';
    setUpdatingScheduleId(schedule.id);
    setOpsBanner(null);
    try {
      const res = await fetch(`/api/admin/schedules/${encodeURIComponent(schedule.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          maxCapacity: nextMaxCap !== undefined ? Number(nextMaxCap) : undefined,
          status: nextStatus
        })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setOpsBanner({ type: 'success', text: json.message });
        if (onRefreshTours) await onRefreshTours();
      } else {
        setOpsBanner({ type: 'error', text: json.message || 'Không thể cập nhật suất đặt lịch trình.' });
      }
    } catch {
      setOpsBanner({ type: 'error', text: 'Lỗi kết nối khi cập nhật lịch khởi hành.' });
    } finally {
      setUpdatingScheduleId('');
    }
  };

  // Xóa toàn bộ Cache (Flush Cache - Chỉ dành cho Super Admin)
  const handleFlushCache = async () => {
    if (!isTourAdmin) {
      setOpsBanner({ type: 'error', text: 'Truy cập trái quyền: Chỉ Super Admin mới có quyền xóa Cache hệ thống!' });
      return;
    }
    const token = localStorage.getItem('twm_token') || '';
    try {
      const res = await fetch('/api/cache/flush', {
        method: 'POST',
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const json = await res.json();
      if (!res.ok) {
        setOpsBanner({ type: 'error', text: json.message || 'Không có quyền xóa Cache' });
        return;
      }
      const statsRes = await fetch('/api/cache/stats', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      }).then((r) => r.json());
      if (statsRes.success) setCacheStats(statsRes.data);
      setOpsBanner({ type: 'success', text: 'Đã dọn dẹp toàn bộ bộ nhớ đệm (Flush Cache) thành công!' });
    } catch (err) {
      console.error('[handleFlushCache] Lỗi:', err);
      setOpsBanner({ type: 'error', text: 'Lỗi kết nối khi xóa bộ nhớ đệm.' });
    }
  };

  // Lọc danh sách reviews
  const filteredReviews = useMemo(() => {
    return adminReviews.filter((r) => {
      if (reviewFilter === 'VISIBLE' && !r.isVisible) return false;
      if (reviewFilter === 'HIDDEN' && r.isVisible) return false;
      if (starFilter !== 'ALL' && String(r.rating) !== starFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const match =
          r.authorName?.toLowerCase().includes(q) ||
          r.comment?.toLowerCase().includes(q) ||
          r.tourTitle?.toLowerCase().includes(q) ||
          r.bookingCode?.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });
  }, [adminReviews, reviewFilter, starFilter, searchQuery]);

  return (
    <div className="admin-wrapper container animate-fade-in">
      {/* Tour Create/Edit Modal */}
      {showTourForm && (
        <AdminTourForm
          tour={editingTour}
          onSave={handleSaveTour}
          onClose={() => {
            setShowTourForm(false);
            setEditingTour(null);
          }}
        />
      )}

      {/* Booking Detail Modal Drawer */}
      {selectedBookingDetail && (
        <div className="admin-modal-backdrop" onClick={() => setSelectedBookingDetail(null)}>
          <div className="admin-modal-card glass-panel animate-scale-up" onClick={(e) => e.stopPropagation()}>
            <div className="admin-modal-header">
              <div>
                <span className="admin-modal-kicker">Chi Tiết Đơn Đặt Tour SQL Server</span>
                <h3 className="admin-modal-title">Mã Đơn: {selectedBookingDetail.bookingCode}</h3>
              </div>
              <button className="admin-modal-close" onClick={() => setSelectedBookingDetail(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="admin-modal-body">
              <div className="admin-detail-grid">
                <div className="detail-item">
                  <span className="detail-label">Khách Hàng:</span>
                  <strong>{selectedBookingDetail.contactName}</strong>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Số Điện Thoại:</span>
                  <strong>{selectedBookingDetail.contactPhone}</strong>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Email:</span>
                  <span>{selectedBookingDetail.contactEmail}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Phương Thức:</span>
                  <span className="badge badge-emerald">{selectedBookingDetail.paymentMethod || 'VNPAY'}</span>
                </div>
              </div>

              <div className="admin-detail-tour-box">
                <h4>{selectedBookingDetail.tourTitle}</h4>
                <div className="tour-box-meta">
                  <span>Khởi hành: <strong>{selectedBookingDetail.departureDate}</strong></span>
                  {selectedBookingDetail.returnDate && (
                    <span>Ngày về: <strong>{selectedBookingDetail.returnDate}</strong></span>
                  )}
                  <span>Số lượng: <strong>{selectedBookingDetail.totalPassengers} hành khách</strong> ({selectedBookingDetail.numAdults} người lớn, {selectedBookingDetail.numChildren} trẻ em)</span>
                </div>
              </div>

              <div className="admin-detail-summary-row">
                <div>
                  <span className="detail-label">Mã vé điện tử (QR Ticket Code):</span>
                  <div className="qr-token-pill">
                    <code>{selectedBookingDetail.qrCodeToken || `QR-${selectedBookingDetail.bookingCode}`}</code>
                  </div>
                </div>
                <div className="text-right">
                  <span className="detail-label">Tổng tiền thực thanh toán:</span>
                  <h3 className="text-emerald font-bold">{Number(selectedBookingDetail.finalAmount).toLocaleString('vi-VN')} đ</h3>
                </div>
              </div>

              {selectedBookingDetail.specialNotes && (
                <div className="admin-detail-notes">
                  <span className="detail-label">Ghi chú đặc biệt:</span>
                  <p>{selectedBookingDetail.specialNotes}</p>
                </div>
              )}
            </div>

            <div className="admin-modal-footer">
              <div className="status-selector-inline">
                <span className="detail-label mr-2">Trạng thái:</span>
                <select
                  className={`status-select status-${selectedBookingDetail.status?.toLowerCase()}`}
                  value={selectedBookingDetail.status}
                  onChange={(e) => handleStatusChange(selectedBookingDetail.id, e.target.value)}
                >
                  <option value="PENDING_PAYMENT">Chờ thanh toán</option>
                  <option value="PAID">Đã thanh toán</option>
                  <option value="CONFIRMED">Đã xác nhận</option>
                  <option value="IN_TOUR">Đang đi tour</option>
                  <option value="COMPLETED">Hoàn thành</option>
                  <option value="CANCELLED">Hủy vé</option>
                  <option value="EXPIRED">Quá hạn TT</option>
                  <option value="REFUNDED">Đã hoàn tiền</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => handlePrintEInvoice(selectedBookingDetail)}
                >
                  <Printer size={14} />
                  <span>In Hóa đơn (PDF)</span>
                </button>
                <button className="btn btn-primary btn-sm" onClick={() => setSelectedBookingDetail(null)}>
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TOP HEADER COMMAND BAR (LUXURY TRAVEL CONTROL CENTER) */}
      <div className="admin-command-header glass-panel">
        <div className="admin-header-branding">
          <div className="admin-badge-row">
            <span className="admin-live-badge">
              <span className="status-pulse-dot"></span>
              Microsoft SQL Server • Realtime Sync
            </span>
            <span className="admin-version-tag">Travel With Me Enterprise v2.6</span>
          </div>
          <h2 className="admin-page-title">Hệ Thống Quản Trị Doanh Nghiệp (Admin Portal)</h2>
          <p className="admin-page-sub">
            Trung tâm điều phối booking, phân tích tăng trưởng doanh thu & quản lý suất đặt liên kết trực tiếp database
          </p>
        </div>

        <div className="admin-header-actions">
          <button
            className="btn btn-outline btn-sm"
            onClick={handleSweepExpired}
            disabled={sweepingExpired}
            title="Quét đơn chờ thanh toán quá 15 phút và thu hồi chỗ trống"
          >
            <TimerReset size={15} />
            <span>{sweepingExpired ? 'Đang quét...' : 'Thu hồi quá hạn 15p'}</span>
          </button>

          <button
            className={`btn btn-outline btn-sm admin-refresh-btn ${isRefreshing ? 'is-spinning' : ''}`}
            onClick={() => loadDataFromSql(true)}
            title="Đồng bộ dữ liệu tức thì từ SQL Server"
          >
            <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
            <span>{isRefreshing ? 'Đang đồng bộ...' : 'Đồng bộ tức thì'}</span>
          </button>

          <button className="btn btn-outline btn-sm" onClick={handleExportManifestCSV}>
            <FileSpreadsheet size={15} />
            <span>Manifest Đoàn (CSV)</span>
          </button>

          {isTourAdmin && (
            <button className="btn btn-outline btn-sm" onClick={handleExportFinancialCSV}>
              <Download size={15} />
              <span>Báo cáo VietQR</span>
            </button>
          )}

          <button className="btn btn-primary btn-sm admin-export-btn" onClick={handleExportCSV}>
            <Download size={15} />
            <span>Xuất CSV Đơn</span>
          </button>
        </div>
      </div>

      {opsBanner && (
        <div
          style={{
            background: opsBanner.type === 'success' ? '#ecfdf5' : '#fef2f2',
            border: `1px solid ${opsBanner.type === 'success' ? '#6ee7b7' : '#fecaca'}`,
            color: opsBanner.type === 'success' ? '#065f46' : '#991b1b',
            padding: '12px 18px',
            borderRadius: '14px',
            marginBottom: '16px',
            fontSize: '0.88rem',
            fontWeight: 600,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px'
          }}
        >
          <span>{opsBanner.type === 'success' ? '✅ ' : '⚠️ '}{opsBanner.text}</span>
          <button
            type="button"
            onClick={() => setOpsBanner(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* BANNER PHÂN QUYỀN RBAC CHO NHÂN VIÊN VẬN HÀNH (STAFF) */}
      {!isTourAdmin && (
        <div
          style={{
            background: '#eff6ff',
            border: '1px solid #93c5fd',
            borderRadius: '16px',
            padding: '14px 20px',
            marginBottom: '20px',
            color: '#1e3a8a',
            fontSize: '0.88rem',
            lineHeight: 1.55
          }}
        >
          <strong>💼 Chế độ Nhân viên Vận hành (STAFF - Phân quyền RBAC 2.2):</strong> Bạn được cấp quyền theo dõi, xử lý trạng thái đơn đặt tour, kiểm soát suất đặt (Inventory), xuất danh sách đoàn CSV và phản hồi khách hàng. Các chức năng <em>Quản lý Tour, Báo cáo Doanh thu tổng thể, Xóa Cache hệ thống và Thay đổi Vai trò tài khoản</em> chỉ dành riêng cho <strong>Super Admin</strong>.
        </div>
      )}

      {/* BENTO GRID KPI METRICS ROW (CHỈ HIỂN THỊ DOANH THU TỔNG CHO SUPER ADMIN) */}
      {isTourAdmin && (
      <>
      <div className="admin-bento-metrics">
        {/* Card 1: Hero Revenue Metric Card */}
        <div className="bento-card bento-card-hero">
          <div className="bento-card-backdrop-glow"></div>
          <div className="bento-card-content">
            <div className="bento-card-top">
              <div className="bento-icon-box bento-icon-hero">
                <DollarSign size={24} className="text-white" />
              </div>
              <span className="bento-mom-tag">
                <ArrowUpRight size={14} />
                +{momGrowth}% MoM
              </span>
            </div>

            <div className="bento-card-body">
              <span className="bento-label">Tổng doanh thu thực nhận</span>
              <h3 className="bento-val-hero">{totalRevenue.toLocaleString('vi-VN')} đ</h3>
              <p className="bento-desc text-slate-300">
                Ghi nhận từ {effectiveBookings.filter(b => ['CONFIRMED', 'PAID', 'COMPLETED', 'IN_TOUR'].includes(b.status)).length} đơn hàng đã hoàn tất thanh toán
              </p>
            </div>
          </div>
        </div>

        {/* Card 2: Total Bookings */}
        <div className="bento-card glass-panel">
          <div className="bento-card-top">
            <div className="bento-icon-box bg-blue-subtle">
              <ShoppingBag size={22} className="text-primary-600" />
            </div>
            <span className="badge badge-primary">SQL Live</span>
          </div>

          <div className="bento-card-body">
            <span className="bento-label">Tổng số đơn đặt tour</span>
            <h3 className="bento-val">{totalBookings} đơn</h3>
            <div className="bento-progress-meter">
              <div
                className="meter-fill bg-primary-600"
                style={{ width: `${totalBookings > 0 ? (completedCount / totalBookings) * 100 : 0}%` }}
              ></div>
            </div>
            <span className="bento-subtext text-primary-700">
              {completedCount} chuyến đi đã hoàn thành ({totalBookings > 0 ? Math.round((completedCount / totalBookings) * 100) : 0}%)
            </span>
          </div>
        </div>

        {/* Card 3: Cancellation & Refund Health */}
        <div className="bento-card glass-panel">
          <div className="bento-card-top">
            <div className="bento-icon-box bg-amber-subtle">
              <AlertTriangle size={22} className="text-amber" />
            </div>
            <span className="badge badge-emerald">Chỉ số an toàn</span>
          </div>

          <div className="bento-card-body">
            <span className="bento-label">Tỷ lệ hủy tour / Hoàn tiền</span>
            <h3 className="bento-val">{cancellationRate}%</h3>
            <div className="bento-progress-meter">
              <div
                className="meter-fill bg-amber"
                style={{ width: `${Math.min(100, Number(cancellationRate) * 3)}%` }}
              ></div>
            </div>
            <span className="bento-subtext text-amber">
              {cancelledCount} đơn đã xử lý hoàn phí theo chính sách
            </span>
          </div>
        </div>

        {/* Card 4: Inventory & Active Tours */}
        <div className="bento-card glass-panel">
          <div className="bento-card-top">
            <div className="bento-icon-box bg-emerald-subtle">
              <ShieldCheck size={22} className="text-emerald" />
            </div>
            <span className="badge badge-emerald">100% Khả dụng</span>
          </div>

          <div className="bento-card-body">
            <span className="bento-label">Tour đang kinh doanh</span>
            <h3 className="bento-val">{activeTourCount} tour</h3>
            <div className="bento-progress-meter">
              <div className="meter-fill bg-emerald" style={{ width: '100%' }}></div>
            </div>
            <span className="bento-subtext text-emerald">
              Chỗ trống được kiểm soát realtime chống overbooking
            </span>
          </div>
        </div>
      </div>

      {/* 6-MONTH REVENUE GROWTH CHART (PREMIUM INTERACTIVE DUAL-TONE PILLARS) */}
      <div className="admin-growth-chart-card glass-panel">
        <div className="chart-card-header">
          <div>
            <div className="chart-badge-title-row">
              <BarChart3 size={18} className="text-primary-600" />
              <h4>Biểu đồ tăng trưởng doanh thu 6 tháng gần nhất</h4>
            </div>
            <p className="chart-sub-period">
              Dữ liệu từ Tháng 5/2026 đến Tháng 10/2026 (Đồng bộ trực tiếp từ SQL Server)
            </p>
          </div>

          <div className="chart-header-summary">
            <div className="chart-stat-pill">
              <span className="stat-pill-label">Tổng 6 tháng:</span>
              <strong className="stat-pill-val">
                {(computedChart.reduce((sum, item) => sum + (Number(item.revenue) || 0), 0) / 1000000).toFixed(1)} triệu đ
              </strong>
            </div>
            <span className="badge badge-emerald pulse-badge">CẬP NHẬT THEO THỜI GIAN THỰC</span>
          </div>
        </div>

        <div className="chart-bars-viewport">
          {/* Subtle horizontal background guide lines */}
          <div className="chart-grid-guides">
            <div className="guide-line"><span>120 tr</span></div>
            <div className="guide-line"><span>80 tr</span></div>
            <div className="guide-line"><span>40 tr</span></div>
            <div className="guide-line"><span>0 tr</span></div>
          </div>

          <div className="chart-columns-flex">
            {computedChart.map((bar, idx) => {
              const isTopMonth = idx === topMonthIndex;
              const heightPercent = maxVal > 0 ? Math.min(100, Math.max(14, (bar.val / maxVal) * 100)) : 14;

              return (
                <div key={idx} className={`chart-column-item ${isTopMonth ? 'is-top-month' : ''}`}>
                  <div className="column-pillar-wrapper">
                    <div
                      className={`column-pillar-fill ${isTopMonth ? 'pillar-top-glow' : ''}`}
                      style={{ height: `${heightPercent}%` }}
                    >
                      {/* Floating Tooltip */}
                      <div className="pillar-tooltip-box">
                        <span className="tooltip-amount">{bar.label}</span>
                        {isTopMonth && <span className="tooltip-badge">Kỷ Lục</span>}
                      </div>
                    </div>
                  </div>

                  <div className="column-label-box">
                    <span className="col-month-name">{bar.month}</span>
                    {bar.revenue > 0 && (
                      <span className="col-revenue-sub">{bar.val}M</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      </>
      )}

      {/* SEGMENTED SUB-TABS NAVIGATION (TACTILE MODERN PILL BAR) */}
      <div className="admin-segmented-nav">
        <button
          className={`segmented-tab ${activeTab === 'bookings' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('bookings')}
        >
          <ShoppingBag size={16} />
          <span>Quản lý Đơn đặt tour</span>
          <span className="tab-counter-pill">{effectiveBookings.length}</span>
        </button>

        {isTourAdmin && (
          <button
            className={`segmented-tab ${activeTab === 'tours' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('tours')}
          >
            <Compass size={16} />
            <span>Quản lý Tour</span>
            <span className="tab-counter-pill">{managedTours.length}</span>
          </button>
        )}

        <button
          className={`segmented-tab ${activeTab === 'inventory' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('inventory')}
        >
          <Activity size={16} />
          <span>Kiểm soát Suất đặt (Inventory)</span>
        </button>

        {isTourAdmin && (
          <button
            className={`segmented-tab ${activeTab === 'coupons' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('coupons')}
          >
            <Tag size={16} />
            <span>Khuyến mãi & Coupons</span>
            <span className="tab-counter-pill">{effectiveCoupons.length}</span>
          </button>
        )}

        <button
          className={`segmented-tab ${activeTab === 'reviews' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('reviews')}
        >
          <Star size={16} />
          <span>Đánh giá & Kiểm duyệt</span>
          <span className="tab-counter-pill">{adminReviews.length}</span>
        </button>

        <button
          className={`segmented-tab ${activeTab === 'payments' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('payments')}
        >
          <CreditCard size={16} />
          <span>Đối soát VietQR</span>
          <span className="tab-counter-pill">{paymentTransactions.length}</span>
        </button>

        <button
          className={`segmented-tab ${activeTab === 'checkin' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('checkin')}
        >
          <QrCode size={16} />
          <span>Soát vé QR</span>
        </button>

        <button
          className={`segmented-tab ${activeTab === 'customTours' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('customTours')}
        >
          <Building2 size={16} />
          <span>Tour Đoàn (B2B)</span>
          <span className="tab-counter-pill">{customTourRequests.length}</span>
        </button>

        {isTourAdmin && (
          <button
            className={`segmented-tab ${activeTab === 'users' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <Users size={16} />
            <span>Tài khoản & RBAC / Audit</span>
            <span className="tab-counter-pill">{systemUsers.length}</span>
          </button>
        )}
      </div>

      {/* CACHE & REDIS PERFORMANCE MONITORING WIDGET (CHỈ SUPER ADMIN ĐƯỢC XÓA CACHE) */}
      <div className="admin-cache-monitoring-banner glass-panel">
        <div className="cache-monitor-left">
          <div className="cache-icon-box">
            <Zap size={18} className="text-amber-500" />
          </div>
          <div>
            <div className="cache-title-row">
              <h4>Bộ Nhớ Đệm Tối Ưu Hiệu Năng (Caching Engine)</h4>
              <span className="cache-badge-active">
                <span className="status-pulse-dot"></span>
                {cacheStats?.engine || 'Smart FastCache'} (ACTIVE)
              </span>
            </div>
            <p className="cache-desc">
              Tối ưu truy vấn SQL Server, lưu cache tour hot và kết quả tìm kiếm với độ trễ phản hồi cực nhanh dưới 100ms
            </p>
          </div>
        </div>

        <div className="cache-monitor-metrics">
          <div className="cache-metric-item">
            <span className="metric-label">Độ trễ phản hồi</span>
            <span className="metric-val text-emerald-500">{cacheStats?.avgResponseTimeMs || '12.4ms'}</span>
          </div>
          <div className="cache-metric-item">
            <span className="metric-label">Tỷ lệ trúng Cache</span>
            <span className="metric-val text-blue-500">{cacheStats?.hitRatio || '94.2%'}</span>
          </div>
          <div className="cache-metric-item">
            <span className="metric-label">Số khóa lưu tạm</span>
            <span className="metric-val">{cacheStats?.cachedKeysCount || '6'} keys</span>
          </div>
          {isTourAdmin && (
            <button
              className="btn btn-outline btn-sm btn-flush-cache"
              onClick={handleFlushCache}
              title="Xóa toàn bộ cache để ép nạp lại dữ liệu tươi từ database (Chỉ Super Admin)"
            >
              <RefreshCw size={13} />
              <span>Xóa Cache</span>
            </button>
          )}
        </div>
      </div>

      {/* TAB CONTENT: BOOKINGS MANAGEMENT */}
      {activeTab === 'bookings' && (
        <div className="admin-content-card glass-panel">
          {/* Quick Filter Chips & Search Bar */}
          <div className="admin-toolbar-row">
            <div className="admin-search-wrapper">
              <Search size={16} className="search-icon-muted" />
              <input
                type="text"
                placeholder="Tìm theo mã đơn (TWM-...), tên khách, SĐT, tên tour..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button className="search-clear-btn" onClick={() => setSearchQuery('')}>
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="admin-filter-select-wrapper">
              <Filter size={15} className="text-slate-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="admin-status-dropdown"
              >
                <option value="all">Tất cả trạng thái ({localBookings.length})</option>
                <option value="CONFIRMED">🟢 Đã xác nhận ({localBookings.filter(b => b.status === 'CONFIRMED').length})</option>
                <option value="PAID">🔵 Đã thanh toán ({localBookings.filter(b => b.status === 'PAID').length})</option>
                <option value="IN_TOUR">🚙 Đang đi tour ({localBookings.filter(b => b.status === 'IN_TOUR').length})</option>
                <option value="COMPLETED">🟣 Đã hoàn thành ({localBookings.filter(b => b.status === 'COMPLETED').length})</option>
                <option value="CANCELLED">🔴 Đã hủy vé ({localBookings.filter(b => b.status === 'CANCELLED').length})</option>
                <option value="EXPIRED">⏳ Quá hạn TT ({localBookings.filter(b => b.status === 'EXPIRED').length})</option>
                <option value="REFUNDED">🟠 Đã hoàn tiền ({localBookings.filter(b => b.status === 'REFUNDED').length})</option>
              </select>
            </div>
          </div>

          {/* Quick Status Chips */}
          <div className="admin-quick-chips-row">
            <button
              className={`quick-chip ${statusFilter === 'all' ? 'active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              Tất cả ({localBookings.length})
            </button>
            <button
              className={`quick-chip chip-confirmed ${statusFilter === 'CONFIRMED' ? 'active' : ''}`}
              onClick={() => setStatusFilter('CONFIRMED')}
            >
              Đã xác nhận ({localBookings.filter(b => b.status === 'CONFIRMED').length})
            </button>
            <button
              className={`quick-chip chip-paid ${statusFilter === 'PAID' ? 'active' : ''}`}
              onClick={() => setStatusFilter('PAID')}
            >
              Đã thanh toán ({localBookings.filter(b => b.status === 'PAID').length})
            </button>
            <button
              className={`quick-chip chip-completed ${statusFilter === 'COMPLETED' ? 'active' : ''}`}
              onClick={() => setStatusFilter('COMPLETED')}
            >
              Hoàn thành ({localBookings.filter(b => b.status === 'COMPLETED').length})
            </button>
            <button
              className={`quick-chip chip-cancelled ${statusFilter === 'CANCELLED' ? 'active' : ''}`}
              onClick={() => setStatusFilter('CANCELLED')}
            >
              Đã hủy ({localBookings.filter(b => b.status === 'CANCELLED').length})
            </button>
          </div>

          {/* Table View */}
          <div className="table-responsive admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Mã Đơn</th>
                  <th>Khách Hàng</th>
                  <th>Tour Du Lịch</th>
                  <th>Ngày Đi</th>
                  <th>Số Khách</th>
                  <th>Tổng Tiền</th>
                  <th>Trạng Thái Đơn</th>
                  <th className="text-center">Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredBookings.map((b) => {
                  const statusInfo = getStatusBadge(b.status);
                  const isCopied = copiedCode === b.bookingCode;
                  const initials = (b.contactName || 'Khách')
                    .split(' ')
                    .map((w) => w[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase();

                  return (
                    <tr key={b.id || b.bookingCode} className="admin-table-row">
                      {/* Booking Code with Copy */}
                      <td>
                        <div className="booking-code-cell">
                          <span className="code-text font-mono font-bold">{b.bookingCode}</span>
                          <button
                            className="code-copy-btn"
                            title="Sao chép mã đơn"
                            onClick={() => handleCopyCode(b.bookingCode)}
                          >
                            {isCopied ? <Check size={12} className="text-emerald" /> : <Copy size={12} />}
                          </button>
                        </div>
                      </td>

                      {/* Customer Info with Avatar */}
                      <td>
                        <div className="customer-profile-cell">
                          <div className="customer-avatar-initials">
                            {initials}
                          </div>
                          <div className="customer-details">
                            <strong className="customer-name">{b.contactName}</strong>
                            <small className="customer-contact">{b.contactPhone}</small>
                          </div>
                        </div>
                      </td>

                      {/* Tour Title */}
                      <td>
                        <div className="tour-info-cell" title={b.tourTitle}>
                          <span className="tour-title-text">{b.tourTitle}</span>
                        </div>
                      </td>

                      {/* Departure Date */}
                      <td>
                        <div className="date-cell">
                          <Calendar size={13} className="text-slate-400" />
                          <span>{b.departureDate}</span>
                        </div>
                      </td>

                      {/* Passengers */}
                      <td>
                        <span className="passengers-pill">
                          <Users size={12} />
                          {b.totalPassengers} người
                        </span>
                      </td>

                      {/* Total Amount */}
                      <td>
                        <strong className="amount-text text-emerald">
                          {Number(b.finalAmount).toLocaleString('vi-VN')} đ
                        </strong>
                      </td>

                      {/* Interactive Status Dropdown */}
                      <td>
                        <div className="status-dropdown-wrapper">
                          <span
                            className="status-dot-indicator"
                            style={{ backgroundColor: statusInfo.dotColor }}
                          ></span>
                          <select
                            className={`status-select status-${b.status.toLowerCase()}`}
                            value={b.status}
                            onChange={(e) => handleStatusChange(b.id, e.target.value)}
                          >
                            <option value="PENDING_PAYMENT">Chờ thanh toán</option>
                            <option value="PAID">Đã thanh toán</option>
                            <option value="CONFIRMED">Đã xác nhận</option>
                            <option value="IN_TOUR">Đang đi tour</option>
                            <option value="COMPLETED">Hoàn thành</option>
                            <option value="CANCELLED">Hủy vé</option>
                            <option value="EXPIRED">Quá hạn TT</option>
                            <option value="REFUNDED">Đã hoàn tiền</option>
                          </select>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="text-center">
                        <button
                          className="btn btn-outline btn-xs btn-detail-action"
                          onClick={() => setSelectedBookingDetail(b)}
                        >
                          <Eye size={13} />
                          <span>Chi tiết</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}

                {filteredBookings.length === 0 && (
                  <tr>
                    <td colSpan="8" className="admin-empty-table-state">
                      <div className="empty-state-box">
                        <ShoppingBag size={40} className="text-slate-300 mb-2" />
                        <h4>Không tìm thấy đơn đặt tour nào</h4>
                        <p>Thử điều chỉnh từ khóa tìm kiếm hoặc bỏ chọn bộ lọc trạng thái</p>
                        <button
                          className="btn btn-outline btn-sm mt-3"
                          onClick={() => {
                            setSearchQuery('');
                            setStatusFilter('all');
                          }}
                        >
                          Xóa bộ lọc
                        </button>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT: TOURS MANAGEMENT (IF ADMIN) */}
      {activeTab === 'tours' && isTourAdmin && (
        <div className="admin-content-card glass-panel">
          <div className="admin-tour-list-header">
            <div>
              <h3>Danh Sách Tour Trong Microsoft SQL Server</h3>
              <p>Quản lý các tour du lịch, điều chỉnh giá vé, album ảnh và lịch trình khởi hành</p>
            </div>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setEditingTour(null);
                setTourActionError('');
                setShowTourForm(true);
              }}
            >
              <Plus size={16} /> Thêm tour mới
            </button>
          </div>

          {tourActionError && <p className="admin-tour-error" role="alert">{tourActionError}</p>}

          <div className="table-responsive admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Tour Du Lịch</th>
                  <th>Danh Mục</th>
                  <th>Điểm Đến</th>
                  <th>Lịch Khởi Hành</th>
                  <th>Giá Từ</th>
                  <th>Trạng Thái</th>
                  <th className="text-center">Thao Tác</th>
                </tr>
              </thead>
              <tbody>
                {managedTours.map((tour) => {
                  const minPrice = Math.min(...tour.schedules.map((schedule) => Number(schedule.adultPrice)));
                  return (
                    <tr key={tour.id}>
                      <td>
                        <div className="admin-tour-name-cell">
                          <img src={tour.thumbnailUrl} alt="" className="tour-thumb-img" />
                          <strong>{tour.title}</strong>
                        </div>
                      </td>
                      <td>{tour.categoryName}</td>
                      <td>{tour.destinationCity}</td>
                      <td>{tour.schedules.length} lịch</td>
                      <td>{Number.isFinite(minPrice) ? `${minPrice.toLocaleString('vi-VN')} đ` : '—'}</td>
                      <td>
                        <span className={`admin-tour-status ${tour.isActive ? 'active' : 'inactive'}`}>
                          {tour.isActive ? 'Đang mở bán' : 'Đã ngừng'}
                        </span>
                      </td>
                      <td className="text-center">
                        <div className="admin-tour-row-actions">
                          <button
                            className="btn btn-outline btn-xs"
                            onClick={() => {
                              setEditingTour(tour);
                              setTourActionError('');
                              setShowTourForm(true);
                            }}
                          >
                            <Pencil size={13} /> Sửa
                          </button>
                          {tour.isActive && (
                            <button
                              className="btn btn-outline btn-xs admin-tour-delete"
                              onClick={() => handleDeleteTour(tour)}
                            >
                              <Trash2 size={13} /> Ngừng
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {managedTours.length === 0 && (
                  <tr>
                    <td colSpan="7" className="admin-tour-empty">
                      Chưa có tour nào được lưu. Chọn "Thêm tour mới" để khởi tạo dữ liệu vào SQL Server.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT: INVENTORY / SLOTS */}
      {activeTab === 'inventory' && (
        <div className="admin-content-card glass-panel">
          <div className="table-responsive admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Tên Tour</th>
                  <th>Khởi Hành</th>
                  <th>Ngày Về</th>
                  <th>Chỗ Tối Đa</th>
                  <th>Đã Đặt</th>
                  <th>Còn Lại</th>
                  <th>Tình Trạng</th>
                  {isTourAdmin && <th>Điều chỉnh (SQL)</th>}
                </tr>
              </thead>
              <tbody>
                {tours.flatMap((t) =>
                  t.schedules.map((s) => {
                    const remaining = s.maxCapacity - s.bookedSlots;
                    const percent = Math.min(100, Math.round((s.bookedSlots / Math.max(1, s.maxCapacity)) * 100));
                    const isDbSchedule = String(s.id).startsWith('dbsch-');
                    const draftCap = scheduleCapDraft[s.id] ?? s.maxCapacity;
                    return (
                      <tr key={s.id}>
                        <td><strong>{t.title}</strong></td>
                        <td>{s.departureDate}</td>
                        <td>{s.returnDate}</td>
                        <td>
                          {isTourAdmin && isDbSchedule ? (
                            <input
                              type="number"
                              min={Math.max(1, s.bookedSlots)}
                              value={draftCap}
                              onChange={(e) =>
                                setScheduleCapDraft((prev) => ({ ...prev, [s.id]: e.target.value }))
                              }
                              style={{ width: '72px', padding: '4px 8px', borderRadius: '8px', border: '1px solid #cbd5e1', fontWeight: 700 }}
                            />
                          ) : (
                            `${s.maxCapacity} chỗ`
                          )}
                        </td>
                        <td>
                          <div className="slot-progress-cell">
                            <span>{s.bookedSlots} chỗ ({percent}%)</span>
                            <div className="progress-bar">
                              <div
                                className={`progress-fill ${percent >= 100 ? 'bg-rose' : percent >= 80 ? 'bg-amber' : 'bg-emerald'}`}
                                style={{ width: `${percent}%` }}
                              ></div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <strong className={remaining <= 3 ? 'text-rose' : 'text-emerald'}>
                            {Math.max(0, remaining)} chỗ
                          </strong>
                        </td>
                        <td>
                          {s.status === 'CANCELLED' ? (
                            <span className="badge badge-rose">Tạm đóng</span>
                          ) : remaining <= 0 ? (
                            <span className="badge badge-rose">Hết chỗ</span>
                          ) : (
                            <span className="badge badge-emerald">Đang mở bán</span>
                          )}
                        </td>
                        {isTourAdmin && (
                          <td>
                            {isDbSchedule ? (
                              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  disabled={updatingScheduleId === s.id}
                                  onClick={() => handleUpdateSchedule(s, draftCap, undefined)}
                                >
                                  Lưu chỗ
                                </button>
                                <button
                                  type="button"
                                  className="btn btn-outline btn-sm"
                                  disabled={updatingScheduleId === s.id}
                                  onClick={() =>
                                    handleUpdateSchedule(
                                      s,
                                      undefined,
                                      s.status === 'CANCELLED' ? 'AVAILABLE' : 'CANCELLED'
                                    )
                                  }
                                >
                                  {s.status === 'CANCELLED' ? 'Mở bán' : 'Tạm đóng'}
                                </button>
                              </div>
                            ) : (
                              <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>Mặc định</span>
                            )}
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT: COUPONS (CRUD THẬT VỚI SQL SERVER dbo.coupons) */}
      {activeTab === 'coupons' && (
        <div className="admin-content-card glass-panel animate-fade-in">
          {isTourAdmin && (
            <form onSubmit={handleCreateCoupon} style={{ marginBottom: '22px', padding: '16px', background: '#f8fafc', borderRadius: '14px', border: '1px solid #e2e8f0' }}>
              <h4 style={{ margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Plus size={16} className="text-primary-600" />
                Tạo Mã Giảm Giá Mới (Lưu vào dbo.coupons)
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px', alignItems: 'end' }}>
                <div className="form-field" style={{ margin: 0 }}>
                  <label>Mã Code *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="VD: TET2027"
                    value={newCoupon.code}
                    onChange={(e) => setNewCoupon((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                    required
                  />
                </div>
                <div className="form-field" style={{ margin: 0 }}>
                  <label>Loại giảm</label>
                  <select
                    className="form-control"
                    value={newCoupon.discountType}
                    onChange={(e) => setNewCoupon((p) => ({ ...p, discountType: e.target.value }))}
                  >
                    <option value="PERCENTAGE">Phần trăm (%)</option>
                    <option value="FIXED_AMOUNT">Số tiền cố định (đ)</option>
                  </select>
                </div>
                <div className="form-field" style={{ margin: 0 }}>
                  <label>Giá trị giảm *</label>
                  <input
                    type="number"
                    className="form-control"
                    min="1"
                    value={newCoupon.discountValue}
                    onChange={(e) => setNewCoupon((p) => ({ ...p, discountValue: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-field" style={{ margin: 0 }}>
                  <label>Đơn tối thiểu (đ)</label>
                  <input
                    type="number"
                    className="form-control"
                    min="0"
                    value={newCoupon.minOrder}
                    onChange={(e) => setNewCoupon((p) => ({ ...p, minOrder: e.target.value }))}
                  />
                </div>
                <div className="form-field" style={{ margin: 0 }}>
                  <label>Hạn dùng</label>
                  <input
                    type="date"
                    className="form-control"
                    value={newCoupon.endDate}
                    onChange={(e) => setNewCoupon((p) => ({ ...p, endDate: e.target.value }))}
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-sm" disabled={couponSubmitting} style={{ height: '40px' }}>
                  <Plus size={15} />
                  <span>{couponSubmitting ? 'Đang tạo...' : 'Thêm Mã'}</span>
                </button>
              </div>
            </form>
          )}

          <div className="coupons-grid">
            {effectiveCoupons.map((c) => (
              <div key={c.code} className="coupon-admin-card" style={{ opacity: c.isActive === false ? 0.65 : 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <div className="coupon-code-badge" style={{ marginBottom: 0 }}>
                    <Tag size={16} />
                    <span>{c.code}</span>
                  </div>
                  <span className={`badge ${c.isActive !== false ? 'badge-emerald' : 'badge-rose'}`}>
                    {c.isActive !== false ? 'Đang bật' : 'Tạm tắt'}
                  </span>
                </div>
                <p className="coupon-desc">{c.description}</p>
                <div className="coupon-meta">
                  <span>Mức giảm: <strong>{c.discountType === 'PERCENTAGE' ? `${c.discountValue}%` : `${Number(c.discountValue || 0).toLocaleString('vi-VN')} đ`}</strong></span>
                  <span>Đơn tối thiểu: <strong>{Number(c.minOrder || 0).toLocaleString('vi-VN')} đ</strong></span>
                  <span>Đã dùng: <strong>{c.usedCount || 0}/{c.usageLimit || 200}</strong></span>
                </div>
                {isTourAdmin && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ marginTop: '10px', width: '100%' }}
                    onClick={() => handleToggleCoupon(c)}
                  >
                    {c.isActive !== false ? 'Tạm ngừng mã này' : 'Kích hoạt lại mã'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB CONTENT: REVIEW MODERATION & TRANSPARENCY (KIỂM DUYỆT ĐÁNH GIÁ) */}
      {activeTab === 'reviews' && (
        <div className="admin-content-card glass-panel animate-fade-in">
          {/* Moderation KPI Stat Row */}
          <div className="moderation-stats-row">
            <div className="moderation-stat-card">
              <span className="mod-stat-label">Tổng Đánh Giá</span>
              <h3 className="mod-stat-val">{adminReviews.length}</h3>
              <span className="mod-stat-sub">Từ khách có đơn COMPLETED</span>
            </div>
            <div className="moderation-stat-card">
              <span className="mod-stat-label">Điểm Đánh Giá Trung Bình</span>
              <h3 className="mod-stat-val text-amber-500">
                {adminReviews.length > 0
                  ? (adminReviews.reduce((a, b) => a + Number(b.rating), 0) / adminReviews.length).toFixed(1)
                  : '5.0'} ★
              </h3>
              <span className="mod-stat-sub">Mức độ hài lòng: 98%</span>
            </div>
            <div className="moderation-stat-card">
              <span className="mod-stat-label">Đang Hiển Thị Công Khai</span>
              <h3 className="mod-stat-val text-emerald-500">
                {adminReviews.filter((r) => r.isVisible).length}
              </h3>
              <span className="mod-stat-sub">Khách hàng nhìn thấy</span>
            </div>
            <div className="moderation-stat-card">
              <span className="mod-stat-label">Đã Ẩn Kiểm Duyệt</span>
              <h3 className="mod-stat-val text-rose-500">
                {adminReviews.filter((r) => !r.isVisible).length}
              </h3>
              <span className="mod-stat-sub">Tạm khóa hiển thị</span>
            </div>
          </div>

          {/* Moderation Filter Toolbar */}
          <div className="admin-toolbar-row">
            <div className="admin-search-wrapper">
              <Search size={16} className="search-icon-muted" />
              <input
                type="text"
                placeholder="Tìm đánh giá theo tên khách, nội dung, tour, mã đơn..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="moderation-filter-chips">
              <div className="filter-chip-group">
                <button
                  className={`mod-chip ${reviewFilter === 'ALL' ? 'active' : ''}`}
                  onClick={() => setReviewFilter('ALL')}
                >
                  Tất cả trạng thái
                </button>
                <button
                  className={`mod-chip ${reviewFilter === 'VISIBLE' ? 'active' : ''}`}
                  onClick={() => setReviewFilter('VISIBLE')}
                >
                  Đang hiển thị
                </button>
                <button
                  className={`mod-chip ${reviewFilter === 'HIDDEN' ? 'active' : ''}`}
                  onClick={() => setReviewFilter('HIDDEN')}
                >
                  Đã ẩn
                </button>
              </div>

              <select
                value={starFilter}
                onChange={(e) => setStarFilter(e.target.value)}
                className="mod-select-star"
              >
                <option value="ALL">Tất cả số sao</option>
                <option value="5">5 Sao (Tuyệt vời)</option>
                <option value="4">4 Sao (Rất tốt)</option>
                <option value="3">1 - 3 Sao (Cần hỗ trợ)</option>
              </select>
            </div>
          </div>

          {/* Reviews List */}
          <div className="moderation-reviews-list">
            {filteredReviews.length === 0 ? (
              <div className="admin-empty-state">
                <Star size={36} className="text-amber-400" />
                <h4>Không tìm thấy đánh giá nào</h4>
                <p>Thử điều chỉnh bộ lọc hoặc từ khóa tìm kiếm của bạn.</p>
              </div>
            ) : (
              filteredReviews.map((review) => (
                <div
                  key={review.id}
                  className={`moderation-review-card ${!review.isVisible ? 'is-hidden-review' : ''}`}
                >
                  <div className="mod-review-header">
                    <div className="mod-author-info">
                      <img
                        src={review.authorAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'}
                        alt={review.authorName}
                        className="mod-author-avatar"
                      />
                      <div>
                        <div className="mod-author-name-row">
                          <span className="mod-author-name">{review.authorName}</span>
                          <span className="verified-booking-badge" title="Chính sách minh bạch: Đã hoàn thành chuyến đi">
                            <CheckCircle size={12} />
                            Đơn đã hoàn thành: {review.bookingCode}
                          </span>
                        </div>
                        <span className="mod-review-tour-title">{review.tourTitle} · {review.date}</span>
                      </div>
                    </div>

                    <div className="mod-review-status-col">
                      <div className="mod-stars-row">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            size={16}
                            className={s <= review.rating ? 'star-filled text-amber-500 fill-amber-500' : 'star-empty text-slate-300'}
                          />
                        ))}
                        <span className="rating-score-num">({review.rating}/5)</span>
                      </div>
                      <span className={`mod-visibility-badge ${review.isVisible ? 'badge-visible' : 'badge-hidden'}`}>
                        {review.isVisible ? 'Đang công khai' : 'Đã ẩn'}
                      </span>
                    </div>
                  </div>

                  {/* Comment Body */}
                  <p className="mod-review-comment">{review.comment}</p>

                  {/* Attached Photos */}
                  {review.photos && review.photos.length > 0 && (
                    <div className="mod-review-photos-row">
                      {review.photos.map((img, idx) => (
                        <a key={idx} href={img} target="_blank" rel="noreferrer" className="mod-photo-thumb">
                          <img src={img} alt="Ảnh thực tế chuyến đi" />
                        </a>
                      ))}
                    </div>
                  )}

                  {/* Official Admin Reply Box */}
                  {review.adminReply && (
                    <div className="mod-admin-reply-box">
                      <div className="admin-reply-header">
                        <CornerDownRight size={15} className="text-primary-600" />
                        <span className="admin-reply-tag">Phản Hồi Chính Thức Từ Travel With Me</span>
                        <span className="admin-reply-date">{review.adminReplyAt}</span>
                      </div>
                      <p className="admin-reply-text">{review.adminReply}</p>
                    </div>
                  )}

                  {/* Moderation Actions Bar */}
                  <div className="mod-review-actions-bar">
                    <button
                      className={`btn btn-sm ${review.isVisible ? 'btn-outline-danger' : 'btn-outline-success'}`}
                      onClick={() => handleToggleReviewVisibility(review)}
                    >
                      {review.isVisible ? (
                        <>
                          <EyeOff size={14} />
                          <span>Ẩn Đánh Giá</span>
                        </>
                      ) : (
                        <>
                          <Eye size={14} />
                          <span>Hiển Thị Công Khai</span>
                        </>
                      )}
                    </button>

                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => handleOpenReplyModal(review)}
                    >
                      <MessageSquare size={14} />
                      <span>{review.adminReply ? 'Chỉnh Sửa Phản Hồi' : 'Gửi Phản Hồi Từ Admin'}</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* MODAL: ADMIN PHẢN HỒI ĐÁNH GIÁ CỦA KHÁCH */}
      {replyingReview && (
        <div className="modal-backdrop" onClick={() => setReplyingReview(null)}>
          <div className="modal-dialog admin-reply-dialog animate-scale-up" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3>Phản Hồi Đánh Giá Khách Hàng</h3>
                <p>Khách hàng: <strong>{replyingReview.authorName}</strong> · Đơn hàng: {replyingReview.bookingCode}</p>
              </div>
              <button className="btn-close-modal" onClick={() => setReplyingReview(null)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitReply} className="admin-reply-form">
              <div className="customer-original-review-box">
                <span className="review-box-label">Đánh giá của khách hàng ({replyingReview.rating}★):</span>
                <p>"{replyingReview.comment}"</p>
              </div>

              <div className="form-field">
                <label>Nội dung phản hồi chính thức từ Ban Quản Trị:</label>
                <textarea
                  className="form-control"
                  rows={4}
                  placeholder="Kính chào quý khách, Travel With Me xin chân thành cảm ơn những chia sẻ quý báu..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  required
                />
              </div>

              <div className="modal-footer-actions">
                <button type="button" className="btn btn-outline" onClick={() => setReplyingReview(null)}>
                  Hủy Bỏ
                </button>
                <button type="submit" className="btn btn-primary" disabled={isSubmittingReply}>
                  {isSubmittingReply ? 'Đang gửi...' : 'Đăng Phản Hồi Lên Hệ Thống'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB CONTENT: USER & RBAC ROLE MANAGEMENT (CHỈ DÀNH CHO SUPER ADMIN - 2.2) */}
      {activeTab === 'users' && isTourAdmin && (
        <div className="admin-content-card glass-panel">
          <div className="admin-section-top">
            <div>
              <h4>Quản Lý Tài Khoản & Phân Quyền Vai Trò Hệ Thống (RBAC - SQL Server dbo.users)</h4>
              <p className="text-slate-500 text-sm">
                Chỉ tài khoản Super Admin mới có quyền nâng/hạ vai trò giữa Khách hàng (USER), Nhân viên vận hành (STAFF) và Quản trị viên (SUPER_ADMIN)
              </p>
            </div>
          </div>

          {roleUpdateMsg && (
            <div
              style={{
                background: '#ecfdf5',
                border: '1px solid #6ee7b7',
                color: '#065f46',
                padding: '10px 16px',
                borderRadius: '10px',
                marginBottom: '16px',
                fontSize: '0.86rem',
                fontWeight: 700
              }}
            >
              ✅ {roleUpdateMsg}
            </div>
          )}

          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Họ và Tên</th>
                  <th>Email Đăng Nhập</th>
                  <th>Vai Trò Hiện Tại</th>
                  <th>Phân Quyền Nhanh (SQL Server)</th>
                </tr>
              </thead>
              <tbody>
                {systemUsers.map((u) => (
                  <tr key={u.userId}>
                    <td>
                      <strong>#{u.userId}</strong>
                    </td>
                    <td>
                      <strong>{u.fullName}</strong>
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span
                        className={`badge ${
                          u.role === 'SUPER_ADMIN' || u.role === 'ADMIN'
                            ? 'badge-purple'
                            : u.role === 'STAFF'
                            ? 'badge-blue'
                            : 'badge-emerald'
                        }`}
                      >
                        {u.role}
                      </span>
                    </td>
                    <td>
                      <select
                        className="status-select"
                        value={u.role}
                        onChange={(e) => handleUpdateUserRole(u.userId, e.target.value)}
                      >
                        <option value="USER">USER (Khách hàng)</option>
                        <option value="STAFF">STAFF (Nhân viên vận hành)</option>
                        <option value="SUPER_ADMIN">SUPER_ADMIN (Quản trị tối cao)</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 7.6 NHẬT KÝ KIỂM TOÁN BẢO MẬT & LỊCH SỬ THAO TÁC QUẢN TRỊ (dbo.audit_logs) */}
          <div className="admin-audit-section" style={{ marginTop: '28px', paddingTop: '24px', borderTop: '1px solid #e2e8f0' }}>
            <div className="admin-section-top" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
              <div>
                <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ShieldAlert size={18} className="text-rose-500" />
                  Nhật Ký Kiểm Toán Bảo Mật & Thao Tác Quản Trị (Security Audit Logs)
                </h4>
                <p className="text-slate-500 text-sm">
                  Ghi vết mọi thay đổi phân quyền RBAC, đối soát thanh toán, soát vé QR và các lần chặn truy cập trái quyền HTTP 403 / IDOR
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <span className="badge badge-primary">Tổng: {auditSummary?.totalLogs ?? auditLogs.length}</span>
                <span className="badge badge-rose">Chặn 403 / IDOR: {auditSummary?.blockedCount ?? 0}</span>
                <select
                  className="admin-status-dropdown"
                  value={auditActionFilter}
                  onChange={(e) => setAuditActionFilter(e.target.value)}
                >
                  <option value="ALL">Tất cả hành động</option>
                  <option value="RBAC_UNAUTHORIZED_ATTEMPT">Chặn RBAC 403</option>
                  <option value="IDOR_BLOCKED">Chặn IDOR 403</option>
                  <option value="CHANGE_USER_ROLE">Thay đổi vai trò RBAC</option>
                  <option value="RECONCILE_PAYMENT">Đối soát thu bổ sung</option>
                  <option value="VERIFY_QR_CHECKIN">Soát vé QR Check-in</option>
                  <option value="VERIFY_QR_WEBHOOK">Webhook VietQR</option>
                  <option value="SWEEP_EXPIRED_BOOKINGS">Thu hồi đơn quá hạn</option>
                </select>
              </div>
            </div>

            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Thời Gian</th>
                    <th>Tác Nhân</th>
                    <th>Vai Trò</th>
                    <th>Hành Động</th>
                    <th>Đối Tượng</th>
                    <th>Mã HTTP</th>
                    <th>Chi Tiết</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs
                    .filter((l) => auditActionFilter === 'ALL' || l.actionType === auditActionFilter)
                    .slice(0, 30)
                    .map((log) => (
                      <tr key={log.logId}>
                        <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                          {log.createdAt ? new Date(log.createdAt).toLocaleString('vi-VN') : '—'}
                        </td>
                        <td><strong>{log.actorEmail || 'anonymous'}</strong></td>
                        <td><span className="badge badge-blue">{log.actorRole || 'GUEST'}</span></td>
                        <td><code>{log.actionType}</code></td>
                        <td><small>{log.targetRef || '—'}</small></td>
                        <td>
                          <span className={`badge ${Number(log.statusCode) >= 400 ? 'badge-rose' : 'badge-emerald'}`}>
                            {log.statusCode}
                          </span>
                        </td>
                        <td style={{ maxWidth: '320px', fontSize: '0.82rem' }}>{log.detailMessage}</td>
                      </tr>
                    ))}
                  {auditLogs.length === 0 && (
                    <tr>
                      <td colSpan="7" className="text-center" style={{ padding: '24px', color: '#64748b' }}>
                        Chưa có bản ghi kiểm toán nào.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 7.1: ĐỐI SOÁT GIAO DỊCH VIETQR & XỬ LÝ LỆCH TIỀN */}
      {activeTab === 'payments' && (
        <div className="admin-content-card glass-panel animate-fade-in">
          <div className="moderation-stats-row">
            <div className="moderation-stat-card">
              <span className="mod-stat-label">Giao Dịch Webhook VietQR</span>
              <h3 className="mod-stat-val">{paymentSummary?.totalTransactions ?? paymentTransactions.length}</h3>
              <span className="mod-stat-sub">Lưu trữ tại dbo.payment_transactions</span>
            </div>
            <div className="moderation-stat-card">
              <span className="mod-stat-label">Đã Thu Hợp Lệ (SUCCESS)</span>
              <h3 className="mod-stat-val text-emerald-500">
                {Number(paymentSummary?.totalVerifiedAmount || 0).toLocaleString('vi-VN')} đ
              </h3>
              <span className="mod-stat-sub">{paymentSummary?.successCount ?? 0} giao dịch khớp tiền</span>
            </div>
            <div className="moderation-stat-card">
              <span className="mod-stat-label">Đơn Lệch Số Tiền (Treo QR)</span>
              <h3 className="mod-stat-val text-rose-500">
                {mismatchBookings.filter((b) => b.paymentStatus === 'AMOUNT_MISMATCH').length} đơn
              </h3>
              <span className="mod-stat-sub">Cần nhân viên đối soát thu bổ sung</span>
            </div>
            <div className="moderation-stat-card">
              <span className="mod-stat-label">Quá Hạn / Thất Bại</span>
              <h3 className="mod-stat-val text-amber-500">{paymentSummary?.expiredCount ?? 0} GD</h3>
              <span className="mod-stat-sub">Tự động thu hồi chỗ trống</span>
            </div>
          </div>

          {/* Đơn cần đối soát thu bổ sung */}
          {mismatchBookings.length > 0 && (
            <div className="week7-mismatch-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertTriangle size={18} className="text-amber" />
                  Đơn Chờ Thanh Toán / Lệch Số Tiền Cần Đối Soát ({mismatchBookings.length})
                </h4>
              </div>
              <div className="week7-mismatch-grid">
                {mismatchBookings.map((mb) => {
                  const isMismatch = mb.paymentStatus === 'AMOUNT_MISMATCH';
                  return (
                    <div key={mb.bookingCode} className={`week7-mismatch-card ${isMismatch ? 'is-mismatch' : ''}`}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>{mb.bookingCode}</strong>
                        <span className={`badge ${isMismatch ? 'badge-rose' : 'badge-amber'}`}>
                          {isMismatch ? 'LỆCH SỐ TIỀN' : 'CHỜ THANH TOÁN'}
                        </span>
                      </div>
                      <div className="week7-mismatch-meta">
                        <span>Khách: <strong>{mb.contactName}</strong> ({mb.contactPhone})</span>
                        <span>Tour: {mb.tourTitle}</span>
                        <span>
                          Giá đơn: <strong>{Number(mb.finalAmount).toLocaleString('vi-VN')} đ</strong> • Đã nhận:{' '}
                          <strong>{Number(mb.alreadyPaidAmount || 0).toLocaleString('vi-VN')} đ</strong>
                        </span>
                        {mb.shortfallAmount > 0 && (
                          <span style={{ color: '#be123c', fontWeight: 700 }}>
                            Còn thiếu: -{Number(mb.shortfallAmount).toLocaleString('vi-VN')} đ
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={reconcilingCode === mb.bookingCode}
                        onClick={() => handleReconcileBooking(mb.bookingCode, mb.shortfallAmount)}
                      >
                        <CheckCircle size={14} />
                        <span>
                          {reconcilingCode === mb.bookingCode
                            ? 'Đang đối soát...'
                            : 'Xác nhận Thu bổ sung & Cấp vé QR'}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bộ lọc & Bảng lịch sử giao dịch */}
          <div className="admin-quick-chips-row" style={{ marginTop: '16px' }}>
            {['ALL', 'SUCCESS', 'AMOUNT_MISMATCH', 'EXPIRED', 'FAILED'].map((st) => (
              <button
                key={st}
                className={`quick-chip ${txStatusFilter === st ? 'active' : ''}`}
                onClick={() => setTxStatusFilter(st)}
              >
                {st === 'ALL' ? 'Tất cả GD' : st}
              </button>
            ))}
          </div>

          <div className="table-responsive admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Mã GD Ngân Hàng</th>
                  <th>Mã Đơn</th>
                  <th>Khách Hàng</th>
                  <th>Dự Kiến</th>
                  <th>Thực Nhận</th>
                  <th>Trạng Thái</th>
                  <th>Ghi Chú Đối Soát</th>
                  <th>Thời Gian</th>
                </tr>
              </thead>
              <tbody>
                {paymentTransactions
                  .filter((tx) => txStatusFilter === 'ALL' || tx.txStatus === txStatusFilter)
                  .map((tx) => (
                    <tr key={tx.transactionId || tx.gatewayTxId}>
                      <td><code>{tx.gatewayTxId}</code></td>
                      <td><strong>{tx.bookingCode}</strong></td>
                      <td>{tx.contactName || '—'}</td>
                      <td>{Number(tx.expectedAmount || 0).toLocaleString('vi-VN')} đ</td>
                      <td>
                        <strong className={tx.txStatus === 'SUCCESS' ? 'text-emerald' : 'text-rose'}>
                          {Number(tx.paidAmount || 0).toLocaleString('vi-VN')} đ
                        </strong>
                      </td>
                      <td>
                        <span className={`badge ${tx.txStatus === 'SUCCESS' ? 'badge-emerald' : tx.txStatus === 'AMOUNT_MISMATCH' ? 'badge-rose' : 'badge-amber'}`}>
                          {tx.txStatus}
                        </span>
                      </td>
                      <td style={{ maxWidth: '300px', fontSize: '0.82rem' }}>{tx.note}</td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                        {tx.createdAt ? new Date(tx.createdAt).toLocaleString('vi-VN') : '—'}
                      </td>
                    </tr>
                  ))}
                {paymentTransactions.length === 0 && (
                  <tr>
                    <td colSpan="8" className="text-center" style={{ padding: '24px', color: '#64748b' }}>
                      Chưa có giao dịch Webhook VietQR nào trong hệ thống.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB CONTENT 7.2: SOÁT VÉ & CHECK-IN QR TẠI ĐIỂM KHỞI HÀNH (QR GATEKEEPER) */}
      {activeTab === 'checkin' && (
        <div className="admin-content-card glass-panel animate-fade-in">
          <div className="week7-gatekeeper-grid">
            <div className="week7-gatekeeper-form-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                <div className="bento-icon-box bg-blue-subtle">
                  <QrCode size={22} className="text-primary-600" />
                </div>
                <div>
                  <h4 style={{ margin: 0 }}>Soát Vé & Check-in Khởi Hành (QR Gatekeeper)</h4>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: '#64748b' }}>
                    Kiểm tra 4 bước bảo mật trên SQL Server: Tồn tại đơn, Đã thanh toán PAID, Chưa hủy/quá hạn, Chống check-in trùng
                  </p>
                </div>
              </div>

              <form onSubmit={handleVerifyCheckin} className="week7-qr-form">
                <input
                  type="text"
                  placeholder="Nhập hoặc quét mã vé QR (VD: QR-TWM-...-VERIFIED-... hoặc TWM-...)"
                  value={qrScanInput}
                  onChange={(e) => setQrScanInput(e.target.value)}
                />
                <button type="submit" className="btn btn-primary" disabled={checkinLoading || !qrScanInput.trim()}>
                  <BadgeCheck size={16} />
                  <span>{checkinLoading ? 'Đang kiểm tra...' : 'Xác thực & Check-in'}</span>
                </button>
              </form>

              <div className="week7-quick-picks">
                <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>Chọn nhanh đơn để kiểm thử:</span>
                <div className="week7-quick-pick-chips">
                  {effectiveBookings.slice(0, 6).map((b) => (
                    <button
                      key={b.bookingCode}
                      type="button"
                      className="quick-chip"
                      onClick={() => {
                        const codeToTest = b.qrCodeToken || b.bookingCode;
                        setQrScanInput(codeToTest);
                        handleVerifyCheckin(null, codeToTest);
                      }}
                    >
                      {b.bookingCode} ({b.paymentStatus === 'PAID' ? 'PAID ✅' : b.paymentStatus})
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {checkinResult && (
              <div className={`week7-checkin-result ${checkinResult.ok ? 'is-valid' : 'is-invalid'}`}>
                <div className="week7-checkin-result-head">
                  {checkinResult.ok ? (
                    <CheckCircle size={26} className="text-emerald" />
                  ) : (
                    <ShieldAlert size={26} className="text-rose" />
                  )}
                  <div>
                    <strong>{checkinResult.ok ? 'VÉ HỢP LỆ — ĐÃ CHECK-IN (IN_TOUR)' : `TỪ CHỐI CHECK-IN (${checkinResult.code})`}</strong>
                    <p style={{ margin: '4px 0 0' }}>{checkinResult.message}</p>
                  </div>
                </div>

                {checkinResult.data && (
                  <div className="week7-checkin-details">
                    <div><strong>Mã đơn:</strong> {checkinResult.data.bookingCode}</div>
                    <div><strong>Khách hàng:</strong> {checkinResult.data.contactName} ({checkinResult.data.contactPhone})</div>
                    <div><strong>Hành trình:</strong> {checkinResult.data.tourTitle}</div>
                    <div><strong>Số khách:</strong> {checkinResult.data.totalPassengers} ({checkinResult.data.numAdults} NL, {checkinResult.data.numChildren} TE)</div>
                    {Array.isArray(checkinResult.data.passengers) && checkinResult.data.passengers.length > 0 && (
                      <div style={{ marginTop: '8px' }}>
                        <strong>Danh sách hành khách đi cùng:</strong>
                        <ul style={{ margin: '6px 0 0', paddingLeft: '18px', fontSize: '0.84rem' }}>
                          {checkinResult.data.passengers.map((p, idx) => (
                            <li key={idx}>
                              {p.fullName || p.name || 'Hành khách'} ({p.type || 'ADULT'}) {p.idCard ? `• CCCD: ${p.idCard}` : ''} {p.notes ? `• Ghi chú: ${p.notes}` : ''}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT 7.3: QUẢN LÝ YÊU CẦU TOUR ĐOÀN & B2B / MICE */}
      {activeTab === 'customTours' && (
        <div className="admin-content-card glass-panel animate-fade-in">
          <div className="admin-section-top" style={{ marginBottom: '16px' }}>
            <div>
              <h4>Danh Sách Yêu Cầu Thiết Kế Tour Đoàn, Teambuilding & Gala Dinner (dbo.custom_tour_requests)</h4>
              <p className="text-slate-500 text-sm">
                Đồng bộ trực tiếp từ form Trang chủ, cho phép Nhân viên Vận hành tiếp nhận, ghi chú báo giá và chuyển trạng thái đoàn
              </p>
            </div>
          </div>

          <div className="week7-b2b-list">
            {customTourRequests.map((reqItem) => (
              <div key={reqItem.requestId || reqItem.requestCode} className="week7-b2b-card">
                <div className="week7-b2b-head">
                  <div>
                    <code className="code-text">{reqItem.requestCode}</code>
                    <h4 style={{ margin: '4px 0 2px' }}>{reqItem.contactName}</h4>
                    <span style={{ fontSize: '0.84rem', color: '#475569' }}>
                      📞 {reqItem.contactPhone} • 📍 {reqItem.destination || 'Theo yêu cầu'} • 👥 {reqItem.guestCount || 'Chưa rõ'} • 📅 {reqItem.departureDate || 'Linh hoạt'} • 💰 {reqItem.estimatedBudget || 'Thỏa thuận'}
                    </span>
                  </div>
                  <span className={`badge ${reqItem.requestStatus === 'CONFIRMED' || reqItem.requestStatus === 'QUOTED' ? 'badge-emerald' : reqItem.requestStatus === 'CANCELLED' ? 'badge-rose' : 'badge-blue'}`}>
                    {reqItem.requestStatus}
                  </span>
                </div>

                {reqItem.specialRequirements && (
                  <p className="week7-b2b-req">
                    <strong>Yêu cầu chi tiết:</strong> {reqItem.specialRequirements}
                  </p>
                )}

                <div className="week7-b2b-actions">
                  <input
                    type="text"
                    placeholder="Nhập phương án báo giá / ghi chú điều hành..."
                    value={customNotesDraft[reqItem.requestId] ?? reqItem.staffNotes ?? ''}
                    onChange={(e) =>
                      setCustomNotesDraft((prev) => ({ ...prev, [reqItem.requestId]: e.target.value }))
                    }
                  />
                  <select
                    className="status-select"
                    value={reqItem.requestStatus}
                    disabled={updatingCustomId === reqItem.requestId}
                    onChange={(e) => handleUpdateCustomTour(reqItem, e.target.value)}
                  >
                    <option value="NEW">NEW (Mới tiếp nhận)</option>
                    <option value="CONTACTED">CONTACTED (Đã liên hệ)</option>
                    <option value="QUOTED">QUOTED (Đã gửi báo giá)</option>
                    <option value="CONFIRMED">CONFIRMED (Đã chốt đoàn)</option>
                    <option value="CANCELLED">CANCELLED (Hủy yêu cầu)</option>
                  </select>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={updatingCustomId === reqItem.requestId}
                    onClick={() => handleUpdateCustomTour(reqItem, reqItem.requestStatus === 'NEW' ? 'QUOTED' : reqItem.requestStatus)}
                  >
                    Lưu báo giá
                  </button>
                </div>
              </div>
            ))}
            {customTourRequests.length === 0 && (
              <div className="admin-empty-state">
                <Building2 size={36} className="text-slate-300" />
                <h4>Chưa có yêu cầu Tour Đoàn nào</h4>
                <p>Các yêu cầu từ form "Nhận lịch trình & báo giá đoàn" trên Trang chủ sẽ xuất hiện tại đây.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
