import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Platform,
  Alert
} from 'react-native';
import { StatusBar as ExpoStatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  initApiBaseUrl,
  getApiBaseUrl,
  apiRequest,
  normalizeToursList,
  FALLBACK_TOURS,
  FALLBACK_COMMUNITY_POSTS,
  FALLBACK_REVIEWS
} from './src/config/api';
import { MobileLocaleProvider, useMobileLocale } from './src/context/MobileLocaleContext';
import { HORIZON } from './src/theme/horizonTheme';
import { ExploreScreen } from './src/screens/ExploreScreen';
import { MyTripsScreen } from './src/screens/MyTripsScreen';
import { CommunityScreen } from './src/screens/CommunityScreen';
import { NotificationsScreen } from './src/screens/NotificationsScreen';
import { ProfileAdminScreen } from './src/screens/ProfileAdminScreen';
import {
  CustomTourMobileModal,
  BookingLookupMobileModal
} from './src/components/HorizonMobileModals';

const DEPARTURE_HUBS = ['all', 'TP.HCM', 'Hà Nội', 'Đà Nẵng'];

function MainMobileApp() {
  const { lang, currency, toggleLanguage, cycleCurrency, t, tx } = useMobileLocale();

  const [activeTab, setActiveTab] = useState('explore'); // 'explore' | 'trips' | 'community' | 'alerts' | 'profile'
  const [isServerOnline, setIsServerOnline] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [currentUser, setCurrentUserState] = useState(null);

  const [tours, setTours] = useState(FALLBACK_TOURS);
  const [bookings, setBookings] = useState([]);
  const [adminBookings, setAdminBookings] = useState([]);
  const [posts, setPosts] = useState(FALLBACK_COMMUNITY_POSTS);
  const [notifications, setNotifications] = useState([]);
  const [reviews, setReviews] = useState(FALLBACK_REVIEWS);
  const [wishlist, setWishlist] = useState([]);
  const [activeTicketModalBooking, setActiveTicketModalBooking] = useState(null);
  const [jumpTourId, setJumpTourId] = useState(null);

  // Horizon Dual-Menu Mobile Controls
  const [departureHub, setDepartureHub] = useState('all');
  const [showCustomTourModal, setShowCustomTourModal] = useState(false);
  const [customTourPreset, setCustomTourPreset] = useState('');
  const [showBookingLookupModal, setShowBookingLookupModal] = useState(false);

  const cycleDepartureHub = () => {
    const idx = DEPARTURE_HUBS.indexOf(departureHub);
    const next = DEPARTURE_HUBS[(idx + 1) % DEPARTURE_HUBS.length];
    setDepartureHub(next);
    setActiveTab('explore');
  };

  const setCurrentUser = useCallback(async (userOrNull) => {
    setCurrentUserState(userOrNull);
    try {
      if (userOrNull) {
        await AsyncStorage.setItem('twm_auth_user_v2', JSON.stringify(userOrNull));
      } else {
        await AsyncStorage.removeItem('twm_auth_user_v2');
      }
    } catch {}
  }, []);

  const syncWithServer = useCallback(async (overrideUser) => {
    const activeUser = overrideUser !== undefined ? overrideUser : currentUser;
    setRefreshing(true);
    try {
      await initApiBaseUrl();

      const toursRes = await apiRequest('/api/tours');
      if (toursRes.ok && Array.isArray(toursRes.data?.data) && toursRes.data.data.length > 0) {
        setTours(normalizeToursList(toursRes.data.data));
        setIsServerOnline(true);
      } else {
        setTours(FALLBACK_TOURS);
        setIsServerOnline(false);
      }

      const uid = activeUser?.userId || activeUser?.id;
      if (!activeUser || !uid) {
        setBookings([]);
        setNotifications([]);
        setAdminBookings([]);
      } else {
        const bkRes = await apiRequest(`/api/bookings/my-trips?userId=${encodeURIComponent(uid)}`);
        if (bkRes.ok && Array.isArray(bkRes.data?.data)) {
          setBookings(bkRes.data.data);
        } else {
          setBookings([]);
        }

        const notifRes = await apiRequest(`/api/notifications?userId=${encodeURIComponent(uid)}`);
        if (notifRes.ok && Array.isArray(notifRes.data?.data)) {
          setNotifications(notifRes.data.data);
        } else {
          setNotifications([]);
        }

        if (
          activeUser.role === 'SUPER_ADMIN' ||
          activeUser.role === 'ADMIN' ||
          activeUser.role === 'STAFF'
        ) {
          const admBkRes = await apiRequest('/api/admin/bookings');
          if (admBkRes.ok && Array.isArray(admBkRes.data?.data)) {
            setAdminBookings(admBkRes.data.data);
          }
        } else {
          setAdminBookings([]);
        }
      }

      const commRes = await apiRequest('/api/community/posts');
      if (commRes.ok && Array.isArray(commRes.data?.data) && commRes.data.data.length > 0) {
        setPosts(commRes.data.data);
      }

      const isPrivileged = Boolean(
        activeUser && (
          activeUser.role === 'SUPER_ADMIN' ||
          activeUser.role === 'ADMIN' ||
          activeUser.role === 'STAFF'
        )
      );
      const revRes = await apiRequest(isPrivileged ? '/api/admin/reviews' : '/api/reviews');
      if (revRes.ok && Array.isArray(revRes.data?.data) && revRes.data.data.length > 0) {
        setReviews(revRes.data.data);
      }
    } catch {
      setIsServerOnline(false);
    } finally {
      setRefreshing(false);
    }
  }, [currentUser]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const savedWl = await AsyncStorage.getItem('twm_mobile_wishlist');
        if (savedWl && active) setWishlist(JSON.parse(savedWl));

        await initApiBaseUrl();
        const token = await AsyncStorage.getItem('twm_token');
        if (!token) {
          await AsyncStorage.removeItem('twm_auth_user_v2');
          return;
        }

        const res = await apiRequest('/api/auth/me');
        if (!active) return;
        if (res.ok && res.data?.success && res.data?.data) {
          const userPayload = res.data.data;
          if (userPayload.token) {
            await AsyncStorage.setItem('twm_token', userPayload.token);
          }
          const role = userPayload.role || 'USER';
          const isUserAdmin = role === 'SUPER_ADMIN' || role === 'ADMIN';
          await setCurrentUser({
            ...userPayload,
            id: String(userPayload.userId),
            isAdminAccount: isUserAdmin,
            roleBadge: isUserAdmin
              ? 'Super Admin • Toàn quyền hệ thống'
              : role === 'STAFF'
              ? 'Nhân viên Điều hành Tour'
              : `Khách Hàng Thân Thiết • ${userPayload.elo ?? 1000} Elo`
          });
        } else if (res.status === 401 || res.status === 404) {
          await AsyncStorage.removeItem('twm_token');
          await AsyncStorage.removeItem('twm_auth_user_v2');
        } else if (res.isOffline) {
          console.info(`[Mobile Auth Sync] Chế độ Smart Fallback (${getApiBaseUrl()}):`, res.error);
        } else {
          console.warn('Không thể đồng bộ phiên đăng nhập trên điện thoại:', res.data?.message || res.error);
        }
      } catch (error) {
        console.info('[Mobile Auth Sync] Không thể khôi phục phiên ngoại tuyến:', error?.message || error);
      }
    })();
    return () => {
      active = false;
    };
  }, [setCurrentUser]);

  useEffect(() => {
    syncWithServer(currentUser);
  }, [currentUser, syncWithServer]);

  const handleToggleWishlist = useCallback(async (tourId) => {
    setWishlist((prev) => {
      const next = prev.includes(tourId)
        ? prev.filter((id) => id !== tourId)
        : [...prev, tourId];
      AsyncStorage.setItem('twm_mobile_wishlist', JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const handleBookingCreated = useCallback(
    async (newBooking) => {
      setBookings((prev) => [newBooking, ...prev]);
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          type: 'TICKET_ISSUED',
          channel: 'ZALO',
          title: `🎫 Đặt tour thành công #${newBooking.bookingCode}`,
          message: `Vé điện tử QR cho hành trình "${newBooking.tourTitle}" đã được lưu vào SQL Server.`,
          isRead: false,
          is_read: 0,
          time: 'Vừa xong',
          created_at: 'Vừa xong'
        },
        ...prev
      ]);
      setActiveTicketModalBooking(newBooking);
      setActiveTab('trips');
      await syncWithServer(currentUser);
    },
    [currentUser, syncWithServer]
  );

  const handleReviewSubmitted = useCallback((newReview) => {
    setReviews((prev) => [newReview, ...prev]);
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        type: 'REVIEW_SUCCESS',
        channel: 'IN_APP',
        title: `⭐ Đã ghi nhận đánh giá ${newReview.rating}/5 sao`,
        message: `Cảm ơn bạn đã gửi đánh giá minh bạch cho đơn #${newReview.bookingCode || newReview.bookingId}.`,
        isRead: false,
        is_read: 0,
        time: 'Vừa xong',
        created_at: 'Vừa xong'
      },
      ...prev
    ]);
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await AsyncStorage.removeItem('twm_token');
      await AsyncStorage.removeItem('twm_auth_user_v2');
    } catch {}
    setCurrentUserState(null);
    setBookings([]);
    setAdminBookings([]);
    setNotifications([]);
    setWishlist([]);
    Alert.alert(
      tx('Đã đăng xuất', 'Signed Out'),
      tx('Bạn đã đăng xuất khỏi tài khoản thành công.', 'You have signed out cleanly.')
    );
  }, [tx]);

  const unreadCount = notifications.filter((n) =>
    n.isRead !== undefined ? !n.isRead : !n.is_read
  ).length;

  const openCustomTour = (preset = '') => {
    setCustomTourPreset(typeof preset === 'string' ? preset : '');
    setShowCustomTourModal(true);
  };

  return (
    <View style={styles.safeArea}>
      <ExpoStatusBar style="light" backgroundColor={HORIZON.oceanDark} />

      {/* 1. HORIZON DUAL-MENU MOBILE HEADER */}
      <View style={styles.topHeader}>
        <View style={styles.brandRow}>
          <View style={styles.logoBadge}>
            <Ionicons name="compass" size={18} color="#FFFFFF" />
          </View>
          <View>
            <Text style={styles.brandTitle}>TRAVEL WITH ME</Text>
            <Text style={styles.brandSub}>{t('brandSub')}</Text>
          </View>
        </View>

        <View style={styles.headerControls}>
          <TouchableOpacity style={styles.localeBtn} onPress={toggleLanguage}>
            <Text style={styles.localeBtnText}>
              {lang === 'vi' ? 'VN • VI' : 'GB • EN'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.localeBtn} onPress={cycleCurrency}>
            <Text style={styles.localeBtnText}>{currency}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.bellBtn}
            onPress={() => setActiveTab('alerts')}
          >
            <Ionicons name="notifications-outline" size={19} color="#FFFFFF" />
            {unreadCount > 0 && (
              <View style={styles.bellBadge}>
                <Text style={styles.bellBadgeText}>{unreadCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* 2. TOP UTILITY STRIP (DUAL-MENU CHỨC NĂNG LỮ HÀNH) */}
      <View style={styles.utilityStrip}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.utilityStripScroll}
        >
          <TouchableOpacity style={styles.utilityPill} onPress={cycleDepartureHub}>
            <Ionicons name="location" size={12} color={HORIZON.sunset} />
            <Text style={styles.utilityPillText}>
              {tx('Khởi hành:', 'From:')}{' '}
              <Text style={{ color: HORIZON.sunset, fontWeight: '900' }}>
                {departureHub === 'all' ? tx('Tất cả', 'All') : departureHub}
              </Text>
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.utilityPill, styles.utilityPillTeal]}
            onPress={() => openCustomTour()}
          >
            <Ionicons name="sparkles" size={12} color="#FFFFFF" />
            <Text style={[styles.utilityPillText, { fontWeight: '800' }]}>
              {tx('Thiết kế Tour riêng', 'Custom Tour')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.utilityPill}
            onPress={() => setShowBookingLookupModal(true)}
          >
            <Ionicons name="ticket" size={12} color={HORIZON.sunset} />
            <Text style={styles.utilityPillText}>
              {tx('Tra cứu Booking', 'Lookup Booking')}
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>

      {/* SCREEN VIEWPORT */}
      <View style={styles.screenViewport}>
        {activeTab === 'explore' && (
          <ExploreScreen
            tours={tours}
            reviews={reviews}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            refreshing={refreshing}
            onRefresh={() => syncWithServer(currentUser)}
            currentUser={currentUser}
            onBookingCreated={handleBookingCreated}
            onRequireLogin={() => setActiveTab('profile')}
            isServerOnline={isServerOnline}
            externalTourTargetId={jumpTourId}
            onClearExternalTourTarget={() => setJumpTourId(null)}
            departureHub={departureHub}
            onChangeDepartureHub={setDepartureHub}
            onOpenCustomTour={openCustomTour}
          />
        )}

        {activeTab === 'trips' && (
          <MyTripsScreen
            bookings={bookings}
            currentUser={currentUser}
            onRefreshBookings={() => syncWithServer(currentUser)}
            onReviewSubmitted={handleReviewSubmitted}
            activeTicketModalBooking={activeTicketModalBooking}
            setActiveTicketModalBooking={setActiveTicketModalBooking}
            onGoExplore={() => setActiveTab('explore')}
            onGoLogin={() => setActiveTab('profile')}
          />
        )}

        {activeTab === 'community' && (
          <CommunityScreen
            posts={posts}
            setPosts={setPosts}
            tours={tours}
            currentUser={currentUser}
            onJumpToTour={(targetTourId) => {
              setJumpTourId(targetTourId || null);
              setActiveTab('explore');
            }}
          />
        )}

        {activeTab === 'alerts' && (
          <NotificationsScreen
            notifications={notifications}
            setNotifications={setNotifications}
            currentUser={currentUser}
            bookings={bookings}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileAdminScreen
            currentUser={currentUser}
            setCurrentUser={setCurrentUser}
            onLogout={handleLogout}
            tours={tours}
            bookings={bookings}
            adminBookings={adminBookings}
            reviews={reviews}
            setReviews={setReviews}
            isServerOnline={isServerOnline}
            onReconnectServer={() => syncWithServer(currentUser)}
          />
        )}
      </View>

      {/* BOTTOM NAVIGATION BAR (5 TABS) */}
      <View style={styles.bottomTabBar}>
        <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('explore')}>
          <Ionicons
            name={activeTab === 'explore' ? 'compass' : 'compass-outline'}
            size={22}
            color={activeTab === 'explore' ? HORIZON.ocean : '#64748B'}
          />
          <Text style={[styles.tabLabel, activeTab === 'explore' && styles.tabLabelActive]}>
            {t('tabExplore')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('trips')}>
          <View>
            <Ionicons
              name={activeTab === 'trips' ? 'ticket' : 'ticket-outline'}
              size={22}
              color={activeTab === 'trips' ? HORIZON.ocean : '#64748B'}
            />
            {bookings.length > 0 && (
              <View style={styles.tabBadge}>
                <Text style={styles.tabBadgeText}>{bookings.length}</Text>
              </View>
            )}
          </View>
          <Text style={[styles.tabLabel, activeTab === 'trips' && styles.tabLabelActive]}>
            {t('tabTrips')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('community')}>
          <Ionicons
            name={activeTab === 'community' ? 'newspaper' : 'newspaper-outline'}
            size={22}
            color={activeTab === 'community' ? HORIZON.ocean : '#64748B'}
          />
          <Text style={[styles.tabLabel, activeTab === 'community' && styles.tabLabelActive]}>
            {t('tabCommunity')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('alerts')}>
          <View>
            <Ionicons
              name={activeTab === 'alerts' ? 'notifications' : 'notifications-outline'}
              size={22}
              color={activeTab === 'alerts' ? HORIZON.ocean : '#64748B'}
            />
            {unreadCount > 0 && (
              <View style={[styles.tabBadge, { backgroundColor: HORIZON.rose }]}>
                <Text style={styles.tabBadgeText}>{unreadCount}</Text>
              </View>
            )}
          </View>
          <Text style={[styles.tabLabel, activeTab === 'alerts' && styles.tabLabelActive]}>
            {t('tabAlerts')}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('profile')}>
          <Ionicons
            name={activeTab === 'profile' ? 'shield-checkmark' : 'person-circle-outline'}
            size={22}
            color={activeTab === 'profile' ? HORIZON.ocean : '#64748B'}
          />
          <Text style={[styles.tabLabel, activeTab === 'profile' && styles.tabLabelActive]}>
            {t('tabProfile')}
          </Text>
        </TouchableOpacity>
      </View>

      <CustomTourMobileModal
        visible={showCustomTourModal}
        presetNote={customTourPreset}
        currentUser={currentUser}
        onClose={() => setShowCustomTourModal(false)}
      />

      <BookingLookupMobileModal
        visible={showBookingLookupModal}
        currentUser={currentUser}
        onClose={() => setShowBookingLookupModal(false)}
        onOpenMyTrips={() => setActiveTab('trips')}
        onGoLogin={() => setActiveTab('profile')}
      />
    </View>
  );
}

