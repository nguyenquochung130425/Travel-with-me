import React, { useState, useEffect } from 'react';
import { X, Sparkles, Search, Ticket, CheckCircle, AlertCircle, Send, ArrowRight } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

export function CustomTourModal({ isOpen, presetNote = '', authUser, onClose, showToast }) {
  const { tx } = useLocale();
  const [contactName, setContactName] = useState(authUser?.fullName || '');
  const [contactPhone, setContactPhone] = useState(authUser?.phone || '');
  const [destination, setDestination] = useState('');
  const [guestCount, setGuestCount] = useState('15-30');
  const [departureDate, setDepartureDate] = useState('');
  const [estimatedBudget, setEstimatedBudget] = useState('');
  const [specialRequirements, setSpecialRequirements] = useState(presetNote || '');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!contactName.trim() || !contactPhone.trim()) {
      setErrorMsg(tx('Vui lòng nhập Họ tên / Đơn vị và Số điện thoại liên hệ.', 'Please enter contact name and phone number.'));
      return;
    }
    setSubmitting(true);
    const token = localStorage.getItem('twm_token') || '';
    try {
      const res = await fetch('/api/custom-tours', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          contactName: contactName.trim(),
          contactPhone: contactPhone.trim(),
          destination: destination.trim(),
          guestCount,
          departureDate,
          estimatedBudget,
          specialRequirements: specialRequirements.trim(),
          userId: authUser?.userId || authUser?.id || null
        })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        showToast?.(
          tx(
            `✅ Đã gửi yêu cầu Tour riêng (#${json.data?.requestCode || 'REQ'})! Chuyên viên sẽ gọi lại trong 30 phút.`,
            `✅ Custom tour request (#${json.data?.requestCode || 'REQ'}) submitted! Our specialist will call within 30 minutes.`
          )
        );
        onClose();
      } else {
        setErrorMsg(json.message || tx('Không thể gửi yêu cầu lúc này.', 'Unable to submit request.'));
      }
    } catch {
      setErrorMsg(tx('Lỗi kết nối máy chủ khi gửi yêu cầu tour riêng.', 'Server connection error while submitting custom tour request.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog animate-scale-up" style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '38px', height: '38px', borderRadius: '11px', background: 'rgba(13,148,136,0.12)', color: '#0d9488', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Sparkles size={19} />
            </div>
            <div>
              <h3 style={{ margin: 0 }}>{tx('Thiết Kế Tour Riêng & Teambuilding', 'Design Custom Group & MICE Tour')}</h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.8rem', color: '#64748b' }}>
                {tx('Đồng bộ trực tiếp bộ phận điều hành B2B trên SQL Server', 'Synced directly with Operations Desk in SQL Server')}
              </p>
            </div>
          </div>
          <button type="button" className="btn-close-modal" onClick={onClose} aria-label={tx('Đóng', 'Close')}>
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="form-field" style={{ margin: 0 }}>
              <label>{tx('Họ tên / Công ty *', 'Name / Company *')}</label>
              <input
                type="text"
                className="form-control"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                placeholder={tx('VD: Nguyễn Văn A / Công ty ABC', 'e.g. Acme Corp / John Doe')}
                required
              />
            </div>
            <div className="form-field" style={{ margin: 0 }}>
              <label>{tx('Số điện thoại *', 'Phone Number *')}</label>
              <input
                type="tel"
                className="form-control"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="0912345678"
                required
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="form-field" style={{ margin: 0 }}>
              <label>{tx('Điểm đến mong muốn', 'Desired Destination')}</label>
              <input
                type="text"
                className="form-control"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder={tx('Phú Quốc, Hạ Long, Đà Lạt...', 'Phu Quoc, Ha Long, Da Lat...')}
              />
            </div>
            <div className="form-field" style={{ margin: 0 }}>
              <label>{tx('Số lượng khách dự kiến', 'Estimated Guests')}</label>
              <input
                type="text"
                className="form-control"
                value={guestCount}
                onChange={(e) => setGuestCount(e.target.value)}
                placeholder="20 khách"
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div className="form-field" style={{ margin: 0 }}>
              <label>{tx('Ngày dự kiến khởi hành', 'Preferred Departure')}</label>
              <input
                type="date"
                className="form-control"
                value={departureDate}
                onChange={(e) => setDepartureDate(e.target.value)}
              />
            </div>
            <div className="form-field" style={{ margin: 0 }}>
              <label>{tx('Ngân sách dự kiến / khách', 'Budget / Guest')}</label>
              <input
                type="text"
                className="form-control"
                value={estimatedBudget}
                onChange={(e) => setEstimatedBudget(e.target.value)}
                placeholder={tx('VD: 5.000.000 đ / khách', 'e.g. 5M VND / guest')}
              />
            </div>
          </div>

          <div className="form-field" style={{ margin: 0 }}>
            <label>{tx('Yêu cầu chi tiết (Teambuilding, Gala Dinner, Resort...)', 'Special Requests (Gala, Team Building, Hotel...)')}</label>
            <textarea
              className="form-control"
              rows={3}
              value={specialRequirements}
              onChange={(e) => setSpecialRequirements(e.target.value)}
              placeholder={tx('Nhập dịch vụ mong muốn...', 'Describe your bespoke schedule or group requirements...')}
            />
          </div>

          {errorMsg && (
            <div className="error-alert-box">
              <AlertCircle size={15} />
              <span>{errorMsg}</span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '6px' }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>
              {tx('Hủy', 'Cancel')}
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              <Send size={15} />
              <span>{submitting ? tx('Đang gửi...', 'Sending...') : tx('Gửi Yêu Cầu Thiết Kế Tour', 'Submit Custom Request')}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function BookingLookupModal({ isOpen, onClose, authUser, onOpenAuth, onOpenMyTrips, onOpenTicket }) {
  const { tx, formatPrice, translateStatus } = useLocale();
  const [codeInput, setCodeInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleLookup = async (e) => {
    e.preventDefault();
    const code = codeInput.trim().toUpperCase();
    if (!code) return;
    setErrorMsg('');
    setResult(null);
    const token = localStorage.getItem('twm_token') || '';
    if (!token) {
      setErrorMsg(tx('Vui lòng đăng nhập đúng tài khoản chủ đơn để tra cứu vé bảo mật.', 'Please sign in as the booking owner to look up ticket details.'));
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/payments/qr/${encodeURIComponent(code)}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        setResult(json.data);
      } else {
        setErrorMsg(json.message || tx(`Không tìm thấy đơn hàng ${code}`, `Booking ${code} not found`));
      }
    } catch {
      setErrorMsg(tx('Lỗi kết nối khi tra cứu mã Booking.', 'Connection error while looking up booking.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog animate-scale-up" style={{ maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: 'rgba(10,31,92,0.1)', color: '#0a1f5c', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Ticket size={18} />
            </div>
            <div>
              <h3 style={{ margin: 0 }}>{tx('Tra Cứu Mã Booking & Vé QR', 'Booking & QR Ticket Lookup')}</h3>
              <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                {tx('Kiểm tra trạng thái thanh toán VietQR thời gian thực', 'Check live VietQR payment & E-Ticket status')}
              </p>
            </div>
          </div>
          <button type="button" className="btn-close-modal" onClick={onClose} aria-label={tx('Đóng', 'Close')}>
            <X size={20} />
          </button>
        </div>

        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <form onSubmit={handleLookup} style={{ display: 'flex', gap: '8px' }}>
            <input
              type="text"
              className="form-control"
              placeholder={tx('Nhập mã đơn (VD: TWM-20261214-...)', 'Enter booking code (e.g. TWM-...)')}
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary" disabled={loading || !codeInput.trim()}>
              {loading ? tx('Đang tìm...', 'Checking...') : tx('Tra cứu', 'Search')}
            </button>
          </form>

          {errorMsg && (
            <div className="error-alert-box" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
              <span>{errorMsg}</span>
              {!authUser && (
                <button type="button" className="btn btn-outline btn-xs" onClick={() => { onClose(); onOpenAuth?.(); }}>
                  {tx('Đăng nhập', 'Sign In')}
                </button>
              )}
            </div>
          )}

          {result?.booking && (
            <div style={{ padding: '14px', borderRadius: '14px', background: '#f8fafc', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '0.84rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>{result.booking.bookingCode}</strong>
                <span className={`badge ${result.isPaid ? 'badge-emerald' : 'badge-amber'}`}>
                  {result.isPaid ? <CheckCircle size={12} style={{ marginRight: '4px' }} /> : null}
                  {translateStatus(result.bookingStatus)}
                </span>
              </div>
              <div>{result.booking.tourTitle}</div>
              <div>
                {tx('Số tiền:', 'Amount:')} <strong>{formatPrice(result.booking.finalAmount)}</strong>
              </div>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ marginTop: '6px' }}
                onClick={() => {
                  onClose();
                  onOpenTicket?.(result.booking);
                }}
              >
                <span>{result.isPaid ? tx('Mở Vé Điện Tử QR', 'Open QR E-Ticket') : tx('Mở Cổng Thanh Toán VietQR', 'Open VietQR Gateway')}</span>
                <ArrowRight size={14} />
              </button>
            </div>
          )}

          {authUser && (
            <button
              type="button"
              className="btn btn-outline"
              onClick={() => {
                onClose();
                onOpenMyTrips?.();
              }}
            >
              {tx('Xem toàn bộ Chuyến Đi Của Tôi', 'Open Full My Trips History')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function QuickSearchModal({ isOpen, onClose, keyword, setKeyword, onSearch }) {
  const { tx, translateCity } = useLocale();

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const pickChip = (term) => {
    setKeyword?.(term);
    onClose();
    onSearch?.();
  };

  return (
    <div className="modal-backdrop" style={{ alignItems: 'flex-start', paddingTop: '84px' }} onClick={onClose}>
      <div className="modal-dialog animate-scale-up" style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onClose();
            onSearch?.();
          }}
          style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '14px 18px', borderBottom: '1px solid #eff4f8' }}
        >
          <Search size={18} style={{ color: '#0d9488' }} />
          <input
            type="text"
            autoFocus
            value={keyword}
            onChange={(e) => setKeyword?.(e.target.value)}
            placeholder={tx('Bạn muốn đi đâu? (Phú Quốc, Hạ Long, Sa Pa, Đà Nẵng...)', 'Where do you want to go? (Phu Quoc, Ha Long, Sapa...)')}
            style={{ flex: 1, border: 'none', outline: 'none', fontSize: '0.92rem', background: 'transparent' }}
          />
          <button
            type="button"
            onClick={onClose}
            style={{ background: '#eff4f8', border: 'none', borderRadius: '6px', padding: '4px 8px', fontSize: '0.72rem', fontWeight: 700, color: '#475569', cursor: 'pointer' }}
          >
            ESC
          </button>
        </form>

        <div style={{ padding: '14px 18px 18px' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#64748b', marginBottom: '10px' }}>
            {tx('Xu hướng tìm kiếm nhiều nhất:', 'Trending searches:')}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {['Phú Quốc', 'Hạ Long', 'Đà Nẵng', 'Sa Pa', 'Hà Giang', 'Đà Lạt', 'Ninh Bình', 'Côn Đảo'].map((city) => (
              <button
                key={city}
                type="button"
                className="quick-filter-pill"
                onClick={() => pickChip(city)}
              >
                {translateCity(city)}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

