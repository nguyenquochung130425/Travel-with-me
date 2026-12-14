import React, { useState, useEffect, useCallback, useMemo, lazy, Suspense } from 'react';
import { Compass, ChevronDown, ChevronUp } from 'lucide-react';
import { useLocale } from './context/LocaleContext';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { HorizonPromoAndFlash } from './components/HorizonPromoAndFlash';
import { FilterBar } from './components/FilterBar';
import { TourCard } from './components/TourCard';
import { HorizonDiscoverySections } from './components/HorizonDiscoverySections';
import {
  CustomTourModal,
  BookingLookupModal,
  QuickSearchModal
} from './components/HorizonModals';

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
  const { tx, formatPrice } = useLocale();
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
      if (!localStorage.getItem('twm_token')) return null;
      return JSON.parse(localStorage.getItem('twm_user'));
    } catch {
      return null;
    }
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

  // Horizon Dual-Menu Modals, Newsletter & Highlight State
  const [showCustomTourModal, setShowCustomTourModal] = useState(false);
  const [customTourPreset, setCustomTourPreset] = useState('');
  const [showBookingLookupModal, setShowBookingLookupModal] = useState(false);
  const [showQuickSearchModal, setShowQuickSearchModal] = useState(false);
  const [highlightZone, setHighlightZone] = useState('');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [showAllCatalogTours, setShowAllCatalogTours] = useState(false);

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

  useEffect(() => {
    let active = true;
    const syncAuthUser = async () => {
      const token = localStorage.getItem('twm_token') || '';
      if (!token) {
        localStorage.removeItem('twm_user');
        if (active) setAuthUser(null);
        return;
      }

      try {
        const response = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` }
        });
        const result = await response.json();
        if (!active) return;

        if (response.ok && result.success && result.data) {
          if (result.data.token) localStorage.setItem('twm_token', result.data.token);
          const user = { ...result.data, id: result.data.userId };
          localStorage.setItem('twm_user', JSON.stringify(user));
          setAuthUser(user);
        } else if ([401, 404].includes(response.status)) {
          localStorage.removeItem('twm_token');
          localStorage.removeItem('twm_user');
          setAuthUser(null);
        } else {
          console.error('Unable to synchronize the signed-in account:', result.message);
        }
      } catch (error) {
        console.error('Unable to synchronize the signed-in account:', error);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') void syncAuthUser();
    };
    void syncAuthUser();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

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
      showToast(tx('Đã đánh dấu tất cả thông báo là đã đọc', 'All notifications marked as read'));
    } catch (e) {
      console.error(e);
    }
  }, [showToast, tx]);

  const handleSimulateReminder = useCallback(async (channel = 'ZALO') => {
    const token = localStorage.getItem('twm_token') || '';
    if (!authUser || !token) {
      showToast(tx('Vui lòng đăng nhập để thử nghiệm thông báo nhắc lịch!', 'Please sign in to test trip reminder notifications!'));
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
        showToast(
          tx(
            `Đã gửi thông báo nhắc lịch 24h trước giờ khởi hành qua kênh [${channel}]!`,
            `Sent 24h departure reminder notification via [${channel}]!`
          )
        );
      } else {
        showToast(data.message || tx('Không thể gửi thông báo nhắc lịch', 'Unable to send reminder notification'));
      }
    } catch {
      showToast(tx('Lỗi khi kích hoạt thông báo nhắc lịch', 'Error triggering reminder notification'));
    }
  }, [authUser, bookings, showToast, tx]);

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
    showToast(
      tx(
        `Chào mừng ${userData.fullName || 'bạn'} trở lại!`,
        `Welcome back, ${userData.fullName === 'Quản Trị Viên Hệ Thống' ? 'System Admin' : (userData.fullName || 'traveler')}!`
      )
    );
  }, [showToast, tx]);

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
    showToast(tx('Đã đăng xuất thành công', 'Logged out successfully'));
  }, [showToast, tx]);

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
    (tour) => sendAdminTourRequest('POST', '/api/admin/tours', tour, tx('Đã thêm tour mới', 'New tour created')),
    [sendAdminTourRequest, tx]
  );
  const handleUpdateTour = useCallback(
    (tour, changes) => sendAdminTourRequest('PUT', `/api/admin/tours/${encodeURIComponent(tour.id)}`, changes, tx('Đã cập nhật tour', 'Tour updated')),
    [sendAdminTourRequest, tx]
  );
  const handleDeleteTour = useCallback(
    (tour) => sendAdminTourRequest('DELETE', `/api/admin/tours/${encodeURIComponent(tour.id)}`, null, tx('Đã ngừng kinh doanh tour', 'Tour deactivated')),
    [sendAdminTourRequest, tx]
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
    const getTotalBooked = (t) =>
      (t.schedules || []).reduce((sum, s) => sum + (Number(s.bookedSlots) || 0), 0);

    return [...filteredTours].sort((a, b) => {
      const pricesA = (a.schedules || []).map((s) => Number(s.adultPrice)).filter((p) => p > 0);
      const pricesB = (b.schedules || []).map((s) => Number(s.adultPrice)).filter((p) => p > 0);
      const minA = pricesA.length > 0 ? Math.min(...pricesA) : 0;
      const minB = pricesB.length > 0 ? Math.min(...pricesB) : 0;

      if (sortBy === 'price_asc') return minA - minB;
      if (sortBy === 'price_desc') return minB - minA;

      const revA = Number(a.reviewCount) || 0;
      const revB = Number(b.reviewCount) || 0;
      const bookA = getTotalBooked(a);
      const bookB = getTotalBooked(b);
      const ratA = Number(a.ratingAverage) || 0;
      const ratB = Number(b.ratingAverage) || 0;

      if (sortBy === 'rating') {
        if (ratB !== ratA) return ratB - ratA;
        return revB + bookB - (revA + bookA);
      }

      // Default 'popular': Ưu tiên các tour đã có lượt đi & đánh giá nhiều nhất
      const hasActivityA = revA > 0 || bookA > 0 ? 1 : 0;
      const hasActivityB = revB > 0 || bookB > 0 ? 1 : 0;
      if (hasActivityB !== hasActivityA) return hasActivityB - hasActivityA;

      const scoreA = revA + bookA;
      const scoreB = revB + bookB;
      if (scoreB !== scoreA) return scoreB - scoreA;
      return ratB - ratA;
    });
  }, [filteredTours, sortBy]);

  const visibleCatalogTours = useMemo(() => {
    if (showAllCatalogTours || showOnlyWishlist) {
      return sortedTours;
    }
    return sortedTours.slice(0, 8);
  }, [sortedTours, showAllCatalogTours, showOnlyWishlist]);

  // Wishlist toggle
  const handleToggleWishlist = (tourId) => {
    if (!authUser) {
      showToast(tx('Vui lòng đăng nhập để lưu tour vào danh sách yêu thích!', 'Please sign in to save tours to your wishlist!'));
      setShowAuth(true);
      return;
    }
    const uid = authUser.userId || authUser.id;
    setWishlist((prev) => {
      const exists = prev.includes(tourId);
      let updated;
      if (exists) {
        showToast(tx('Đã xóa tour khỏi danh sách yêu thích', 'Removed tour from wishlist'));
        updated = prev.filter((id) => id !== tourId);
      } else {
        showToast(tx('Đã lưu tour vào danh sách yêu thích!', 'Saved tour to your wishlist!'));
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
      showToast(tx('Vui lòng đăng nhập để tiến hành đặt tour!', 'Please sign in to book a tour!'));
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
    showToast(
      tx(
        `Chúc mừng! Đặt tour thành công - Mã vé: ${newBooking.bookingCode}`,
        `Booking created successfully! Ticket code: ${newBooking.bookingCode}`
      )
    );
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
      tx(
        `Chính sách hoàn hủy cho chuyến đi (Còn ${diffDays} ngày trước khởi hành):\n` +
        `• Tỷ lệ hoàn tiền: ${refundPercent}%\n` +
        `• Số tiền hoàn lại: ${refundAmount.toLocaleString('vi-VN')} đ\n\n` +
        `Bạn có chắc chắn muốn hủy đơn hàng này không?`,
        `Cancellation & refund policy (${diffDays} days before departure):\n` +
        `• Refund rate: ${refundPercent}%\n` +
        `• Estimated refund: ${formatPrice(refundAmount)}\n\n` +
        `Are you sure you want to cancel this booking?`
      );

    if (!window.confirm(confirmMsg)) return;

    const token = localStorage.getItem('twm_token') || '';
    if (!token) {
      showToast(tx('Vui lòng đăng nhập lại để hủy đơn hàng!', 'Please sign in again to cancel this booking!'));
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
        showToast(data.message || tx('Không thể hủy đơn hàng lúc này.', 'Unable to cancel this booking right now.'));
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
      showToast(tx('Yêu cầu hủy đơn và hoàn tiền đã được xử lý thành công.', 'Cancellation & refund processed successfully.'));
    } catch {
      showToast(tx('Lỗi kết nối máy chủ khi hủy đơn hàng.', 'Server connection error while cancelling booking.'));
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

      showToast(tx('Đánh giá xác thực của bạn đã được gửi thành công!', 'Your verified review has been submitted successfully!'));
      refreshTours().catch(() => {});
      fetch('/api/notifications', { headers: { Authorization: `Bearer ${token}` } })
        .then((r) => r.json())
        .then((d) => {
          if (d.success && Array.isArray(d.data)) setNotifications(d.data);
        })
        .catch(() => {});
    } catch (err) {
      console.error('[Lỗi gửi đánh giá]:', err);
      showToast(err.message || tx('Lỗi khi gửi đánh giá', 'Error submitting review'));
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
        showToast(result.message || tx(`Đã cập nhật trạng thái đơn thành: ${newStatus}`, `Updated booking status to: ${newStatus}`));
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
        showToast(result.message || tx('Lỗi cập nhật trạng thái đơn', 'Error updating booking status'));
      }
    } catch (err) {
      console.error('[handleUpdateBookingStatus] Lỗi kết nối:', err);
      showToast(tx('Không thể kết nối máy chủ để cập nhật trạng thái đơn', 'Unable to reach server to update booking status'));
    }
  };

  const openMyTripsHandler = useCallback(() => {
    if (!authUser) {
      showToast(tx('Vui lòng đăng nhập để xem lịch sử chuyến đi của bạn!', 'Please sign in to view your trip history!'));
      setShowAuth(true);
      return;
    }
    setShowMyTrips(true);
  }, [authUser, showToast, tx]);

  const openWishlistHandler = useCallback(() => {
    if (!authUser) {
      showToast(tx('Vui lòng đăng nhập để xem danh sách tour yêu thích!', 'Please sign in to view your wishlist!'));
      setShowAuth(true);
      return;
    }
    if (wishlist.length === 0) {
      showToast(tx('Danh sách yêu thích đang trống. Hãy nhấn thả tim ở các tour để lưu nhé!', 'Your wishlist is empty. Tap the heart icon on any tour to save it!'));
      return;
    }
    setCurrentView('client');
    setShowOnlyWishlist(true);
    showToast(tx(`Đang hiển thị ${wishlist.length} tour trong danh sách yêu thích của bạn`, `Showing ${wishlist.length} saved tour(s) in your wishlist`));
    setTimeout(() => {
      const el = document.getElementById('catalog-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  }, [authUser, wishlist.length, showToast, tx]);

  const openRoleModalHandler = useCallback(() => {
    if (isAuthenticatedAdmin) {
      setShowRoleModal(true);
    } else {
      showToast(tx('Chỉ tài khoản Quản trị viên (Admin) mới có quyền truy cập bảng phân quyền', 'Only Admin accounts can access Role Assignment'));
    }
  }, [isAuthenticatedAdmin, showToast, tx]);

  const openNotificationsHandler = useCallback(() => {
    if (!authUser) {
      showToast(tx('Vui lòng đăng nhập để xem thông báo chuyến đi của bạn!', 'Please sign in to view your trip notifications!'));
      setShowAuth(true);
      return;
    }
    setShowNotificationHub(true);
  }, [authUser, showToast, tx]);

  const unreadNotificationsCount = useMemo(
    () => notifications.filter(isNotificationUnread).length,
    [notifications]
  );

  const completedBookings = useMemo(
    () => bookings.filter((b) => b.status === 'COMPLETED'),
    [bookings]
  );

  const scrollToCatalog = useCallback(() => {
    setCurrentView('client');
    setShowOnlyWishlist(false);
    setTimeout(() => {
      const el = document.getElementById('catalog-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  }, []);

  const scrollToFlashSale = useCallback(() => {
    setCurrentView('client');
    setTimeout(() => {
      const el = document.getElementById('flash-sale-section');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }, 80);
  }, []);

  const handleResetAllFilters = useCallback(() => {
    setKeyword('');
    setSelectedCategory('all');
    setShowOnlyWishlist(false);
    setShowAllCatalogTours(false);
    setSortBy('popular');
    setFilters({
      departureCity: 'all',
      destinationCity: 'all',
      departureDate: '',
      priceRange: 'all'
    });
    showToast(tx('Đã đặt lại toàn bộ bộ lọc tour', 'Cleared all tour filters'));
  }, [showToast, tx]);

  const handleSelectDepartureHub = useCallback(
    (hub) => {
      setCurrentView('client');
      setShowOnlyWishlist(false);
      setFilters((prev) => ({ ...prev, departureCity: hub }));
      showToast(
        hub === 'all'
          ? tx('Đang hiển thị tour từ tất cả điểm khởi hành', 'Showing tours from all departure hubs')
          : tx(`Đã lọc điểm khởi hành từ ${hub}`, `Filtered departures from ${hub}`)
      );
      setTimeout(() => {
        const el = document.getElementById('catalog-section');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    },
    [showToast, tx]
  );

  const handleFilterDestination = useCallback(
    (term) => {
      setCurrentView('client');
      setShowOnlyWishlist(false);
      setSelectedCategory('all');
      setKeyword(term || '');
      if (term) {
        showToast(tx(`Đang lọc các hành trình đến "${term}"`, `Filtering journeys to "${term}"`));
      }
      setTimeout(() => {
        const el = document.getElementById('catalog-section');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    },
    [showToast, tx]
  );

  const handleFilterCategoryName = useCallback(
    (nameOrAll) => {
      setCurrentView('client');
      setShowOnlyWishlist(false);
      setKeyword('');
      if (!nameOrAll || nameOrAll === 'all') {
        setSelectedCategory('all');
      } else {
        const lower = nameOrAll.toLowerCase();
        const matched = categories.find(
          (c) => String(c.name || '').toLowerCase() === lower || String(c.name || '').toLowerCase().includes(lower)
        );
        if (matched) {
          setSelectedCategory(matched.id);
        } else {
          setKeyword(nameOrAll);
        }
      }
      setTimeout(() => {
        const el = document.getElementById('catalog-section');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    },
    [categories]
  );

  const handleQuickFilterTag = useCallback(
    (tagKey) => {
      setCurrentView('client');
      setShowOnlyWishlist(false);
      setKeyword('');
      if (tagKey === 'promo') {
        setSelectedCategory('all');
        setSortBy('price_asc');
        showToast(tx('Đang hiển thị các tour có mức giá ưu đãi tốt nhất', 'Showing best-value promotional tours'));
      } else if (tagKey === 'featured') {
        setSelectedCategory('all');
        setSortBy('rating');
        showToast(tx('Đang hiển thị các hành trình được đánh giá cao nhất', 'Showing top-rated signature journeys'));
      } else if (tagKey === 'island') {
        const islandCat = categories.find((c) => String(c.name || '').toLowerCase().includes('biển'));
        setSelectedCategory(islandCat ? islandCat.id : 'all');
        setSortBy('popular');
        showToast(tx('Đã lọc nhóm Tour Thiên Đường Biển Đảo', 'Filtered Beach & Island Paradise tours'));
      } else if (tagKey === 'luxury') {
        const luxCat = categories.find((c) => String(c.name || '').toLowerCase().includes('nghỉ dưỡng'));
        setSelectedCategory(luxCat ? luxCat.id : 'all');
        setSortBy('rating');
        showToast(tx('Đã lọc nhóm Tour Nghỉ Dưỡng 5 Sao', 'Filtered 5-Star Resort Getaways'));
      }
      setTimeout(() => {
        const el = document.getElementById('catalog-section');
        if (el) el.scrollIntoView({ behavior: 'smooth' });
      }, 80);
    },
    [categories, showToast, tx]
  );

  const handleHighlightMenu = useCallback(
    (zoneId) => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setHighlightZone(zoneId);
      showToast(
        zoneId === 'top-utility-bar'
          ? tx('Đang nhấn mạnh Menu Dịch Vụ & Tiện Ích Lữ Hành (Trên)', 'Highlighting Top Functional Travel Services Bar')
          : tx('Đang nhấn mạnh Menu Điểm Đến & Trải Nghiệm (Chính)', 'Highlighting Main Destinations & Experiences Navigation')
      );
      setTimeout(() => {
        setHighlightZone((prev) => (prev === zoneId ? '' : prev));
      }, 3100);
    },
    [showToast, tx]
  );

  const handleOpenCustomTour = useCallback((preset = '') => {
    setCustomTourPreset(typeof preset === 'string' ? preset : '');
    setShowCustomTourModal(true);
  }, []);

  const handleNewsletterSubmit = useCallback(
    (e) => {
      e.preventDefault();
      if (!newsletterEmail.trim()) return;
      showToast(
        tx(
          `Cảm ơn! Chúng tôi đã gửi voucher ưu đãi tới ${newsletterEmail.trim()}`,
          `Thank you! Your exclusive travel voucher was sent to ${newsletterEmail.trim()}`
        )
      );
      setNewsletterEmail('');
    },
    [newsletterEmail, showToast, tx]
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
        {/* Top Dual-Menu Navbar */}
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
          tours={tours}
          selectedDeparture={filters.departureCity}
          onSelectDepartureHub={handleSelectDepartureHub}
          onFilterDestination={handleFilterDestination}
          onFilterCategoryName={handleFilterCategoryName}
          onScrollToFlashSale={scrollToFlashSale}
          onOpenCustomTour={handleOpenCustomTour}
          onOpenBookingLookup={() => setShowBookingLookupModal(true)}
          onOpenSearchModal={() => setShowQuickSearchModal(true)}
          highlightZone={highlightZone}
        />

        {/* MAIN VIEW: CLIENT OR COMMUNITY OR ADMIN */}
        {effectiveView === 'client' ? (
          <main style={{ backgroundColor: 'var(--horizon-sand)' }}>
            <HeroSection
              filters={filters}
              setFilters={setFilters}
              keyword={keyword}
              setKeyword={(kw) => {
                setShowOnlyWishlist(false);
                setKeyword(kw);
              }}
              onSelectCategoryName={handleFilterCategoryName}
              onOpenCustomTour={() => handleOpenCustomTour()}
              onSearch={scrollToCatalog}
            />

            <HorizonPromoAndFlash
              tours={tours}
              onSelectTour={(t) => setActiveTourDetail(t)}
              onQuickFilterTag={handleQuickFilterTag}
              onScrollToFlashSale={scrollToFlashSale}
              onHighlightMenu={handleHighlightMenu}
              showToast={showToast}
            />

            <section id="catalog-section" className="horizon-container" style={{ paddingTop: '24px', paddingBottom: '28px' }}>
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
                    <span>❤️</span> {tx(`Đang xem danh sách yêu thích của bạn (${wishlist.length} tour)`, `Viewing your wishlist (${wishlist.length} tours)`)}
                  </span>
                  <button
                    type="button"
                    className="btn btn-sm btn-outline"
                    onClick={() => setShowOnlyWishlist(false)}
                    style={{ fontSize: '13px', padding: '4px 14px', borderRadius: '8px' }}
                  >
                    {tx('Xem tất cả tour', 'View All Tours')}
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
                priceRange={filters.priceRange}
                setPriceRange={(pr) => setFilters((prev) => ({ ...prev, priceRange: pr }))}
                keyword={keyword}
                setKeyword={(kw) => {
                  setShowOnlyWishlist(false);
                  setKeyword(kw);
                }}
                sortBy={sortBy}
                setSortBy={setSortBy}
                totalResults={sortedTours.length}
                displayedCount={visibleCatalogTours.length}
                onResetAll={handleResetAllFilters}
              />

              {/* Skeleton Loading hoặc Tour Cards Grid */}
              {toursLoading ? (
                <div className="tours-cards-grid" aria-label={tx('Đang tải danh sách tour', 'Loading tours')}>
                  {Array.from({ length: 8 }).map((_, idx) => (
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
                <>
                  <div className="tours-cards-grid">
                    {visibleCatalogTours.map((tour) => (
                      <TourCard
                        key={tour.id}
                        tour={tour}
                        onSelectTour={(t) => setActiveTourDetail(t)}
                        onToggleWishlist={handleToggleWishlist}
                        isWishlisted={wishlist.includes(tour.id)}
                      />
                    ))}
                  </div>

                  {sortedTours.length > 8 && !showOnlyWishlist && (
                    <div className="catalog-expand-bar">
                      {!showAllCatalogTours ? (
                        <button
                          type="button"
                          className="catalog-view-all-btn"
                          onClick={() => setShowAllCatalogTours(true)}
                        >
                          <span>
                            {tx(
                              `Xem tất cả tour (${sortedTours.length} hành trình)`,
                              `View all tours (${sortedTours.length} journeys)`
                            )}
                          </span>
                          <ChevronDown size={18} />
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="catalog-view-all-btn is-collapse"
                          onClick={() => {
                            setShowAllCatalogTours(false);
                            const el = document.getElementById('catalog-section');
                            if (el) el.scrollIntoView({ behavior: 'smooth' });
                          }}
                        >
                          <span>
                            {tx(
                              'Thu gọn (Chỉ hiện 8 tour được đi & đánh giá cao)',
                              'Show less (Top 8 booked & reviewed tours)'
                            )}
                          </span>
                          <ChevronUp size={18} />
                        </button>
                      )}
                    </div>
                  )}
                </>
              ) : (
                <div className="no-tours-found glass-panel">
                  <h3>{tx('Không tìm thấy tour phù hợp', 'No matching tours found')}</h3>
                  <p>{tx('Quý khách vui lòng thử điều chỉnh lại bộ lọc hoặc tìm kiếm từ khóa khác.', 'Please try adjusting your filters or searching with different keywords.')}</p>
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={handleResetAllFilters}
                  >
                    {tx('Xóa toàn bộ bộ lọc', 'Clear All Filters')}
                  </button>
                </div>
              )}
            </section>

            <HorizonDiscoverySections
              tours={tours}
              onFilterDestination={handleFilterDestination}
              onResetAll={handleResetAllFilters}
            />
          </main>
        ) : effectiveView === 'community' ? (
          <main>
            <Suspense
              fallback={
                <div className="container" style={{ padding: '48px 0', textAlign: 'center', color: '#64748b' }}>
                  {tx('Đang tải Cộng đồng & Nhật ký hành trình...', 'Loading Travel Community & Stories...')}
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
                    showToast(tx('Chuyển hướng đến danh mục khám phá tour...', 'Redirecting to tour catalog...'));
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
                  {tx('Đang tải Kênh Quản Trị...', 'Loading Admin Portal...')}
                </div>
              }
            >
              <AdminDashboard
                tours={tours}
                managedTours={managedTours}
                bookings={adminBookings}
                coupons={coupons}
                isTourAdmin={isAuthenticatedAdmin}
                currentAdminId={authUser?.userId}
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
        <footer className="horizon-footer">
          <div className="horizon-footer-grid">
            <div className="f-col-4" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#0d9488', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Compass size={20} />
                </div>
                <span style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 800, color: '#ffffff' }}>
                  TRAVEL WITH ME
                </span>
              </div>
              <p style={{ fontSize: '0.78rem', lineHeight: 1.6, margin: 0, color: 'rgba(255,255,255,0.75)' }}>
                {tx(
                  'Thương hiệu Lữ hành & Trải nghiệm Cao cấp chuẩn quốc tế. Hơn 40+ hành trình chọn lọc tại Việt Nam, tích hợp thanh toán VietQR realtime & vé điện tử mã hóa.',
                  'Vietnam’s premier online travel & experience platform. 40+ curated routes with real-time VietQR payments & encrypted QR boarding passes.'
                )}
              </p>
              <div style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.88)', paddingTop: '4px' }}>
                <span>{tx('Hotline hỗ trợ 24/7:', '24/7 Support Hotline:')} </span>
                <strong style={{ color: '#f59e0b' }}>1900 6868 - 0912 345 678</strong>
              </div>
              <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.58)' }}>
                {tx(
                  'Giấy phép kinh doanh lữ hành Quốc tế số: 01-1234/2026/TCDL-GP LHQT.',
                  'International Tour Operator License No.: 01-1234/2026/TCDL-GP LHQT.'
                )}
              </div>
            </div>

            <div className="f-col-2">
              <div className="horizon-footer-heading">{tx('Điểm Đến Nổi Bật', 'Top Destinations')}</div>
              <ul className="horizon-footer-links">
                <li>
                  <button type="button" className="horizon-footer-link-btn" onClick={() => handleFilterDestination('Phú Quốc')}>
                    {tx('Tour Phú Quốc', 'Phu Quoc Island')}
                  </button>
                </li>
                <li>
                  <button type="button" className="horizon-footer-link-btn" onClick={() => handleFilterDestination('Hạ Long')}>
                    {tx('Du Thuyền Vịnh Hạ Long', 'Ha Long Bay Cruises')}
                  </button>
                </li>
                <li>
                  <button type="button" className="horizon-footer-link-btn" onClick={() => handleFilterDestination('Đà Nẵng')}>
                    {tx('Đà Nẵng - Hội An - Huế', 'Da Nang - Hoi An')}
                  </button>
                </li>
                <li>
                  <button type="button" className="horizon-footer-link-btn" onClick={() => handleFilterDestination('Sa Pa')}>
                    {tx('Chinh Phục Sa Pa', 'Sapa Highlands')}
                  </button>
                </li>
                <li>
                  <button type="button" className="horizon-footer-link-btn" onClick={() => handleFilterDestination('Hà Giang')}>
                    {tx('Cao Nguyên Đá Hà Giang', 'Ha Giang Loop')}
                  </button>
                </li>
              </ul>
            </div>

            <div className="f-col-3">
              <div className="horizon-footer-heading">{tx('Dịch Vụ & Tiện Ích', 'Travel Services')}</div>
              <ul className="horizon-footer-links">
                <li>
                  <button type="button" className="horizon-footer-link-btn" onClick={() => handleOpenCustomTour('Combo Vé máy bay & Resort 5 sao')}>
                    {tx('Đặt Combo Vé + Khách sạn', 'Flight & Resort Combo')}
                  </button>
                </li>
                <li>
                  <button type="button" className="horizon-footer-link-btn" onClick={() => handleOpenCustomTour('Thiết kế Tour đoàn & Teambuilding Doanh nghiệp')}>
                    {tx('Thiết kế Tour Đoàn (MICE)', 'Custom Corporate MICE')}
                  </button>
                </li>
                <li>
                  <button type="button" className="horizon-footer-link-btn" onClick={() => setShowBookingLookupModal(true)}>
                    {tx('Tra cứu Mã Booking & Vé QR', 'Lookup Booking & QR Ticket')}
                  </button>
                </li>
                <li>
                  <button type="button" className="horizon-footer-link-btn" onClick={() => setCurrentView('community')}>
                    {tx('Cộng đồng & Nhật ký hành trình', 'Community & Travel Journal')}
                  </button>
                </li>
              </ul>
            </div>

            <div className="f-col-3">
              <div className="horizon-footer-heading">{tx('Nhận Săn Deal Giờ Chót', 'Last-Minute Deals')}</div>
              <p style={{ fontSize: '0.76rem', color: 'rgba(255,255,255,0.68)', margin: '0 0 10px' }}>
                {tx(
                  'Đăng ký nhận mã giảm giá sớm và suất đặt Flash Sale giảm tới 25%.',
                  'Subscribe for early-bird vouchers and Flash Sale drops up to 25% off.'
                )}
              </p>
              <form onSubmit={handleNewsletterSubmit} style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Email..."
                  style={{
                    flex: 1,
                    padding: '9px 12px',
                    borderRadius: '9px',
                    background: 'rgba(255,255,255,0.1)',
                    border: '1px solid rgba(255,255,255,0.22)',
                    color: '#ffffff',
                    fontSize: '0.78rem',
                    outline: 'none'
                  }}
                />
                <button
                  type="submit"
                  style={{
                    padding: '9px 14px',
                    borderRadius: '9px',
                    background: '#0d9488',
                    border: 'none',
                    color: '#ffffff',
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    cursor: 'pointer'
                  }}
                >
                  {tx('Gửi', 'Join')}
                </button>
              </form>
              <div className="payment-badges-row" style={{ marginTop: '14px' }}>
                <span className="pay-badge">VietQR</span>
                <span className="pay-badge">VNPay</span>
                <span className="pay-badge">MoMo</span>
                <span className="pay-badge">Visa</span>
              </div>
            </div>
          </div>

          <div className="horizon-footer-bottom">
            {tx(
              '© 2026 Travel With Me — Kiến trúc Menu Kép Lĩnh Vực & Công Năng (Horizon UI). Tất cả quyền được bảo lưu.',
              '© 2026 Travel With Me — Dual-Menu Architecture (Domain & Utility). All rights reserved.'
            )}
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
              currentUser={authUser}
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

        {showCustomTourModal && (
          <CustomTourModal
            key={customTourPreset || 'default'}
            isOpen={showCustomTourModal}
            presetNote={customTourPreset}
            authUser={authUser}
            onClose={() => setShowCustomTourModal(false)}
            showToast={showToast}
          />
        )}

        {showBookingLookupModal && (
          <BookingLookupModal
            isOpen={showBookingLookupModal}
            onClose={() => setShowBookingLookupModal(false)}
            authUser={authUser}
            onOpenAuth={() => setShowAuth(true)}
            onOpenMyTrips={() => setShowMyTrips(true)}
            onOpenTicket={(b) => setViewingTicket(b)}
          />
        )}

        {showQuickSearchModal && (
          <QuickSearchModal
            isOpen={showQuickSearchModal}
            onClose={() => setShowQuickSearchModal(false)}
            keyword={keyword}
            setKeyword={(kw) => {
              setShowOnlyWishlist(false);
              setKeyword(kw);
            }}
            onSearch={scrollToCatalog}
          />
        )}
      </div>
    </div>
  );
}
