import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  Image,
  TextInput,
  TouchableOpacity,
  Modal,
  RefreshControl,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMobileLocale } from '../context/MobileLocaleContext';
import { apiRequest } from '../config/api';
import { HORIZON } from '../theme/horizonTheme';

const CATEGORIES = [
  { id: 'all', vi: 'Tất cả', en: 'All Tours' },
  { id: 'cat-beach', vi: 'Biển Đảo', en: 'Islands & Beaches' },
  { id: 'cat-luxury', vi: 'Nghỉ Dưỡng 5★', en: '5-Star Resorts' },
  { id: 'cat-mountain', vi: 'Khám Phá & Trekking', en: 'Adventure & Trek' },
  { id: 'cat-heritage', vi: 'Văn Hóa & Di Sản', en: 'Culture & Heritage' }
];

const MOBILE_PROMO_SLIDES = [
  {
    bg: '#0A1F5C',
    code: 'WELCOME2026',
    badgeVi: 'MÃ GIẢM GIÁ DÀNH CHO BẠN',
    badgeEn: 'EXCLUSIVE VOUCHER',
    titleVi: 'WELCOME2026 — giảm 10% cho đơn đặt tour & tặng bảo hiểm du lịch trọn gói',
    titleEn: 'WELCOME2026 — 10% off online tour bookings + complimentary travel insurance'
  },
  {
    bg: '#063733',
    code: 'TRAVEL2026',
    badgeVi: 'ƯU ĐÃI BIỂN ĐẢO 5 SAO',
    badgeEn: 'ISLAND LUXURY DEAL',
    titleVi: 'TRAVEL2026 — ưu đãi kỳ nghỉ Phú Quốc & Côn Đảo kèm đưa đón sân bay khứ hồi',
    titleEn: 'TRAVEL2026 — Phu Quoc & Con Dao island escapes with airport transfers'
  },
  {
    bg: '#58290F',
    code: 'SUMMER500K',
    badgeVi: 'ƯU ĐÃI NHÓM MIỀN TRUNG',
    badgeEn: 'GROUP TRAVEL OFFER',
    titleVi: 'SUMMER500K — giảm trực tiếp 500.000đ cho nhóm 3+ khách đi Đà Nẵng & Hội An',
    titleEn: 'SUMMER500K — instant 500,000 VND off groups to Da Nang & Hoi An'
  },
  {
    bg: '#0F172A',
    code: 'WELCOME2026',
    badgeVi: 'SĂN MÂY TÂY BẮC',
    badgeEn: 'NORTHERN HIGHLANDS',
    titleVi: 'WELCOME2026 — Sa Pa – Hà Giang giữ chỗ miễn phí 15p & mở vé QR tức thì',
    titleEn: 'WELCOME2026 — Sapa & Ha Giang with 15-min slot hold & instant QR pass'
  }
];

const BENTO_DESTINATIONS = [
  {
    key: 'Phú Quốc',
    vi: 'Đảo Ngọc Phú Quốc',
    en: 'Phu Quoc Island',
    tagVi: 'Thiên đường Biển Đảo',
    tagEn: 'Island Paradise',
    image: 'https://images.unsplash.com/photo-1589394815804-964ed0be2eb5?auto=format&fit=crop&w=900&q=80'
  },
  {
    key: 'Đà Nẵng',
    vi: 'Đà Nẵng — Hội An',
    en: 'Da Nang — Hoi An',
    tagVi: 'Di sản Miền Trung',
    tagEn: 'Central Heritage',
    image: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=900&q=80'
  },
  {
    key: 'Hạ Long',
    vi: 'Vịnh Hạ Long 5★',
    en: 'Ha Long Cruises',
    tagVi: 'Du thuyền Di sản',
    tagEn: 'Luxury Cruise',
    image: 'https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?auto=format&fit=crop&w=700&q=80'
  },
  {
    key: 'Sa Pa',
    vi: 'Sa Pa — Fansipan',
    en: 'Sapa Highlands',
    tagVi: 'Săn mây Tây Bắc',
    tagEn: 'Cloud Hunting',
    image: 'https://images.unsplash.com/photo-1570366583862-f91883984fde?auto=format&fit=crop&w=700&q=80'
  }
];

