import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Compass, Heart, Briefcase, Shield, User, Sparkles,
  Crown, Key, LogIn, LogOut, Award, Menu, PanelLeftClose,
  Bell, DollarSign, ChevronDown, MapPin, Plane, Building2,
  Car, ShieldCheck, ArrowRight, PhoneCall, Ticket, Search, X
} from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

function FlagSvg({ lang }) {
  if (lang === 'vi') {
    return (
      <svg className="flag-svg-icon" viewBox="0 0 24 16" aria-hidden="true">
        <rect width="24" height="16" fill="#DA251D" />
        <polygon
          points="12,3.4 13.03,6.58 16.38,6.58 13.67,8.54 14.70,11.72 12,9.76 9.30,11.72 10.33,8.54 7.62,6.58 10.97,6.58"
          fill="#FFFF00"
        />
      </svg>
    );
  }
  return (
    <svg className="flag-svg-icon" viewBox="0 0 24 16" aria-hidden="true">
      <rect width="24" height="16" fill="#012169" />
      <path d="M0 0 L24 16 M24 0 L0 16" stroke="#FFFFFF" strokeWidth="3.2" />
      <path d="M0 0 L24 16 M24 0 L0 16" stroke="#C8102E" strokeWidth="1.4" />
      <path d="M12 0 V16 M0 8 H24" stroke="#FFFFFF" strokeWidth="5" />
      <path d="M12 0 V16 M0 8 H24" stroke="#C8102E" strokeWidth="3" />
    </svg>
  );
}

