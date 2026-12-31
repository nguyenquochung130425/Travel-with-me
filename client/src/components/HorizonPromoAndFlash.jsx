import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowRight, Zap
} from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

const PROMO_SLIDES = [
  {
    key: 'ocean',
    code: 'WELCOME2026',
    kickerVi: 'MÃ GIẢM GIÁ DÀNH CHO BẠN',
    kickerEn: 'EXCLUSIVE PROMO FOR YOU',
    titleVi: 'WELCOME2026 — giảm ngay 10% cho đơn đặt tour trực tuyến & tặng bảo hiểm du lịch trọn gói',
    titleEn: 'WELCOME2026 — instant 10% off online tour bookings with complimentary travel insurance',
    ctaVi: 'Đặt ngay & Lưu mã WELCOME2026',
    ctaEn: 'Book & Copy WELCOME2026',
    image: 'https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=1800&q=85',
    altVi: 'Vịnh Hạ Long & Du thuyền nghỉ dưỡng',
    altEn: 'Ha Long Bay Luxury Cruise',
    overlay: 'linear-gradient(90deg, rgba(10,31,92,1) 0%, rgba(10,31,92,0.95) 55%, rgba(10,31,92,0.4) 78%, rgba(10,31,92,0) 100%)'
  },
  {
    key: 'emerald',
    code: 'TRAVEL2026',
    kickerVi: 'ƯU ĐÃI BIỂN ĐẢO 5 SAO',
    kickerEn: '5-STAR ISLAND ESCAPES',
    titleVi: 'TRAVEL2026 — ưu đãi kỳ nghỉ Phú Quốc & Côn Đảo kèm xe đưa đón sân bay khứ hồi miễn phí',
    titleEn: 'TRAVEL2026 — Phu Quoc & Con Dao luxury island deals with complimentary airport transfers',
    ctaVi: 'Lưu mã TRAVEL2026',
    ctaEn: 'Copy Code TRAVEL2026',
    image: 'https://images.unsplash.com/photo-1540202404-a2f29016b523?auto=format&fit=crop&w=1800&q=85',
    altVi: 'Thiên đường Biển Đảo Phú Quốc',
    altEn: 'Phu Quoc Island Paradise',
    overlay: 'linear-gradient(90deg, rgba(6,55,51,1) 0%, rgba(6,55,51,0.94) 55%, rgba(13,148,136,0.4) 78%, rgba(13,148,136,0) 100%)'
  },
  {
    key: 'sunset',
    code: 'SUMMER500K',
    kickerVi: 'CHÀO MÙA LỄ HỘI MIỀN TRUNG',
    kickerEn: 'CENTRAL HERITAGE SPECIAL',
    titleVi: 'SUMMER500K — giảm trực tiếp 500.000đ cho nhóm từ 3 khách đi Đà Nẵng, Hội An & Huế',
    titleEn: 'SUMMER500K — instant 500,000 VND off group bookings to Da Nang, Hoi An & Hue',
    ctaVi: 'Lưu mã SUMMER500K',
    ctaEn: 'Copy Code SUMMER500K',
    image: 'https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=1800&q=85',
    altVi: 'Đà Nẵng - Phố Cổ Hội An',
    altEn: 'Da Nang & Hoi An Ancient Town',
    overlay: 'linear-gradient(90deg, rgba(69,32,12,1) 0%, rgba(88,41,15,0.93) 55%, rgba(146,64,14,0.38) 78%, rgba(146,64,14,0) 100%)'
  },
  {
    key: 'slate',
    code: 'WELCOME2026',
    kickerVi: 'KHÁM PHÁ TÂY BẮC MÙA MÂY',
    kickerEn: 'NORTHERN HIGHLANDS',
    titleVi: 'WELCOME2026 — hành trình Sa Pa – Hà Giang giữ chỗ miễn phí 15 phút & cấp vé QR tức thì',
    titleEn: 'WELCOME2026 — Sapa & Ha Giang journeys with instant 15-min slot hold & QR passes',
    ctaVi: 'Đặt ngay & Lưu mã WELCOME2026',
    ctaEn: 'Book & Copy WELCOME2026',
    image: 'https://images.unsplash.com/photo-1570366583862-f91883984fde?auto=format&fit=crop&w=1800&q=85',
    altVi: 'Sa Pa & Cao nguyên Tây Bắc',
    altEn: 'Sapa & Northwest Mountains',
    overlay: 'linear-gradient(90deg, rgba(15,23,42,1) 0%, rgba(15,23,42,0.94) 55%, rgba(30,41,59,0.4) 78%, rgba(30,41,59,0) 100%)'
  }
];

