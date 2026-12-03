import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { FilterBar } from './components/FilterBar';
import { TourCard } from './components/TourCard';
import { TourDetailModal } from './components/TourDetailModal';
import { BookingModal } from './components/BookingModal';
import { TicketModal } from './components/TicketModal';
import { MyTripsModal } from './components/MyTripsModal';
import { ReviewModal } from './components/ReviewModal';
import { AdminDashboard } from './components/AdminDashboard';
import { ChatbotWidget } from './components/ChatbotWidget';
import { RoleModal } from './components/RoleModal';
import { AuthModal } from './components/AuthModal';
import { CommunitySection } from './components/CommunitySection';
import { NotificationHub } from './components/NotificationHub';
import { DestinationGridSection, LowerHomepageSections } from './components/HomeLandingSections';

import {
  mockTours,
  mockCategories,
  mockCoupons,
  initialBookings
} from './data/mockData';

import './App.css';

export default function App() {
  const [currentView, setCurrentView] = useState('client'); // 'client' | 'admin'
  const [tours, setTours] = useState(mockTours);
  const [managedTours, setManagedTours] = useState([]);
  const [categories, setCategories] = useState(mockCategories);
  const [coupons, setCoupons] = useState(mockCoupons);
  const [bookings, setBookings] = useState([]); // Khởi tạo rỗng, nạp từ SQL Server theo từng tài khoản
  const [adminBookings, setAdminBookings] = useState([]); // Toàn bộ đơn đặt từ SQL Server của tất cả khách hàng (cho Admin)
  const [adminDashboardData, setAdminDashboardData] = useState(null); // Thống kê tổng & biểu đồ tăng trưởng từ SQL Server
  const [wishlist, setWishlist] = useState([]); // Khởi tạo rỗng, nạp theo từng tài khoản
  const [showOnlyWishlist, setShowOnlyWishlist] = useState(false);
  const [showNotificationHub, setShowNotificationHub] = useState(false);
  const [notifications, setNotifications] = useState([]);

  // Sidebar Left Navigation State (có thể đóng/mở, lưu vào localStorage)
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
    try {
      const saved = localStorage.getItem('twm_sidebar_open');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  const toggleSidebar = useCallback(() => {
    setIsSidebarOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('twm_sidebar_open', JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  // Hỗ trợ phím tắt tiện lợi: Ctrl + B hoặc Cmd + B để ẩn/hiện menu
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleSidebar();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [toggleSidebar]);

  // Toast notification
  const [toastMessage, setToastMessage] = useState('');
  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  }, []);

  // RBAC User (role switcher, kept for admin demo)
  const [currentUser, setCurrentUser] = useState({
    id: '3',
    fullName: 'Nguyễn Quốc Hùng',
    email: 'hung@example.com',
    role: 'USER',
    roleBadge: 'Khách Hàng Du Lịch'
  });
  const [showRoleModal, setShowRoleModal] = useState(false);

  // ── Authentication state ──────────────────────────────────────────────────
  const storedUser = (() => { try { return JSON.parse(localStorage.getItem('twm_user')); } catch { return null; } })();
  const [authUser, setAuthUser] = useState(storedUser); // real logged-in user (JWT)
  const [showAuth, setShowAuth] = useState(false);       // show login/register modal

  // Helper nạp thông báo từ SQL Server theo userId
  const loadNotifications = useCallback(async (uid) => {
    try {
      const res = await fetch(`/api/notifications?userId=${encodeURIComponent(uid || '3')}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setNotifications(data.data);
      }
    } catch (e) {
      console.log('Error loading notifications:', e);
    }
  }, []);

  // Đồng bộ Wishlist, Lịch sử Chuyến Đi & Thông báo theo tài khoản đăng nhập (userId)
  useEffect(() => {
    const uid = authUser?.userId || authUser?.id || '3';
    // Nạp thông báo đa kênh
    loadNotifications(uid);

    if (authUser?.userId || authUser?.id) {
      // 1. Tải danh sách yêu thích của riêng tài khoản này từ localStorage
      try {
        const savedWishlist = JSON.parse(localStorage.getItem(`twm_wishlist_${uid}`) || '[]');
        setWishlist(Array.isArray(savedWishlist) ? savedWishlist : []);
      } catch {
        setWishlist([]);
      }

      // 2. Tải lịch sử chuyến đi của tài khoản từ SQL Server qua API
      fetch(`/api/bookings/my-trips?userId=${uid}`)
        .then((res) => res.json())
        .then((res) => {
          if (res.success && Array.isArray(res.data)) {
            setBookings(res.data);
          } else {
            setBookings([]);
          }
        })
        .catch((err) => {
          console.error('[Lỗi tải My-Trips]:', err);
          setBookings([]);
        });
    } else {
      // Khi không có tài khoản (Khách vãng lai), đặt về rỗng
      setWishlist([]);
      setBookings([]);
      setShowOnlyWishlist(false);
    }
  }, [authUser, loadNotifications]);

  // Notification action handlers
  const handleMarkNotificationAsRead = useCallback(async (id) => {
    try {
      await fetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: 1 } : n))
      );
    } catch (e) {
      console.error(e);
    }
  }, []);

  const handleMarkAllNotificationsAsRead = useCallback(async () => {
    const uid = authUser?.userId || authUser?.id || currentUser.id || '3';
    try {
      await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: uid })
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: 1 })));
      showToast('Đã đánh dấu tất cả thông báo là đã đọc');
    } catch (e) {
      console.error(e);
    }
  }, [authUser, currentUser, showToast]);

  const handleSimulateReminder = useCallback(async (channel = 'ZALO') => {
    const uid = authUser?.userId || authUser?.id || currentUser.id || '3';
    const targetBooking = bookings.find((b) => b.status === 'CONFIRMED' || b.status === 'PAID') || bookings[0];
    const bookingId = targetBooking ? (targetBooking.bookingCode || targetBooking.id) : 'BK-DEMO-2026';

    try {
      const res = await fetch('/api/notifications/simulate-reminder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: uid, bookingId, channel })
      });
      const data = await res.json();
      if (data.success && data.data) {
        setNotifications((prev) => [data.data, ...prev]);
        showToast(`Đã gửi thông báo nhắc lịch 24h trước giờ khởi hành qua kênh [${channel}]!`);
      }
    } catch (e) {
      showToast('Lỗi khi kích hoạt thông báo nhắc lịch');
    }
  }, [authUser, currentUser, bookings, showToast]);

  const handleNotificationAction = useCallback((notif) => {
    if (!notif.action_url) return;
    if (notif.action_url.startsWith('#ticket-')) {
      const code = notif.action_url.replace('#ticket-', '');
      const matched = bookings.find((b) => b.bookingCode === code || b.id === code);
      if (matched) {
        setViewingTicket(matched);
        setShowNotificationHub(false);
      } else {
        setShowMyTrips(true);
        setShowNotificationHub(false);
      }
    } else if (notif.action_url.startsWith('#community')) {
      setCurrentView('community');
      setShowNotificationHub(false);
    } else if (notif.action_url.startsWith('#review-')) {
      const code = notif.action_url.replace('#review-', '');
      const matched = bookings.find((b) => b.bookingCode === code || b.id === code);
      if (matched) {
        setReviewBookingTarget(matched);
        setShowNotificationHub(false);
      } else {
        setShowMyTrips(true);
        setShowNotificationHub(false);
      }
    }
  }, [bookings]);

  const handleLoginSuccess = useCallback((userData) => {
    setAuthUser(userData);
    setShowAuth(false);
    // Đã bỏ preloader khi đăng nhập theo yêu cầu của người dùng
    if (userData?.role) {
      setCurrentUser((prev) => ({
        ...prev,
        fullName: userData.fullName || prev.fullName,
        email: userData.email || prev.email,
        role: userData.role
      }));
    }
    showToast(`Chào mừng ${userData.fullName || 'bạn'} trở lại!`);
  }, [showToast]);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('twm_token');
    localStorage.removeItem('twm_user');
    setAuthUser(null);
    setBookings([]);
    setWishlist([]);
    setShowOnlyWishlist(false);
    setCurrentUser({ id: '3', fullName: 'Nguyễn Quốc Hùng', email: 'hung@example.com', role: 'USER', roleBadge: 'Khách Hàng Du Lịch' });
    showToast('Đã đăng xuất thành công');
  }, [showToast]);

  // Search & Filter State
  const [filters, setFilters] = useState({
    departureCity: 'all',
    destinationCity: 'all',
    departureDate: '',
    priceRange: 'all'
  });
  const [durationFilter, setDurationFilter] = useState('all'); // 'all' | 'short' | 'medium' | 'long'
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [keyword, setKeyword] = useState('');
  const [sortBy, setSortBy] = useState('popular');

  // Modals state
  const [activeTourDetail, setActiveTourDetail] = useState(null);
  const [bookingDraft, setBookingDraft] = useState(null);
  const [viewingTicket, setViewingTicket] = useState(null);
  const [showMyTrips, setShowMyTrips] = useState(false);
  const [reviewBookingTarget, setReviewBookingTarget] = useState(null);

  const refreshTours = useCallback(async () => {
    const response = await fetch('/api/tours');
    const result = await response.json();
    if (!response.ok || !result.success || !Array.isArray(result.data)) {
      throw new Error(result.message || 'Không thể tải danh sách tour');
    }
    setTours(result.data);
  }, []);

  const refreshManagedTours = useCallback(async () => {
    const token = localStorage.getItem('twm_token');
    const response = await fetch('/api/admin/tours', {
      headers: { Authorization: `Bearer ${token || ''}` }
    });
    const result = await response.json();
    if (!response.ok || !result.success || !Array.isArray(result.data)) {
      throw new Error(result.message || 'Không thể tải danh sách tour quản trị');
    }
    setManagedTours(result.data);
  }, []);

  useEffect(() => {
    refreshTours().catch((err) => {
      console.error('[Lỗi tải danh sách tour]:', err);
    });
  }, [refreshTours]);

  useEffect(() => {
    fetch('/api/categories')
      .then((response) => response.json())
      .then((result) => {
        if (result.success && Array.isArray(result.data)) setCategories(result.data);
      })
      .catch((err) => console.error('[Lỗi tải danh mục tour]:', err));
  }, []);

  useEffect(() => {
    if (currentView !== 'admin' || !['SUPER_ADMIN', 'ADMIN'].includes(authUser?.role)) return;
    refreshManagedTours().catch((err) => {
      console.error('[Lỗi tải tour quản trị]:', err);
      showToast(err.message);
    });
  }, [authUser, currentView, refreshManagedTours, showToast]);

  const sendAdminTourRequest = useCallback(async (method, path, body, successMessage) => {
    const token = localStorage.getItem('twm_token');
    const response = await fetch(path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token || ''}`
      },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    const result = await response.json();
    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Không thể hoàn tất thao tác quản lý tour');
    }
    await Promise.all([refreshTours(), refreshManagedTours()]);
    showToast(successMessage);
  }, [refreshManagedTours, refreshTours, showToast]);

  const handleCreateTour = useCallback(
    (tour) => sendAdminTourRequest('POST', '/api/admin/tours', tour, 'Đã thêm tour mới'),
    [sendAdminTourRequest]
  );
  const handleUpdateTour = useCallback(
    (tour, changes) => sendAdminTourRequest('PUT', `/api/admin/tours/${encodeURIComponent(tour.id)}`, changes, 'Đã cập nhật tour'),
    [sendAdminTourRequest]
  );
  const handleDeleteTour = useCallback(
    (tour) => sendAdminTourRequest('DELETE', `/api/admin/tours/${encodeURIComponent(tour.id)}`, null, 'Đã ngừng kinh doanh tour'),
    [sendAdminTourRequest]
  );

  // Tự động chuyển hướng khỏi trang admin nếu vai trò hiện tại là USER
  useEffect(() => {
    const role = authUser?.role || currentUser?.role || 'USER';
    if (role === 'USER' && currentView === 'admin') {
      setCurrentView('client');
    }
  }, [authUser, currentUser, currentView]);

  // Tải toàn bộ đơn đặt và thống kê tăng trưởng từ SQL Server cho Admin Portal
  const fetchAdminData = useCallback(async () => {
    const role = authUser?.role || currentUser?.role || 'USER';
    const token = localStorage.getItem('twm_token') || '';
    const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};
    const isSuperAdmin = ['SUPER_ADMIN', 'ADMIN'].includes(role);
    try {
      const [bookingsRes, dashRes] = await Promise.all([
        fetch('/api/admin/bookings', { headers: authHeaders }).then((r) => r.json()),
        isSuperAdmin
          ? fetch('/api/admin/dashboard', { headers: authHeaders }).then((r) => r.json())
          : Promise.resolve({})
      ]);
      if (bookingsRes.success && Array.isArray(bookingsRes.data)) {
        setAdminBookings(bookingsRes.data);
      }
      if (dashRes.success && dashRes.data) {
        setAdminDashboardData(dashRes.data);
      }
    } catch (err) {
      console.error('[Admin fetch error]:', err);
    }
  }, [authUser, currentUser]);

  // Tự động tải dữ liệu Admin từ SQL Server khi chuyển sang giao diện Admin hoặc khi Admin/Staff đăng nhập
  useEffect(() => {
    const role = authUser?.role || currentUser?.role;
    if (currentView === 'admin' || ['ADMIN', 'SUPER_ADMIN', 'STAFF'].includes(role)) {
      fetchAdminData();
    }
  }, [currentView, authUser, currentUser, fetchAdminData]);

  // Filter calculation
  const filteredTours = tours.filter((t) => {
    // Keyword
    if (keyword) {
      const kw = keyword.toLowerCase();
      const matchTitle = t.title.toLowerCase().includes(kw);
      const matchDest = t.destinationCity.toLowerCase().includes(kw);
      const matchDep = t.departureCity.toLowerCase().includes(kw);
      if (!matchTitle && !matchDest && !matchDep) return false;
    }

    // Departure City
    if (filters.departureCity !== 'all') {
      if (!t.departureCity.toLowerCase().includes(filters.departureCity.toLowerCase())) {
        return false;
      }
    }

    // Destination City
    if (filters.destinationCity !== 'all') {
      if (!t.destinationCity.toLowerCase().includes(filters.destinationCity.toLowerCase())) {
        return false;
      }
    }

    // Category
    if (selectedCategory !== 'all' && t.categoryId !== selectedCategory) {
      return false;
    }

    // Price Range
    const minTourPrice = Math.min(...t.schedules.map((s) => Number(s.adultPrice)));
    if (filters.priceRange === 'under_4m' && minTourPrice >= 4000000) return false;
    if (filters.priceRange === '4m_6m' && (minTourPrice < 4000000 || minTourPrice > 6000000)) return false;
    if (filters.priceRange === 'above_6m' && minTourPrice <= 6000000) return false;

    // Duration filter (2N1Đ / 3N2Đ-4N3Đ / 5+ ngày)
    if (durationFilter === 'short' && Number(t.durationDays) > 2) return false;
    if (durationFilter === 'medium' && (Number(t.durationDays) < 3 || Number(t.durationDays) > 4)) return false;
    if (durationFilter === 'long' && Number(t.durationDays) < 5) return false;

    // Wishlist Only Filter
    if (showOnlyWishlist && !wishlist.includes(t.id)) {
      return false;
    }

    return true;
  });

  // Sorting
  const sortedTours = [...filteredTours].sort((a, b) => {
    const minA = Math.min(...a.schedules.map((s) => Number(s.adultPrice)));
    const minB = Math.min(...b.schedules.map((s) => Number(s.adultPrice)));

    if (sortBy === 'price_asc') return minA - minB;
    if (sortBy === 'price_desc') return minB - minA;
    if (sortBy === 'rating') return b.ratingAverage - a.ratingAverage;
    return b.reviewCount - a.reviewCount; // popular
  });

  // Wishlist toggle (Bảo vệ: Chỉ người dùng đã đăng nhập mới được lưu)
  const handleToggleWishlist = (tourId) => {
    if (!authUser) {
      showToast('Vui lòng đăng nhập để lưu tour vào danh sách yêu thích!');
      setShowAuth(true);
      return;
    }
    const uid = authUser.userId || authUser.id;
    setWishlist((prev) => {
      const exists = prev.includes(tourId);
      let updated;
      if (exists) {
        showToast('Đã xóa tour khỏi danh sách yêu thích');
        updated = prev.filter((id) => id !== tourId);
      } else {
        showToast('Đã lưu tour vào danh sách yêu thích!');
        updated = [...prev, tourId];
      }
      try {
        localStorage.setItem(`twm_wishlist_${uid}`, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  // Start Booking Flow (Bảo vệ: Bắt buộc đăng nhập trước khi tiến hành đặt tour)
  const handleStartBooking = (draft) => {
    if (!authUser) {
      showToast('Vui lòng đăng nhập để tiến hành đặt tour!');
      setShowAuth(true);
      return;
    }
    setActiveTourDetail(null);
    setBookingDraft(draft);
  };

  // Booking Success
  const handleBookingSuccess = (newBooking) => {
    setBookings((prev) => [newBooking, ...prev]);

    // Update remaining slots in local tours
    setTours((prev) =>
      prev.map((t) => {
        if (t.id === newBooking.tourId) {
          const updatedSchedules = t.schedules.map((s) => {
            if (s.id === newBooking.scheduleId) {
              const booked = s.bookedSlots + (newBooking.numAdults + newBooking.numChildren);
              return {
                ...s,
                bookedSlots: booked,
                status: booked >= s.maxCapacity ? 'SOLD_OUT' : 'AVAILABLE'
              };
            }
            return s;
          });
          return { ...t, schedules: updatedSchedules };
        }
        return t;
      })
    );

    setBookingDraft(null);
    setViewingTicket(newBooking);
    showToast(`Chúc mừng! Đặt tour thành công - Mã vé: ${newBooking.bookingCode}`);
  };

  // Cancel Booking with Refund Policy & Cập nhật SQL Server
  const handleCancelBooking = (booking) => {
    const depDate = new Date(booking.departureDate);
    const now = new Date();
    const diffDays = Math.ceil((depDate - now) / (1000 * 60 * 60 * 24));

    let refundPercent = 0;
    if (diffDays >= 15) refundPercent = 100;
    else if (diffDays >= 7) refundPercent = 70;
    else if (diffDays >= 3) refundPercent = 50;
    else refundPercent = 0;

    const refundAmount = (booking.finalAmount * refundPercent) / 100;

    const confirmMsg =
      `Chính sách hoàn hủy cho chuyến đi (Còn ${diffDays} ngày trước khởi hành):\n` +
      `• Tỷ lệ hoàn tiền: ${refundPercent}%\n` +
      `• Số tiền hoàn lại: ${refundAmount.toLocaleString('vi-VN')} đ\n\n` +
      `Bạn có chắc chắn muốn hủy đơn hàng này không?`;

    if (window.confirm(confirmMsg)) {
      // Gửi yêu cầu cập nhật hủy tới API & SQL Server
      fetch(`/api/bookings/${booking.bookingCode || booking.id}/cancel`, { method: 'POST' })
        .then((res) => res.json())
        .then((data) => {
          if (data.success) {
            showToast('Yêu cầu hủy đơn và hoàn tiền đã được xử lý thành công.');
          }
        })
        .catch(() => {});

      setBookings((prev) =>
        prev.map((b) =>
          b.id === booking.id
            ? { ...b, status: refundPercent > 0 ? 'REFUNDED' : 'CANCELLED', refundAmount }
            : b
        )
      );

      // Restore slot in tours
      setTours((prev) =>
        prev.map((t) => {
          if (t.id === booking.tourId) {
            const updated = t.schedules.map((s) => {
              if (s.departureDate === booking.departureDate) {
                return {
                  ...s,
                  bookedSlots: Math.max(0, s.bookedSlots - (booking.numAdults + booking.numChildren)),
                  status: 'AVAILABLE'
                };
              }
              return s;
            });
            return { ...t, schedules: updated };
          }
          return t;
        })
      );
    }
  };

  // Submit Review - Ghi nhận vào SQL Server & Kích hoạt Kiểm duyệt Admin
  const handleSubmitReview = async (reviewData) => {
    const uid = authUser?.userId || authUser?.id || currentUser.id || '3';
    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: reviewData.bookingId,
          tourId: reviewData.tourId,
          userId: uid,
          authorName: reviewData.authorName,
          authorAvatar: authUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
          rating: reviewData.rating,
          comment: reviewData.comment,
          photos: reviewData.photos || []
        })
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Không thể lưu đánh giá');
      }

      showToast('Đánh giá xác thực của bạn đã được gửi thành công!');
      // Tải lại danh sách tour và thông báo
      refreshTours().catch(() => {});
      loadNotifications(uid);
    } catch (err) {
      console.error('[Lỗi gửi đánh giá]:', err);
      showToast(err.message || 'Lỗi khi gửi đánh giá');
      throw err;
    }
  };

  // Admin cập nhật trạng thái đơn đặt (Lưu trực tiếp vào Microsoft SQL Server)
  const handleUpdateBookingStatus = async (bookingId, newStatus) => {
    const token = localStorage.getItem('twm_token') || '';
    const role = authUser?.role || currentUser?.role || 'USER';
    const isSuperAdmin = ['SUPER_ADMIN', 'ADMIN'].includes(role);
    try {
      const res = await fetch(`/api/admin/bookings/${encodeURIComponent(bookingId)}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ status: newStatus })
      });
      const result = await res.json();
      if (result.success) {
        showToast(result.message || `Đã cập nhật trạng thái đơn thành: ${newStatus}`);
        // Cập nhật lại danh sách adminBookings
        setAdminBookings((prev) =>
          prev.map((b) =>
            b.id === bookingId || b.bookingCode === bookingId
              ? { ...b, status: newStatus, paymentStatus: result.data?.paymentStatus || b.paymentStatus }
              : b
          )
        );
        // Đồng bộ với danh sách bookings của tài khoản đang đăng nhập nếu có
        setBookings((prev) =>
          prev.map((b) =>
            b.id === bookingId || b.bookingCode === bookingId
              ? { ...b, status: newStatus, paymentStatus: result.data?.paymentStatus || b.paymentStatus }
              : b
          )
        );
        // Tải lại báo cáo Dashboard từ SQL Server nếu là Super Admin
        if (isSuperAdmin) {
          fetch('/api/admin/dashboard', {
            headers: token ? { Authorization: `Bearer ${token}` } : {}
          })
            .then((r) => r.json())
            .then((r) => {
              if (r.success && r.data) setAdminDashboardData(r.data);
            })
            .catch(() => {});
        }
      } else {
        showToast(result.message || 'Lỗi cập nhật trạng thái đơn');
      }
    } catch (err) {
      console.error('[handleUpdateBookingStatus] Lỗi kết nối:', err);
      // Fallback cục bộ nếu lỗi mạng
      setAdminBookings((prev) =>
        prev.map((b) => (b.id === bookingId ? { ...b, status: newStatus } : b))
      );
      showToast(`Đã cập nhật trạng thái đơn thành: ${newStatus}`);
    }
  };

  return (
    <div className={`travel-app-root ${isSidebarOpen ? 'layout-sidebar-open' : 'layout-sidebar-closed'}`}>
      {/* Auth Modal (login / register / forgot-password) */}
      <AuthModal
        isOpen={showAuth}
        onClose={() => setShowAuth(false)}
        onLoginSuccess={handleLoginSuccess}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="toast-notification-pill animate-fade-in">
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Left Sidebar Menu Navigation */}
      <Sidebar
        isOpen={isSidebarOpen}
        onToggle={toggleSidebar}
        onClose={() => setIsSidebarOpen(false)}
        currentView={currentView}
        setCurrentView={setCurrentView}
        wishlistCount={wishlist.length}
        bookingsCount={bookings.length}
        openMyTrips={() => {
          if (!authUser) {
            showToast('Vui lòng đăng nhập để xem lịch sử chuyến đi của bạn!');
            setShowAuth(true);
            return;
          }
          setShowMyTrips(true);
        }}
        openWishlist={() => {
          if (!authUser) {
            showToast('Vui lòng đăng nhập để xem danh sách tour yêu thích!');
            setShowAuth(true);
            return;
          }
          if (wishlist.length === 0) {
            showToast('Danh sách yêu thích đang trống. Hãy nhấn thả tim ở các tour để lưu nhé!');
            return;
          }
          setShowOnlyWishlist(true);
          showToast(`Đang hiển thị ${wishlist.length} tour trong danh sách yêu thích của bạn`);
          const el = document.getElementById('catalog-section');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }}
        currentUser={currentUser}
        authUser={authUser}
        openRoleModal={() => {
          const role = authUser?.role || currentUser?.role;
          if (role === 'SUPER_ADMIN' || role === 'ADMIN') {
            setShowRoleModal(true);
          } else {
            showToast('Chỉ tài khoản Quản trị viên (Admin) mới có quyền truy cập bảng phân quyền');
          }
        }}
        openAuth={() => setShowAuth(true)}
        onLogout={handleLogout}
        showToast={showToast}
        onOpenNotifications={() => setShowNotificationHub(true)}
        unreadNotificationsCount={notifications.filter((n) => !n.is_read).length}
      />

      {/* Main Viewport Container */}
      <div className="app-main-viewport">
        {/* Top Navbar */}
        <Navbar
          currentView={currentView}
          setCurrentView={setCurrentView}
          wishlistCount={wishlist.length}
          openMyTrips={() => {
            if (!authUser) {
              showToast('Vui lòng đăng nhập để xem lịch sử chuyến đi của bạn!');
              setShowAuth(true);
              return;
            }
            setShowMyTrips(true);
          }}
          openWishlist={() => {
            if (!authUser) {
              showToast('Vui lòng đăng nhập để xem danh sách tour yêu thích!');
              setShowAuth(true);
              return;
            }
            if (wishlist.length === 0) {
              showToast('Danh sách yêu thích đang trống. Hãy nhấn thả tim ở các tour để lưu nhé!');
              return;
            }
            setShowOnlyWishlist(true);
            showToast(`Đang hiển thị ${wishlist.length} tour trong danh sách yêu thích của bạn`);
            const el = document.getElementById('catalog-section');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
          }}
          currentUser={currentUser}
          authUser={authUser}
          openRoleModal={() => {
            const role = authUser?.role || currentUser?.role;
            if (role === 'SUPER_ADMIN' || role === 'ADMIN') {
              setShowRoleModal(true);
            } else {
              showToast('Chỉ tài khoản Quản trị viên (Admin) mới có quyền truy cập bảng phân quyền');
            }
          }}
          openAuth={() => setShowAuth(true)}
          onLogout={handleLogout}
          showToast={showToast}
          isSidebarOpen={isSidebarOpen}
          onToggleSidebar={toggleSidebar}
          onOpenNotifications={() => setShowNotificationHub(true)}
          unreadNotificationsCount={notifications.filter((n) => !n.is_read).length}
        />

        {/* MAIN VIEW: CLIENT OR ADMIN */}
        {currentView === 'client' ? (
          <main className="home-main-canvas">
            {/* 1. Hero Banner Slider + Blue Marquee + 4-Col Trust Bar */}
            <HeroSection
              filters={filters}
              setFilters={setFilters}
              onSearch={() => {
                setShowOnlyWishlist(false);
                const el = document.getElementById('catalog-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              onScrollToCustomTour={() => {
                const el = document.getElementById('custom-tour-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
            />

            {/* 2. "Hôm nay bạn muốn đi đâu?" - 6 Destination Cards Grid */}
            <DestinationGridSection
              onSelectDestination={(destValue) => {
                setShowOnlyWishlist(false);
                setSelectedCategory('all');
                setFilters((prev) => ({
                  ...prev,
                  destinationCity: destValue || 'all'
                }));
                const el = document.getElementById('catalog-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
            />

            {/* 3. "Tour & Combo hot tuần này" - Filter Tabs & 4-Col Tour Catalog */}
            <section id="catalog-section" className="container home-catalog-section">
              {showOnlyWishlist && (
                <div className="home-wishlist-banner">
                  <span>
                    ❤️ Đang xem danh sách yêu thích của bạn ({wishlist.length} tour)
                  </span>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline"
                    onClick={() => setShowOnlyWishlist(false)}
                  >
                    Xem tất cả tour
                  </button>
                </div>
              )}

              {durationFilter !== 'all' && !showOnlyWishlist && (
                <div className="home-active-filter-banner">
                  <span>
                    ⏱️ Đang lọc theo quỹ thời gian:{' '}
                    <strong>
                      {durationFilter === 'short'
                        ? '2 Ngày 1 Đêm'
                        : durationFilter === 'medium'
                        ? '3N2Đ – 4N3Đ'
                        : 'Từ 5 Ngày trở lên'}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setDurationFilter('all')}
                  >
                    Hiển thị tất cả thời lượng
                  </button>
                </div>
              )}

              {filters.destinationCity !== 'all' && !showOnlyWishlist && (
                <div className="home-active-filter-banner">
                  <span>
                    📍 Đang lọc hành trình đi: <strong>{filters.destinationCity}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setFilters((prev) => ({ ...prev, destinationCity: 'all' }))
                    }
                  >
                    Hiển thị tất cả điểm đến
                  </button>
                </div>
              )}

              <FilterBar
                categories={categories}
                selectedCategory={selectedCategory}
                setSelectedCategory={(cat) => {
                  setShowOnlyWishlist(false);
                  setSelectedCategory(cat);
                }}
                keyword={keyword}
                setKeyword={(kw) => {
                  setShowOnlyWishlist(false);
                  setKeyword(kw);
                }}
                sortBy={sortBy}
                setSortBy={setSortBy}
                totalResults={sortedTours.length}
              />

              {/* Tour Cards Grid (4 Columns on Desktop) */}
              {sortedTours.length > 0 ? (
                <>
                  <div className="home-tours-grid-4">
                    {sortedTours.map((tour) => (
                      <TourCard
                        key={tour.id}
                        tour={tour}
                        onSelectTour={(t) => setActiveTourDetail(t)}
                        onToggleWishlist={handleToggleWishlist}
                        isWishlisted={wishlist.includes(tour.id)}
                      />
                    ))}
                  </div>

                  <div className="home-catalog-more-wrap">
                    <button
                      type="button"
                      className="home-btn-more-pill"
                      onClick={() => {
                        setKeyword('');
                        setSelectedCategory('all');
                        setDurationFilter('all');
                        setShowOnlyWishlist(false);
                        setFilters({
                          departureCity: 'all',
                          destinationCity: 'all',
                          departureDate: '',
                          priceRange: 'all'
                        });
                        showToast(`Đang hiển thị toàn bộ ${tours.length} hành trình đặc sắc!`);
                      }}
                    >
                      <span>Xem tất cả hành trình ({tours.length} tour)</span>
                      <span>→</span>
                    </button>
                  </div>
                </>
              ) : (
                <div className="no-tours-found glass-panel">
                  <h3>Không tìm thấy tour phù hợp</h3>
                  <p>Quý khách vui lòng thử điều chỉnh lại bộ lọc hoặc tìm kiếm từ khóa khác.</p>
                  <button
                    className="btn btn-outline"
                    onClick={() => {
                      setKeyword('');
                      setSelectedCategory('all');
                      setDurationFilter('all');
                      setFilters({
                        departureCity: 'all',
                        destinationCity: 'all',
                        departureDate: '',
                        priceRange: 'all'
                      });
                    }}
                  >
                    Xóa toàn bộ bộ lọc
                  </button>
                </div>
              )}
            </section>

            {/* 4. Các phân khu tiếp theo trên Trang chủ: Brand Story, Đối tác, Quỹ thời gian, Tour đoàn, Promo nhóm, FAQ, Nhật ký & Newsletter */}
            <LowerHomepageSections
              onExploreCatalog={() => {
                const el = document.getElementById('catalog-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              onSelectDuration={(dur) => {
                setShowOnlyWishlist(false);
                setDurationFilter(dur || 'all');
                const el = document.getElementById('catalog-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              onOpenCommunity={() => {
                setCurrentView('community');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onQuoteSubmitted={() => {
                const uid = authUser?.userId || authUser?.id;
                if (uid) loadNotifications(uid);
              }}
              authUser={authUser}
              showToast={showToast}
            />
          </main>
        ) : currentView === 'community' ? (
        /* TRAVEL COMMUNITY & UGC STORIES VIEW */
        <main>
          <CommunitySection
            currentUser={authUser || currentUser}
            bookings={bookings}
            onSelectTour={(tourId) => {
              const matched = tours.find(
                (t) => t.id === tourId || t.tour_id === tourId || t.id === `dbtour-${tourId}`
              );
              if (matched) {
                setActiveTourDetail(matched);
                setCurrentView('client');
              } else {
                showToast('Chuyển hướng đến danh mục khám phá tour...');
                setCurrentView('client');
              }
            }}
          />
        </main>
      ) : (
        /* ADMIN DASHBOARD VIEW */
        <main>
          <AdminDashboard
            tours={tours}
            managedTours={managedTours}
            bookings={adminBookings}
            coupons={coupons}
            isTourAdmin={['SUPER_ADMIN', 'ADMIN'].includes(authUser?.role || currentUser?.role)}
            onUpdateBookingStatus={handleUpdateBookingStatus}
            onCreateTour={handleCreateTour}
            onUpdateTour={handleUpdateTour}
            onDeleteTour={handleDeleteTour}
            revenueChart={adminDashboardData?.revenueChart}
            dashboardSummary={adminDashboardData?.summary}
          />
        </main>
      )}

      {/* FOOTER */}
      <footer className="footer-wrapper">
        <div className="container footer-container">
          <div className="footer-col">
            <h4 className="footer-title">TRAVEL WITH ME</h4>
            <p className="footer-desc">
              Hệ thống đặt tour du lịch trực tuyến số 1 Việt Nam. Khám phá vẻ đẹp kỳ vĩ của dải đất hình chữ S với dịch vụ tận tâm và chuyên nghiệp.
            </p>
            <div className="footer-hotline">
              <span>Hotline hỗ trợ 24/7:</span>
              <strong>1900 6868 - 0912 345 678</strong>
            </div>
          </div>

          <div className="footer-col">
            <h5 className="col-heading">Điểm Đến Hấp Dẫn</h5>
            <ul className="footer-links">
              <li>Du Thuyền Vịnh Hạ Long</li>
              <li>Đà Nẵng - Cầu Vàng - Hội An</li>
              <li>Chinh Phục Đỉnh Fansipan Sa Pa</li>
              <li>Thiên Đường Biển Đảo Phú Quốc</li>
              <li>Mùa Hoa Tam Giác Mạch Hà Giang</li>
            </ul>
          </div>

          <div className="footer-col">
            <h5 className="col-heading">Chính Sách & Hỗ Trợ</h5>
            <ul className="footer-links">
              <li>Điều khoản sử dụng</li>
              <li>Chính sách bảo mật thông tin</li>
              <li>Chính sách hoàn tiền & Hủy tour</li>
              <li>Bảo hiểm du lịch trọn gói</li>
              <li>Hướng dẫn thanh toán trực tuyến</li>
            </ul>
          </div>

          <div className="footer-col">
            <h5 className="col-heading">Phương Thức Thanh Toán</h5>
            <div className="payment-badges-row">
              <span className="pay-badge">VNPay</span>
              <span className="pay-badge">MoMo</span>
              <span className="pay-badge">VietQR</span>
              <span className="pay-badge">Visa</span>
              <span className="pay-badge">Mastercard</span>
            </div>
            <p className="license-text">
              Giấy phép kinh doanh lữ hành Quốc tế số: 01-1234/2026/TCDL-GP LHQT.
            </p>
          </div>
        </div>

        <div className="footer-bottom-bar">
          <div className="container bottom-bar-inner">
            <span>© 2026 Travel With Me. Tất cả quyền được bảo lưu.</span>
            <span>Thiết kế & Vận hành bởi Travel With Me Team.</span>
          </div>
        </div>
      </footer>

      {/* Floating AI Chatbot Advisor */}
      <ChatbotWidget
        tours={tours}
        onSelectTour={(tour) => setActiveTourDetail(tour)}
      />

      {/* MODALS */}
      {/* 1. Tour Detail Modal */}
      {activeTourDetail && (
        <TourDetailModal
          tour={activeTourDetail}
          onClose={() => setActiveTourDetail(null)}
          onStartBooking={handleStartBooking}
        />
      )}

      {/* 2. Booking Modal */}
      {bookingDraft && (
        <BookingModal
          bookingDraft={bookingDraft}
          onClose={() => setBookingDraft(null)}
          onBookingSuccess={handleBookingSuccess}
          authUser={authUser}
        />
      )}

      {/* 3. Electronic Ticket & VietQR Payment Verification Modal */}
      {viewingTicket && (
        <TicketModal
          booking={viewingTicket}
          onClose={() => setViewingTicket(null)}
          onOpenMyTrips={() => setShowMyTrips(true)}
          onBookingUpdated={(updatedBk) => {
            setViewingTicket(updatedBk);
            setBookings((prev) =>
              prev.map((b) =>
                b.bookingCode === updatedBk.bookingCode || b.id === updatedBk.id
                  ? updatedBk
                  : b
              )
            );
          }}
        />
      )}

      {/* 4. My Trips Modal */}
      {showMyTrips && (
        <MyTripsModal
          bookings={bookings}
          onClose={() => setShowMyTrips(false)}
          onViewTicket={(b) => setViewingTicket(b)}
          onOpenReview={(b) => setReviewBookingTarget(b)}
          onCancelBooking={handleCancelBooking}
        />
      )}

      {/* 5. Review Modal */}
      {reviewBookingTarget && (
        <ReviewModal
          booking={reviewBookingTarget}
          onClose={() => setReviewBookingTarget(null)}
          onSubmitReview={handleSubmitReview}
        />
      )}

      {/* 6. Role & RBAC Modal */}
      <RoleModal
        isOpen={showRoleModal}
        onClose={() => setShowRoleModal(false)}
        currentUser={currentUser}
        onSelectUser={(user) => {
          setCurrentUser(user);
          if (user.role === 'USER' && currentView === 'admin') {
            setCurrentView('client');
          }
        }}
        onNotify={showToast}
      />

      {/* 7. Multi-channel Notification Hub Drawer */}
      <NotificationHub
        isOpen={showNotificationHub}
        onClose={() => setShowNotificationHub(false)}
        notifications={notifications}
        onMarkAsRead={handleMarkNotificationAsRead}
        onMarkAllAsRead={handleMarkAllNotificationsAsRead}
        onSimulateReminder={handleSimulateReminder}
        onActionClick={handleNotificationAction}
      />
      </div> {/* Kết thúc app-main-viewport */}
    </div>
  );
}