export function Navbar({
  currentView,
  setCurrentView,
  wishlistCount,
  bookingsCount = 0,
  openMyTrips,
  openWishlist,
  authUser,
  openRoleModal,
  openAuth,
  onLogout,
  showToast,
  isSidebarOpen,
  onToggleSidebar,
  canShowSidebar = false,
  onOpenNotifications,
  unreadNotificationsCount = 0,
  tours = [],
  selectedDeparture = 'all',
  onSelectDepartureHub,
  onFilterDestination,
  onFilterCategoryName,
  onScrollToFlashSale,
  onOpenCustomTour,
  onOpenBookingLookup,
  onOpenSearchModal,
  highlightZone = ''
}) {
  const { language, setLanguage, currency, setCurrency, t, tx, translateCity } = useLocale();
  const [showLangDropdown, setShowLangDropdown] = useState(false);
  const [showCurrDropdown, setShowCurrDropdown] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState('domain');
  const langRef = useRef(null);
  const currRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (langRef.current && !langRef.current.contains(e.target)) {
        setShowLangDropdown(false);
      }
      if (currRef.current && !currRef.current.contains(e.target)) {
        setShowCurrDropdown(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setMobileDrawerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const effectiveRole = authUser?.role || 'USER';
  const isAdmin = effectiveRole === 'SUPER_ADMIN' || effectiveRole === 'ADMIN';
  const canAccessAdmin = Boolean(authUser && (isAdmin || effectiveRole === 'STAFF'));

  const handleToggleView = () => {
    if (currentView !== 'admin') {
      if (!canAccessAdmin) {
        if (showToast) {
          showToast(
            tx(
              '🔒 Tài khoản này không có quyền truy cập Kênh Quản trị!',
              '🔒 This account does not have permission to access the Admin Portal!'
            )
          );
        }
        return;
      }
      setCurrentView('admin');
    } else {
      setCurrentView('client');
    }
  };

  const getRoleBadge = (role) => {
    switch (role) {
      case 'SUPER_ADMIN':
      case 'ADMIN':
        return { text: tx('Quản trị', 'Admin'), className: 'badge-admin', icon: Crown };
      case 'STAFF':
        return { text: tx('Nhân viên', 'Staff'), className: 'badge-staff', icon: Briefcase };
      default:
        return { text: tx('Khách', 'Member'), className: 'badge-user', icon: User };
    }
  };

  const badgeInfo = getRoleBadge(effectiveRole);
  const BadgeIcon = badgeInfo.icon;

  const displayName = authUser
    ? language === 'en' && authUser.fullName === 'Quản Trị Viên Hệ Thống'
      ? 'System Admin'
      : authUser.fullName?.trim() || authUser.email?.split('@')[0] || tx('Thành viên', 'Member')
    : tx('Tài khoản', 'Account');

  const eloScore = authUser?.elo ?? 1000;

  const hubCounts = useMemo(() => {
    const countFor = (city) =>
      tours.filter((tr) => String(tr.departureCity || '').toLowerCase().includes(city.toLowerCase())).length;
    return {
      hcm: countFor('TP.HCM') || 18,
      hn: countFor('Hà Nội') || 16,
      dn: countFor('Đà Nẵng') || 6,
      ct: countFor('Cần Thơ') || 4
    };
  }, [tours]);

  const activeHubLabel =
    selectedDeparture && selectedDeparture !== 'all'
      ? translateCity(selectedDeparture)
      : 'TP.HCM';

  const triggerDestination = (destKeyword) => {
    setMobileDrawerOpen(false);
    if (onFilterDestination) {
      onFilterDestination(destKeyword);
    }
  };

  const triggerCategory = (catName) => {
    setMobileDrawerOpen(false);
    if (onFilterCategoryName) {
      onFilterCategoryName(catName);
    }
  };

  return (
    <>
      <header id="site-header" className="dual-site-header">
        {/* 1. TOP UTILITY BAR: CHỨC NĂNG & TIỆN ÍCH LỮ HÀNH (LÝ TRÍ) */}
        <div
          id="top-utility-bar"
          className={`top-utility-bar ${highlightZone === 'top-utility-bar' ? 'highlight-menu-zone' : ''}`}
        >
          <div className="horizon-container top-utility-inner">
            {/* Left Functional Mega Menu & Hubs */}
            <div className="top-utility-left top-utility-desktop">
              {/* Mega Menu: Dịch vụ Lữ hành */}
              <div className="nav-item-group nav-item-mega-group">
                <button type="button" className="top-util-trigger">
                  <Briefcase size={14} style={{ color: '#f59e0b' }} />
                  <span>{tx('Dịch vụ Lữ hành', 'Travel Services')}</span>
                  <ChevronDown size={13} style={{ opacity: 0.78 }} />
                </button>

                <div className="nav-dropdown-panel nav-dropdown-mega">
                  <div className="mega-grid-12">
                    <div className="mega-col-2">
                      <div className="mega-col-title">
                        <Plane size={15} style={{ color: '#0d9488' }} />
                        <span>{tx('Vé Máy Bay & Tàu', 'Flights & Rail')}</span>
                      </div>
                      <ul className="mega-links-list">
                        <li>
                          <button type="button" className="mega-link-btn" onClick={() => showToast?.(tx('Đặt vé máy bay nội địa giá đại lý cấp 1 — Hotline 1900 6868', 'Book domestic flights at tier-1 rates — Hotline 1900 6868'))}>
                            {tx('Vé máy bay Nội địa', 'Domestic Flights')}
                          </button>
                        </li>
                        <li>
                          <button type="button" className="mega-link-btn" onClick={() => showToast?.(tx('Săn vé máy bay Quốc tế khứ hồi giá tốt', 'Round-trip international flight deals'))}>
                            {tx('Vé máy bay Quốc tế', 'International Flights')}
                          </button>
                        </li>
                        <li>
                          <button type="button" className="mega-link-btn" onClick={() => triggerDestination('Sa Pa')}>
                            {tx('Vé tàu hỏa khoang VIP', 'VIP Scenic Rail Tickets')}
                          </button>
                        </li>
                        <li>
                          <button type="button" className="mega-link-btn" onClick={() => triggerDestination('Phú Quốc')}>
                            {tx('Tàu cao tốc ra đảo', 'Island Speedboat Ferries')}
                          </button>
                        </li>
                      </ul>
                    </div>

                    <div className="mega-col-2">
                      <div className="mega-col-title">
                        <Building2 size={15} style={{ color: '#0d9488' }} />
                        <span>{tx('Khách Sạn & Resort', 'Hotels & Resorts')}</span>
                      </div>
                      <ul className="mega-links-list">
                        <li>
                          <button type="button" className="mega-link-btn" onClick={() => triggerCategory('Nghỉ Dưỡng')}>
                            {tx('Khách sạn trung tâm', 'City Center Hotels')}
                          </button>
                        </li>
                        <li>
                          <button type="button" className="mega-link-btn" onClick={() => triggerCategory('Nghỉ Dưỡng')}>
                            {tx('Resort & Villa nguyên căn', 'Luxury Resorts & Villas')}
                          </button>
                        </li>
                        <li>
                          <button type="button" className="mega-link-btn" onClick={() => triggerDestination('Hạ Long')}>
                            {tx('Du thuyền Hạ Long / Lan Hạ', 'Ha Long / Lan Ha Cruises')}
                          </button>
                        </li>
                        <li>
                          <button type="button" className="mega-link-btn" onClick={() => onScrollToFlashSale?.()}>
                            {tx('Voucher nghỉ dưỡng giá sốc', 'Flash Resort Vouchers')}
                          </button>
                        </li>
                      </ul>
                    </div>

                    <div className="mega-col-2">
                      <div className="mega-col-title">
                        <Car size={15} style={{ color: '#0d9488' }} />
                        <span>{tx('Thuê Xe & Đưa Đón', 'Car & Transfers')}</span>
                      </div>
                      <ul className="mega-links-list">
                        <li>
                          <button type="button" className="mega-link-btn" onClick={() => onOpenCustomTour?.('Sân bay & Đưa đón trọn gói')}>
                            {tx('Xe đưa đón sân bay 24/7', '24/7 Airport Transfers')}
                          </button>
                        </li>
                        <li>
                          <button type="button" className="mega-link-btn" onClick={() => onOpenCustomTour?.('Thuê xe Limousine VIP')}>
                            {tx('Xe Limousine VIP', 'VIP Limousine Vans')}
                          </button>
                        </li>
                        <li>
                          <button type="button" className="mega-link-btn" onClick={() => onOpenCustomTour?.('Thuê xe đoàn 16 - 45 chỗ')}>
                            {tx('Xe đoàn 16 - 45 chỗ', 'Group Coach 16–45 Seats')}
                          </button>
                        </li>
                        <li>
                          <button type="button" className="mega-link-btn" onClick={() => onOpenCustomTour?.('Xe tự lái tại điểm đến')}>
                            {tx('Thuê xe tự lái tại điểm đến', 'Local Self-Drive Rental')}
                          </button>
                        </li>
                      </ul>
                    </div>

                    <div className="mega-col-2">
                      <div className="mega-col-title">
                        <ShieldCheck size={15} style={{ color: '#0d9488' }} />
                        <span>{tx('Visa & Bảo Hiểm', 'Visa & Insurance')}</span>
                      </div>
                      <ul className="mega-links-list">
                        <li>
                          <button type="button" className="mega-link-btn" onClick={() => showToast?.(tx('Tư vấn Visa Nhật Bản, Hàn Quốc, Đài Loan (Đậu 99.4%)', 'Asia Visa Assistance (99.4% approval rate)'))}>
                            {tx('Visa Hàn, Nhật, Đài Loan', 'Japan, Korea & Taiwan Visa')}
                          </button>
                        </li>
                        <li>
                          <button type="button" className="mega-link-btn" onClick={() => showToast?.(tx('Hồ sơ Visa Schengen, Úc, Mỹ chuyên sâu', 'Schengen, Australia & US Visa Desk'))}>
                            {tx('Visa Schengen, Úc, Mỹ', 'Schengen, AU & US Visa')}
                          </button>
                        </li>
                        <li>
                          <button type="button" className="mega-link-btn" onClick={() => showToast?.(tx('Mọi tour Travel With Me đều tặng kèm Bảo hiểm du lịch quốc tế', 'Every package includes travel insurance coverage'))}>
                            {tx('Bảo hiểm du lịch quốc tế', 'Travel Insurance Coverage')}
                          </button>
                        </li>
                        <li>
                          <button type="button" className="mega-link-btn" onClick={() => showToast?.(tx('Cấp eSIM 4G du lịch tốc độ cao ngay tại sân bay', 'High-speed travel eSIM packs available'))}>
                            {tx('eSIM & Wifi du lịch toàn cầu', 'Travel eSIM & Pocket Wi-Fi')}
                          </button>
                        </li>
                      </ul>
                    </div>

                    <div className="mega-col-4 mega-featured-card">
                      <div>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '2px 10px',
                            background: 'rgba(13,148,136,0.14)',
                            color: '#0f766e',
                            borderRadius: '9999px',
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            marginBottom: '6px'
                          }}
                        >
                          {tx('Dịch vụ Lẻ Tự Túc', 'Bespoke Combo Desk')}
                        </span>
                        <h4 style={{ fontSize: '1rem', fontWeight: 800, color: '#0f172a', marginBottom: '4px' }}>
                          {tx('Ghép Combo Theo Nhu Cầu', 'Build Custom Tour & Combo')}
                        </h4>
                        <p style={{ fontSize: '0.75rem', color: '#475569', lineHeight: 1.5 }}>
                          {tx(
                            'Tự chọn chuyến bay, hạng phòng khách sạn và xe đưa đón với chiết khấu gói lên đến 25%.',
                            'Combine flights, hotels, and private transfers with package savings up to 25%.'
                          )}
                        </p>
                      </div>
                      <div className="mega-featured-media">
                        <img
                          src="https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=600&q=80"
                          alt={tx('Resort nghỉ dưỡng', 'Luxury Resort')}
                        />
                        <button
                          type="button"
                          className="mega-featured-cta"
                          onClick={() => onOpenCustomTour?.()}
                        >
                          <span>{tx('Tạo Combo ngay', 'Create Custom Trip')}</span>
                          <ArrowRight size={13} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <span className="top-utility-sep">|</span>

              {/* Điểm khởi hành */}
              <div className="nav-item-group">
                <button type="button" className="top-util-trigger">
                  <MapPin size={14} style={{ color: '#f59e0b' }} />
                  <span>
                    {tx('Khởi hành từ:', 'Depart from:')}{' '}
                    <strong style={{ color: '#f59e0b' }}>{activeHubLabel}</strong>
                  </span>
                  <ChevronDown size={12} style={{ opacity: 0.78 }} />
                </button>
                <div className="nav-dropdown-panel" style={{ width: '230px' }}>
                  <div className="dropdown-list-box">
                    <div style={{ padding: '4px 10px', fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', color: '#64748b' }}>
                      {tx('Chọn điểm xuất phát', 'Select Departure Hub')}
                    </div>
                    {[
                      { code: 'TP.HCM', labelVi: 'Khởi hành từ TP.HCM', labelEn: 'From Ho Chi Minh City', count: hubCounts.hcm },
                      { code: 'Hà Nội', labelVi: 'Khởi hành từ Hà Nội', labelEn: 'From Hanoi', count: hubCounts.hn },
                      { code: 'Đà Nẵng', labelVi: 'Khởi hành từ Đà Nẵng', labelEn: 'From Da Nang', count: hubCounts.dn },
                      { code: 'all', labelVi: 'Tất cả điểm khởi hành', labelEn: 'All Departure Cities', count: tours.length || 40 }
                    ].map((hub) => (
                      <button
                        key={hub.code}
                        type="button"
                        className="dropdown-row-btn"
                        onClick={() => {
                          onSelectDepartureHub?.(hub.code);
                          showToast?.(
                            tx(
                              `Đã lọc tour theo điểm khởi hành: ${hub.code === 'all' ? 'Tất cả' : hub.code}`,
                              `Filtered departures by: ${hub.code === 'all' ? 'All Cities' : translateCity(hub.code)}`
                            )
                          );
                        }}
                      >
                        <span>{tx(hub.labelVi, hub.labelEn)}</span>
                        <span style={{ fontSize: '0.68rem', color: '#0d9488', fontWeight: 800 }}>
                          {hub.count} {tx('tours', 'tours')}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <span className="top-utility-sep">|</span>

              {/* Cẩm nang Thủ tục & Chi nhánh */}
              <div className="nav-item-group">
                <button type="button" className="top-util-trigger">
                  <span>{tx('Cẩm nang Thủ tục & Chi nhánh', 'Guides & Offices')}</span>
                  <ChevronDown size={12} style={{ opacity: 0.78 }} />
                </button>
                <div className="nav-dropdown-panel" style={{ width: '250px' }}>
                  <div className="dropdown-list-box">
                    <button type="button" className="dropdown-row-btn" onClick={() => showToast?.(tx('Hồ sơ CCCD/Hộ chiếu chuẩn bị tối thiểu 6 tháng hạn sử dụng', 'Ensure ID or Passport is valid for 6+ months before departure'))}>
                      <span>{tx('Quy định Hộ chiếu & Xuất nhập cảnh', 'Passport & Entry Rules')}</span>
                    </button>
                    <button type="button" className="dropdown-row-btn" onClick={() => showToast?.(tx('Miễn phí 100% hoàn hủy trước 15 ngày; 70% trước 7-14 ngày', '100% free cancellation 15+ days ahead; 70% refund 7-14 days'))}>
                      <span>{tx('Quy định hành lý & Hoàn hủy vé', 'Baggage & Refund Policy')}</span>
                    </button>
                    <button type="button" className="dropdown-row-btn" onClick={() => showToast?.(tx('Văn phòng giao dịch: TP.HCM (Q.1), Hà Nội (Hoàn Kiếm), Đà Nẵng', 'Offices in HCMC District 1, Hanoi & Da Nang'))}>
                      <span>{tx('Hệ thống văn phòng giao dịch', 'Service Offices & Hotline')}</span>
                    </button>
                    <button type="button" className="dropdown-row-btn" style={{ color: '#0f766e', fontWeight: 800 }} onClick={() => onOpenCustomTour?.('Tour Doanh Nghiệp MICE / Teambuilding')}>
                      <span>{tx('Khách đoàn Doanh nghiệp (MICE)', 'Corporate & MICE Groups')}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Mobile Top Utility Left: Hotline */}
            <div className="show-tablet-only" style={{ alignItems: 'center', gap: '6px', fontSize: '0.73rem' }}>
              <PhoneCall size={14} style={{ color: '#f59e0b' }} />
              <span>Hotline 24/7: <strong>1900 6868</strong></span>
            </div>

            {/* Top Right: Custom Tour, Booking Lookup, Language SVG Flag, Currency */}
            <div className="top-utility-right">
              <button
                type="button"
                className="top-util-btn-primary"
                onClick={() => onOpenCustomTour?.()}
              >
                <Sparkles size={13} />
                <span>{tx('Thiết kế Tour riêng', 'Design Custom Tour')}</span>
              </button>

              <button
                type="button"
                className="top-util-btn-ghost hidden-mobile"
                onClick={() => (onOpenBookingLookup ? onOpenBookingLookup() : openMyTrips?.())}
              >
                <Ticket size={13} style={{ color: '#f59e0b' }} />
                <span>{tx('Tra cứu Booking', 'Lookup Booking')}</span>
              </button>

              {/* Language Dropdown with Inline SVG Flags */}
              <div className="locale-dropdown-wrapper" ref={langRef}>
                <button
                  type="button"
                  className="top-locale-pill"
                  onClick={() => setShowLangDropdown(!showLangDropdown)}
                  title={tx('Chuyển đổi ngôn ngữ', 'Switch Language')}
                  aria-label={tx('Chọn ngôn ngữ', 'Select language')}
                >
                  <FlagSvg lang={language} />
                  <span>{language === 'vi' ? 'VI' : 'EN'}</span>
                </button>
                {showLangDropdown && (
                  <div className="locale-menu-popover animate-fade-in">
                    <button
                      type="button"
                      className={`locale-option ${language === 'vi' ? 'selected' : ''}`}
                      onClick={() => { setLanguage('vi'); setShowLangDropdown(false); }}
                    >
                      <FlagSvg lang="vi" />
                      <span>Tiếng Việt</span>
                    </button>
                    <button
                      type="button"
                      className={`locale-option ${language === 'en' ? 'selected' : ''}`}
                      onClick={() => { setLanguage('en'); setShowLangDropdown(false); }}
                    >
                      <FlagSvg lang="en" />
                      <span>English</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Currency Switcher */}
              <div className="locale-dropdown-wrapper hidden-mobile" ref={currRef}>
                <button
                  type="button"
                  className="top-locale-pill"
                  onClick={() => setShowCurrDropdown(!showCurrDropdown)}
                  title={tx('Chuyển đổi tiền tệ', 'Switch Currency')}
                  aria-label={tx('Chọn tiền tệ', 'Select currency')}
                >
                  <DollarSign size={12} style={{ color: '#f59e0b' }} />
                  <span>{currency}</span>
                </button>
                {showCurrDropdown && (
                  <div className="locale-menu-popover animate-fade-in">
                    <button type="button" className={`locale-option ${currency === 'VND' ? 'selected' : ''}`} onClick={() => { setCurrency('VND'); setShowCurrDropdown(false); }}>
                      <span className="curr-symbol">₫</span>
                      <span>{tx('VNĐ (Việt Nam)', 'VND (Vietnam)')}</span>
                    </button>
                    <button type="button" className={`locale-option ${currency === 'USD' ? 'selected' : ''}`} onClick={() => { setCurrency('USD'); setShowCurrDropdown(false); }}>
                      <span className="curr-symbol">$</span>
                      <span>USD (US Dollar)</span>
                    </button>
                    <button type="button" className={`locale-option ${currency === 'EUR' ? 'selected' : ''}`} onClick={() => { setCurrency('EUR'); setShowCurrDropdown(false); }}>
                      <span className="curr-symbol">€</span>
                      <span>EUR (Euro)</span>
                    </button>
                    <button type="button" className={`locale-option ${currency === 'JPY' ? 'selected' : ''}`} onClick={() => { setCurrency('JPY'); setShowCurrDropdown(false); }}>
                      <span className="curr-symbol">¥</span>
                      <span>JPY (Japanese Yen)</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* 2. MAIN NAVIGATION BAR: LĨNH VỰC, ĐIỂM ĐẾN & TRẢI NGHIỆM (CẢM XÚC) */}
        <div
          id="main-domain-bar"
          className={`main-domain-bar ${highlightZone === 'main-domain-bar' ? 'highlight-menu-zone' : ''}`}
        >
          <div className="horizon-container main-domain-inner">
            {/* Left: Admin Sidebar Toggle + Brand Logo */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
              {canShowSidebar && (
                <button
                  type="button"
                  className="sidebar-toggle-trigger"
                  onClick={onToggleSidebar}
                  title={tx(
                    isSidebarOpen ? 'Ẩn thanh menu quản trị (Ctrl+B)' : 'Mở thanh menu quản trị (Ctrl+B)',
                    isSidebarOpen ? 'Hide admin sidebar (Ctrl+B)' : 'Open admin sidebar (Ctrl+B)'
                  )}
                  aria-label={tx('Chuyển đổi thanh menu quản trị', 'Toggle admin sidebar')}
                >
                  {isSidebarOpen ? <PanelLeftClose size={18} /> : <Menu size={18} />}
                </button>
              )}

              <button
                type="button"
                className="horizon-brand-btn"
                onClick={() => {
                  setCurrentView('client');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              >
                <div className="horizon-brand-icon">
                  <Compass size={22} />
                </div>
                <div>
                  <div className="horizon-brand-title">TRAVEL WITH ME</div>
                  <div className="horizon-brand-sub">{tx('Lữ Hành & Trải Nghiệm', 'Travel & Experiences')}</div>
                </div>
              </button>
            </div>

            {/* Center Horizontal Navigation (Client Domains OR Compact Admin Bar) */}
            {currentView === 'admin' ? (
              <div className="admin-top-context-nav">
                <span className="admin-top-pill is-current">
                  <Shield size={14} />
                  <span>{tx('Kênh Điều Hành Enterprise', 'Enterprise Console')}</span>
                </span>
                {isAdmin && (
                  <button
                    type="button"
                    className="admin-top-pill admin-rbac-quick"
                    onClick={openRoleModal}
                  >
                    <Key size={13} />
                    <span>{tx('Phân quyền (RBAC)', 'RBAC Roles')}</span>
                  </button>
                )}
              </div>
            ) : (
            <nav className="main-domain-nav" aria-label={tx('Menu Điểm Đến Chính', 'Main Destinations Menu')}>
              {/* Domain 1: Du lịch Trong nước */}
              <div className="nav-item-group">
                <button
                  type="button"
                  className={`domain-link-trigger ${currentView === 'client' ? 'is-active' : ''}`}
                  onClick={() => triggerDestination('')}
                >
                  <span>{tx('Tour Trong nước', 'Vietnam Tours')}</span>
                  <ChevronDown size={14} style={{ color: '#64748b' }} />
                </button>
                <div className="nav-dropdown-panel domain-dropdown-3col">
                  <div>
                    <div className="domain-col-heading">{tx('Miền Bắc', 'Northern')}</div>
                    <ul className="mega-links-list">
                      <li><button type="button" className="mega-link-btn" onClick={() => triggerDestination('Hạ Long')}>{tx('Hạ Long - Cát Bà', 'Ha Long - Cat Ba')}</button></li>
                      <li><button type="button" className="mega-link-btn" onClick={() => triggerDestination('Sa Pa')}>{tx('Sa Pa - Fansipan', 'Sapa - Fansipan')}</button></li>
                      <li><button type="button" className="mega-link-btn" onClick={() => triggerDestination('Hà Giang')}>{tx('Hà Giang - Đồng Văn', 'Ha Giang Loop')}</button></li>
                      <li><button type="button" className="mega-link-btn" onClick={() => triggerDestination('Ninh Bình')}>{tx('Ninh Bình - Tràng An', 'Ninh Binh - Trang An')}</button></li>
                    </ul>
                  </div>
                  <div>
                    <div className="domain-col-heading">{tx('Miền Trung', 'Central')}</div>
                    <ul className="mega-links-list">
                      <li><button type="button" className="mega-link-btn" onClick={() => triggerDestination('Đà Nẵng')}>{tx('Đà Nẵng - Hội An - Huế', 'Da Nang - Hoi An - Hue')}</button></li>
                      <li><button type="button" className="mega-link-btn" onClick={() => triggerDestination('Quy Nhơn')}>{tx('Quy Nhơn - Phú Yên', 'Quy Nhon - Phu Yen')}</button></li>
                      <li><button type="button" className="mega-link-btn" onClick={() => triggerDestination('Nha Trang')}>{tx('Nha Trang - Vĩnh Hy', 'Nha Trang Bay')}</button></li>
                      <li><button type="button" className="mega-link-btn" onClick={() => triggerDestination('Đà Lạt')}>{tx('Đà Lạt - Tây Nguyên', 'Da Lat Highlands')}</button></li>
                    </ul>
                  </div>
                  <div>
                    <div className="domain-col-heading">{tx('Miền Nam & Đảo', 'South & Islands')}</div>
                    <ul className="mega-links-list">
                      <li><button type="button" className="mega-link-btn" onClick={() => triggerDestination('Phú Quốc')}>{tx('Đảo Ngọc Phú Quốc', 'Phu Quoc Island')}</button></li>
                      <li><button type="button" className="mega-link-btn" onClick={() => triggerDestination('Côn Đảo')}>{tx('Côn Đảo - Nghỉ dưỡng', 'Con Dao Sanctuary')}</button></li>
                      <li><button type="button" className="mega-link-btn" onClick={() => triggerDestination('Cần Thơ')}>{tx('Miền Tây Sông Nước', 'Mekong Delta')}</button></li>
                      <li><button type="button" className="mega-link-btn" onClick={() => triggerDestination('Mũi Né')}>{tx('Hồ Tràm - Mũi Né', 'Ho Tram - Mui Ne')}</button></li>
                    </ul>
                  </div>
                </div>
              </div>

              {/* Domain 2: Loại hình Trải nghiệm */}
              <div className="nav-item-group">
                <button type="button" className="domain-link-trigger">
                  <span>{tx('Trải nghiệm', 'Experiences')}</span>
                  <ChevronDown size={14} style={{ color: '#64748b' }} />
                </button>
                <div className="nav-dropdown-panel domain-exp-grid">
                  <div style={{ fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.09em', color: '#0d9488' }}>
                    {tx('Chọn chuyến đi theo cảm xúc', 'Explore By Travel Style')}
                  </div>
                  <div className="domain-exp-cards">
                    <button type="button" className="exp-card-btn" onClick={() => triggerCategory('Du lịch Nghỉ Dưỡng')}>
                      <img src="https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=120&q=80" alt="5-star Resort" />
                      <div>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700 }}>{tx('Nghỉ dưỡng 5 Sao', '5-Star Luxury')}</div>
                        <div style={{ fontSize: '0.68rem', color: '#64748b' }}>{tx('Du thuyền & Resort', 'Cruises & Resorts')}</div>
                      </div>
                    </button>
                    <button type="button" className="exp-card-btn" onClick={() => triggerCategory('Khám Phá & Trekking')}>
                      <img src="https://images.unsplash.com/photo-1551632811-561732d1e306?auto=format&fit=crop&w=120&q=80" alt="Trekking" />
                      <div>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700 }}>{tx('Trekking & Săn mây', 'Trekking & Peaks')}</div>
                        <div style={{ fontSize: '0.68rem', color: '#64748b' }}>{tx('Chinh phục Tây Bắc', 'Mountain Expeditions')}</div>
                      </div>
                    </button>
                    <button type="button" className="exp-card-btn" onClick={() => triggerCategory('Thiên Đường Biển Đảo')}>
                      <img src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=120&q=80" alt="Beach" />
                      <div>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700 }}>{tx('Thiên Đường Biển Đảo', 'Beach & Islands')}</div>
                        <div style={{ fontSize: '0.68rem', color: '#64748b' }}>{tx('Biển xanh cát trắng', 'Island Escapes')}</div>
                      </div>
                    </button>
                    <button type="button" className="exp-card-btn" onClick={() => triggerCategory('Văn Hóa & Di Sản')}>
                      <img src="https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=120&q=80" alt="Heritage" />
                      <div>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700 }}>{tx('Văn hóa & Di sản', 'Culture & Heritage')}</div>
                        <div style={{ fontSize: '0.68rem', color: '#64748b' }}>{tx('Ẩm thực & Phố cổ', 'Heritage & Culinary')}</div>
                      </div>
                    </button>
                  </div>
                </div>
              </div>

              {/* Domain 3: Ưu đãi & Flash Sale */}
              <div className="nav-item-group">
                <button
                  type="button"
                  className="domain-link-trigger"
                  onClick={() => onScrollToFlashSale?.()}
                >
                  <span>{tx('Ưu đãi', 'Deals')}</span>
                  <span className="domain-hot-badge">HOT</span>
                </button>
                <div className="nav-dropdown-panel" style={{ width: '240px' }}>
                  <div className="dropdown-list-box">
                    <button type="button" className="dropdown-row-btn" style={{ color: '#e11d48' }} onClick={() => onScrollToFlashSale?.()}>
                      <span>{tx('Flash Sale Giờ Vàng (-30%)', 'Flash Sale Deals (-30%)')}</span>
                    </button>
                    <button type="button" className="dropdown-row-btn" onClick={() => triggerDestination('')}>
                      <span>{tx('Mã WELCOME2026 (-10%)', 'Promo WELCOME2026 (-10%)')}</span>
                    </button>
                    <button type="button" className="dropdown-row-btn" onClick={() => onOpenCustomTour?.()}>
                      <span>{tx('Ưu đãi Đặt Nhóm / Đoàn', 'Group & Early Bird Offers')}</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Domain 4: Nhật ký hành trình (Community) */}
              <button
                type="button"
                className={`domain-link-trigger ${currentView === 'community' ? 'is-active' : ''}`}
                onClick={() => setCurrentView(currentView === 'community' ? 'client' : 'community')}
              >
                <span>{tx('Nhật ký', 'Stories')}</span>
              </button>

              {/* Domain 5: Chuyến đi của tôi */}
              <button
                type="button"
                className="domain-link-trigger"
                onClick={openMyTrips}
              >
                <span>{tx('Chuyến đi', 'My Trips')}</span>
                {bookingsCount > 0 && <span className="nav-pill-count">{bookingsCount}</span>}
              </button>
            </nav>
            )}

            {/* Right Controls: Quick Search, Bell, Wishlist, Admin Toggle, Profile, Auth, Mobile Menu */}
            <div className="main-actions-right">
              <button
                type="button"
                className="horizon-circle-btn"
                onClick={() => onOpenSearchModal?.()}
                title={tx('Tìm kiếm điểm đến nhanh', 'Quick destination search')}
                aria-label={tx('Tìm điểm đến', 'Search destinations')}
              >
                <Search size={17} />
              </button>

              <button
                type="button"
                className="horizon-circle-btn"
                onClick={onOpenNotifications}
                title={tx('Trung tâm thông báo đa kênh', 'Notifications Center')}
                aria-label={t('notifications')}
              >
                <Bell size={17} className={unreadNotificationsCount > 0 ? 'bell-ringing' : ''} />
                {unreadNotificationsCount > 0 && (
                  <span className="badge-bubble badge-bubble-danger">
                    {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                className="horizon-circle-btn hidden-mobile"
                onClick={openWishlist}
                title={t('wishlist')}
                aria-label={t('wishlist')}
              >
                <Heart size={17} className={wishlistCount > 0 ? 'heart-active' : ''} />
                {wishlistCount > 0 && <span className="badge-bubble">{wishlistCount}</span>}
              </button>

              {canAccessAdmin && (
                <button
                  type="button"
                  className={`mode-toggle-btn hidden-mobile ${currentView === 'admin' ? 'admin-active' : ''}`}
                  onClick={handleToggleView}
                  title={tx('Chuyển đổi giữa Khách hàng và Quản trị', 'Switch Client / Admin Portal')}
                >
                  {currentView !== 'admin' ? (
                    <>
                      <Shield size={15} />
                      <span>{t('adminPortal')}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles size={15} />
                      <span>{t('clientPortal')}</span>
                    </>
                  )}
                </button>
              )}

              {authUser ? (
                <div className="nav-auth-logged-in">
                  <div
                    className={`user-profile-btn ${!isAdmin ? 'cursor-default' : ''}`}
                    onClick={isAdmin ? openRoleModal : undefined}
                    title={
                      isAdmin
                        ? tx('Tài khoản Admin · Nhấp để phân quyền tài khoản (RBAC)', 'Admin Account · Click to manage RBAC Roles')
                        : `${tx('Tài khoản:', 'Account:')} ${displayName}`
                    }
                  >
                    <div className="user-avatar">
                      {authUser.avatar ? (
                        <img src={authUser.avatar} alt="Avatar" className="user-avatar-img" />
                      ) : (
                        <BadgeIcon size={16} />
                      )}
                    </div>
                    <div className="user-meta hidden-mobile">
                      <span className="user-name">{displayName}</span>
                      <div className="user-sub-pills">
                        <span className="user-elo-pill" title={tx(`Uy tín: ${eloScore} Elo`, `Reputation: ${eloScore} Elo`)}>
                          <Award size={10} />
                          <span>{eloScore} Elo</span>
                        </span>
                        <span className={`user-role-pill ${badgeInfo.className}`}>{badgeInfo.text}</span>
                      </div>
                    </div>
                    {isAdmin && <Key size={13} className="key-icon-hint text-amber-500 hidden-mobile" />}
                  </div>

                  <button
                    type="button"
                    className="btn-auth-logout hidden-mobile"
                    onClick={onLogout}
                    title={t('logout')}
                  >
                    <LogOut size={15} />
                    <span className="logout-text">{t('logout')}</span>
                  </button>
                </div>
              ) : (
                <button type="button" className="btn-auth-login" onClick={openAuth}>
                  <LogIn size={15} />
                  <span>{t('login')}</span>
                </button>
              )}

              <button
                type="button"
                className="horizon-mobile-menu-btn"
                onClick={() => setMobileDrawerOpen(true)}
                aria-label={tx('Mở menu', 'Open menu')}
              >
                <Menu size={18} />
                <span>Menu</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* MOBILE RESPONSIVE 2-TAB DRAWER */}
      {mobileDrawerOpen && (
        <div className="mobile-drawer-overlay">
          <div className="mobile-drawer-backdrop" onClick={() => setMobileDrawerOpen(false)} />
          <div className="mobile-drawer-panel animate-fade-in">
            <div className="mobile-drawer-header">
              <div>
                <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.05rem' }}>TRAVEL WITH ME</div>
                <div style={{ fontSize: '0.68rem', opacity: 0.78 }}>{tx('Menu Điều Hướng Kép', 'Dual Navigation UX')}</div>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                style={{ background: 'rgba(255,255,255,0.12)', border: 'none', color: '#fff', borderRadius: '8px', padding: '6px', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>

            <div className="mobile-drawer-tabs">
              <button
                type="button"
                className={`mobile-drawer-tab ${mobileTab === 'domain' ? 'active-domain' : ''}`}
                onClick={() => setMobileTab('domain')}
              >
                {tx('1. Điểm Đến & Tour', '1. Destinations & Tours')}
              </button>
              <button
                type="button"
                className={`mobile-drawer-tab ${mobileTab === 'func' ? 'active-func' : ''}`}
                onClick={() => setMobileTab('func')}
              >
                {tx('2. Dịch Vụ & Tiện Ích', '2. Services & Tools')}
              </button>
            </div>

            <div className="mobile-drawer-body">
              {mobileTab === 'domain' ? (
                <>
                  <div style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', color: '#0d9488' }}>
                    {tx('Menu Chính — Cảm hứng & Điểm đến', 'Main Menu — Inspirations & Routes')}
                  </div>
                  <button type="button" className="dropdown-row-btn" onClick={() => { setMobileDrawerOpen(false); setCurrentView('client'); }}>
                    <span>🧭 {t('exploreTours')}</span>
                  </button>
                  <button type="button" className="dropdown-row-btn" onClick={() => { setMobileDrawerOpen(false); setCurrentView('community'); }}>
                    <span>📖 {t('community')}</span>
                  </button>
                  <button type="button" className="dropdown-row-btn" onClick={() => { setMobileDrawerOpen(false); openMyTrips?.(); }}>
                    <span>🎒 {t('myTrips')} ({bookingsCount})</span>
                  </button>
                  <button type="button" className="dropdown-row-btn" onClick={() => { setMobileDrawerOpen(false); openWishlist?.(); }}>
                    <span>❤️ {t('wishlist')} ({wishlistCount})</span>
                  </button>

                  <div style={{ borderTop: '1px solid #eff4f8', paddingTop: '10px', fontSize: '0.74rem', fontWeight: 800, color: '#0a1f5c' }}>
                    {tx('Điểm đến nổi bật:', 'Popular Destinations:')}
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {['Phú Quốc', 'Hạ Long', 'Đà Nẵng', 'Sa Pa', 'Đà Lạt', 'Hà Giang', 'Ninh Bình'].map((d) => (
                      <button
                        key={d}
                        type="button"
                        className="quick-filter-pill"
                        onClick={() => triggerDestination(d)}
                      >
                        {translateCity(d)}
                      </button>
                    ))}
                  </div>
                </>
              ) : (
                <>
                  <div style={{ fontSize: '0.68rem', fontWeight: 800, textTransform: 'uppercase', color: '#0a1f5c' }}>
                    {tx('Menu Phụ — Dịch vụ Lẻ & Công cụ', 'Utility Menu — Services & Tools')}
                  </div>
                  <button
                    type="button"
                    className="horizon-search-submit"
                    style={{ background: 'var(--horizon-teal)' }}
                    onClick={() => { setMobileDrawerOpen(false); onOpenCustomTour?.(); }}
                  >
                    <Sparkles size={16} />
                    <span>{tx('Thiết kế Tour riêng', 'Design Custom Tour')}</span>
                  </button>
                  <button
                    type="button"
                    className="horizon-search-submit"
                    onClick={() => { setMobileDrawerOpen(false); onOpenBookingLookup?.(); }}
                  >
                    <Ticket size={16} />
                    <span>{tx('Tra cứu Mã Booking', 'Lookup Booking Code')}</span>
                  </button>
                  {canAccessAdmin && (
                    <button
                      type="button"
                      className="dropdown-row-btn"
                      onClick={() => { setMobileDrawerOpen(false); handleToggleView(); }}
                    >
                      <span>🛡️ {currentView === 'admin' ? t('clientPortal') : t('adminPortal')}</span>
                    </button>
                  )}
                  {isAdmin && (
                    <button
                      type="button"
                      className="dropdown-row-btn"
                      onClick={() => { setMobileDrawerOpen(false); openRoleModal?.(); }}
                    >
                      <span>🔑 {tx('Phân quyền tài khoản (RBAC)', 'Role Assignment (RBAC)')}</span>
                    </button>
                  )}
                  {authUser && (
                    <button
                      type="button"
                      className="dropdown-row-btn"
                      style={{ color: '#e11d48' }}
                      onClick={() => { setMobileDrawerOpen(false); onLogout?.(); }}
                    >
                      <span><LogOut size={14} style={{ display: 'inline', marginRight: '6px' }} />{t('logout')}</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
