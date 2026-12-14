import React from 'react';
import { Star, Plane, Bus, Heart, MapPin } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

export function TourCard({ tour, onSelectTour, onToggleWishlist, isWishlisted }) {
  const { formatPrice, tx, translateCategory, translateCity, formatDuration } = useLocale();
  const minPrice = Math.min(...tour.schedules.map((s) => Number(s.adultPrice)));
  const originalPrice = Math.round((minPrice * 1.15) / 100000) * 100000;
  const upcomingSchedule = tour.schedules.find((s) => s.status === 'AVAILABLE') || tour.schedules[0];
  const remainingSlots = upcomingSchedule ? upcomingSchedule.maxCapacity - upcomingSchedule.bookedSlots : 0;

  return (
    <div
      className="tour-card animate-fade-in"
      style={{
        borderRadius: '18px',
        border: '1px solid rgba(226, 232, 240, 0.85)',
        background: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflow: 'hidden'
      }}
    >
      <div>
        {/* Thumbnail */}
        <div
          className="tour-card-image-box"
          onClick={() => onSelectTour(tour)}
          style={{ height: '192px', position: 'relative', overflow: 'hidden', cursor: 'pointer' }}
        >
          <img src={tour.thumbnailUrl} alt={tour.title} className="tour-card-img" loading="lazy" />
          <div className="tour-card-overlay" />

          {/* Top Left Discount / Promo Badge */}
          <span
            style={{
              position: 'absolute',
              top: '12px',
              left: '12px',
              padding: '4px 10px',
              borderRadius: '8px',
              background: 'rgba(10, 31, 92, 0.9)',
              color: '#ffffff',
              fontSize: '0.68rem',
              fontWeight: 700,
              zIndex: 2
            }}
          >
            {tx('Giảm 15%', '15% Off')}
          </span>

          {/* Top Right Heart Wishlist */}
          <button
            className={`wishlist-heart-btn ${isWishlisted ? 'favorited heart-pop' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleWishlist(tour.id);
            }}
            title={isWishlisted ? tx('Bỏ yêu thích', 'Remove from wishlist') : tx('Lưu vào yêu thích', 'Save to wishlist')}
            aria-label="Wishlist"
          >
            <Heart size={16} fill={isWishlisted ? '#f43f5e' : 'none'} color={isWishlisted ? '#f43f5e' : '#475569'} />
          </button>

          {/* Bottom Image Duration & Transport */}
          <div
            style={{
              position: 'absolute',
              bottom: '10px',
              left: '12px',
              right: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '6px',
              zIndex: 2
            }}
          >
            <span
              style={{
                padding: '3px 9px',
                borderRadius: '7px',
                background: 'rgba(15, 23, 42, 0.78)',
                color: '#ffffff',
                fontSize: '0.7rem',
                fontWeight: 600
              }}
            >
              {formatDuration(tour.durationDays, tour.durationNights)}
            </span>
            <span
              style={{
                padding: '3px 9px',
                borderRadius: '7px',
                background: 'rgba(13, 148, 136, 0.92)',
                color: '#ffffff',
                fontSize: '0.7rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px'
              }}
            >
              {tour.transportType === 'PLANE' ? <Plane size={11} /> : <Bus size={11} />}
              {tour.transportType === 'PLANE' ? tx('Máy bay', 'Flight') : tx('Xe VIP', 'VIP Coach')}
            </span>
          </div>
        </div>

        {/* Body */}
        <div style={{ padding: '16px 16px 12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginBottom: '6px', fontSize: '0.7rem' }}>
            <span style={{ fontWeight: 800, color: '#0d9488', textTransform: 'uppercase', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {translateCategory(tour.categoryName)}
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', fontWeight: 700, color: '#f59e0b', flexShrink: 0 }}>
              <Star size={13} fill="#f59e0b" color="#f59e0b" />
              <span>{tour.ratingAverage}</span>
              <span style={{ color: '#64748b', fontWeight: 500 }}>({tour.reviewCount})</span>
            </span>
          </div>

          <h3
            onClick={() => onSelectTour(tour)}
            title={tour.title}
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              fontSize: '0.93rem',
              color: '#0f172a',
              lineHeight: 1.4,
              margin: '0 0 8px',
              cursor: 'pointer',
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden'
            }}
          >
            {tour.title}
          </h3>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', fontSize: '0.72rem', color: '#475569' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              <MapPin size={13} style={{ color: '#0d9488', flexShrink: 0 }} />
              <span>{tx('Từ:', 'From:')} <strong style={{ color: '#0f172a' }}>{translateCity(tour.departureCity)}</strong></span>
            </span>
            <span style={{ color: remainingSlots > 0 ? '#059669' : '#e11d48', fontWeight: 700, flexShrink: 0 }}>
              {remainingSlots > 0 ? tx(`Còn ${remainingSlots} chỗ`, `${remainingSlots} left`) : tx('Hết chỗ', 'Sold out')}
            </span>
          </div>
        </div>
      </div>

      {/* Footer Price + Action */}
      <div style={{ padding: '12px 16px 16px', borderTop: '1px solid #eff4f8', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '8px' }}>
        <div>
          <div style={{ fontSize: '0.72rem', color: '#64748b', textDecoration: 'line-through' }}>
            {formatPrice(originalPrice)}
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.08rem', fontWeight: 800, color: '#0a1f5c' }}>
            {formatPrice(minPrice)}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelectTour(tour)}
          style={{
            padding: '8px 14px',
            borderRadius: '11px',
            border: 'none',
            background: '#eff4f8',
            color: '#0a1f5c',
            fontSize: '0.78rem',
            fontWeight: 800,
            cursor: 'pointer',
            transition: 'all 0.18s ease'
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = '#0a1f5c';
            e.currentTarget.style.color = '#ffffff';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = '#eff4f8';
            e.currentTarget.style.color = '#0a1f5c';
          }}
        >
          {tx('Chi tiết', 'Details')}
        </button>
      </div>
    </div>
  );
}