export default function App() {
  return (
    <MobileLocaleProvider>
      <MainMobileApp />
    </MobileLocaleProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: HORIZON.oceanDark,
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight || 0 : 44
  },
  topHeader: {
    backgroundColor: HORIZON.oceanDark,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center'
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9
  },
  logoBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: HORIZON.teal,
    alignItems: 'center',
    justifyContent: 'center'
  },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '900',
    letterSpacing: 0.4
  },
  brandSub: {
    color: '#5EEAD4',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8
  },
  headerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6
  },
  localeBtn: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)'
  },
  localeBtnText: {
    color: '#F8FAFC',
    fontSize: 10.5,
    fontWeight: '800'
  },
  bellBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative'
  },
  bellBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    backgroundColor: HORIZON.rose,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3
  },
  bellBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900'
  },
  utilityStrip: {
    backgroundColor: HORIZON.ocean,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)'
  },
  utilityStripScroll: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 8,
    flexDirection: 'row',
    alignItems: 'center'
  },
  utilityPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8
  },
  utilityPillTeal: {
    backgroundColor: HORIZON.teal
  },
  utilityPillText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '600'
  },
  screenViewport: {
    flex: 1,
    backgroundColor: HORIZON.sand
  },
  bottomTabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: HORIZON.border,
    paddingVertical: 7,
    paddingBottom: Platform.OS === 'ios' ? 4 : 7
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44
  },
  tabLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#64748B',
    marginTop: 2
  },
  tabLabelActive: {
    color: HORIZON.ocean,
    fontWeight: '800'
  },
  tabBadge: {
    position: 'absolute',
    top: -4,
    right: -10,
    backgroundColor: HORIZON.teal,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3
  },
  tabBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '900'
  }
});
