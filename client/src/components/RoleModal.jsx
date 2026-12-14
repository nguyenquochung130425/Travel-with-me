import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Shield, X, Check, Lock, User, Briefcase, Crown,
  AlertCircle, Search, RefreshCw, ShieldCheck
} from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

const ROLE_OPTIONS = ['USER', 'STAFF', 'SUPER_ADMIN'];

export function RoleModal({ isOpen, onClose, currentUser, onNotify }) {
  const { language } = useLocale();
  const isEn = language === 'en';

  const currentRole = String(currentUser?.role || '').toUpperCase();
  const isAdmin = currentRole === 'SUPER_ADMIN' || currentRole === 'ADMIN';
  const currentAdminId = currentUser?.userId ?? currentUser?.id ?? null;

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const loadUsers = useCallback(async () => {
    if (!isOpen || !isAdmin) return;
    const token = localStorage.getItem('twm_token') || '';
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/admin/users', {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      const json = await res.json();
      if (res.ok && json.success && Array.isArray(json.data)) {
        setUsers(json.data);
      } else {
        setErrorMsg(
          json.message ||
            (isEn ? 'Unable to load account list from SQL Server.' : 'Không thể tải danh sách tài khoản từ SQL Server.')
        );
      }
    } catch {
      setErrorMsg(isEn ? 'Connection error while loading accounts.' : 'Lỗi kết nối khi tải danh sách tài khoản.');
    } finally {
      setLoading(false);
    }
  }, [isOpen, isAdmin, isEn]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !isAdmin) return undefined;
    let active = true;
    const token = localStorage.getItem('twm_token') || '';
    fetch('/api/admin/users', {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    })
      .then((r) => r.json())
      .then((json) => {
        if (!active) return;
        if (json.success && Array.isArray(json.data)) {
          setUsers(json.data);
          setErrorMsg('');
        } else {
          setErrorMsg(
            json.message ||
              (isEn ? 'Unable to load account list from SQL Server.' : 'Không thể tải danh sách tài khoản từ SQL Server.')
          );
        }
      })
      .catch(() => {
        if (active) {
          setErrorMsg(isEn ? 'Connection error while loading accounts.' : 'Lỗi kết nối khi tải danh sách tài khoản.');
        }
      });
    return () => {
      active = false;
    };
  }, [isOpen, isAdmin, isEn]);

  const handleAssignRole = async (targetUser, nextRole) => {
    if (!isAdmin) return;
    if (String(targetUser.userId) === String(currentAdminId)) {
      const msg = isEn
        ? 'Admins cannot modify their own role. You may only assign roles to other accounts.'
        : 'Tài khoản Admin không thể tự thay đổi vai trò của chính mình. Chỉ được phân quyền cho tài khoản khác!';
      setErrorMsg(msg);
      if (onNotify) onNotify(msg);
      return;
    }
    if (String(targetUser.role).toUpperCase() === nextRole) return;

    const token = localStorage.getItem('twm_token') || '';
    setUpdatingId(targetUser.userId);
    setErrorMsg('');
    try {
      const res = await fetch(`/api/admin/users/${targetUser.userId}/role`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ role: nextRole })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        setUsers((prev) =>
          prev.map((u) => (String(u.userId) === String(targetUser.userId) ? { ...u, role: nextRole } : u))
        );
        const successText = isEn
          ? `Updated role for "${targetUser.fullName}" to ${nextRole} in SQL Server.`
          : json.message || `Đã phân quyền tài khoản "${targetUser.fullName}" thành ${nextRole}.`;
        if (onNotify) onNotify(successText);
      } else {
        const errText =
          json.message || (isEn ? 'Unable to update user role.' : 'Không thể cập nhật vai trò người dùng.');
        setErrorMsg(errText);
        if (onNotify) onNotify(errText);
      }
    } catch {
      const connErr = isEn ? 'Connection error while assigning role.' : 'Lỗi kết nối khi phân quyền tài khoản.';
      setErrorMsg(connErr);
      if (onNotify) onNotify(connErr);
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        String(u.fullName || '').toLowerCase().includes(q) ||
        String(u.email || '').toLowerCase().includes(q) ||
        String(u.role || '').toLowerCase().includes(q)
    );
  }, [users, searchTerm]);

  const roleMeta = useCallback(
    (roleCode) => {
      const normalized = String(roleCode || 'USER').toUpperCase();
      if (normalized === 'SUPER_ADMIN' || normalized === 'ADMIN') {
        return {
          code: 'SUPER_ADMIN',
          label: isEn ? 'System Admin (SUPER_ADMIN)' : 'Quản trị viên (SUPER_ADMIN)',
          short: 'SUPER_ADMIN',
          badgeClass: 'badge-admin',
          icon: Crown
        };
      }
      if (normalized === 'STAFF') {
        return {
          code: 'STAFF',
          label: isEn ? 'Operations Staff (STAFF)' : 'Nhân viên vận hành (STAFF)',
          short: 'STAFF',
          badgeClass: 'badge-staff',
          icon: Briefcase
        };
      }
      return {
        code: 'USER',
        label: isEn ? 'Customer (USER)' : 'Khách hàng (USER)',
        short: 'USER',
        badgeClass: 'badge-user',
        icon: User
      };
    },
    [isEn]
  );

  const permissions = useMemo(
    () => [
      {
        feature: isEn ? 'Browse tours, search & calculate dynamic price' : 'Khám phá tour, lọc giá & tính giá động',
        user: true,
        staff: true,
        admin: true
      },
      {
        feature: isEn ? 'Book tours online & pay via VietQR' : 'Đặt chỗ online & Thanh toán VietQR',
        user: true,
        staff: true,
        admin: true
      },
      {
        feature: isEn ? 'View personal E-Tickets (QR) & Trip history' : 'Xem vé điện tử QR & Lịch sử chuyến đi',
        user: true,
        staff: true,
        admin: true
      },
      {
        feature: isEn ? 'Access Admin Portal Dashboard & Operations' : 'Truy cập Kênh Quản trị & Điều phối đơn',
        user: false,
        staff: true,
        admin: true
      },
      {
        feature: isEn ? 'Check-in QR tickets, reconcile payments & confirm bookings' : 'Soát vé QR, đối soát thanh toán & duyệt đơn',
        user: false,
        staff: true,
        admin: true
      },
      {
        feature: isEn ? 'Create / Edit / Delete tours, pricing & coupons' : 'Thêm / Sửa / Xóa Tour, giá & mã giảm giá',
        user: false,
        staff: false,
        admin: true
      },
      {
        feature: isEn ? 'Assign roles to other accounts (RBAC)' : 'Phân quyền vai trò cho các tài khoản khác (RBAC)',
        user: false,
        staff: false,
        admin: true
      }
    ],
    [isEn]
  );

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-dialog role-modal-dialog animate-scale-up"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '940px', width: '95vw' }}
      >
        <div className="role-modal-header">
          <div className="role-modal-title-group">
            <div className="role-modal-icon-badge">
              <Shield size={20} />
            </div>
            <div>
              <h3 className="role-modal-title">
                {isEn
                  ? 'Role-Based Access Control & Role Assignment (RBAC)'
                  : 'Phân Quyền & Quản Lý Vai Trò (RBAC)'}
              </h3>
              <p className="role-modal-subtitle">
                {isEn ? (
                  <>
                    Synchronized with Microsoft SQL Server • Tables <code className="code-pill">dbo.roles</code> &amp; <code className="code-pill">dbo.users</code>
                  </>
                ) : (
                  <>
                    Đồng bộ trực tiếp Microsoft SQL Server • Bảng <code className="code-pill">dbo.roles</code> &amp; <code className="code-pill">dbo.users</code>
                  </>
                )}
              </p>
            </div>
          </div>
          <button type="button" className="btn-close-modal" onClick={onClose} aria-label={isEn ? 'Close' : 'Đóng'}>
            <X size={20} />
          </button>
        </div>

        <div className="role-modal-body">
          {!isAdmin ? (
            <div
              className="error-alert-box"
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                padding: '18px',
                borderRadius: '14px',
                marginBottom: '18px'
              }}
            >
              <Lock size={20} style={{ flexShrink: 0, marginTop: '2px' }} />
              <div>
                <h4 style={{ margin: '0 0 4px', fontSize: '0.95rem', fontWeight: 700 }}>
                  {isEn ? 'Admin Privileges Required' : 'Yêu Cầu Quyền Quản Trị Viên (Admin)'}
                </h4>
                <p style={{ margin: 0, fontSize: '0.86rem' }}>
                  {isEn
                    ? 'Only authenticated Admin accounts (SUPER_ADMIN) can view system accounts and assign roles to other users.'
                    : 'Chỉ tài khoản Quản trị viên (Admin / SUPER_ADMIN) đã đăng nhập mới có quyền xem và phân quyền cho các tài khoản khác trong hệ thống.'}
                </p>
              </div>
            </div>
          ) : (
            <div className="role-switcher-section">
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                  marginBottom: '12px'
                }}
              >
                <div>
                  <h4 className="section-label-sm" style={{ margin: 0 }}>
                    {isEn
                      ? 'Assign roles for other accounts (Admin cannot modify their own role):'
                      : 'Phân quyền cho các tài khoản khác (Admin không tự thay đổi vai trò của chính mình):'}
                  </h4>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: '#f8fafc',
                      border: '1px solid #cbd5e1',
                      borderRadius: '9999px',
                      padding: '5px 12px'
                    }}
                  >
                    <Search size={14} className="text-slate-400" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder={isEn ? 'Search name or email...' : 'Tìm tên hoặc email...'}
                      style={{
                        border: 'none',
                        outline: 'none',
                        background: 'transparent',
                        fontSize: '0.82rem',
                        width: '170px'
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={loadUsers}
                    disabled={loading}
                    style={{
                      padding: '6px 12px',
                      fontSize: '0.8rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      borderRadius: '9999px'
                    }}
                  >
                    <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
                    {isEn ? 'Refresh' : 'Làm mới'}
                  </button>
                </div>
              </div>

              {errorMsg && (
                <div className="error-alert-box" style={{ marginBottom: '12px' }}>
                  <AlertCircle size={16} />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div
                className="rbac-table-card"
                style={{
                  overflowX: 'auto',
                  marginBottom: '6px'
                }}
              >
                <table className="rbac-table rbac-users-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>{isEn ? 'Account Holder' : 'Tài Khoản'}</th>
                      <th>Email</th>
                      <th>{isEn ? 'Current Role' : 'Vai Trò Hiện Tại'}</th>
                      <th>{isEn ? 'Assign Role' : 'Phân Quyền Tài Khoản'}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.length === 0 ? (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>
                          {loading
                            ? (isEn ? 'Loading accounts from SQL Server...' : 'Đang tải danh sách tài khoản từ SQL Server...')
                            : (isEn ? 'No matching accounts found.' : 'Không tìm thấy tài khoản phù hợp.')}
                        </td>
                      </tr>
                    ) : (
                      filteredUsers.map((u) => {
                        const isSelf = String(u.userId) === String(currentAdminId);
                        const meta = roleMeta(u.role);
                        const RoleIcon = meta.icon;
                        return (
                          <tr
                            key={u.userId}
                            style={isSelf ? { background: 'rgba(139, 92, 246, 0.06)' } : undefined}
                          >
                            <td>
                              <strong>#{u.userId}</strong>
                            </td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <RoleIcon size={15} />
                                <div>
                                  <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>
                                    {isEn && u.fullName === 'Quản Trị Viên Hệ Thống' ? 'System Administrator' : u.fullName}
                                  </div>
                                  {isSelf && (
                                    <span style={{ fontSize: '0.72rem', color: '#6d28d9', fontWeight: 600 }}>
                                      {isEn ? 'Signed-in Admin' : 'Tài khoản Admin đang đăng nhập'}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td style={{ fontSize: '0.83rem', color: '#475569' }}>{u.email}</td>
                            <td>
                              <span className={`role-badge ${meta.badgeClass}`}>{meta.short}</span>
                            </td>
                            <td>
                              {isSelf ? (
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
                                  {isEn ? 'Current Admin (Locked)' : 'Admin hiện tại (Không tự đổi)'}
                                </span>
                              ) : (
                                <select
                                  className="status-select"
                                  aria-label={`${isEn ? 'Assign role for' : 'Phân quyền cho'} ${u.email}`}
                                  value={String(u.role || 'USER').toUpperCase() === 'ADMIN' ? 'SUPER_ADMIN' : String(u.role || 'USER').toUpperCase()}
                                  disabled={updatingId === u.userId}
                                  onChange={(e) => handleAssignRole(u, e.target.value)}
                                >
                                  {ROLE_OPTIONS.map((opt) => (
                                    <option key={opt} value={opt}>
                                      {roleMeta(opt).label}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Detailed RBAC Permission Matrix */}
          <div className="rbac-matrix-section">
            <h4 className="section-label-sm" style={{ margin: '0 0 10px' }}>
              {isEn ? 'Detailed Role Permissions Matrix (RBAC Matrix):' : 'Ma trận phân quyền chi tiết giữa các cấp độ (RBAC Matrix):'}
            </h4>
            <div className="rbac-table-card" style={{ overflowX: 'auto' }}>
              <table className="rbac-table">
                <thead>
                  <tr>
                    <th>{isEn ? 'System Capability' : 'Chức Năng Hệ Thống'}</th>
                    <th style={{ textAlign: 'center' }}>{isEn ? 'CUSTOMER' : 'KHÁCH HÀNG'}</th>
                    <th style={{ textAlign: 'center' }}>{isEn ? 'STAFF' : 'NHÂN VIÊN'}</th>
                    <th style={{ textAlign: 'center' }}>{isEn ? 'ADMIN' : 'QUẢN TRỊ'}</th>
                  </tr>
                </thead>
                <tbody>
                  {permissions.map((perm) => (
                    <tr key={perm.feature}>
                      <td className="feature-name-col">{perm.feature}</td>
                      <td style={{ textAlign: 'center' }}>
                        {perm.user ? (
                          <Check size={16} color="#10b981" style={{ display: 'inline-block', verticalAlign: 'middle' }} />
                        ) : (
                          <Lock size={14} color="#cbd5e1" style={{ display: 'inline-block', verticalAlign: 'middle' }} />
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {perm.staff ? (
                          <Check size={16} color="#0284c7" style={{ display: 'inline-block', verticalAlign: 'middle' }} />
                        ) : (
                          <Lock size={14} color="#cbd5e1" style={{ display: 'inline-block', verticalAlign: 'middle' }} />
                        )}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {perm.admin ? (
                          <Check size={16} color="#7e22ce" style={{ display: 'inline-block', verticalAlign: 'middle' }} />
                        ) : (
                          <Lock size={14} color="#cbd5e1" style={{ display: 'inline-block', verticalAlign: 'middle' }} />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="role-modal-footer">
          <div className="role-modal-footer-note">
            {isEn ? (
              <>
                💡 Role updates are enforced by backend JWT + <code className="code-pill">requireAdmin</code> and stored in SQL Server <code className="code-pill">TravelWithMe</code>.
              </>
            ) : (
              <>
                💡 Mọi thay đổi phân quyền được bảo vệ bởi JWT + <code className="code-pill">requireAdmin</code> và lưu trực tiếp vào SQL Server <code className="code-pill">TravelWithMe</code>.
              </>
            )}
          </div>
          <button type="button" className="btn-modal-dismiss" onClick={onClose}>
            {isEn ? 'Close Window' : 'Đóng cửa sổ'}
          </button>
        </div>
      </div>
    </div>
  );
}
