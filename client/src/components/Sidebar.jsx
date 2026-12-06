import React from 'react';
import {
  Compass, Heart, Briefcase, Shield, Crown, Key,
  LogOut, Award, ChevronLeft, ChevronRight, Bell, BookOpen
} from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

export function Sidebar({
  isOpen,
  onToggle,
  onClose,
  currentView,
  setCurrentView,
  wishlistCount,
  bookingsCount = 0,
  openMyTrips,
  openWishlist,
  authUser,
  openRoleModal,
  onLogout,
  onOpenNotifications,
  unreadNotificationsCount = 0
}) {
  const { t } = useLocale();

  // Menu bên trái CHỈ hiển thị khi tài khoản Admin đã đăng nhập
  const isAuthenticatedAdmin = Boolean(
    authUser && (authUser.role === 'SUPER_ADMIN' || authUser.role === 'ADMIN')
  );
  if (!isAuthenticatedAdmin) {
    return null;
  }

  const displayName =
    authUser.fullName?.trim() || authUser.email?.split('@')[0] || 'Quản trị viên';
  const eloScore = authUser.elo ?? 1000;

  const handleNavClick = (action) => {
    if (action) action();
    if (window.innerWidth < 1024 && onClose) {
      onClose();
    }
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div className="sidebar-backdrop-overlay" onClick={onClose} aria-hidden="true" />
      )}

      {/* Admin Left Sidebar Element */}
      <aside className={`app-sidebar ${isOpen ? 'sidebar-open' : 'sidebar-closed'}`} aria-label="Menu quản trị bên trái">
        {/* Sidebar Header */}
        <div className="sidebar-header">
          <div
            className="sidebar-brand"
            onClick={() => handleNavClick(() => setCurrentView('admin'))}
          >
            <div className="sidebar-logo-box">
              <Compass className="animate-spin-slow" size={24} />
            </div>
            {isOpen && (
              <div className="sidebar-brand-text">
                <span className="sidebar-title">
                  TRAVEL <span className="highlight">ADMIN</span>
                </span>
                <span className="sidebar-subtitle">Bảng Điều Khiển Quản Trị</span>
              </div>
            )}
          </div>

          <button
            type="button"
            className="sidebar-toggle-btn"
            onClick={onToggle}
            title={isOpen ? 'Thu gọn menu (Ẩn)' : 'Mở rộng menu'}
            aria-label={isOpen ? 'Thu gọn menu' : 'Mở rộng menu'}
          >
            {isOpen ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
          </button>
        </div>

        {/* Navigation Menu List */}
        <div className="sidebar-content">
          <div className="sidebar-section-label admin-label">
            {isOpen ? <span>QUẢN TRỊ HỆ THỐNG</span> : <span>ADM</span>}
          </div>

          <nav className="sidebar-nav">
            {/* 1. Kênh Quản Trị */}
            <button
              type="button"
              className={`sidebar-nav-item admin-item ${currentView === 'admin' ? 'active' : ''}`}
              onClick={() => handleNavClick(() => setCurrentView('admin'))}
              title="Kênh Quản Trị"
            >
              <div className="nav-item-icon">
                <Shield size={20} />
              </div>
              {isOpen && (
                <>
                  <span className="nav-item-text">{t('adminPortal')}</span>
                  <span className="nav-item-badge purple">Portal</span>
                </>
              )}
            </button>

            {/* 2. Phân Quyền RBAC */}
            <button
              type="button"
              className="sidebar-nav-item"
              onClick={() => handleNavClick(openRoleModal)}
              title="Ma trận Phân Quyền (RBAC)"
            >
              <div className="nav-item-icon text-amber">
                <Key size={20} />
              </div>
              {isOpen && <span className="nav-item-text">Phân Quyền (RBAC)</span>}
            </button>

            <div className="sidebar-section-label">
              {isOpen ? <span>CỔNG KHÁCH HÀNG</span> : <span>•••</span>}
            </div>

            {/* 3. Khám Phá Tour */}
            <button
              type="button"
              className={`sidebar-nav-item ${currentView === 'client' ? 'active' : ''}`}
              onClick={() => handleNavClick(() => setCurrentView('client'))}
              title={t('exploreTours')}
            >
              <div className="nav-item-icon">
                <Compass size={20} />
              </div>
              {isOpen && <span className="nav-item-text">{t('exploreTours')}</span>}
            </button>

            {/* 4. Chuyến Đi Của Tôi */}
            <button
              type="button"
              className="sidebar-nav-item highlight-item"
              onClick={() => handleNavClick(openMyTrips)}
              title={t('myTrips')}
            >
              <div className="nav-item-icon text-orange">
                <Briefcase size={20} />
              </div>
              {isOpen && (
                <>
                  <span className="nav-item-text">{t('myTrips')}</span>
                  {bookingsCount > 0 && (
                    <span className="nav-item-badge blue">{bookingsCount}</span>
                  )}
                </>
              )}
            </button>

            {/* 5. Tour Yêu Thích */}
            <button
              type="button"
              className="sidebar-nav-item"
              onClick={() => handleNavClick(openWishlist)}
              title={t('wishlist')}
            >
              <div className="nav-item-icon text-rose">
                <Heart size={20} className={wishlistCount > 0 ? 'heart-active' : ''} />
              </div>
              {isOpen && (
                <>
                  <span className="nav-item-text">{t('wishlist')}</span>
                  {wishlistCount > 0 && (
                    <span className="nav-item-badge rose">{wishlistCount}</span>
                  )}
                </>
              )}
            </button>

            {/* 6. Cộng Đồng Du Lịch */}
            <button
              type="button"
              className={`sidebar-nav-item ${currentView === 'community' ? 'active' : ''}`}
              onClick={() => handleNavClick(() => setCurrentView('community'))}
              title={t('community')}
            >
              <div className="nav-item-icon text-cyan">
                <BookOpen size={20} />
              </div>
              {isOpen && (
                <>
                  <span className="nav-item-text">{t('community')}</span>
                  <span className="nav-item-tag hot">UGC</span>
                </>
              )}
            </button>

            {/* 7. Trung Tâm Thông Báo */}
            <button
              type="button"
              className="sidebar-nav-item"
              onClick={() => handleNavClick(onOpenNotifications)}
              title={t('notifications')}
            >
              <div className="nav-item-icon text-amber">
                <Bell size={20} className={unreadNotificationsCount > 0 ? 'bell-ringing' : ''} />
              </div>
              {isOpen && (
                <>
                  <span className="nav-item-text">{t('notifications')}</span>
                  {unreadNotificationsCount > 0 && (
                    <span className="nav-item-badge rose">{unreadNotificationsCount}</span>
                  )}
                </>
              )}
            </button>
          </nav>
        </div>

        {/* Sidebar Footer Admin Profile */}
        <div className="sidebar-footer">
          <div className="sidebar-user-card">
            <div
              className="sidebar-user-avatar-wrap cursor-pointer"
              onClick={openRoleModal}
              title="Quản lý phân quyền vai trò (RBAC)"
            >
              <div className="sidebar-user-avatar">
                {authUser.avatar ? (
                  <img src={authUser.avatar} alt="Avatar" className="user-avatar-img" />
                ) : (
                  <Crown size={18} />
                )}
              </div>
              {isOpen && (
                <div className="sidebar-user-info">
                  <span className="sidebar-user-name">{displayName}</span>
                  <div className="sidebar-user-pills">
                    <span className="user-elo-pill">
                      <Award size={10} />
                      <span>{eloScore}</span>
                    </span>
                    <span className="user-role-pill badge-admin">Admin</span>
                  </div>
                </div>
              )}
            </div>

            {isOpen && (
              <button
                type="button"
                className="sidebar-logout-btn"
                onClick={onLogout}
                title="Đăng xuất"
                aria-label="Đăng xuất"
              >
                <LogOut size={16} />
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
