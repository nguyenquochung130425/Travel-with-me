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
import { useLocale } from '../context/LocaleContext';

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
  currentAdminId,
  onCreateTour,
  onUpdateTour,
  onDeleteTour,
  onRefreshTours,
  revenueChart,
  dashboardSummary
}) {
  const { language, tx, formatPrice, translateCategory } = useLocale();
  const isEn = language === 'en';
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
      setOpsBanner({
        type: 'error',
        text: tx('Truy cập trái quyền: Chỉ Super Admin mới có quyền thay đổi vai trò tài khoản!', 'Unauthorized: Only Super Admin can update account roles!')
      });
      return;
    }
    if (String(userId) === String(currentAdminId)) {
      setOpsBanner({
        type: 'error',
        text: tx(
          'Quản trị viên không thể tự thay đổi vai trò của chính mình. Chỉ được phân quyền cho các tài khoản khác!',
          'Admins cannot modify their own role. You may only assign roles to other accounts!'
        )
      });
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
        setOpsBanner({ type: 'error', text: json.message || tx('Không thể cập nhật vai trò người dùng.', 'Unable to update user role.') });
      }
    } catch {
      setOpsBanner({ type: 'error', text: tx('Lỗi kết nối khi cập nhật phân quyền người dùng.', 'Connection error while updating user role.') });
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
      return effectiveChart.map((item) => {
        if (!isEn) return item;
        const mLabel = String(item.month || '').replace(/^Tháng\s*/i, 'Month ');
        return {
          ...item,
          month: mLabel,
          label: item.val !== undefined ? `${item.val}M VND` : item.label
        };
      });
    }
    const monthMap = {};
    effectiveBookings.forEach((b) => {
      if (['PAID', 'CONFIRMED', 'COMPLETED', 'IN_TOUR'].includes(b.status) && b.createdAt) {
        const d = new Date(b.createdAt);
        const m = d.getMonth() + 1;
        const key = isEn ? `Month ${m}` : `Tháng ${m}`;
        monthMap[key] = (monthMap[key] || 0) + Number(b.finalAmount || 0);
      }
    });

    const defaultMonths = isEn
      ? ['Month 5', 'Month 6', 'Month 7', 'Month 8', 'Month 9', 'Month 10']
      : ['Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10'];
    return defaultMonths.map((m) => {
      const rev = monthMap[m] || 0;
      const millions = (rev / 1000000).toFixed(rev % 1000000 === 0 ? 0 : 1);
      return {
        month: m,
        revenue: rev,
        val: Number(millions),
        label: isEn ? `${millions}M` : `${millions} triệu`
      };
    });
  }, [effectiveChart, effectiveBookings, isEn]);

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
      setOpsBanner({ type: 'error', text: tx('Trình duyệt đang chặn cửa sổ popup in hóa đơn. Vui lòng cho phép popup!', 'Browser blocked invoice popup window. Please allow popups!') });
      return;
    }
    win.document.write(`
      <!doctype html>
      <html lang="${isEn ? 'en' : 'vi'}">
      <head>
        <meta charset="utf-8" />
        <title>${isEn ? 'E-Invoice' : 'Hóa Đơn Điện Tử'} - ${esc(b.bookingCode)}</title>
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
            <div class="brand">TRAVEL WITH ME — ${isEn ? 'ELECTRONIC INVOICE' : 'HÓA ĐƠN ĐIỆN TỬ'}</div>
            <div class="sub">${isEn ? 'Travel With Me Tour Operator' : 'Công ty Du lịch Lữ hành Travel With Me'} • Hotline: 1900 6868</div>
          </div>
          <div style="text-align:right">
            <div><strong>${isEn ? 'Booking Code:' : 'Mã đơn:'}</strong> ${esc(b.bookingCode)}</div>
            <div class="sub">${isEn ? 'Issued:' : 'Ngày xuất:'} ${new Date().toLocaleString(isEn ? 'en-US' : 'vi-VN')}</div>
            <span class="badge">${esc(b.paymentStatus)} / ${esc(b.status)}</span>
          </div>
        </div>
        <p><strong>${isEn ? 'Customer:' : 'Khách hàng:'}</strong> ${esc(b.contactName)} &nbsp;|&nbsp; <strong>${isEn ? 'Phone:' : 'SĐT:'}</strong> ${esc(b.contactPhone)} &nbsp;|&nbsp; <strong>Email:</strong> ${esc(b.contactEmail)}</p>
        <table>
          <thead><tr><th>${isEn ? 'Tour Package' : 'Hành trình Tour'}</th><th>${isEn ? 'Departure' : 'Ngày đi'}</th><th>${isEn ? 'Passengers' : 'Số khách'}</th><th>${isEn ? 'Amount' : 'Thành tiền'}</th></tr></thead>
          <tbody>
            <tr>
              <td>${esc(b.tourTitle)}</td>
              <td>${esc(b.departureDate)}</td>
              <td>${b.totalPassengers} (${b.numAdults} ${isEn ? 'Adults' : 'NL'}, ${b.numChildren} ${isEn ? 'Children' : 'TE'})</td>
              <td>${esc(formatPrice(b.finalAmount || 0))}</td>
            </tr>
          </tbody>
        </table>
        <div class="total">${isEn ? 'Total Paid:' : 'Tổng thanh toán:'} ${esc(formatPrice(b.finalAmount || 0))}</div>
        <div class="qr-box">
          <strong>${isEn ? 'Boarding Pass QR Code:' : 'Mã vé điện tử Boarding Pass QR:'}</strong> ${esc(b.qrCodeToken || (isEn ? 'Locked (Awaiting Payment)' : 'Chưa mở khóa (Chờ thanh toán)'))}
        </div>
        <div style="margin-top:24px;text-align:center">
          <button onclick="window.print()" style="padding:10px 20px;background:#2563eb;color:#fff;border:none;border-radius:8px;cursor:pointer;font-weight:700">${isEn ? 'Print / Save PDF Invoice' : 'In / Lưu PDF Hóa Đơn'}</button>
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
        setOpsBanner({ type: 'error', text: json.message || tx('Không thể đối soát đơn hàng.', 'Unable to reconcile booking.') });
      }
    } catch {
      setOpsBanner({ type: 'error', text: tx('Lỗi kết nối khi đối soát giao dịch VietQR.', 'Connection error while reconciling VietQR transaction.') });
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
        message: tx('Lỗi kết nối máy chủ khi kiểm tra vé QR.', 'Server connection error while validating QR ticket.')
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
        setOpsBanner({ type: 'error', text: json.message || tx('Không thể cập nhật yêu cầu tour đoàn.', 'Unable to update group tour request.') });
      }
    } catch {
      setOpsBanner({ type: 'error', text: tx('Lỗi kết nối khi cập nhật yêu cầu B2B.', 'Connection error while updating B2B request.') });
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
        setOpsBanner({ type: 'error', text: json.message || tx('Không thể quét đơn quá hạn.', 'Unable to sweep expired bookings.') });
      }
    } catch {
      setOpsBanner({ type: 'error', text: tx('Lỗi kết nối khi thu hồi đơn quá hạn.', 'Connection error while sweeping expired bookings.') });
    } finally {
      setSweepingExpired(false);
    }
  };

  const handleDeleteTour = async (tour) => {
    const msg = tx(
      `Ngừng kinh doanh tour "${tour.title}"? Tour và lịch sử đơn đặt vẫn được giữ trong SQL Server.`,
      `Deactivate tour "${tour.title}"? Tour data and booking history will remain preserved in SQL Server.`
    );
    if (!window.confirm(msg)) return;
    setTourActionError('');
    try {
      await onDeleteTour(tour);
    } catch (error) {
      setTourActionError(error.message || tx('Không thể ngừng kinh doanh tour.', 'Unable to deactivate tour.'));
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
        return { label: tx('Đã xác nhận', 'Confirmed'), colorClass: 'badge-confirmed', dotColor: '#10b981' };
      case 'PAID':
        return { label: tx('Đã thanh toán', 'Paid'), colorClass: 'badge-paid', dotColor: '#0ea5e9' };
      case 'IN_TOUR':
        return { label: tx('Đang đi tour', 'In Tour'), colorClass: 'badge-intour', dotColor: '#3b82f6' };
      case 'COMPLETED':
        return { label: tx('Hoàn thành', 'Completed'), colorClass: 'badge-completed', dotColor: '#8b5cf6' };
      case 'CANCELLED':
        return { label: tx('Đã hủy vé', 'Cancelled'), colorClass: 'badge-cancelled', dotColor: '#f43f5e' };
      case 'EXPIRED':
      case 'PAYMENT_FAILED':
        return { label: tx('Quá hạn TT', 'Expired'), colorClass: 'badge-cancelled', dotColor: '#64748b' };
      case 'REFUNDED':
        return { label: tx('Đã hoàn tiền', 'Refunded'), colorClass: 'badge-refunded', dotColor: '#f59e0b' };
      case 'PENDING_PAYMENT':
      default:
        return { label: tx('Chờ thanh toán', 'Pending Payment'), colorClass: 'badge-pending', dotColor: '#eab308' };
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
        setOpsBanner({ type: 'error', text: data.message || tx('Không có quyền kiểm duyệt đánh giá', 'Not authorized to moderate reviews') });
      }
    } catch (err) {
      console.error('[handleToggleReviewVisibility] Lỗi:', err);
      setOpsBanner({ type: 'error', text: tx('Lỗi kết nối khi kiểm duyệt đánh giá.', 'Connection error while moderating review.') });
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
        setOpsBanner({ type: 'success', text: data.message || tx('Đã gửi phản hồi chính thức thành công!', 'Official reply posted successfully!') });
      } else {
        setOpsBanner({ type: 'error', text: data.message || tx('Không thể gửi phản hồi.', 'Unable to post reply.') });
      }
    } catch (err) {
      console.error('[handleSubmitReply] Lỗi:', err);
      setOpsBanner({ type: 'error', text: tx('Lỗi kết nối khi gửi phản hồi.', 'Connection error while posting reply.') });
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
        setOpsBanner({ type: 'error', text: json.message || tx('Không thể tạo mã khuyến mãi', 'Unable to create coupon') });
      }
    } catch {
      setOpsBanner({ type: 'error', text: tx('Lỗi kết nối khi tạo mã giảm giá.', 'Connection error while creating coupon.') });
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
        setOpsBanner({ type: 'success', text: tx(`Đã ${!coupon.isActive ? 'kích hoạt' : 'tạm dừng'} mã ${coupon.code}`, `Coupon ${coupon.code} ${!coupon.isActive ? 'activated' : 'paused'}`) });
        await loadDataFromSql(false);
      } else {
        setOpsBanner({ type: 'error', text: json.message || tx('Không thể cập nhật mã giảm giá', 'Unable to update coupon') });
      }
    } catch {
      setOpsBanner({ type: 'error', text: tx('Lỗi kết nối khi cập nhật coupon.', 'Connection error while updating coupon.') });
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
        setOpsBanner({ type: 'error', text: json.message || tx('Không thể cập nhật suất đặt lịch trình.', 'Unable to update schedule capacity.') });
      }
    } catch {
      setOpsBanner({ type: 'error', text: tx('Lỗi kết nối khi cập nhật lịch khởi hành.', 'Connection error while updating schedule.') });
    } finally {
      setUpdatingScheduleId('');
    }
  };

  // Xóa toàn bộ Cache (Flush Cache - Chỉ dành cho Super Admin)
  const handleFlushCache = async () => {
    if (!isTourAdmin) {
      setOpsBanner({ type: 'error', text: tx('Truy cập trái quyền: Chỉ Super Admin mới có quyền xóa Cache hệ thống!', 'Unauthorized: Only Super Admin can flush system cache!') });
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
        setOpsBanner({ type: 'error', text: json.message || tx('Không có quyền xóa Cache', 'Unauthorized to flush cache') });
        return;
      }
      const statsRes = await fetch('/api/cache/stats', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      }).then((r) => r.json());
      if (statsRes.success) setCacheStats(statsRes.data);
      setOpsBanner({ type: 'success', text: tx('Đã dọn dẹp toàn bộ bộ nhớ đệm (Flush Cache) thành công!', 'System cache flushed successfully!') });
    } catch (err) {
      console.error('[handleFlushCache] Lỗi:', err);
      setOpsBanner({ type: 'error', text: tx('Lỗi kết nối khi xóa bộ nhớ đệm.', 'Connection error while flushing cache.') });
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
                <span className="admin-modal-kicker">{tx('Chi Tiết Đơn Đặt Tour SQL Server', 'SQL Server Booking Details')}</span>
                <h3 className="admin-modal-title">{tx('Mã Đơn:', 'Booking Code:')} {selectedBookingDetail.bookingCode}</h3>
              </div>
              <button className="admin-modal-close" onClick={() => setSelectedBookingDetail(null)}>
                <X size={20} />
              </button>
            </div>

            <div className="admin-modal-body">
              <div className="admin-detail-grid">
                <div className="detail-item">
                  <span className="detail-label">{tx('Khách Hàng:', 'Customer:')}</span>
                  <strong>{selectedBookingDetail.contactName}</strong>
                </div>
                <div className="detail-item">
                  <span className="detail-label">{tx('Số Điện Thoại:', 'Phone Number:')}</span>
                  <strong>{selectedBookingDetail.contactPhone}</strong>
                </div>
                <div className="detail-item">
                  <span className="detail-label">Email:</span>
                  <span>{selectedBookingDetail.contactEmail}</span>
                </div>
                <div className="detail-item">
                  <span className="detail-label">{tx('Phương Thức:', 'Payment Method:')}</span>
                  <span className="badge badge-emerald">{selectedBookingDetail.paymentMethod || 'VNPAY'}</span>
                </div>
              </div>

              <div className="admin-detail-tour-box">
                <h4>{selectedBookingDetail.tourTitle}</h4>
                <div className="tour-box-meta">
                  <span>{tx('Khởi hành:', 'Departure:')} <strong>{selectedBookingDetail.departureDate}</strong></span>
                  {selectedBookingDetail.returnDate && (
                    <span>{tx('Ngày về:', 'Return:')} <strong>{selectedBookingDetail.returnDate}</strong></span>
                  )}
                  <span>
                    {tx('Số lượng:', 'Guests:')} <strong>{selectedBookingDetail.totalPassengers} {tx('hành khách', 'passengers')}</strong> ({selectedBookingDetail.numAdults} {tx('người lớn', 'adults')}, {selectedBookingDetail.numChildren} {tx('trẻ em', 'children')})
                  </span>
                </div>
              </div>

              <div className="admin-detail-summary-row">
                <div>
                  <span className="detail-label">{tx('Mã vé điện tử (QR Ticket Code):', 'E-Ticket Code (QR Ticket):')}</span>
                  <div className="qr-token-pill">
                    <code>{selectedBookingDetail.qrCodeToken || `QR-${selectedBookingDetail.bookingCode}`}</code>
                  </div>
                </div>
                <div className="text-right">
                  <span className="detail-label">{tx('Tổng tiền thực thanh toán:', 'Total Paid Amount:')}</span>
                  <h3 className="text-emerald font-bold">{formatPrice(selectedBookingDetail.finalAmount)}</h3>
                </div>
              </div>

              {selectedBookingDetail.specialNotes && (
                <div className="admin-detail-notes">
                  <span className="detail-label">{tx('Ghi chú đặc biệt:', 'Special Notes:')}</span>
                  <p>{selectedBookingDetail.specialNotes}</p>
                </div>
              )}
            </div>

            <div className="admin-modal-footer">
              <div className="status-selector-inline">
                <span className="detail-label mr-2">{tx('Trạng thái:', 'Status:')}</span>
                <select
                  className={`status-select status-${selectedBookingDetail.status?.toLowerCase()}`}
                  value={selectedBookingDetail.status}
                  onChange={(e) => handleStatusChange(selectedBookingDetail.id, e.target.value)}
                >
                  <option value="PENDING_PAYMENT">{tx('Chờ thanh toán', 'Pending Payment')}</option>
                  <option value="PAID">{tx('Đã thanh toán', 'Paid')}</option>
                  <option value="CONFIRMED">{tx('Đã xác nhận', 'Confirmed')}</option>
                  <option value="IN_TOUR">{tx('Đang đi tour', 'In Tour')}</option>
                  <option value="COMPLETED">{tx('Hoàn thành', 'Completed')}</option>
                  <option value="CANCELLED">{tx('Hủy vé', 'Cancelled')}</option>
                  <option value="EXPIRED">{tx('Quá hạn TT', 'Expired')}</option>
                  <option value="REFUNDED">{tx('Đã hoàn tiền', 'Refunded')}</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => handlePrintEInvoice(selectedBookingDetail)}
                >
                  <Printer size={14} />
                  <span>{tx('In Hóa đơn (PDF)', 'Print Invoice (PDF)')}</span>
                </button>
                <button className="btn btn-primary btn-sm" onClick={() => setSelectedBookingDetail(null)}>
                  {tx('Đóng', 'Close')}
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
          <h2 className="admin-page-title">{tx('Hệ Thống Quản Trị Doanh Nghiệp (Admin Portal)', 'Enterprise Operations Console (Admin Portal)')}</h2>
          <p className="admin-page-sub">
            {tx(
              'Trung tâm điều phối booking, phân tích tăng trưởng doanh thu & quản lý suất đặt liên kết trực tiếp database',
              'Central hub for booking orchestration, revenue analytics & real-time SQL Server inventory management'
            )}
          </p>
        </div>

        <div className="admin-header-actions">
          <button
            className="btn btn-outline btn-sm"
            onClick={handleSweepExpired}
            disabled={sweepingExpired}
            title={tx('Quét đơn chờ thanh toán quá 15 phút và thu hồi chỗ trống', 'Sweep bookings overdue >15 min and release locked slots')}
          >
            <TimerReset size={15} />
            <span>{sweepingExpired ? tx('Đang quét...', 'Sweeping...') : tx('Thu hồi quá hạn 15p', 'Sweep Expired (15m)')}</span>
          </button>

          <button
            className={`btn btn-outline btn-sm admin-refresh-btn ${isRefreshing ? 'is-spinning' : ''}`}
            onClick={() => loadDataFromSql(true)}
            title={tx('Đồng bộ dữ liệu tức thì từ SQL Server', 'Sync live data from SQL Server')}
          >
            <RefreshCw size={15} className={isRefreshing ? 'animate-spin' : ''} />
            <span>{isRefreshing ? tx('Đang đồng bộ...', 'Syncing...') : tx('Đồng bộ tức thì', 'Live Sync')}</span>
          </button>

          <button className="btn btn-outline btn-sm" onClick={handleExportManifestCSV}>
            <FileSpreadsheet size={15} />
            <span>{tx('Manifest Đoàn (CSV)', 'Group Manifest (CSV)')}</span>
          </button>

          {isTourAdmin && (
            <button className="btn btn-outline btn-sm" onClick={handleExportFinancialCSV}>
              <Download size={15} />
              <span>{tx('Báo cáo VietQR', 'VietQR Report')}</span>
            </button>
          )}

          <button className="btn btn-primary btn-sm admin-export-btn" onClick={handleExportCSV}>
            <Download size={15} />
            <span>{tx('Xuất CSV Đơn', 'Export Bookings CSV')}</span>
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
          <strong>💼 {tx('Chế độ Nhân viên Vận hành (STAFF - Phân quyền RBAC):', 'Operations Staff Mode (STAFF - RBAC):')}</strong>{' '}
          {tx(
            'Bạn được cấp quyền theo dõi, xử lý trạng thái đơn đặt tour, kiểm soát suất đặt (Inventory), xuất danh sách đoàn CSV và phản hồi khách hàng. Các chức năng ',
            'You are authorized to monitor and update booking statuses, check inventory slots, export CSV manifests, and reply to travelers. '
          )}
          <em>{tx('Quản lý Tour, Báo cáo Doanh thu tổng thể, Xóa Cache hệ thống và Thay đổi Vai trò tài khoản', 'Tour CRUD, Revenue Overview, Cache Flush, and Role Assignment')}</em>{' '}
          {tx('chỉ dành riêng cho ', 'are restricted exclusively to ')}
          <strong>Super Admin</strong>.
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
              <span className="bento-label">{tx('Tổng doanh thu thực nhận', 'Total Net Revenue')}</span>
              <h3 className="bento-val-hero">{formatPrice(totalRevenue)}</h3>
              <p className="bento-desc text-slate-300">
                {tx(
                  `Ghi nhận từ ${effectiveBookings.filter(b => ['CONFIRMED', 'PAID', 'COMPLETED', 'IN_TOUR'].includes(b.status)).length} đơn hàng đã hoàn tất thanh toán`,
                  `Recorded from ${effectiveBookings.filter(b => ['CONFIRMED', 'PAID', 'COMPLETED', 'IN_TOUR'].includes(b.status)).length} paid & confirmed bookings`
                )}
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
            <span className="bento-label">{tx('Tổng số đơn đặt tour', 'Total Tour Bookings')}</span>
            <h3 className="bento-val">{totalBookings} {tx('đơn', 'orders')}</h3>
            <div className="bento-progress-meter">
              <div
                className="meter-fill bg-primary-600"
                style={{ width: `${totalBookings > 0 ? (completedCount / totalBookings) * 100 : 0}%` }}
              ></div>
            </div>
            <span className="bento-subtext text-primary-700">
              {tx(
                `${completedCount} chuyến đi đã hoàn thành (${totalBookings > 0 ? Math.round((completedCount / totalBookings) * 100) : 0}%)`,
                `${completedCount} trips completed (${totalBookings > 0 ? Math.round((completedCount / totalBookings) * 100) : 0}%)`
              )}
            </span>
          </div>
        </div>

        {/* Card 3: Cancellation & Refund Health */}
        <div className="bento-card glass-panel">
          <div className="bento-card-top">
            <div className="bento-icon-box bg-amber-subtle">
              <AlertTriangle size={22} className="text-amber" />
            </div>
            <span className="badge badge-emerald">{tx('Chỉ số an toàn', 'Healthy Index')}</span>
          </div>

          <div className="bento-card-body">
            <span className="bento-label">{tx('Tỷ lệ hủy tour / Hoàn tiền', 'Cancellation / Refund Rate')}</span>
            <h3 className="bento-val">{cancellationRate}%</h3>
            <div className="bento-progress-meter">
              <div
                className="meter-fill bg-amber"
                style={{ width: `${Math.min(100, Number(cancellationRate) * 3)}%` }}
              ></div>
            </div>
            <span className="bento-subtext text-amber">
              {tx(
                `${cancelledCount} đơn đã xử lý hoàn phí theo chính sách`,
                `${cancelledCount} booking(s) refunded per policy`
              )}
            </span>
          </div>
        </div>

        {/* Card 4: Inventory & Active Tours */}
        <div className="bento-card glass-panel">
          <div className="bento-card-top">
            <div className="bento-icon-box bg-emerald-subtle">
              <ShieldCheck size={22} className="text-emerald" />
            </div>
            <span className="badge badge-emerald">{tx('100% Khả dụng', '100% Active')}</span>
          </div>

          <div className="bento-card-body">
            <span className="bento-label">{tx('Tour đang kinh doanh', 'Active Catalog Tours')}</span>
            <h3 className="bento-val">{activeTourCount} {tx('tour', 'tours')}</h3>
            <div className="bento-progress-meter">
              <div className="meter-fill bg-emerald" style={{ width: '100%' }}></div>
            </div>
            <span className="bento-subtext text-emerald">
              {tx(
                'Chỗ trống được kiểm soát realtime chống overbooking',
                'Real-time inventory slot locks prevent overbooking'
              )}
            </span>
          </div>
        </div>
      </div>

      {/* REVENUE GROWTH CHART (PREMIUM INTERACTIVE DUAL-TONE PILLARS) */}
      <div className="admin-growth-chart-card glass-panel">
        <div className="chart-card-header">
          <div>
            <div className="chart-badge-title-row">
              <BarChart3 size={18} className="text-primary-600" />
              <h4>
                {tx(
                  `Biểu đồ tăng trưởng doanh thu ${computedChart.length} tháng gần nhất`,
                  `${computedChart.length}-Month Revenue Growth Chart`
                )}
              </h4>
            </div>
            <p className="chart-sub-period">
              {computedChart.length >= 2
                ? tx(
                    `Dữ liệu từ ${computedChart[0].month} đến ${computedChart[computedChart.length - 1].month} (Đồng bộ trực tiếp từ SQL Server)`,
                    `Data from ${computedChart[0].month} to ${computedChart[computedChart.length - 1].month} (Real-time SQL Server Sync)`
                  )
                : tx('Dữ liệu đồng bộ trực tiếp từ SQL Server', 'Real-time SQL Server Sync')}
            </p>
          </div>

          <div className="chart-header-summary">
            <div className="chart-stat-pill">
              <span className="stat-pill-label">
                {tx(`Tổng ${computedChart.length} tháng:`, `${computedChart.length}-Month Total:`)}
              </span>
              <strong className="stat-pill-val">
                {formatPrice(computedChart.reduce((sum, item) => sum + (Number(item.revenue) || 0), 0))}
              </strong>
            </div>
            <span className="badge badge-emerald pulse-badge">{tx('CẬP NHẬT THEO THỜI GIAN THỰC', 'REAL-TIME UPDATED')}</span>
          </div>
        </div>

        <div className="chart-bars-viewport">
          {/* Subtle horizontal background guide lines */}
          <div className="chart-grid-guides">
            <div className="guide-line"><span>{tx('120 tr', '120M')}</span></div>
            <div className="guide-line"><span>{tx('80 tr', '80M')}</span></div>
            <div className="guide-line"><span>{tx('40 tr', '40M')}</span></div>
            <div className="guide-line"><span>{tx('0 tr', '0M')}</span></div>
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
                        {isTopMonth && <span className="tooltip-badge">{tx('Kỷ Lục', 'Peak')}</span>}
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
          <span>{tx('Quản lý Đơn đặt tour', 'Bookings Management')}</span>
          <span className="tab-counter-pill">{effectiveBookings.length}</span>
        </button>

        {isTourAdmin && (
          <button
            className={`segmented-tab ${activeTab === 'tours' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('tours')}
          >
            <Compass size={16} />
            <span>{tx('Quản lý Tour', 'Tours Catalog')}</span>
            <span className="tab-counter-pill">{managedTours.length}</span>
          </button>
        )}

        <button
          className={`segmented-tab ${activeTab === 'inventory' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('inventory')}
        >
          <Activity size={16} />
          <span>{tx('Kiểm soát Suất đặt (Inventory)', 'Slot Inventory Control')}</span>
        </button>

        {isTourAdmin && (
          <button
            className={`segmented-tab ${activeTab === 'coupons' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('coupons')}
          >
            <Tag size={16} />
            <span>{tx('Khuyến mãi & Coupons', 'Promotions & Coupons')}</span>
            <span className="tab-counter-pill">{effectiveCoupons.length}</span>
          </button>
        )}

        <button
          className={`segmented-tab ${activeTab === 'reviews' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('reviews')}
        >
          <Star size={16} />
          <span>{tx('Đánh giá & Kiểm duyệt', 'Reviews & Moderation')}</span>
          <span className="tab-counter-pill">{adminReviews.length}</span>
        </button>

        <button
          className={`segmented-tab ${activeTab === 'payments' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('payments')}
        >
          <CreditCard size={16} />
          <span>{tx('Đối soát VietQR', 'VietQR Reconciliation')}</span>
          <span className="tab-counter-pill">{paymentTransactions.length}</span>
        </button>

        <button
          className={`segmented-tab ${activeTab === 'checkin' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('checkin')}
        >
          <QrCode size={16} />
          <span>{tx('Soát vé QR', 'QR Check-in')}</span>
        </button>

        <button
          className={`segmented-tab ${activeTab === 'customTours' ? 'is-active' : ''}`}
          onClick={() => setActiveTab('customTours')}
        >
          <Building2 size={16} />
          <span>{tx('Tour Đoàn (B2B)', 'Group Tours (B2B)')}</span>
          <span className="tab-counter-pill">{customTourRequests.length}</span>
        </button>

        {isTourAdmin && (
          <button
            className={`segmented-tab ${activeTab === 'users' ? 'is-active' : ''}`}
            onClick={() => setActiveTab('users')}
          >
            <Users size={16} />
            <span>{tx('Tài khoản & RBAC / Audit', 'Users & RBAC / Audit')}</span>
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
              <h4>{tx('Bộ Nhớ Đệm Tối Ưu Hiệu Năng (Caching Engine)', 'Performance Caching Engine')}</h4>
              <span className="cache-badge-active">
                <span className="status-pulse-dot"></span>
                {cacheStats?.engine || 'Smart FastCache'} (ACTIVE)
              </span>
            </div>
            <p className="cache-desc">
              {tx(
                'Tối ưu truy vấn SQL Server, lưu cache tour hot và kết quả tìm kiếm với độ trễ phản hồi cực nhanh dưới 100ms',
                'Optimizes SQL Server queries, hot tours, and search results with sub-100ms response latency'
              )}
            </p>
          </div>
        </div>

        <div className="cache-monitor-metrics">
          <div className="cache-metric-item">
            <span className="metric-label">{tx('Độ trễ phản hồi', 'Response Latency')}</span>
            <span className="metric-val text-emerald-500">{cacheStats?.avgResponseTimeMs || '12.4ms'}</span>
          </div>
          <div className="cache-metric-item">
            <span className="metric-label">{tx('Tỷ lệ trúng Cache', 'Cache Hit Ratio')}</span>
            <span className="metric-val text-blue-500">{cacheStats?.hitRatio || '94.2%'}</span>
          </div>
          <div className="cache-metric-item">
            <span className="metric-label">{tx('Số khóa lưu tạm', 'Cached Keys')}</span>
            <span className="metric-val">{cacheStats?.cachedKeysCount || '6'} keys</span>
          </div>
          {isTourAdmin && (
            <button
              className="btn btn-outline btn-sm btn-flush-cache"
              onClick={handleFlushCache}
              title={tx('Xóa toàn bộ cache để ép nạp lại dữ liệu tươi từ database (Chỉ Super Admin)', 'Flush cache to force fresh load from database (Super Admin only)')}
            >
              <RefreshCw size={13} />
              <span>{tx('Xóa Cache', 'Flush Cache')}</span>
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
                placeholder={tx('Tìm theo mã đơn (TWM-...), tên khách, SĐT, tên tour...', 'Search booking code (TWM-...), customer, phone, tour...')}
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
                <option value="all">{tx('Tất cả trạng thái', 'All Statuses')} ({localBookings.length})</option>
                <option value="CONFIRMED">🟢 {tx('Đã xác nhận', 'Confirmed')} ({localBookings.filter(b => b.status === 'CONFIRMED').length})</option>
                <option value="PAID">🔵 {tx('Đã thanh toán', 'Paid')} ({localBookings.filter(b => b.status === 'PAID').length})</option>
                <option value="IN_TOUR">🚙 {tx('Đang đi tour', 'In Tour')} ({localBookings.filter(b => b.status === 'IN_TOUR').length})</option>
                <option value="COMPLETED">🟣 {tx('Đã hoàn thành', 'Completed')} ({localBookings.filter(b => b.status === 'COMPLETED').length})</option>
                <option value="CANCELLED">🔴 {tx('Đã hủy vé', 'Cancelled')} ({localBookings.filter(b => b.status === 'CANCELLED').length})</option>
                <option value="EXPIRED">⏳ {tx('Quá hạn TT', 'Expired')} ({localBookings.filter(b => b.status === 'EXPIRED').length})</option>
                <option value="REFUNDED">🟠 {tx('Đã hoàn tiền', 'Refunded')} ({localBookings.filter(b => b.status === 'REFUNDED').length})</option>
              </select>
            </div>
          </div>

          {/* Quick Status Chips */}
          <div className="admin-quick-chips-row">
            <button
              className={`quick-chip ${statusFilter === 'all' ? 'active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              {tx('Tất cả', 'All')} ({localBookings.length})
            </button>
            <button
              className={`quick-chip chip-confirmed ${statusFilter === 'CONFIRMED' ? 'active' : ''}`}
              onClick={() => setStatusFilter('CONFIRMED')}
            >
              {tx('Đã xác nhận', 'Confirmed')} ({localBookings.filter(b => b.status === 'CONFIRMED').length})
            </button>
            <button
              className={`quick-chip chip-paid ${statusFilter === 'PAID' ? 'active' : ''}`}
              onClick={() => setStatusFilter('PAID')}
            >
              {tx('Đã thanh toán', 'Paid')} ({localBookings.filter(b => b.status === 'PAID').length})
            </button>
            <button
              className={`quick-chip chip-completed ${statusFilter === 'COMPLETED' ? 'active' : ''}`}
              onClick={() => setStatusFilter('COMPLETED')}
            >
              {tx('Hoàn thành', 'Completed')} ({localBookings.filter(b => b.status === 'COMPLETED').length})
            </button>
            <button
              className={`quick-chip chip-cancelled ${statusFilter === 'CANCELLED' ? 'active' : ''}`}
              onClick={() => setStatusFilter('CANCELLED')}
            >
              {tx('Đã hủy', 'Cancelled')} ({localBookings.filter(b => b.status === 'CANCELLED').length})
            </button>
          </div>

          {/* Table View */}
          <div className="table-responsive admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{tx('Mã Đơn', 'Booking Code')}</th>
                  <th>{tx('Khách Hàng', 'Customer')}</th>
                  <th>{tx('Tour Du Lịch', 'Tour Package')}</th>
                  <th>{tx('Ngày Đi', 'Departure')}</th>
                  <th>{tx('Số Khách', 'Guests')}</th>
                  <th>{tx('Tổng Tiền', 'Amount')}</th>
                  <th>{tx('Trạng Thái Đơn', 'Status')}</th>
                  <th className="text-center">{tx('Thao Tác', 'Actions')}</th>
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
                            title={tx('Sao chép mã đơn', 'Copy booking code')}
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
                          {b.totalPassengers} {tx('người', 'pax')}
                        </span>
                      </td>

                      {/* Total Amount */}
                      <td>
                        <strong className="amount-text text-emerald">
                          {formatPrice(b.finalAmount)}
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
                            <option value="PENDING_PAYMENT">{tx('Chờ thanh toán', 'Pending Payment')}</option>
                            <option value="PAID">{tx('Đã thanh toán', 'Paid')}</option>
                            <option value="CONFIRMED">{tx('Đã xác nhận', 'Confirmed')}</option>
                            <option value="IN_TOUR">{tx('Đang đi tour', 'In Tour')}</option>
                            <option value="COMPLETED">{tx('Hoàn thành', 'Completed')}</option>
                            <option value="CANCELLED">{tx('Hủy vé', 'Cancelled')}</option>
                            <option value="EXPIRED">{tx('Quá hạn TT', 'Expired')}</option>
                            <option value="REFUNDED">{tx('Đã hoàn tiền', 'Refunded')}</option>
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
                          <span>{tx('Chi tiết', 'Details')}</span>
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
                        <h4>{tx('Không tìm thấy đơn đặt tour nào', 'No matching bookings found')}</h4>
                        <p>{tx('Thử điều chỉnh từ khóa tìm kiếm hoặc bỏ chọn bộ lọc trạng thái', 'Try adjusting search keywords or clearing the status filter')}</p>
                        <button
                          className="btn btn-outline btn-sm mt-3"
                          onClick={() => {
                            setSearchQuery('');
                            setStatusFilter('all');
                          }}
                        >
                          {tx('Xóa bộ lọc', 'Clear Filters')}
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
              <h3>{tx('Danh Sách Tour Trong Microsoft SQL Server', 'Tours Catalog in Microsoft SQL Server')}</h3>
              <p>{tx('Quản lý các tour du lịch, điều chỉnh giá vé, album ảnh và lịch trình khởi hành', 'Manage tours, ticket pricing, photo galleries, and departure schedules')}</p>
            </div>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                setEditingTour(null);
                setTourActionError('');
                setShowTourForm(true);
              }}
            >
              <Plus size={16} /> {tx('Thêm tour mới', 'Add New Tour')}
            </button>
          </div>

          {tourActionError && <p className="admin-tour-error" role="alert">{tourActionError}</p>}

          <div className="table-responsive admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{tx('Tour Du Lịch', 'Tour Package')}</th>
                  <th>{tx('Danh Mục', 'Category')}</th>
                  <th>{tx('Điểm Đến', 'Destination')}</th>
                  <th>{tx('Lịch Khởi Hành', 'Schedules')}</th>
                  <th>{tx('Giá Từ', 'Starting Price')}</th>
                  <th>{tx('Trạng Thái', 'Status')}</th>
                  <th className="text-center">{tx('Thao Tác', 'Actions')}</th>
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
                      <td>{translateCategory(tour.categoryName)}</td>
                      <td>{tour.destinationCity}</td>
                      <td>{tour.schedules.length} {tx('lịch', 'dates')}</td>
                      <td>{Number.isFinite(minPrice) ? formatPrice(minPrice) : '—'}</td>
                      <td>
                        <span className={`admin-tour-status ${tour.isActive ? 'active' : 'inactive'}`}>
                          {tour.isActive ? tx('Đang mở bán', 'Active') : tx('Đã ngừng', 'Inactive')}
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
                            <Pencil size={13} /> {tx('Sửa', 'Edit')}
                          </button>
                          {tour.isActive && (
                            <button
                              className="btn btn-outline btn-xs admin-tour-delete"
                              onClick={() => handleDeleteTour(tour)}
                            >
                              <Trash2 size={13} /> {tx('Ngừng', 'Stop')}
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
                      {tx('Chưa có tour nào được lưu. Chọn "Thêm tour mới" để khởi tạo dữ liệu vào SQL Server.', 'No tours found. Click "Add New Tour" to create records in SQL Server.')}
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
                  <th>{tx('Tên Tour', 'Tour Name')}</th>
                  <th>{tx('Khởi Hành', 'Departure')}</th>
                  <th>{tx('Ngày Về', 'Return Date')}</th>
                  <th>{tx('Chỗ Tối Đa', 'Max Capacity')}</th>
                  <th>{tx('Đã Đặt', 'Booked')}</th>
                  <th>{tx('Còn Lại', 'Available')}</th>
                  <th>{tx('Tình Trạng', 'Status')}</th>
                  {isTourAdmin && <th>{tx('Điều chỉnh (SQL)', 'Adjust (SQL)')}</th>}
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
                            `${s.maxCapacity} ${tx('chỗ', 'slots')}`
                          )}
                        </td>
                        <td>
                          <div className="slot-progress-cell">
                            <span>{s.bookedSlots} {tx('chỗ', 'slots')} ({percent}%)</span>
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
                            {Math.max(0, remaining)} {tx('chỗ', 'slots')}
                          </strong>
                        </td>
                        <td>
                          {s.status === 'CANCELLED' ? (
                            <span className="badge badge-rose">{tx('Tạm đóng', 'Paused')}</span>
                          ) : remaining <= 0 ? (
                            <span className="badge badge-rose">{tx('Hết chỗ', 'Sold Out')}</span>
                          ) : (
                            <span className="badge badge-emerald">{tx('Đang mở bán', 'Available')}</span>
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
                                  {tx('Lưu chỗ', 'Save Slots')}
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
                                  {s.status === 'CANCELLED' ? tx('Mở bán', 'Reopen') : tx('Tạm đóng', 'Pause')}
                                </button>
                              </div>
                            ) : (
                              <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>{tx('Mặc định', 'Default')}</span>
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
                {tx('Tạo Mã Giảm Giá Mới (Lưu vào dbo.coupons)', 'Create New Coupon (Saved to dbo.coupons)')}
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '10px', alignItems: 'end' }}>
                <div className="form-field" style={{ margin: 0 }}>
                  <label>{tx('Mã Code *', 'Coupon Code *')}</label>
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
                  <label>{tx('Loại giảm', 'Discount Type')}</label>
                  <select
                    className="form-control"
                    value={newCoupon.discountType}
                    onChange={(e) => setNewCoupon((p) => ({ ...p, discountType: e.target.value }))}
                  >
                    <option value="PERCENTAGE">{tx('Phần trăm (%)', 'Percentage (%)')}</option>
                    <option value="FIXED_AMOUNT">{tx('Số tiền cố định (đ)', 'Fixed Amount (VND)')}</option>
                  </select>
                </div>
                <div className="form-field" style={{ margin: 0 }}>
                  <label>{tx('Giá trị giảm *', 'Discount Value *')}</label>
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
                  <label>{tx('Đơn tối thiểu (đ)', 'Min Order (VND)')}</label>
                  <input
                    type="number"
                    className="form-control"
                    min="0"
                    value={newCoupon.minOrder}
                    onChange={(e) => setNewCoupon((p) => ({ ...p, minOrder: e.target.value }))}
                  />
                </div>
                <div className="form-field" style={{ margin: 0 }}>
                  <label>{tx('Hạn dùng', 'Expiry Date')}</label>
                  <input
                    type="date"
                    className="form-control"
                    value={newCoupon.endDate}
                    onChange={(e) => setNewCoupon((p) => ({ ...p, endDate: e.target.value }))}
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-sm" disabled={couponSubmitting} style={{ height: '40px' }}>
                  <Plus size={15} />
                  <span>{couponSubmitting ? tx('Đang tạo...', 'Creating...') : tx('Thêm Mã', 'Add Coupon')}</span>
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
                    {c.isActive !== false ? tx('Đang bật', 'Active') : tx('Tạm tắt', 'Paused')}
                  </span>
                </div>
                <p className="coupon-desc">{c.description}</p>
                <div className="coupon-meta">
                  <span>{tx('Mức giảm:', 'Discount:')} <strong>{c.discountType === 'PERCENTAGE' ? `${c.discountValue}%` : formatPrice(c.discountValue)}</strong></span>
                  <span>{tx('Đơn tối thiểu:', 'Min order:')} <strong>{formatPrice(c.minOrder)}</strong></span>
                  <span>{tx('Đã dùng:', 'Used:')} <strong>{c.usedCount || 0}/{c.usageLimit || 200}</strong></span>
                </div>
                {isTourAdmin && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ marginTop: '10px', width: '100%' }}
                    onClick={() => handleToggleCoupon(c)}
                  >
                    {c.isActive !== false ? tx('Tạm ngừng mã này', 'Pause Coupon') : tx('Kích hoạt lại mã', 'Activate Coupon')}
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
              <span className="mod-stat-label">{tx('Tổng Đánh Giá', 'Total Reviews')}</span>
              <h3 className="mod-stat-val">{adminReviews.length}</h3>
              <span className="mod-stat-sub">{tx('Từ khách có đơn COMPLETED', 'Verified COMPLETED bookings')}</span>
            </div>
            <div className="moderation-stat-card">
              <span className="mod-stat-label">{tx('Điểm Đánh Giá Trung Bình', 'Average Rating')}</span>
              <h3 className="mod-stat-val text-amber-500">
                {adminReviews.length > 0
                  ? (adminReviews.reduce((a, b) => a + Number(b.rating), 0) / adminReviews.length).toFixed(1)
                  : '5.0'} ★
              </h3>
              <span className="mod-stat-sub">{tx('Mức độ hài lòng: 98%', 'Satisfaction: 98%')}</span>
            </div>
            <div className="moderation-stat-card">
              <span className="mod-stat-label">{tx('Đang Hiển Thị Công Khai', 'Publicly Visible')}</span>
              <h3 className="mod-stat-val text-emerald-500">
                {adminReviews.filter((r) => r.isVisible).length}
              </h3>
              <span className="mod-stat-sub">{tx('Khách hàng nhìn thấy', 'Shown to travelers')}</span>
            </div>
            <div className="moderation-stat-card">
              <span className="mod-stat-label">{tx('Đã Ẩn Kiểm Duyệt', 'Hidden (Moderated)')}</span>
              <h3 className="mod-stat-val text-rose-500">
                {adminReviews.filter((r) => !r.isVisible).length}
              </h3>
              <span className="mod-stat-sub">{tx('Tạm khóa hiển thị', 'Temporarily hidden')}</span>
            </div>
          </div>

          {/* Moderation Filter Toolbar */}
          <div className="admin-toolbar-row">
            <div className="admin-search-wrapper">
              <Search size={16} className="search-icon-muted" />
              <input
                type="text"
                placeholder={tx('Tìm đánh giá theo tên khách, nội dung, tour, mã đơn...', 'Search reviews by traveler, comment, tour, code...')}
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
                  {tx('Tất cả trạng thái', 'All Statuses')}
                </button>
                <button
                  className={`mod-chip ${reviewFilter === 'VISIBLE' ? 'active' : ''}`}
                  onClick={() => setReviewFilter('VISIBLE')}
                >
                  {tx('Đang hiển thị', 'Visible')}
                </button>
                <button
                  className={`mod-chip ${reviewFilter === 'HIDDEN' ? 'active' : ''}`}
                  onClick={() => setReviewFilter('HIDDEN')}
                >
                  {tx('Đã ẩn', 'Hidden')}
                </button>
              </div>

              <select
                value={starFilter}
                onChange={(e) => setStarFilter(e.target.value)}
                className="mod-select-star"
              >
                <option value="ALL">{tx('Tất cả số sao', 'All Ratings')}</option>
                <option value="5">{tx('5 Sao (Tuyệt vời)', '5 Stars (Excellent)')}</option>
                <option value="4">{tx('4 Sao (Rất tốt)', '4 Stars (Very Good)')}</option>
                <option value="3">{tx('1 - 3 Sao (Cần hỗ trợ)', '1 - 3 Stars (Needs Attention)')}</option>
              </select>
            </div>
          </div>

          {/* Reviews List */}
          <div className="moderation-reviews-list">
            {filteredReviews.length === 0 ? (
              <div className="admin-empty-state">
                <Star size={36} className="text-amber-400" />
                <h4>{tx('Không tìm thấy đánh giá nào', 'No matching reviews found')}</h4>
                <p>{tx('Thử điều chỉnh bộ lọc hoặc từ khóa tìm kiếm của bạn.', 'Try adjusting your filters or search keyword.')}</p>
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
                          <span className="verified-booking-badge" title={tx('Chính sách minh bạch: Đã hoàn thành chuyến đi', 'Verified Policy: Completed Trip')}>
                            <CheckCircle size={12} />
                            {tx('Đơn đã hoàn thành:', 'Completed Booking:')} {review.bookingCode}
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
                        {review.isVisible ? tx('Đang công khai', 'Public') : tx('Đã ẩn', 'Hidden')}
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
                          <img src={img} alt={tx('Ảnh thực tế chuyến đi', 'Trip photo')} />
                        </a>
                      ))}
                    </div>
                  )}

                  {/* Official Admin Reply Box */}
                  {review.adminReply && (
                    <div className="mod-admin-reply-box">
                      <div className="admin-reply-header">
                        <CornerDownRight size={15} className="text-primary-600" />
                        <span className="admin-reply-tag">{tx('Phản Hồi Chính Thức Từ Travel With Me', 'Official Response from Travel With Me')}</span>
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
                          <span>{tx('Ẩn Đánh Giá', 'Hide Review')}</span>
                        </>
                      ) : (
                        <>
                          <Eye size={14} />
                          <span>{tx('Hiển Thị Công Khai', 'Show Publicly')}</span>
                        </>
                      )}
                    </button>

                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() => handleOpenReplyModal(review)}
                    >
                      <MessageSquare size={14} />
                      <span>{review.adminReply ? tx('Chỉnh Sửa Phản Hồi', 'Edit Reply') : tx('Gửi Phản Hồi Từ Admin', 'Reply as Admin')}</span>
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
                <h3>{tx('Phản Hồi Đánh Giá Khách Hàng', 'Reply to Customer Review')}</h3>
                <p>{tx('Khách hàng:', 'Customer:')} <strong>{replyingReview.authorName}</strong> · {tx('Đơn hàng:', 'Order:')} {replyingReview.bookingCode}</p>
              </div>
              <button className="btn-close-modal" onClick={() => setReplyingReview(null)}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmitReply} className="admin-reply-form">
              <div className="customer-original-review-box">
                <span className="review-box-label">{tx(`Đánh giá của khách hàng (${replyingReview.rating}★):`, `Customer Review (${replyingReview.rating}★):`)}</span>
                <p>"{replyingReview.comment}"</p>
              </div>

              <div className="form-field">
                <label>{tx('Nội dung phản hồi chính thức từ Ban Quản Trị:', 'Official Management Response:')}</label>
                <textarea
                  className="form-control"
                  rows={4}
                  placeholder={tx('Kính chào quý khách, Travel With Me xin chân thành cảm ơn những chia sẻ quý báu...', 'Thank you for traveling with Travel With Me...')}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  required
                />
              </div>

              <div className="modal-footer-actions">
                <button type="button" className="btn btn-outline" onClick={() => setReplyingReview(null)}>
                  {tx('Hủy Bỏ', 'Cancel')}
                </button>
                <button type="submit" className="btn btn-primary" disabled={isSubmittingReply}>
                  {isSubmittingReply ? tx('Đang gửi...', 'Sending...') : tx('Đăng Phản Hồi Lên Hệ Thống', 'Post Reply')}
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
              <h4>{tx('Quản Lý Tài Khoản & Phân Quyền Vai Trò Hệ Thống (RBAC - SQL Server dbo.users)', 'Account & Role-Based Access Control (RBAC - SQL Server dbo.users)')}</h4>
              <p className="text-slate-500 text-sm">
                {tx(
                  'Chỉ tài khoản Super Admin mới có quyền nâng/hạ vai trò cho các tài khoản khác (Admin không tự đổi vai trò chính mình)',
                  'Only Super Admin may assign or modify roles for other accounts (Admins cannot change their own role)'
                )}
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
                  <th>{tx('Họ và Tên', 'Full Name')}</th>
                  <th>{tx('Email Đăng Nhập', 'Login Email')}</th>
                  <th>{tx('Vai Trò Hiện Tại', 'Current Role')}</th>
                  <th>{tx('Phân Quyền Tài Khoản Khác (SQL Server)', 'Assign Role (Other Accounts)')}</th>
                </tr>
              </thead>
              <tbody>
                {systemUsers.map((u) => {
                  const isSelfAdmin = String(u.userId) === String(currentAdminId);
                  return (
                  <tr key={u.userId} style={isSelfAdmin ? { background: 'rgba(139, 92, 246, 0.06)' } : undefined}>
                    <td>
                      <strong>#{u.userId}</strong>
                    </td>
                    <td>
                      <strong>{isEn && u.fullName === 'Quản Trị Viên Hệ Thống' ? 'System Administrator' : u.fullName}</strong>
                      {isSelfAdmin && (
                        <div style={{ fontSize: '0.72rem', color: '#6d28d9', fontWeight: 600 }}>
                          {tx('Tài khoản Admin hiện tại', 'Signed-in Admin')}
                        </div>
                      )}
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
                      {isSelfAdmin ? (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            fontSize: '0.78rem',
                            fontWeight: 600,
                            color: '#6d28d9',
                            background: '#f5f3ff',
                            border: '1px solid #ddd6fe',
                            padding: '5px 10px',
                            borderRadius: '9999px'
                          }}
                        >
                          <ShieldCheck size={13} />
                          {tx('Admin hiện tại (Không tự đổi)', 'Current Admin (Locked)')}
                        </span>
                      ) : (
                        <select
                          className="status-select"
                          value={u.role === 'ADMIN' ? 'SUPER_ADMIN' : u.role}
                          onChange={(e) => handleUpdateUserRole(u.userId, e.target.value)}
                        >
                          <option value="USER">{tx('USER (Khách hàng)', 'USER (Customer)')}</option>
                          <option value="STAFF">{tx('STAFF (Nhân viên vận hành)', 'STAFF (Operations)')}</option>
                          <option value="SUPER_ADMIN">{tx('SUPER_ADMIN (Quản trị tối cao)', 'SUPER_ADMIN (Administrator)')}</option>
                        </select>
                      )}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* 7.6 NHẬT KÝ KIỂM TOÁN BẢO MẬT & LỊCH SỬ THAO TÁC QUẢN TRỊ (dbo.audit_logs) */}
          <div className="admin-audit-section" style={{ marginTop: '28px', paddingTop: '24px', borderTop: '1px solid #e2e8f0' }}>
            <div className="admin-section-top" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
              <div>
                <h4 style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ShieldAlert size={18} className="text-rose-500" />
                  {tx('Nhật Ký Kiểm Toán Bảo Mật & Thao Tác Quản Trị (Security Audit Logs)', 'Security Audit Logs & Admin Activity Trail')}
                </h4>
                <p className="text-slate-500 text-sm">
                  {tx(
                    'Ghi vết mọi thay đổi phân quyền RBAC, đối soát thanh toán, soát vé QR và các lần chặn truy cập trái quyền HTTP 403 / IDOR',
                    'Tracks every RBAC role change, payment reconciliation, QR check-in, and blocked HTTP 403 / IDOR access attempts'
                  )}
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <span className="badge badge-primary">{tx('Tổng:', 'Total:')} {auditSummary?.totalLogs ?? auditLogs.length}</span>
                <span className="badge badge-rose">{tx('Chặn 403 / IDOR:', 'Blocked 403 / IDOR:')} {auditSummary?.blockedCount ?? 0}</span>
                <select
                  className="admin-status-dropdown"
                  value={auditActionFilter}
                  onChange={(e) => setAuditActionFilter(e.target.value)}
                >
                  <option value="ALL">{tx('Tất cả hành động', 'All Actions')}</option>
                  <option value="RBAC_UNAUTHORIZED_ATTEMPT">{tx('Chặn RBAC 403', 'Blocked RBAC 403')}</option>
                  <option value="IDOR_BLOCKED">{tx('Chặn IDOR 403', 'Blocked IDOR 403')}</option>
                  <option value="CHANGE_USER_ROLE">{tx('Thay đổi vai trò RBAC', 'RBAC Role Change')}</option>
                  <option value="RECONCILE_PAYMENT">{tx('Đối soát thu bổ sung', 'Payment Reconciliation')}</option>
                  <option value="VERIFY_QR_CHECKIN">{tx('Soát vé QR Check-in', 'QR Ticket Check-in')}</option>
                  <option value="VERIFY_QR_WEBHOOK">Webhook VietQR</option>
                  <option value="SWEEP_EXPIRED_BOOKINGS">{tx('Thu hồi đơn quá hạn', 'Sweep Expired Bookings')}</option>
                </select>
              </div>
            </div>

            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>{tx('Thời Gian', 'Timestamp')}</th>
                    <th>{tx('Tác Nhân', 'Actor')}</th>
                    <th>{tx('Vai Trò', 'Role')}</th>
                    <th>{tx('Hành Động', 'Action')}</th>
                    <th>{tx('Đối Tượng', 'Target')}</th>
                    <th>{tx('Mã HTTP', 'HTTP Code')}</th>
                    <th>{tx('Chi Tiết', 'Details')}</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs
                    .filter((l) => auditActionFilter === 'ALL' || l.actionType === auditActionFilter)
                    .slice(0, 30)
                    .map((log) => (
                      <tr key={log.logId}>
                        <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                          {log.createdAt ? new Date(log.createdAt).toLocaleString(isEn ? 'en-US' : 'vi-VN') : '—'}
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
                        {tx('Chưa có bản ghi kiểm toán nào.', 'No audit logs recorded yet.')}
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
              <span className="mod-stat-label">{tx('Giao Dịch Webhook VietQR', 'VietQR Webhook Transactions')}</span>
              <h3 className="mod-stat-val">{paymentSummary?.totalTransactions ?? paymentTransactions.length}</h3>
              <span className="mod-stat-sub">{tx('Lưu trữ tại dbo.payment_transactions', 'Stored in dbo.payment_transactions')}</span>
            </div>
            <div className="moderation-stat-card">
              <span className="mod-stat-label">{tx('Đã Thu Hợp Lệ (SUCCESS)', 'Verified Collected (SUCCESS)')}</span>
              <h3 className="mod-stat-val text-emerald-500">
                {formatPrice(paymentSummary?.totalVerifiedAmount || 0)}
              </h3>
              <span className="mod-stat-sub">{paymentSummary?.successCount ?? 0} {tx('giao dịch khớp tiền', 'matched transactions')}</span>
            </div>
            <div className="moderation-stat-card">
              <span className="mod-stat-label">{tx('Đơn Lệch Số Tiền (Treo QR)', 'Amount Mismatch Bookings')}</span>
              <h3 className="mod-stat-val text-rose-500">
                {mismatchBookings.filter((b) => b.paymentStatus === 'AMOUNT_MISMATCH').length} {tx('đơn', 'orders')}
              </h3>
              <span className="mod-stat-sub">{tx('Cần nhân viên đối soát thu bổ sung', 'Requires staff supplementary reconciliation')}</span>
            </div>
            <div className="moderation-stat-card">
              <span className="mod-stat-label">{tx('Quá Hạn / Thất Bại', 'Expired / Failed')}</span>
              <h3 className="mod-stat-val text-amber-500">{paymentSummary?.expiredCount ?? 0} {tx('GD', 'tx')}</h3>
              <span className="mod-stat-sub">{tx('Tự động thu hồi chỗ trống', 'Auto-released inventory slots')}</span>
            </div>
          </div>

          {/* Đơn cần đối soát thu bổ sung */}
          {mismatchBookings.length > 0 && (
            <div className="week7-mismatch-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                <h4 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <AlertTriangle size={18} className="text-amber" />
                  {tx(`Đơn Chờ Thanh Toán / Lệch Số Tiền Cần Đối Soát (${mismatchBookings.length})`, `Pending / Amount-Mismatch Bookings (${mismatchBookings.length})`)}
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
                          {isMismatch ? tx('LỆCH SỐ TIỀN', 'AMOUNT MISMATCH') : tx('CHỜ THANH TOÁN', 'AWAITING PAYMENT')}
                        </span>
                      </div>
                      <div className="week7-mismatch-meta">
                        <span>{tx('Khách:', 'Customer:')} <strong>{mb.contactName}</strong> ({mb.contactPhone})</span>
                        <span>Tour: {mb.tourTitle}</span>
                        <span>
                          {tx('Giá đơn:', 'Order Total:')} <strong>{formatPrice(mb.finalAmount)}</strong> • {tx('Đã nhận:', 'Received:')}{' '}
                          <strong>{formatPrice(mb.alreadyPaidAmount || 0)}</strong>
                        </span>
                        {mb.shortfallAmount > 0 && (
                          <span style={{ color: '#be123c', fontWeight: 700 }}>
                            {tx('Còn thiếu:', 'Shortfall:')} -{formatPrice(mb.shortfallAmount)}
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
                            ? tx('Đang đối soát...', 'Reconciling...')
                            : tx('Xác nhận Thu bổ sung & Cấp vé QR', 'Confirm & Issue QR Ticket')}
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
                {st === 'ALL' ? tx('Tất cả GD', 'All Transactions') : st}
              </button>
            ))}
          </div>

          <div className="table-responsive admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{tx('Mã GD Ngân Hàng', 'Gateway Tx ID')}</th>
                  <th>{tx('Mã Đơn', 'Booking Code')}</th>
                  <th>{tx('Khách Hàng', 'Customer')}</th>
                  <th>{tx('Dự Kiến', 'Expected')}</th>
                  <th>{tx('Thực Nhận', 'Received')}</th>
                  <th>{tx('Trạng Thái', 'Status')}</th>
                  <th>{tx('Ghi Chú Đối Soát', 'Reconciliation Note')}</th>
                  <th>{tx('Thời Gian', 'Time')}</th>
                </tr>
              </thead>
              <tbody>
                {paymentTransactions
                  .filter((txItem) => txStatusFilter === 'ALL' || txItem.txStatus === txStatusFilter)
                  .map((txItem) => (
                    <tr key={txItem.transactionId || txItem.gatewayTxId}>
                      <td><code>{txItem.gatewayTxId}</code></td>
                      <td><strong>{txItem.bookingCode}</strong></td>
                      <td>{txItem.contactName || '—'}</td>
                      <td>{formatPrice(txItem.expectedAmount || 0)}</td>
                      <td>
                        <strong className={txItem.txStatus === 'SUCCESS' ? 'text-emerald' : 'text-rose'}>
                          {formatPrice(txItem.paidAmount || 0)}
                        </strong>
                      </td>
                      <td>
                        <span className={`badge ${txItem.txStatus === 'SUCCESS' ? 'badge-emerald' : txItem.txStatus === 'AMOUNT_MISMATCH' ? 'badge-rose' : 'badge-amber'}`}>
                          {txItem.txStatus}
                        </span>
                      </td>
                      <td style={{ maxWidth: '300px', fontSize: '0.82rem' }}>{txItem.note}</td>
                      <td style={{ whiteSpace: 'nowrap', fontSize: '0.8rem' }}>
                        {txItem.createdAt ? new Date(txItem.createdAt).toLocaleString(isEn ? 'en-US' : 'vi-VN') : '—'}
                      </td>
                    </tr>
                  ))}
                {paymentTransactions.length === 0 && (
                  <tr>
                    <td colSpan="8" className="text-center" style={{ padding: '24px', color: '#64748b' }}>
                      {tx('Chưa có giao dịch Webhook VietQR nào trong hệ thống.', 'No VietQR webhook transactions recorded yet.')}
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
                  <h4 style={{ margin: 0 }}>{tx('Soát Vé & Check-in Khởi Hành (QR Gatekeeper)', 'Departure QR Gatekeeper & Check-in')}</h4>
                  <p style={{ margin: 0, fontSize: '0.84rem', color: '#64748b' }}>
                    {tx(
                      'Kiểm tra 4 bước bảo mật trên SQL Server: Tồn tại đơn, Đã thanh toán PAID, Chưa hủy/quá hạn, Chống check-in trùng',
                      '4-step SQL Server security verification: Booking exists, PAID confirmed, Active status, Duplicate check-in lock'
                    )}
                  </p>
                </div>
              </div>

              <form onSubmit={handleVerifyCheckin} className="week7-qr-form">
                <input
                  type="text"
                  placeholder={tx('Nhập hoặc quét mã vé QR (VD: QR-TWM-...-VERIFIED-... hoặc TWM-...)', 'Enter or scan QR token (e.g. QR-TWM-...-VERIFIED-... or TWM-...)')}
                  value={qrScanInput}
                  onChange={(e) => setQrScanInput(e.target.value)}
                />
                <button type="submit" className="btn btn-primary" disabled={checkinLoading || !qrScanInput.trim()}>
                  <BadgeCheck size={16} />
                  <span>{checkinLoading ? tx('Đang kiểm tra...', 'Verifying...') : tx('Xác thực & Check-in', 'Verify & Check-in')}</span>
                </button>
              </form>

              <div className="week7-quick-picks">
                <span style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>{tx('Chọn nhanh đơn để kiểm thử:', 'Quick pick booking to test:')}</span>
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
                    <strong>{checkinResult.ok ? tx('VÉ HỢP LỆ — ĐÃ CHECK-IN (IN_TOUR)', 'VALID TICKET — CHECKED IN (IN_TOUR)') : `${tx('TỪ CHỐI CHECK-IN', 'CHECK-IN REJECTED')} (${checkinResult.code})`}</strong>
                    <p style={{ margin: '4px 0 0' }}>{checkinResult.message}</p>
                  </div>
                </div>

                {checkinResult.data && (
                  <div className="week7-checkin-details">
                    <div><strong>{tx('Mã đơn:', 'Booking Code:')}</strong> {checkinResult.data.bookingCode}</div>
                    <div><strong>{tx('Khách hàng:', 'Customer:')}</strong> {checkinResult.data.contactName} ({checkinResult.data.contactPhone})</div>
                    <div><strong>{tx('Hành trình:', 'Itinerary:')}</strong> {checkinResult.data.tourTitle}</div>
                    <div><strong>{tx('Số khách:', 'Passengers:')}</strong> {checkinResult.data.totalPassengers} ({checkinResult.data.numAdults} {tx('NL', 'Adults')}, {checkinResult.data.numChildren} {tx('TE', 'Children')})</div>
                    {Array.isArray(checkinResult.data.passengers) && checkinResult.data.passengers.length > 0 && (
                      <div style={{ marginTop: '8px' }}>
                        <strong>{tx('Danh sách hành khách đi cùng:', 'Passenger Manifest:')}</strong>
                        <ul style={{ margin: '6px 0 0', paddingLeft: '18px', fontSize: '0.84rem' }}>
                          {checkinResult.data.passengers.map((p, idx) => (
                            <li key={idx}>
                              {p.fullName || p.name || tx('Hành khách', 'Passenger')} ({p.type || 'ADULT'}) {p.idCard ? `• ID: ${p.idCard}` : ''} {p.notes ? `• ${tx('Ghi chú:', 'Note:')} ${p.notes}` : ''}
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
              <h4>{tx('Danh Sách Yêu Cầu Thiết Kế Tour Đoàn, Teambuilding & Gala Dinner (dbo.custom_tour_requests)', 'B2B Custom Group Tour, Teambuilding & Gala Requests (dbo.custom_tour_requests)')}</h4>
              <p className="text-slate-500 text-sm">
                {tx(
                  'Đồng bộ trực tiếp từ form Trang chủ, cho phép Nhân viên Vận hành tiếp nhận, ghi chú báo giá và chuyển trạng thái đoàn',
                  'Synced with Homepage requests, allowing operations staff to review, attach quotes, and update statuses'
                )}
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
                      📞 {reqItem.contactPhone} • 📍 {reqItem.destination || tx('Theo yêu cầu', 'Custom')} • 👥 {reqItem.guestCount || tx('Chưa rõ', 'TBD')} • 📅 {reqItem.departureDate || tx('Linh hoạt', 'Flexible')} • 💰 {reqItem.estimatedBudget || tx('Thỏa thuận', 'Negotiable')}
                    </span>
                  </div>
                  <span className={`badge ${reqItem.requestStatus === 'CONFIRMED' || reqItem.requestStatus === 'QUOTED' ? 'badge-emerald' : reqItem.requestStatus === 'CANCELLED' ? 'badge-rose' : 'badge-blue'}`}>
                    {reqItem.requestStatus}
                  </span>
                </div>

                {reqItem.specialRequirements && (
                  <p className="week7-b2b-req">
                    <strong>{tx('Yêu cầu chi tiết:', 'Detailed Requirements:')}</strong> {reqItem.specialRequirements}
                  </p>
                )}

                <div className="week7-b2b-actions">
                  <input
                    type="text"
                    placeholder={tx('Nhập phương án báo giá / ghi chú điều hành...', 'Enter quotation notes or operational remarks...')}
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
                    <option value="NEW">{tx('NEW (Mới tiếp nhận)', 'NEW (Received)')}</option>
                    <option value="CONTACTED">{tx('CONTACTED (Đã liên hệ)', 'CONTACTED')}</option>
                    <option value="QUOTED">{tx('QUOTED (Đã gửi báo giá)', 'QUOTED')}</option>
                    <option value="CONFIRMED">{tx('CONFIRMED (Đã chốt đoàn)', 'CONFIRMED')}</option>
                    <option value="CANCELLED">{tx('CANCELLED (Hủy yêu cầu)', 'CANCELLED')}</option>
                  </select>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={updatingCustomId === reqItem.requestId}
                    onClick={() => handleUpdateCustomTour(reqItem, reqItem.requestStatus === 'NEW' ? 'QUOTED' : reqItem.requestStatus)}
                  >
                    {tx('Lưu báo giá', 'Save Quote')}
                  </button>
                </div>
              </div>
            ))}
            {customTourRequests.length === 0 && (
              <div className="admin-empty-state">
                <Building2 size={36} className="text-slate-300" />
                <h4>{tx('Chưa có yêu cầu Tour Đoàn nào', 'No Custom Group Tour Requests Yet')}</h4>
                <p>{tx('Các yêu cầu từ form "Nhận lịch trình & báo giá đoàn" trên Trang chủ sẽ xuất hiện tại đây.', 'Submitted B2B group tour inquiries will appear here.')}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