export function HorizonPromoAndFlash({
  tours = [],
  onSelectTour,
  onQuickFilterTag,
  onScrollToFlashSale,
  showToast
}) {
  const { tx, formatPrice, formatDuration, translateCategory } = useLocale();
  const [slideIndex, setSlideIndex] = useState(0);
  const [isBannerHovered, setIsBannerHovered] = useState(false);
  const [activePill, setActivePill] = useState('');
  const [countdownSeconds, setCountdownSeconds] = useState(4 * 3600 + 38 * 60 + 52);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdownSeconds((prev) => (prev > 1 ? prev - 1 : 5 * 3600));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (isBannerHovered) return undefined;
    const rotator = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % PROMO_SLIDES.length);
    }, 4500);
    return () => clearInterval(rotator);
  }, [isBannerHovered]);

  const currentSlide = PROMO_SLIDES[slideIndex] || PROMO_SLIDES[0];

  const cdHours = String(Math.floor(countdownSeconds / 3600)).padStart(2, '0');
  const cdMins = String(Math.floor((countdownSeconds % 3600) / 60)).padStart(2, '0');
  const cdSecs = String(countdownSeconds % 60).padStart(2, '0');

  const flashDeals = useMemo(() => {
    const list = tours.length > 0 ? tours : [];
    const sorted = [...list].sort((a, b) => (b.ratingAverage || 5) - (a.ratingAverage || 5));
    return sorted.slice(0, 3);
  }, [tours]);

  const handleCopy = (text, message) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => {
        showToast?.(message);
      });
    } else {
      showToast?.(message);
    }
  };

  const handleQuickPill = (pillKey) => {
    setActivePill(pillKey);
    onQuickFilterTag?.(pillKey);
  };

  return (
    <>
      {/* 2. QUICK FILTER PILLS + PROMO BANNER + GRADIENT SWITCHER */}
      <section className="horizon-container horizon-promo-band">
        <div className="quick-pills-toolbar">
          <div className="quick-pills-scroll">
            <button
              type="button"
              className={`quick-filter-pill ${activePill === 'promo' ? 'active' : ''}`}
              onClick={() => handleQuickPill('promo')}
            >
              {tx('Tour Khuyến Mãi', 'Promo Tours')}
            </button>
            <button
              type="button"
              className="quick-filter-pill flash-pill"
              onClick={() => onScrollToFlashSale?.()}
            >
              <span className="ping-dot" />
              <span>{tx('Flash Sale Giờ Vàng', 'Golden Hour Flash Sale')}</span>
            </button>
            <button
              type="button"
              className={`quick-filter-pill ${activePill === 'featured' ? 'active' : ''}`}
              onClick={() => handleQuickPill('featured')}
            >
              {tx('Hành Trình Nổi Bật', 'Top Rated Journeys')}
            </button>
            <button
              type="button"
              className={`quick-filter-pill ${activePill === 'island' ? 'active' : ''}`}
              onClick={() => handleQuickPill('island')}
            >
              {tx('Thiên Đường Biển Đảo', 'Beach & Islands')}
            </button>
            <button
              type="button"
              className={`quick-filter-pill ${activePill === 'luxury' ? 'active' : ''}`}
              onClick={() => handleQuickPill('luxury')}
            >
              {tx('Nghỉ Dưỡng 5 Sao', '5-Star Resorts')}
            </button>
          </div>
        </div>

        {/* PROMO BANNER (AUTO-ROTATING THEMES) */}
        <div
          className="promo-banner-box"
          onMouseEnter={() => setIsBannerHovered(true)}
          onMouseLeave={() => setIsBannerHovered(false)}
        >
          <img
            key={currentSlide.image}
            src={currentSlide.image}
            alt={tx(currentSlide.altVi, currentSlide.altEn)}
            className="promo-banner-img promo-fade-in"
          />
          <div
            className="banner-overlay-dynamic"
            style={{
              position: 'absolute',
              inset: 0,
              transition: 'background 0.7s ease',
              background: currentSlide.overlay
            }}
          />
          <div key={currentSlide.key} className="promo-banner-content promo-fade-in">
            <span className="promo-code-kicker">
              {tx(currentSlide.kickerVi, currentSlide.kickerEn)}
            </span>
            <h2 className="promo-banner-title">
              {tx(currentSlide.titleVi, currentSlide.titleEn)}
            </h2>
            <button
              type="button"
              className="promo-cta-btn"
              onClick={() =>
                handleCopy(
                  currentSlide.code,
                  tx(
                    `Đã sao chép mã ưu đãi "${currentSlide.code}"! Sẵn sàng áp dụng khi đặt tour.`,
                    `Copied promo code "${currentSlide.code}"! Apply it at checkout.`
                  )
                )
              }
            >
              <span>{tx(currentSlide.ctaVi, currentSlide.ctaEn)}</span>
              <ArrowRight size={16} />
            </button>
          </div>

          <div className="promo-slide-dots" aria-hidden="true">
            {PROMO_SLIDES.map((sl, idx) => (
              <span
                key={sl.key}
                className={`promo-slide-dot ${idx === slideIndex ? 'active' : ''}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 3. FLASH SALE GIỜ VÀNG */}
      <section id="flash-sale-section" className="horizon-container flash-sale-wrap">
        <div className="flash-sale-box">
          <div className="flash-sale-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div className="flash-icon-badge">
                <Zap size={24} fill="currentColor" />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.2rem, 2.3vw, 1.55rem)', fontWeight: 800, color: '#fff', margin: 0 }}>
                    {tx('FLASH SALE — DEAL GIỜ CHÓT', 'FLASH SALE — LAST-MINUTE DEALS')}
                  </h2>
                  <span style={{ background: '#f43f5e', color: '#fff', fontSize: '0.66rem', fontWeight: 800, padding: '2px 8px', borderRadius: '6px', textTransform: 'uppercase' }}>
                    {tx('Giảm tới 20%', 'Up to 20% Off')}
                  </span>
                </div>
                <p style={{ margin: '4px 0 0', fontSize: '0.82rem', color: 'rgba(255,255,255,0.82)' }}>
                  {tx('Số lượng chỗ ưu đãi có hạn — Giữ chỗ ngay 15 phút chống hết vé', 'Limited promotional slots — 15-minute instant hold guarantee')}
                </p>
              </div>
            </div>

            <div className="flash-countdown-pill">
              <span style={{ fontSize: '0.76rem', fontWeight: 600, color: 'rgba(255,255,255,0.85)' }}>
                {tx('Kết thúc sau:', 'Ends in:')}
              </span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span className="cd-digit">{cdHours}</span>
                <span>:</span>
                <span className="cd-digit">{cdMins}</span>
                <span>:</span>
                <span className="cd-digit is-secs">{cdSecs}</span>
              </div>
            </div>
          </div>

          {flashDeals.length > 0 && (
            <div className="flash-cards-grid">
              {flashDeals.map((tour, idx) => {
                const prices = (tour.schedules || []).map((s) => Number(s.adultPrice)).filter((p) => p > 0);
                const minPrice = prices.length > 0 ? Math.min(...prices) : 3500000;
                const oldPrice = Math.round((minPrice * 1.18) / 100000) * 100000;
                const sch = tour.schedules?.[0];
                const booked = sch ? sch.bookedSlots : 16;
                const cap = sch ? sch.maxCapacity : 20;
                const remain = Math.max(1, cap - booked);
                const pct = Math.min(92, Math.max(68, Math.round((booked / Math.max(1, cap)) * 100)));

                return (
                  <div key={tour.id} className="flash-card">
                    <div>
                      <div className="flash-card-img-wrap" onClick={() => onSelectTour?.(tour)}>
                        <img src={tour.thumbnailUrl} alt={tour.title} />
                        <span className="flash-discount-pill">-{15 + idx * 2}%</span>
                        <span className="flash-dep-pill">
                          {tx('Khởi hành:', 'Departs:')} {sch?.departureDate || tx('Hàng tuần', 'Weekly')}
                        </span>
                      </div>
                      <div style={{ padding: '16px 16px 10px' }}>
                        <div style={{ fontSize: '0.68rem', fontWeight: 800, color: '#0d9488', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '4px' }}>
                          {translateCategory(tour.categoryName)} • {formatDuration(tour.durationDays, tour.durationNights)}
                        </div>
                        <h3
                          onClick={() => onSelectTour?.(tour)}
                          style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.96rem', color: '#0f172a', cursor: 'pointer', margin: 0, lineHeight: 1.4 }}
                        >
                          {tour.title}
                        </h3>
                      </div>
                    </div>

                    <div style={{ padding: '10px 16px 16px', borderTop: '1px solid #eff4f8', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', marginBottom: '5px' }}>
                          <span style={{ color: '#e11d48', fontWeight: 700 }}>
                            🔥 {tx(`Chỉ còn ${remain} suất ưu đãi`, `Only ${remain} spots left`)}
                          </span>
                          <span style={{ color: '#64748b' }}>
                            {tx('Đã đặt', 'Booked')} {booked}/{cap}
                          </span>
                        </div>
                        <div style={{ width: '100%', height: '6px', background: '#eff4f8', borderRadius: '9999px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${pct}%`, background: '#f43f5e', borderRadius: '9999px' }} />
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
                        <div>
                          <div style={{ fontSize: '0.74rem', color: '#64748b', textDecoration: 'line-through' }}>
                            {formatPrice(oldPrice)}
                          </div>
                          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 800, color: '#e11d48' }}>
                            {formatPrice(minPrice)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectTour?.(tour)}
                          style={{
                            padding: '8px 16px',
                            borderRadius: '11px',
                            border: 'none',
                            background: 'var(--horizon-ocean)',
                            color: '#ffffff',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            cursor: 'pointer'
                          }}
                        >
                          {tx('Giữ chỗ ngay', 'Book Flash Deal')}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

