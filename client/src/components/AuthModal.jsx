import React, { useState, useEffect } from 'react';
import { X, Mail, Lock, User, Eye, EyeOff, Loader2, CheckCircle, ArrowLeft } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';
import './AuthModal.css';

const API = (() => {
  const base = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
  return base ? `${base}/api/auth` : '/api/auth';
})();

async function authFetch(path, options) {
  const res = await fetch(`${API}${path}`, options);
  if (res.status === 502 || res.status === 504) {
    return fetch(`http://127.0.0.1:5000/api/auth${path}`, options);
  }
  return res;
}

// ─── View enum ────────────────────────────────────────────────────────────────
const VIEW = { LOGIN: 'login', REGISTER: 'register', FORGOT: 'forgot', RESET: 'reset', DONE: 'done' };

// ─── Helpers ──────────────────────────────────────────────────────────────────
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function validatePw(pw) {
  return typeof pw === 'string' && pw.trim().length >= 6;
}

async function readApiResponse(response) {
  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`Máy chủ trả về dữ liệu không hợp lệ (HTTP ${response.status}). Vui lòng thử lại sau.`);
  }
  if (!data) {
    throw new Error(`Máy chủ không trả nội dung (HTTP ${response.status}). Vui lòng thử lại sau.`);
  }
  return data;
}

// ─── Shared Sub-components (defined outside to avoid re-mounting on keystrokes) ─
function Field({ icon: Icon, type = 'text', placeholder, value, onChange, right, autoComplete = 'on' }) {
  return (
    <div className="auth-field">
      {Icon && <Icon size={16} className="auth-field-icon" />}
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="auth-field-input"
        autoComplete={autoComplete}
      />
      {right}
    </div>
  );
}