export function ExploreScreen({
  tours,
  reviews,
  wishlist,
  onToggleWishlist,
  refreshing,
  onRefresh,
  currentUser,
  onBookingCreated,
  onRequireLogin,
  isServerOnline,
  externalTourTargetId = null,
  onClearExternalTourTarget,
  departureHub = 'all',
  onChangeDepartureHub,
  onOpenCustomTour
}) {
  const { formatPrice, t, tx } = useMobileLocale();
  const listRef = useRef(null);

  const [keyword, setKeyword] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');
  const [priceRange, setPriceRange] = useState('all'); // 'all' | 'under_4m' | '4m_6m' | 'above_6m'
  const [sortBy, setSortBy] = useState('popular'); // 'popular' | 'rating' | 'price_asc' | 'price_desc'
  const [searchTab, setSearchTab] = useState('all');
  const [onlyWishlist, setOnlyWishlist] = useState(false);
  const [showAllTours, setShowAllTours] = useState(false);
  const [activeQuickPill, setActiveQuickPill] = useState('');
  const [promoSlideIndex, setPromoSlideIndex] = useState(0);
  const [countdownSec, setCountdownSec] = useState(4 * 3600 + 38 * 60 + 52);

  // Modals
  const [selectedTour, setSelectedTour] = useState(null);
  const [bookingTour, setBookingTour] = useState(null);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdownSec((prev) => (prev > 1 ? prev - 1 : 5 * 3600));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const promoTimer = setInterval(() => {
      setPromoSlideIndex((prev) => (prev + 1) % MOBILE_PROMO_SLIDES.length);
    }, 4500);
    return () => clearInterval(promoTimer);
  }, []);

  const currentPromoSlide = MOBILE_PROMO_SLIDES[promoSlideIndex] || MOBILE_PROMO_SLIDES[0];

  useEffect(() => {
    if (!externalTourTargetId || !Array.isArray(tours) || tours.length === 0) return;
    const rawId = String(externalTourTargetId).replace(/^(dbtour-|tour-)/, '');
    const matched = tours.find(
      (item) =>
        String(item.id) === String(externalTourTargetId) ||
        String(item.id) === `dbtour-${rawId}` ||
        String(item.tour_id) === rawId
    );
    if (matched) {
      setSelectedTour(matched);
    }
    onClearExternalTourTarget?.();
  }, [externalTourTargetId, tours, onClearExternalTourTarget]);

  // Booking Form State
  const [adults, setAdults] = useState(2);
  const [childrenCount, setChildrenCount] = useState(0);
  const [selectedScheduleId, setSelectedScheduleId] = useState(null);
  const [customerName, setCustomerName] = useState(currentUser?.fullName || '');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(currentUser?.email || '');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [submittingBooking, setSubmittingBooking] = useState(false);

  const cdHours = String(Math.floor(countdownSec / 3600)).padStart(2, '0');
  const cdMins = String(Math.floor((countdownSec % 3600) / 60)).padStart(2, '0');
  const cdSecs = String(countdownSec % 60).padStart(2, '0');

  const flashDeals = useMemo(() => {
    return [...(tours || [])]
      .sort((a, b) => (Number(b.rating) || 4.8) - (Number(a.rating) || 4.8))
      .slice(0, 3);
  }, [tours]);

  const filteredTours = useMemo(() => {
    return (tours || []).filter((tour) => {
      if (onlyWishlist && !wishlist.includes(tour.id)) return false;

      if (departureHub && departureHub !== 'all') {
        if (!String(tour.departureCity || '').toLowerCase().includes(departureHub.toLowerCase())) {
          return false;
        }
      }

      if (selectedCat !== 'all') {
        const catName = (tour.categoryName || '').toLowerCase();
        if (selectedCat === 'cat-beach' && !catName.includes('biển') && !catName.includes('đảo')) return false;
        if (selectedCat === 'cat-luxury' && !catName.includes('nghỉ dưỡng') && !catName.includes('resort')) return false;
        if (selectedCat === 'cat-mountain' && !catName.includes('khám phá') && !catName.includes('trek') && !catName.includes('núi') && !catName.includes('tây bắc')) return false;
        if (selectedCat === 'cat-heritage' && !catName.includes('văn hóa') && !catName.includes('di sản') && !catName.includes('miền trung')) return false;
      }

      const tourPrice = Number(tour.price) || 0;
      if (priceRange === 'under_4m' && tourPrice >= 4000000) return false;
      if (priceRange === '4m_6m' && (tourPrice < 4000000 || tourPrice > 6000000)) return false;
      if (priceRange === 'above_6m' && tourPrice <= 6000000) return false;

      if (keyword.trim()) {
        const kw = keyword.toLowerCase();
        const matchTitle = (tour.title || '').toLowerCase().includes(kw);
        const matchDest = (tour.destinationCity || '').toLowerCase().includes(kw);
        const matchDep = (tour.departureCity || '').toLowerCase().includes(kw);
        if (!matchTitle && !matchDest && !matchDep) return false;
      }
      return true;
    });
  }, [tours, onlyWishlist, wishlist, departureHub, selectedCat, priceRange, keyword]);

  const sortedTours = useMemo(() => {
    const getBookedTotal = (t) =>
      (t.schedules || []).reduce((sum, s) => sum + (Number(s.bookedSlots) || 0), 0);

    return [...filteredTours].sort((a, b) => {
      const pA = Number(a.price) || 0;
      const pB = Number(b.price) || 0;

      if (sortBy === 'price_asc') return pA - pB;
      if (sortBy === 'price_desc') return pB - pA;

      const revA = Number(a.reviewsCount || a.reviewCount) || 0;
      const revB = Number(b.reviewsCount || b.reviewCount) || 0;
      const bookA = getBookedTotal(a);
      const bookB = getBookedTotal(b);
      const ratA = Number(a.ratingAverage || a.rating) || 0;
      const ratB = Number(b.ratingAverage || b.rating) || 0;

      if (sortBy === 'rating') {
        if (ratB !== ratA) return ratB - ratA;
        return revB + bookB - (revA + bookA);
      }

      const hasActA = revA > 0 || bookA > 0 ? 1 : 0;
      const hasActB = revB > 0 || bookB > 0 ? 1 : 0;
      if (hasActB !== hasActA) return hasActB - hasActA;

      const scoreA = revA + bookA;
      const scoreB = revB + bookB;
      if (scoreB !== scoreA) return scoreB - scoreA;
      return ratB - ratA;
    });
  }, [filteredTours, sortBy]);

  const visibleTours = useMemo(() => {
    if (showAllTours || onlyWishlist) return sortedTours;
    return sortedTours.slice(0, 8);
  }, [sortedTours, showAllTours, onlyWishlist]);

  const tourReviews = useMemo(() => {
    if (!selectedTour) return [];
    return (reviews || []).filter(
      (r) =>
        r.isVisible !== false &&
        (r.tourId === selectedTour.id ||
          (r.tourTitle && selectedTour.title && r.tourTitle.includes(selectedTour.title.slice(0, 14))))
    );
  }, [selectedTour, reviews]);

  const scrollToCatalog = () => {
    listRef.current?.scrollToOffset?.({ offset: 520, animated: true });
  };

  const resetAllFilters = () => {
    setKeyword('');
    setSelectedCat('all');
    setPriceRange('all');
    setOnlyWishlist(false);
    setSortBy('popular');
    setActiveQuickPill('');
    setShowAllTours(false);
    onChangeDepartureHub?.('all');
  };

  const handleQuickPill = (pill) => {
    setActiveQuickPill(pill);
    setOnlyWishlist(false);
    setKeyword('');
    if (pill === 'promo') {
      setSelectedCat('all');
      setSortBy('price_asc');
    } else if (pill === 'featured') {
      setSelectedCat('all');
      setSortBy('rating');
    } else if (pill === 'island') {
      setSelectedCat('cat-beach');
      setSortBy('popular');
    } else if (pill === 'luxury') {
      setSelectedCat('cat-luxury');
      setSortBy('rating');
    }
    scrollToCatalog();
  };

  const handleHeroTab = (tabKey) => {
    setSearchTab(tabKey);
    if (tabKey === 'custom') {
      onOpenCustomTour?.('Thiết kế Tour riêng / Teambuilding trên App Mobile');
      return;
    }
    if (tabKey === 'luxury') {
      setSelectedCat('cat-luxury');
      setKeyword('');
    } else if (tabKey === 'cruise') {
      setSelectedCat('all');
      setKeyword('Hạ Long');
    } else {
      setSelectedCat('all');
      setKeyword('');
    }
  };

  const handleOpenBooking = (tour) => {
    const uid = currentUser?.userId || currentUser?.id;
    if (!currentUser || !uid) {
      setSelectedTour(null);
      Alert.alert(
        tx('Yêu cầu đăng nhập', 'Sign In Required'),
        tx('Vui lòng đăng nhập hoặc tạo tài khoản trước khi đặt vé để lưu chuyến đi vào SQL Server.', 'Please sign in before booking so your trip syncs with SQL Server.'),
        [
          { text: tx('Để sau', 'Later'), style: 'cancel' },
          {
            text: tx('Đăng nhập ngay', 'Sign In Now'),
            onPress: () => onRequireLogin && onRequireLogin()
          }
        ]
      );
      return;
    }
    setSelectedTour(null);
    setBookingTour(tour);
    setAdults(2);
    setChildrenCount(0);
    const firstAvail =
      (tour.schedules || []).find((s) => (Number(s.maxCapacity || 30) - Number(s.bookedSlots || 0)) > 0) ||
      tour.schedules?.[0] ||
      null;
    setSelectedScheduleId(firstAvail?.id || null);
    setCustomerName(currentUser?.fullName || '');
    setCustomerEmail(currentUser?.email || '');
    setCustomerPhone(currentUser?.phone || '');
    setAppliedCoupon(null);
    setCouponInput('WELCOME2026');
  };

  const selectedSchedule = useMemo(() => {
    if (!bookingTour?.schedules?.length) return null;
    return (
      bookingTour.schedules.find((s) => s.id === selectedScheduleId) ||
      bookingTour.schedules[0]
    );
  }, [bookingTour, selectedScheduleId]);

  const computeTotal = () => {
    if (!bookingTour) return { subtotal: 0, discount: 0, finalTotal: 0 };
    const adultPrice = Number(selectedSchedule?.adultPrice || bookingTour.price) || 3000000;
    const childPrice = Number(selectedSchedule?.childPrice) || Math.round(adultPrice * 0.7);
    const subtotal = adults * adultPrice + childrenCount * childPrice;
    const discount = appliedCoupon ? Math.min(subtotal, Number(appliedCoupon.discountAmount) || 0) : 0;
    return {
      subtotal,
      discount,
      finalTotal: Math.max(0, subtotal - discount)
    };
  };

  const handleValidateCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      Alert.alert(tx('Thiếu mã giảm giá', 'Missing Coupon'), tx('Vui lòng nhập mã coupon trước khi áp dụng.', 'Please enter a promo code first.'));
      return;
    }
    const { subtotal } = computeTotal();
    setCouponLoading(true);
    const res = await apiRequest('/api/coupons/validate', {
      method: 'POST',
      body: JSON.stringify({ code, orderAmount: subtotal })
    });
    setCouponLoading(false);
    if (res.ok && res.data?.success && res.data?.data) {
      setAppliedCoupon(res.data.data);
      Alert.alert(tx('Áp dụng thành công ✅', 'Coupon Applied ✅'), res.data.data.description || `-${formatPrice(res.data.data.discountAmount)}`);
    } else {
      setAppliedCoupon(null);
      Alert.alert(tx('Không hợp lệ', 'Invalid Coupon'), res.data?.message || tx('Mã giảm giá không tồn tại hoặc chưa đủ điều kiện.', 'Code is invalid or order does not meet minimum requirement.'));
    }
  };

  const handleConfirmBooking = async () => {
    const uid = currentUser?.userId || currentUser?.id;
    if (!currentUser || !uid) {
      Alert.alert(tx('Yêu cầu đăng nhập', 'Sign In Required'), tx('Vui lòng đăng nhập tài khoản để đặt tour.', 'Please sign in to book tours.'));
      return;
    }
    if (!customerName.trim() || !customerPhone.trim() || !customerEmail.trim()) {
      Alert.alert(tx('Thiếu thông tin', 'Missing Details'), tx('Vui lòng nhập đầy đủ Họ tên, Số điện thoại và Email nhận vé.', 'Please fill in full name, phone, and email.'));
      return;
    }
    if (selectedSchedule) {
      const seatsLeft = Number(selectedSchedule.maxCapacity || 30) - Number(selectedSchedule.bookedSlots || 0);
      if (seatsLeft < adults + childrenCount) {
        Alert.alert(tx('Hết chỗ', 'Sold Out'), tx(`Lịch khởi hành này chỉ còn ${Math.max(0, seatsLeft)} chỗ trống.`, `Only ${Math.max(0, seatsLeft)} spot(s) left.`));
        return;
      }
    }

    const { subtotal, discount, finalTotal } = computeTotal();
    setSubmittingBooking(true);

    const payload = {
      userId: Number(uid) || uid,
      tourId: bookingTour.id,
      scheduleId: selectedSchedule?.id || null,
      numAdults: adults,
      numChildren: childrenCount,
      numInfants: 0,
      contactName: customerName.trim(),
      contactPhone: customerPhone.trim(),
      contactEmail: customerEmail.trim(),
      couponCode: appliedCoupon ? appliedCoupon.code : null,
      paymentMethod: 'VIETQR',
      baseAmount: subtotal,
      discountAmount: discount,
      finalAmount: finalTotal
    };

    const res = await apiRequest('/api/bookings', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    setSubmittingBooking(false);
    if (res.ok && res.data?.data) {
      setBookingTour(null);
      onRefresh?.();
      onBookingCreated?.(res.data.data);
    } else {
      Alert.alert(
        tx('Không thể đặt tour', 'Booking Failed'),
        res.data?.message || tx('Vui lòng kiểm tra kết nối máy chủ SQL Server và thử lại.', 'Please check SQL Server connection and try again.')
      );
    }
  };

  const renderTourItem = ({ item }) => {
    const isLiked = wishlist.includes(item.id);
    const oldPrice = item.originalPrice || Math.round((Number(item.price) * 1.15) / 100000) * 100000;
    const firstSch = item.schedules?.[0];
    const remainSeats = firstSch
      ? Math.max(0, Number(firstSch.maxCapacity || 25) - Number(firstSch.bookedSlots || 0))
      : 12;

    return (
      <View style={styles.tourCard}>
        <TouchableOpacity activeOpacity={0.9} onPress={() => setSelectedTour(item)}>
          <View style={styles.imageWrap}>
            <Image
              source={{ uri: item.image || 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=900&q=80' }}
              style={styles.tourImage}
            />
            <View style={styles.badgeTopRow}>
              <View style={styles.discountBadge}>
                <Text style={styles.discountBadgeText}>{tx('Giảm 15%', '15% Off')}</Text>
              </View>

              <TouchableOpacity
                style={styles.wishlistBtn}
                onPress={() => onToggleWishlist(item.id)}
              >
                <Ionicons
                  name={isLiked ? 'heart' : 'heart-outline'}
                  size={18}
                  color={isLiked ? HORIZON.rose : HORIZON.slateMuted}
                />
              </TouchableOpacity>
            </View>

            <View style={styles.imageBottomRow}>
              <View style={styles.durationTag}>
                <Text style={styles.durationTagText}>{item.duration}</Text>
              </View>
              <View style={styles.transportTag}>
                <Ionicons
                  name={item.transportType === 'PLANE' ? 'airplane' : 'bus'}
                  size={11}
                  color="#FFFFFF"
                />
                <Text style={styles.transportTagText}>
                  {item.transportType === 'PLANE' ? tx('Máy bay', 'Flight') : tx('Xe VIP', 'VIP Coach')}
                </Text>
              </View>
            </View>
          </View>
        </TouchableOpacity>

        <View style={styles.cardBody}>
          <View style={styles.categoryRatingRow}>
            <Text style={styles.categoryEyebrow} numberOfLines={1}>
              {(item.categoryName || 'TOUR CAO CẤP').toUpperCase()}
            </Text>
            <View style={styles.ratingInline}>
              <Ionicons name="star" size={13} color={HORIZON.sunset} />
              <Text style={styles.ratingVal}>{item.rating || 4.9}</Text>
              <Text style={styles.ratingCount}>({item.reviewsCount || 48})</Text>
            </View>
          </View>

          <TouchableOpacity activeOpacity={0.85} onPress={() => setSelectedTour(item)}>
            <Text style={styles.tourTitle} numberOfLines={2}>
              {item.title}
            </Text>
          </TouchableOpacity>

          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Ionicons name="location-outline" size={13} color={HORIZON.teal} />
              <Text style={styles.metaText} numberOfLines={1}>
                {tx('Từ:', 'From:')} {item.departureCity}
              </Text>
            </View>
            <Text
              style={[
                styles.slotsLeftText,
                { color: remainSeats > 0 ? HORIZON.emerald : HORIZON.rose }
              ]}
            >
              {remainSeats > 0 ? tx(`Còn ${remainSeats} chỗ`, `${remainSeats} left`) : tx('Hết chỗ', 'Full')}
            </Text>
          </View>

          <View style={styles.cardFooter}>
            <View>
              <Text style={styles.oldPrice}>{formatPrice(oldPrice)}</Text>
              <Text style={styles.priceValue}>{formatPrice(item.price)}</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <TouchableOpacity
                style={styles.detailPillBtn}
                onPress={() => setSelectedTour(item)}
              >
                <Text style={styles.detailPillText}>{t('bookNow')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.bookBtn}
                onPress={() => handleOpenBooking(item)}
              >
                <Text style={styles.bookBtnText}>{tx('Đặt vé', 'Book')}</Text>
                <Ionicons name="arrow-forward" size={13} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    );
  };

  const { subtotal, discount, finalTotal } = computeTotal();

  return (
    <View style={styles.container}>
      <FlatList
        ref={listRef}
        data={visibleTours}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderTourItem}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={HORIZON.teal} />
        }
        ListHeaderComponent={
          <View>
            {/* 1. HORIZON COASTAL HERO STAGE + OVERLAPPING 4-TAB SEARCH BOX */}
            <View style={styles.heroWrap}>
              <View style={styles.heroStage}>
                <Image
                  source={{ uri: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80' }}
                  style={styles.heroBgImage}
                />
                <View style={styles.heroScrim} />

                <View style={styles.heroOverlayContent}>
                  <View style={styles.heroTopRow}>
                    <View style={styles.liveServerBadge}>
                      <View
                        style={[
                          styles.pulseDot,
                          { backgroundColor: isServerOnline ? '#34D399' : '#FBBF24' }
                        ]}
                      />
                      <Text style={styles.liveServerText}>
                        {isServerOnline ? 'SQL SERVER LIVE' : 'SMART CACHE'}
                      </Text>
                    </View>

                    <TouchableOpacity
                      style={[styles.wishlistFilterChip, onlyWishlist && styles.wishlistFilterChipActive]}
                      onPress={() => setOnlyWishlist(!onlyWishlist)}
                    >
                      <Ionicons name="heart" size={12} color={onlyWishlist ? '#FFFFFF' : '#FDA4AF'} />
                      <Text style={styles.wishlistFilterText}>
                        {tx(`Yêu thích (${wishlist.length})`, `Saved (${wishlist.length})`)}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <Text style={styles.heroEyebrow}>
                    {tx('HÀNH TRÌNH ĐỘC BẢN • 2026', 'SIGNATURE JOURNEYS • 2026')}
                  </Text>
                  <Text style={styles.heroTitle}>
                    {tx('Chạm Tới Những Chân Trời Mới Cùng Travel With Me', 'Discover New Horizons With Travel With Me')}
                  </Text>
                  <Text style={styles.heroSub}>
                    {tx(
                      'Giữ chỗ tức thì chống overbooking • Thanh toán VietQR nhận vé điện tử QR trong 3 giây.',
                      'Instant slot holds & VietQR checkout with encrypted QR boarding passes.'
                    )}
                  </Text>
                </View>
              </View>

              {/* Overlapping White 4-Tab Search Box */}
              <View style={styles.searchCard}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.searchTabsRow}
                >
                  {[
                    { key: 'all', vi: 'Tour Trọn Gói', en: 'Packages', icon: 'compass' },
                    { key: 'luxury', vi: 'Nghỉ Dưỡng', en: 'Resorts', icon: 'layers' },
                    { key: 'cruise', vi: 'Du Thuyền', en: 'Cruises', icon: 'boat' },
                    { key: 'custom', vi: 'Tour Riêng', en: 'Custom', icon: 'sparkles' }
                  ].map((tb) => {
                    const active = searchTab === tb.key;
                    return (
                      <TouchableOpacity
                        key={tb.key}
                        style={[styles.searchTabChip, active && styles.searchTabChipActive]}
                        onPress={() => handleHeroTab(tb.key)}
                      >
                        <Ionicons
                          name={tb.icon}
                          size={13}
                          color={active ? HORIZON.ocean : HORIZON.teal}
                        />
                        <Text style={[styles.searchTabText, active && styles.searchTabTextActive]}>
                          {tx(tb.vi, tb.en)}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>

                <View style={styles.searchBar}>
                  <Ionicons name="search" size={17} color={HORIZON.teal} />
                  <TextInput
                    style={styles.searchInput}
                    placeholder={t('searchPlaceholder')}
                    placeholderTextColor={HORIZON.slateLight}
                    value={keyword}
                    onChangeText={setKeyword}
                  />
                  {keyword.length > 0 && (
                    <TouchableOpacity onPress={() => setKeyword('')}>
                      <Ionicons name="close-circle" size={17} color={HORIZON.slateLight} />
                    </TouchableOpacity>
                  )}
                </View>

                <TouchableOpacity style={styles.heroSearchBtn} onPress={scrollToCatalog}>
                  <Ionicons name="search" size={15} color="#FFFFFF" />
                  <Text style={styles.heroSearchBtnText}>
                    {tx('Tìm Kiếm Hành Trình', 'Search Journeys')}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* 2. QUICK FILTER PILLS + WELCOME2026 PROMO BANNER */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.quickPillsScroll}
            >
              {[
                { key: 'promo', vi: 'Tour Khuyến Mãi', en: 'Promo Tours' },
                { key: 'featured', vi: 'Nổi Bật 5★', en: 'Top Rated' },
                { key: 'island', vi: 'Biển Đảo', en: 'Islands' },
                { key: 'luxury', vi: 'Nghỉ Dưỡng 5 Sao', en: '5★ Resorts' }
              ].map((pill) => {
                const active = activeQuickPill === pill.key;
                return (
                  <TouchableOpacity
                    key={pill.key}
                    style={[styles.quickPillBtn, active && styles.quickPillBtnActive]}
                    onPress={() => handleQuickPill(pill.key)}
                  >
                    <Text style={[styles.quickPillText, active && styles.quickPillTextActive]}>
                      {tx(pill.vi, pill.en)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            <View style={[styles.promoCard, { backgroundColor: currentPromoSlide.bg }]}>
              <Text style={styles.promoBadgeText}>
                {tx(currentPromoSlide.badgeVi, currentPromoSlide.badgeEn)}
              </Text>
              <Text style={styles.promoHeadline}>
                {tx(currentPromoSlide.titleVi, currentPromoSlide.titleEn)}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <TouchableOpacity
                  style={styles.promoCopyBtn}
                  onPress={() => {
                    setCouponInput(currentPromoSlide.code);
                    Alert.alert(
                      tx(`Đã lưu mã ${currentPromoSlide.code} ✅`, `Saved ${currentPromoSlide.code} ✅`),
                      tx('Mã ưu đãi đã được tự động điền sẵn trong bước đặt tour!', 'Voucher will be pre-filled at booking checkout!')
                    );
                  }}
                >
                  <Text style={styles.promoCopyText}>
                    {tx(`Lưu mã ${currentPromoSlide.code}`, `Save ${currentPromoSlide.code}`)}
                  </Text>
                  <Ionicons name="arrow-forward" size={14} color={HORIZON.slateInk} />
                </TouchableOpacity>
                <View style={{ flexDirection: 'row', gap: 5 }}>
                  {MOBILE_PROMO_SLIDES.map((sl, idx) => (
                    <View
                      key={`${sl.code}-${idx}`}
                      style={{
                        width: idx === promoSlideIndex ? 16 : 6,
                        height: 6,
                        borderRadius: 3,
                        backgroundColor: idx === promoSlideIndex ? HORIZON.sunset : 'rgba(255,255,255,0.4)'
                      }}
                    />
                  ))}
                </View>
              </View>
            </View>

            {/* 3. FLASH SALE GIỜ VÀNG CAROUSEL */}
            {flashDeals.length > 0 && (
              <View style={styles.flashBox}>
                <View style={styles.flashHeader}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name="flash" size={16} color={HORIZON.sunset} />
                      <Text style={styles.flashTitle}>
                        {tx('FLASH SALE GIỜ CHÓT', 'GOLDEN HOUR FLASH SALE')}
                      </Text>
                    </View>
                    <Text style={styles.flashSub}>
                      {tx('Giữ chỗ ngay 15 phút chống hết vé', '15-minute instant slot lock')}
                    </Text>
                  </View>

                  <View style={styles.countdownPill}>
                    <Text style={styles.cdText}>{cdHours}:{cdMins}:{cdSecs}</Text>
                  </View>
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 12, paddingTop: 12 }}
                >
                  {flashDeals.map((deal, idx) => {
                    const oldP = deal.originalPrice || Math.round((Number(deal.price) * 1.18) / 100000) * 100000;
                    return (
                      <TouchableOpacity
                        key={deal.id}
                        style={styles.flashCard}
                        activeOpacity={0.9}
                        onPress={() => setSelectedTour(deal)}
                      >
                        <View style={{ position: 'relative' }}>
                          <Image source={{ uri: deal.image }} style={styles.flashImg} />
                          <View style={styles.flashDiscPill}>
                            <Text style={styles.flashDiscText}>-{15 + idx * 2}%</Text>
                          </View>
                        </View>
                        <View style={{ padding: 11 }}>
                          <Text style={styles.flashCardTitle} numberOfLines={2}>
                            {deal.title}
                          </Text>
                          <Text style={styles.flashOldPrice}>{formatPrice(oldP)}</Text>
                          <View style={styles.flashFootRow}>
                            <Text style={styles.flashNewPrice}>{formatPrice(deal.price)}</Text>
                            <View style={styles.flashMiniBtn}>
                              <Text style={styles.flashMiniBtnText}>{tx('Giữ chỗ', 'Book')}</Text>
                            </View>
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            {/* 4. FILTER BAR + CATALOG HEADER */}
            <View style={styles.catalogHead}>
              <Text style={styles.catalogKicker}>{tx('KHÁM PHÁ HÀNH TRÌNH', 'DISCOVER ROUTES')}</Text>
              <Text style={styles.catalogHeading}>
                {tx('Danh Sách Tour & Trải Nghiệm Chọn Lọc', 'Curated Tours & Experiences')}
              </Text>
            </View>

            <View style={styles.mistToolbar}>
              {/* Categories */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.catScroll}
              >
                {CATEGORIES.map((cat) => {
                  const active = selectedCat === cat.id;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      style={[styles.catChip, active && styles.catChipActive]}
                      onPress={() => setSelectedCat(cat.id)}
                    >
                      <Text style={[styles.catChipText, active && styles.catChipTextActive]}>
                        {tx(cat.vi, cat.en)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              {/* Price & Sort Pills */}
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={[styles.catScroll, { paddingBottom: 0, marginTop: 6 }]}
              >
                {[
                  { key: 'popular', vi: 'Bán chạy', en: 'Popular' },
                  { key: 'rating', vi: 'Nổi bật 5★', en: 'Top Rated' },
                  { key: 'price_asc', vi: 'Giá thấp', en: 'Low Price' },
                  { key: 'price_desc', vi: 'Giá cao', en: 'High Price' }
                ].map((st) => {
                  const active = sortBy === st.key;
                  return (
                    <TouchableOpacity
                      key={st.key}
                      style={[styles.sortPill, active && styles.sortPillActive]}
                      onPress={() => setSortBy(st.key)}
                    >
                      <Text style={[styles.sortPillText, active && styles.sortPillTextActive]}>
                        {tx(st.vi, st.en)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}

                {[
                  { key: 'under_4m', vi: '< 4 triệu', en: '< 4M' },
                  { key: '4m_6m', vi: '4 - 6 triệu', en: '4M - 6M' },
                  { key: 'above_6m', vi: '> 6 triệu', en: '> 6M' }
                ].map((pr) => {
                  const active = priceRange === pr.key;
                  return (
                    <TouchableOpacity
                      key={pr.key}
                      style={[styles.sortPill, active && styles.sortPillActive]}
                      onPress={() => setPriceRange(active ? 'all' : pr.key)}
                    >
                      <Text style={[styles.sortPillText, active && styles.sortPillTextActive]}>
                        {tx(pr.vi, pr.en)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.resultHeaderRow}>
              <Text style={styles.resultCountText}>
                {visibleTours.length < sortedTours.length
                  ? tx(
                      `Hiển thị ${visibleTours.length} / ${sortedTours.length} tour được đi & đánh giá cao`,
                      `Showing top ${visibleTours.length} / ${sortedTours.length} booked & reviewed`
                    )
                  : tx(
                      `Hiển thị ${sortedTours.length} hành trình phù hợp nhất`,
                      `Showing ${sortedTours.length} matching journeys`
                    )}
              </Text>

              {(keyword || selectedCat !== 'all' || priceRange !== 'all' || departureHub !== 'all' || onlyWishlist) && (
                <TouchableOpacity onPress={resetAllFilters}>
                  <Text style={{ color: HORIZON.rose, fontSize: 12, fontWeight: '800' }}>
                    {tx('Đặt lại', 'Reset')}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="compass-outline" size={44} color={HORIZON.slateLight} />
            <Text style={styles.emptyTitle}>
              {tx('Không tìm thấy tour phù hợp', 'No matching tours found')}
            </Text>
            <TouchableOpacity style={styles.resetBtn} onPress={resetAllFilters}>
              <Text style={styles.resetBtnText}>{tx('Xóa bộ lọc', 'Clear Filters')}</Text>
            </TouchableOpacity>
          </View>
        }
        ListFooterComponent={
          <View>
            {/* 5. VIEW ALL TOURS BUTTON BELOW TOP 8 TOURS */}
            {sortedTours.length > 8 && !onlyWishlist && (
              <TouchableOpacity
                style={[styles.viewAllBtn, showAllTours && styles.viewAllBtnCollapse]}
                onPress={() => {
                  if (showAllTours) {
                    setShowAllTours(false);
                    scrollToCatalog();
                  } else {
                    setShowAllTours(true);
                  }
                }}
              >
                <Text style={[styles.viewAllText, showAllTours && { color: HORIZON.ocean }]}>
                  {showAllTours
                    ? tx('Thu gọn (Chỉ hiện 8 tour được đi & đánh giá cao)', 'Show less (Top 8 booked & reviewed)')
                    : tx(`Xem tất cả tour (${sortedTours.length} hành trình)`, `View all tours (${sortedTours.length} journeys)`)}
                </Text>
                <Ionicons
                  name={showAllTours ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={showAllTours ? HORIZON.ocean : '#FFFFFF'}
                />
              </TouchableOpacity>
            )}

            {/* 6. BENTO ĐIỂM ĐẾN YÊU THÍCH 2026 */}
            <View style={styles.bentoSection}>
              <Text style={styles.catalogKicker}>{tx('CẢM HỨNG DỊCH CHUYỂN', 'TRAVEL INSPIRATION')}</Text>
              <Text style={styles.catalogHeading}>
                {tx('Điểm Đến Yêu Thích Nhất 2026', 'Most Loved Destinations 2026')}
              </Text>

              <View style={styles.bentoGrid}>
                {BENTO_DESTINATIONS.map((dest) => (
                  <TouchableOpacity
                    key={dest.key}
                    style={styles.bentoTile}
                    activeOpacity={0.9}
                    onPress={() => {
                      setKeyword(dest.key);
                      setSelectedCat('all');
                      scrollToCatalog();
                    }}
                  >
                    <Image source={{ uri: dest.image }} style={styles.bentoImg} />
                    <View style={styles.bentoScrim} />
                    <View style={styles.bentoCaption}>
                      <Text style={styles.bentoTag}>{tx(dest.tagVi, dest.tagEn)}</Text>
                      <Text style={styles.bentoTitle}>{tx(dest.vi, dest.en)}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* 7. 4 TRUST PILLARS & VERIFIED TRAVELER REVIEWS */}
            <View style={styles.trustGrid}>
              {[
                {
                  icon: 'pricetags',
                  color: HORIZON.ocean,
                  vi: 'Giá trọn gói minh bạch',
                  en: 'Transparent All-In Price'
                },
                {
                  icon: 'headset',
                  color: HORIZON.teal,
                  vi: 'Hỗ trợ 24/7 suốt tuyến',
                  en: '24/7 On-Trip Support'
                },
                {
                  icon: 'calendar',
                  color: HORIZON.sunset,
                  vi: 'Hoàn hủy & đổi ngày linh hoạt',
                  en: 'Flexible Refund Policy'
                },
                {
                  icon: 'ribbon',
                  color: HORIZON.rose,
                  vi: 'Đối tác 5 Sao & VietQR Realtime',
                  en: '5-Star & Live VietQR'
                }
              ].map((pillar) => (
                <View key={pillar.vi} style={styles.trustCard}>
                  <Ionicons name={pillar.icon} size={20} color={pillar.color} />
                  <Text style={styles.trustTitle}>{tx(pillar.vi, pillar.en)}</Text>
                </View>
              ))}
            </View>

            <View style={styles.reviewsStrip}>
              <Text style={styles.catalogKicker}>{tx('NHẬT KÝ KHÁCH HÀNG', 'VERIFIED REVIEWS')}</Text>
              <Text style={[styles.catalogHeading, { marginBottom: 10 }]}>
                {tx('4.9/5 Sao Từ Hơn 12.800 Du Khách', '4.9/5 Stars from 12,800+ Travelers')}
              </Text>
              <View style={styles.reviewHighlightCard}>
                <Text style={styles.reviewQuote}>
                  {tx(
                    '"Đặt tour Đà Nẵng - Hội An trên ứng dụng rất mượt, quét VietQR xong nhận ngay vé điện tử QR có mã hóa, hướng dẫn viên chăm sóc cả gia đình cực kỳ chu đáo."',
                    '"Seamless mobile booking & instant encrypted QR ticket unlock right after scanning VietQR!"'
                  )}
                </Text>
                <Text style={styles.reviewAuthorMeta}>
                  {tx('Chị Minh Thư — Quận 7, TP.HCM • Tour Đà Nẵng 4N3Đ', 'Minh Thu — Ho Chi Minh City • Da Nang 4D3N')}
                </Text>
              </View>
            </View>
          </View>
        }
      />

      {/* MODAL 1: CHI TIẾT TOUR & ĐÁNH GIÁ MINH BẠCH */}
      <Modal
        visible={!!selectedTour}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedTour(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            {selectedTour && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalHeaderTitle} numberOfLines={1}>
                    {tx('Chi Tiết Hành Trình', 'Journey Details')}
                  </Text>
                  <TouchableOpacity
                    style={styles.closeBtn}
                    onPress={() => setSelectedTour(null)}
                  >
                    <Ionicons name="close" size={20} color={HORIZON.slateInk} />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
                  <Image source={{ uri: selectedTour.image }} style={styles.detailHeroImage} />
                  <View style={styles.detailContent}>
                    <Text style={styles.detailTitle}>{selectedTour.title}</Text>
                    <Text style={styles.detailPrice}>
                      {formatPrice(selectedTour.price)} {tx('/ khách', '/ guest')}
                    </Text>
                    <Text style={styles.detailSummary}>{selectedTour.summary}</Text>

                    {selectedTour.highlights && selectedTour.highlights.length > 0 && (
                      <View style={styles.sectionBox}>
                        <Text style={styles.sectionHeading}>
                          {tx('✨ Điểm nổi bật của hành trình', '✨ Journey Highlights')}
                        </Text>
                        {selectedTour.highlights.map((hl, idx) => (
                          <View key={idx} style={styles.highlightRow}>
                            <Ionicons name="checkmark-circle" size={16} color={HORIZON.teal} />
                            <Text style={styles.highlightText}>{hl}</Text>
                          </View>
                        ))}
                      </View>
                    )}

                    {selectedTour.itinerary && selectedTour.itinerary.length > 0 && (
                      <View style={styles.sectionBox}>
                        <Text style={styles.sectionHeading}>
                          {tx('🗓️ Lịch trình từng ngày', '🗓️ Day-by-Day Itinerary')}
                        </Text>
                        {selectedTour.itinerary.map((it, idx) => (
                          <View key={idx} style={styles.itineraryCard}>
                            <Text style={styles.itineraryDay}>
                              {tx('Ngày', 'Day')} {it.day}: {it.title}
                            </Text>
                            <Text style={styles.itineraryDesc}>{it.desc}</Text>
                          </View>
                        ))}
                      </View>
                    )}

                    <View style={styles.sectionBox}>
                      <Text style={styles.sectionHeading}>
                        {tx(`⭐ Đánh giá thực tế từ khách hàng (${tourReviews.length})`, `⭐ Verified Guest Reviews (${tourReviews.length})`)}
                      </Text>
                      {tourReviews.length === 0 ? (
                        <Text style={styles.emptyReviewText}>
                          {tx('Chưa có đánh giá nào cho tour này. Chỉ khách hàng có đơn COMPLETED mới được gửi đánh giá.', 'No reviews yet. Only COMPLETED trips can submit verified reviews.')}
                        </Text>
                      ) : (
                        tourReviews.map((rv, idx) => (
                          <View key={idx} style={styles.reviewItem}>
                            <View style={styles.reviewItemHeader}>
                              <Text style={styles.reviewAuthor}>{rv.authorName}</Text>
                              <View style={styles.verifiedBadge}>
                                <Ionicons name="shield-checkmark" size={12} color="#047857" />
                                <Text style={styles.verifiedBadgeText}>
                                  COMPLETED #{rv.bookingCode || rv.bookingId}
                                </Text>
                              </View>
                            </View>
                            <Text style={styles.reviewStars}>
                              {'★'.repeat(Number(rv.rating) || 5)} ({rv.rating}/5)
                            </Text>
                            <Text style={styles.reviewComment}>{rv.comment}</Text>

                            {rv.adminReply ? (
                              <View style={styles.adminReplyBox}>
                                <Text style={styles.adminReplyLabel}>
                                  {tx('🛡️ Phản hồi chính thức từ Travel With Me:', '🛡️ Official Response:')}
                                </Text>
                                <Text style={styles.adminReplyText}>{rv.adminReply}</Text>
                              </View>
                            ) : null}
                          </View>
                        ))
                      )}
                    </View>
                  </View>
                </ScrollView>

                <View style={styles.modalFooterBar}>
                  <View>
                    <Text style={styles.footerPriceLabel}>{tx('Giá ưu đãi', 'Promo Price')}</Text>
                    <Text style={styles.footerPriceVal}>{formatPrice(selectedTour.price)}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.primaryCtaBtn}
                    onPress={() => handleOpenBooking(selectedTour)}
                  >
                    <Text style={styles.primaryCtaText}>{tx('Đặt Tour Này Ngay', 'Book This Tour')}</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>

      {/* MODAL 2: ĐẶT TOUR & THANH TOÁN VIETQR */}
      <Modal
        visible={!!bookingTour}
        animationType="slide"
        transparent
        onRequestClose={() => setBookingTour(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            {bookingTour && (
              <>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalHeaderTitle}>{tx('Đặt Chỗ & Phát Hành Vé QR', 'Reserve & Issue QR Ticket')}</Text>
                  <TouchableOpacity
                    style={styles.closeBtn}
                    onPress={() => setBookingTour(null)}
                  >
                    <Ionicons name="close" size={20} color={HORIZON.slateInk} />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.modalScroll} showsVerticalScrollIndicator={false}>
                  <View style={styles.detailContent}>
                    <Text style={styles.bookingTourName}>{bookingTour.title}</Text>

                    <Text style={styles.inputLabel}>{tx('Chọn lịch khởi hành thực tế (SQL Server)', 'Select Departure Date (SQL Server)')}</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        {(bookingTour.schedules || []).map((sch) => {
                          const slotsLeft = Number(sch.maxCapacity || 30) - Number(sch.bookedSlots || 0);
                          const isSoldOut = slotsLeft <= 0 || sch.status === 'CANCELLED';
                          const isSelected = selectedSchedule?.id === sch.id;
                          return (
                            <TouchableOpacity
                              key={sch.id}
                              disabled={isSoldOut}
                              onPress={() => setSelectedScheduleId(sch.id)}
                              style={{
                                paddingHorizontal: 12,
                                paddingVertical: 8,
                                borderRadius: 10,
                                borderWidth: 1.5,
                                borderColor: isSelected ? HORIZON.teal : '#CBD5E1',
                                backgroundColor: isSoldOut ? HORIZON.mist : isSelected ? HORIZON.tealSoft : '#FFFFFF',
                                opacity: isSoldOut ? 0.55 : 1
                              }}
                            >
                              <Text style={{ fontSize: 12.5, fontWeight: '800', color: HORIZON.ocean }}>
                                {sch.departureDate}
                              </Text>
                              <Text style={{ fontSize: 11, color: isSoldOut ? HORIZON.rose : HORIZON.emerald, fontWeight: '700' }}>
                                {isSoldOut ? tx('Hết chỗ', 'Full') : tx(`Còn ${slotsLeft} chỗ`, `${slotsLeft} left`)}
                              </Text>
                            </TouchableOpacity>
                          );
                        })}
                      </View>
                    </ScrollView>

                    <View style={styles.counterRow}>
                      <View>
                        <Text style={styles.counterTitle}>{tx('Người lớn (100% giá)', 'Adults (100%)')}</Text>
                        <Text style={styles.counterSub}>{formatPrice(bookingTour.price)} {tx('/ khách', '/ guest')}</Text>
                      </View>
                      <View style={styles.counterBtns}>
                        <TouchableOpacity
                          style={styles.stepBtn}
                          onPress={() => setAdults(Math.max(1, adults - 1))}
                        >
                          <Text style={styles.stepBtnText}>-</Text>
                        </TouchableOpacity>
                        <Text style={styles.stepVal}>{adults}</Text>
                        <TouchableOpacity
                          style={styles.stepBtn}
                          onPress={() => setAdults(adults + 1)}
                        >
                          <Text style={styles.stepBtnText}>+</Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    <View style={styles.counterRow}>
                      <View>
                        <Text style={styles.counterTitle}>{tx('Trẻ em (70% giá)', 'Children (70%)')}</Text>
                        <Text style={styles.counterSub}>{tx('Từ 5 - 11 tuổi', 'Ages 5 - 11')}</Text>
                      </View>
                      <View style={styles.counterBtns}>
                        <TouchableOpacity
                          style={styles.stepBtn}
                          onPress={() => setChildrenCount(Math.max(0, childrenCount - 1))}
                        >
                          <Text style={styles.stepBtnText}>-</Text>
                        </TouchableOpacity>
                        <Text style={styles.stepVal}>{childrenCount}</Text>
                        <TouchableOpacity
                          style={styles.stepBtn}
                          onPress={() => setChildrenCount(childrenCount + 1)}
                        >
                          <Text style={styles.stepBtnText}>+</Text>
                        </TouchableOpacity>
                      </View>
                    </View>

                    <Text style={styles.inputLabel}>{tx('Họ và tên người đặt', 'Full Name')}</Text>
                    <TextInput style={styles.textInput} value={customerName} onChangeText={setCustomerName} />

                    <Text style={styles.inputLabel}>{tx('Số điện thoại nhận vé Zalo ZNS / SMS', 'Phone Number')}</Text>
                    <TextInput
                      style={styles.textInput}
                      value={customerPhone}
                      onChangeText={setCustomerPhone}
                      keyboardType="phone-pad"
                      placeholder="0912345678"
                    />

                    <Text style={styles.inputLabel}>{tx('Email nhận vé điện tử & Hóa đơn', 'E-Ticket Email')}</Text>
                    <TextInput
                      style={styles.textInput}
                      value={customerEmail}
                      onChangeText={setCustomerEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      placeholder="example@gmail.com"
                    />

                    <Text style={styles.inputLabel}>{tx('Mã giảm giá (WELCOME2026, TRAVEL2026, SUMMER500K)', 'Promo Code')}</Text>
                    <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
                      <TextInput
                        style={[styles.textInput, { flex: 1, marginBottom: 0 }]}
                        value={couponInput}
                        onChangeText={(txt) => {
                          setCouponInput(txt);
                          setAppliedCoupon(null);
                        }}
                        autoCapitalize="characters"
                        placeholder={tx('Nhập mã khuyến mãi...', 'Enter promo code...')}
                      />
                      <TouchableOpacity
                        onPress={handleValidateCoupon}
                        disabled={couponLoading}
                        style={{
                          backgroundColor: HORIZON.ocean,
                          paddingHorizontal: 14,
                          borderRadius: 10,
                          justifyContent: 'center',
                          alignItems: 'center'
                        }}
                      >
                        <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12.5 }}>
                          {couponLoading ? '...' : tx('Áp dụng', 'Apply')}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    <View style={styles.summaryCard}>
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryLbl}>
                          {tx(`Tạm tính (${adults} NL, ${childrenCount} TE):`, `Subtotal (${adults}A, ${childrenCount}C):`)}
                        </Text>
                        <Text style={styles.summaryVal}>{formatPrice(subtotal)}</Text>
                      </View>
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryLbl}>{tx('Ưu đãi Coupon:', 'Coupon Discount:')}</Text>
                        <Text style={[styles.summaryVal, { color: HORIZON.emerald }]}>
                          -{formatPrice(discount)}
                        </Text>
                      </View>
                      <View style={[styles.summaryRow, styles.summaryTotalRow]}>
                        <Text style={styles.summaryTotalLbl}>{tx('Tổng thanh toán:', 'Total Amount:')}</Text>
                        <Text style={styles.summaryTotalVal}>{formatPrice(finalTotal)}</Text>
                      </View>
                    </View>
                  </View>
                </ScrollView>

                <View style={styles.modalFooterBar}>
                  <View>
                    <Text style={styles.footerPriceLabel}>{tx('Tổng cộng', 'Total')}</Text>
                    <Text style={styles.footerPriceVal}>{formatPrice(finalTotal)}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.primaryCtaBtn}
                    onPress={handleConfirmBooking}
                    disabled={submittingBooking}
                  >
                    <Text style={styles.primaryCtaText}>
                      {submittingBooking ? tx('Đang xử lý...', 'Processing...') : tx('Xác Nhận & Nhận Vé QR', 'Confirm & Get QR Ticket')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: HORIZON.sand },
  listContent: { padding: 14, paddingBottom: 34 },
  heroWrap: { marginBottom: 14 },
  heroStage: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: HORIZON.oceanDark,
    minHeight: 215,
    justifyContent: 'flex-end'
  },
  heroBgImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%'
  },
  heroScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(6, 19, 59, 0.72)'
  },
  heroOverlayContent: {
    padding: 16,
    paddingBottom: 30
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  liveServerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999
  },
  pulseDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 6
  },
  liveServerText: {
    color: '#F8FAFC',
    fontSize: 9.5,
    fontWeight: '800',
    letterSpacing: 0.4
  },
  wishlistFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)'
  },
  wishlistFilterChipActive: {
    backgroundColor: HORIZON.rose,
    borderColor: HORIZON.rose
  },
  wishlistFilterText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '700'
  },
  heroEyebrow: {
    color: HORIZON.sunset,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.1,
    marginBottom: 4
  },
  heroTitle: {
    color: '#FFFFFF',
    fontSize: 19.5,
    fontWeight: '900',
    lineHeight: 25,
    marginBottom: 5
  },
  heroSub: {
    color: 'rgba(248, 250, 252, 0.86)',
    fontSize: 11.5,
    lineHeight: 16.5
  },
  searchCard: {
    marginTop: -20,
    marginHorizontal: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: HORIZON.border,
    shadowColor: HORIZON.oceanDark,
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 4
  },
  searchTabsRow: {
    gap: 6,
    paddingBottom: 10
  },
  searchTabChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: HORIZON.sand,
    borderWidth: 1,
    borderColor: HORIZON.border
  },
  searchTabChipActive: {
    backgroundColor: '#FFFFFF',
    borderColor: HORIZON.teal
  },
  searchTabText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: HORIZON.slateMuted
  },
  searchTabTextActive: {
    color: HORIZON.ocean,
    fontWeight: '800'
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: HORIZON.sand,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: HORIZON.border,
    paddingHorizontal: 11,
    height: 40,
    marginBottom: 8
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 13,
    color: HORIZON.slateInk
  },
  heroSearchBtn: {
    backgroundColor: HORIZON.ocean,
    borderRadius: 11,
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6
  },
  heroSearchBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800'
  },
  quickPillsScroll: {
    gap: 8,
    paddingBottom: 12
  },
  quickPillBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: HORIZON.border,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999
  },
  quickPillBtnActive: {
    backgroundColor: HORIZON.ocean,
    borderColor: HORIZON.ocean
  },
  quickPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: HORIZON.slateInk
  },
  quickPillTextActive: {
    color: '#FFFFFF'
  },
  promoCard: {
    backgroundColor: HORIZON.ocean,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14
  },
  promoBadgeText: {
    alignSelf: 'flex-start',
    backgroundColor: HORIZON.sunset,
    color: HORIZON.slateInk,
    fontSize: 9.5,
    fontWeight: '900',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 8,
    overflow: 'hidden'
  },
  promoHeadline: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    lineHeight: 21,
    marginBottom: 12
  },
  promoCopyBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  promoCopyText: {
    color: HORIZON.slateInk,
    fontSize: 12,
    fontWeight: '800'
  },
  flashBox: {
    backgroundColor: HORIZON.oceanDark,
    borderRadius: 20,
    padding: 14,
    marginBottom: 18
  },
  flashHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8
  },
  flashTitle: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900'
  },
  flashSub: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 11,
    marginTop: 2
  },
  countdownPill: {
    backgroundColor: HORIZON.sunset,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8
  },
  cdText: {
    color: HORIZON.slateInk,
    fontSize: 12,
    fontWeight: '900'
  },
  flashCard: {
    width: 196,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    overflow: 'hidden'
  },
  flashImg: {
    width: '100%',
    height: 108
  },
  flashDiscPill: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: HORIZON.rose,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6
  },
  flashDiscText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '900'
  },
  flashCardTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: HORIZON.slateInk,
    lineHeight: 17,
    marginBottom: 4,
    minHeight: 34
  },
  flashOldPrice: {
    fontSize: 10.5,
    color: HORIZON.slateLight,
    textDecorationLine: 'line-through'
  },
  flashFootRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 2
  },
  flashNewPrice: {
    fontSize: 13.5,
    fontWeight: '900',
    color: HORIZON.rose
  },
  flashMiniBtn: {
    backgroundColor: HORIZON.ocean,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7
  },
  flashMiniBtnText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '800'
  },
  catalogHead: {
    marginBottom: 8
  },
  catalogKicker: {
    fontSize: 10.5,
    fontWeight: '900',
    color: HORIZON.teal,
    letterSpacing: 1
  },
  catalogHeading: {
    fontSize: 18,
    fontWeight: '900',
    color: HORIZON.slateInk,
    marginTop: 2
  },
  mistToolbar: {
    backgroundColor: HORIZON.mist,
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: HORIZON.border,
    marginBottom: 10
  },
  catScroll: {
    gap: 7
  },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: HORIZON.border
  },
  catChipActive: {
    backgroundColor: HORIZON.ocean,
    borderColor: HORIZON.ocean
  },
  catChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: HORIZON.slateMuted
  },
  catChipTextActive: {
    color: '#FFFFFF'
  },
  sortPill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.75)',
    borderWidth: 1,
    borderColor: 'transparent'
  },
  sortPillActive: {
    backgroundColor: '#FFFFFF',
    borderColor: HORIZON.ocean
  },
  sortPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: HORIZON.slateMuted
  },
  sortPillTextActive: {
    color: HORIZON.ocean,
    fontWeight: '800'
  },
  resultHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  resultCountText: {
    fontSize: 12,
    fontWeight: '800',
    color: HORIZON.slateMuted
  },
  tourCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    marginBottom: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: HORIZON.border,
    shadowColor: HORIZON.oceanDark,
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3
  },
  imageWrap: {
    position: 'relative',
    height: 176
  },
  tourImage: {
    width: '100%',
    height: '100%'
  },
  badgeTopRow: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  discountBadge: {
    backgroundColor: 'rgba(10, 31, 92, 0.92)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 7
  },
  discountBadgeText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '800'
  },
  wishlistBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 2
  },
  imageBottomRow: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  durationTag: {
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6
  },
  durationTagText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '700'
  },
  transportTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(13, 148, 136, 0.92)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6
  },
  transportTagText: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '800'
  },
  cardBody: {
    padding: 14
  },
  categoryRatingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
    gap: 8
  },
  categoryEyebrow: {
    flex: 1,
    fontSize: 10.5,
    fontWeight: '800',
    color: HORIZON.teal
  },
  ratingInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3
  },
  ratingVal: {
    fontSize: 12,
    fontWeight: '800',
    color: HORIZON.sunset
  },
  ratingCount: {
    fontSize: 11,
    color: HORIZON.slateMuted
  },
  tourTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: HORIZON.slateInk,
    lineHeight: 20,
    marginBottom: 8
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    flex: 1
  },
  metaText: {
    fontSize: 11.5,
    color: HORIZON.slateMuted,
    fontWeight: '600'
  },
  slotsLeftText: {
    fontSize: 11.5,
    fontWeight: '800'
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: HORIZON.mist
  },
  oldPrice: {
    fontSize: 11,
    color: HORIZON.slateLight,
    textDecorationLine: 'line-through'
  },
  priceValue: {
    fontSize: 16.5,
    fontWeight: '900',
    color: HORIZON.ocean
  },
  detailPillBtn: {
    backgroundColor: HORIZON.mist,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10
  },
  detailPillText: {
    fontSize: 12,
    fontWeight: '800',
    color: HORIZON.ocean
  },
  bookBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: HORIZON.ocean,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10
  },
  bookBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800'
  },
  viewAllBtn: {
    marginTop: 4,
    marginBottom: 22,
    backgroundColor: HORIZON.ocean,
    borderRadius: 999,
    paddingVertical: 13,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: HORIZON.ocean,
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 3
  },
  viewAllBtnCollapse: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#CBD5E1'
  },
  viewAllText: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800'
  },
  bentoSection: {
    marginBottom: 18
  },
  bentoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 10
  },
  bentoTile: {
    flexBasis: '47%',
    flexGrow: 1,
    height: 130,
    borderRadius: 16,
    overflow: 'hidden',
    position: 'relative'
  },
  bentoImg: {
    width: '100%',
    height: '100%'
  },
  bentoScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.45)'
  },
  bentoCaption: {
    position: 'absolute',
    bottom: 10,
    left: 10,
    right: 10
  },
  bentoTag: {
    fontSize: 9.5,
    fontWeight: '800',
    color: HORIZON.sunset,
    textTransform: 'uppercase'
  },
  bentoTitle: {
    fontSize: 13.5,
    fontWeight: '900',
    color: '#FFFFFF',
    marginTop: 2
  },
  trustGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 18
  },
  trustCard: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: HORIZON.border,
    borderRadius: 14,
    padding: 12,
    gap: 6
  },
  trustTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: HORIZON.slateInk,
    lineHeight: 16
  },
  reviewsStrip: {
    backgroundColor: HORIZON.mist,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: HORIZON.border
  },
  reviewHighlightCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14
  },
  reviewQuote: {
    fontSize: 12.5,
    color: HORIZON.slateInk,
    fontStyle: 'italic',
    lineHeight: 18,
    marginBottom: 8
  },
  reviewAuthorMeta: {
    fontSize: 11.5,
    fontWeight: '800',
    color: HORIZON.teal
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 36
  },
  emptyTitle: {
    marginTop: 10,
    fontSize: 14.5,
    fontWeight: '700',
    color: HORIZON.slateMuted
  },
  resetBtn: {
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: HORIZON.ocean,
    borderRadius: 10
  },
  resetBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 19, 59, 0.65)',
    justifyContent: 'flex-end'
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    overflow: 'hidden'
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: HORIZON.mist
  },
  modalHeaderTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: HORIZON.ocean
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: HORIZON.mist,
    alignItems: 'center',
    justifyContent: 'center'
  },
  modalScroll: {
    maxHeight: 520
  },
  detailHeroImage: {
    width: '100%',
    height: 200
  },
  detailContent: {
    padding: 18
  },
  detailTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: HORIZON.ocean,
    marginBottom: 6
  },
  detailPrice: {
    fontSize: 18,
    fontWeight: '900',
    color: HORIZON.teal,
    marginBottom: 10
  },
  detailSummary: {
    fontSize: 13.5,
    color: '#334155',
    lineHeight: 20,
    marginBottom: 14
  },
  sectionBox: {
    marginTop: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: HORIZON.border
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: HORIZON.ocean,
    marginBottom: 10
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 6
  },
  highlightText: {
    flex: 1,
    fontSize: 13,
    color: '#334155',
    lineHeight: 19
  },
  itineraryCard: {
    backgroundColor: HORIZON.sand,
    padding: 12,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: HORIZON.border
  },
  itineraryDay: {
    fontSize: 13.5,
    fontWeight: '800',
    color: HORIZON.slateInk,
    marginBottom: 4
  },
  itineraryDesc: {
    fontSize: 12.5,
    color: HORIZON.slateMuted,
    lineHeight: 18
  },
  emptyReviewText: {
    fontSize: 12.5,
    color: '#64748B',
    fontStyle: 'italic'
  },
  reviewItem: {
    backgroundColor: HORIZON.sand,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: HORIZON.border
  },
  reviewItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    marginBottom: 4
  },
  reviewAuthor: {
    fontSize: 13.5,
    fontWeight: '800',
    color: HORIZON.slateInk
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: HORIZON.emeraldSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999
  },
  verifiedBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#047857'
  },
  reviewStars: {
    color: HORIZON.sunset,
    fontSize: 12.5,
    fontWeight: '800',
    marginBottom: 4
  },
  reviewComment: {
    fontSize: 13,
    color: '#1E293B',
    lineHeight: 18
  },
  adminReplyBox: {
    marginTop: 8,
    backgroundColor: '#F0F9FF',
    borderLeftWidth: 3,
    borderLeftColor: HORIZON.ocean,
    padding: 10,
    borderRadius: 8
  },
  adminReplyLabel: {
    fontSize: 11.5,
    fontWeight: '800',
    color: HORIZON.ocean,
    marginBottom: 2
  },
  adminReplyText: {
    fontSize: 12.5,
    color: '#1E293B',
    lineHeight: 17
  },
  modalFooterBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: HORIZON.border,
    backgroundColor: '#FFFFFF'
  },
  footerPriceLabel: {
    fontSize: 11,
    color: '#64748B'
  },
  footerPriceVal: {
    fontSize: 18,
    fontWeight: '900',
    color: HORIZON.ocean
  },
  primaryCtaBtn: {
    backgroundColor: HORIZON.ocean,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12
  },
  primaryCtaText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800'
  },
  bookingTourName: {
    fontSize: 16,
    fontWeight: '800',
    color: HORIZON.ocean,
    marginBottom: 14
  },
  inputLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
    marginTop: 10
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 14,
    color: HORIZON.slateInk,
    backgroundColor: HORIZON.sand
  },
  counterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: HORIZON.mist
  },
  counterTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: HORIZON.slateInk
  },
  counterSub: {
    fontSize: 11.5,
    color: '#64748B'
  },
  counterBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: HORIZON.mist,
    alignItems: 'center',
    justifyContent: 'center'
  },
  stepBtnText: {
    fontSize: 18,
    fontWeight: '800',
    color: HORIZON.ocean
  },
  stepVal: {
    fontSize: 15,
    fontWeight: '800',
    color: HORIZON.slateInk,
    minWidth: 20,
    textAlign: 'center'
  },
  summaryCard: {
    marginTop: 16,
    backgroundColor: HORIZON.emeraldSoft,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#BBF7D0'
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6
  },
  summaryLbl: {
    fontSize: 13,
    color: HORIZON.slateMuted
  },
  summaryVal: {
    fontSize: 13,
    fontWeight: '700',
    color: HORIZON.slateInk
  },
  summaryTotalRow: {
    marginTop: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#BBF7D0'
  },
  summaryTotalLbl: {
    fontSize: 14,
    fontWeight: '800',
    color: '#065F46'
  },
  summaryTotalVal: {
    fontSize: 16,
    fontWeight: '900',
    color: HORIZON.emerald
  }
});
