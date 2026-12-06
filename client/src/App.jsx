import React, { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { FilterBar } from './components/FilterBar';
import { TourCard } from './components/TourCard';

import {
  mockTours,
  mockCategories,
  mockCoupons
} from './data/mockData';

import './App.css';

// Lazy-loaded feature modules & modals để tối ưu bundle tải trang đầu
const AdminDashboard = lazy(() =>
  import('./components/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const CommunitySection = lazy(() =>
  import('./components/CommunitySection').then((m) => ({ default: m.CommunitySection }))
);
const TourDetailModal = lazy(() =>
  import('./components/TourDetailModal').then((m) => ({ default: m.TourDetailModal }))
);
const BookingModal = lazy(() =>
  import('./components/BookingModal').then((m) => ({ default: m.BookingModal }))
);
const TicketModal = lazy(() =>
  import('./components/TicketModal').then((m) => ({ default: m.TicketModal }))
);
const MyTripsModal = lazy(() =>
  import('./components/MyTripsModal').then((m) => ({ default: m.MyTripsModal }))
);
const ReviewModal = lazy(() =>
  import('./components/ReviewModal').then((m) => ({ default: m.ReviewModal }))
);
const RoleModal = lazy(() =>
  import('./components/RoleModal').then((m) => ({ default: m.RoleModal }))
);
const AuthModal = lazy(() =>
  import('./components/AuthModal').then((m) => ({ default: m.AuthModal }))
);
const NotificationHub = lazy(() =>
  import('./components/NotificationHub').then((m) => ({ default: m.NotificationHub }))
);
const ChatbotWidget = lazy(() =>
  import('./components/ChatbotWidget').then((m) => ({ default: m.ChatbotWidget }))
);

function isNotificationUnread(notif) {
  if (!notif) return false;
  if (notif.isRead !== undefined) return !notif.isRead;
  return notif.is_read === 0 || notif.is_read === false;
}

function getInitialQueryParams() {
  try {
    const params = new URLSearchParams(window.location.search);
    return {
      departureCity: params.get('dep') || 'all',
      destinationCity: params.get('dest') || 'all',
      departureDate: params.get('date') || '',
      priceRange: params.get('price') || 'all',
      category: params.get('cat') || 'all',
      keyword: params.get('q') || '',
      sortBy: params.get('sort') || 'popular'
    };
  } catch {
    return {
      departureCity: 'all',
      destinationCity: 'all',
      departureDate: '',
      priceRange: 'all',
      category: 'all',
      keyword: '',
      sortBy: 'popular'
    };
  }
}

export default function App() {
  const initialQuery = useMemo(() => getInitialQueryParams(), []);

  // ── Core App & Auth State (Khai báo toàn bộ useState ở đầu component) ────────
  const [currentView, setCurrentView] = useState('client'); // 'client' | 'community' | 'admin'
  const [tours, setTours] = useState([]);
  const [toursLoading, setToursLoading] = useState(true);
  const [managedTours, setManagedTours] = useState([]);
  const [categories, setCategories] = useState(mockCategories);
  const [coupons, setCoupons] = useState(mockCoupons);
  const [bookings, setBookings] = useState([]);
  const [adminBookings, setAdminBookings] = useState([]);
  const [adminDashboardData, setAdminDashboardData] = useState(null);
  const [wishlist, setWishlist] = useState([]);
  const [showOnlyWishlist, setShowOnlyWishlist] = useState(false);
  const [showNotificationHub, setShowNotificationHub] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [toastMessage, setToastMessage] = useState('');
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [showAuth, setShowAuth] = useState(false);

  const [authUser, setAuthUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('twm_user'));
    } catch {
      return null;
    }
  });

  const [currentUser, setCurrentUser] = useState({
    id: '3',
    fullName: 'Khách Du Lịch',
    email: '',
    role: 'USER',
    roleBadge: 'Khách Hàng Du Lịch'
  });

  // Search & Filter State (Khởi tạo từ URL query string)
  const [filters, setFilters] = useState({
    departureCity: initialQuery.departureCity,
    destinationCity: initialQuery.destinationCity,
    departureDate: initialQuery.departureDate,
    priceRange: initialQuery.priceRange
  });
  const [selectedCategory, setSelectedCategory] = useState(initialQuery.category);
  const [keyword, setKeyword] = useState(initialQuery.keyword);
  const [sortBy, setSortBy] = useState(initialQuery.sortBy);

  // Modals State
  const [activeTourDetail, setActiveTourDetail] = useState(null);
  const [bookingDraft, setBookingDraft] = useState(null);
  const [viewingTicket, setViewingTicket] = useState(null);
  const [showMyTrips, setShowMyTrips] = useState(false);
  const [reviewBookingTarget, setReviewBookingTarget] = useState(null);

  // Sidebar Left Navigation State (CHỈ bật khi Admin thực sự đã đăng nhập)
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
    try {
      const saved = localStorage.getItem('twm_sidebar_open');
      return saved !== null ? JSON.parse(saved) : true;
    } catch {
      return true;
    }
  });

  const isAuthenticatedAdmin = Boolean(
    authUser && ['SUPER_ADMIN', 'ADMIN'].includes(authUser.role)
  );
  const canAccessAdminPortal = Boolean(
    authUser && ['SUPER_ADMIN', 'ADMIN', 'STAFF'].includes(authUser.role)
  );
  const effectiveView = !canAccessAdminPortal && currentView === 'admin' ? 'client' : currentView;

  const toggleSidebar = useCallback(() => {
    if (!isAuthenticatedAdmin) return;
    setIsSidebarOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('twm_sidebar_open', JSON.stringify(next));
      } catch {
        // ignore storage error
      }
      return next;
    });
  }, [isAuthenticatedAdmin]);

  // Hỗ trợ phím tắt Ctrl/Cmd + B chỉ khi Admin đăng nhập
  useEffect(() => {
    if (!isAuthenticatedAdmin) return undefined;
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        toggleSidebar();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isAuthenticatedAdmin, toggleSidebar]);

  // Đồng bộ URL query string khi lọc ở Client Portal
  useEffect(() => {
    if (effectiveView !== 'client') return;
    try {
      const params = new URLSearchParams();
      if (keyword.trim()) params.set('q', keyword.trim());
      if (selectedCategory !== 'all') params.set('cat', selectedCategory);
      if (filters.departureCity !== 'all') params.set('dep', filters.departureCity);
      if (filters.destinationCity !== 'all') params.set('dest', filters.destinationCity);
      if (filters.departureDate) params.set('date', filters.departureDate);
      if (filters.priceRange !== 'all') params.set('price', filters.priceRange);
      if (sortBy !== 'popular') params.set('sort', sortBy);
      const qs = params.toString();
      const nextUrl = `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`;
      window.history.replaceState(null, '', nextUrl);
    } catch {
      // ignore history error
    }
  }, [effectiveView, keyword, selectedCategory, filters, sortBy]);

  // Toast helper
  const showToast = useCallback((msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  }, []);

  // Nạp dữ liệu cá nhân (Notifications, My-Trips, Wishlist) chỉ khi ĐÃ đăng nhập
  useEffect(() => {
    const uid = authUser?.userId || authUser?.id;
    const token = localStorage.getItem('twm_token') || '';
    if (!uid || !token) return undefined;

    let cancelled = false;
    const authHeaders = { Authorization: `Bearer ${token}` };

    try {
      const savedWishlist = JSON.parse(localStorage.getItem(`twm_wishlist_${uid}`) || '[]');
      if (Array.isArray(savedWishlist)) {
        Promise.resolve().then(() => {
          if (!cancelled) setWishlist(savedWishlist);
        });
      }
    } catch {
      // ignore storage error
    }

    fetch(`/api/notifications`, { headers: authHeaders })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data.success && Array.isArray(data.data)) {
          setNotifications(data.data);
        }
      })
      .catch(() => {});

    fetch(`/api/bookings/my-trips?userId=${encodeURIComponent(uid)}`, { headers: authHeaders })
      .then((res) => res.json())
      .then((res) => {
        if (!cancelled && res.success && Array.isArray(res.data)) {
          setBookings(res.data);
        }
      })
      .catch((err) => {
        console.error('[Lỗi tải My-Trips]:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [authUser]);

  // Notification action handlers
  const handleMarkNotificationAsRead = useCallback(async (id) => {
    const token = localStorage.getItem('twm_token') || '';
    if (!token) return;
    try {
      await fetch(`/api/notifications/${encodeURIComponent(id)}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true, is_read: 1 } : n))
      );
    } catch (e) {
      console.error(e);
    }
  }, []);

  const handleMarkAllNotificationsAsRead = useCallback(async () => {
    const token = localStorage.getItem('twm_token') || '';
    if (!token) return;
    try {
      await fetch('/api/notifications/read-all', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        }
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true, is_read: 1 })));
      showToast('Đã đánh dấu tất cả thông báo là đã đọc');
    } catch (e) {
      console.error(e);
    }
  }, [showToast]);

  const handleSimulateReminder = useCallback(async (channel = 'ZALO') => {
    const token = localStorage.getItem('twm_token') || '';
    if (!authUser || !token) {
      showToast('Vui lòng đăng nhập để thử nghiệm thông báo nhắc lịch!');
      setShowAuth(true);
      return;
    }
    const targetBooking = bookings.find((b) => b.status === 'CONFIRMED' || b.status === 'PAID') || bookings[0];
    const bookingCode = targetBooking ? (targetBooking.bookingCode || targetBooking.id) : null;

    try {
      const res = await fetch('/api/notifications/simulate-reminder', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ bookingCode, channel })
      });
      const data = await res.json();
      if (res.ok && data.success && data.data) {
        setNotifications((prev) => [data.data, ...prev]);
        showToast(`Đã gửi thông báo nhắc lịch 24h trước giờ khởi hành qua kênh [${channel}]!`);
      } else {
        showToast(data.message || 'Không thể gửi thông báo nhắc lịch');
      }
    } catch {
      showToast('Lỗi khi kích hoạt thông báo nhắc lịch');
    }
  }, [authUser, bookings, showToast]);

  const handleNotificationAction = useCallback((notif) => {
    const payload = notif?.data || {};
    const actionUrl = notif?.action_url || '';

    const openBookingByCode = async (code) => {
      if (!code) {
        setShowMyTrips(true);
        setShowNotificationHub(false);
        return;
      }
      const matched = bookings.find((b) => b.bookingCode === code || b.id === code);
      if (matched) {
        setViewingTicket(matched);
        setShowNotificationHub(false);
        return;
      }
      const token = localStorage.getItem('twm_token') || '';
      if (token) {
        try {
          const res = await fetch(`/api/bookings/${encodeURIComponent(code)}`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          const json = await res.json();
          if (res.ok && json.success && json.data) {
            setViewingTicket(json.data);
            setShowNotificationHub(false);
            return;
          }
        } catch {
          // fallback below
        }
      }
      setShowMyTrips(true);
      setShowNotificationHub(false);
    };

    if (payload.action === 'VIEW_TICKET') {
      void openBookingByCode(payload.bookingCode);
      return;
    }
    if (payload.action === 'WRITE_REVIEW') {
      const matched = bookings.find(
        (b) => b.bookingCode === payload.bookingCode || String(b.id) === String(payload.bookingId)
      );
      if (matched) {
        setReviewBookingTarget(matched);
      } else {
        setShowMyTrips(true);
      }
      setShowNotificationHub(false);
      return;
    }
    if (payload.action === 'VIEW_STORY' || notif?.type === 'COMMUNITY') {
      setCurrentView('community');
      setShowNotificationHub(false);
      return;
    }

    if (actionUrl.startsWith('#ticket-')) {
      void openBookingByCode(actionUrl.replace('#ticket-', ''));
    } else if (actionUrl.startsWith('#community')) {
      setCurrentView('community');
      setShowNotificationHub(false);
    } else if (actionUrl.startsWith('#review-')) {
      const code = actionUrl.replace('#review-', '');
      const matched = bookings.find((b) => b.bookingCode === code || b.id === code);
      if (matched) {
        setReviewBookingTarget(matched);
      } else {
        setShowMyTrips(true);
      }
      setShowNotificationHub(false);
    }
  }, [bookings]);

  const handleLoginSuccess = useCallback((userData) => {
    setAuthUser(userData);
    setShowAuth(false);
    if (userData?.role) {
      setCurrentUser({
        id: String(userData.userId || userData.id || '3'),
        fullName: userData.fullName || 'Thành viên',
        email: userData.email || '',
        role: userData.role,
        roleBadge: userData.role
      });
    }
    showToast(`Chào mừng ${userData.fullName || 'bạn'} trở lại!`);
  }, [showToast]);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('twm_token');
    localStorage.removeItem('twm_user');
    setAuthUser(null);
    setBookings([]);
    setAdminBookings([]);
    setAdminDashboardData(null);
    setManagedTours([]);
    setNotifications([]);
    setWishlist([]);
    setShowOnlyWishlist(false);
    setShowRoleModal(false);
    setShowMyTrips(false);
    setShowNotificationHub(false);
    setCurrentView('client');
    setCurrentUser({
      id: '3',
      fullName: 'Khách Du Lịch',
      email: '',
      role: 'USER',
      roleBadge: 'Khách Hàng Du Lịch'
    });
    showToast('Đã đăng xuất thành công');
  }, [showToast]);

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
    if (!token) return;
    const response = await fetch('/api/admin/tours', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const result = await response.json();
    if (!response.ok || !result.success || !Array.isArray(result.data)) {
      throw new Error(result.message || 'Không thể tải danh sách tour quản trị');
    }
    setManagedTours(result.data);
  }, []);

  // Tải danh sách tour, danh mục, mã khuyến mãi ban đầu từ SQL Server
  useEffect(() => {
    let cancelled = false;
    fetch('/api/tours')
      .then((res) => res.json())
      .then((result) => {
        if (cancelled) return;
        if (result.success && Array.isArray(result.data) && result.data.length > 0) {
          setTours(result.data);
        } else {
          setTours(mockTours);
        }
      })
      .catch((err) => {
        console.error('[Lỗi tải danh sách tour]:', err);
        if (!cancelled) setTours(mockTours);
      })
      .finally(() => {
        if (!cancelled) setToursLoading(false);
      });

    fetch('/api/categories')
      .then((res) => res.json())
      .then((result) => {
        if (!cancelled && result.success && Array.isArray(result.data)) setCategories(result.data);
      })
      .catch(() => {});

    fetch('/api/coupons')
      .then((res) => res.json())
      .then((result) => {
        if (!cancelled && result.success && Array.isArray(result.data)) setCoupons(result.data);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  // Nạp tour quản trị khi Admin mở Kênh Quản Trị
  useEffect(() => {
    if (effectiveView !== 'admin' || !isAuthenticatedAdmin) return undefined;
    const token = localStorage.getItem('twm_token') || '';
    if (!token) return undefined;
    let cancelled = false;
    fetch('/api/admin/tours', {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then((res) => res.json())
      .then((result) => {
        if (!cancelled && result.success && Array.isArray(result.data)) {
          setManagedTours(result.data);
        }
      })
      .catch((err) => {
        console.error('[Lỗi tải tour quản trị]:', err);
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveView, isAuthenticatedAdmin]);

  const sendAdminTourRequest = useCallback(async (method, path, body, successMessage) => {
    const token = localStorage.getItem('twm_token') || '';
    const response = await fetch(path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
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

  // Tự động tải dữ liệu Admin từ SQL Server khi Admin/Staff đăng nhập hoặc mở Kênh Quản trị
  useEffect(() => {
    if (!canAccessAdminPortal) return undefined;
    if (effectiveView !== 'admin') return undefined;
    const token = localStorage.getItem('twm_token') || '';
    if (!token) return undefined;

    let cancelled = false;
    const authHeaders = { Authorization: `Bearer ${token}` };

    Promise.all([
      fetch('/api/admin/bookings', { headers: authHeaders }).then((r) => r.json()).catch(() => ({})),
      isAuthenticatedAdmin
        ? fetch('/api/admin/dashboard', { headers: authHeaders }).then((r) => r.json()).catch(() => ({}))
        : Promise.resolve({})
    ])
      .then(([bookingsRes, dashRes]) => {
        if (cancelled) return;
        if (bookingsRes.success && Array.isArray(bookingsRes.data)) {
          setAdminBookings(bookingsRes.data);
        }
        if (dashRes.success && dashRes.data) {
          setAdminDashboardData(dashRes.data);
        }
      })
      .catch((err) => {
        console.error('[Admin fetch error]:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [effectiveView, canAccessAdminPortal, isAuthenticatedAdmin]);

  // Filter & Sorting memoized
  const filteredTours = useMemo(() => {
    return tours.filter((t) => {
      if (keyword) {
        const kw = keyword.toLowerCase();
        const matchTitle = t.title.toLowerCase().includes(kw);
        const matchDest = t.destinationCity.toLowerCase().includes(kw);
        const matchDep = t.departureCity.toLowerCase().includes(kw);
        if (!matchTitle && !matchDest && !matchDep) return false;
      }

      if (filters.departureCity !== 'all') {
        if (!t.departureCity.toLowerCase().includes(filters.departureCity.toLowerCase())) {
          return false;
        }
      }

      if (filters.destinationCity !== 'all') {
        if (!t.destinationCity.toLowerCase().includes(filters.destinationCity.toLowerCase())) {
          return false;
        }
      }

      if (filters.departureDate && Array.isArray(t.schedules) && t.schedules.length > 0) {
        const hasMatchDate = t.schedules.some((s) => s.departureDate >= filters.departureDate);
        if (!hasMatchDate) return false;
      }

      if (selectedCategory !== 'all' && t.categoryId !== selectedCategory) {
        return false;
      }

      const prices = (t.schedules || []).map((s) => Number(s.adultPrice)).filter((p) => p > 0);
      const minTourPrice = prices.length > 0 ? Math.min(...prices) : 0;
      if (filters.priceRange === 'under_4m' && minTourPrice >= 4000000) return false;
      if (filters.priceRange === '4m_6m' && (minTourPrice < 4000000 || minTourPrice > 6000000)) return false;
      if (filters.priceRange === 'above_6m' && minTourPrice <= 6000000) return false;

      if (showOnlyWishlist && !wishlist.includes(t.id)) {
        return false;
      }

      return true;
    });
  }, [tours, keyword, filters, selectedCategory, showOnlyWishlist, wishlist]);

  const sortedTours = useMemo(() => {
    return [...filteredTours].sort((a, b) => {
      const pricesA = (a.schedules || []).map((s) => Number(s.adultPrice)).filter((p) => p > 0);
      const pricesB = (b.schedules || []).map((s) => Number(s.adultPrice)).filter((p) => p > 0);
      const minA = pricesA.length > 0 ? Math.min(...pricesA) : 0;
      const minB = pricesB.length > 0 ? Math.min(...pricesB) : 0;

      if (sortBy === 'price_asc') return minA - minB;
      if (sortBy === 'price_desc') return minB - minA;
      if (sortBy === 'rating') return (b.ratingAverage || 0) - (a.ratingAverage || 0);
      return (b.reviewCount || 0) - (a.reviewCount || 0);
    });
  }, [filteredTours, sortBy]);

  // Wishlist toggle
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
      } catch {
        // ignore storage error
      }
      return updated;
    });
  };

  // Start Booking Flow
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

  // Cancel Booking (Chờ kết quả API + Bearer JWT trước khi cập nhật UI)
  const handleCancelBooking = async (booking) => {
    const depDate = new Date(booking.departureDate);
    const now = new Date();
    const diffDays = Math.ceil((depDate - now) / (1000 * 60 * 60 * 24));

    let refundPercent = 0;
    if (diffDays >= 15) refundPercent = 100;
    else if (diffDays >= 7) refundPercent = 70;
    else if (diffDays >= 3) refundPercent = 50;

    const refundAmount = (booking.finalAmount * refundPercent) / 100;

    const confirmMsg =
      `Chính sách hoàn hủy cho chuyến đi (Còn ${diffDays} ngày trước khởi hành):\n` +
      `• Tỷ lệ hoàn tiền: ${refundPercent}%\n` +
      `• Số tiền hoàn lại: ${refundAmount.toLocaleString('vi-VN')} đ\n\n` +
      `Bạn có chắc chắn muốn hủy đơn hàng này không?`;

    if (!window.confirm(confirmMsg)) return;

    const token = localStorage.getItem('twm_token') || '';
    if (!token) {
      showToast('Vui lòng đăng nhập lại để hủy đơn hàng!');
      setShowAuth(true);
      return;
    }

    try {
      const res = await fetch(
        `/api/bookings/${encodeURIComponent(booking.bookingCode || booking.id)}/cancel`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` }
        }
      );
      const data = await res.json();
      if (!res.ok || !data.success) {
        showToast(data.message || 'Không thể hủy đơn hàng lúc này.');
        return;
      }

      const nextStatus = data.data?.status || (refundPercent > 0 ? 'REFUNDED' : 'CANCELLED');
      const nextRefund = data.data?.refundAmount ?? refundAmount;

      setBookings((prev) =>
        prev.map((b) =>
          b.bookingCode === booking.bookingCode || b.id === booking.id
            ? { ...b, status: nextStatus, refundAmount: nextRefund, qrCodeToken: null }
            : b
        )
      );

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
      showToast('Yêu cầu hủy đơn và hoàn tiền đã được xử lý thành công.');
    } catch {
      showToast('Lỗi kết nối máy chủ khi hủy đơn hàng.');
    }
  };

  // Submit Review (Kèm Bearer JWT)
  const handleSubmitReview = async (reviewData) => {
    const token = localStorage.getItem('twm_token') || '';
    if (!token) {
      throw new Error('Phiên đăng nhập hết hạn, vui lòng đăng nhập lại!');
    }
    try {
      const response = await fetch('/api/reviews', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          bookingId: reviewData.bookingId,
          tourId: reviewData.tourId,
          authorName: reviewData.authorName,
          authorAvatar:
            authUser?.avatar ||
            'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80',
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
      refreshTours().catch(() => {});
      fetch('/api/notifications', { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => r.json())
        .then((d) => {
          if (d.success && Array.isArray(d.data)) setNotifications(d.data);
        })
        .catch(() => {});
    } catch (err) {
      console.error('[Lỗi gửi đánh giá]:', err);
      showToast(err.message || 'Lỗi khi gửi đánh giá');
      throw err;
    }
  };

  // Admin / Staff cập nhật trạng thái đơn đặt
  const handleUpdateBookingStatus = async (bookingId, newStatus) => {
    const token = localStorage.getItem('twm_token') || '';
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
      if (res.ok && result.success) {
        showToast(result.message || `Đã cập nhật trạng thái đơn thành: ${newStatus}`);
        setAdminBookings((prev) =>
          prev.map((b) =>
            b.id === bookingId || b.bookingCode === bookingId
              ? { ...b, status: newStatus, paymentStatus: result.data?.paymentStatus || b.paymentStatus }
              : b
          )
        );
        setBookings((prev) =>
          prev.map((b) =>
            b.id === bookingId || b.bookingCode === bookingId
              ? { ...b, status: newStatus, paymentStatus: result.data?.paymentStatus || b.paymentStatus }
              : b
          )
        );
        if (isAuthenticatedAdmin && token) {
          fetch('/api/admin/dashboard', {
            headers: { Authorization: `Bearer ${token}` }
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
      showToast('Không thể kết nối máy chủ để cập nhật trạng thái đơn');
    }
  };

  const openMyTripsHandler = useCallback(() => {
    if (!authUser) {
      showToast('Vui lòng đăng nhập để xem lịch sử chuyến đi của bạn!');
      setShowAuth(true);
      return;
    }
    setShowMyTrips(true);
  }, [authUser, showToast]);

  const openWishlistHandler = useCallback(() => {
    if (!authUser) {
      showToast('Vui lòng đăng nhập để xem danh sách tour yêu thích!');
      setShowAuth(true);
      return;
    }
    if (wishlist.length === 0) {
      showToast('Danh sách yêu thích đang trống. Hãy nhấn thả tim ở các tour để lưu nhé!');
      return;
    }
    setCurrentView('client');
    setShowOnlyWishlist(true);
    showToast(`Đang hiển thị ${wishlist.length} tour trong danh sách yêu thích của bạn`);
    setTimeout(() => {
      const el = document.getElementById('catalog-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  }, [authUser, wishlist.length, showToast]);

  const openRoleModalHandler = useCallback(() => {
    if (isAuthenticatedAdmin) {
      setShowRoleModal(true);
    } else {
      showToast('Chỉ tài khoản Quản trị viên (Admin) mới có quyền truy cập bảng phân quyền');
    }
  }, [isAuthenticatedAdmin, showToast]);

  const openNotificationsHandler = useCallback(() => {
    if (!authUser) {
      showToast('Vui lòng đăng nhập để xem thông báo chuyến đi của bạn!');
      setShowAuth(true);
      return;
    }
    setShowNotificationHub(true);
  }, [authUser, showToast]);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter(isNotificationUnread).length,
    [notifications]
  );

  const completedBookings = useMemo(
    () => bookings.filter((b) => b.status === 'COMPLETED'),
    [bookings]
  );

  return (
    <div
      className={`travel-app-root ${
        isAuthenticatedAdmin && isSidebarOpen ? 'layout-sidebar-open' : 'layout-sidebar-closed'
      }`}
    >
      {/* Auth Modal */}
      {showAuth && (
        <Suspense fallback={null}>
          <AuthModal
            isOpen={showAuth}
            onClose={() => setShowAuth(false)}
            onLoginSuccess={handleLoginSuccess}
          />
        </Suspense>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="toast-notification-pill animate-fade-in">
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Left Sidebar Menu Navigation (CHỈ hiển thị khi Admin đã đăng nhập) */}
      {isAuthenticatedAdmin && (
        <Sidebar
          isOpen={isSidebarOpen}
          onToggle={toggleSidebar}
          onClose={() => setIsSidebarOpen(false)}
          currentView={effectiveView}
          setCurrentView={setCurrentView}
          wishlistCount={wishlist.length}
          bookingsCount={bookings.length}
          openMyTrips={openMyTripsHandler}
          openWishlist={openWishlistHandler}
          authUser={authUser}
          openRoleModal={openRoleModalHandler}
          onLogout={handleLogout}
          onOpenNotifications={openNotificationsHandler}
          unreadNotificationsCount={unreadNotificationsCount}
        />
      )}

      {/* Main Viewport Container */}
      <div className="app-main-viewport">
        {/* Top Navbar */}
        <Navbar
          currentView={effectiveView}
          setCurrentView={setCurrentView}
          wishlistCount={wishlist.length}
          bookingsCount={bookings.length}
          openMyTrips={openMyTripsHandler}
          openWishlist={openWishlistHandler}
          authUser={authUser}
          openRoleModal={openRoleModalHandler}
          openAuth={() => setShowAuth(true)}
          onLogout={handleLogout}
          showToast={showToast}
          isSidebarOpen={isSidebarOpen}
          onToggleSidebar={toggleSidebar}
          canShowSidebar={isAuthenticatedAdmin}
          onOpenNotifications={openNotificationsHandler}
          unreadNotificationsCount={unreadNotificationsCount}
        />

        {/* MAIN VIEW: CLIENT OR COMMUNITY OR ADMIN */}
        {effectiveView === 'client' ? (
          <main>
            <HeroSection
              filters={filters}
              setFilters={setFilters}
              onSearch={() => {
                setShowOnlyWishlist(false);
                const el = document.getElementById('catalog-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
            />

            <section id="catalog-section" className="container tours-grid-section">
              {showOnlyWishlist && (
                <div
                  style={{
                    background: '#fff1f2',
                    border: '1px solid #fecdd3',
                    borderRadius: '12px',
                    padding: '12px 20px',
                    marginBottom: '18px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <span
                    style={{
                      color: '#e11d48',
                      fontWeight: '600',
                      fontSize: '14px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <span>❤️</span> Đang xem danh sách yêu thích của bạn ({wishlist.length} tour)
                  </span>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline"
                    onClick={() => setShowOnlyWishlist(false)}
                    style={{ fontSize: '13px', padding: '4px 14px', borderRadius: '8px' }}
                  >
                    Xem tất cả tour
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

              {/* Skeleton Loading hoặc Tour Cards Grid */}
              {toursLoading ? (
                <div className="tours-cards-grid" aria-label="Đang tải danh sách tour">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div key={idx} className="tour-card tour-card-skeleton">
                      <div className="skeleton-img skeleton-shimmer" />
                      <div className="skeleton-body">
                        <div className="skeleton-line skeleton-line-sm skeleton-shimmer" />
                        <div className="skeleton-line skeleton-line-lg skeleton-shimmer" />
                        <div className="skeleton-line skeleton-line-md skeleton-shimmer" />
                        <div className="skeleton-footer skeleton-shimmer" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : sortedTours.length > 0 ? (
                <div className="tours-cards-grid">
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
              ) : (
                <div className="no-tours-found glass-panel">
                  <h3>Không tìm thấy tour phù hợp</h3>
                  <p>Quý khách vui lòng thử điều chỉnh lại bộ lọc hoặc tìm kiếm từ khóa khác.</p>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => {
                      setKeyword('');
                      setSelectedCategory('all');
                      setShowOnlyWishlist(false);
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
          </main>
        ) : effectiveView === 'community' ? (
          <main>
            <Suspense
              fallback={
                <div className="container" style={{ padding: '48px 0', textAlign: 'center', color: '#64748b' }}>
                  Đang tải Cộng đồng & Nhật ký hành trình...
                </div>
              }
            >
              <CommunitySection
                authUser={authUser}
                openAuth={() => setShowAuth(true)}
                showToast={showToast}
                completedBookings={completedBookings}
                onSelectTour={(target) => {
                  const targetId = typeof target === 'object' ? (target?.id || target?.tourId) : target;
                  const targetTitle = typeof target === 'object' ? target?.title : '';
                  const matched = tours.find(
                    (t) =>
                      t.id === targetId ||
                      String(t.tour_id) === String(targetId) ||
                      t.id === `dbtour-${targetId}` ||
                      (targetTitle && t.title?.toLowerCase() === targetTitle.toLowerCase())
                  );
                  if (matched) {
                    setCurrentView('client');
                    setActiveTourDetail(matched);
                  } else {
                    showToast('Chuyển hướng đến danh mục khám phá tour...');
                    setCurrentView('client');
                  }
                }}
              />
            </Suspense>
          </main>
        ) : (
          <main>
            <Suspense
              fallback={
                <div className="container" style={{ padding: '48px 0', textAlign: 'center', color: '#64748b' }}>
                  Đang tải Kênh Quản Trị...
                </div>
              }
            >
              <AdminDashboard
                tours={tours}
                managedTours={managedTours}
                bookings={adminBookings}
                coupons={coupons}
                isTourAdmin={isAuthenticatedAdmin}
                onUpdateBookingStatus={handleUpdateBookingStatus}
                onCreateTour={handleCreateTour}
                onUpdateTour={handleUpdateTour}
                onDeleteTour={handleDeleteTour}
                onRefreshTours={refreshTours}
                revenueChart={adminDashboardData?.revenueChart}
                dashboardSummary={adminDashboardData?.summary}
              />
            </Suspense>
          </main>
        )}

        {/* FOOTER */}
        <footer className="footer-wrapper">
          <div className="container footer-container">
            <div className="footer-col">
              <h4 className="footer-title">TRAVEL WITH ME</h4>
              <p className="footer-desc">
                Hệ thống đặt tour du lịch trực tuyến hàng đầu Việt Nam. Khám phá vẻ đẹp kỳ vĩ của dải đất hình chữ S với dịch vụ tận tâm và chuyên nghiệp.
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
        <Suspense fallback={null}>
          <ChatbotWidget
            tours={tours}
            bookings={bookings}
            onSelectTour={(tour) => setActiveTourDetail(tour)}
          />
        </Suspense>

        {/* MODALS */}
        {activeTourDetail && (
          <Suspense fallback={null}>
            <TourDetailModal
              tour={activeTourDetail}
              onClose={() => setActiveTourDetail(null)}
              onStartBooking={handleStartBooking}
            />
          </Suspense>
        )}

        {bookingDraft && (
          <Suspense fallback={null}>
            <BookingModal
              bookingDraft={bookingDraft}
              onClose={() => setBookingDraft(null)}
              onBookingSuccess={handleBookingSuccess}
              authUser={authUser}
            />
          </Suspense>
        )}

        {viewingTicket && (
          <Suspense fallback={null}>
            <TicketModal
              key={viewingTicket.bookingCode || viewingTicket.id}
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
          </Suspense>
        )}

        {showMyTrips && (
          <Suspense fallback={null}>
            <MyTripsModal
              bookings={bookings}
              onClose={() => setShowMyTrips(false)}
              onViewTicket={(b) => setViewingTicket(b)}
              onOpenReview={(b) => setReviewBookingTarget(b)}
              onCancelBooking={handleCancelBooking}
            />
          </Suspense>
        )}

        {reviewBookingTarget && (
          <Suspense fallback={null}>
            <ReviewModal
              booking={reviewBookingTarget}
              onClose={() => setReviewBookingTarget(null)}
              onSubmitReview={handleSubmitReview}
            />
          </Suspense>
        )}

        {showRoleModal && (
          <Suspense fallback={null}>
            <RoleModal
              isOpen={showRoleModal}
              onClose={() => setShowRoleModal(false)}
              currentUser={authUser || currentUser}
              onSelectUser={(user) => {
                setCurrentUser(user);
                if (user.role === 'USER' && currentView === 'admin') {
                  setCurrentView('client');
                }
              }}
              onNotify={showToast}
            />
          </Suspense>
        )}

        {showNotificationHub && (
          <Suspense fallback={null}>
            <NotificationHub
              isOpen={showNotificationHub}
              onClose={() => setShowNotificationHub(false)}
              notifications={notifications}
              onMarkAsRead={handleMarkNotificationAsRead}
              onMarkAllAsRead={handleMarkAllNotificationsAsRead}
              onSimulateReminder={handleSimulateReminder}
              onActionClick={handleNotificationAction}
            />
          </Suspense>
        )}
      </div>
    </div>
  );
}
