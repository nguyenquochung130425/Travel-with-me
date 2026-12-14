import React, { useState } from 'react';
import { X, Calendar, QrCode, Star, RotateCcw, CreditCard, Lock } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

export function MyTripsModal({
  bookings,
  onClose,
  onViewTicket,
  onOpenReview,
  onCancelBooking
}) {
  const { tx, formatPrice } = useLocale();
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'UPCOMING' | 'COMPLETED' | 'CANCELLED'

  const filteredBookings = bookings.filter((b) => {
    if (activeTab === 'all') return true;
    if (activeTab === 'UPCOMING') {
      return (
        b.status === 'CONFIRMED' ||
        b.status === 'PAID' ||
        b.status === 'PENDING_PAYMENT'
      );
    }
    if (activeTab === 'COMPLETED') return b.status === 'COMPLETED';
    if (activeTab === 'CANCELLED') {
      return (
        b.status === 'CANCELLED' ||
        b.status === 'REFUNDED' ||
        b.status === 'EXPIRED' ||
        b.status === 'PAYMENT_FAILED'
      );
    }
    return true;
  });

  const getStatusBadge = (b) => {
    if (b.paymentStatus === 'AMOUNT_MISMATCH') {
      return <span className="badge badge-rose">{tx('Sai Số Tiền (Chưa cấp vé QR)', 'Amount Mismatch (QR Locked)')}</span>;
    }
    switch (b.status) {
      case 'CONFIRMED':
      case 'PAID':
        return <span className="badge badge-emerald">{tx('Đã Thanh Toán & Cấp Vé QR', 'Paid & QR Issued')}</span>;
      case 'COMPLETED':
        return <span className="badge badge-blue">{tx('Đã Hoàn Thành', 'Completed')}</span>;
      case 'REFUNDED':
        return <span className="badge badge-amber">{tx('Đã Hoàn Tiền', 'Refunded')}</span>;
      case 'CANCELLED':
        return <span className="badge badge-rose">{tx('Đã Hủy Vé', 'Cancelled')}</span>;
      case 'EXPIRED':
        return <span className="badge badge-rose">{tx('Quá Hạn Thanh Toán', 'Payment Expired')}</span>;
      case 'PAYMENT_FAILED':
        return <span className="badge badge-rose">{tx('Thanh Toán Thất Bại', 'Payment Failed')}</span>;
      case 'PENDING_PAYMENT':
        return <span className="badge badge-amber">{tx('Chờ Thanh Toán VietQR', 'Awaiting VietQR Payment')}</span>;
      default:
        return <span className="badge badge-blue">{b.status}</span>;
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog mytrips-dialog" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="mytrips-header">
          <div className="mytrips-title-group">
            <h3>{tx('Lịch Sử Chuyến Đi Của Tôi', 'My Trip History')}</h3>
            <p>{tx('Quản lý các chuyến đi đã đặt, đối soát thanh toán VietQR, tải vé điện tử hoặc gửi đánh giá', 'Manage booked tours, reconcile VietQR payments, download QR E-Tickets, or post reviews')}</p>
          </div>
          <button className="btn-close-modal" onClick={onClose}>
            <X size={20} />
          </button>
        </div>

        {/* Tabs Bar */}
        <div className="mytrips-tabs-bar">
          <button
            className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`}
            onClick={() => setActiveTab('all')}
          >
            {tx('Tất cả', 'All')} ({bookings.length})
          </button>
          <button
            className={`tab-btn ${activeTab === 'UPCOMING' ? 'active' : ''}`}
            onClick={() => setActiveTab('UPCOMING')}
          >
            {tx('Sắp khởi hành', 'Upcoming')}
          </button>
          <button
            className={`tab-btn ${activeTab === 'COMPLETED' ? 'active' : ''}`}
            onClick={() => setActiveTab('COMPLETED')}
          >
            {tx('Đã hoàn thành', 'Completed')}
          </button>
          <button
            className={`tab-btn ${activeTab === 'CANCELLED' ? 'active' : ''}`}
            onClick={() => setActiveTab('CANCELLED')}
          >
            {tx('Đã hủy / Quá hạn', 'Cancelled / Expired')}
          </button>
        </div>

        {/* Trips List Body */}
        <div className="mytrips-body">
          {filteredBookings.length === 0 ? (
            <div className="empty-trips-view" style={{ textAlign: 'center', padding: '48px 20px' }}>
              <div style={{ fontSize: '42px', marginBottom: '14px' }}>✈️</div>
              <h4 style={{ fontSize: '17px', fontWeight: '600', marginBottom: '8px', color: '#1e293b' }}>
                {activeTab === 'all'
                  ? tx('Bạn chưa có chuyến đi nào', 'You have no bookings yet')
                  : tx('Không có chuyến đi nào trong mục này', 'No trips found in this tab')}
              </h4>
              <p style={{ color: '#64748b', fontSize: '14px', maxWidth: '380px', margin: '0 auto 20px', lineHeight: '1.5' }}>
                {activeTab === 'all'
                  ? tx('Lịch sử chuyến đi sẽ xuất hiện tại đây sau khi bạn đặt tour thành công trên hệ thống.', 'Your trip history will appear here once you complete a tour booking.')
                  : tx('Hãy kiểm tra các tab khác hoặc đặt thêm các hành trình khám phá mới nhé.', 'Check other tabs or book your next signature journey.')}
              </p>
              {activeTab === 'all' && (
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    onClose();
                    const el = document.getElementById('catalog-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', margin: '0 auto' }}
                >
                  <span>{tx('Khám Phá Tour Ngay', 'Explore Tours Now')}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="trips-cards-list">
              {filteredBookings.map((b) => {
                const isPaidWithQr =
                  b.paymentStatus === 'PAID' &&
                  (b.status === 'CONFIRMED' || b.status === 'PAID' || b.status === 'COMPLETED') &&
                  Boolean(b.qrCodeToken);

                return (
                  <div key={b.id} className="trip-booking-card animate-fade-in">
                    <div className="trip-thumb-box">
                      <img src={b.tourImage} alt="tour" className="trip-thumb-img" />
                    </div>

                    <div className="trip-details-box">
                      <div className="trip-top-row">
                        <span className="booking-code-chip">{tx('Mã:', 'Code:')} {b.bookingCode}</span>
                        {getStatusBadge(b)}
                      </div>

                      <h4 className="trip-tour-title">{b.tourTitle}</h4>

                      <div className="trip-meta-row">
                        <span>
                          <Calendar size={14} className="inline mr-1 text-primary-600" />
                          {tx('Khởi hành:', 'Departure:')} <strong>{b.departureDate}</strong> - {tx('Về:', 'Return:')} <strong>{b.returnDate}</strong>
                        </span>
                        <span>{tx('Hành khách:', 'Guests:')} <strong>{b.totalPassengers} {tx('người', 'pax')}</strong></span>
                      </div>

                      <div className="trip-footer-row">
                        <div className="trip-price">
                          <span className="price-label">{tx('Tổng thanh toán:', 'Total Paid:')}</span>
                          <strong className="text-emerald">
                            {formatPrice(b.finalAmount || 0)}
                          </strong>
                        </div>

                        {/* Action buttons */}
                        <div className="trip-actions-group">
                          {isPaidWithQr ? (
                            <button
                              className="btn btn-outline btn-sm"
                              onClick={() => onViewTicket(b)}
                            >
                              <QrCode size={15} />
                              <span>{tx('Xem Vé Điện Tử QR', 'View QR E-Ticket')}</span>
                            </button>
                          ) : b.status === 'PENDING_PAYMENT' ? (
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => onViewTicket(b)}
                            >
                              <CreditCard size={15} />
                              <span>{tx('Thanh Toán VietQR & Nhận Vé', 'Pay VietQR & Unlock Ticket')}</span>
                            </button>
                          ) : (
                            <span
                              style={{
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: '4px',
                                fontSize: '0.76rem',
                                color: '#94a3b8',
                                fontWeight: 600
                              }}
                            >
                              <Lock size={13} /> {tx('Vé QR đã đóng', 'QR Ticket Closed')}
                            </span>
                          )}

                          {/* Review Button: only available if COMPLETED */}
                          {b.status === 'COMPLETED' && (
                            <button
                              className="btn btn-accent btn-sm"
                              onClick={() => onOpenReview(b)}
                            >
                              <Star size={15} />
                              <span>{tx('Đánh Giá Chuyến Đi', 'Write a Review')}</span>
                            </button>
                          )}

                          {/* Cancel Button */}
                          {(b.status === 'CONFIRMED' ||
                            b.status === 'PAID' ||
                            b.status === 'PENDING_PAYMENT') && (
                            <button
                              className="btn btn-ghost btn-sm text-rose"
                              onClick={() => onCancelBooking(b)}
                            >
                              <RotateCcw size={14} />
                              <span>{tx('Hủy Vé', 'Cancel Booking')}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
