import React from 'react';
import { Star, Heart, ArrowRight, MapPin } from 'lucide-react';
import { useLocale } from '../context/LocaleContext';

export function TourCard({ tour, onSelectTour, onToggleWishlist, isWishlisted }) {
  const { formatPrice } = useLocale();
  const schedules = Array.isArray(tour.schedules) && tour.schedules.length > 0 ? tour.schedules : [];
  const minPrice = schedules.length > 0
    ? Math.min(...schedules.map((s) => Number(s.adultPrice) || 0))
    : Number(tour.adultPrice || tour.price || 3450000);
  const originalPrice = Math.round((minPrice * 1.15) / 100000) * 100000;
  const upcomingSchedule = schedules.find((s) => s.status === 'AVAILABLE') || schedules[0];
  const remainingSlots = upcomingSchedule ? upcomingSchedule.maxCapacity - upcomingSchedule.bookedSlots : 8;

  return (
    <article className="home-tour-card" onClick={() => onSelectTour(tour)}>
      {/* Top Thumbnail */}
      <div className="home-tour-card-media">
        <img
          src={tour.thumbnailUrl}
          alt={tour.title}
          className="home-tour-card-img"
          loading="lazy"
        />

        {/* Top-left badge */}
        <div className="home-tour-card-badges">
          {tour.isFeatured ? (
            <span className="home-tour-badge badge-hot">HOT</span>
          ) : (
            <span className="home-tour-badge badge-sale">-15%</span>
          )}
          <span className="home-tour-badge badge-duration">
            {tour.durationDays}N{tour.durationNights}Đ
          </span>
        </div>

        {/* Top-right wishlist button */}
        <button
          type="button"
          className={`home-tour-wish-btn ${isWishlisted ? 'active' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleWishlist(tour.id);
          }}
          title={isWishlisted ? 'Bỏ yêu thích' : 'Lưu vào yêu thích'}
          aria-label="Wishlist"
        >
          <Heart
            size={16}
            fill={isWishlisted ? '#ef4444' : 'none'}
            color={isWishlisted ? '#ef4444' : '#1e293b'}
          />
        </button>
      </div>

      {/* Card Body */}
      <div className="home-tour-card-body">
        <div className="home-tour-meta-line">
          <span className="home-tour-loc">
            <MapPin size={12} />
            {tour.departureCity} → {tour.destinationCity}
          </span>
          {remainingSlots > 0 ? (
            <span className="home-tour-slots">Còn {remainingSlots} chỗ</span>
          ) : (
            <span className="home-tour-slots soldout">Hết chỗ</span>
          )}
        </div>

        <h3 className="home-tour-title" title={tour.title}>
          {tour.title}
        </h3>

        <div className="home-tour-rating-row">
          <div className="home-tour-stars">
            {[1, 2, 3, 4, 5].map((i) => (
              <Star
                key={i}
                size={12}
                className="star-icon-amber"
                fill="#f59e0b"
                color="#f59e0b"
              />
            ))}
          </div>
          <span className="home-tour-rating-num">{tour.ratingAverage || '4.9'}</span>
          <span className="home-tour-rating-cnt">({tour.reviewCount || 48} đánh giá)</span>
        </div>

        <div className="home-tour-footer">
          <div className="home-tour-price-block">
            <span className="home-tour-old-price">{formatPrice(originalPrice)}</span>
            <div className="home-tour-curr-price">
              <strong>{formatPrice(minPrice)}</strong>
              <span>/khách</span>
            </div>
          </div>

          <button
            type="button"
            className="home-tour-go-btn"
            onClick={(e) => {
              e.stopPropagation();
              onSelectTour(tour);
            }}
            title="Xem chi tiết & Đặt tour"
            aria-label="Đặt tour"
          >
            <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </article>
  );
}
