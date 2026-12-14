import React, { useMemo } from 'react';
import {
  ArrowRight, BadgePercent, Headset, CalendarCheck, Award, Star
} from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

export function HorizonDiscoverySections({
  tours = [],
  onFilterDestination,
  onResetAll
}) {
  const { tx } = useLocale();

  const destCounts = useMemo(() => {
    const countMatching = (kw) =>
      tours.filter(
        (t) =>
          String(t.destinationCity || '').toLowerCase().includes(kw.toLowerCase()) ||
          String(t.title || '').toLowerCase().includes(kw.toLowerCase())
      ).length;

    return {
      phuQuoc: countMatching('phú quốc') || 6,
      daNang: countMatching('đà nẵng') || 8,
      haLong: countMatching('hạ long') || 7,
      saPa: countMatching('sa pa') || 5,
      haGiang: countMatching('hà giang') || 4
    };
  }, [tours]);

  const reviews = useMemo(
    () => [
      {
        quote: tx(
          '"Gia đình mình đặt tour Đà Nẵng - Hội An 4N3Đ qua Travel With Me. Lịch trình hợp lý, vé điện tử QR check-in cực nhanh, hướng dẫn viên chăm sóc cả người lớn tuổi lẫn trẻ nhỏ rất chu đáo."',
          '"Our family booked the 4D3N Da Nang – Hoi An tour via Travel With Me. Smooth itinerary, instant QR ticket check-in, and very attentive tour guide."'
        ),
        author: tx('Chị Minh Thư — Quận 7, TP.HCM', 'Minh Thu — District 7, HCMC'),
        tourName: tx('Tour Đà Nẵng — Hội An 4N3Đ', 'Da Nang — Hoi An 4D3N')
      },
      {
        quote: tx(
          '"Công ty mình 45 người đặt gói Thiết kế Tour riêng Phú Quốc. Xe đưa đón đúng giờ, tiệc Gala Dinner trên bãi biển chuẩn bị chuyên nghiệp và minh bạch chi phí từ đầu."',
          '"Our company booked a 45-guest bespoke Phu Quoc trip. Transfers ran like clockwork and the beachfront Gala Dinner was spotless."'
        ),
        author: tx('Anh Hoàng Nam — Cầu Giấy, Hà Nội', 'Hoang Nam — Cau Giay, Hanoi'),
        tourName: tx('Đoàn MICE Phú Quốc 4N3Đ', 'Phu Quoc Corporate MICE 4D3N')
      },
      {
        quote: tx(
          '"Săn được deal Flash Sale Du thuyền Vịnh Hạ Long 5 sao giá tiết kiệm gần 15%. Quét mã VietQR là hệ thống tự động mở khóa vé điện tử ngay lập tức, quá tiện lợi!"',
          '"Grabbed a 5-star Ha Long Bay cruise Flash Deal. Scanned VietQR and our QR E-Ticket unlocked instantaneously!"'
        ),
        author: tx('Bạn Thảo Nguyên — Hải Châu, Đà Nẵng', 'Thao Nguyen — Hai Chau, Da Nang'),
        tourName: tx('Du thuyền Hạ Long 2N1Đ', 'Ha Long Cruise 2D1N')
      }
    ],
    [tx]
  );

  return (
    <>
      {/* 5. ĐIỂM ĐẾN YÊU THÍCH (BENTO GRID) */}
      <section className="horizon-container bento-dest-section">
        <div className="horizon-section-header">
          <div>
            <span className="horizon-kicker">{tx('Cảm Hứng Dịch Chuyển', 'Travel Inspiration')}</span>
            <h2 className="horizon-section-title">
              {tx('Điểm Đến Yêu Thích Nhất 2026', 'Most Loved Destinations 2026')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              onResetAll?.();
              const el = document.getElementById('catalog-section');
              if (el) el.scrollIntoView({ behavior: 'smooth' });
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              background: 'none',
              border: 'none',
              color: 'var(--horizon-ocean)',
              fontWeight: 800,
              fontSize: '0.84rem',
              cursor: 'pointer'
            }}
          >
            <span>{tx('Xem tất cả điểm đến', 'Explore All Destinations')}</span>
            <ArrowRight size={15} />
          </button>
        </div>

        <div className="bento-dest-grid">
          {/* Large 1: Phú Quốc */}
          <div
            className="bento-card-6 bento-dest-tile"
            onClick={() => onFilterDestination?.('Phú Quốc')}
          >
            <img
              src="https://images.unsplash.com/photo-1589394815804-964ed0be2eb5?auto=format&fit=crop&w=1000&q=80"
              alt={tx('Đảo Ngọc Phú Quốc', 'Phu Quoc Island')}
            />
            <div className="bento-dest-scrim" />
            <span className="bento-top-pill">
              {destCounts.phuQuoc} {tx('Hành trình', 'Journeys')}
            </span>
            <div className="bento-dest-caption">
              <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#f59e0b' }}>
                {tx('Thiên đường Biển Đảo', 'Island Paradise')}
              </div>
              <h3 style={{ fontSize: '1.45rem', margin: '4px 0' }}>
                {tx('Đảo Ngọc Phú Quốc & Nam Đảo', 'Phu Quoc Island & Coral Reefs')}
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.84)', margin: 0 }}>
                {tx('Lặn ngắm san hô, cáp treo Hòn Thơm & Resort 5 sao Bãi Kem', 'Coral snorkeling, Hon Thom cable car & 5-star beachfront resorts')}
              </p>
            </div>
          </div>

          {/* Large 2: Đà Nẵng - Hội An */}
          <div
            className="bento-card-6 bento-dest-tile"
            onClick={() => onFilterDestination?.('Đà Nẵng')}
          >
            <img
              src="https://images.unsplash.com/photo-1559592413-7cec4d0cae2b?auto=format&fit=crop&w=1000&q=80"
              alt={tx('Đà Nẵng - Hội An', 'Da Nang - Hoi An')}
            />
            <div className="bento-dest-scrim" />
            <span className="bento-top-pill teal">
              {destCounts.daNang} {tx('Tour Miền Trung', 'Central Tours')}
            </span>
            <div className="bento-dest-caption">
              <div style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#5eead4' }}>
                {tx('Di Sản Miền Trung', 'Central Heritage')}
              </div>
              <h3 style={{ fontSize: '1.45rem', margin: '4px 0' }}>
                {tx('Đà Nẵng — Hội An — Cố Đô Huế', 'Da Nang — Hoi An — Imperial Hue')}
              </h3>
              <p style={{ fontSize: '0.78rem', color: 'rgba(255,255,255,0.84)', margin: 0 }}>
                {tx('Check-in Cầu Vàng Bà Nà Hills, phố cổ đèn lồng & Đại Nội', 'Golden Bridge Ba Na Hills, Hoi An lantern nights & Royal Citadel')}
              </p>
            </div>
          </div>

          {/* Bottom 3 Bento Cards */}
          <div
            className="bento-card-4 bento-dest-tile"
            onClick={() => onFilterDestination?.('Hạ Long')}
          >
            <img
              src="https://images.unsplash.com/photo-1552465011-b4e21bf6e79a?auto=format&fit=crop&w=700&q=80"
              alt={tx('Vịnh Hạ Long', 'Ha Long Bay')}
            />
            <div className="bento-dest-scrim" />
            <div className="bento-dest-caption">
              <h4 style={{ fontSize: '1.12rem', margin: 0 }}>{tx('Vịnh Hạ Long — Lan Hạ', 'Ha Long — Lan Ha Bay')}</h4>
              <p style={{ fontSize: '0.76rem', color: 'rgba(255,255,255,0.82)', margin: '4px 0 0' }}>
                {destCounts.haLong} {tx('Du thuyền 5-6 Sao', '5-Star Cruises')}
              </p>
            </div>
          </div>

          <div
            className="bento-card-4 bento-dest-tile"
            onClick={() => onFilterDestination?.('Sa Pa')}
          >
            <img
              src="https://images.unsplash.com/photo-1570366583862-f91883984fde?auto=format&fit=crop&w=700&q=80"
              alt={tx('Sa Pa Tây Bắc', 'Sapa Highlands')}
            />
            <div className="bento-dest-scrim" />
            <div className="bento-dest-caption">
              <h4 style={{ fontSize: '1.12rem', margin: 0 }}>{tx('Sa Pa — Đỉnh Fansipan', 'Sapa — Fansipan Peak')}</h4>
              <p style={{ fontSize: '0.76rem', color: 'rgba(255,255,255,0.82)', margin: '4px 0 0' }}>
                {destCounts.saPa} {tx('Hành trình Săn Mây', 'Cloud-Hunting Expeditions')}
              </p>
            </div>
          </div>

          <div
            className="bento-card-4 bento-dest-tile"
            onClick={() => onFilterDestination?.('Hà Giang')}
          >
            <img
              src="https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=700&q=80"
              alt={tx('Hà Giang', 'Ha Giang')}
            />
            <div className="bento-dest-scrim" />
            <div className="bento-dest-caption">
              <h4 style={{ fontSize: '1.12rem', margin: 0 }}>{tx('Hà Giang — Mã Pí Lèng', 'Ha Giang — Dong Van Loop')}</h4>
              <p style={{ fontSize: '0.76rem', color: 'rgba(255,255,255,0.82)', margin: '4px 0 0' }}>
                {destCounts.haGiang} {tx('Hành trình Cao nguyên đá', 'Karst Plateau Adventures')}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. 4 TRUST PILLARS & VERIFIED CUSTOMER REVIEWS */}
      <section className="horizon-container" style={{ paddingTop: '24px', paddingBottom: '20px' }}>
        <div className="trust-pillars-grid">
          <div className="trust-pillar-card">
            <div className="trust-icon-box" style={{ background: 'rgba(10,31,92,0.08)', color: '#0a1f5c' }}>
              <BadgePercent size={22} />
            </div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.96rem', margin: '0 0 6px' }}>
              {tx('Giá Trọn Gói Minh Bạch', 'Transparent All-In Pricing')}
            </h3>
            <p style={{ fontSize: '0.78rem', color: '#475569', lineHeight: 1.55, margin: 0 }}>
              {tx('Cam kết không chi phí ẩn, bao gồm bảo hiểm du lịch trọn gói tiêu chuẩn cao.', 'Zero hidden fees, inclusive of comprehensive travel insurance coverage.')}
            </p>
          </div>

          <div className="trust-pillar-card">
            <div className="trust-icon-box" style={{ background: 'rgba(13,148,136,0.1)', color: '#0d9488' }}>
              <Headset size={22} />
            </div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.96rem', margin: '0 0 6px' }}>
              {tx('Hỗ Trợ 24/7 Xuyên Hành Trình', '24/7 On-Trip Concierge')}
            </h3>
            <p style={{ fontSize: '0.78rem', color: '#475569', lineHeight: 1.55, margin: 0 }}>
              {tx('Đội ngũ điều hành và hướng dẫn viên bản địa luôn đồng hành xử lý mọi phát sinh.', 'Local coordinators and tour guides stand by around the clock for seamless trips.')}
            </p>
          </div>

          <div className="trust-pillar-card">
            <div className="trust-icon-box" style={{ background: 'rgba(245,158,11,0.12)', color: '#d97706' }}>
              <CalendarCheck size={22} />
            </div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.96rem', margin: '0 0 6px' }}>
              {tx('Hoàn Hủy & Đổi Ngày Linh Hoạt', 'Flexible Refund & Changes')}
            </h3>
            <p style={{ fontSize: '0.78rem', color: '#475569', lineHeight: 1.55, margin: 0 }}>
              {tx('Hỗ trợ hoàn 100% trước 15 ngày hoặc dời lịch khởi hành thuận tiện.', 'Enjoy 100% refunds up to 15 days pre-departure and hassle-free rescheduling.')}
            </p>
          </div>

          <div className="trust-pillar-card">
            <div className="trust-icon-box" style={{ background: 'rgba(244,63,94,0.1)', color: '#e11d48' }}>
              <Award size={22} />
            </div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.96rem', margin: '0 0 6px' }}>
              {tx('Đối Tác Hàng Không & 5 Sao', 'Airlines & 5-Star Partners')}
            </h3>
            <p style={{ fontSize: '0.78rem', color: '#475569', lineHeight: 1.55, margin: 0 }}>
              {tx('Đối tác chiến lược của Vietnam Airlines, Vinpearl, InterContinental & Sun World.', 'Official partner of Vietnam Airlines, Vinpearl, Heritage Cruises & Sun World.')}
            </p>
          </div>
        </div>

        {/* Verified Reviews Strip */}
        <div className="horizon-reviews-box">
          <div style={{ textAlign: 'center', maxWidth: '640px', margin: '0 auto 28px' }}>
            <span className="horizon-kicker">{tx('Nhật Ký Khách Hàng', 'Traveler Testimonials')}</span>
            <h2 className="horizon-section-title">
              {tx('4.9/5 Sao Từ Hơn 12.800 Du Khách', 'Rated 4.9/5 Stars by 12,800+ Travelers')}
            </h2>
          </div>

          <div className="horizon-reviews-grid">
            {reviews.map((rev, idx) => (
              <div key={idx} className="horizon-review-card">
                <div style={{ display: 'flex', gap: '3px', color: '#f59e0b' }}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star key={s} size={15} fill="#f59e0b" color="#f59e0b" />
                  ))}
                </div>
                <p style={{ fontSize: '0.84rem', color: '#0f172a', lineHeight: 1.6, fontStyle: 'italic', margin: 0 }}>
                  {rev.quote}
                </p>
                <div style={{ paddingTop: '12px', borderTop: '1px solid #eff4f8', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <div>
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#0f172a' }}>{rev.author}</div>
                    <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#0d9488' }}>{rev.tourName}</div>
                  </div>
                  <span style={{ padding: '3px 8px', borderRadius: '6px', background: '#ecfdf5', color: '#047857', fontSize: '0.68rem', fontWeight: 800, flexShrink: 0 }}>
                    {tx('Đã đi tour', 'Verified')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

