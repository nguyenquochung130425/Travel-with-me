import React, { useState, useEffect } from 'react';
import {
  X, Star, MapPin, Calendar, Plane, Bus, CheckCircle2,
  XCircle, AlertCircle, Users, ArrowRight, ShieldCheck, MessageSquare, Map
} from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

export function TourDetailModal({ tour, onClose, onStartBooking }) {
  const { language, formatPrice, t, tx, translateCity, formatDuration } = useLocale();
  const [activeTab, setActiveTab] = useState('itinerary'); // 'itinerary' | 'policy' | 'reviews' | 'map'
  const [selectedScheduleId, setSelectedScheduleId] = useState(
    tour.schedules[0] ? tour.schedules[0].id : null
  );
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [reviewsList, setReviewsList] = useState(tour.reviews || []);
  const [bookingError, setBookingError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/reviews?tourId=${encodeURIComponent(tour.id)}`, { signal: controller.signal })
      .then((res) => res.json())
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setReviewsList(res.data);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [tour.id]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Passenger counts
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [infants, setInfants] = useState(0);

  const selectedSchedule =
    tour.schedules.find((s) => s.id === selectedScheduleId) || tour.schedules[0];

  const availableSlots = selectedSchedule
    ? selectedSchedule.maxCapacity - selectedSchedule.bookedSlots
    : 0;

  // Tổng tiền tạm tính
  const totalPrice = selectedSchedule
    ? adults * selectedSchedule.adultPrice +
      children * selectedSchedule.childPrice +
      infants * selectedSchedule.infantPrice
    : 0;

  const handleProceedBooking = () => {
    setBookingError('');
    if (!selectedSchedule) {
      setBookingError(tx('Chưa có lịch khởi hành khả dụng cho tour này.', 'No available departure schedule for this tour yet.'));
      return;
    }
    if (availableSlots < adults + children) {
      setBookingError(
        tx(
          `Rất tiếc! Đợt khởi hành này chỉ còn ${Math.max(0, availableSlots)} chỗ trống.`,
          `Sorry! Only ${Math.max(0, availableSlots)} spot(s) left for this departure.`
        )
      );
      return;
    }
    onStartBooking({
      tour,
      schedule: selectedSchedule,
      numAdults: adults,
      numChildren: children,
      numInfants: infants,
      totalPrice
    });
  };

  const images = tour.albumImages && tour.albumImages.length > 0 ? tour.albumImages : [tour.thumbnailUrl];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-dialog detail-modal-dialog" onClick={(e) => e.stopPropagation()}>
        {/* Header bar */}
        <div className="detail-modal-header">
          <div className="header-tags">
            <span className="badge badge-emerald">
              {formatDuration(tour.durationDays, tour.durationNights)}
            </span>
            <span className="badge badge-blue">
              {tour.transportType === 'PLANE' ? <Plane size={12} /> : <Bus size={12} />}
              {tour.transportType === 'PLANE'
                ? tx(' Máy bay khứ hồi', ' Round-trip Flight')
                : tx(' Xe Limousine VIP', ' VIP Limousine Coach')}
            </span>
            <span className="badge badge-amber">
              <Star size={12} fill="#92400e" /> {tour.ratingAverage} ({tour.reviewCount} {tx('đánh giá', 'reviews')})
            </span>
          </div>

          <button className="btn-close-modal" onClick={onClose} title={tx('Đóng', 'Close')}>
            <X size={22} />
          </button>
        </div>

        {/* Modal Scroll Body */}
        <div className="detail-modal-body">
          {/* Main Title */}
          <h2 className="detail-tour-title">{tour.title}</h2>
          <div className="detail-route-info">
            <MapPin size={16} className="text-primary-600" />
            <span>
              {tx('Khởi hành:', 'Departure:')} <strong>{translateCity(tour.departureCity)}</strong> — {tx('Điểm đến:', 'Destination:')}{' '}
              <strong>{translateCity(tour.destinationCity)}</strong>
            </span>
          </div>

          {/* Photo Gallery with Thumbnail selector */}
          <div className="gallery-wrapper">
            <div className="main-image-box">
              <img src={images[activeImageIndex]} alt={tour.title} className="main-display-img" />
            </div>
            {images.length > 1 && (
              <div className="thumbnail-strip">
                {images.map((img, idx) => (
                  <div
                    key={idx}
                    className={`thumb-box ${activeImageIndex === idx ? 'thumb-active' : ''}`}
                    onClick={() => setActiveImageIndex(idx)}
                  >
                    <img src={img} alt="preview" />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 2-Column Grid: Left Content / Right Booking Box */}
          <div className="detail-layout-grid">
            {/* LEFT COLUMN: Itinerary & Details */}
            <div className="detail-left-content">
              {/* Tabs Navigation */}
              <div className="detail-nav-tabs">
                <button
                  className={`tab-btn ${activeTab === 'itinerary' ? 'active' : ''}`}
                  onClick={() => setActiveTab('itinerary')}
                >
                  <Calendar size={16} />
                  <span>{tx('Lịch trình chi tiết', 'Detailed Itinerary')}</span>
                </button>
                <button
                  className={`tab-btn ${activeTab === 'policy' ? 'active' : ''}`}
                  onClick={() => setActiveTab('policy')}
                >
                  <ShieldCheck size={16} />
                  <span>{tx('Dịch vụ & Chính sách', 'Services & Policy')}</span>
                </button>
                <button
                  className={`tab-btn ${activeTab === 'map' ? 'active' : ''}`}
                  onClick={() => setActiveTab('map')}
                >
                  <Map size={16} />
                  <span>{tx('Bản đồ lộ trình', 'Route Map')}</span>
                </button>
                <button
                  className={`tab-btn ${activeTab === 'reviews' ? 'active' : ''}`}
                  onClick={() => setActiveTab('reviews')}
                >
                  <MessageSquare size={16} />
                  <span>{tx('Đánh giá', 'Reviews')} ({tour.reviewCount})</span>
                </button>
              </div>

              {/* Tab 1: Itinerary */}
              {activeTab === 'itinerary' && (
                <div className="tab-pane animate-fade-in">
                  <div className="overview-text-box">
                    <p>{tour.overviewDescription}</p>
                  </div>

                  <div className="itinerary-timeline">
                    {tour.itineraries.map((item) => (
                      <div key={item.dayNumber} className="timeline-node">
                        <div className="timeline-day-badge">
                          <span>{tx('Ngày', 'Day')} {item.dayNumber}</span>
                        </div>
                        <div className="timeline-card">
                          <h4 className="timeline-title">{item.title}</h4>
                          <p className="timeline-desc">{item.description}</p>
                          
                          {/* Activities pills */}
                          {item.activities && item.activities.length > 0 && (
                            <div className="timeline-activities">
                              {item.activities.map((act, i) => (
                                <span key={i} className="act-pill">
                                  ✓ {act}
                                </span>
                              ))}
                            </div>
                          )}

                          <div className="timeline-meta-footer">
                            <span>🍽️ {tx('Bữa ăn:', 'Meals:')} <strong>{item.meals || tx('Theo chương trình', 'Per itinerary')}</strong></span>
                            <span>🏨 {tx('Khách sạn:', 'Hotel:')} <strong>{item.hotel || tx('Khách sạn cao cấp', 'Deluxe Hotel')}</strong></span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tab 2: Policy & Services */}
              {activeTab === 'policy' && (
                <div className="tab-pane animate-fade-in">
                  <div className="services-box-grid">
                    <div className="service-column service-inclusions">
                      <div className="service-col-header text-emerald">
                        <CheckCircle2 size={18} />
                        <h4>{tx('Dịch vụ bao gồm (Inclusions)', 'Inclusions')}</h4>
                      </div>
                      <p className="service-desc">{tour.inclusions}</p>
                    </div>

                    <div className="service-column service-exclusions">
                      <div className="service-col-header text-rose">
                        <XCircle size={18} />
                        <h4>{tx('Dịch vụ chưa bao gồm (Exclusions)', 'Exclusions')}</h4>
                      </div>
                      <p className="service-desc">{tour.exclusions}</p>
                    </div>
                  </div>

                  {/* Cancellation Policy */}
                  <div className="cancellation-policy-box">
                    <div className="policy-header">
                      <AlertCircle size={18} className="text-amber" />
                      <h4>{tx('Chính sách hoàn tiền & Hủy vé', 'Cancellation & Refund Policy')}</h4>
                    </div>
                    <p>{tour.cancellationPolicy}</p>
                    <div className="policy-table">
                      <div className="policy-row">
                        <span>{tx('Trước ngày khởi hành >= 15 ngày', '>= 15 days before departure')}</span>
                        <strong className="text-emerald">{tx('Hoàn lại 100%', '100% Refund')}</strong>
                      </div>
                      <div className="policy-row">
                        <span>{tx('Trước ngày khởi hành 7 - 14 ngày', '7 - 14 days before departure')}</span>
                        <strong className="text-emerald">{tx('Hoàn lại 70%', '70% Refund')}</strong>
                      </div>
                      <div className="policy-row">
                        <span>{tx('Trước ngày khởi hành 3 - 6 ngày', '3 - 6 days before departure')}</span>
                        <strong className="text-amber">{tx('Hoàn lại 50%', '50% Refund')}</strong>
                      </div>
                      <div className="policy-row">
                        <span>{tx('Dưới 3 ngày trước khởi hành', 'Under 3 days before departure')}</span>
                        <strong className="text-rose">{tx('Không hoàn tiền', 'Non-refundable')}</strong>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 3: Interactive Route Map Simulation */}
              {activeTab === 'map' && (
                <div className="tab-pane animate-fade-in">
                  <div className="map-simulation-card">
                    <div className="map-badge-header">
                      <MapPin size={16} />
                      <span>{tx('Lộ trình các điểm dừng chân nổi bật', 'Highlighted Route Stops')}</span>
                    </div>
                    <div className="map-graphic-box">
                      <div className="map-road-track">
                        <div className="map-stop-point" style={{ left: '10%' }}>
                          <div className="pin-point start-pin">1</div>
                          <span className="point-name">{translateCity(tour.departureCity)} ({tx('Đón khách', 'Pickup')})</span>
                        </div>
                        <div className="map-stop-point" style={{ left: '45%' }}>
                          <div className="pin-point way-pin">2</div>
                          <span className="point-name">{tx('Danh thắng trọng điểm', 'Key Landmarks')}</span>
                        </div>
                        <div className="map-stop-point" style={{ left: '85%' }}>
                          <div className="pin-point end-pin">3</div>
                          <span className="point-name">{translateCity(tour.destinationCity)}</span>
                        </div>
                      </div>
                    </div>
                    <p className="map-hint">
                      {tx(
                        'Bản đồ tích hợp hiển thị đầy đủ các điểm tham quan, trạm dừng chân và khách sạn lưu trú trong tour.',
                        'Interactive route view highlighting attractions, rest stops, and partner hotels along the journey.'
                      )}
                    </p>
                  </div>
                </div>
              )}

              {/* Tab 4: Reviews */}
              {activeTab === 'reviews' && (
                <div className="tab-pane animate-fade-in">
                  <div className="reviews-summary-bar">
                    <div className="score-big">
                      <Star size={32} className="star-filled" />
                      <span>{tour.ratingAverage}</span>
                      <small>/ 5.0</small>
                    </div>
                    <div className="summary-text">
                      <strong>{tx('100% Đánh giá từ khách hàng đã tham gia chuyến đi', '100% Reviews from Verified Travelers')}</strong>
                      <p>{tx('Mọi nhận xét đều được xác thực thông qua mã vé điện tử QR hoàn thành tour.', 'Every review is verified via completed QR E-Ticket bookings.')}</p>
                    </div>
                  </div>

                  <div className="reviews-list">
                    {reviewsList && reviewsList.length > 0 ? (
                      reviewsList.map((rev) => (
                        <div key={rev.id} className="review-item-card">
                          <div className="review-user-row">
                            <img src={rev.authorAvatar || rev.author_avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=150&q=80'} alt={rev.authorName || rev.author_name} className="rev-avatar" />
                            <div className="rev-meta-info">
                              <div className="rev-name-row">
                                <span className="rev-name">{rev.authorName || rev.author_name}</span>
                                <span className="rev-verified-badge" title={tx('Đã hoàn thành chuyến đi thực tế trên hệ thống', 'Verified completed trip')}>
                                  <CheckCircle2 size={13} className="text-emerald" />
                                  <span>{t('verifiedTrip')}</span>
                                </span>
                              </div>
                              <div className="rev-stars">
                                {[...Array(Number(rev.rating) || 5)].map((_, i) => (
                                  <Star key={i} size={13} className="star-filled" />
                                ))}
                                <span className="rev-date">{rev.date || (rev.created_at ? new Date(rev.created_at).toLocaleDateString(language === 'en' ? 'en-US' : 'vi-VN') : '')}</span>
                              </div>
                            </div>
                          </div>
                          <p className="rev-comment">{rev.comment}</p>
                          {rev.photos && rev.photos.length > 0 && (
                            <div className="rev-photos-row">
                              {rev.photos.map((p, i) => (
                                <img key={i} src={p} alt="user photo" className="rev-photo-thumb" />
                              ))}
                            </div>
                          )}

                          {/* Official Admin Reply */}
                          {(rev.adminReply || rev.admin_reply) && (
                            <div className="rev-admin-reply-box animate-fade-in">
                              <div className="admin-reply-head">
                                <div className="admin-reply-title">
                                  <ShieldCheck size={14} className="text-cyan" />
                                  <span>{t('adminReplyBadge')}</span>
                                </div>
                                {(rev.adminReplyAt || rev.admin_reply_at) && (
                                  <span className="admin-reply-date">
                                    {/^\d{4}-\d{2}-\d{2}/.test(String(rev.adminReplyAt || rev.admin_reply_at))
                                      ? new Date(rev.adminReplyAt || rev.admin_reply_at).toLocaleDateString('vi-VN')
                                      : String(rev.adminReplyAt || rev.admin_reply_at)}
                                  </span>
                                )}
                              </div>
                              <p className="admin-reply-text">{rev.adminReply || rev.admin_reply}</p>
                            </div>
                          )}
                        </div>
                      ))
                    ) : (
                      <p className="text-muted">{tx('Chưa có đánh giá nào cho tour này.', 'No reviews yet for this tour.')}</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: Sticky Booking Calculation Widget */}
            <div className="detail-right-booking">
              <div className="booking-widget-card glass-panel">
                <div className="widget-header">
                  <span className="widget-tag">{t('fromPrice')}</span>
                  <div className="widget-price">
                    {selectedSchedule ? formatPrice(selectedSchedule.adultPrice) : formatPrice(0)} 
                    <span className="currency"> / {t('perPerson')}</span>
                  </div>
                </div>

                {/* Select Departure Date */}
                <div className="widget-section">
                  <label className="widget-label">
                    <Calendar size={16} className="text-primary-600" />
                    <span>{tx('Chọn Ngày Khởi Hành:', 'Select Departure Date:')}</span>
                  </label>
                  <div className="schedules-radio-list">
                    {tour.schedules.map((sch) => {
                      const slots = sch.maxCapacity - sch.bookedSlots;
                      const isSoldOut = slots <= 0;
                      return (
                        <div
                          key={sch.id}
                          className={`schedule-option ${selectedScheduleId === sch.id ? 'selected' : ''} ${isSoldOut ? 'disabled' : ''}`}
                          onClick={() => !isSoldOut && setSelectedScheduleId(sch.id)}
                        >
                          <div className="sch-dates">
                            <strong>{sch.departureDate}</strong>
                            <small>{tx('Đến', 'Until')} {sch.returnDate}</small>
                          </div>
                          <div className="sch-slots-badge">
                            {isSoldOut ? (
                              <span className="text-rose font-bold">{t('soldOut')}</span>
                            ) : (
                              <span className="text-emerald">{tx(`Còn ${slots} chỗ`, `${slots} slots left`)}</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Passenger Counters */}
                <div className="widget-section">
                  <label className="widget-label">
                    <Users size={16} className="text-primary-600" />
                    <span>{tx('Số lượng hành khách:', 'Passengers:')}</span>
                  </label>
                  
                  {/* Adult */}
                  <div className="counter-row">
                    <div>
                      <div className="counter-title">{tx('Người lớn', 'Adults')}</div>
                      <div className="counter-desc">&gt;= {tx('12 tuổi', '12 yrs+')}</div>
                    </div>
                    <div className="counter-controls">
                      <button
                        className="counter-btn"
                        onClick={() => setAdults(Math.max(1, adults - 1))}
                      >
                        -
                      </button>
                      <span className="counter-value">{adults}</span>
                      <button
                        className="counter-btn"
                        onClick={() => setAdults(adults + 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Child */}
                  <div className="counter-row">
                    <div>
                      <div className="counter-title">{tx('Trẻ em', 'Children')}</div>
                      <div className="counter-desc">{tx('2 - 11 tuổi (75% giá)', '2 - 11 yrs (75% fare)')}</div>
                    </div>
                    <div className="counter-controls">
                      <button
                        className="counter-btn"
                        onClick={() => setChildren(Math.max(0, children - 1))}
                      >
                        -
                      </button>
                      <span className="counter-value">{children}</span>
                      <button
                        className="counter-btn"
                        onClick={() => setChildren(children + 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Infant */}
                  <div className="counter-row">
                    <div>
                      <div className="counter-title">{tx('Em bé', 'Infants')}</div>
                      <div className="counter-desc">&lt; {tx('2 tuổi (Bảo hiểm)', '2 yrs (Insurance)')}</div>
                    </div>
                    <div className="counter-controls">
                      <button
                        className="counter-btn"
                        onClick={() => setInfants(Math.max(0, infants - 1))}
                      >
                        -
                      </button>
                      <span className="counter-value">{infants}</span>
                      <button
                        className="counter-btn"
                        onClick={() => setInfants(infants + 1)}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                {/* Instant Pricing Breakdown */}
                <div className="widget-price-breakdown">
                  <div className="breakdown-row">
                    <span>{tx('Người lớn', 'Adults')} ({adults} x {formatPrice(selectedSchedule?.adultPrice || 0)}):</span>
                    <span>{formatPrice(adults * (selectedSchedule?.adultPrice || 0))}</span>
                  </div>
                  {children > 0 && (
                    <div className="breakdown-row">
                      <span>{tx('Trẻ em', 'Children')} ({children} x {formatPrice(selectedSchedule?.childPrice || 0)}):</span>
                      <span>{formatPrice(children * (selectedSchedule?.childPrice || 0))}</span>
                    </div>
                  )}
                  {infants > 0 && (
                    <div className="breakdown-row">
                      <span>{tx('Em bé', 'Infants')} ({infants} x {formatPrice(selectedSchedule?.infantPrice || 0)}):</span>
                      <span>{formatPrice(infants * (selectedSchedule?.infantPrice || 0))}</span>
                    </div>
                  )}
                  <div className="breakdown-divider"></div>
                  <div className="breakdown-total">
                    <span>{tx('Tổng tiền tạm tính:', 'Estimated Total:')}</span>
                    <strong className="total-val">{formatPrice(totalPrice)}</strong>
                  </div>
                </div>

                {/* Action Button */}
                {bookingError && (
                  <p className="auth-error" style={{ marginBottom: '10px' }}>{bookingError}</p>
                )}
                <button
                  className="btn btn-accent btn-block btn-booking-submit animate-glow"
                  onClick={handleProceedBooking}
                  disabled={availableSlots < adults + children}
                >
                  <span>{tx('Tiến Hành Đặt Tour', 'Proceed to Booking')}</span>
                  <ArrowRight size={18} />
                </button>
                <div className="widget-guarantee">
                  <ShieldCheck size={14} className="text-emerald" />
                  <span>{tx('Giữ chỗ tức thì 15 phút - Xác nhận qua Email & QR', '15-min instant hold • Email & QR E-Ticket confirmation')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