function PwToggle({ showPw, onToggle }) {
  return (
    <button type="button" className="auth-pw-toggle" onClick={onToggle} tabIndex={-1}>
      {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
    </button>
  );
}

function BtnPrimary({ loading, children }) {
  return (
    <button type="submit" className="auth-btn-primary" disabled={loading}>
      {loading ? <Loader2 size={16} className="auth-spin" /> : null}
      {children}
    </button>
  );
}

export function AuthModal({ isOpen, initialView = VIEW.LOGIN, onClose, onLoginSuccess }) {
  const { tx } = useLocale();
  const [view, setView] = useState(initialView);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPw, setShowPw] = useState(false);

  // Form fields
  const [form, setForm] = useState({
    fullName: '', email: '', password: '', confirmPassword: '',
    newPassword: '', confirmNew: '', token: ''
  });

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const set = (k, v) => { setForm((p) => ({ ...p, [k]: v })); setError(''); };
  const resetState = (v) => { setView(v); setError(''); setSuccess(''); setLoading(false); setShowPw(false); };

  // ── Login ──────────────────────────────────────────────────────────────────
  async function handleLogin(e) {
    e.preventDefault();
    if (!form.email || !form.password) return setError(tx('Vui lòng nhập email và mật khẩu', 'Please enter your email and password'));
    setLoading(true); setError('');
    try {
      const r = await authFetch('/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, password: form.password })
      });
      const data = await readApiResponse(r);
      if (!data.success) throw new Error(data.message);
      localStorage.setItem('twm_token', data.data.token);
      localStorage.setItem('twm_user', JSON.stringify(data.data));
      onLoginSuccess(data.data);
      onClose();
    } catch (err) {
      setError(err.message || tx('Đăng nhập thất bại. Vui lòng thử lại.', 'Sign in failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  }

  // ── Register ───────────────────────────────────────────────────────────────
  async function handleRegister(e) {
    e.preventDefault();
    if (!form.fullName.trim()) return setError(tx('Vui lòng nhập họ và tên', 'Please enter your full name'));
    if (!emailRe.test(form.email)) return setError(tx('Email không đúng định dạng', 'Invalid email address'));
    if (!validatePw(form.password)) return setError(tx('Mật khẩu tối thiểu 6 ký tự', 'Password must be at least 6 characters'));
    if (form.password !== form.confirmPassword) return setError(tx('Mật khẩu xác nhận không khớp', 'Passwords do not match'));
    setLoading(true); setError('');
    try {
      const r = await authFetch('/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName: form.fullName, email: form.email, password: form.password })
      });
      const data = await readApiResponse(r);
      if (!data.success) throw new Error(data.message);
      localStorage.setItem('twm_token', data.data.token);
      localStorage.setItem('twm_user', JSON.stringify(data.data));
      onLoginSuccess(data.data);
      onClose();
    } catch (err) {
      setError(err.message || tx('Đăng ký thất bại. Vui lòng thử lại.', 'Registration failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  }

  // ── Forgot password ────────────────────────────────────────────────────────
  async function handleForgot(e) {
    e.preventDefault();
    if (!emailRe.test(form.email)) return setError(tx('Email không đúng định dạng', 'Invalid email address'));
    setLoading(true); setError(''); setSuccess('');
    try {
      const r = await authFetch('/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email })
      });
      const data = await readApiResponse(r);
      if (!data.success) throw new Error(data.message);
      setSuccess(data.message);
    } catch (err) {
      setError(err.message || tx('Có lỗi xảy ra. Vui lòng thử lại.', 'An error occurred. Please try again.'));
    } finally {
      setLoading(false);
    }
  }

  // ── Reset password ─────────────────────────────────────────────────────────
  async function handleReset(e) {
    e.preventDefault();
    if (!form.token.trim()) return setError(tx('Vui lòng nhập mã token từ email', 'Please enter the reset token from email'));
    if (!validatePw(form.newPassword)) return setError(tx('Mật khẩu mới tối thiểu 6 ký tự', 'New password must be at least 6 characters'));
    if (form.newPassword !== form.confirmNew) return setError(tx('Mật khẩu xác nhận không khớp', 'Passwords do not match'));
    setLoading(true); setError('');
    try {
      const r = await authFetch('/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: form.token, email: form.email, newPassword: form.newPassword })
      });
      const data = await readApiResponse(r);
      if (!data.success) throw new Error(data.message);
      setView(VIEW.DONE);
    } catch (err) {
      setError(err.message || tx('Đặt lại mật khẩu thất bại', 'Password reset failed'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="auth-modal" role="dialog" aria-modal="true" aria-label={tx('Xác thực tài khoản', 'Account Authentication')}>
        <button className="auth-close" onClick={onClose} aria-label={tx('Đóng', 'Close')}>
          <X size={20} />
        </button>

        {/* ── LOGIN ── */}
        {view === VIEW.LOGIN && (
          <form onSubmit={handleLogin} noValidate>
            <div className="auth-header">
              <div className="auth-brand-icon">✈️</div>
              <h2 className="auth-title">{tx('Chào mừng trở lại', 'Welcome Back')}</h2>
              <p className="auth-subtitle">{tx('Đăng nhập để khám phá hành trình của bạn', 'Sign in to explore and manage your journeys')}</p>
            </div>
            <div className="auth-fields">
              <Field icon={Mail} type="email" placeholder={tx('Email của bạn', 'Your email')} value={form.email} onChange={(v) => set('email', v)} autoComplete="email" />
              <Field icon={Lock} type={showPw ? 'text' : 'password'} placeholder={tx('Mật khẩu', 'Password')} value={form.password} onChange={(v) => set('password', v)} autoComplete="current-password" right={<PwToggle showPw={showPw} onToggle={() => setShowPw((v) => !v)} />} />
            </div>
            {error && <p className="auth-error">{error}</p>}
            <button type="button" className="auth-link auth-forgot-link" onClick={() => resetState(VIEW.FORGOT)}>
              {tx('Quên mật khẩu?', 'Forgot password?')}
            </button>
            <BtnPrimary loading={loading}>{tx('Đăng nhập', 'Sign In')}</BtnPrimary>
            <div className="auth-divider"><span>{tx('hoặc', 'or')}</span></div>
            <button
              type="button"
              className="auth-btn-oauth google"
              onClick={() => setError(tx('Tính năng Đăng nhập nhanh qua Google sẽ khả dụng khi cấu hình Google OAuth Client ID. Vui lòng đăng nhập bằng Email và mật khẩu.', 'Google One-Tap sign-in requires Google OAuth Client ID configuration. Please sign in with Email and Password.'))}
            >
              <img src="https://www.svgrepo.com/show/475656/google-color.svg" alt="Google" width={18} />
              {tx('Đăng nhập với Google', 'Continue with Google')}
            </button>
            <p className="auth-switch">
              {tx('Chưa có tài khoản?', 'Don’t have an account?')}{' '}
              <button type="button" className="auth-link" onClick={() => resetState(VIEW.REGISTER)}>{tx('Đăng ký ngay', 'Sign up now')}</button>
            </p>
          </form>
        )}

        {/* ── REGISTER ── */}
        {view === VIEW.REGISTER && (
          <form onSubmit={handleRegister} noValidate>
            <div className="auth-header">
              <div className="auth-brand-icon">🗺️</div>
              <h2 className="auth-title">{tx('Tạo tài khoản mới', 'Create an Account')}</h2>
              <p className="auth-subtitle">{tx('Nhận Elo khởi điểm 1000 và khám phá hành trình', 'Start with 1000 Elo points and unlock exclusive tours')}</p>
            </div>
            <div className="auth-fields">
              <Field icon={User} placeholder={tx('Họ và tên đầy đủ', 'Full name')} value={form.fullName} onChange={(v) => set('fullName', v)} autoComplete="name" />
              <Field icon={Mail} type="email" placeholder={tx('Email của bạn', 'Your email')} value={form.email} onChange={(v) => set('email', v)} autoComplete="email" />
              <Field icon={Lock} type={showPw ? 'text' : 'password'} placeholder={tx('Mật khẩu (tối thiểu 6 ký tự)', 'Password (min 6 characters)')} value={form.password} onChange={(v) => set('password', v)} autoComplete="new-password" right={<PwToggle showPw={showPw} onToggle={() => setShowPw((v) => !v)} />} />
              <Field icon={Lock} type={showPw ? 'text' : 'password'} placeholder={tx('Xác nhận mật khẩu', 'Confirm password')} value={form.confirmPassword} onChange={(v) => set('confirmPassword', v)} autoComplete="new-password" />
            </div>
            {error && <p className="auth-error">{error}</p>}
            <BtnPrimary loading={loading}>{tx('Đăng ký tài khoản', 'Create Account')}</BtnPrimary>
            <p className="auth-elo-badge">🏅 {tx('Tài khoản mới được cấp Elo khởi điểm:', 'New accounts start with Elo:')} <strong>1000</strong></p>
            <p className="auth-switch">
              {tx('Đã có tài khoản?', 'Already have an account?')}{' '}
              <button type="button" className="auth-link" onClick={() => resetState(VIEW.LOGIN)}>{tx('Đăng nhập', 'Sign In')}</button>
            </p>
          </form>
        )}

        {/* ── FORGOT PASSWORD ── */}
        {view === VIEW.FORGOT && (
          <form onSubmit={handleForgot} noValidate>
            <button type="button" className="auth-back" onClick={() => resetState(VIEW.LOGIN)}>
              <ArrowLeft size={16} /> {tx('Quay lại đăng nhập', 'Back to Sign In')}
            </button>
            <div className="auth-header">
              <div className="auth-brand-icon">📧</div>
              <h2 className="auth-title">{tx('Quên mật khẩu', 'Forgot Password')}</h2>
              <p className="auth-subtitle">{tx('Nhập email của bạn để nhận link đặt lại mật khẩu (hiệu lực 15 phút)', 'Enter your email to receive a password reset token (valid for 15 minutes)')}</p>
            </div>
            <div className="auth-fields">
              <Field icon={Mail} type="email" placeholder={tx('Email đã đăng ký', 'Registered email')} value={form.email} onChange={(v) => set('email', v)} />
            </div>
            {error && <p className="auth-error">{error}</p>}
            {success && <p className="auth-success">{success}</p>}
            <BtnPrimary loading={loading}>{tx('Gửi link đặt lại mật khẩu', 'Send Reset Link')}</BtnPrimary>
            {success && (
              <button type="button" className="auth-btn-secondary" onClick={() => resetState(VIEW.RESET)}>
                {tx('Tôi đã nhận được token → Đặt lại mật khẩu', 'I received a token → Reset Password')}
              </button>
            )}
          </form>
        )}

        {/* ── RESET PASSWORD ── */}
        {view === VIEW.RESET && (
          <form onSubmit={handleReset} noValidate>
            <button type="button" className="auth-back" onClick={() => resetState(VIEW.FORGOT)}>
              <ArrowLeft size={16} /> {tx('Quay lại', 'Back')}
            </button>
            <div className="auth-header">
              <div className="auth-brand-icon">🔑</div>
              <h2 className="auth-title">{tx('Đặt lại mật khẩu', 'Reset Password')}</h2>
              <p className="auth-subtitle">{tx('Nhập token từ email và mật khẩu mới của bạn', 'Enter the token from your email and your new password')}</p>
            </div>
            <div className="auth-fields">
              <Field icon={Mail} type="email" placeholder={tx('Email của bạn', 'Your email')} value={form.email} onChange={(v) => set('email', v)} autoComplete="email" />
              <Field icon={Lock} placeholder={tx('Token từ email (dán vào đây)', 'Token from email')} value={form.token} onChange={(v) => set('token', v)} autoComplete="off" />
              <Field icon={Lock} type={showPw ? 'text' : 'password'} placeholder={tx('Mật khẩu mới (tối thiểu 6 ký tự)', 'New password (min 6 characters)')} value={form.newPassword} onChange={(v) => set('newPassword', v)} autoComplete="new-password" right={<PwToggle showPw={showPw} onToggle={() => setShowPw((v) => !v)} />} />
              <Field icon={Lock} type={showPw ? 'text' : 'password'} placeholder={tx('Xác nhận mật khẩu mới', 'Confirm new password')} value={form.confirmNew} onChange={(v) => set('confirmNew', v)} autoComplete="new-password" />
            </div>
            {error && <p className="auth-error">{error}</p>}
            <BtnPrimary loading={loading}>{tx('Đặt lại mật khẩu', 'Reset Password')}</BtnPrimary>
          </form>
        )}

        {/* ── DONE ── */}
        {view === VIEW.DONE && (
          <div className="auth-done">
            <CheckCircle size={48} className="auth-done-icon" />
            <h2 className="auth-title">{tx('Đặt lại thành công!', 'Password Reset Complete!')}</h2>
            <p className="auth-subtitle">{tx('Mật khẩu của bạn đã được cập nhật. Bạn có thể đăng nhập ngay.', 'Your password has been updated. You can sign in now.')}</p>
            <button className="auth-btn-primary" onClick={() => resetState(VIEW.LOGIN)}>
              {tx('Về trang đăng nhập', 'Back to Sign In')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
