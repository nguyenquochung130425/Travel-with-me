import React, { useState, useEffect, useCallback } from 'react';
import {
  X,
  CheckCircle,
  Printer,
  Calendar,
  Users,
  ShieldCheck,
  Clock,
  RefreshCw,
  Zap,
  Lock
} from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

export function TicketModal({ booking, onClose, onOpenMyTrips, onBookingUpdated }) {
  const { tx, formatPrice } = useLocale();
  const [polledBooking, setPolledBooking] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [webhookLoading, setWebhookLoading] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState(null); // { type: 'success' | 'error' | 'warning', text: string }
  const [lastTxId, setLastTxId] = useState(() => `VCB-${Date.now().toString().slice(-6)}`);
  const [copiedField, setCopiedField] = useState('');

  const currentBooking =
    polledBooking && polledBooking.bookingCode === booking?.bookingCode
      ? polledBooking
      : booking;

  const fetchPaymentStatus = useCallback(
    async (showSpinner = false) => {
      const code = booking?.bookingCode;
      if (!code) return;
      if (showSpinner) setCheckingStatus(true);
      const token = localStorage.getItem('twm_token') || '';
      try {
        const res = await fetch(
          `/api/payments/qr/${encodeURIComponent(code)}`,
          {
            headers: token ? { Authorization: `Bearer ${token}` } : {}
          }
        );
        const json = await res.json();
        if (res.ok && json.success && json.data) {
          if (json.data.booking) {
            setPolledBooking(json.data.booking);
            if (onBookingUpdated) onBookingUpdated(json.data.booking);
          }
          if (Array.isArray(json.data.transactions)) {
            setTransactions(json.data.transactions);
          }
        }
      } catch {
        if (showSpinner) {
          setFeedbackBanner({
            type: 'error',
            text: tx(
              'Mất kết nối tạm thời với máy chủ thanh toán. Hệ thống vẫn giữ đơn ở trạng thái Chờ thanh toán, vui lòng thử lại!',
              'Temporary connection loss with payment server. Your booking remains in Awaiting Payment status; please try again!'
            )
          });
        }
      } finally {
        if (showSpinner) setCheckingStatus(false);
      }
    },
    [booking?.bookingCode, onBookingUpdated, tx]
  );

  // Tự động kiểm tra trạng thái thanh toán từ SQL Server mỗi 4 giây khi đang chờ thanh toán
  useEffect(() => {
    const code = booking?.bookingCode;
    if (!code) return undefined;
    let cancelled = false;

    const loadStatus = async () => {
      const token = localStorage.getItem('twm_token') || '';
      try {
        const res = await fetch(`/api/payments/qr/${encodeURIComponent(code)}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        const json = await res.json();
        if (!cancelled && res.ok && json.success && json.data) {
          if (json.data.booking) {
            setPolledBooking(json.data.booking);
            if (onBookingUpdated) onBookingUpdated(json.data.booking);
          }
          if (Array.isArray(json.data.transactions)) {
            setTransactions(json.data.transactions);
          }
        }
      } catch {
        // silent background poll
      }
    };

    void loadStatus();
    if (currentBooking?.paymentStatus === 'PAID' && currentBooking?.qrCodeToken) {
      return () => {
        cancelled = true;
      };
    }
    const timer = setInterval(() => {
      void loadStatus();
    }, 4000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [booking?.bookingCode, currentBooking?.paymentStatus, currentBooking?.qrCodeToken, onBookingUpdated]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleCopy = (label, text) => {
    try {
      navigator.clipboard.writeText(String(text));
      setCopiedField(label);
      setTimeout(() => setCopiedField(''), 2000);
    } catch {}
  };

  // Kích hoạt Webhook Ngân hàng thực tế để kiểm thử 4 kịch bản trong mục 2.1
  const handleSimulateBankWebhook = async (scenario) => {
    if (!currentBooking) return;
    setWebhookLoading(true);
    setFeedbackBanner(null);

    const expectedAmt = Number(currentBooking.finalAmount) || 0;
    let payload = {
      gatewayTransactionId: `VCB-${Date.now().toString().slice(-6)}`,
      bookingCode: currentBooking.bookingCode,
      transferContent: `TWMPAY ${currentBooking.bookingCode}`,
      transferAmount: expectedAmt,
      bankCode: currentBooking?.vietqrPayment?.bankCode || 'VCB',
      accountNumber: currentBooking?.vietqrPayment?.accountNo || '1027250930',
      eventType: 'TRANSFER_SUCCESS'
    };

    if (scenario === 'EXACT') {
      setLastTxId(payload.gatewayTransactionId);
    } else if (scenario === 'WRONG_AMOUNT') {
      payload.transferAmount = Math.max(100000, expectedAmt - 500000);
    } else if (scenario === 'DUPLICATE') {
      payload.gatewayTransactionId = lastTxId;
    } else if (scenario === 'EXPIRED') {
      payload.eventType = 'EXPIRED';
      payload.transferAmount = 0;
    }

    try {
      const res = await fetch('/api/payments/webhook/vietqr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const json = await res.json();

      if (json.isDuplicate) {
        setFeedbackBanner({
          type: 'warning',
          text: `🔁 [${tx('Chống giao dịch trùng - Idempotency', 'Duplicate Tx Blocked - Idempotency')}]: ${json.message}`
        });
      } else if (res.ok && json.success) {
        setFeedbackBanner({
          type: 'success',
          text: `✅ ${json.message}`
        });
        if (json.data) {
          setPolledBooking(json.data);
          if (onBookingUpdated) onBookingUpdated(json.data);
        }
      } else {
        setFeedbackBanner({
          type: 'error',
          text: `⚠️ ${json.message || tx('Giao dịch chưa hợp lệ, hệ thống từ chối cấp vé QR!', 'Invalid payment transaction; QR ticket issuance rejected!')}`
        });
        if (json.data) {
          setPolledBooking(json.data);
          if (onBookingUpdated) onBookingUpdated(json.data);
        }
      }
      await fetchPaymentStatus(false);
    } catch {
      setFeedbackBanner({
        type: 'error',
        text: tx('❌ Lỗi mất kết nối mạng khi gửi Callback Webhook! Đơn hàng chưa được cấp vé QR.', '❌ Network error sending Webhook Callback! QR ticket was not issued.')
      });
    } finally {
      setWebhookLoading(false);
    }
  };

  const isPaymentVerified =
    currentBooking?.paymentStatus === 'PAID' &&
    ['PAID', 'CONFIRMED', 'COMPLETED', 'IN_TOUR'].includes(currentBooking?.status) &&
    Boolean(currentBooking?.qrCodeToken);

  const transferMemo = `TWMPAY ${currentBooking?.bookingCode}`;
  const expectedAmount = Number(currentBooking?.finalAmount) || 0;
  const bankNameDisplay =
    currentBooking?.vietqrPayment?.bankName ||
    `Vietcombank (${tx('Ngân hàng Ngoại thương Việt Nam', 'Foreign Trade Bank of Vietnam')})`;
  const accountNoDisplay = currentBooking?.vietqrPayment?.accountNo || '1027250930';
  const accountNameDisplay =
    currentBooking?.vietqrPayment?.accountName || 'CONG TY DU LICH TRAVEL WITH ME';
  const vietqrImageUrl =
    currentBooking?.vietqrPayment?.qrImageUrl ||
    `https://img.vietqr.io/image/970436-${accountNoDisplay}-compact2.png?amount=${expectedAmount}&addInfo=${encodeURIComponent(
      transferMemo
    )}&accountName=${encodeURIComponent(accountNameDisplay)}`;

  return (
    <div className="modal-backdrop ticket-modal-backdrop" onClick={onClose}>
      <div
        className="modal-dialog ticket-modal-dialog"
        style={{ maxWidth: '760px' }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER BAR */}
        <div className="ticket-modal-header">
          <div className="success-banner">
            {isPaymentVerified ? (
              <>
                <CheckCircle size={28} className="text-emerald" />
                <div>
                  <h3 className="success-title">{tx('Đã Xác Nhận Thanh Toán & Phát Hành Vé QR!', 'Payment Confirmed & QR E-Ticket Issued!')}</h3>
                  <p className="success-sub">
                    {tx('Giao dịch VietQR đã được đối soát hợp lệ trên SQL Server • Mã đơn:', 'VietQR payment verified in SQL Server • Booking Code:')}{' '}
                    <strong>{currentBooking.bookingCode}</strong>
                  </p>
                </div>
              </>
            ) : (
              <>
                <Clock size={28} className="text-amber" />
                <div>
                  <h3 className="success-title">
                    {tx('Cổng Thanh Toán & Đối Soát Giao Dịch VietQR', 'VietQR Payment & Reconciliation Gateway')}
                  </h3>
                  <p className="success-sub">
                    {tx('Vé điện tử QR chỉ được cấp sau khi hệ thống nhận Webhook xác nhận thanh toán đủ số tiền', 'QR E-Ticket unlocks only after server webhook verifies exact full transfer')}
                  </p>
                </div>
              </>
            )}
          </div>
          <button className="btn-close-modal" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* FEEDBACK ALERT BANNER */}
        {feedbackBanner && (
          <div
            style={{
              margin: '14px 24px 0',
              padding: '12px 16px',
              borderRadius: '12px',
              fontSize: '0.86rem',
              fontWeight: 600,
              lineHeight: 1.5,
              background:
                feedbackBanner.type === 'success'
                  ? '#ecfdf5'
                  : feedbackBanner.type === 'warning'
                  ? '#fffbeb'
                  : '#fef2f2',
              border: `1px solid ${
                feedbackBanner.type === 'success'
                  ? '#6ee7b7'
                  : feedbackBanner.type === 'warning'
                  ? '#fcd34d'
                  : '#fecaca'
              }`,
              color:
                feedbackBanner.type === 'success'
                  ? '#065f46'
                  : feedbackBanner.type === 'warning'
                  ? '#92400e'
                  : '#991b1b'
            }}
          >
            {feedbackBanner.text}
          </div>
        )}

        {/* BODY: 2 TRẠNG THÁI (CHỜ ĐỐI SOÁT VIETQR vs ĐÃ CẤP VÉ E-TICKET QR) */}
        <div className="ticket-content-body printable-area">
          {!isPaymentVerified ? (
            /* ================================================================== */
            /* TRẠNG THÁI A: ĐANG CHỜ THANH TOÁN / SAI SỐ TIỀN / QUÁ HẠN          */
            /* ================================================================== */
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* 1. Khung quét mã VietQR & Thông tin chuyển khoản chuẩn */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '230px 1fr',
                  gap: '20px',
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '18px',
                  padding: '20px'
                }}
              >
                <div
                  style={{
                    background: '#ffffff',
                    padding: '12px',
                    borderRadius: '14px',
                    border: '2px solid #2563eb',
                    textAlign: 'center'
                  }}
                >
                  <img
                    src={vietqrImageUrl}
                    alt="VietQR Payment"
                    style={{ width: '100%', height: 'auto', borderRadius: '8px' }}
                    onError={(e) => {
                      e.target.src = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(
                        `${transferMemo}|${expectedAmount}`
                      )}`;
                    }}
                  />
                  <span
                    style={{
                      display: 'block',
                      marginTop: '6px',
                      fontSize: '0.73rem',
                      fontWeight: 700,
                      color: '#2563eb'
                    }}
                  >
                    {tx('Quét bằng App Ngân hàng 24/7', 'Scan with Banking App 24/7')}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px'
                    }}
                  >
                    <span
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 800,
                        textTransform: 'uppercase',
                        color: '#64748b'
                      }}
                    >
                      {tx('Trạng thái đơn & đối soát:', 'Order & Reconciliation Status:')}
                    </span>
                    <span
                      style={{
                        padding: '4px 12px',
                        borderRadius: '999px',
                        fontSize: '0.76rem',
                        fontWeight: 800,
                        background:
                          currentBooking.paymentStatus === 'AMOUNT_MISMATCH'
                            ? '#fee2e2'
                            : currentBooking.status === 'EXPIRED'
                            ? '#f1f5f9'
                            : '#fef3c7',
                        color:
                          currentBooking.paymentStatus === 'AMOUNT_MISMATCH'
                            ? '#b91c1c'
                            : currentBooking.status === 'EXPIRED'
                            ? '#475569'
                            : '#b45309'
                      }}
                    >
                      {currentBooking.paymentStatus === 'AMOUNT_MISMATCH'
                        ? tx('⚠️ SAI SỐ TIỀN - TỪ CHỐI CẤP VÉ QR', '⚠️ AMOUNT MISMATCH - QR LOCKED')
                        : currentBooking.status === 'EXPIRED'
                        ? tx('⏰ QUÁ HẠN THANH TOÁN', '⏰ PAYMENT EXPIRED')
                        : tx('⏳ ĐANG CHỜ XÁC NHẬN THANH TOÁN', '⏳ AWAITING PAYMENT VERIFICATION')}
                    </span>
                  </div>

                  <div
                    style={{
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      borderRadius: '12px',
                      padding: '12px 14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      fontSize: '0.85rem'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
                      <span style={{ color: '#64748b' }}>{tx('Ngân hàng thụ hưởng:', 'Beneficiary Bank:')}</span>
                      <strong style={{ textAlign: 'right' }}>{bankNameDisplay}</strong>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <span style={{ color: '#64748b' }}>{tx('Số tài khoản:', 'Account Number:')}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <strong>{accountNoDisplay}</strong>
                        <button
                          type="button"
                          onClick={() => handleCopy('acc', accountNoDisplay)}
                          style={{
                            border: 'none',
                            background: '#eff6ff',
                            color: '#2563eb',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          {copiedField === 'acc' ? tx('Đã chép', 'Copied') : tx('Chép', 'Copy')}
                        </button>
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: '#64748b' }}>{tx('Chủ tài khoản:', 'Beneficiary Name:')}</span>
                      <strong>{accountNameDisplay}</strong>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center'
                      }}
                    >
                      <span style={{ color: '#64748b' }}>{tx('Số tiền cần thanh toán:', 'Amount Due:')}</span>
                      <strong style={{ color: '#059669', fontSize: '1.05rem' }}>
                        {formatPrice(expectedAmount)}
                      </strong>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        paddingTop: '6px',
                        borderTop: '1px dashed #e2e8f0'
                      }}
                    >
                      <span style={{ color: '#64748b' }}>{tx('Nội dung chuyển khoản:', 'Transfer Content:')}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <code
                          style={{
                            background: '#fef3c7',
                            color: '#92400e',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontWeight: 800
                          }}
                        >
                          {transferMemo}
                        </code>
                        <button
                          type="button"
                          onClick={() => handleCopy('memo', transferMemo)}
                          style={{
                            border: 'none',
                            background: '#eff6ff',
                            color: '#2563eb',
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          {copiedField === 'memo' ? tx('Đã chép', 'Copied') : tx('Chép', 'Copy')}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Khóa bảo mật vé QR khi chưa thanh toán */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      background: '#fff1f2',
                      border: '1px solid #fecdd3',
                      borderRadius: '10px',
                      padding: '9px 12px',
                      color: '#be123c',
                      fontSize: '0.8rem',
                      fontWeight: 600
                    }}
                  >
                    <Lock size={16} />
                    <span>
                      {tx(
                        'Vé điện tử QR hiện đang khóa. Hệ thống không cấp vé dựa trên thao tác bấm tay của người dùng mà chỉ mở khóa sau khi Webhook Ngân hàng xác nhận giao dịch hợp lệ.',
                        'QR E-Ticket is locked. Issuance cannot be forced manually and unlocks only after the bank webhook confirms a valid transfer.'
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* 2. Bảng Giả lập Callback / Webhook Ngân hàng (Phục vụ kiểm thử mục 2.1) */}
              <div
                style={{
                  background: '#0f172a',
                  color: '#f8fafc',
                  borderRadius: '16px',
                  padding: '16px 18px'
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '10px',
                    flexWrap: 'wrap',
                    gap: '8px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Zap size={17} color="#38bdf8" />
                    <strong style={{ fontSize: '0.88rem' }}>
                      {tx('Cổng Mô Phỏng Callback / Webhook Ngân Hàng (Kiểm thử Thực tế)', 'Bank Callback / Webhook Simulator (Live Integration)')}
                    </strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => fetchPaymentStatus(true)}
                    disabled={checkingStatus}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '5px',
                      background: 'rgba(255,255,255,0.1)',
                      color: '#e2e8f0',
                      border: '1px solid rgba(255,255,255,0.2)',
                      borderRadius: '8px',
                      padding: '4px 10px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    <RefreshCw size={13} />
                    <span>{checkingStatus ? tx('Đang đối soát...', 'Checking SQL...') : tx('Kiểm tra trạng thái SQL', 'Check SQL Status')}</span>
                  </button>
                </div>

                <p style={{ fontSize: '0.78rem', color: '#94a3b8', margin: '0 0 12px' }}>
                  {tx(
                    'Chọn kịch bản gửi gói tin Webhook tới POST /api/payments/webhook/vietqr để kiểm tra quy trình đối chiếu số tiền, chống giao dịch trùng và cấp vé QR:',
                    'Simulate webhook payloads to POST /api/payments/webhook/vietqr to test amount reconciliation, duplicate blocking, and QR ticket issuance:'
                  )}
                </p>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: '10px'
                  }}
                >
                  <button
                    type="button"
                    disabled={webhookLoading}
                    onClick={() => handleSimulateBankWebhook('EXACT')}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid #10b981',
                      background: 'rgba(16, 185, 129, 0.16)',
                      color: '#6ee7b7',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    {tx(
                      `✅ 1. Webhook Thanh toán ĐÚNG số tiền (${formatPrice(expectedAmount)}) → Cấp vé QR`,
                      `✅ 1. Exact Amount Paid (${formatPrice(expectedAmount)}) → Issue QR Ticket`
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={webhookLoading}
                    onClick={() => handleSimulateBankWebhook('WRONG_AMOUNT')}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid #f59e0b',
                      background: 'rgba(245, 158, 11, 0.15)',
                      color: '#fcd34d',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    {tx(
                      `⚠️ 2. Webhook Thanh toán SAI số tiền (Thiếu ${formatPrice(500000)}) → Từ chối cấp vé`,
                      `⚠️ 2. Mismatched Amount (-${formatPrice(500000)}) → Reject QR Issuance`
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={webhookLoading}
                    onClick={() => handleSimulateBankWebhook('DUPLICATE')}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid #38bdf8',
                      background: 'rgba(56, 189, 248, 0.14)',
                      color: '#7dd3fc',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    {tx(
                      `🔁 3. Webhook Giao dịch TRÙNG mã (#${lastTxId}) → Chặn xử lý lặp`,
                      `🔁 3. Duplicate Tx Webhook (#${lastTxId}) → Idempotent Guard`
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={webhookLoading}
                    onClick={() => handleSimulateBankWebhook('EXPIRED')}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid #f43f5e',
                      background: 'rgba(244, 63, 94, 0.15)',
                      color: '#fda4af',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      textAlign: 'left'
                    }}
                  >
                    {tx(
                      '⏰ 4. Webhook Đơn QUÁ HẠN / Thất bại → Hủy giữ chỗ',
                      '⏰ 4. Expired / Failed Payment → Release Reserved Slots'
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* ================================================================== */
            /* TRẠNG THÁI B: ĐÃ XÁC NHẬN THANH TOÁN -> HIỂN THỊ VÉ ĐIỆN TỬ QR     */
            /* ================================================================== */
            <div className="boarding-pass-card">
              <div className="pass-top">
                <div className="pass-brand">
                  <span className="brand-logo-text">TRAVEL WITH ME</span>
                  <span className="pass-type-badge">
                    {tx('VÉ ĐIỆN TỬ DU LỊCH ĐÃ ĐỐI SOÁT VIETQR (E-TICKET)', 'VERIFIED VIETQR BOARDING PASS (E-TICKET)')}
                  </span>
                </div>
                <div className="pass-code-box">
                  <span className="code-label">{tx('MÃ ĐƠN ĐẶT', 'BOOKING CODE')}</span>
                  <strong className="code-value">{currentBooking.bookingCode}</strong>
                </div>
              </div>

              <div className="pass-middle">
                <h3 className="pass-tour-title">{currentBooking.tourTitle}</h3>

                <div className="pass-info-grid">
                  <div className="info-cell">
                    <span className="cell-label">{tx('NGÀY KHỞI HÀNH', 'DEPARTURE DATE')}</span>
                    <strong className="cell-value text-primary-700">
                      <Calendar size={14} className="inline mr-1" />
                      {currentBooking.departureDate}
                    </strong>
                  </div>

                  <div className="info-cell">
                    <span className="cell-label">{tx('NGÀY KẾT THÚC', 'RETURN DATE')}</span>
                    <strong className="cell-value">
                      <Calendar size={14} className="inline mr-1" />
                      {currentBooking.returnDate}
                    </strong>
                  </div>

                  <div className="info-cell">
                    <span className="cell-label">{tx('TRƯỞNG ĐOÀN', 'LEAD TRAVELER')}</span>
                    <strong className="cell-value">{currentBooking.contactName}</strong>
                  </div>

                  <div className="info-cell">
                    <span className="cell-label">{tx('SỐ ĐIỆN THOẠI', 'PHONE NUMBER')}</span>
                    <strong className="cell-value">{currentBooking.contactPhone}</strong>
                  </div>

                  <div className="info-cell">
                    <span className="cell-label">{tx('SỐ LƯỢNG HÀNH KHÁCH', 'PASSENGERS')}</span>
                    <strong className="cell-value">
                      <Users size={14} className="inline mr-1" />
                      {currentBooking.totalPassengers} {tx('Khách', 'Pax')} ({currentBooking.numAdults} {tx('Lớn', 'Adult')}
                      {currentBooking.numChildren > 0 ? `, ${currentBooking.numChildren} ${tx('Trẻ', 'Child')}` : ''})
                    </strong>
                  </div>

                  <div className="info-cell">
                    <span className="cell-label">{tx('ĐÃ ĐỐI SOÁT THANH TOÁN', 'VERIFIED PAYMENT')}</span>
                    <strong className="cell-value text-emerald font-bold">
                      {formatPrice(expectedAmount)} (PAID)
                    </strong>
                  </div>
                </div>
              </div>

              <div className="pass-perforation">
                <div className="circle-notch left"></div>
                <div className="dash-line"></div>
                <div className="circle-notch right"></div>
              </div>

              <div className="pass-bottom">
                <div className="qr-container">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(
                      currentBooking.qrCodeToken
                    )}`}
                    alt="QR Ticket Code"
                    className="ticket-qr-img"
                  />
                  <span className="qr-hint">{currentBooking.qrCodeToken}</span>
                </div>

                <div className="ticket-security-notice">
                  <div className="notice-badge">
                    <ShieldCheck size={16} className="text-emerald" />
                    <span>{tx('Vé điện tử có hiệu lực chính thức (Đã xác thực Webhook)', 'Official Valid E-Ticket (Webhook Verified)')}</span>
                  </div>
                  <p>
                    {tx(
                      'Quý khách vui lòng xuất trình mã QR này cho Hướng dẫn viên tại điểm tập trung vào ngày khởi hành. Có thể nhấn nút bên dưới để kiểm thử chống giao dịch trùng lặp (Idempotency).',
                      'Please present this QR code to your tour guide at the meeting point on departure day. You can also test duplicate webhook protection below.'
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleSimulateBankWebhook('DUPLICATE')}
                    style={{
                      marginTop: '8px',
                      padding: '6px 12px',
                      borderRadius: '8px',
                      border: '1px solid #0284c7',
                      background: '#f0f9ff',
                      color: '#0369a1',
                      fontSize: '0.76rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    🔁 {tx(`Thử gửi lại Webhook giao dịch trùng (#${lastTxId})`, `Replay Duplicate Webhook (#${lastTxId})`)}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Lịch sử giao dịch đối soát từ bảng dbo.payment_transactions */}
          {transactions.length > 0 && (
            <div
              style={{
                marginTop: '14px',
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '12px',
                padding: '12px 14px'
              }}
            >
              <strong style={{ fontSize: '0.78rem', color: '#334155', display: 'block', marginBottom: '6px' }}>
                {tx('Nhật ký đối soát giao dịch SQL Server (dbo.payment_transactions):', 'SQL Server Payment Audit Log (dbo.payment_transactions):')}
              </strong>
              {transactions.slice(0, 3).map((txRow, idx) => (
                <div
                  key={idx}
                  style={{
                    fontSize: '0.75rem',
                    color: '#475569',
                    padding: '4px 0',
                    borderTop: idx > 0 ? '1px solid #e2e8f0' : 'none',
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '8px'
                  }}
                >
                  <span>
                    <strong>#{txRow.gateway_tx_id}</strong> • {txRow.tx_status}
                  </span>
                  <span>
                    {tx('Thực nhận:', 'Received:')} <strong>{formatPrice(txRow.paid_amount || 0)}</strong>
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* FOOTER */}
        <div className="ticket-modal-footer">
          {isPaymentVerified && (
            <button className="btn btn-outline" onClick={() => window.print()}>
              <Printer size={16} />
              <span>{tx('In / Lưu Vé PDF', 'Print / Save PDF Ticket')}</span>
            </button>
          )}
          <button
            className="btn btn-primary"
            onClick={() => {
              onClose();
              onOpenMyTrips();
            }}
          >
            <span>{tx('Xem Danh Sách Chuyến Đi', 'View My Trips')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
